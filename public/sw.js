const CACHE = 'reparte-shell-v9';
const ASSETS = ['/', '/styles.css', '/app.js', '/pix-validation.js', '/icons.js', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png', '/fonts/DMSans-Regular.ttf', '/fonts/DMSans-Bold.ttf', '/bank-logos/agibank.png', '/bank-logos/banco-abc-brasil.png', '/bank-logos/banco-bmg.png', '/bank-logos/banco-bv.png', '/bank-logos/banco-do-brasil.png', '/bank-logos/banco-inter.png', '/bank-logos/banco-original.png', '/bank-logos/banco-pan.png', '/bank-logos/banco-safra.png', '/bank-logos/banco-votorantim.png', '/bank-logos/banrisul.png', '/bank-logos/bradesco.png', '/bank-logos/btg-pactual.png', '/bank-logos/caixa-economica-federal.png', '/bank-logos/c6-bank.png', '/bank-logos/citi.png', '/bank-logos/cora.png', '/bank-logos/creditas.png', '/bank-logos/digio.png', '/bank-logos/itau-unibanco.png', '/bank-logos/mercado-pago.png', '/bank-logos/neon.png', '/bank-logos/nubank.png', '/bank-logos/pagbank.png', '/bank-logos/picpay.png', '/bank-logos/santander.png', '/bank-logos/sicoob.png', '/bank-logos/sicredi.png', '/bank-logos/stone.png', '/bank-logos/will-bank.png'];
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;
  event.respondWith(caches.match(request).then((cached) => cached || fetch(request)));
});
