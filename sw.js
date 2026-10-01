// ============================================================
// SERVICE WORKER: INNOVANET ADMIN PWA (NETWORK-FIRST ESTRICTO)
// Garantiza que la app siempre ejecute la versión más reciente
// ============================================================
const CACHE_NAME = 'innovanet-admin-v1.2';
const STATIC_ASSETS = [
    './',
    './index.html',
    './manifest.json',
    './assets/icon-512x512.png'
];

// 1. Instalación: Activar de inmediato sin esperar
self.addEventListener('install', (event) => {
    self.skipWaiting();
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            return cache.addAll(STATIC_ASSETS).catch((err) => {
                console.warn('Advertencia precarga caché admin:', err);
            });
        })
    );
});

// 2. Activación: Limpiar versiones antiguas y tomar control instantáneo
self.addEventListener('activate', (event) => {
    event.waitUntil(
        Promise.all([
            caches.keys().then((keys) => {
                return Promise.all(
                    keys.map((key) => {
                        if (key !== CACHE_NAME) {
                            return caches.delete(key);
                        }
                    })
                );
            }),
            self.clients.claim()
        ])
    );
});

// 3. Estrategia: Network-First (Red primero, caché solo en caso de desconexión)
self.addEventListener('fetch', (event) => {
    const url = new URL(event.request.url);

    // 🔥 REGLA DE ORO: Las llamadas a la API (PHP, Google Script) NUNCA se cachean
    if (url.pathname.endsWith('.php') || url.hostname.includes('onrender.com') || url.hostname.includes('script.google.com') || event.request.method !== 'GET') {
        return; // Petición directa a la red sin pasar por el Service Worker
    }

    event.respondWith(
        fetch(event.request)
            .then((networkResponse) => {
                // Si la red responde correctamente, actualizamos la copia en caché silenciosamente
                if (networkResponse && networkResponse.status === 200) {
                    const responseClone = networkResponse.clone();
                    caches.open(CACHE_NAME).then((cache) => {
                        cache.put(event.request, responseClone);
                    });
                }
                return networkResponse;
            })
            .catch(() => {
                // Solo si se cae el internet, respondemos desde la caché local
                return caches.match(event.request);
            })
    );
});
