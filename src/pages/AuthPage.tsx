// ============================================
// PÁGINA DE LOGIN (USUÁRIO + SENHA) - MOODLINK
// ============================================

import { useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { User, Lock, Eye, EyeOff, Heart, Sparkles, MessageCircle, ArrowRight, type LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useAuthActions } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';

const FIELD =
  'w-full pl-10 py-3.5 bg-white dark:bg-slate-800 border rounded-2xl border-slate-200 dark:border-slate-700 ' +
  'text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 ' +
  'focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500';

export function AuthPage() {
  const { signInWithUsername } = useAuthActions();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (loading) return;
      setLoading(true);
      setError(null);
      const { error } = await signInWithUsername(username, password);
      setLoading(false);
      // Em caso de sucesso o listener de auth leva o usuário para o app
      if (error) setError(error);
    },
    [username, password, loading, signInWithUsername]
  );

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="min-h-screen flex flex-col">
      <div className="absolute inset-0 bg-gradient-to-br from-primary-500/10 via-transparent to-accent-500/10" />

      <main className="relative flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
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

          <div className="text-center mb-8">
            <h1 className="font-display font-bold text-3xl text-slate-900 dark:text-slate-100 mb-2">MoodLink</h1>
            <p className="text-slate-500 dark:text-slate-400">Compartilhe seu humor com quem você ama</p>
          </div>

          <motion.form
            onSubmit={handleSubmit}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="card-glass p-6 space-y-4"
          >
            <div>
              <label htmlFor="username" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Nome de usuário
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                <input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="ex: joao"
                  className={cn(FIELD, 'pr-4')}
                  autoComplete="username"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  required
                  disabled={loading}
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Senha
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="mínimo 6 caracteres"
                  className={cn(FIELD, 'pr-12')}
                  autoComplete="current-password"
                  required
                  minLength={6}
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400"
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            {error && (
              <p role="alert" className="text-sm text-red-600 dark:text-red-400">
                {error}
              </p>
            )}

            <Button type="submit" fullWidth size="lg" loading={loading}>
              <ArrowRight size={20} />
              {loading ? 'Entrando...' : 'Entrar'}
            </Button>

            <p className="text-xs text-center text-slate-500 dark:text-slate-400">
              Primeira vez? É só escolher um usuário e uma senha: a conta é criada automaticamente.
            </p>
          </motion.form>

          <div className="mt-8 grid grid-cols-3 gap-4 text-center">
            <FeatureIcon icon={Heart} label="Humores" color="text-red-500" />
            <FeatureIcon icon={Sparkles} label="Desenhos" color="text-warm-500" />
            <FeatureIcon icon={MessageCircle} label="Mensagens" color="text-primary-500" />
          </div>
        </div>
      </main>
    </motion.div>
  );
}

function FeatureIcon({ icon: Icon, label, color }: { icon: LucideIcon; label: string; color: string }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-slate-100 dark:bg-slate-800">
        <Icon size={24} className={color} />
      </div>
      <span className="text-xs font-medium text-slate-600 dark:text-slate-400">{label}</span>
    </div>
  );
}
