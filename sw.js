/* Makes the site installable as an app. It keeps no copy of the pages, so the app is always the newest version;
   without internet it only shows a short message instead of the browser's error page. */
const OFFLINE = `<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Royal Garden</title><body style="font:16px system-ui,sans-serif;margin:0;min-height:100vh;display:grid;place-content:center;text-align:center;padding:24px;color:#16201c"><h1 style="font-size:22px;margin:0 0 8px">No internet</h1><p style="margin:0 0 20px;color:#5f6c66">Turn on mobile data or Wi-Fi, then try again.</p><button onclick="location.reload()" style="font:600 16px system-ui,sans-serif;padding:13px 22px;border:0;border-radius:12px;background:#5b3486;color:#fff">Try again</button></body></html>`;
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => {
  if (e.request.mode !== "navigate") return;
  e.respondWith(fetch(e.request).catch(() => new Response(OFFLINE, { headers: { "Content-Type": "text/html; charset=utf-8" } })));
});
