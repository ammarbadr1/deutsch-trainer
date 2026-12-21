/* network-first for app files so updates arrive immediately; cache as offline fallback. Never caches Gemini API calls. */
const C='dt-v132';
const SHELL=['./','index.html','css/app.css','js/core.js','js/flow.js','js/i18n.js','js/i18n-data.js','js/app.js','js/skills.js','js/path.js','js/course.js','js/course-a1.js','js/course-a2.js','js/course-b1.js','js/course-b2.js','js/course-c1.js','js/course-c2.js','js/placement-bank.js','js/bank-a1.js','js/bank-a2.js','js/bank-b1.js','js/bank-b2.js','js/bank-c1.js','js/bank-c2.js','js/bridge-bank.js','js/grammar.js','js/pronlab.js','js/pron-bank.js','js/graph.js','js/memory.js','js/session.js','js/dictcards.js','js/learn.js','js/competency.js','js/bridge-data.js','js/bridge.js','js/stories.js','js/highlight.js','js/gender.js','js/shared.js','js/exercheck.js','js/readaloud.js','js/progress.js','js/ytbook.js','js/alphabet.js','js/live.js','js/audiogen.js','js/ux.js','js/tour.js','js/feedback.js','js/share.js','manifest.webmanifest','icons/icon.svg','icons/icon-192.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  if(/\/audio\/.+\.(mp3|wav)$/.test(u.pathname))return; /* recorded clips: the browser streams them (range requests); offline the app falls back to the device voice */
  e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp));return r}).catch(()=>caches.match(e.request).then(r=>r||caches.match('index.html'))));
});
