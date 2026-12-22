/* The nightly job and the owner's page (stats/) against the local emulator. The numbers on the page are compared with what was put in. Run through analytics.sh. */
import test,{before,after} from 'node:test';import assert from 'node:assert/strict';
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {chromium} from 'playwright-core';
import {database,nightly} from '../tools/analytics/nightly.mjs';import {loadEvents,addDays} from '../tools/analytics/totals.mjs';
const ROOT=path.resolve(import.meta.dirname,'..'),PROJ='demo-analytics',HOST='http://127.0.0.1:8080',EV=loadEvents(),db=database({project:PROJ,token:'owner',host:HOST});
const NOW=Date.parse('2026-03-20T02:40:00Z'),LAST='2026-03-19',hex=n=>n.toString(16).padStart(32,'c');
const TYPES={html:'text/html',js:'text/javascript',css:'text/css',woff2:'font/woff2'};let srv,url,br;
const clear=()=>fetch(`${HOST}/emulator/v1/projects/${PROJ}/databases/(default)/documents`,{method:'DELETE'});
before(async()=>{
  srv=http.createServer((q,r)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[f.split('.').pop()]||'application/octet-stream'});r.end(fs.readFileSync(f))});
  await new Promise(r=>srv.listen(0,'127.0.0.1',r));url=`http://127.0.0.1:${srv.address().port}/stats/`;br=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--no-proxy-server']});
  for(const[localId,email]of[['not-set-yet','owner@example.com'],['somebody','other@example.com']])await fetch(`http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/${PROJ}/accounts`,{method:'POST',headers:{Authorization:'Bearer owner','Content-Type':'application/json'},body:JSON.stringify({localId,email,password:'a-long-password'})});
  await clear();
});
after(async()=>{await br?.close();srv?.close()});
let k=0;
const batch=(aid,day,list,x={})=>{const sid=(++k).toString(16).padStart(16,'0'),t0=Date.parse(day+'T10:00:00Z');return db.set(`u/${aid}/b/${sid}_1`,{sid,day,n:list.length,events:JSON.stringify(list.map(([s,n,scr,p],i)=>({n,t:t0+s*1000,q:i+1,s:scr,...(p?{p}:{})}))),v:1,app:'dt',ver:'dt-v1',env:'prod',plat:'web',dev:'phone',lang:'ar',level:'A1',created:new Date(t0+6e5),...x})};
/* a visit of 100 seconds; done: the lesson is finished */
const visit=done=>[[0,'session_start','path'],[0,'screen_view','path',{how:'start'}],[1,'lesson_start','path',{id:'a1-1'}],[2,'lesson_card','path',{id:'a1-1',card:'exercises',i:6,n:8}],[10,'exercise_start','path',{set:'a1-1.exercises',n:3}],...(done?[[40,'exercise_done','path',{set:'a1-1.exercises',score:70,n:3}],[90,'lesson_done','path',{id:'a1-1',score:90}]]:[]),[100,'app_hide','path',{ms:100000}]];
const total=async id=>{const d=await db.get('totals/'+id);return d&&{...d,...JSON.parse(d.d)}};
const left=async aid=>(await db.query('u/'+aid,{from:[{collectionId:'b'}]})).length;

test('90 days: older events go, younger stay; a number without data is forgotten; small and old totals go',async()=>{
  const a=hex(1),b=hex(2);await db.commit([batch(a,addDays(LAST,-90),visit()),batch(a,addDays(LAST,-88),visit()),batch(a,LAST,visit()),batch(b,addDays(LAST,-95),visit()),db.set('u/'+b,{m:JSON.stringify({prod:{app:'dt',first:addDays(LAST,-95),days:[addDays(LAST,-95)],vers:{'dt-v1':addDays(LAST,-95)}}})}),
    db.set('totals/prod_dt_2024-03-01',{day:'2024-03-01',d:'{}'}),db.set('totals/prod_dt.level.A1_2025-11-01',{day:'2025-11-01',small:'2025-11-01',d:'{}'}),db.set('totals/prod_dt_2025-11-01',{day:'2025-11-01',d:'{}'})]);
  const r=await nightly(db,EV,NOW);assert.equal(r.batchesDeleted,2);assert.equal(r.totalsDeleted,2);assert.equal(await left(a),2);assert.equal(await left(b),0);assert.equal(await db.get('u/'+b),null);
  assert.ok(await db.get('totals/prod_dt_2025-11-01'));assert.equal((await total('prod_all_'+LAST)).users,1);assert.ok((await db.get(`totals/prod_dt.level.A1_${LAST}`)).small);await clear();
});
test('run twice: the same totals; a late batch is added; after nights without a run the missing days are there',async()=>{
  const a=hex(3);await db.commit([batch(a,LAST,visit(true)),batch(a,addDays(LAST,-6),visit())]);await nightly(db,EV,NOW);const one=await total('prod_dt_'+LAST);await nightly(db,EV,NOW);assert.deepEqual(await total('prod_dt_'+LAST),one);assert.equal(one.sessions,1);
  await db.commit([batch(hex(4),addDays(LAST,-1),visit())]);await nightly(db,EV,NOW+1);assert.equal((await total('prod_dt_'+addDays(LAST,-1))).sessions,1);
  await db.commit([db.set('job/state',{last:addDays(LAST,-9)})]);await nightly(db,EV,NOW);assert.equal((await total('prod_dt_'+addDays(LAST,-6))).users,1);assert.equal((await total('prod_dt_'+LAST)).mau,2);await clear();
});
async function page(mail='owner@example.com',view={width:1100,height:900}){const c=await br.newContext({viewport:view,deviceScaleFactor:1});await c.addInitScript(()=>localStorage.setItem('trk_emu','1'));const p=await c.newPage();p.errors=[];p.on('pageerror',e=>p.errors.push(String(e)));p.on('console',m=>{if(m.type()==='error'&&!/40[034]/.test(m.text()))p.errors.push(m.text())});await p.goto(url);
  if(mail){await p.fill('[name=mail]',mail);await p.fill('[name=pw]','a-long-password');await p.click('form button');await p.waitForFunction(()=>!document.querySelector('form')&&!document.querySelector('[aria-busy]'))}return p}
const tileOf=(p,t)=>p.locator('.tiles div',{hasText:t}).locator('b').textContent();
test('the page: only for the owner, and its numbers are the ones put in',async()=>{
  const ws=[];for(let i=0;i<24;i++){ws.push(batch(hex(100+i),LAST,visit(i<18),{ver:'dt-v2'}));ws.push(batch(hex(100+i),addDays(LAST,-1),visit(i<6)))}
  await db.commit(ws);await db.commit(Array.from({length:3},(_,i)=>batch(hex(200+i),LAST,visit(true),{env:'test'})));
  await db.commit([batch(hex(300),LAST,visit(true),{level:'C1'})]);await db.commit([db.set('job/state',{last:addDays(LAST,-3)})]);await nightly(db,EV,NOW);
  const o=await page('other@example.com');assert.match(await o.locator('#main').textContent(),/لا يملك صلاحية/);
  const p=await page();assert.equal(await tileOf(p,'نشطون في آخر 7 أيام'),'25');assert.equal(await tileOf(p,'الجلسات'),'49');
  /* 24 attempts the day before (6 finished), 24 yesterday (18 finished) and one of somebody else (finished) */
  assert.deepEqual(await p.locator('[data-j=lesson] li b').allTextContents(),['49','49','25','25','0']);assert.equal(await tileOf(p,'دروس اكتملت'),'51%');
  await p.selectOption('[data-f=app]','dt');await p.waitForFunction(()=>/dt-v2/.test(document.body.textContent)&&!document.querySelector('[aria-busy]'));await p.waitForFunction(()=>/ارتباط/.test(document.body.textContent));
  if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+'-wide.png',fullPage:true});
  await p.selectOption('[data-f=part]','level.C1');await p.waitForFunction(()=>/أقل من 5 أشخاص/.test(document.body.textContent));assert.equal(await p.locator('.tiles').count(),0);
  await p.selectOption('[data-f=env]','test');await p.waitForFunction(()=>/بيانات تجريبية من/.test(document.body.textContent)&&document.querySelector('.tiles'));assert.equal(await tileOf(p,'الجلسات'),'3');assert.match(await tileOf(p,'دروس اكتملت'),/^3 من 3$/);assert.deepEqual(p.errors,[]);
  const s=await page('owner@example.com',{width:390,height:844});assert.ok(await s.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));if(process.env.SHOT)await s.screenshot({path:process.env.SHOT+'-phone.png',fullPage:true});assert.deepEqual(s.errors,[]);
  await s.click('#out');assert.equal(await s.locator('form').count(),1);await s.reload();assert.equal(await s.locator('form').count(),1);
});
