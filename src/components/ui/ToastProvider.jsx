import React, { createContext, useCallback, useContext, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message, type = 'success', duration = 3400) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
      if (duration > 0) {
        window.setTimeout(() => removeToast(id), duration);
      }
      return id;
    },
    [removeToast]
  );

  return (
    <ToastContext.Provider value={{ showToast, removeToast }}>
      {children}
      <div
        className="pointer-events-none fixed bottom-5 right-5 z-[180] flex w-[calc(100vw-2.5rem)] max-w-sm flex-col gap-2.5"
        aria-live="polite"
      >
        <AnimatePresence>
          {toasts.map((toast) => {
            const Icon =
              toast.type === 'error'
                ? AlertCircle
                : toast.type === 'info'
                  ? Info
                  : CheckCircle2;
            const tone =
              toast.type === 'error'
                ? 'border-red-400/50 bg-[#231010]/95 text-red-100'
                : toast.type === 'info'
                  ? 'border-sky-400/40 bg-[#101A24]/95 text-sky-100'
                  : 'border-gold/55 bg-obsidian-card/95 text-cream';

            return (
              <motion.div
                key={toast.id}
                initial={{ opacity: 0, y: 18, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                transition={{ duration: 0.24 }}
                className={`pointer-events-auto flex items-start gap-3 border px-4 py-3 text-sm shadow-2xl backdrop-blur-md ${tone}`}
              >
                <Icon
                  className={`mt-0.5 h-4 w-4 shrink-0 ${
                    toast.type === 'error'
                      ? 'text-red-400'
                      : toast.type === 'info'
                        ? 'text-sky-300'
                        : 'text-gold'
                  }`}
                />
                <span className="flex-1 leading-snug">{toast.message}</span>
                <button
                  type="button"
                  onClick={() => removeToast(toast.id)}
                  aria-label="Dismiss notification"
                  className="text-silver hover:text-cream"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return ctx;
}
