/* Makes the site installable as an app and quick to open.
   The app page and the Firebase files are kept on the device, so the app opens from there; on every opening the newest page is
   fetched too, and index.html is told when it changed (see "message" there). Nobody's data is kept here. */
const KEEP = "rg-app-1", PAGE = "/";
const OFFLINE = `<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Royal Garden</title><body style="font:16px system-ui,sans-serif;margin:0;min-height:100vh;display:grid;place-content:center;text-align:center;padding:24px;color:#16201c"><h1 style="font-size:22px;margin:0 0 8px">No internet</h1><p style="margin:0 0 20px;color:#5f6c66">Turn on mobile data or Wi-Fi, then try again.</p><button onclick="location.reload()" style="font:600 16px system-ui,sans-serif;padding:13px 22px;border:0;border-radius:12px;background:#5b3486;color:#fff">Try again</button></body></html>`;
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k !== KEEP) await caches.delete(k); await self.clients.claim(); })()));
/* Fetch the newest page; true when it differs from the copy on the device. */
let busy = null;
const refresh = () => busy || (busy = (async () => {
  const c = await caches.open(KEEP), old = await c.match(PAGE), res = await fetch(PAGE, { cache: "no-cache" });
  if (!res.ok || res.redirected) return false;
  const text = await res.clone().text(); if (!text.includes('<div id="app">')) return false; // a Wi-Fi login page is not the app
  const changed = !!old && (await old.text()) !== text;
  if (!old || changed) await c.put(PAGE, res);
  return changed;
})().finally(() => setTimeout(() => { busy = null; }, 10000)));
self.addEventListener("message", e => { if (e.data && e.data.t === "check") e.waitUntil(refresh().then(ch => { if (ch) e.source.postMessage({ t: "new" }); }).catch(() => { })); });
async function page() {
  const old = await (await caches.open(KEEP)).match(PAGE); if (old) return old;
  try { return await fetch(PAGE, { cache: "no-cache" }); } catch (e) { return new Response(OFFLINE, { headers: { "Content-Type": "text/html; charset=utf-8" } }); }
}
async function file(req) {
  const c = await caches.open(KEEP), old = await c.match(req.url); if (old) return old;
  const res = await fetch(req); if (res.ok && res.type !== "opaque") await c.put(req.url, res.clone()); return res;
}
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.mode === "navigate") {
    if (u.origin === location.origin && (u.pathname === "/" || u.pathname === "/index.html")) { const p = page(); e.respondWith(p); e.waitUntil(p.then(refresh).catch(() => { })); }
    else e.respondWith(fetch(e.request).catch(() => new Response(OFFLINE, { headers: { "Content-Type": "text/html; charset=utf-8" } })));
  } else if (e.request.method === "GET" && ((u.host === "www.gstatic.com" && u.pathname.startsWith("/firebasejs/")) || u.host === "fonts.googleapis.com" || u.host === "fonts.gstatic.com")) e.respondWith(file(e.request));
});
