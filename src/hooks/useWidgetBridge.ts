// ============================================
// HOOK: sincroniza o último status do parceiro com os widgets
// ============================================

import { useEffect } from 'react';
import { useAppStore } from '@/stores/useAppStore';
import { WidgetSync, WIDGET_STORAGE_KEY } from '@/plugins/widgetSync';
import { formatWidgetTimeAgo } from '@/lib/utils';
import type { WidgetData } from '@/lib/types';

export function useWidgetBridge() {
  const partner = useAppStore((s) => s.partner);
  const mood = useAppStore((s) => s.partnerLatestMood);
  const authState = useAppStore((s) => s.authState);

  // Atualiza o widget sempre que o status do parceiro muda
  useEffect(() => {
    if (!partner || !mood) return;

    const data: WidgetData = {
      partnerName: partner.display_name,
      partnerEmoji: partner.avatar_emoji,
      partnerAvatarColor: partner.avatar_color,
      emoji: mood.emoji,
      message: mood.message,
      drawingThumb: mood.drawing_thumb,
      moodType: mood.mood_type,
      updatedAt: mood.created_at,
      timeAgo: formatWidgetTimeAgo(mood.created_at),
    };

    WidgetSync.saveWidgetData({ value: JSON.stringify(data) })
      .then(() => WidgetSync.reloadWidgetTimeline())
      .catch(() => undefined);
  }, [partner, mood]);

  // Ao deslogar/desparear, limpa o que o widget exibe
  useEffect(() => {
    if (authState === 'unauthenticated' || authState === 'pairing') {
      WidgetSync.saveWidgetData({ value: '{}' })
        .then(() => WidgetSync.reloadWidgetTimeline())
        .catch(() => undefined);
      try {
        localStorage.removeItem(WIDGET_STORAGE_KEY);
      } catch {
        /* ignore */
      }
    }
  }, [authState]);
}
