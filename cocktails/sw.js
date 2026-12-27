self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
const cacheName='cocktails-1';
const assets=['./','./index.html','./tonight.css','./manifest.webmanifest','./icon192.png','./icon512.png'];
self.addEventListener('install',event=>event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(assets))));
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  url.hash="";
  if(event.request.method!=='GET'||!assets.some(path=>new URL(path,self.registration.scope).href===url.href))return;
  event.respondWith((async()=>{
    const cache=await caches.open(cacheName);
    try{
      const response=await fetch(event.request);
      if(response.ok)await cache.put(event.request,response.clone());
      return response;
    }catch{return cache.match(event.request)}
  })());
});
