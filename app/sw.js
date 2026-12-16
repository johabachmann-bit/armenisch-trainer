const cacheName='rochade-v3'
const assets=['./','index.html','app.js','style.css','scene.svg','knight.svg','vocab.json','manifest.webmanifest','icons/icon-180.png','icons/icon-192.png','icons/icon-512.png']
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(cacheName)
  await cache.addAll(assets)
  const lessons=await (await cache.match('vocab.json')).json()
  await cache.addAll([...new Set(lessons.flatMap(l=>l.cards.map(c=>c.image)).filter(p=>p&&/^images\/[\w.-]+$/.test(p)))])
  await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith('rochade-')&&key!==cacheName)await caches.delete(key)
  await self.clients.claim()
})()))
self.addEventListener('fetch',event=>event.respondWith((async()=>{
  const cache=await caches.open(cacheName)
  return await cache.match(event.request,{ignoreSearch:true})||fetch(event.request)
})()))
