'use strict';
// Shows notifications. Newer iPhones do this by themselves; this covers the rest. It stores nothing and loads nothing.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => {
  let n = {}; try { n = e.data.json().notification || {}; } catch {}
  e.waitUntil(self.registration.showNotification(n.title || 'PS5 Prices', { body: n.body || '', icon: 'icon-180.png', lang: 'en', data: n.navigate || '' }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const to = String(e.notification.data || '').startsWith(self.registration.scope) ? e.notification.data : self.registration.scope;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async L => { if (!L.length) return self.clients.openWindow(to); await L[0].focus(); L[0].postMessage({ g: new URL(to).searchParams.get('g') }); }));
});
