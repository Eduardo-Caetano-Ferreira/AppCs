// ============================================
// HOOK REALTIME - MOODLINK
// ============================================

import { useEffect, useCallback, useRef } from 'react';
import { supabase, subscribeToMoodStatus, subscribeToReactions, subscribeToCouple, getPartnerLatestMood, getRecentReactions, getPartnerProfile } from '@/lib/supabase';
import { useAppStore, useMood, useReactions, useCouple, useConnection } from '@/stores/useAppStore';
import { formatWidgetTimeAgo } from '@/lib/utils';
import type { MoodStatus, Reaction, WidgetData } from '@/lib/types';

export function useRealtime() {
  const { couple } = useCouple();
  const { setPartnerLatestMood, addMoodToHistory } = useMood();
  const { addReaction, setRecentReactions } = useReactions();
  const { setConnectionState } = useConnection();
  const { user } = useAppStore();

  const channelsRef = useRef<ReturnType<typeof supabase.channel>[]>([]);

  // Atualizar dados do widget para tela de bloqueio/início
  const updateWidgetData = useCallback((mood: MoodStatus | null, partnerName: string, partnerEmoji: string, partnerAvatarColor: string) => {
    if (!mood) return;

    const widgetData: WidgetData = {
      partnerName,
      partnerEmoji,
      partnerAvatarColor,
      emoji: mood.emoji,
      message: mood.message,
      drawingThumb: mood.drawing_thumb,
      moodType: mood.mood_type,
      updatedAt: mood.created_at,
      timeAgo: formatWidgetTimeAgo(mood.created_at),
    };

    // Salva no localStorage (lido pelo Service Worker / Capacitor)
    localStorage.setItem('moodlink_widget_data', JSON.stringify(widgetData));

    // Dispara evento para o Service Worker
    window.dispatchEvent(new CustomEvent('moodlink:widget-update', { detail: widgetData }));
  }, []);

  useEffect(() => {
    if (!couple || !user) return;

    setConnectionState('connecting');

    // 1. Subscrever a mood_status do casal
    const moodChannel = subscribeToMoodStatus(couple.id, (payload) => {
      const newMood = payload.new as MoodStatus;

      if (payload.eventType === 'INSERT') {
        addMoodToHistory(newMood);

        // Se é do parceiro, atualiza o card principal
        if (newMood.user_id !== user.id) {
          setPartnerLatestMood(newMood);

          // Atualiza widget data
          if (useAppStore.getState().partner) {
            const partner = useAppStore.getState().partner!;
            updateWidgetData(newMood, partner.display_name, partner.avatar_emoji, partner.avatar_color);
          }

          // Notificação local (se app em background)
          if (document.visibilityState === 'hidden') {
            showLocalNotification(newMood);
          }
        } else {
          // É meu próprio humor - atualiza meu latest
          useAppStore.getState().setMyLatestMood(newMood);
        }
      }
    });

    // 2. Subscrever reações
    const reactionChannel = subscribeToReactions(couple.id, (payload) => {
      const reaction = payload.new as Reaction;
      if (payload.eventType === 'INSERT' && reaction.to_user_id === user.id) {
        addReaction(reaction);
        // Vibração háptica
        if ('vibrate' in navigator) navigator.vibrate([10, 50, 10]);
      }
    });

    // 3. Subscrever mudanças no casal (pareamento, arquivamento)
    const coupleChannel = subscribeToCouple(couple.id, (payload) => {
      if (payload.eventType === 'UPDATE') {
        const updatedCouple = payload.new;
        useAppStore.getState().setCouple(updatedCouple);

        if (updatedCouple.status === 'active' && payload.old.status === 'pending') {
          useAppStore.getState().setAuthState('paired');
          // Carregar o perfil do parceiro recém-conectado
          getPartnerProfile(user.id, updatedCouple.id).then(({ data }) => {
            if (data) useAppStore.getState().setPartner(data);
          });
        } else if (updatedCouple.status === 'archived') {
          useAppStore.getState().setAuthState('authenticated');
          useAppStore.getState().clearCouple();
        }
      }
    });

    channelsRef.current = [moodChannel, reactionChannel, coupleChannel];

    // Carregar dados iniciais
    loadInitialData();

    setConnectionState('connected');

    return () => {
      channelsRef.current.forEach(channel => supabase.removeChannel(channel));
      channelsRef.current = [];
      setConnectionState('disconnected');
    };
  }, [couple, user, setConnectionState, addMoodToHistory, setPartnerLatestMood, addReaction, updateWidgetData]);

  const loadInitialData = async () => {
    if (!couple || !user) return;

    try {
      // Último humor do parceiro
      const { data: partnerMood } = await getPartnerLatestMood(user.id);
      if (partnerMood) {
        const mood = partnerMood as unknown as MoodStatus;
        setPartnerLatestMood(mood);
        if (useAppStore.getState().partner) {
          const partner = useAppStore.getState().partner!;
          updateWidgetData(mood, partner.display_name, partner.avatar_emoji, partner.avatar_color);
        }
      }

      // Minhas reações recentes
      const { data: reactions } = await getRecentReactions(couple.id);
      if (reactions) setRecentReactions(reactions as Reaction[]);

    } catch (error) {
      console.error('Erro ao carregar dados iniciais:', error);
    }
  };

  return { loadInitialData };
}

// Notificação local (Web Notifications API)
function showLocalNotification(mood: MoodStatus) {
  if (!('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  const partner = useAppStore.getState().partner;
  if (!partner) return;

  let body = '';
  if (mood.mood_type === 'drawing') body = '🎨 Te enviou um desenho!';
  else if (mood.message) body = mood.message;
  else body = `${mood.emoji} Atualizou o humor`;

  new Notification(`${partner.display_name} ${partner.avatar_emoji}`, {
    body,
    icon: '/icons/icon-192x192.png',
    badge: '/icons/badge-72x72.png',
    tag: `mood-${mood.id}`,
    requireInteraction: false,
    silent: false,
    data: { moodId: mood.id, coupleId: mood.couple_id },
  });
}

// Hook para solicitar permissão de notificação
export function useNotificationPermission() {
  const requestPermission = useCallback(async () => {
    if (!('Notification' in window)) return false;
    if (Notification.permission === 'granted') return true;
    if (Notification.permission === 'denied') return false;

    const permission = await Notification.requestPermission();
    return permission === 'granted';
  }, []);

  return { requestPermission };
}