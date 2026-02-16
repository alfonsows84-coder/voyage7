
import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Trip, Document, FlightInfo } from '../types';
import { Icons } from '../constants';
import { extractFlightInfoFromImage } from '../services/geminiService';
import { ConfirmDialog } from './ConfirmDialog';

interface TripDataViewProps {
  trip: Trip;
  onUpdate: (trip: Trip) => void;
}

export const TripDataView: React.FC<TripDataViewProps> = ({ trip, onUpdate }) => {
  const [activeTab, setActiveTab] = useState<'flight' | 'docs'>('flight');
  const [isScanning, setIsScanning] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  
  // Document state
  const [docName, setDocName] = useState('');
  const [docType, setDocType] = useState<Document['type']>('other');
  const [contentType, setContentType] = useState<'text' | 'file'>('text');
  const [textContent, setTextContent] = useState('');
  const [fileContent, setFileContent] = useState<{ data: string, mime: string } | null>(null);
  const [viewingDoc, setViewingDoc] = useState<Document | null>(null);
  const [zoomScale, setZoomScale] = useState(1);
  
  // Confirmation state
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const flightScannerRef = useRef<HTMLInputElement>(null);

  // Flight form state
  const [flightData, setFlightData] = useState<FlightInfo>(trip.flightInfo || { 
    passengerSeats: [{ name: '', seat: '' }] 
  });

  useEffect(() => {
    if (trip.flightInfo) {
      setFlightData(trip.flightInfo);
    }
  }, [trip.flightInfo]);

  useEffect(() => {
    setZoomScale(1);
  }, [viewingDoc]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFileContent({ data: reader.result as string, mime: file.type });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleFlightScan = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setIsScanning(true);
      const reader = new FileReader();
      reader.onloadend = async () => {
        try {
          const info = await extractFlightInfoFromImage(reader.result as string);
          const processedInfo = {
            ...info,
            passengerSeats: info.passengerSeats || [{ name: '', seat: '' }]
          };
          setFlightData(processedInfo);
          onUpdate({ ...trip, flightInfo: processedInfo });
        } catch (e) {
          alert("Error al escanear. Intenta subir una foto más clara.");
        } finally {
          setIsScanning(false);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const saveFlightData = () => {
    onUpdate({ ...trip, flightInfo: flightData });
    alert("Vuelo guardado correctamente.");
  };

  const addDoc = () => {
    if (!docName || (contentType === 'file' && !fileContent)) return;
    const newDoc: Document = {
      id: Math.random().toString(36).substr(2, 9),
      name: docName,
      type: docType,
      contentType: contentType,
      content: contentType === 'text' ? textContent : fileContent!.data,
      mimeType: contentType === 'file' ? fileContent!.mime : 'text/plain'
    };
    onUpdate({ ...trip, documents: [newDoc, ...trip.documents] });
    setDocName(''); setTextContent(''); setFileContent(null);
    setShowAddForm(false);
  };

  const handleZoom = (delta: number) => setZoomScale(prev => Math.max(1, Math.min(5, prev + delta)));
  const handlePrint = () => window.print();

  return (
    <div className="pb-32 animate-ios">
      <ConfirmDialog 
        isOpen={!!confirmDeleteId}
        title="¿Eliminar archivo?"
        message="Esta acción no se puede deshacer. El documento se borrará de Voyages."
        onConfirm={() => { onUpdate({ ...trip, documents: trip.documents.filter(d => d.id !== confirmDeleteId) }); setConfirmDeleteId(null); }}
        onCancel={() => setConfirmDeleteId(null)}
      />

      {/* Tab Switcher */}
      <div className="px-6 pt-4 mb-6">
        <div className="bg-gray-100/50 p-1.5 rounded-[1.8rem] flex glass">
          <button onClick={() => setActiveTab('flight')} className={`flex-1 py-3 rounded-[1.4rem] text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'flight' ? 'bg-white shadow-sm text-blue-600' : 'text-gray-400'}`}>Datos de Vuelo</button>
          <button onClick={() => setActiveTab('docs')} className={`flex-1 py-3 rounded-[1.4rem] text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'docs' ? 'bg-white shadow-sm text-blue-600' : 'text-gray-400'}`}>Archivador</button>
        </div>
      </div>

      <div className="px-6">
        {activeTab === 'flight' ? (
          <section className="space-y-6 animate-ios">
            <div className="flex justify-between items-center mb-2 px-2">
               <h3 className="text-xl font-black text-gray-900">Tu Vuelo</h3>
               <button onClick={() => flightScannerRef.current?.click()} disabled={isScanning} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-xl text-[9px] font-black uppercase tracking-widest shadow-lg shadow-blue-100">
                 {isScanning ? 'Escaneando...' : <><Icons.Sparkles /> Escanear</>}
                 <input type="file" ref={flightScannerRef} className="hidden" accept="image/*" onChange={handleFlightScan} />
               </button>
            </div>
            <div className="glass p-6 rounded-[2.5rem] ios-shadow space-y-5">
              <div className="space-y-1">
                <label className="text-[9px] font-black uppercase text-gray-400 ml-4">Aerolínea</label>
                <input type="text" placeholder="Iberia, Ryanair..." value={flightData.airline || ''} onChange={e => setFlightData({...flightData, airline: e.target.value})} className="w-full bg-white border border-gray-100 rounded-2xl px-5 py-4 text-sm font-bold" />
              </div>
              <div className="space-y-1">
                <label className="text-[9px] font-black uppercase text-gray-400 ml-4">Nº Vuelo</label>
                <input type="text" placeholder="IB1234..." value={flightData.flightNumber || ''} onChange={e => setFlightData({...flightData, flightNumber: e.target.value})} className="w-full bg-white border border-gray-100 rounded-2xl px-5 py-4 text-sm font-bold" />
              </div>
              <button onClick={saveFlightData} className="w-full bg-gray-900 text-white rounded-[1.5rem] py-5 font-black text-[10px] uppercase tracking-widest ios-btn-active">Guardar Información</button>
            </div>
          </section>
        ) : (
          <section className="space-y-6 animate-ios">
             {/* Header del Archivador con Acción */}
             <div className="flex justify-between items-center px-2 mb-2">
                <div>
                   <h3 className="text-xl font-black text-gray-900">Documentos</h3>
                   <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest">{trip.documents.length} archivos guardados</p>
                </div>
                <button 
                  onClick={() => setShowAddForm(!showAddForm)}
                  className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl text-[9px] font-black uppercase tracking-widest transition-all ${showAddForm ? 'bg-gray-200 text-gray-600' : 'bg-blue-600 text-white shadow-lg shadow-blue-100'}`}
                >
                  {showAddForm ? 'Cancelar' : <><Icons.Plus className="w-3 h-3" /> Añadir Nuevo</>}
                </button>
             </div>

             {/* Formulario Colapsable */}
             {showAddForm && (
                <div className="glass p-6 rounded-[2.5rem] ios-shadow space-y-5 border-blue-100/50 animate-ios">
                    <div className="space-y-1">
                      <label className="text-[9px] font-black uppercase text-blue-600 ml-4">Nombre del Documento</label>
                      <input type="text" placeholder="Ej: Reserva de Hotel" value={docName} onChange={e => setDocName(e.target.value)} className="w-full bg-white border border-gray-100 rounded-2xl px-5 py-4 text-sm font-bold shadow-sm" />
                    </div>
                    <div className="flex bg-gray-100/50 p-1 rounded-2xl">
                      <button onClick={() => setContentType('text')} className={`flex-1 py-2.5 rounded-xl text-xs font-black uppercase ${contentType === 'text' ? 'bg-white shadow-sm text-blue-600' : 'text-gray-400'}`}>Texto</button>
                      <button onClick={() => setContentType('file')} className={`flex-1 py-2.5 rounded-xl text-xs font-black uppercase ${contentType === 'file' ? 'bg-white shadow-sm text-blue-600' : 'text-gray-400'}`}>Archivo</button>
                    </div>
                    {contentType === 'file' ? (
                      <div onClick={() => fileInputRef.current?.click()} className="w-full aspect-video bg-white border-2 border-dashed border-gray-100 rounded-[1.5rem] flex flex-col items-center justify-center gap-2 cursor-pointer hover:bg-white/80 transition-all overflow-hidden">
                        <input type="file" ref={fileInputRef} className="hidden" accept="image/*,application/pdf" onChange={handleFileUpload} />
                        {fileContent ? (
                          <p className="text-[10px] text-blue-600 font-black uppercase tracking-widest">{fileContent.mime.split('/')[1].toUpperCase()} Cargado</p>
                        ) : (
                          <div className="flex flex-col items-center gap-2">
                             <div className="w-10 h-10 bg-gray-50 rounded-full flex items-center justify-center"><Icons.Camera className="text-gray-400" /></div>
                             <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Adjuntar archivo</p>
                          </div>
                        )}
                      </div>
                    ) : (
                      <textarea placeholder="Notas o texto importante..." value={textContent} onChange={e => setTextContent(e.target.value)} className="w-full bg-white border border-gray-100 rounded-2xl px-5 py-4 text-sm font-medium min-h-[120px]" />
                    )}
                    <button onClick={addDoc} className="w-full bg-blue-600 text-white rounded-[1.5rem] py-5 font-black text-xs uppercase tracking-widest shadow-xl shadow-blue-100">Guardar en Archivador</button>
                </div>
             )}

             {/* Listado de Documentos (Ahora arriba y en orden inverso) */}
             <div className="space-y-3">
                {trip.documents.length === 0 ? (
                  <div className="text-center py-20 glass rounded-[2.5rem] opacity-30 border-dashed border-2 flex flex-col items-center">
                    <Icons.Files className="w-10 h-10 mb-4" />
                    <p className="text-[9px] font-black uppercase tracking-widest">Tu archivador está vacío</p>
                  </div>
                ) : (
                  trip.documents.map(doc => (
                    <div key={doc.id} onClick={() => setViewingDoc(doc)} className="glass rounded-[2rem] p-5 flex items-center justify-between cursor-pointer ios-btn-active border-white/50 group hover:border-blue-200 transition-all">
                      <div className="flex items-center gap-4">
                        <div className={`w-11 h-11 rounded-2xl flex items-center justify-center transition-colors ${doc.contentType === 'text' ? 'bg-amber-50 text-amber-600' : 'bg-blue-50 text-blue-600'}`}>
                          {doc.contentType === 'text' ? <Icons.Text className="w-5 h-5" /> : <Icons.Files className="w-5 h-5" />}
                        </div>
                        <div className="min-w-0">
                          <span className="font-black text-gray-900 text-sm truncate block">{doc.name}</span>
                          <span className="text-[8px] font-black uppercase text-gray-400 tracking-widest">{doc.contentType === 'file' ? doc.mimeType?.split('/')[1] : 'Texto nota'}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button onClick={(e) => { e.stopPropagation(); setConfirmDeleteId(doc.id); }} className="text-gray-300 hover:text-red-500 p-2 transition-colors opacity-0 group-hover:opacity-100"><Icons.Trash /></button>
                        <div className="text-gray-300"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg></div>
                      </div>
                    </div>
                  ))
                )}
             </div>
          </section>
        )}
      </div>

      {/* Visor de Documentos con Portal */}
      {viewingDoc && createPortal(
        <div className="fixed inset-0 z-[500] flex flex-col bg-black/95 backdrop-blur-3xl animate-ios no-print">
          <div className="safe-top flex justify-between items-center px-6 py-4 bg-black/40 border-b border-white/10">
            <div className="min-w-0 flex-1">
              <h4 className="text-white font-black text-lg truncate pr-4">{viewingDoc.name}</h4>
              <p className="text-white/40 text-[9px] font-black uppercase tracking-widest">{viewingDoc.contentType}</p>
            </div>
            <div className="flex items-center gap-3">
              <button onClick={handlePrint} className="w-11 h-11 rounded-full bg-white/10 text-white flex items-center justify-center"><Icons.Share className="w-4 h-4" /></button>
              <button onClick={() => setViewingDoc(null)} className="w-11 h-11 rounded-full bg-white/20 text-white flex items-center justify-center font-bold text-xl">×</button>
            </div>
          </div>

          <div className="flex-1 overflow-auto bg-gray-900/40 relative no-scrollbar flex items-start justify-center">
            <div 
              style={{ width: viewingDoc.contentType === 'file' ? `${zoomScale * 100}%` : '100%', minHeight: '100%', transition: 'width 0.3s cubic-bezier(0.2, 0.8, 0.2, 1)' }}
              className="p-6 flex items-start justify-center"
            >
              {viewingDoc.contentType === 'text' ? (
                <div className="bg-white/10 p-10 rounded-[2.5rem] text-white whitespace-pre-wrap max-w-2xl border border-white/10 shadow-2xl text-sm leading-relaxed">
                  {viewingDoc.content}
                </div>
              ) : (
                viewingDoc.mimeType?.startsWith('image/') ? (
                  <img src={viewingDoc.content} className="w-full h-auto rounded-2xl shadow-2xl" alt="vista previa" />
                ) : (
                  <div className="w-full h-screen">
                    <iframe src={viewingDoc.content} className="w-full h-full rounded-2xl border-none bg-white shadow-2xl" title="pdf" />
                  </div>
                )
              )}
            </div>
          </div>

          <div className="safe-bottom px-8 py-6 flex justify-center items-center gap-6 bg-black/80 border-t border-white/5">
             <div className="flex bg-white/10 p-1.5 rounded-2xl items-center gap-6 border border-white/10">
                <button onClick={() => handleZoom(-0.5)} className="w-12 h-12 rounded-xl bg-white/5 text-white flex items-center justify-center font-black active:scale-90 transition-all">-</button>
                <div className="flex flex-col items-center min-w-[60px]">
                  <span className="text-white font-black text-xs">{Math.round(zoomScale * 100)}%</span>
                  <span className="text-white/30 text-[7px] font-black uppercase">Zoom</span>
                </div>
                <button onClick={() => handleZoom(0.5)} className="w-12 h-12 rounded-xl bg-white/5 text-white flex items-center justify-center font-black active:scale-90 transition-all">+</button>
             </div>
             <button onClick={() => setZoomScale(1)} className="px-6 h-14 bg-white text-black rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-xl active:scale-95 transition-all">Restablecer</button>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};
