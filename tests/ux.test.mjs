/* UX regression tests (docs/ux/UX_REGRESSION_TESTS.md): what the UX roadmap built must keep working.
   In a real browser, no Gemini, no emulator: node --test tests/ux.test.mjs
   Run it after a change to «اليوم», «أتعلّم», «أراجع», the key card, the header or «جنس الكلمة». */
import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
import {chromium} from 'playwright-core';
const ROOT=path.resolve(import.meta.dirname,'..'),TYPES={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',webmanifest:'application/json',svg:'image/svg+xml',png:'image/png',txt:'text/plain',mp3:'audio/mpeg'};
let srv,url,br;
before(async()=>{
  srv=http.createServer((q,r)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[path.extname(f).slice(1)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
  await new Promise(r=>srv.listen(0,'127.0.0.1',r));url=`http://127.0.0.1:${srv.address().port}/`;
  br=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--no-proxy-server']});
});
after(async()=>{await br?.close();srv?.close()});

const MASC=/ابدئي|تابعي|راجعي|افتحي|حقّقتِ|مساركِ|محتواكِ|استمعي|تعلّمتِه/; // feminine forms a masculine user must never see
/* a page with a profile; seed: saved words, mistakes, wrong genders and an unfinished video */
async function page({gender='m',seed=false,width=390,key=false}={}){
  const c=await br.newContext({viewport:{width,height:844},locale:'ar',serviceWorkers:'block'});
  await c.route(u=>new URL(u).hostname!=='127.0.0.1',r=>r.abort());
  await c.addInitScript(([gender,seed,key])=>{const D=864e5,now=Date.now();
    localStorage.setItem('dt_lang_chosen','true');
    localStorage.setItem('dt_tours_v1',JSON.stringify({all:1,today:1,learnhub:1,grammar:1,chat:1,live:1,exam:1,learn:1,path:1,skills:1,review:1,book:1,genus:1,settings:1}));
    localStorage.setItem('dt_profile_v1',JSON.stringify({name:'سامر',nameLat:'Samer',goals:['dtz'],needs:[],level:'A2',goalMin:10,gender,planSet:true}));
    if(key)localStorage.setItem('dt_key',JSON.stringify('AIza'+'B'.repeat(35)));
    if(!seed)return;
    const w=(id,de,ar,mem)=>({id,de,ar,kind:'w',box:0,due:'2026-12-01',created:now-20*D,mem});
    localStorage.setItem('dt_words_v1',JSON.stringify([w('w1','der Termin','الموعد',{s:2,d:5,reps:3,last:now-6*D,lapses:0}),w('w2','die Rechnung','الفاتورة',{s:1,d:7,reps:4,last:now-4*D,lapses:2}),w('w4','die Wohnung','الشقة',{s:40,d:3,reps:6,last:now-2*D})]));
    localStorage.setItem('dt_mistakes_v1',JSON.stringify([{id:'m1',wrong:'mit der Bus',right:'mit dem Bus',explain:'mit + Dativ',cat:'kasus',count:3,streak:0,mastered:false,box:0,due:'2026-12-01',created:now-9*D,last:now-5*D,mem:{s:1,d:6,reps:2,last:now-5*D}}]));
    localStorage.setItem('dt_genus_v1',JSON.stringify({Tisch:-1,Lampe:-2}));
    localStorage.setItem('dt_reads_v1',JSON.stringify([{id:'r1',title:'Top 100 German Verbs',yt:'abc123',t:now-D}]));
    localStorage.setItem('dt_resume_v1',JSON.stringify({video:{id:'r1',t:now-D}}));
    localStorage.setItem('dt_ytpos_v1',JSON.stringify({abc123:200}));
  },[gender,seed,key]);
  const p=await c.newPage();p.errors=[];p.on('pageerror',e=>p.errors.push(String(e)));
  await p.goto(url);await p.waitForFunction(()=>window.DT&&DT.show&&DT.reviewTotal);await p.waitForTimeout(600);
  if(seed)await p.evaluate(()=>DT.buildPath(false));
  return p;
}
const go=async(p,v,sub)=>{await p.evaluate(([v,sub])=>DT.show(v,sub),[v,sub]);await p.waitForTimeout(500)};
const view=p=>p.evaluate(()=>document.body.dataset.view);
const crumb=p=>p.evaluate(()=>[...document.querySelectorAll('.navrow .tabs [role=tab]')].filter(x=>x.offsetParent).map(x=>x.innerText.trim()).join(' > '));
const done=async p=>{assert.deepEqual(p.errors,[]);await p.context().close()};

/* ---------- «اليوم» (roadmap 1.1, Ammar 2026-12-25 «اختر A») ---------- */
test('Today: one main card, the path step, with its reason; two small lines; no counter tiles', async()=>{
  const p=await page({seed:true});await go(p,'today');
  const r=await p.evaluate(()=>({n:document.querySelectorAll('#t-next .nx').length,main:document.querySelector('#t-next .nx').innerText,
    rows:[...document.querySelectorAll('#t-cont .rs')].map(x=>x.innerText),tiles:!!document.querySelector('#t-tiles'),more:document.querySelector('#t-more').open,hello:document.querySelector('#t-hello').innerText}));
  assert.equal(r.n,1);assert.match(r.main,/مساري/);assert.match(r.main,/لماذا الآن؟/);
  assert.equal(r.rows.length,2);assert.match(r.rows[0],/Top 100 German Verbs/);assert.match(r.rows[1],/للمراجعة الآن/);
  assert.equal(r.tiles,false);assert.equal(r.more,false,'challenges are folded');assert.match(r.hello,/🎯/);
  assert.doesNotMatch(r.main+r.rows.join(''),MASC);
  await p.click('#t-next .nx');await p.waitForTimeout(800);assert.equal(await view(p),'path');
  await done(p);
});
test('Today: a new learner gets «ابدأ مسارك» and a way to own content', async()=>{
  const p=await page();await go(p,'today');
  const r=await p.evaluate(()=>({main:document.querySelector('#t-next .nx').innerText,rows:[...document.querySelectorAll('#t-cont .rs')].map(x=>x.innerText)}));
  assert.match(r.main,/لماذا الآن؟/);assert.equal(r.rows.length,1);assert.match(r.rows[0],/محتواك/);
  await done(p);
});

/* ---------- «أراجع» (roadmap 1.2) ---------- */
test('Review: one centre, «كلماتي» and «أخطائي» inside it, one number everywhere', async()=>{
  const p=await page({seed:true});await go(p,'review');
  const r=await p.evaluate(()=>({nav:getComputedStyle(document.querySelector('.navrow')).display,rows:document.querySelectorAll('.rv-books .rs').length,head:document.querySelector('.rv-n b').textContent,bn:document.querySelector('#bn-review').textContent}));
  assert.equal(r.nav,'none','no tab row on the centre');assert.equal(r.rows,2);assert.equal(r.head,r.bn,'head and bottom badge agree');
  await p.locator('.rv-books .rs').first().click();await p.waitForTimeout(500);
  assert.equal(await view(p),'book');assert.equal(await crumb(p),'أراجع > كلماتي');
  await p.click('#backbtn');await p.waitForTimeout(600);assert.equal(await view(p),'review');
  await p.locator('.rv-books .rs').nth(1).click();await p.waitForTimeout(500);assert.equal(await crumb(p),'أراجع > أخطائي');
  await done(p);
});
test('Review: the gender round of wrong words stays in «أراجع»; «جنس الكلمة» from «أتعلّم» stays in «أتعلّم»', async()=>{
  const p=await page({seed:true});await go(p,'review');
  await p.locator('.rv-kinds .mini',{hasText:'جنس الكلمة'}).click();await p.waitForTimeout(300);
  await p.click('.rv-list .btn');await p.waitForTimeout(1500);
  assert.deepEqual(await p.evaluate(()=>[document.body.dataset.view,document.body.dataset.hub]),['genus','review']);
  await go(p,'genus');assert.equal(await p.evaluate(()=>document.body.dataset.hub),'learn');
  await done(p);
});
test('Review: a new learner still reaches «كلماتي» and «أخطائي»', async()=>{
  const p=await page();await go(p,'review');
  assert.equal(await p.evaluate(()=>document.querySelectorAll('.rv-books .rs').length),2);
  await done(p);
});

/* ---------- Gemini only where needed (roadmap 1.3, Ammar 2026-12-25) ---------- */
test('Key card: only on screens that need Gemini, with a way that works now and what is sent', async()=>{
  const p=await page();
  for(const v of ['today','learnhub','path','grammar','skills','review','book','progress','genus','verbs','learn'])
    {await go(p,v);assert.equal(await p.evaluate(v=>!!document.querySelector(`#v-${v} > .needkey`),v),false,'no key card on '+v)}
  await go(p,'chat');
  const t=await p.evaluate(()=>document.querySelector('#v-chat .needkey').innerText);
  assert.match(t,/يعمل الآن بلا مفتاح/);assert.match(t,/لا يُرسلان/);assert.doesNotMatch(t,MASC);
  await p.click('#v-chat .nk-alt .btn');await p.waitForTimeout(2000);
  assert.equal(await view(p),'skills','the alternative opens a shipped listening dialog');
  await done(p);
});
test('«؟» says Gemini\'s state on chat only, not on grammar', async()=>{
  const p=await page();await go(p,'chat');await p.click('.tourq.gear');await p.waitForTimeout(300);
  assert.match(await p.evaluate(()=>document.querySelector('.helpmenu:not([hidden]) .hm-gem')?.innerText||''),/بلا مفتاح/);
  await p.evaluate(()=>{document.querySelector('.helpmenu').hidden=true});await go(p,'grammar');
  if(await p.evaluate(()=>{const b=document.querySelector('.tourq.gear');return b&&!b.hidden})){await p.click('.tourq.gear');await p.waitForTimeout(300)}
  assert.equal(await p.evaluate(()=>!!document.querySelector('.helpmenu:not([hidden]) .hm-gem')),false);
  await done(p);
});
test('Own content without a key: «اقرأه كما هو» keeps the pasted text and opens the reader', async()=>{
  const p=await page();await go(p,'learn');
  await p.fill('#v-learn .reader-in textarea','Heute gehe ich mit meiner Freundin in die Stadt. Wir kaufen Brot, Käse und Obst auf dem Markt. Danach trinken wir einen Kaffee im kleinen Café am Platz und reden lange.');
  await p.locator('#v-learn .reader-in .btn').first().click();await p.waitForTimeout(2000);
  assert.match(await p.evaluate(()=>document.querySelector('#v-learn .needkey .nk-alt')?.innerText||''),/كما هو/);
  await p.click('#v-learn .needkey .nk-alt .btn');await p.waitForTimeout(2000);
  const t=await p.evaluate(()=>document.querySelector('#v-learn').innerText);
  assert.match(t,/Markt/);assert.equal(await p.evaluate(()=>!!document.querySelector('#v-learn .needkey')),false);
  await done(p);
});

/* ---------- phones (roadmap 1.5) ---------- */
test('320 px: no screen is wider than the phone', async()=>{
  const p=await page({seed:true,width:320});
  for(const v of ['today','learnhub','path','grammar','learn','chat','skills','genus','verbs','review','book','progress','settings']){
    await go(p,v);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0,v+' overflows')}
  await done(p);
});
test('«جنس الكلمة»: the rules guide is four folded headings, each opens its rules', async()=>{
  const p=await page();await go(p,'genus');await p.waitForTimeout(1500);
  const r=await p.evaluate(()=>({n:document.querySelectorAll('#gn-rules details.gn-rules').length,open:document.querySelectorAll('#gn-rules details[open]').length,h:document.querySelector('#v-genus').scrollHeight}));
  assert.equal(r.n,4);assert.equal(r.open,0);assert.ok(r.h<1600,'page height '+r.h);
  await p.click('#gn-rules summary >> nth=0');assert.equal(await p.evaluate(()=>document.querySelector('#gn-rules details').open),true);
  await done(p);
});

/* ---------- «أتعلّم» as one page (roadmap 0.4) ---------- */
test('Learn: three groups, both journeys the same size, every tile opens its screen', async()=>{
  const p=await page({seed:true});await go(p,'learnhub');
  const t=await p.evaluate(()=>document.querySelector('#lh-body').innerText);
  assert.match(t,/رحلاتي/);assert.match(t,/تدرّب/);assert.match(t,/اعرف/);assert.doesNotMatch(t,/تختارين|اعرفي|تدرّبي|تكلّمي/);
  const s=await p.evaluate(()=>[...document.querySelectorAll('.lh-j>button')].map(b=>Math.round(b.getBoundingClientRect().width)));assert.equal(s[0],s[1]);
  for(const v of ['path','learn','chat','skills','exam','verbs','genus','grammar']){
    await go(p,'learnhub');await p.click(`[data-lh=${v}]`);await p.waitForTimeout(400);assert.equal(await view(p),v)}
  await done(p);
});

/* ---------- where a mistake happened (docs/ux/MISTAKE_SOURCE_PLAN.md, step 1: saved, nothing shown yet) ---------- */
test('Mistakes keep their unit while a path step is open, none outside it; old mistakes are untouched', async()=>{
  const p=await page({seed:true});
  await p.evaluate(()=>DT.pathNext().go());await p.waitForTimeout(1200);
  const a=await p.evaluate(()=>{const m=DT.addMistake({wrong:'ich habe gegangen',right:'ich bin gegangen',category:'verb'});return{from:m.from,units:m.units,unit:DT.CTX.unit}});
  assert.ok(a.unit,'a unit is open');assert.equal(a.from.u,a.unit);assert.deepEqual(a.units,[a.unit]);assert.equal(a.from.v,'path');
  await go(p,'chat');
  const b=await p.evaluate(()=>DT.addMistake({wrong:'der Auto',right:'das Auto',category:'artikel'}).from);
  assert.equal(b.u,null);assert.equal(b.v,'chat');
  const old=await p.evaluate(()=>JSON.parse(localStorage.getItem(DT.SK?DT.SK('dt_mistakes_v1'):'dt_mistakes_v1')||localStorage.getItem('dt_mistakes_v1')).find(m=>m.id==='m1'));
  assert.equal('from' in old,false);assert.equal('units' in old,false);
  await done(p);
});
