/* Retired test app: remove only the old test cache, never Bernio or Bernio 2 caches. */
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('bernio82-test-'))await caches.delete(k);await self.clients.claim();const clients=await self.clients.matchAll({type:'window'});for(const c of clients){if(c.url.startsWith(self.registration.scope))try{await c.navigate('https://bernio.cz/bernio2/');}catch(_){}}await self.registration.unregister();})()));
self.addEventListener('fetch',e=>{if(e.request.mode==='navigate'&&e.request.url.startsWith(self.registration.scope))e.respondWith(Response.redirect('https://bernio.cz/bernio2/',302));});
