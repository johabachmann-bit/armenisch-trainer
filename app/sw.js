const cacheName='rochade-v5'
const audioCacheName='rochade-audio-v1'
const audioDirectory=new URL('audio/',self.registration.scope).pathname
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
  for(const key of await caches.keys())if(key.startsWith('rochade-')&&key!==cacheName&&key!==audioCacheName)await caches.delete(key)
  await self.clients.claim()
})()))

async function serveAudio(request){
  const cache=await caches.open(audioCacheName)
  let clip=await cache.match(request.url)
  if(!clip){
    // Fetch the complete file even when Safari asks for only the first two bytes.
    clip=await fetch(request.url,{cache:'no-store'})
    if(clip.status!==200) return clip
    try { await cache.put(request.url,clip.clone()) } catch {
      if(request.headers.has('X-Rochade-Download')) return new Response(null,{status:507})
    }
  }
  const range=request.headers.get('Range')
  const bounds=range?.match(/^bytes=(\d*)-(\d*)$/i)
  if(!bounds) return clip
  const [,first,last]=bounds
  const bytes=await clip.arrayBuffer()
  const length=bytes.byteLength
  const start=first?Number(first):Math.max(0,length-Number(last))
  const end=first&&last?Math.min(Number(last),length-1):length-1
  if(start>=length||end<start){
    return new Response(null,{status:416,headers:{'Content-Range':`bytes */${length}`}})
  }
  return new Response(bytes.slice(start,end+1),{status:206,headers:{
    'Content-Type':clip.headers.get('Content-Type')||'audio/mpeg',
    'Content-Length':String(end-start+1),
    'Content-Range':`bytes ${start}-${end}/${length}`,
    'Accept-Ranges':'bytes'
  }})
}

self.addEventListener('fetch',event=>{
  const request=event.request
  const url=new URL(request.url)
  if(request.method!=='GET'||url.origin!==location.origin)return
  if(url.pathname.startsWith(audioDirectory)&&/^[\w-]+\.mp3$/.test(url.pathname.slice(audioDirectory.length))){
    event.respondWith(serveAudio(request))
    return
  }
  event.respondWith((async()=>{
    const cache=await caches.open(cacheName)
    const hit=await cache.match(request,{ignoreSearch:true})||(request.mode==='navigate'&&await cache.match('./'))
    return hit||fetch(request)
  })())
})
