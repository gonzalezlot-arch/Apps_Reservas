// Service worker mínimo: permite instalar la app. No guarda datos en caché
// para que siempre se muestre la información actualizada del servidor.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", () => {});
