// build.mjs prepends VERSION and the SHA-256 digest of every offline file.
const scope = self.registration.scope;
const prefix = 'tingjie:' + scope + ':';
const current = prefix + VERSION;
const urls = new Map();
for (const [name, digest] of Object.entries(FILES)) {
  const url = new URL(name, scope);
  url.searchParams.set('v', digest.slice(0, 16));
  urls.set(url.pathname, url.href);
}

async function install() {
  const cache = await caches.open(current);
  // Reuse unchanged files (especially the piano recordings) across releases.
  // Keep the previous worker and cache intact until every new file is verified.
  await Promise.all(Object.entries(FILES).map(async ([name, digest]) => {
    const url = urls.get(new URL(name, scope).pathname);
    const response = await caches.match(url) || await fetch(url);
    if (!response.ok) throw new Error('Download failed: ' + name);
    const bytes = await response.clone().arrayBuffer();
    const sum = await crypto.subtle.digest('SHA-256', bytes);
    const hex = Array.from(new Uint8Array(sum), n => n.toString(16).padStart(2, '0')).join('');
    if (hex !== digest) throw new Error('Incomplete update: ' + name);
    await cache.put(url, response);
  }));
  await self.skipWaiting();
}

self.addEventListener('install', event => event.waitUntil(install()));
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith(prefix) && name !== current) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (!url.href.startsWith(scope)) return;
  const path = url.pathname === new URL(scope).pathname ? url.pathname + 'index.html' : url.pathname;
  const key = urls.get(path);
  if (!key) return;
  event.respondWith(caches.match(key, { cacheName: current }).then(hit => hit || fetch(request)));
});
