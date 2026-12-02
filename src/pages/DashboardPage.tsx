// ============================================
// PÁGINA PRINCIPAL (DASHBOARD) - MOODLINK
// ============================================

import { useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Heart, Clock, Wifi, WifiOff, Settings, Bell, Camera } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { MoodCard, ReactionButtons } from '@/components/mood/MoodCard';
import { WidgetPreview } from '@/components/mood/WidgetPreview';
import { PairingScreen } from '@/components/pairing/PairingScreen';
import { usePushNotifications } from '@/hooks/usePWA';
import { useAppStore, useAuth, useCouple, useMood, useConnection } from '@/stores/useAppStore';
import { getLatestMoodStatus, getPartnerLatestMood, createMoodStatus, createReaction } from '@/lib/supabase';
import { formatTimeAgo } from '@/lib/utils';
import { cn } from '@/lib/utils';
import { BottomNav } from '@/components/layout/BottomNav';
import type { MoodStatus } from '@/lib/types';
import { REACTION_CONFIG } from '@/lib/types';

export function DashboardPage() {
  const { authState, user } = useAuth();
  const { couple, partner, setCouple, setPartner } = useCouple();
  const { myLatestMood, partnerLatestMood, setMyLatestMood, setPartnerLatestMood } = useMood();
  const { connectionState, isOnline } = useConnection();
  const { setLoading, setError } = useAppStore();

  const { subscribe, permission, isSupported } = usePushNotifications();

  // Carregar dados iniciais
  useEffect(() => {
    if (couple && user) {
      loadMyMood();
      requestPushPermission();
    }
  }, [couple, user]);

  const loadMyMood = useCallback(async () => {
    if (!user) return;
    const { data } = await getLatestMoodStatus(user.id);
    if (data) setMyLatestMood(data);
  }, [user, setMyLatestMood]);

  const requestPushPermission = useCallback(async () => {
    if (isSupported && permission === 'default') {
      await subscribe();
    }
  }, [isSupported, permission, subscribe]);

  // Handlers
  const handleReact = useCallback(async (type: keyof typeof REACTION_CONFIG) => {
    if (!user || !couple || !partner) return;

    // Vibração imediata
    if ('vibrate' in navigator) navigator.vibrate([10, 50, 10]);

    try {
      await createReaction({
        couple_id: couple.id,
        from_user_id: user.id,
        to_user_id: partner.id,
        reaction_type: type,
      });
    } catch (error) {
      console.error('Erro ao enviar reação:', error);
    }
  }, [user, couple, partner]);

  const handleViewHistory = useCallback(() => {
    // Navegar para histórico (implementar roteamento)
    console.log('Ver histórico');
  }, []);

  const handleOpenStatus = useCallback(() => {
    // Navegar para página de status
    window.location.href = '/status';
  }, []);

  // Se não tem casal, mostrar tela de pareamento
  if (authState === 'pairing' || !couple) {
    return <PairingScreen mode="create" className="flex-1" />;
  }

  // Se casal pendente
  if (couple.status === 'pending') {
    return <PairingScreen mode="create" className="flex-1" />;
  }

  return (
    <div className="min-h-screen flex flex-col pb-safe">
      {/* Header */}
      <header className={cn(
        'sticky top-0 z-40 px-4 py-3',
        'bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl',
        'border-b border-slate-200/50 dark:border-slate-700/50'
      )}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={cn('avatar-md', partner?.avatar_color || 'avatar-gradient-1')}>
              {partner?.avatar_emoji || '👤'}
            </div>
            <div>
              <h1 className="font-display font-bold text-lg text-slate-900 dark:text-slate-100">
                {partner?.display_name || 'Parceiro'}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <span className={cn(
                  'w-1.5 h-1.5 rounded-full',
                  connectionState === 'connected' ? 'bg-green-500' :
                  connectionState === 'connecting' ? 'bg-warm-500 animate-pulse' :
                  'bg-red-500'
                )} />
                {connectionState === 'connected' ? 'Online' :
                 connectionState === 'connecting' ? 'Conectando...' : 'Offline'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            {isSupported && permission !== 'granted' && (
              <Button variant="ghost" size="icon" onClick={subscribe} aria-label="Ativar notificações">
                <Bell size={22} className="text-slate-500 dark:text-slate-400" />
              </Button>
            )}
            <Button variant="ghost" size="icon" onClick={handleOpenStatus} aria-label="Meu humor">
              <Plus size={22} />
            </Button>
            <Button variant="ghost" size="icon" aria-label="Configurações">
              <Settings size={22} />
            </Button>
          </div>
        </div>
      </header>

      {/* Conteúdo Principal */}
      <main className="flex-1 overflow-y-auto px-4 py-4 space-y-6">
        {/* Card Principal - Parceiro */}
        <AnimatePresence mode="wait">
          <motion.div
            key={partnerLatestMood?.id || 'empty'}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            <MoodCard
              partner={partner}
              mood={partnerLatestMood}
              onReact={handleReact}
              onViewHistory={handleViewHistory}
            />
          </motion.div>
        </AnimatePresence>

        {/* Preview do Widget */}
        {partner && partnerLatestMood && (
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <h2 className="font-display font-bold text-lg mb-3 px-2">
              Como aparece no widget do seu parceiro
            </h2>
            <WidgetPreview
              partner={partner}
              mood={{
                partnerName: partner.display_name,
                partnerEmoji: partner.avatar_emoji,
                partnerAvatarColor: partner.avatar_color,
                emoji: partnerLatestMood.emoji,
                message: partnerLatestMood.message,
                drawingThumb: partnerLatestMood.drawing_thumb,
                moodType: partnerLatestMood.mood_type,
                updatedAt: partnerLatestMood.created_at,
                timeAgo: formatTimeAgo(partnerLatestMood.created_at),
              }}
              size="medium"
            />
          </motion.section>
        )}

        {/* Botão de ação rápida */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Button
            variant="warm"
            fullWidth
            size="lg"
            onClick={handleOpenStatus}
            className="py-4"
          >
            <Camera size={22} className="mr-2" />
            Atualizar meu humor
          </Button>
        </motion.div>

        {/* Meu humor atual (resumo) */}
        {myLatestMood && (
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <h2 className="font-display font-bold text-lg mb-3 px-2">
              Seu humor atual
            </h2>
            <div className="card-glass p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="text-4xl">{myLatestMood.emoji}</div>
                  <div>
                    <p className="font-medium text-slate-900 dark:text-slate-100">
                      {myLatestMood.message ? `"${myLatestMood.message}"` : 'Sem mensagem'}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Atualizado {formatTimeAgo(myLatestMood.created_at)}
                    </p>
                  </div>
                </div>
                {myLatestMood.drawing_thumb && (
                  <img
                    src={myLatestMood.drawing_thumb}
                    alt="Seu desenho"
                    className="w-16 h-16 rounded-xl object-cover"
                  />
                )}
              </div>
            </div>
          </motion.section>
        )}

        {/* Espaço para bottom nav */}
        <div className="h-20" />
      </main>

      {/* Bottom Navigation */}
      <BottomNav active="home" />
    </div>
  );
}
