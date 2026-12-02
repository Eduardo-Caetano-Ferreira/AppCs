/// <reference lib="webworker" />
// ============================================
// SERVICE WORKER - MOODLINK
// App shell offline + Web Push. Compilado pelo vite-plugin-pwa (injectManifest).
// ============================================

import { cleanupOutdatedCaches, precacheAndRoute, createHandlerBoundToURL } from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';
import { CacheFirst } from 'workbox-strategies';
import { ExpirationPlugin } from 'workbox-expiration';

declare const self: ServiceWorkerGlobalScope;

self.skipWaiting();
self.addEventListener('activate', () => self.clients.claim());

// ---------- Cache do app shell ----------
cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST);

// SPA: qualquer navegação cai no index.html (exceto rotas de API/arquivos)
registerRoute(
  new NavigationRoute(createHandlerBoundToURL('/index.html'), {
    denylist: [/^\/api\//, /\.[a-z0-9]+$/i],
  })
);

// Fontes do Google: cache longo. (Respostas do Supabase NÃO são cacheadas: são dados privados do casal.)
registerRoute(
  ({ url }) => url.origin === 'https://fonts.googleapis.com' || url.origin === 'https://fonts.gstatic.com',
  new CacheFirst({
    cacheName: 'google-fonts',
    plugins: [new ExpirationPlugin({ maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 365 })],
  })
);

// ---------- Web Push ----------
interface PushData {
  title?: string;
  body?: string;
  tag?: string;
  icon?: string;
  badge?: string;
  url?: string;
  silent?: boolean;
  data?: Record<string, unknown>;
}

self.addEventListener('push', (event) => {
  let payload: PushData = {};
  try {
    payload = event.data ? (event.data.json() as PushData) : {};
  } catch {
    payload = { body: event.data?.text() };
  }

  const title = payload.title ?? 'MoodLink 💕';
  const options: NotificationOptions & { renotify?: boolean; vibrate?: number[] } = {
    body: payload.body ?? 'Seu amor atualizou o humor',
    icon: payload.icon ?? '/icons/icon-192x192.png',
    badge: payload.badge ?? '/icons/badge-72x72.png',
    tag: payload.tag ?? 'moodlink',
    renotify: true,
    silent: payload.silent ?? false,
    vibrate: [10, 50, 10],
    data: { url: payload.url ?? '/', ...payload.data },
  };

  event.waitUntil(
    (async () => {
      // Se o app já está visível, o realtime cuida da UI — evita notificação duplicada
      const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      if (clients.some((c) => c.visibilityState === 'visible')) return;
      await self.registration.showNotification(title, options);
    })()
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL((event.notification.data?.url as string) ?? '/', self.location.origin).href;

  event.waitUntil(
    (async () => {
      const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const client of clients) {
        if ('focus' in client) {
          await client.focus();
          if ('navigate' in client) await (client as WindowClient).navigate(url);
          return;
        }
      }
      await self.clients.openWindow(url);
    })()
  );
});

// Assinatura expirada: o app se reinscreve na próxima abertura
self.addEventListener('pushsubscriptionchange', (event) => {
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      clients.forEach((c) => c.postMessage({ type: 'PUSH_SUBSCRIPTION_CHANGED' }));
    })
  );
});
