'use strict';
// Keeps a copy of the app's own files so it opens at once, and shows notifications. It never stores your key, list or prices.
const BOX = 'app', HOME = new URL('./', self.registration.scope).href;
async function update() { // fetch the newest page; when it changed, store it together with the files it names
  const box = await caches.open(BOX), r = await fetch(HOME, { cache: 'no-cache' }); if (!r.ok) throw new Error('No answer');
  const text = await r.clone().text(), old = await box.match(HOME), was = old ? await old.text() : '';
  if (text !== was) {
    const files = [...text.matchAll(/(?:src|href)="((?:app|icon)[^"]+)"/g)].map(m => new URL(m[1], HOME).href), got = await Promise.all(files.map(f => fetch(f, { cache: 'no-cache' }))); if (got.some(x => !x.ok)) throw new Error('Not complete');
    await Promise.all(files.map((f, i) => box.put(f, got[i]))); await box.put(HOME, r.clone());
    for (const k of await box.keys()) if (k.url !== HOME && !files.includes(k.url)) await box.delete(k);
    if (was) for (const c of await self.clients.matchAll({ type: 'window', includeUncontrolled: true })) c.postMessage({ fresh: true });
  }
  return r;
}
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim().then(() => update().catch(() => {}))));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || !u.href.startsWith(HOME)) return;
  if (e.request.mode === 'navigate' && u.origin + u.pathname === HOME) {
    const fresh = update(); e.waitUntil(fresh.catch(() => {}));
    e.respondWith(caches.open(BOX).then(b => b.match(HOME)).then(hit => hit || fresh.catch(() => fetch(e.request))));
  } else e.respondWith(caches.open(BOX).then(b => b.match(e.request)).then(hit => hit || fetch(e.request)));
});
self.addEventListener('push', e => {
  let n = {}; try { n = e.data.json().notification || {}; } catch {}
  e.waitUntil(self.registration.showNotification(n.title || 'PS5 Prices', { body: n.body || '', icon: 'icon-180.png', lang: 'en', data: n.navigate || '' }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const to = String(e.notification.data || '').startsWith(self.registration.scope) ? e.notification.data : self.registration.scope;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async L => { if (!L.length) return self.clients.openWindow(to); await L[0].focus(); L[0].postMessage({ g: new URL(to).searchParams.get('g') }); }));
});
