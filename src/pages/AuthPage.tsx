// ============================================
// PÁGINA DE AUTENTICAÇÃO - MOODLINK
// ============================================

import { useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Mail, Chrome, Heart, Sparkles, ArrowRight, CheckCircle, type LucideIcon } from 'lucide-react';
import { Button, Input } from '@/components/ui/Button';
import { useAuthActions } from '@/hooks/useAuth';
import { useAppStore, useAuth } from '@/stores/useAppStore';
import { cn } from '@/lib/utils';

export function AuthPage() {
  const { signInWithEmail, signInWithGoogle } = useAuthActions();
  const { authState, user } = useAuth();
  const { setError } = useAppStore();

  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleEmailSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;

    setLoading(true);
    setError(null);

    const { error } = await signInWithEmail(email.trim());
    setLoading(false);

    if (error) {
      setError(error.message);
    } else {
      setSent(true);
    }
  }, [email, signInWithEmail, setError]);

  const handleGoogleSignIn = useCallback(async () => {
    setLoading(true);
    setError(null);

    const { error } = await signInWithGoogle();
    setLoading(false);

    if (error) {
      setError(error.message);
    }
  }, [signInWithGoogle, setError]);

  // Se já autenticado, redirecionar (feito pelo router)
  if (authState === 'authenticated' || authState === 'paired') {
    return null; // O App.tsx fará o redirect
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="min-h-screen flex flex-col"
    >
      {/* Background decorativo */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary-500/10 via-transparent to-accent-500/10" />
      <div className="absolute top-0 right-0 w-72 h-72 bg-primary-500/10 rounded-full blur-3xl -translate-x-1/2 translate-y-1/2" />
      <div className="absolute bottom-0 left-0 w-72 h-72 bg-accent-500/10 rounded-full blur-3xl translate-x-1/2 -translate-y-1/2" />

      <main className="relative flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          {/* Logo/Icon */}
          <motion.div
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 200, damping: 15, delay: 0.1 }}
            className="flex justify-center mb-8"
          >
            <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center shadow-soft-lg">
              <Heart size={40} className="text-white" />
            </div>
          </motion.div>

          {/* Título */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-center mb-8"
          >
            <h1 className="font-display font-bold text-3xl text-slate-900 dark:text-slate-100 mb-2">
              MoodLink
            </h1>
            <p className="text-slate-500 dark:text-slate-400">
              {sent ? 'Verifique seu e-mail para entrar' : 'Compartilhe seu humor com quem você ama'}
            </p>
          </motion.div>

          {/* Card de Login */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="card-glass p-6 space-y-4"
          >
            {!sent ? (
              <>
                {/* Email Login */}
                <form onSubmit={handleEmailSubmit} className="space-y-4">
                  <div>
                    <label htmlFor="email" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Seu e-mail
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                      <input
                        id="email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="voce@exemplo.com"
                        className={cn(
                          'w-full pl-10 pr-4 py-3.5 bg-white dark:bg-slate-800 border rounded-2xl',
                          'text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500',
                          'focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500',
                          'border-slate-200 dark:border-slate-700'
                        )}
                        inputMode="email"
                        autoComplete="email"
                        required
                        disabled={loading}
                      />
                    </div>
                  </div>

                  <Button type="submit" fullWidth size="lg" loading={loading}>
                    <ArrowRight size={20} />
                    {loading ? 'Enviando...' : 'Entrar com link mágico'}
                  </Button>
                </form>

                {/* Divider */}
                <div className="relative my-4">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-slate-200 dark:border-slate-700" />
                  </div>
                  <div className="relative flex justify-center text-sm">
                    <span className="px-4 bg-white/80 dark:bg-slate-900/80 text-slate-500 dark:text-slate-400">
                      ou continue com
                    </span>
                  </div>
                </div>

                {/* Google Login */}
                <Button
                  variant="secondary"
                  fullWidth
                  size="lg"
                  onClick={handleGoogleSignIn}
                  loading={loading}
                  disabled={loading}
                >
                  <Chrome size={20} />
                  Continuar com Google
                </Button>
              </>
            ) : (
              // Email sent state
              <div className="text-center py-8">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 200, damping: 15 }}
                  className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-green-100 dark:bg-green-900/30 mb-4"
                >
                  <CheckCircle size={32} className="text-green-600 dark:text-green-400" />
                </motion.div>

                <h2 className="font-display font-bold text-xl mb-2">
                  Link enviado! ✨
                </h2>
                <p className="text-slate-500 dark:text-slate-400 mb-4">
                  Enviamos um link mágico para <strong>{email}</strong>
                </p>
                <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
                  Verifique sua caixa de entrada (e spam) e clique no link para entrar.
                </p>

                <Button variant="secondary" fullWidth onClick={() => setSent(false)}>
                  <Sparkles size={20} className="mr-2" />
                  Usar outro e-mail
                </Button>
              </div>
            )}
          </motion.div>

          {/* Features */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="mt-8 grid grid-cols-3 gap-4 text-center"
          >
            <FeatureIcon icon={Heart} label="Humores" color="text-red-500" />
            <FeatureIcon icon={Sparkles} label="Desenhos" color="text-warm-500" />
            <FeatureIcon icon={Mail} label="Mensagens" color="text-primary-500" />
          </motion.div>

          {/* Footer */}
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
            className="mt-10 text-center text-sm text-slate-500 dark:text-slate-400"
          >
            Ao continuar, você concorda com nossos{' '}
            <a href="#" className="text-primary-600 dark:text-primary-400 hover:underline">Termos de Uso</a>
            {' '}e{' '}
            <a href="#" className="text-primary-600 dark:text-primary-400 hover:underline">Política de Privacidade</a>
          </motion.p>
        </div>
      </main>
    </motion.div>
  );
}

function FeatureIcon({ icon: Icon, label, color }: { icon: LucideIcon; label: string; color: string }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <div className={cn('w-12 h-12 rounded-xl flex items-center justify-center', `${color}/10`)}>
        <Icon size={24} className={color} />
      </div>
      <span className="text-xs font-medium text-slate-600 dark:text-slate-400">{label}</span>
    </div>
  );
}