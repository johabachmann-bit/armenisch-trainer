const cacheName='rochade-v4'
const assets=['./','index.html','app.js','style.css','scene.svg','knight.svg','vocab.json','manifest.webmanifest','icons/icon-180.png','icons/icon-192.png','icons/icon-512.png']
// cache:'reload' bypasses the HTTP cache, so a new version never stores stale files from the previous one.
const fresh=url=>new Request(url,{cache:'reload'})
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(cacheName)
  await cache.addAll(assets.map(fresh))
  const lessons=await (await cache.match('vocab.json')).json()
  await cache.addAll([...new Set(lessons.flatMap(l=>l.cards.map(c=>c.image)).filter(p=>p&&/^images\/[\w.-]+$/.test(p)))].map(fresh))
  await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith('rochade-')&&key!==cacheName)await caches.delete(key)
  await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
  const request=event.request
  if(request.method!=='GET'||new URL(request.url).origin!==location.origin)return
  event.respondWith((async()=>{
    const cache=await caches.open(cacheName)
    const hit=await cache.match(request,{ignoreSearch:true})||(request.mode==='navigate'&&await cache.match('./'))
    return hit||fetch(request)
  })())
})
