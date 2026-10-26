import React, { createContext, useContext, useState, useCallback, useRef, useMemo } from 'react';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';

// ─── Types ────────────────────────────────────────────────────────────────────
export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface Toast {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
  duration?: number; // ms, 0 = persistent
}

interface ToastContextType {
  toasts: Toast[];
  toast: {
    success: (title: string, message?: string, duration?: number) => void;
    error: (title: string, message?: string, duration?: number) => void;
    warning: (title: string, message?: string, duration?: number) => void;
    info: (title: string, message?: string, duration?: number) => void;
  };
  dismiss: (id: string) => void;
}

// ─── Context ─────────────────────────────────────────────────────────────────
const ToastContext = createContext<ToastContextType | undefined>(undefined);

// ─── Provider ─────────────────────────────────────────────────────────────────
export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const counterRef = useRef(0);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (type: ToastType, title: string, message?: string, duration = 4000) => {
      setToasts((prev) => {
        // Prevent duplicate toasts stacking on screen
        if (prev.some((t) => t.title === title && t.message === message)) {
          return prev;
        }
        const id = `toast-${++counterRef.current}-${Date.now()}`;
        if (duration > 0) {
          setTimeout(() => dismiss(id), duration);
        }
        return [...prev.slice(-4), { id, type, title, message, duration }];
      });
    },
    [dismiss]
  );

  const toast = useMemo(
    () => ({
      success: (t: string, m?: string, d?: number) => addToast('success', t, m, d),
      error:   (t: string, m?: string, d?: number) => addToast('error', t, m, d ?? 6000),
      warning: (t: string, m?: string, d?: number) => addToast('warning', t, m, d),
      info:    (t: string, m?: string, d?: number) => addToast('info', t, m, d),
    }),
    [addToast]
  );

  return (
    <ToastContext.Provider value={{ toasts, toast, dismiss }}>
      {children}
      <ToastContainer toasts={toasts} dismiss={dismiss} />
    </ToastContext.Provider>
  );
};

// ─── Hook ─────────────────────────────────────────────────────────────────────
export const useToast = (): ToastContextType => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
};

// ─── Toast Container UI ───────────────────────────────────────────────────────
const ICONS: Record<ToastType, React.ReactNode> = {
  success: <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />,
  error:   <AlertCircle  className="w-4 h-4 text-red-400    shrink-0" />,
  warning: <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />,
  info:    <Info          className="w-4 h-4 text-blue-400  shrink-0" />,
};

const STYLES: Record<ToastType, string> = {
  success: 'bg-slate-950/95 border-emerald-500/40',
  error:   'bg-slate-950/95 border-red-500/40',
  warning: 'bg-slate-950/95 border-amber-500/40',
  info:    'bg-slate-950/95 border-blue-500/40',
};

const ToastContainer: React.FC<{ toasts: Toast[]; dismiss: (id: string) => void }> = ({
  toasts,
  dismiss,
}) => {
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-5 right-5 z-[9999] flex flex-col gap-2 pointer-events-none"
      aria-live="polite"
      aria-atomic="false"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`
            pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-2xl border
            backdrop-blur-xl shadow-2xl w-[320px] max-w-[90vw]
            animate-in slide-in-from-right-4 fade-in duration-300
            ${STYLES[t.type]}
          `}
        >
          {ICONS[t.type]}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-white leading-snug">{t.title}</p>
            {t.message && (
              <p className="text-xs text-slate-400 mt-0.5 leading-snug">{t.message}</p>
            )}
          </div>
          <button
            onClick={() => dismiss(t.id)}
            className="text-slate-500 hover:text-slate-200 transition cursor-pointer ml-1 shrink-0"
            aria-label="Dismiss"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
};
