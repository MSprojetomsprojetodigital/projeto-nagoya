// Service worker da página "Discurso fora".
// Só cuida dos arquivos dessa página. O quadro e o coordenador passam direto, sem cópia guardada.
// Sempre busca a versão mais nova na internet; usa a cópia salva só quando estiver sem conexão.
const CACHE = "discurso-fora-v3";
const ARQUIVOS = ["discurso-fora.html", "discurso-fora.webmanifest", "icone-fora-192.png", "icone-fora-512.png", "icone-fora-180.png"];
const BASE = new URL("./", self.location).href;
const DESTE_APP = new Set(ARQUIVOS.map(a => BASE + a));

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(nomes => Promise.all(nomes.filter(n => n !== CACHE).map(n => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || !DESTE_APP.has(url.origin + url.pathname)) return;
  e.respondWith(
    fetch(req, { cache: "no-cache" })
      .then(resp => {
        if (resp.ok) {
          const copia = resp.clone();
          caches.open(CACHE).then(c => c.put(url.pathname, copia));
        }
        return resp;
      })
      .catch(() => caches.match(url.pathname))
  );
});
