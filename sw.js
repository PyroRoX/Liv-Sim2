const C='livet2-v37';
const SHELL=['./','index.html','manifest.json','css/style.css','js/data.js','js/core.js','js/world.js','js/sim.js','js/render.js','js/ui.js','js/events.js','js/pets.js','js/legacy.js','js/health.js','js/travel.js','js/economy.js','js/social.js','js/memories.js','js/stats.js','js/hobbies.js','js/hobbygear.js','js/door.js','js/main.js','js/carsprites.js','js/city.js','js/services.js','js/akut.js','js/brott.js','js/folkliv.js','img/cars.png','icon-192.png','icon-512.png','icon-maskable-512.png','apple-touch-icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(SHELL)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C&&x.startsWith('livet2-')).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;
 e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp)).catch(()=>{});return r}).catch(()=>caches.match(e.request).then(m=>m||caches.match('index.html'))))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{for(const c of cs)if('focus' in c)return c.focus();return self.clients.openWindow('./')}))});
