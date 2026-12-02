// ============================================
// HOOK PWA - MOODLINK
// ============================================

import { useEffect, useCallback, useState } from 'react';
import { useAppStore } from '@/stores/useAppStore';
import { getInstallPromptDismissed, setInstallPromptDismissed } from '@/lib/utils';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function usePWA() {
  const { setInstallPromptAvailable, installPromptAvailable, deferredPrompt } = useAppStore();
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    // Detectar iOS
    setIsIOS(/iPad|iPhone|iPod/.test(navigator.userAgent));

    // Detectar se já está instalado (PWA)
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches ||
                         (window.navigator as any).standalone === true;
    setIsInstalled(isStandalone);

    // Listener para beforeinstallprompt (Chrome/Edge)
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      const promptEvent = e as BeforeInstallPromptEvent;

      // Não mostrar se já instalou
      if (isStandalone) return;

      setInstallPromptAvailable(true, promptEvent);
    };

    // Listener para appinstalled
    const handleAppInstalled = () => {
      setIsInstalled(true);
      setInstallPromptAvailable(false, null);
      setInstallPromptDismissed();
      console.log('🎉 MoodLink instalado com sucesso!');
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    // Verificar se há prompt salvo (para navegadores que disparam antes do load)
    // Nota: beforeinstallprompt não pode ser verificado retroativamente

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, [setInstallPromptAvailable]);

  const install = useCallback(async () => {
    if (!deferredPrompt) return false;

    try {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;

      if (outcome === 'accepted') {
        setInstallPromptAvailable(false, null);
        setInstallPromptDismissed();
        return true;
      }
      return false;
    } catch (error) {
      console.error('Erro ao instalar:', error);
      return false;
    }
  }, [deferredPrompt, setInstallPromptAvailable]);

  // Dispensar vale só para esta sessão (o componente guarda isso em sessionStorage)
  const dismiss = useCallback(() => {
    setInstallPromptAvailable(false, null);
  }, [setInstallPromptAvailable]);

  // Para iOS - mostrar instruções de "Adicionar à Tela de Início"
  const showIOSInstallInstructions = useCallback(() => {
    // Isso seria um modal customizado no componente
    console.log('Mostrar instruções iOS');
  }, []);

  return {
    isInstalled,
    isIOS,
    installPromptAvailable,
    install,
    dismiss,
    showIOSInstallInstructions,
  };
}

// ============================================
// HOOK PARA OFFLINE QUEUE
// ============================================

interface QueuedAction {
  id: string;
  type: 'mood' | 'reaction';
  data: any;
  timestamp: number;
  retries: number;
}

export function useOfflineQueue() {
  const { isOnline } = useAppStore();

  const queueAction = useCallback((type: 'mood' | 'reaction', data: any) => {
    const queue = getQueue();
    queue.push({
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      type,
      data,
      timestamp: Date.now(),
      retries: 0,
    });
    saveQueue(queue);
  }, []);

  const processQueue = useCallback(async (processFn: (action: QueuedAction) => Promise<boolean>) => {
    if (!isOnline) return;

    const queue = getQueue();
    if (queue.length === 0) return;

    const remaining: QueuedAction[] = [];

    for (const action of queue) {
      try {
        const success = await processFn(action);
        if (!success) {
          action.retries++;
          if (action.retries < 3) remaining.push(action);
        }
      } catch {
        action.retries++;
        if (action.retries < 3) remaining.push(action);
      }
    }

    saveQueue(remaining);
  }, [isOnline]);

  return { queueAction, processQueue };
}

function getQueue(): QueuedAction[] {
  try {
    const stored = localStorage.getItem('moodlink_offline_queue');
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

function saveQueue(queue: QueuedAction[]) {
  localStorage.setItem('moodlink_offline_queue', JSON.stringify(queue));
}

// ============================================
// HOOK PARA PUSH NOTIFICATIONS (WEB PUSH)
// ============================================

export function usePushNotifications() {
  const { user } = useAppStore();
  const [subscription, setSubscription] = useState<PushSubscription | null>(null);
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if ('Notification' in window) {
      setPermission(Notification.permission);
    }
    // Verificar subscription existente
    checkExistingSubscription();
  }, []);

  const checkExistingSubscription = async () => {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) return;

    try {
      const registration = await navigator.serviceWorker.ready;
      const existingSubscription = await registration.pushManager.getSubscription();
      if (existingSubscription) setSubscription(existingSubscription);
    } catch (error) {
      console.error('Erro ao verificar subscription:', error);
    }
  };

  const subscribe = useCallback(async () => {
    if (!user) return { error: 'Usuário não logado' };
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      return { error: 'Push não suportado' };
    }

    setLoading(true);
    setPermission(Notification.permission);

    try {
      // Solicitar permissão
      if (Notification.permission !== 'granted') {
        const perm = await Notification.requestPermission();
        setPermission(perm);
        if (perm !== 'granted') {
          setLoading(false);
          return { error: 'Permissão negada' };
        }
      }

      const registration = await navigator.serviceWorker.ready;

      // VAPID public key (precisa ser configurada no .env)
      const vapidPublicKey = import.meta.env.VITE_VAPID_PUBLIC_KEY;
      if (!vapidPublicKey) {
        setLoading(false);
        return { error: 'VAPID key não configurada' };
      }

      // Converter base64 para Uint8Array
      const applicationServerKey = urlBase64ToUint8Array(vapidPublicKey);

      const newSubscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey,
      });

      setSubscription(newSubscription);

      // Enviar para backend
      const { savePushToken } = await import('@/lib/supabase');
      await savePushToken(user.id, JSON.stringify(newSubscription.toJSON()));

      setLoading(false);
      return { subscription: newSubscription };
    } catch (error) {
      setLoading(false);
      return { error: error instanceof Error ? error.message : 'Erro desconhecido' };
    }
  }, [user]);

  const unsubscribe = useCallback(async () => {
    if (!subscription || !user) return;

    setLoading(true);
    try {
      await subscription.unsubscribe();
      setSubscription(null);

      const { removePushToken } = await import('@/lib/supabase');
      await removePushToken(user.id);
    } catch (error) {
      console.error('Erro ao remover subscription:', error);
    }
    setLoading(false);
  }, [subscription, user]);

  return {
    subscription,
    permission,
    loading,
    subscribe,
    unsubscribe,
    isSupported: 'serviceWorker' in navigator && 'PushManager' in window,
  };
}

// Helper para converter VAPID key
function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const out = new Uint8Array(new ArrayBuffer(rawData.length));
  for (let i = 0; i < rawData.length; i++) out[i] = rawData.charCodeAt(i);
  return out;
}