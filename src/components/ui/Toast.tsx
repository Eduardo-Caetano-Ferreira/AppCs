// ============================================
// TOASTS - MOODLINK
// ============================================

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Toast {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  message?: string;
  duration?: number;
  action?: { label: string; onClick: () => void };
}

interface ToastContextType {
  toast: (toast: Omit<Toast, 'id'>) => void;
  dismiss: (id: string) => void;
}

const ToastContext = createContext<ToastContextType | null>(null);

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast deve ser usado dentro de ToastProvider');
  return context;
}

const BORDER: Record<Toast['type'], string> = {
  success: 'border-l-4 border-green-500',
  error: 'border-l-4 border-red-500',
  info: 'border-l-4 border-primary-500',
  warning: 'border-l-4 border-warm-500',
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    (next: Omit<Toast, 'id'>) => {
      const id = Math.random().toString(36).slice(2, 11);
      setToasts((prev) => [...prev, { ...next, id }]);
      if (next.duration !== 0) setTimeout(() => dismiss(id), next.duration || 4000);
    },
    [dismiss]
  );

  const value = useMemo(() => ({ toast, dismiss }), [toast, dismiss]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="fixed bottom-20 right-4 left-4 sm:left-auto z-[60] flex flex-col items-end gap-2 pointer-events-none">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, x: 100 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 100 }}
              role="status"
              className={cn(
                'pointer-events-auto flex items-start gap-3 p-4 rounded-2xl shadow-soft-lg w-full max-w-md',
                'bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-700/50',
                BORDER[t.type]
              )}
            >
              <div className="flex-1 min-w-0">
                <p className="font-medium text-slate-900 dark:text-slate-100">{t.title}</p>
                {t.message && <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{t.message}</p>}
                {t.action && (
                  <button
                    onClick={t.action.onClick}
                    className="mt-2 text-sm font-medium text-primary-600 dark:text-primary-400 hover:underline"
                  >
                    {t.action.label}
                  </button>
                )}
              </div>
              <button
                onClick={() => dismiss(t.id)}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                aria-label="Fechar"
              >
                <X size={18} />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}
