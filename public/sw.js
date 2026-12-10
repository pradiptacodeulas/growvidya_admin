// Growvidya SaaS Admin Service Worker for Web Push Notifications
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  let notificationData = {
    title: 'Growvidya Support Alert',
    body: 'You have a new support ticket update.',
    icon: '/favicon.jpg',
    badge: '/favicon.jpg',
    data: { url: '/support-tickets' },
  };

  try {
    if (event.data) {
      const parsed = event.data.json();
      notificationData = {
        title: parsed.title || notificationData.title,
        body: parsed.body || notificationData.body,
        icon: '/favicon.jpg',
        badge: '/favicon.jpg',
        data: parsed.data || notificationData.data,
        tag: parsed.tag || parsed.data?.tag || null,
      };
    }
  } catch {
    if (event.data) {
      notificationData.body = event.data.text();
    }
  }

  const determinedTag =
    notificationData.tag ||
    notificationData.data?.tag ||
    `saas-support-${notificationData.data?.ticketId || 'alert'}`;

  const options = {
    body: notificationData.body,
    icon: notificationData.icon,
    badge: notificationData.badge,
    vibrate: [200, 100, 200],
    data: notificationData.data,
    tag: determinedTag,
    renotify: true,
  };

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      // Forward every push to open SaaS Admin tabs so they play chime + show in-app toast + refresh badge
      let hasFocusedVisibleTab = false;
      for (const client of clientList) {
        if (client.focused && client.visibilityState === 'visible') {
          hasFocusedVisibleTab = true;
        }
        client.postMessage({
          type: 'GROWVIDYA_SAAS_PUSH_RECEIVED',
          payload: notificationData,
        });
      }

      // Suppress duplicate OS-level banner when an admin tab is already focused in front of the user
      if (hasFocusedVisibleTab) {
        return;
      }

      return self.registration.showNotification(notificationData.title, options);
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const rawTargetUrl = event.notification.data?.url || '/support-tickets';
  const resolvedTarget = new URL(rawTargetUrl, self.location.origin);
  const targetPathAndSearch = `${resolvedTarget.pathname}${resolvedTarget.search}`;

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      // 1. Prefer focusing a tab already open to the exact notification destination
      for (const client of clientList) {
        try {
          const clientUrl = new URL(client.url);
          if (`${clientUrl.pathname}${clientUrl.search}` === targetPathAndSearch && 'focus' in client) {
            return client.focus();
          }
        } catch {
          // Ignore malformed client URLs
        }
      }

      // 2. Otherwise focus an existing same-origin SaaS Admin tab and navigate it
      for (const client of clientList) {
        if ('focus' in client) {
          if ('navigate' in client) {
            return client.focus().then(() => client.navigate(resolvedTarget.href));
          }
          return client.focus();
        }
      }

      // 3. No open tab: open a new window
      if (self.clients.openWindow) {
        return self.clients.openWindow(resolvedTarget.href);
      }
    })
  );
});
