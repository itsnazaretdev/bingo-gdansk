// Copia para funcionar sin conexión. Solo guarda archivos de la propia web que respondan bien.
const CACHE = "bingo-gdn-v15";
const FILES = [
  "./", "index.html", "styles.css", "app.js", "sync.js", "config.js", "vendor/supabase.js",
  "manifest.webmanifest", "icon.svg", "icon-192.png", "icon-512.png", "apple-touch-icon.png",
  "fonts/fonts.css",
  "fonts/AtkinsonHyperlegible-400-latin.woff2", "fonts/AtkinsonHyperlegible-400-latin-ext.woff2",
  "fonts/AtkinsonHyperlegible-700-latin.woff2", "fonts/AtkinsonHyperlegible-700-latin-ext.woff2",
  "fonts/BricolageGrotesque-600-latin.woff2", "fonts/BricolageGrotesque-600-latin-ext.woff2",
  "fonts/BricolageGrotesque-800-latin.woff2", "fonts/BricolageGrotesque-800-latin-ext.woff2",
  "img/ciudad.jpg", "img/neptuno.jpg", "img/zuraw.jpg", "img/mariacka.jpg", "img/pierogi.jpg",
  "img/malbork.jpg", "img/avion.jpg", "img/maluch.jpg", "img/lago.jpg", "img/sopot.jpg"
];
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); });
self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())
));
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    fetch(req).then(r => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return r;
    }).catch(() => caches.match(req).then(m => m || (req.mode === "navigate" ? caches.match("index.html") : Response.error())))
  );
});
