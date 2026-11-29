const C='clinic-v5';const F=['./','index.html','manifest.json','icon-192.png','icon-512.png'];
// Safari refuses to serve a cached response that came through a redirect, so store a clean copy.
const clean=async r=>r.redirected?new Response(await r.blob(),{status:r.status,statusText:r.statusText,headers:r.headers}):r;
// Install only when all core files were fetched; otherwise the old version keeps working offline.
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>Promise.all(F.map(f=>fetch(new Request(f,{cache:'reload'})).then(async r=>{if(!r.ok)throw new Error(f);await c.put(f,await clean(r))})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C&&x.startsWith('clinic-')).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
const shell=()=>caches.match('index.html',{ignoreSearch:true}).then(r=>r||caches.match('./',{ignoreSearch:true}));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  const nav=r.mode==='navigate';
  e.respondWith((async()=>{const c=await caches.open(C);
    const hit=nav?await shell():await c.match(r,{ignoreSearch:true});
    const net=fetch(r).then(async x=>{if(x&&x.ok)await c.put(nav?'index.html':r,await clean(x.clone()));return x}).catch(()=>null);
    if(hit){e.waitUntil(net);return hit}
    // Weak signal: do not wait forever for the network.
    const x=await Promise.race([net,new Promise(s=>setTimeout(()=>s(null),5000))]);return x||(await shell())||Response.error()})())});
