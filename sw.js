/* Keeps the trip app opening with no signal. Pages: network first (4 s), then cache. Versioned files: cache first. version.json: always network. */
const C='dash-v1';
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(['./','./index.html'])).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C&&k.startsWith('dash-')).map(k=>caches.delete(k))))
 .then(()=>caches.open(C)).then(async c=>{for(const k of await c.keys()){if(new URL(k.url).pathname.endsWith('/voice.js'))await c.delete(k)}})   /* the old single voice file */
 .then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);
 if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.endsWith('version.json'))return;
 if(e.request.mode==='navigate'){e.respondWith(caches.open(C).then(async c=>{
  const net=fetch(e.request).then(r=>{if(r&&r.ok)c.put('./index.html',r.clone());return r});
  const timeout=new Promise(res=>setTimeout(res,4000));
  try{const r=await Promise.race([net,timeout]);if(r)return r}catch(_){}
  return (await c.match('./index.html'))||net}));return}
 e.respondWith(caches.open(C).then(async c=>{const hit=await c.match(e.request);if(hit)return hit;
  try{const r=await fetch(e.request);if(r&&r.ok){
   const vm=u.pathname.match(/\/(voice-[\w-]+\.js|map-[\w-]+\.pmtiles|maplibre-gl[\w-]*\.js|pmtiles\.js|tm-ping\.js)$/);if(vm){for(const k of await c.keys()){if(new URL(k.url).pathname.endsWith('/'+vm[1]))await c.delete(k)}}   /* keep one copy of each voice pack, map file and map library */
   c.put(e.request,r.clone())}return r}catch(_){const any=await c.match(e.request,{ignoreSearch:true});if(any)return any;throw _}}))});
