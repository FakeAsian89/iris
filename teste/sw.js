const C='iris';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(['./','manifest.json','icon-192.png','icon-512.png','badge-96.png','tarci.webp','tarci/normal-parada.webp','abre/normal.webp'])).then(()=>caches.open(C)).then(c=>c.add('guia.pdf').catch(()=>{})))});
self.addEventListener('activate',e=>e.waitUntil(clients.claim().then(novidade).catch(()=>{})));
// Endereços do próprio app com ?parâmetros (texto compartilhado, checagem de versão) não vão para o cache.
self.addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET')return;const u=new URL(q.url),tmp=u.origin===location.origin&&u.search;
 // Google (login e Drive) nunca passa pelo cache: vai direto para a internet.
 if(/^(www\.googleapis|accounts\.google)\.com$/.test(u.hostname))return;
 // Abrir o app com texto compartilhado (Compartilhar → Íris): o texto fica no celular; à internet só vai o endereço limpo (nem como referência nos outros pedidos).
 // O guia é pedido com ?v=, mas é guardado pelo endereço limpo, para abrir sem internet a última versão baixada.
 const guia=tmp&&u.pathname.endsWith('/guia.pdf'),rede=fetch(tmp&&q.mode==='navigate'?u.origin+u.pathname:q,{cache:'no-cache',referrerPolicy:'strict-origin'}).then(r=>{if((!tmp&&(r.ok||r.type==='opaque'))||guia&&r.status===200){const x=r.clone();caches.open(C).then(c=>c.put(guia?u.origin+u.pathname:q,x))}return r}),guardado=()=>caches.match(q,{ignoreSearch:!!tmp});
 // Rede primeiro; com sinal fraco, depois de 3 s vale o que está guardado (se houver).
 let t;const lenta=new Promise(ok=>t=setTimeout(()=>guardado().then(x=>x&&ok(x)),3000));
 e.respondWith(Promise.race([rede,lenta]).catch(guardado).finally(()=>clearTimeout(t)));
 e.waitUntil(rede.catch(()=>{}))});
// Avisos: o app guarda o resumo de cada dia em notif.json; aqui só mostramos no horário escolhido.
const N='iris-notif';
async function aviso(){
 const c=await caches.open(N),r=await c.match('notif.json');if(!r)return;
 const {cfg,dias}=await r.json(),now=new Date(),hoje=now.toLocaleDateString('sv'),hm=now.toTimeString().slice(0,5);
 if(!cfg.on||!cfg.dias.includes(now.getDay())||hm<cfg.hora||hm>(cfg.hora<'21:00'?'21:00':'23:59'))return;
 const u=await c.match('ultimo.txt');if(u&&await u.text()===hoje)return;
 const d=dias[hoje];if(!d)return;
 await c.put('ultimo.txt',new Response(hoje));
 await self.registration.showNotification(d.t,{body:d.b,icon:'icon-192.png',badge:'badge-96.png',tag:'iris-dia'});
}
// Versão nova publicada: um aviso só por versão, das 9h às 21h, com os avisos ligados e o app fechado. 'aberta.txt' = última versão que ela abriu.
async function novidade(){
 const c=await caches.open(N),r=await c.match('notif.json');if(!r||Notification.permission!=='granted')return;
 const hm=new Date().toTimeString().slice(0,5);const {cfg,folgas}=await r.json();if(!cfg.on||folgas?.includes(new Date().toLocaleDateString('sv'))||hm<'09:00'||hm>'21:00')return;
 if((await clients.matchAll({type:'window',includeUncontrolled:true})).length)return;
 const le=async k=>{const x=await c.match(k);return x?+await x.text():0};
 const v=+((await(await fetch('./?v='+Date.now(),{cache:'no-store'})).text()).match(/APP_V=(\d+)/)||[])[1]||0;
 if(v<=Math.max(await le('aberta.txt'),await le('avisada.txt')))return;
 await self.registration.showNotification('Psiu... 💛',{body:'Tem novidade e melhoria no Íris pra você!',icon:'icon-192.png',badge:'badge-96.png',tag:'iris-novo'});
 await c.put('avisada.txt',new Response(String(v)));
}
self.addEventListener('periodicsync',e=>{if(e.tag==='iris-dia')e.waitUntil(Promise.all([aviso(),novidade().catch(()=>{})]))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>l.length?l[0].focus():clients.openWindow('./')))});
