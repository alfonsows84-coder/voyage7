
import React from 'react';
import { createPortal } from 'react-dom';

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
  confirmText?: string;
  cancelText?: string;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  title,
  message,
  onConfirm,
  onCancel,
  confirmText = "Eliminar",
  cancelText = "Cancelar"
}) => {
  if (!isOpen) return null;

  // Renderizamos en el body para evitar problemas de posicionamiento con contenedores transformados
  return createPortal(
    <div className="fixed inset-0 z-[999] flex items-center justify-center px-6 bg-black/40 backdrop-blur-md animate-ios">
      <div className="glass w-full max-w-xs rounded-[2.5rem] p-8 ios-shadow border-white/80 scale-in flex flex-col items-center text-center">
        <div className="w-14 h-14 bg-red-50 text-red-500 rounded-2xl flex items-center justify-center mb-5">
          <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
        </div>
        <h3 className="text-xl font-black text-gray-900 mb-2">{title}</h3>
        <p className="text-xs font-medium text-gray-500 leading-relaxed mb-8">{message}</p>
        
        <div className="flex flex-col w-full gap-2">
          <button 
            onClick={onConfirm}
            className="w-full bg-red-500 text-white py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-lg shadow-red-100 ios-btn-active"
          >
            {confirmText}
          </button>
          <button 
            onClick={onCancel}
            className="w-full bg-gray-100 text-gray-500 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest ios-btn-active"
          >
            {cancelText}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
