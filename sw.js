// Fresh copy when online, saved copy when offline. Raise the number in C when the file list changes.
const C = 'rainy-day-5', F = ['./', 'index.html', 'home.js', 'kit.js', 'kit3d.js', 'kit3d.css', 'simkit.js', 'simkit.css', 'lib/three.min.js', 'lib/three-r128.min.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png',
  'art/otter-kitchen.webp', 'art/last-light.webp', 'art/edgework.webp', 'art/dry-tide.webp',
  'art/brinehollow.webp', 'games/brinehollow/index.html', 'games/brinehollow/js/data.js', 'games/brinehollow/js/art.js', 'games/brinehollow/js/world.js', 'games/brinehollow/js/game.js', 'games/brinehollow/js/ui.js',
  'art/strait-lines.webp', 'games/strait-lines/index.html', 'games/strait-lines/js/data.js', 'games/strait-lines/js/sim.js', 'games/strait-lines/js/view.js',
  'art/tall-kampong.webp', 'games/tall-kampong/index.html', 'games/tall-kampong/js/data.js', 'games/tall-kampong/js/sim.js', 'games/tall-kampong/js/view.js',
  'art/queue-number.webp', 'games/queue-number/index.html', 'games/queue-number/js/data.js', 'games/queue-number/js/sim.js', 'games/queue-number/js/view.js',
  'art/kopi-putt.webp', 'games/kopi-putt/index.html', 'games/kopi-putt/rules.js', 'games/kopi-putt/game.js',
  'art/hornbill.webp', 'games/hornbill/index.html', 'games/hornbill/rules.js', 'games/hornbill/game.js',
  'art/lapis.webp', 'games/lapis/index.html', 'games/lapis/rules.js', 'games/lapis/game.js',
  'art/satay-four.webp', 'games/satay-four/index.html', 'games/satay-four/rules.js', 'games/satay-four/game.js',
  'art/paper-boat.webp', 'art/durian-drop.webp', 'art/postmark.webp', 'art/tin-roof.webp',
  'games/paper-boat/index.html', 'games/paper-boat/rules.js', 'games/paper-boat/game.js',
  'games/durian-drop/index.html', 'games/durian-drop/rules.js', 'games/durian-drop/game.js',
  'games/postmark/index.html', 'games/postmark/rules.js', 'games/postmark/levels.js', 'games/postmark/game.js',
  'games/tin-roof/index.html', 'games/tin-roof/song.js', 'games/tin-roof/game.js',
  'games/otter-kitchen/index.html', 'games/last-light/index.html', 'games/dry-tide/index.html', 'games/dry-tide/peerjs.min.js',
  'games/edgework/index.html', 'games/edgework/style.css', 'games/edgework/engine.js', 'games/edgework/art.js', 'games/edgework/game.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('rainy-day-') && n !== C).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(C).then(x => x.put(e.request, c))); } return r; })
    .catch(() => caches.open(C).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || Response.error())));
});
