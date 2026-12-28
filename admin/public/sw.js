/*
 * Mint+ Admin service worker. Exists so the admin can be installed as an app. It deliberately
 * caches nothing: admin data must always be live, and new builds must show up immediately.
 * Page loads go to the network; only when the phone is offline do we answer with a small notice.
 */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  if (event.request.mode !== 'navigate') return;
  event.respondWith(
    fetch(event.request).catch(
      () =>
        new Response(
          '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Mint+ Admin</title>' +
            '<body style="font-family:system-ui,sans-serif;display:grid;place-items:center;min-height:90vh;margin:0;text-align:center;color:#334155">' +
            '<div><h1 style="font-size:20px">You are offline</h1><p>Mint+ Admin needs an internet connection.</p>' +
            '<button onclick="location.reload()" style="padding:10px 18px;border:0;border-radius:8px;background:#c31f19;color:#fff;font-weight:600">Try again</button></div>',
          { headers: { 'Content-Type': 'text/html; charset=utf-8' } },
        ),
    ),
  );
});
