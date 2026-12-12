const SHELL='qs-shell-v6', BUNDLE='qs-bundle-v5', PAGES='qs-pages-v6';
const ROOT=new URL('./',self.location.href).pathname;
const R=function(p){return ROOT+p};
const SHELL_FILES=[ROOT,R('index.html'),R('assets/style.css'),R('assets/app.js'),R('manifest.webmanifest'),R('assets/icon-192.png'),R('assets/icon-512.png'),R('offline.html'),R('reader.html'),R('search.html'),R('stories.html'),R('lessons.html'),R('posts.html'),R('videos.html')];
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(SHELL).then(c=>c.addAll(SHELL_FILES).catch(()=>{})).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>![SHELL,BUNDLE,PAGES].includes(k)).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
function readerFallback(url){
  const m=url.pathname.match(/\/(qissa|dars|post)\/(\d+)\.html$/);
  if(!m) return null;
  const t={qissa:'s',dars:'l',post:'p'}[m[1]];
  return R('reader.html?t='+t+'&n='+m[2]);
}
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET') return;
  const url=new URL(req.url);
  if(url.origin!==location.origin) return;
  if(req.mode==='navigate'){
    e.respondWith((async()=>{
      const cache=await caches.open(PAGES);
      const hit=(await caches.match(req,{ignoreSearch:true})) || (await cache.match(req));
      try{
        const res=await fetch(req);
        if(res && res.ok) cache.put(req,res.clone());
        return res;
      }catch(err){
        if(hit) return hit;
        const shell=await caches.open(SHELL);
        const rf=readerFallback(url);
        if(rf){ const r=await shell.match(R('reader.html')); if(r) return r; }
        const off=await shell.match(R('offline.html'));
        return off || new Response('لا يوجد اتصال',{status:503,headers:{'content-type':'text/html; charset=utf-8'}});
      }
    })());
    return;
  }
  if(url.pathname.startsWith(R('content.json'))||url.pathname.startsWith(R('search-index.json'))){
    e.respondWith((async()=>{
      const b=await caches.open(BUNDLE); const hit=await b.match(req);
      if(hit) return hit;
      try{ const res=await fetch(req); return res; }catch(err){ return new Response('{}',{headers:{'content-type':'application/json'}}); }
    })());
    return;
  }
  e.respondWith((async()=>{
    const cache=await caches.open(PAGES);
    const hit=(await caches.match(req)) || (await cache.match(req));
    if(hit) return hit;
    try{
      const res=await fetch(req);
      if(res && res.ok) cache.put(req,res.clone());
      return res;
    }catch(err){ return new Response('',{status:504}); }
  })());
});
self.addEventListener('message',e=>{
  if(e.data==='skip-waiting') self.skipWaiting();
});
