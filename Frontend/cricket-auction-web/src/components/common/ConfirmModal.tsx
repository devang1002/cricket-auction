import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, AlertCircle, HelpCircle, X, Loader2 } from 'lucide-react';

export interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  confirmVariant?: 'danger' | 'warning' | 'primary';
  isLoading?: boolean;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  confirmVariant = 'danger',
  isLoading = false
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isLoading) {
        onClose();
      }
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose, isLoading]);

  if (!isOpen || typeof document === 'undefined') return null;

  const iconConfig = {
    danger: {
      Icon: AlertTriangle,
      bg: 'bg-rose-500/15',
      border: 'border-rose-500/30',
      color: 'text-rose-400',
      btn: 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-900/30'
    },
    warning: {
      Icon: AlertCircle,
      bg: 'bg-amber-500/15',
      border: 'border-amber-500/30',
      color: 'text-amber-400',
      btn: 'bg-amber-500 hover:bg-amber-400 text-slate-950 font-black shadow-amber-900/30'
    },
    primary: {
      Icon: HelpCircle,
      bg: 'bg-blue-600/15',
      border: 'border-blue-500/30',
      color: 'text-blue-400',
      btn: 'bg-blue-600 hover:bg-blue-500 text-white shadow-blue-900/30'
    }
  }[confirmVariant];

  const { Icon, bg, border, color, btn } = iconConfig;

  return createPortal(
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-md animate-in fade-in duration-150">
      {/* Backdrop */}
      <div 
        className="fixed inset-0" 
        onClick={() => {
          if (!isLoading) onClose();
        }} 
      />

      {/* Modal Dialog Card */}
      <div 
        className="relative w-full max-w-md bg-[#0a0f1d] border border-slate-800 rounded-3xl shadow-2xl shadow-black/80 p-6 z-10 animate-in fade-in zoom-in-95 duration-150 select-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Close Button */}
        {!isLoading && (
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/80 transition cursor-pointer"
            aria-label="Close dialog"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        <div className="flex items-start gap-4">
          {/* Glowing Badge Icon */}
          <div className={`w-12 h-12 rounded-2xl ${bg} border ${border} flex items-center justify-center shrink-0 ${color} shadow-lg`}>
            <Icon className="w-6 h-6" />
          </div>

          {/* Text Content */}
          <div className="space-y-1.5 flex-1 pr-4">
            <h3 className="text-base font-bold text-white font-display tracking-tight">
              {title}
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              {message}
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 mt-6 pt-4 border-t border-slate-800/80">
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white text-xs font-bold border border-slate-800 transition disabled:opacity-50 cursor-pointer"
          >
            {cancelText}
          </button>
          <button
            type="button"
            onClick={() => onConfirm()}
            disabled={isLoading}
            className={`px-4 py-2 rounded-xl ${btn} text-xs font-bold transition shadow-md flex items-center gap-1.5 disabled:opacity-50 cursor-pointer`}
          >
            {isLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{confirmText}</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
