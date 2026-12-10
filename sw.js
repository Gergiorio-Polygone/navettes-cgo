// Service worker – Navettes CGO (ancienne appli + version Pro), fonctionnement hors-ligne
const CACHE = "navettes-cgo-v2";
const FILES = ["./", "./index.html", "./pro.html", "./manifest.webmanifest", "./manifest-pro.webmanifest",
  "./icon-192.png", "./icon-512.png", "./icon-pro-192.png", "./icon-pro-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(f => c.add(f).catch(() => {})))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const u = new URL(req.url);
  // Bibliothèques Firebase : cache d'abord (nécessaire hors-ligne), mises en cache à la première utilisation
  if (u.hostname === "www.gstatic.com" && u.pathname.startsWith("/firebasejs/")) {
    e.respondWith(caches.match(req).then(m => m || fetch(req).then(r => {
      if (r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); }
      return r;
    })));
    return;
  }
  if (u.origin !== location.origin) return;
  // Pages de l'appli : réseau d'abord (mises à jour), cache si hors-ligne
  e.respondWith(
    fetch(req)
      .then(r => { const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); return r; })
      .catch(() => caches.match(req, { ignoreSearch: true }).then(m => m || (req.mode === "navigate" ? caches.match("./index.html") : undefined)))
  );
});
