/* Recordings kept for use without internet (js/offline.js; Ammar, 2026-12-25). A real browser with the real service worker;
   «without internet» = the server is closed. node --test offline.test.mjs */
import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
import {chromium} from 'playwright-core';
const ROOT=path.resolve(import.meta.dirname,'..'),TYPES={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',webmanifest:'application/json',svg:'image/svg+xml',png:'image/png',mp3:'audio/mpeg'},SHOTS=process.env.SHOTS;
let srv,port,url,br,patch={},slow=0,hits=[];const socks=new Set();
const listen=p=>new Promise(r=>{srv=http.createServer(async(q,s)=>{const u=decodeURIComponent(q.url.split('?')[0]),f=path.join(ROOT,u.replace(/\/$/,'/index.html'));
  if(/\.mp3$/.test(u)){hits.push(u);if(slow)await new Promise(r=>setTimeout(r,slow))}
  if(!f.startsWith(ROOT)||!fs.existsSync(f)){s.writeHead(404);return s.end()}
  s.writeHead(200,{'Content-Type':TYPES[f.split('.').pop()]||'application/octet-stream'});s.end(patch[u]||fs.readFileSync(f))});
  srv.on('connection',c=>{socks.add(c);c.on('close',()=>socks.delete(c))});srv.listen(p,'127.0.0.1',()=>{port=srv.address().port;url=`http://127.0.0.1:${port}/`;r()})});
const offline=()=>new Promise(r=>{srv.close(r);socks.forEach(c=>c.destroy())});
before(async()=>{await listen(0);br=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--no-proxy-server','--autoplay-policy=no-user-gesture-required']})});
after(async()=>{await br?.close();srv?.close()});
async function app({level='B1',sw=false,lang='ar',dark}={}){
  const c=await br.newContext({viewport:{width:390,height:844},locale:'ar',colorScheme:dark?'dark':'light',serviceWorkers:sw?'allow':'block'});
  await c.route(u=>new URL(u).hostname!=='127.0.0.1',r=>r.abort());
  await c.addInitScript(([level,lang])=>{if(localStorage.getItem('dt_lang_chosen'))return;localStorage.setItem('dt_lang_chosen','true');localStorage.setItem('dt_prefs_v1',JSON.stringify({lang}));
    localStorage.setItem('dt_tours_v1',JSON.stringify({today:1,progress:1,settings:1}));localStorage.setItem('dt_profile_v1',JSON.stringify({name:'سامي',nameLat:'Sami',goals:['dtz'],needs:[],level,goalMin:10,gender:'m',other:'',prof:'',planSet:true}))},[level,lang]);
  const p=await c.newPage();p.setDefaultTimeout(8000);p.errors=[];p.on('pageerror',e=>p.errors.push(String(e)));await load(p);return p}
const load=async p=>{await p.goto(url);await p.waitForFunction(()=>window.DT&&DT.acctUI&&DT.offClip)};
const card=async p=>{await p.evaluate(()=>{DT.show('settings');document.querySelector('[data-sg=lang]').open=true;document.querySelector('#offCard').scrollIntoView()});await p.waitForSelector('#offCard .off-row')};
const box=(p,k)=>p.locator(`[data-off="${k}"]`);
const kept=p=>p.evaluate(async()=>(await(await caches.open('dt-recordings')).keys()).filter(r=>/\.mp3$/.test(r.url)).length);
const shot=async(p,n)=>{if(SHOTS){await p.waitForTimeout(300);await p.locator('#offCard').screenshot({path:`${SHOTS}/${n}.png`})}};
const mf=JSON.parse(fs.readFileSync(path.join(ROOT,'audio/manifest.json'),'utf8')),inDir=d=>Object.values(mf).filter(e=>e.file.startsWith(`audio/${d}/`)).length;
/* plays the listening of a unit through the app's own way; true = the recording was heard, not the device voice */
const hear=(p,file)=>p.evaluate(async file=>{let on=false;const f=e=>{if(e.detail.on)on=e.detail.url};addEventListener('dt:clip',f);const r=DT.playClip(file);setTimeout(()=>DT.stopSpeak(),1500);const ok=await r;removeEventListener('dt:clip',f);return{ok,on}},file);

test('her level is chosen beforehand; it plays without internet, also after an update of the app',async()=>{
  const p=await app({sw:true});await p.evaluate(()=>navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready));await load(p);
  await p.waitForFunction(async()=>navigator.serviceWorker.controller&&(await caches.keys()).some(k=>k.startsWith('dt-v')));await card(p);
  assert.ok(await box(p,'b1').isChecked());assert.ok(!await box(p,'a1').isChecked());await shot(p,'choose');
  await box(p,'abc').check();await p.locator('#off-go').click();await p.waitForFunction(()=>document.querySelectorAll('.off-st.ok').length===2,null,{timeout:60000});await shot(p,'done');
  assert.equal(await kept(p),inDir('b1')+inDir('abc'));
  const e=mf['b1-1'];assert.ok(e);
  /* what sw.js does when a new version starts */
  await p.evaluate(async()=>{const c=await fetch('sw.js').then(r=>r.text()),C=c.match(/const C='([^']+)'/)[1],OWN=C.split('-v')[0]+'-v';await caches.open('dt-v1');for(const k of await caches.keys())if(k!==C&&k.startsWith(OWN))await caches.delete(k)});
  await offline();try{
    await load(p);const got=await p.evaluate(()=>DT.offManifest().then(m=>!!m['b1-1']));assert.ok(got);
    assert.deepEqual(await hear(p,e.file),{ok:true,on:e.file});
    const real=await p.evaluate(async()=>{const u=DT.COURSE.B1.find(x=>x.id==='b1-1');return DT.courseAudio(u.id,u.listen.lines)});assert.equal(real,e.file);
    assert.equal((await hear(p,mf['c1-1'].file)).ok,false); // not downloaded: the caller uses the device voice
    await p.context().setOffline(true);await card(p);await p.waitForFunction(()=>/لا يوجد/.test(document.querySelector('#offCard').innerText));await shot(p,'offline');assert.match(await p.locator('#offCard').innerText(),/لا يوجد اتصال/);
  }finally{await listen(port)}
  assert.deepEqual(p.errors.filter(x=>!/fetch/.test(x)),[]);await p.context().close()});

test('all levels at once, stop, go on where it stopped, delete',async()=>{
  const p=await app({level:'A1'});await card(p);await box(p,'*').check();for(const l of['abc','a1','a2','b1','b2','c1','c2'])assert.ok(await box(p,l).isChecked(),l);
  slow=60;await p.locator('#off-go').click();await p.waitForFunction(()=>+(document.querySelector('#off-n')?.textContent.match(/^\d+/)||[0])[0]>25);await shot(p,'running');
  await p.getByRole('button',{name:'أوقف التنزيل'}).click();await p.waitForSelector('#off-go');slow=0;const n=await kept(p);assert.ok(n>20&&n<594);await shot(p,'stopped');
  await p.reload();await p.waitForFunction(()=>window.DT&&DT.offClip);await card(p);
  hits=[];await box(p,'*').check();await p.locator('#off-go').click();await p.waitForFunction(()=>document.querySelectorAll('.off-st.ok').length===7,null,{timeout:90000});
  assert.equal(hits.length+n,Object.keys(mf).length);assert.equal(await p.locator('#off-go').count(),0);await shot(p,'all');
  await p.getByRole('button',{name:'حذف تسجيلات A1'}).click();await p.waitForSelector('#off-go');assert.equal(await kept(p),Object.keys(mf).length-inDir('a1'));
  assert.deepEqual(p.errors,[]);await p.context().close()});

test('a recording made again: the card offers it, and playing fetches it',async()=>{
  const p=await app({level:'C2'});await card(p);await p.locator('#off-go').click();await p.waitForSelector('.off-st.ok');
  const ids=Object.keys(mf).filter(k=>mf[k].file.startsWith('audio/c2/')).slice(0,2),m2=structuredClone(mf);for(const k of ids)m2[k].made='2027-01-01T00:00:00Z';patch={'/audio/manifest.json':JSON.stringify(m2)};
  try{await p.reload();await p.waitForFunction(()=>window.DT&&DT.offClip);await card(p);assert.match(await p.locator('#offCard').innerText(),/2 تسجيل أُعيد إنتاجه/);assert.ok(await box(p,'c2').isChecked());
    hits=[];assert.ok((await hear(p,mf[ids[0]].file)).on);assert.deepEqual(hits,['/'+mf[ids[0]].file]);
    await p.evaluate(()=>DT.show('today'));await card(p);await p.waitForFunction(()=>/1 تسجيل أُعيد/.test(document.querySelector('#offCard').innerText));
    hits=[];await p.locator('#off-go').click();await p.waitForSelector('.off-st.ok');assert.equal(hits.length,1);
  }finally{patch={}}
  assert.deepEqual(p.errors,[]);await p.context().close()});

test('stopped before the kept copy is read: nothing plays afterwards; without downloads nothing changes',async()=>{
  const p=await app({level:'B1'});assert.ok((await hear(p,mf['b1-1'].file)).on);await card(p);await p.locator('#off-go').click();await p.waitForSelector('.off-st.ok');
  const r=await p.evaluate(async f=>{let on=0;addEventListener('dt:clip',()=>on++);const a=DT.playClip(f);DT.stopSpeak();const ok=await a;await new Promise(r=>setTimeout(r,800));return{ok,on}},mf['b1-1'].file);assert.deepEqual(r,{ok:true,on:0});
  assert.deepEqual(p.errors,[]);await p.context().close()});

test('the interface in German, dark',async()=>{const p=await app({lang:'de',dark:true});await card(p);await shot(p,'german-dark');const t=await p.locator('#offCard').innerText();assert.doesNotMatch(t,/[\u0600-\u06ff]/);assert.match(t,/Alle Niveaus/);await p.context().close()});
