// ============================================
// COMPONENTE PRINCIPAL - MOODLINK
// ============================================

import { useEffect, Suspense, lazy, type ReactNode } from 'react';
import { Routes, Route, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Heart } from 'lucide-react';
import { useAuthInitializer } from '@/hooks/useAuth';
import { useRealtime } from '@/hooks/useRealtime';
import { useWidgetBridge } from '@/hooks/useWidgetBridge';
import { useAppStore, useAuth } from '@/stores/useAppStore';
import { ToastProvider } from '@/components/ui/Toast';
import { PWAInstallPrompt } from '@/components/pwa/PWAInstallPrompt';
import { BottomNav } from '@/components/layout/BottomNav';
import { WidgetPreview } from '@/components/mood/WidgetPreview';
import { acceptCoupleInvite, isSupabaseConfigured } from '@/lib/supabase';
import { formatWidgetTimeAgo } from '@/lib/utils';
import type { Couple } from '@/lib/types';

// Lazy load das páginas (code splitting)
const AuthPage = lazy(() => import('@/pages/AuthPage').then((m) => ({ default: m.AuthPage })));
const DashboardPage = lazy(() => import('@/pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const MyStatusPage = lazy(() => import('@/pages/MyStatusPage').then((m) => ({ default: m.MyStatusPage })));
const SettingsPage = lazy(() => import('@/pages/SettingsPage').then((m) => ({ default: m.SettingsPage })));

const PENDING_INVITE_KEY = 'moodlink_pending_invite';

function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex flex-col items-center gap-4">
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
        className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full"
      />
      {label && <p className="font-medium text-slate-600 dark:text-slate-400">{label}</p>}
    </div>
  );
}

function PageLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <Spinner />
    </div>
  );
}

function GlobalLoader({ label }: { label?: string }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-white/90 dark:bg-slate-950/90 backdrop-blur-sm">
      <Spinner label={label} />
    </div>
  );
}

function App() {
  const { authState } = useAuth();
  const location = useLocation();

  // Listener único de autenticação (sessão, perfil, casal, online/offline)
  useAuthInitializer();
  // Realtime do casal e ponte com widgets nativos
  useRealtime();
  useWidgetBridge();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  if (authState === 'loading') return <GlobalLoader label="Carregando MoodLink..." />;

  return (
    <>
      <PWAInstallPrompt />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/auth" element={<PublicOnly><AuthPage /></PublicOnly>} />
          <Route path="/auth/callback" element={<AuthCallback />} />
          <Route path="/pair/:code" element={<PairingLinkPage />} />
          <Route path="/*" element={<ProtectedRoute><MainLayout /></ProtectedRoute>} />
        </Routes>
      </Suspense>
    </>
  );
}

// ============================================
// GUARDS
// ============================================

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { authState } = useAuth();
  if (authState === 'loading') return <GlobalLoader />;
  if (authState === 'unauthenticated') return <Navigate to="/auth" replace />;
  return <>{children}</>;
}

function PublicOnly({ children }: { children: ReactNode }) {
  const { authState } = useAuth();
  if (authState !== 'loading' && authState !== 'unauthenticated') return <Navigate to="/" replace />;
  return <>{children}</>;
}

// ============================================
// LAYOUT PRINCIPAL
// ============================================

function MainLayout() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location.pathname}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        transition={{ duration: 0.2 }}
        className="min-h-screen"
      >
        <Routes location={location}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/status" element={<MyStatusPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/widget-preview" element={<WidgetPreviewPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </motion.div>
    </AnimatePresence>
  );
}

function PageShell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col pb-24">
      <header className="sticky top-0 z-40 px-4 py-3 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-b border-slate-200/50 dark:border-slate-700/50">
        <h1 className="font-display font-bold text-lg">{title}</h1>
      </header>
      <main className="flex-1 px-4 py-8">{children}</main>
      <BottomNav />
    </div>
  );
}

// ============================================
// HISTÓRICO (humores do casal, alimentado pelo realtime)
// ============================================

function HistoryPage() {
  const moodHistory = useAppStore((s) => s.moodHistory);
  const user = useAppStore((s) => s.user);
  const partner = useAppStore((s) => s.partner);

  return (
    <PageShell title="Histórico">
      {moodHistory.length === 0 ? (
        <div className="card-glass p-8 text-center">
          <Heart size={48} className="mx-auto mb-4 text-slate-400" />
          <h2 className="font-display font-bold text-xl mb-2">Nada por aqui ainda</h2>
          <p className="text-slate-500 dark:text-slate-400">Os humores de vocês aparecerão aqui.</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {moodHistory.map((m) => {
            const mine = m.user_id === user?.id;
            return (
              <li key={m.id} className="card-glass p-4 flex items-start gap-3">
                <span className="text-3xl">{m.emoji}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">{mine ? 'Você' : partner?.display_name ?? 'Parceiro(a)'}</p>
                  {m.message && <p className="text-slate-600 dark:text-slate-300 break-words">{m.message}</p>}
                  {m.drawing_thumb && (
                    <img src={m.drawing_thumb} alt="Desenho" className="mt-2 w-24 h-24 rounded-xl object-cover bg-white" />
                  )}
                  <p className="text-xs text-slate-400 mt-1">{new Date(m.created_at).toLocaleString('pt-BR')}</p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </PageShell>
  );
}

// ============================================
// PREVIEW DO WIDGET (como o parceiro verá o meu último status)
// ============================================

function WidgetPreviewPage() {
  const user = useAppStore((s) => s.user);
  const mood = useAppStore((s) => s.myLatestMood);

  return (
    <PageShell title="Preview do Widget">
      <WidgetPreview
        partner={user}
        mood={
          mood && user
            ? {
                partnerName: user.display_name,
                partnerEmoji: user.avatar_emoji,
                partnerAvatarColor: user.avatar_color,
                emoji: mood.emoji,
                message: mood.message,
                drawingThumb: mood.drawing_thumb,
                moodType: mood.mood_type,
                updatedAt: mood.created_at,
                timeAgo: formatWidgetTimeAgo(mood.created_at),
              }
            : null
        }
      />
    </PageShell>
  );
}

// ============================================
// CALLBACK DE AUTH E LINK DE CONVITE
// ============================================

function AuthCallback() {
  const { authState } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (authState === 'unauthenticated') {
      // dá tempo ao SDK para trocar o `code` por sessão antes de desistir
      const t = setTimeout(() => navigate('/auth', { replace: true }), 4000);
      return () => clearTimeout(t);
    }
    if (authState !== 'loading') navigate('/', { replace: true });
  }, [authState, navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <Spinner label="Finalizando login..." />
    </div>
  );
}

function PairingLinkPage() {
  const { code = '' } = useParams();
  const { authState, user } = useAuth();
  const navigate = useNavigate();

  // Visitante deslogado: guarda o código e manda para o login
  useEffect(() => {
    if (authState === 'unauthenticated') {
      try {
        sessionStorage.setItem(PENDING_INVITE_KEY, code);
      } catch {
        /* ignore */
      }
      navigate('/auth', { replace: true });
    }
  }, [authState, code, navigate]);

  // Logado: aceita o convite
  useEffect(() => {
    if (authState === 'loading' || authState === 'unauthenticated' || !user) return;
    let cancelled = false;
    (async () => {
      const { data } = await acceptCoupleInvite(user.id, code.toUpperCase());
      if (cancelled) return;
      if (data) {
        const store = useAppStore.getState();
        store.setCouple(data as unknown as Couple);
        store.setAuthState('paired');
      }
      navigate('/', { replace: true });
    })();
    return () => {
      cancelled = true;
    };
  }, [authState, user, code, navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="card-glass p-8 text-center max-w-md w-full">
        <Heart size={48} className="mx-auto mb-4 text-primary-600" />
        <h2 className="font-display font-bold text-xl mb-2">Convite recebido! 💕</h2>
        <p className="text-slate-500 dark:text-slate-400">Conectando vocês dois...</p>
      </div>
    </div>
  );
}

function MissingConfig() {
  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="card-glass p-8 max-w-md w-full text-center">
        <Heart size={48} className="mx-auto mb-4 text-red-500" />
        <h2 className="font-display font-bold text-xl mb-2">Configuração pendente</h2>
        <p className="text-slate-500 dark:text-slate-400 text-sm">
          Defina <code>VITE_SUPABASE_URL</code> e <code>VITE_SUPABASE_ANON_KEY</code> nas variáveis de ambiente
          e faça um novo deploy.
        </p>
      </div>
    </div>
  );
}

export default function AppWithProviders() {
  if (!isSupabaseConfigured) return <MissingConfig />;
  return (
    <ToastProvider>
      <App />
    </ToastProvider>
  );
}
