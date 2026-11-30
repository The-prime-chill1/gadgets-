const cachePrefix = 'chill-gadgets-offline-'
const offlineCache = cachePrefix + 'v1'
const offlinePage = '/offline.html'

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(offlineCache)
    await cache.add(new Request(offlinePage, { cache: 'reload' }))
    await self.skipWaiting()
  })())
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys()
    await Promise.all(names.filter(name => name.startsWith(cachePrefix) && name !== offlineCache).map(name => caches.delete(name)))
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', event => {
  const { request } = event
  if (request.mode !== 'navigate' || request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return

  event.respondWith(fetch(request).catch(async () => {
    const fallback = await caches.match(offlinePage, { cacheName: offlineCache })
    return fallback ?? Response.error()
  }))
})
