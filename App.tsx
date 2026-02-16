
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Trip, ViewState, UserProfile } from './types';
import { BottomNav } from './components/BottomNav';
import { HomeView } from './components/HomeView';
import { TripDataView } from './components/TripDataView';
import { ItineraryView } from './components/ItineraryView';
import { PackingView } from './components/PackingView';
import { TodoView } from './components/TodoView';
import { SettingsView } from './components/SettingsView';
import { LoadingOverlay } from './components/LoadingOverlay';
import { ConfirmDialog } from './components/ConfirmDialog';
import { generateDestinationImage } from './services/geminiService';

const DEFAULT_PROFILE: UserProfile = {
  name: "Viajero Voyages",
  bio: "Amante de los nuevos destinos y las maletas ligeras.",
  joinedDate: Date.now(),
  preferences: {
    weightUnit: 'kg',
    notifications: true
  }
};

const App: React.FC = () => {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [userProfile, setUserProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [activeTripId, setActiveTripId] = useState<string | null>(null);
  const [view, setView] = useState<ViewState>('HOME');
  const [isGlobalLoading, setIsGlobalLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState("Organizando tu viaje");
  
  // Confirmation state global
  const [confirmState, setConfirmState] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({ isOpen: false, title: '', message: '', onConfirm: () => {} });

  // Carga inicial de datos persistentes
  useEffect(() => {
    try {
      const savedTrips = localStorage.getItem('voya_trips');
      const savedProfile = localStorage.getItem('voya_profile');
      
      if (savedTrips) {
        const parsed = JSON.parse(savedTrips);
        if (Array.isArray(parsed)) setTrips(parsed);
      }
      
      if (savedProfile) {
        setUserProfile(JSON.parse(savedProfile));
      }
    } catch (e) {
      console.error("Error al cargar datos persistentes:", e);
    }
  }, []);

  // Guardado automático en cada cambio
  useEffect(() => {
    localStorage.setItem('voya_trips', JSON.stringify(trips));
    localStorage.setItem('voya_profile', JSON.stringify(userProfile));
  }, [trips, userProfile]);

  const activeTrip = useMemo(() => trips.find(t => t.id === activeTripId), [trips, activeTripId]);

  const handleSetView = useCallback((newView: ViewState) => {
    if (newView === view) return;
    setIsGlobalLoading(true);
    setLoadingMessage("Sincronizando...");
    setTimeout(() => {
      setView(newView);
      setIsGlobalLoading(false);
    }, 250);
  }, [view]);

  const handleAddTrip = useCallback(async (destination: string, start: string, end: string) => {
    setLoadingMessage("Buscando inspiración...");
    setIsGlobalLoading(true);
    try {
      const aiImg = await generateDestinationImage(destination);
      const newTrip: Trip = {
        id: Math.random().toString(36).substr(2, 9),
        destination,
        startDate: start,
        endDate: end,
        headerImage: aiImg || 'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?q=80&w=1200',
        createdAt: Date.now(),
        documents: [],
        itinerary: [],
        suitcases: [],
        todoList: []
      };
      setTrips(prev => [...prev, newTrip]);
      setActiveTripId(newTrip.id);
      setView('TRIP_DATA');
    } catch (error) {
      alert("No pudimos conectar con el servidor de imágenes. Intenta de nuevo.");
    } finally {
      setIsGlobalLoading(false);
    }
  }, []);

  const handleUpdateTrip = useCallback((updatedTrip: Trip) => {
    setTrips(prev => prev.map(t => t.id === updatedTrip.id ? updatedTrip : t));
  }, []);

  const handleDeleteTrip = useCallback((id: string) => {
    setConfirmState({
      isOpen: true,
      title: "¿Eliminar viaje?",
      message: "Se borrarán todos los itinerarios y documentos de este viaje para siempre.",
      onConfirm: () => {
        setTrips(prev => prev.filter(t => t.id !== id));
        if (activeTripId === id) {
          setActiveTripId(null);
          setView('HOME');
        }
        setConfirmState(p => ({ ...p, isOpen: false }));
      }
    });
  }, [activeTripId]);

  const handleResetApp = useCallback(() => {
    setConfirmState({
      isOpen: true,
      title: "¿Borrar todo?",
      message: "Se eliminarán todos tus viajes y tu perfil. Voyages volverá a su estado inicial.",
      onConfirm: () => {
        localStorage.clear();
        window.location.reload();
      }
    });
  }, []);

  const selectTrip = useCallback((trip: Trip) => {
    setActiveTripId(trip.id);
    setView('TRIP_DATA');
  }, []);

  const goBack = useCallback(() => {
    setActiveTripId(null);
    setView('HOME');
  }, []);

  const renderContent = () => {
    if (view === 'SETTINGS') {
      return (
        <SettingsView 
          profile={userProfile} 
          onUpdateProfile={setUserProfile}
          onResetApp={handleResetApp}
          tripCount={trips.length}
        />
      );
    }

    if (view === 'HOME' || !activeTrip) {
      return (
        <HomeView 
          trips={trips} 
          onAddTrip={handleAddTrip} 
          onSelectTrip={selectTrip} 
          onDeleteTrip={handleDeleteTrip}
          onReset={handleResetApp} 
        />
      );
    }

    return (
      <div className="flex flex-col h-screen overflow-hidden animate-ios">
        <header className="relative h-44 w-full shrink-0 overflow-hidden">
          <img src={activeTrip.headerImage} className="absolute inset-0 w-full h-full object-cover" alt="header" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#f0f2f5] via-black/10 to-transparent" />
          <button onClick={goBack} className="absolute top-10 left-6 w-10 h-10 rounded-full glass flex items-center justify-center text-white shadow-2xl ios-btn-active z-20">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="m15 18-6-6 6-6"/></svg>
          </button>
          <div className="absolute bottom-8 left-8 right-8 z-10">
            <h2 className="font-black text-gray-900 text-3xl tracking-tighter uppercase truncate leading-tight">{activeTrip.destination}</h2>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto no-scrollbar -mt-4 relative z-10 bg-[#f0f2f5] rounded-t-[2.5rem]">
          <div className="pb-40">
            {view === 'TRIP_DATA' && <TripDataView trip={activeTrip} onUpdate={handleUpdateTrip} />}
            {view === 'ITINERARY' && <ItineraryView trip={activeTrip} onUpdate={handleUpdateTrip} setLoading={setIsGlobalLoading} />}
            {view === 'PACKING' && <PackingView trip={activeTrip} onUpdate={handleUpdateTrip} />}
            {view === 'TODO' && <TodoView trip={activeTrip} onUpdate={handleUpdateTrip} setLoading={setIsGlobalLoading} />}
          </div>
        </main>
      </div>
    );
  };

  return (
    <div className="max-w-md mx-auto min-h-screen relative overflow-hidden bg-[#f0f2f5]">
      <LoadingOverlay isVisible={isGlobalLoading} message={loadingMessage} />
      
      {/* Diálogo Global vía Portal */}
      <ConfirmDialog 
        isOpen={confirmState.isOpen}
        title={confirmState.title}
        message={confirmState.message}
        onConfirm={confirmState.onConfirm}
        onCancel={() => setConfirmState(p => ({ ...p, isOpen: false }))}
      />
      
      {renderContent()}
      
      {/* Navegación Permanente */}
      <BottomNav currentView={view} setView={handleSetView} hasActiveTrip={!!activeTrip} />
    </div>
  );
};

export default App;
