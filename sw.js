const C='iris';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(['./','manifest.json','icon-192.png','icon-512.png','tarci.webp'])))});
self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
// Endereços do próprio app com ?parâmetros (texto compartilhado, checagem de versão) não vão para o cache.
self.addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET')return;const u=new URL(q.url),tmp=u.origin===location.origin&&u.search;
 // Google (login e Drive) nunca passa pelo cache: vai direto para a internet.
 if(/^(www\.googleapis|accounts\.google)\.com$/.test(u.hostname))return;
 e.respondWith(fetch(q,{cache:'no-cache'}).then(r=>{if(!tmp&&(r.ok||r.type==='opaque')){const x=r.clone();caches.open(C).then(c=>c.put(q,x))}return r}).catch(()=>caches.match(q,{ignoreSearch:!!tmp})))});
// Avisos: o app guarda o resumo de cada dia em notif.json; aqui só mostramos no horário escolhido.
const N='iris-notif';
async function aviso(){
 const c=await caches.open(N),r=await c.match('notif.json');if(!r)return;
 const {cfg,dias}=await r.json(),now=new Date(),hoje=now.toLocaleDateString('sv'),hm=now.toTimeString().slice(0,5);
 if(!cfg.on||!cfg.dias.includes(now.getDay())||hm<cfg.hora||hm>(cfg.hora<'21:00'?'21:00':'23:59'))return;
 const u=await c.match('ultimo.txt');if(u&&await u.text()===hoje)return;
 const d=dias[hoje];if(!d)return;
 await c.put('ultimo.txt',new Response(hoje));
 await self.registration.showNotification(d.t,{body:d.b,icon:'icon-192.png',tag:'iris-dia'});
}
self.addEventListener('periodicsync',e=>{if(e.tag==='iris-dia')e.waitUntil(aviso())});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>l.length?l[0].focus():clients.openWindow('./')))});
