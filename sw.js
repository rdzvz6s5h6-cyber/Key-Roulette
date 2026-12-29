// Sidan hämtas från nätet när den öppnas eller laddas om. Utan nät, eller efter WAIT ms, visas den sparade.
const CACHE = "key-roulette-32";
const WAIT = 2500;
const FILES = ["./", "manifest.webmanifest", "icon-192.png", "icon-512.png"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith("key-roulette-") && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || !e.request.url.startsWith(self.registration.scope)) return;
  const page = e.request.mode === "navigate", key = page ? "./" : e.request;
  const cache = caches.open(CACHE);
  const net = fetch(page ? new Request("./", { cache: "no-cache" }) : e.request)
    .then(async r => { if (r.ok) await (await cache).put(key, r.clone()); return r; });
  e.waitUntil(net.catch(() => {}));
  e.respondWith((async () => {
    const hit = await (await cache).match(key);
    if (!hit) return net;
    if (!page) return hit;
    return Promise.race([net.then(r => r.ok ? r : hit).catch(() => hit), new Promise(ok => setTimeout(ok, WAIT, hit))]);
  })());
});
