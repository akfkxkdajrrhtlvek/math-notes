// 앱 파일은 늘 최신을 먼저 받고, 인터넷이 끊기면 저장해 둔 것을 써요. 글꼴과 수식 도구는 한 번 받으면 저장해 둬요.
const C='mathnotes-v1',LIB='mathnotes-lib-v1';
const FILES=['./','./index.html','./plot.js','./firebase-config.js','./manifest.json','./icon-192.png','./icon-512.png'];
const K='https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/',F='https://www.gstatic.com/firebasejs/10.12.2/';
const LIBS=[K+'katex.min.css',K+'katex.min.js',...['Main-Regular','Main-Bold','Main-Italic','Main-BoldItalic','Math-Italic','Math-BoldItalic','AMS-Regular','Size1-Regular','Size2-Regular','Size3-Regular','Size4-Regular'].map(n=>K+'fonts/KaTeX_'+n+'.woff2'),F+'firebase-app-compat.js',F+'firebase-auth-compat.js',F+'firebase-firestore-compat.js'];
const lib=u=>u.href.startsWith(K)||u.href.startsWith(F)||u.host==='fonts.gstatic.com'||u.host==='fonts.googleapis.com';
self.addEventListener('install',e=>{e.waitUntil(Promise.all([caches.open(C).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))),caches.open(LIB).then(c=>Promise.all(LIBS.map(u=>c.match(u).then(h=>h||c.add(new Request(u,{mode:'cors'})).catch(()=>{})))))]));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('mathnotes-')&&k!==C&&k!==LIB).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(e.request.method!=='GET')return;
  if(lib(u))return e.respondWith(caches.open(LIB).then(c=>c.match(u.href).then(h=>h||fetch(u.href,{mode:'cors',credentials:'omit'}).then(r=>{if(r.ok)c.put(u.href,r.clone());return r}))));
  if(u.origin!==location.origin)return;
  e.respondWith(fetch(u.href,{cache:'no-cache',credentials:'same-origin'}).then(r=>{if(r.ok){const cp=r.clone();caches.open(C).then(c=>c.put(u.href,cp))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||(e.request.mode==='navigate'?caches.match('./index.html'):Response.error()))));
});
