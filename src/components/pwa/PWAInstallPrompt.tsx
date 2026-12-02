// ============================================
// PROMPT DE INSTALAÇÃO PWA - MOODLINK
// ============================================

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Smartphone, Download, Share, PlusSquare } from 'lucide-react';
import { usePWA } from '@/hooks/usePWA';

const DISMISS_KEY = 'moodlink_install_dismissed';

export function PWAInstallPrompt() {
  const { isInstalled, isIOS, installPromptAvailable, install, dismiss } = usePWA();
  const [visible, setVisible] = useState(false);
  const [iosDismissed, setIosDismissed] = useState(() => {
    try {
      return sessionStorage.getItem(DISMISS_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const canShow = !isInstalled && (installPromptAvailable || (isIOS && !iosDismissed));

  // Aparece logo ao abrir o site (some só até o fim da sessão se o usuário dispensar)
  useEffect(() => {
    if (!canShow) {
      setVisible(false);
      return;
    }
    const t = setTimeout(() => setVisible(true), 800);
    return () => clearTimeout(t);
  }, [canShow]);

  const handleDismiss = () => {
    setVisible(false);
    try {
      sessionStorage.setItem(DISMISS_KEY, 'true');
    } catch {
      /* ignore */
    }
    setIosDismissed(true);
    dismiss();
  };


  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 100 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 100 }}
          className="fixed bottom-20 left-4 right-4 max-w-md mx-auto z-50 pb-safe"
          role="dialog"
          aria-label="Instalar MoodLink"
        >
          <div className="card-glass p-4 shadow-soft-lg">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center shrink-0">
                  <Smartphone size={24} className="text-white" />
                </div>
                <div>
                  <h3 className="font-display font-bold">Instalar MoodLink</h3>
                  {isIOS ? (
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      Toque em <Share size={14} className="inline -mt-0.5" /> e depois em{' '}
                      <PlusSquare size={14} className="inline -mt-0.5" /> “Adicionar à Tela de Início”
                    </p>
                  ) : (
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      Acesso rápido e notificações do seu amor
                    </p>
                  )}
                </div>
              </div>
              <button onClick={handleDismiss} className="p-1 text-slate-400 hover:text-slate-600" aria-label="Fechar">
                <X size={20} />
              </button>
            </div>
            {!isIOS && (
              <div className="mt-4 flex gap-2">
                <button
                  onClick={async () => {
                    if (await install()) setVisible(false);
                  }}
                  className="btn-primary flex-1 flex items-center justify-center gap-2"
                >
                  <Download size={18} /> Instalar
                </button>
                <button onClick={handleDismiss} className="btn-secondary flex-1">
                  Agora não
                </button>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
