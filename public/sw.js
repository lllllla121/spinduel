/* Spinduel service worker: makes the site installable and shows a friendly page when offline.
   Network first, so players always get the newest version when they are online. */
const CACHE = 'spinduel-v1';
const SHELL = ['/', '/index.html', '/style.css', '/party.css', '/extras.css', '/favicon.svg', '/icon-192.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(
    fetch(req).then((res) => {
      if (res.ok && SHELL.includes(url.pathname)) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req).then((hit) => hit || (req.mode === 'navigate' ? offline() : Response.error())))
  );
});
function offline() {
  return new Response(`<!DOCTYPE html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Spinduel — offline</title>
<body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#0a0a18;color:#f4f3ff;font-family:system-ui;text-align:center;padding:20px">
<div><div style="font-size:64px">📡</div><h1>You're offline</h1><p style="color:#a19fc4">Spinduel needs the internet to find opponents.<br>Reconnect and tap below.</p>
<button onclick="location.reload()" style="padding:14px 26px;border:0;border-radius:14px;font-size:17px;font-weight:700;background:linear-gradient(100deg,#29e3ff,#ff4fd8);color:#0a0a18">Try again</button></div></body>`,
    { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
