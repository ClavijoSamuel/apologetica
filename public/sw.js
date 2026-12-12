// Service worker: lectura sin conexión. Las páginas se guardan al visitarlas.
const CACHE = 'apologetica-v1';
const RAIZ = new URL('./', self.location).pathname;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll([RAIZ, RAIZ + 'manifest.webmanifest'])).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

async function guardar(req, res) {
  if (res && res.ok && res.status === 200) (await caches.open(CACHE)).put(req, res.clone());
  return res;
}

self.addEventListener('fetch', (e) => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(RAIZ) || req.headers.has('range')) return;
  if (req.mode === 'navigate') {
    // Páginas: primero la red (para ver siempre lo último); sin conexión, la copia guardada.
    e.respondWith(fetch(req).then((r) => guardar(req, r)).catch(async () =>
      (await caches.match(req)) || (await caches.match(RAIZ)) || new Response('Sin conexión', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })));
    return;
  }
  // Recursos: copia guardada al instante y actualización en segundo plano.
  e.respondWith(caches.match(req).then((c) => {
    const red = fetch(req).then((r) => guardar(req, r)).catch(() => c);
    return c || red;
  }));
});

// «Descargar para leer sin conexión»: la página envía una lista de direcciones.
self.addEventListener('message', (e) => {
  if (e.data?.tipo !== 'descargar') return;
  const origen = e.source;
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    const urls = e.data.urls; let hechas = 0, fallos = 0;
    for (let i = 0; i < urls.length; i += 6) {
      await Promise.all(urls.slice(i, i + 6).map(async (x) => {
        try { if (!(await c.match(x))) { const r = await fetch(x); if (r.ok) await c.put(x, r); else fallos++; } } catch { fallos++; }
        hechas++;
      }));
      origen?.postMessage({ tipo: 'progreso', hechas, total: urls.length, fallos });
    }
    origen?.postMessage({ tipo: 'fin', hechas, total: urls.length, fallos });
  })());
});
