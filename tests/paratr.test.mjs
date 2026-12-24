/* The translation under each paragraph (js/paratr.js): YouTube book, song, reader, lesson. Gemini, YouTube and LRCLIB are
   played by the test. node --test paratr.test.mjs (SHOTS=dir saves pictures) */
import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
import {chromium} from 'playwright-core';
const ROOT=path.resolve(import.meta.dirname,'..'),TYPES={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',webmanifest:'application/json',svg:'image/svg+xml',png:'image/png',woff2:'font/woff2'};
const SHOTS=process.env.SHOTS;
let srv,url,br;
before(async()=>{
  srv=http.createServer((q,r)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[f.split('.').pop()]||'application/octet-stream'});r.end(fs.readFileSync(f))});
  await new Promise(r=>srv.listen(0,'127.0.0.1',r));url=`http://127.0.0.1:${srv.address().port}/`;
  br=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--no-proxy-server']});
});
after(async()=>{await br?.close();srv?.close()});
const LINES=['Ich gehe heute in die Stadt.','Dort treffe ich meine Freundin Anna, und wir trinken zusammen einen Kaffee in unserem Lieblingscafé.','Danach kaufen wir ein Geschenk für ihren Bruder.','Er hat morgen Geburtstag und wird dreißig Jahre alt.','Am Abend sind wir müde, aber glücklich.'];
const AR={[LINES[0]]:'أذهب اليوم إلى المدينة.',[LINES[1]]:'هناك ألتقي بصديقتي آنا، ونشرب معاً فنجان قهوة في مقهانا المفضّل.',[LINES[2]]:'بعد ذلك نشتري هدية لأخيها.',[LINES[3]]:'عيد ميلاده غداً وسيبلغ الثلاثين.',[LINES[4]]:'في المساء نكون متعبتين، لكن سعيدتين.'};
AR[LINES[0]+' '+LINES[1]]=AR[LINES[0]]+' '+AR[LINES[1]];AR[LINES[2]+' '+LINES[3]]=AR[LINES[2]]+' '+AR[LINES[3]];
const S=Array.from({length:60},(_,i)=>({t:i*4,de:i<5?LINES[i]:`Satz Nummer ${i} steht hier.`}));
/* the community library, played: DB lives as long as the test, so two pages are two learners */
let DB={};
async function page({key='AIza'+'B'.repeat(35),lang='ar',vp={width:390,height:844}}={}){
  const c=await br.newContext({viewport:vp,locale:lang,serviceWorkers:'block',bypassCSP:true});
  await c.route(u=>new URL(u).hostname!=='127.0.0.1',r=>r.request().url().includes('lrclib.net')?r.fulfill({json:{id:7,trackName:'Lied',artistName:'Band',duration:60,syncedLyrics:LINES.map((l,i)=>`[00:${10+i*4}.00] ${l}`).join('\n')},headers:{'access-control-allow-origin':'*'}}):r.abort());
  await c.route(/googleapis\.com/,async r=>{const q=r.request(),u=q.url(),cors={'access-control-allow-origin':'*','access-control-allow-headers':'*'};
    if(q.method()==='OPTIONS')return r.fulfill({status:204,headers:cors});
    if(/signUp/.test(u))return r.fulfill({json:{idToken:'t',refreshToken:'r',localId:'u',expiresIn:'3600'},headers:cors});
    if(/:commit/.test(u)){const w=q.postDataJSON().writes[0].update;DB[w.name.split('/').pop()]=w;return r.fulfill({json:{},headers:cors})}
    const id=u.split('?')[0].split('/').pop();return DB[id]?r.fulfill({json:DB[id],headers:cors}):r.fulfill({status:404,json:{},headers:cors})});
  await c.addInitScript(([k,lang])=>{
    if(localStorage.getItem('dt_lang_chosen'))return;
    localStorage.setItem('dt_lang_chosen','true');localStorage.setItem('dt_tours_v1',JSON.stringify({today:1,path:1,learn:1,learnhub:1,'#dictpop':1}));localStorage.setItem('dt_prefs_v1',JSON.stringify({lang}));
    localStorage.setItem('dt_profile_v1',JSON.stringify({name:'سامي',nameLat:'Sami',goals:['dtz'],needs:[],level:'B1',goalMin:10,gender:'m',other:'',prof:'',planSet:true}));if(k)localStorage.setItem('dt_key',JSON.stringify(k));
  },[key,lang]);
  const p=await c.newPage();p.errors=[];p.on('pageerror',e=>p.errors.push(String(e)));await boot(p);return p;
}
async function boot(p){
  await p.goto(url);await p.waitForFunction(()=>window.DT&&DT.acctUI);
  await p.evaluate(AR=>{window.asked=[];window.fail=null;DT.ask=async q=>{const lines=[...q.matchAll(/^\d+\. (".*")$/gm)].map(m=>JSON.parse(m[1]));asked.push(lines);await new Promise(r=>setTimeout(r,120));if(fail)throw fail;return{lines:lines.map((t,i)=>({i:i+1,t:AR[t]||'ترجمة: تريدين '+t.length}))}};
    const now=()=>window.T||0;let st=2;window.YT={Player:class{constructor(id,o){setTimeout(()=>o.events.onReady({target:this}),20)}getCurrentTime(){return now()}getDuration(){return 240}getPlayerState(){return st}playVideo(){st=1}pauseVideo(){st=2}seekTo(t){window.T=t}setPlaybackRate(){}getVideoData(){return{title:'Ein Tag in der Stadt',author:'x'}}destroy(){}}};DT.savePrefs({ytOk:true,shareMine:false})},AR);
}
const shot=async(p,n)=>{if(SHOTS){await p.waitForTimeout(700);await p.screenshot({path:`${SHOTS}/${n}.png`})}};
const video=async p=>{await p.evaluate(S=>DT.ytOpen('abcdefghijk',{title:'Ein Tag in der Stadt',tx:{S}}),S);await p.waitForSelector('.ytb-text .yts');await p.waitForTimeout(500)};
const TEXT=LINES.slice(0,2).join(' ')+'\n\n'+LINES.slice(2,4).join(' ')+'\n\n'+LINES[4];
const read=async p=>{await p.evaluate(t=>{DT.show('learn');document.querySelector('#ln-area textarea').value=t},TEXT);await p.locator('#ln-area .btn.ghost',{hasText:/اقرأه كما هو|Read it as it is|اقرئ/}).first().click();await p.waitForSelector('.reader .par')};

const trans=()=>Object.entries(DB).filter(([k])=>k.startsWith('trans_')).map(x=>x[1].fields);
test('video: the button at the end of a sentence translates only this one',async()=>{
  DB={};const p=await page();await video(p);await shot(p,'v0');
  const b=p.locator('.yts').nth(1).locator('.ptb');await b.click();await p.waitForSelector('.yts .ptr[data-tr=ok]');await shot(p,'v1');
  assert.equal(await p.evaluate(()=>asked.length),1);assert.equal(await p.locator('.ptr').count(),1);
  const r=p.locator('.ptr');assert.equal(await r.textContent(),AR[LINES[1]]);assert.equal(await r.evaluate(e=>getComputedStyle(e).textAlign+getComputedStyle(e).direction),'rightrtl');
  await b.click();assert.equal(await p.locator('.ptr').count(),0);await b.click();assert.equal(await p.locator('.ptr').count(),1);
  await p.evaluate(()=>document.querySelectorAll('.yts')[3].querySelector('.ptb').click());await p.waitForFunction(()=>document.querySelectorAll('.ptr[data-tr=ok]').length===2);assert.equal(await p.evaluate(()=>asked.length),1,'its neighbours came with the same request');
  assert.equal(await p.locator('#dictpop:not([hidden])').count(),0,'no dictionary');assert.equal(await p.evaluate(()=>window.T||0),0,'the video did not move');
  assert.deepEqual(p.errors,[]);
});
test('video: «all» translates the whole text at one go, first the place she is at, and is kept for the next visit',async()=>{
  DB={};const p=await page();await video(p);await p.evaluate(()=>{window.T=100;window.pcts=new Set();new MutationObserver(()=>pcts.add(document.querySelector('.ptpct').textContent)).observe(document.querySelector('.ptpct'),{childList:true})});await p.waitForTimeout(500);await p.click('.ptall');
  await p.waitForFunction(()=>document.querySelectorAll('.ptr[data-tr=ok]').length===60);await shot(p,'v2');
  assert.deepEqual(await p.evaluate(()=>asked.map(a=>a.length)),[20,20,20]);assert.equal(await p.evaluate(()=>asked[0].includes('Satz Nummer 25 steht hier.')),true);assert.equal(await p.evaluate(()=>window.T),100,'the video did not move');
  assert.deepEqual(await p.evaluate(()=>[...pcts]),['0%','33%','66%','']);assert.equal(await p.locator('.ptpct:not([hidden])').count(),0);
  assert.equal(await p.locator('.ptb:not([hidden])').count(),0);
  assert.equal(await p.evaluate(()=>new Set(asked.flat()).size===asked.flat().length),true,'no line twice');
  assert.match(await p.locator('.yts').nth(10).locator('.ptr').textContent(),/تريدين/,'the translation is not changed to the learner’s gender');
  await p.waitForTimeout(200);await boot(p);await video(p);await p.waitForSelector('.ptr[data-tr=ok]');assert.equal(await p.locator('.ptr[data-tr=ok]').count(),60);assert.equal(await p.evaluate(()=>asked.length),0);
  await p.click('.ptall');assert.equal(await p.locator('.ptr').count(),0);assert.deepEqual(p.errors,[]);
});
test('a word tapped in a translated sentence: the dictionary gets the sentence without the translation; a tap on the translation does nothing',async()=>{
  DB={};const p=await page();await video(p);await p.click('.ptall');await p.waitForSelector('.ptr[data-tr=ok]');await p.waitForTimeout(600);
  await p.locator('.yts').nth(0).locator('.ptr').click();await p.waitForTimeout(300);assert.equal(await p.locator('#dictpop:not([hidden])').count(),0);
  await p.evaluate(()=>{const o=DT.dictOpen;window.ctx=null;const tw=document.querySelector('.yts');window.plain=DT.plainText(tw)});assert.equal(await p.evaluate(()=>plain),LINES[0]);
  await p.locator('.yts').nth(0).locator('.ytt').click({position:{x:40,y:12}});await p.waitForSelector('#dictpop:not([hidden])');assert.deepEqual(p.errors,[]);
});
test('pictures: the drum with the translation, upright and held sideways',{skip:!SHOTS},async()=>{
  for(const[n,vp]of[['d1',{width:390,height:844}],['d2',{width:844,height:390}],['d3',{width:1280,height:800}]]){const p=await page({vp});await video(p);await p.click('.ptall');await p.waitForSelector('.ptr[data-tr=ok]');await p.evaluate(()=>{window.T=9;document.querySelector('.ytb-dwrap').scrollIntoView({block:'end'});scrollBy(0,90)});await shot(p,n);
    if(n==='d1'){await p.click('.ptall');await shot(p,'d0')}}
});
const store=p=>p.evaluate(()=>new Promise(r=>{const q=indexedDB.open(DT.SK('dt'));q.onsuccess=()=>{const o=q.result.transaction('sources').objectStore('sources'),k=o.getAllKeys(),v=o.getAll();v.onsuccess=()=>r(k.result.map((x,i)=>[x,v.result[i]]))}}));
test('song: the translation is kept for the next visit, the words are not',async()=>{
  DB={};const p=await page(),song=async()=>{await p.evaluate(()=>DT.ytOpen('songsongson',{title:'Lied',tx:{S:[],lrc:{id:7,shift:0,track:'Lied',artist:'Band'}}}));await p.waitForSelector('.yts')};
  await song();await p.click('.ptall');await p.waitForSelector('.ptr[data-tr=ok]');await shot(p,'s1');await p.waitForTimeout(300);
  const all=JSON.stringify(await store(p));assert.ok(all.includes(AR[LINES[0]]),'translation kept');for(const l of LINES)assert.ok(!all.includes(l),'words not kept: '+l);
  await boot(p);await song();await p.waitForFunction(()=>document.querySelectorAll('.ptr[data-tr=ok]').length===5);
  assert.equal(await p.locator('.ptr').nth(3).textContent(),AR[LINES[3]]);assert.equal(await p.evaluate(()=>asked.length),0);assert.equal(trans().length,0,'not in the library');assert.equal(await p.locator('.ptask').count(),0,'not asked');assert.deepEqual(p.errors,[]);
});
const whole=async p=>{await p.click('.ptall');await p.waitForFunction(()=>document.querySelectorAll('.ptr[data-tr=ok]').length===60)};
test('a whole video translated: she is asked, and only after «yes» the next learner has it, even without a key',async()=>{
  DB={};let p=await page();await video(p);await p.click('.ptall');await p.waitForSelector('.ptr[data-tr=ok]');assert.equal(await p.locator('.ptask').count(),0,'not in the middle');await p.click('.ptall');await whole(p);await p.waitForSelector('.ptask');await p.locator('.ptask').scrollIntoViewIfNeeded();await shot(p,'q1');assert.match(await p.locator('.ptask').textContent(),/هل تشاركها/);assert.match(await p.locator('.ptask').textContent(),/يظهر النص مترجماً لكل من يفتحه/);assert.equal(trans().length,0,'nothing before her answer');
  await p.locator('.ptask .btn').first().click();await p.waitForFunction(()=>/✓/.test(document.querySelector('.ptask').textContent));assert.equal(trans().length,3);assert.ok(!JSON.stringify(trans()).includes(LINES[1]),'only the translation, not the text');
  await p.waitForTimeout(200);await boot(p);await video(p);await p.waitForSelector('.ptr[data-tr=ok]');await p.waitForTimeout(300);assert.equal(await p.locator('.ptask').count(),0,'asked once');assert.deepEqual(p.errors,[]);
  p=await page({key:''});await video(p);await whole(p);await p.waitForTimeout(300);
  assert.equal(await p.locator('.ptr').nth(1).textContent(),AR[LINES[1]]);assert.equal(await p.evaluate(()=>asked.length),0);assert.equal(await p.locator('.needkey,.ptask').count(),0);assert.deepEqual(p.errors,[]);
});
test('a long video: few requests; switched off it stops; after a failure it stops, «again» goes on',async()=>{
  DB={};const p=await page();const L=Array.from({length:500},(_,i)=>({t:i*8,de:`Satz Nummer ${i} steht hier und ist so lang wie ein ganz gewöhnlicher Satz in einem Film.`}));
  await p.evaluate(S=>DT.ytOpen('abcdefghijl',{title:'Lang',tx:{S}}),L);await p.waitForSelector('.ytb-text .yts');await p.waitForTimeout(500);
  await p.evaluate(()=>{const o=DT.ask;window.n=-9;window.hold=1500;DT.ask=async q=>{if(++n===3)window.fail=new Error('x');const a=await o(q);if(n===-7)await new Promise(r=>setTimeout(r,hold));return a}});await p.click('.ptall');await p.waitForFunction(()=>asked.length===2);if(SHOTS)await p.screenshot({path:SHOTS+'/pct.png'});await p.click('.ptall');await p.waitForTimeout(700);const off=await p.evaluate(()=>asked.length);await p.waitForTimeout(500);assert.equal(await p.evaluate(()=>asked.length),off,'switched off: it stops');await p.evaluate(()=>{hold=0;asked.length=0;n=0});await p.click('.ptall');
  await p.waitForSelector('.ptr[data-tr=bad]',{state:'attached'});await p.waitForTimeout(600);assert.equal(await p.evaluate(()=>asked.length),3,'it stops');assert.equal(await p.locator('.ptpct:not([hidden])').count(),0);
  await p.evaluate(()=>{fail=null;document.querySelector('.ptr[data-tr=bad] button').click()});
  await p.waitForFunction(()=>document.querySelectorAll('.ptr[data-tr=ok]').length===500);
  const a=await p.evaluate(()=>asked.map(x=>x.join('').length));console.log('requests',a.length,a.join(' '));
  assert.ok(a.length<=15,String(a.length));assert.ok(Math.max(...a)<=4500);assert.deepEqual(p.errors,[]);
});
test('«no»: it stays with her and she is not asked again',async()=>{
  DB={};const p=await page();await read(p);await p.click('.ptall');await p.waitForSelector('.ptask');await p.locator('.ptask').scrollIntoViewIfNeeded();await shot(p,'q2');await p.locator('.ptask .ghost').click();assert.equal(await p.locator('.ptask').count(),0);
  await p.click('.ptall');await p.click('.ptall');await p.waitForTimeout(400);assert.equal(await p.locator('.ptask').count(),0);assert.equal(trans().length,0);assert.deepEqual(p.errors,[]);
});
test('a lesson from her file: sharing the lesson shares its translation, not that of the private original',async()=>{
  DB={};const p=await page();
  await p.evaluate(t=>{const l={id:'x2',type:'pdf',title:'Test',level:'B1',done:{},excerpt:t+' Privat.',partCount:1,part:0,lesson:{title_ar:'يوم',title_de:'Ein Tag',adapted_text_de:t,vocab:[],questions:[],exercises:[]}};localStorage.setItem(DT.SK('dt_lessons_v1'),JSON.stringify([l]));DT.learnOpen('x2')},TEXT);
  await p.click('.ptall');await p.waitForSelector('.ptask');assert.equal(trans().length,0);
  await p.locator('.sharebox .btn').click();await p.locator('.sharewarn .btn').first().click();await p.waitForFunction(()=>/✓/.test(document.querySelector('.sharebox').textContent));await p.waitForTimeout(400);
  assert.equal(trans().length,1);assert.equal(await p.locator('.ptask').count(),0,'the question is answered');assert.deepEqual(p.errors,[]);
});
test('«all» belongs to one text: another text starts without it, and it is still on in the first',async()=>{
  DB={};const p=await page();await read(p);assert.equal(await p.locator('.ptall').getAttribute('aria-pressed'),'false');
  await p.click('.ptall');await p.waitForFunction(()=>document.querySelectorAll('.ptr[data-tr=ok]').length===3);const n=await p.evaluate(()=>asked.length);
  await video(p);await p.waitForTimeout(500);assert.equal(await p.locator('.ptall').getAttribute('aria-pressed'),'false');assert.equal(await p.locator('.ptr').count(),0);assert.equal(await p.evaluate(()=>asked.length),n);
  await boot(p);const id=await p.evaluate(()=>DT.store.get('dt_reads_v1').find(r=>!r.yt).id);await p.evaluate(id=>DT.readerOpen(id),id);
  await p.waitForFunction(()=>document.querySelectorAll('.ptr[data-tr=ok]').length===3);assert.equal(await p.locator('.ptall').getAttribute('aria-pressed'),'true');assert.deepEqual(p.errors,[]);
});
test('reader: under each paragraph; reading aloud leaves the translation out',async()=>{
  DB={};const p=await page();await read(p);await shot(p,'r0');await p.locator('.par').nth(1).locator('.ptb').click();await p.waitForSelector('.ptr[data-tr=ok]');assert.equal(await p.locator('.ptr').count(),1);await shot(p,'r1');
  await p.click('.ptall');await p.waitForFunction(()=>document.querySelectorAll('.ptr[data-tr=ok]').length===3);await shot(p,'r2');
  await p.evaluate(()=>{window.said=[];DT.speak=async t=>{said.push(t)}});await p.click('.readbar .rb-main');await p.waitForFunction(()=>said.length===5);assert.deepEqual(await p.evaluate(()=>said),LINES);
  assert.equal(await p.evaluate(()=>DT.plainText(document.querySelector('.reader .text'))),TEXT);
  await p.evaluate(()=>DT.back());await p.locator('.reads .mini',{hasText:'حذف'}).first().click();await p.waitForTimeout(300);
  const n=await p.evaluate(()=>new Promise(r=>{const q=indexedDB.open(DT.SK('dt'));q.onsuccess=()=>{const g=q.result.transaction('sources').objectStore('sources').getAllKeys();g.onsuccess=()=>r(g.result.length)}}));assert.equal(n,0,'deleted with the text');assert.deepEqual(p.errors,[]);
});
test('lesson from her own file',async()=>{
  DB={};const p=await page();await p.evaluate(t=>{const l={id:'x1',type:'pdf',title:'Test',level:'B1',done:{},excerpt:t,partCount:1,part:0,lesson:{title_ar:'يوم في المدينة',title_de:'Ein Tag',summary_ar:'ملخّص',adapted_text_de:t.replace(/\n\n/g,'\n'),vocab:[],questions:[],exercises:[]}};localStorage.setItem(DT.SK('dt_lessons_v1'),JSON.stringify([l]));DT.learnOpen('x1')},TEXT);
  await p.waitForSelector('.lsec .par');await p.click('.ptall');await p.waitForFunction(()=>document.querySelectorAll('.lsec .ptr[data-tr=ok]').length>=3);await p.locator('.ptall').scrollIntoViewIfNeeded();await shot(p,'l1');assert.deepEqual(p.errors,[]);
});
test('a failure: said under the paragraph, tried again only by her',async()=>{
  DB={};const p=await page();await read(p);await p.evaluate(()=>{fail={code:'rate_limited'}});await p.click('.ptall');await p.waitForSelector('.ptr[data-tr=bad]');await p.waitForTimeout(800);assert.equal(await p.evaluate(()=>asked.length),1);assert.match(await p.locator('.ptr').first().textContent(),/أعد المحاولة/);await shot(p,'e1');
  await p.evaluate(()=>{fail=null});await p.locator('.ptr .mini').first().click();await p.waitForFunction(()=>document.querySelectorAll('.ptr[data-tr=ok]').length===3);assert.deepEqual(p.errors,[]);
});
test('no key: the card for it, and nothing is asked',async()=>{
  DB={};const p=await page({key:''});await read(p);await p.click('.ptall');await p.waitForSelector('.needkey');assert.equal(await p.locator('.ptall').getAttribute('aria-pressed'),'false');assert.equal(await p.evaluate(()=>asked.length),0);assert.deepEqual(p.errors,[]);
});
test('interface languages: left-aligned in English, no button when the interface is in the taught language',async()=>{
  DB={};let p=await page({lang:'en'});await read(p);await p.waitForFunction(()=>/Translate all/.test(document.querySelector('.ptall').textContent));await p.click('.ptall');await p.waitForSelector('.ptr[data-tr=ok]');assert.equal(await p.locator('.ptr').first().getAttribute('dir'),'ltr');await shot(p,'en');
  p=await page({lang:'de'});await video(p);assert.equal(await p.locator('.ptall,.ptb').count(),0);assert.deepEqual(p.errors,[]);
});
test('the paragraphs keep the text whole',async()=>{
  DB={};const p=await page();const r=await p.evaluate(()=>{const long='Das ist ein ziemlich langer Satz über das Leben in der Stadt. '.repeat(20),T=['a\n\nb\n','\nEin Satz\nder weitergeht.\nNeu.',long+'\n\nEnde.',''];return T.map(t=>[DT.paraTr.split(t).map(x=>x[0]+x[1]).join('')===t,DT.paraTr.split(t).length])});
  assert.ok(r.every(x=>x[0]),JSON.stringify(r));assert.ok(r[2][1]>3);assert.deepEqual(r[1][1],3);
});
