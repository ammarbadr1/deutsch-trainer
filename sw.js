/* network-first for app files so updates arrive immediately; cache as offline fallback. Never caches Gemini API calls. */
const C='dt-v195';
const OWN=C.split('-v')[0]+'-v'; /* caches of this app only: other apps under the same address keep theirs */
const SHELL=['./','index.html','css/fonts.css','css/app.css','pack/lang.js','pack/prompts.js','pack/genus-bank.js','pack/course-genus.js','pack/genus-lesson.js','js/core.js','js/flow.js','js/i18n.js','js/track.js','js/i18n-data.js','js/back.js','js/app.js','js/skills.js','js/path.js','js/course.js','pack/course-a1.js','pack/course-a2.js','pack/course-b1.js','pack/course-b2.js','pack/course-c1.js','pack/course-c2.js','pack/placement-bank.js','pack/bank-a1.js','pack/bank-a2.js','pack/bank-b1.js','pack/bank-b2.js','pack/bank-c1.js','pack/bank-c2.js','pack/bridge-bank.js','js/drill.js','js/grammar.js','js/pronlab.js','js/genus.js','js/genuslesson.js','pack/pron-bank.js','js/graph.js','js/gloss.js','js/memory.js','js/session.js','js/dictcards.js','js/learn.js','js/competency.js','pack/bridge-data.js','js/bridge.js','js/stories.js','js/highlight.js','js/gender.js','js/shared.js','js/exercheck.js','js/readaloud.js','js/progress.js','js/lyrics.js','js/ytbook.js','js/alphabet.js','js/letterforms.js','js/live.js','js/talk.js','js/over.js','js/audiogen.js','js/ux.js','js/sounds.js','js/tour.js','js/feedback.js','js/contact.js','js/keyboard.js','js/share.js','js/merge.js','js/account.js','js/sync.js','js/accountui.js','js/social.js','js/achievements.js','js/notify.js','manifest.webmanifest','icons/icon.svg','icons/icon-192.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C&&k.startsWith(OWN)).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  if(/\/auth\.html$/.test(u.pathname))return; /* its address holds the answer of a sign-in: never kept */
  if(/\/audio\/.+\.(mp3|wav)$/.test(u.pathname))return; /* recorded clips: the browser streams them (range requests); offline the app falls back to the device voice */
  e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp));return r}).catch(()=>caches.match(e.request).then(r=>r||caches.match('index.html'))));
});
