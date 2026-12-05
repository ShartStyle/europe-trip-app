// Keeps the app working with no signal: the app files are cached, and the
// last trip data the phone saw is served when the network is down.
const CACHE = 'trip-v7';
const SHELL = ['/', '/index.html', '/app.css', '/app.js', '/manifest.webmanifest', '/icon.svg', '/icon-180.png', '/icon-192.png', '/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).catch(() => {}));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.startsWith('/api/')) return; // the app keeps its own saved copy of the data
  // App files: use the network when it works (so updates arrive), the cache when it doesn't.
  e.respondWith(
    fetch(e.request).then(res => {
      if (res.ok && res.type === 'basic') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match(e.request).then(r => r || caches.match('/index.html')))
  );
});

// Family "I'm lost" alerts. The push carries no data; the phone asks the app who sent it.
self.addEventListener('push', e => {
  e.waitUntil((async () => {
    let title = 'Family alert', body = 'Someone in the family needs help. Tap to open the app.', tag = 'lost', image;
    try {
      const r = await fetch('/api/alerts/latest', { credentials: 'include', cache: 'no-store' });
      const a = ((await r.json()).alerts || [])[0];
      if (a) { title = a.by + ' is lost and needs help'; body = [a.note ? '“' + a.note + '”' : '', a.lat != null ? 'Tap to see where they are.' : 'Tap to open the app.'].filter(Boolean).join(' '); tag = a.id; if (a.hasPhoto) image = '/api/alert/' + a.id + '/photo'; }
    } catch (err) {}
    await self.registration.showNotification(title, { body, tag, renotify: true, requireInteraction: true, vibrate: [400, 150, 400, 150, 800], ...(image ? { image } : {}), icon: '/icon-192.png', badge: '/icon-192.png', data: { url: '/#safety' } });
  })());
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil((async () => {
    const list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (list.length) { const c = list[0]; try { await c.navigate('/#safety'); } catch (err) {} return c.focus(); }
    return self.clients.openWindow('/#safety');
  })());
});
