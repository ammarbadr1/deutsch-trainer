/* «استوديو الأصوات» in a real browser; Gemini and GitHub are played by the test.
   Needs no emulator: node --test studio.test.mjs */
import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
import {chromium} from 'playwright-core';
const ROOT=path.resolve(import.meta.dirname,'..'),TYPES={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',mp3:'audio/mpeg',webmanifest:'application/json',svg:'image/svg+xml',png:'image/png',woff2:'font/woff2'};
const SHOTS=process.env.SHOTS;
let srv,url,br;
before(async()=>{
  srv=http.createServer((q,r)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[f.split('.').pop()]||'application/octet-stream'});r.end(fs.readFileSync(f))});
  await new Promise(r=>srv.listen(0,'127.0.0.1',r));url=`http://127.0.0.1:${srv.address().port}/?dev`;
  br=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--no-proxy-server','--autoplay-policy=no-user-gesture-required']});
});
after(async()=>{await br?.close();srv?.close()});
/* 16-bit sound: tones of the given lengths (s) with pauses of the given length between them */
const pcm=(parts,gap=1.5,rate=24000)=>{const out=[];parts.forEach((s,k)=>{if(k)out.push(Buffer.alloc(Math.round(gap*rate)*2));const n=Math.round(s*rate),b=Buffer.alloc(n*2);for(let i=0;i<n;i++)b.writeInt16LE(Math.round(9000*Math.sin(i/12)),i*2);out.push(b)});return Buffer.concat(out).toString('base64')};
/* the studio, open. on: how Gemini and GitHub behave, may be changed while the test runs; Gemini answers wait for on.gate */
async function studio({scheme='light'}={}){
  const c=await br.newContext({viewport:{width:390,height:844},locale:'ar',serviceWorkers:'block',colorScheme:scheme}),on={gem:'ok',git:'ok',gate:null,gitWait:40,calls:0,commits:0,sound:[8]};
  await c.route(u=>new URL(u).hostname!=='127.0.0.1',async r=>{const u=r.request().url();try{
    if(/generativelanguage/.test(u)){
      if(/models\?/.test(u))return await r.fulfill({json:{models:['gemini-3.8-flash-tts','gemini-2.5-flash-preview-tts'].map(n=>({name:'models/'+n}))}});
      on.calls++;if(on.gem==='hang')return;if(on.gate)await on.gate;
      if(on.gem==='busy')return await r.fulfill({status:503,json:{error:{message:'overloaded'}}});
      if(on.gem==='empty')return await r.fulfill({json:{candidates:[]}});
      if(on.gem==='day')return await r.fulfill({status:429,json:{error:{message:'Quota exceeded: requests per day'}}});
      return await r.fulfill({json:{candidates:[{content:{parts:[{inlineData:{mimeType:'audio/L16;rate=24000',data:pcm(on.sound)}}]}}]}})}
    if(/api\.github/.test(u)){if(on.git==='hang')return;await new Promise(x=>setTimeout(x,on.gitWait));
      if(on.git==='flaky'){on.git='ok';return await r.abort()}
      if(r.request().method()==='PATCH')on.commits++;
      return await r.fulfill({json:/contents/.test(u)?{content:Buffer.from('{}').toString('base64')}:{sha:'abcdef1234567',object:{sha:'aaa'},tree:{sha:'bbb'}}})}
    await r.abort()}catch{}});
  await c.addInitScript(()=>{localStorage.setItem('dt_lang_chosen','true');localStorage.setItem('dt_tours_v1',JSON.stringify({today:1,path:1,settings:1}));localStorage.setItem('dt_gh_v1',JSON.stringify({token:'x',repo:'a/b'}));
    localStorage.setItem('dt_profile_v1',JSON.stringify({name:'سامي',nameLat:'Sami',goals:['dtz'],needs:[],level:'B2',goalMin:10,gender:'m',other:'',prof:'',planSet:true}));localStorage.setItem('dt_key',JSON.stringify('AIza'+'B'.repeat(35)))});
  const p=await c.newPage();p.errors=[];p.on('pageerror',e=>p.errors.push(String(e)));p.on('dialog',d=>d.accept().catch(()=>{}));await p.goto(url);await p.waitForFunction(()=>window.DT&&DT.settingsOpen&&DT.glossReady&&document.readyState==='complete');await open(p);return{p,on};
}
async function open(p){await p.evaluate(()=>{DT.show('settings');document.querySelectorAll('.sgroup').forEach(g=>g.open=g.dataset.sg==='adv')});await p.locator('#audioCard .btn').first().click();await p.waitForSelector('.studio-over table',{state:'attached'})}
const tab=(p,t)=>p.locator('.studio-tabs button',{hasText:t}).click(),btn=(p,t)=>p.locator('.studio button:visible',{hasText:t}).first();
const job=(p,k='gen')=>p.locator(`.jb[data-job=${k}]`),state=(p,s,k,o)=>p.waitForSelector(`.jb[data-job=${k||'gen'}][data-st=${s}]`,{timeout:9000,...o});
const shot=async(p,n)=>{if(SHOTS){await p.waitForTimeout(350);await p.screenshot({path:`${SHOTS}/${n}.png`})}};
/* the reading texts of A1, none recorded; no pause between requests */
const reading=async p=>{await tab(p,'الإعدادات');await p.locator('.studio input[type=number]').fill('0');await tab(p,'نظرة عامة');await p.locator('.studio-cell[aria-label^="نصوص القراءة · A1"]').click();await p.waitForSelector('.studio-row')};
const row=(p,i)=>p.locator('.studio-row').nth(i),one=(p,i)=>row(p,i).locator('button',{hasText:/^ولّد$/}).click();

test('a section is one tap away, and the next visit opens where the last one ended',async()=>{
  const{p}=await studio();await shot(p,'overview');await reading(p);
  const name=()=>p.locator('.studio-here b').innerText();assert.equal(await name(),'نصوص القراءة · A1');await shot(p,'section');
  await p.locator('.studio-lv:not(.studio-kinds) .studio-chip',{hasText:'B1'}).click();await p.waitForFunction(()=>/B1/.test(document.querySelector('.studio-here b').textContent));
  await p.locator('.studio-kinds .studio-chip',{hasText:'التعابير'}).click();await p.waitForFunction(()=>/تعابير الدروس · B1/.test(document.querySelector('.studio-here b').textContent));
  await btn(p,'التالي').click();await p.waitForFunction(()=>/تعابير الدروس · B2/.test(document.querySelector('.studio-here b').textContent));
  /* far down the list the line with the section's name stays on the screen */
  await p.evaluate(()=>window.scrollBy(0,3000));await p.waitForTimeout(200);const b=await p.locator('.studio-nav').boundingBox();assert.ok(b.y>=0&&b.y<130,'nav at '+b.y);
  await p.reload();await p.waitForFunction(()=>window.DT&&DT.settingsOpen&&DT.glossReady&&document.readyState==='complete');await open(p);assert.equal(await name(),'تعابير الدروس · B2');
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);assert.deepEqual(p.errors,[]);await p.context().close();
});
test('the bar counts what is made and what is left, and checking a recording does not hide it',async()=>{
  const{p,on}=await studio();await reading(p);const n=await p.locator('.studio-row').count();
  let open1;on.gate=null;await btn(p,'ولّد الناقص').click();await p.waitForFunction(()=>/اكتمل [2-9]/.test(document.querySelector('.jb-c')?.textContent));on.gate=new Promise(r=>open1=r);await state(p,'run');await p.waitForTimeout(400);
  const t=await job(p).innerText(),[,done]=t.match(/اكتمل (\d+)/),[,left]=t.match(/بقي (\d+)/);assert.equal(+done+ +left,n);assert.match(t,/يعمل الآن/);await shot(p,'running');
  await p.locator('.studio-chip',{hasText:'للتدقيق'}).click();await p.locator('[data-check]').first().click();await p.waitForTimeout(300);
  assert.match(await job(p).innerText(),/يعمل الآن/);assert.equal(await job(p).evaluate(e=>e.getBoundingClientRect().top),0);
  /* it is there on every screen of the app */
  await p.evaluate(()=>DT.show('today'));assert.ok(await job(p).isVisible());
  await job(p).locator('button',{hasText:'إيقاف'}).click();await state(p,'stopping');open1();await state(p,'off');assert.match(await job(p).innerText(),/متوقّف/);await shot(p,'stopped');
  await job(p).locator('button',{hasText:'دقّقها'}).click();await p.waitForFunction(()=>document.body.dataset.view==='settings'&&document.querySelector('.studio-here .why').textContent==='للتدقيق');
  await job(p).locator('.jb-x').click();assert.equal(await p.locator('#jobbar').isVisible(),false);assert.deepEqual(p.errors,[]);await p.context().close();
});
test('stop works on a request that never answers and in a long wait, and the studio goes on without a reload',async()=>{
  const{p,on}=await studio();await reading(p);on.gem='hang';await btn(p,'ولّد الناقص').click();await state(p,'run');
  await job(p).locator('button',{hasText:'إيقاف'}).click();await state(p,'stopping');await job(p).locator('button',{hasText:'أوقف فوراً'}).click();await state(p,'off');
  on.gem='busy';await btn(p,'ولّد الناقص').click();await state(p,'wait');await shot(p,'waiting');const t=Date.now();await job(p).locator('button',{hasText:'إيقاف'}).click();await state(p,'off');assert.ok(Date.now()-t<1500);
  on.gem='ok';await one(p,0);await state(p,'done');assert.deepEqual(p.errors,[]);await p.context().close();
});
test('what is asked for during the work goes into the queue',async()=>{
  const{p,on}=await studio();await reading(p);let go;on.gate=new Promise(r=>go=r);
  await one(p,0);await state(p,'run');await one(p,1);await p.waitForFunction(()=>/بقي 2/.test(document.querySelector('.jb-c').textContent));
  assert.equal(await p.locator('button:disabled',{hasText:'في طابور التوليد'}).count(),2);go();await state(p,'done');assert.match(await job(p).innerText(),/اكتمل 2/);assert.equal(on.calls,2);await p.context().close();
});
test('it says why it stopped: the daily limit, or three failures one after another',async()=>{
  const{p,on}=await studio();await reading(p);on.gem='empty';await btn(p,'ولّد الناقص').click();await p.waitForSelector('.jb[data-st=err]',{timeout:20000});assert.equal(on.calls,3);assert.match(await job(p).innerText(),/ثلاث محاولات/);
  on.gem='day';await btn(p,'ولّد الناقص').click();await p.waitForFunction(()=>/لم يبقَ نموذج/.test(document.querySelector('.jb-w').textContent));await state(p,'err');
  /* the time left, counting down, and what it says once it is over */
  const z=()=>p.locator('.jb-z').innerText();assert.match(await z(),/يتجدّد الرصيد بعد .*(ساعة|ساعتين|ساعات|دقيقة|دقيقتين|دقائق)/);assert.doesNotMatch(await job(p).innerText(),/كاليفورنيا/);await shot(p,'limit');
  assert.deepEqual(await p.evaluate(()=>[1,2,5,12,60,61,125,183,492,1439].map(m=>DT.timeLeft(Date.now()+m*6e4-500))),['دقيقة','دقيقتين','5 دقائق','12 دقيقة','ساعة','ساعة ودقيقة','ساعتين و5 دقائق','3 ساعات و3 دقائق','8 ساعات و12 دقيقة','23 ساعة و59 دقيقة']);
  await p.evaluate(()=>{const n=Date.now;Date.now=()=>n()+864e5});await p.waitForFunction(()=>/تجدّد الرصيد، ويمكنك المتابعة/.test(document.querySelector('.jb-z').textContent),null,{timeout:20000});await p.context().close();
});
test('the upload has its own line: progress, a lost connection, stop, and the end',async()=>{
  const{p,on}=await studio();await reading(p);for(const i of[0,0,0]){await one(p,i);await state(p,'done');await p.waitForTimeout(150)}
  await tab(p,'الرفع');on.gitWait=300;on.git='flaky';let gate;on.gate=new Promise(r=>gate=r);
  await btn(p,'ارفع الكل (3)').click();await state(p,'run','up');await p.waitForFunction(()=>/اكتمل 1/.test(document.querySelector('.jb[data-job=up] .jb-c').textContent),null,{timeout:15000});await shot(p,'upload');
  await job(p,'up').locator('button',{hasText:'إيقاف'}).click();await state(p,'off','up');assert.equal(on.commits,0);
  on.git='hang';await btn(p,'ارفع الكل (3)').click();await state(p,'run','up');await job(p,'up').locator('button',{hasText:'إيقاف'}).click();await state(p,'off','up');
  on.git='ok';on.gitWait=20;await btn(p,'ارفع الكل (3)').click();await state(p,'done','up');assert.equal(on.commits,1);assert.match(await job(p,'up').innerText(),/رُفع 3/);await shot(p,'uploaded');
  /* both at once */
  await tab(p,'التسجيلات');await one(p,0);await state(p,'run');assert.ok(await job(p,'up').isVisible());gate();assert.deepEqual(p.errors,[]);await p.context().close();
});
test('a closed database is opened again: the buttons go on working',async()=>{
  const p0=await studio(),{p}=p0;await reading(p);await one(p,0);await state(p,'done');
  await p.evaluate(()=>{const T=IDBDatabase.prototype.transaction;let k=0;IDBDatabase.prototype.transaction=function(...a){if(!k++){this.close();}return T.apply(this,a)}});
  await p.locator('.studio-chip',{hasText:'للتدقيق'}).click();await p.locator('[data-check]').first().click();await p.waitForFunction(()=>![...document.querySelectorAll('.studio-row')].length);
  assert.deepEqual(p.errors,[]);await p.context().close();
});
test('new recordings neither move the list nor close a cut that is being checked',async()=>{
  const{p,on}=await studio();await tab(p,'الإعدادات');await p.locator('.studio input[type=number]').fill('0');await tab(p,'نظرة عامة');await p.locator('.studio-cell[aria-label^="نصوص القراءة · A1"]').click();
  /* two texts in one recording without a clear pause */
  await p.locator('.studio-mark:visible',{hasText:'تمرينان'}).first().click();on.sound=[3];await btn(p,'جرّب طلباً واحداً').click();await state(p,'done');assert.match(await job(p).innerText(),/مراجعة التقطيع/);
  await job(p).locator('button',{hasText:'راجع التقطيع'}).click();await p.waitForSelector('[data-ids]');await p.locator('.studio-mark:visible',{hasText:'تمرينان'}).count();
  await p.locator('.studio-kinds .studio-chip',{hasText:'القراءة'}).click();await p.locator('.studio-lv:not(.studio-kinds) .studio-chip',{hasText:'A1'}).click();await p.locator('.studio-chip',{hasText:/^الكل\d/}).last().click();await p.waitForFunction(()=>document.querySelectorAll('.studio-row').length>10);
  await p.locator('[data-review]').first().click();const marks=()=>p.locator('[data-ids] .studio-list').count();assert.equal(await marks(),1);
  on.sound=[8];let go;on.gate=new Promise(r=>go=r);await p.locator('.studio-row button',{hasText:/^ولّد$/}).first().click();await state(p,'run');
  const mid=p.locator('.studio-row').nth(9);await mid.evaluate(e=>window.scrollTo(0,e.getBoundingClientRect().top+scrollY-300));await p.waitForTimeout(200);const id=await mid.getAttribute('data-id'),y=()=>p.locator(`.studio-row[data-id="${id}"]`).evaluate(e=>e.getBoundingClientRect().top),y0=await y();
  go();await state(p,'done');await p.waitForTimeout(300);assert.ok(Math.abs(await y()-y0)<30,`${y0} → ${await y()}`);assert.equal(await marks(),1);assert.deepEqual(p.errors,[]);await p.context().close();
});
