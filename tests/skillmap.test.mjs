/* «مهارات» as a map (js/skillmap.js, Ammar 2026-12-24) in a real browser. Needs no emulator: node --test skillmap.test.mjs */
import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
import {chromium} from 'playwright-core';
const ROOT=path.resolve(import.meta.dirname,'..'),TYPES={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',webmanifest:'application/json',svg:'image/svg+xml',png:'image/png'};
const SHOTS=process.env.SHOTS;
let srv,url,br;
before(async()=>{
  srv=http.createServer((q,r)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[f.split('.').pop()]||'application/octet-stream'});r.end(fs.readFileSync(f))});
  await new Promise(r=>srv.listen(0,'127.0.0.1',r));url=`http://127.0.0.1:${srv.address().port}/`;
  br=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--no-proxy-server']});
});
after(async()=>{await br?.close();srv?.close()});
async function open({skillLv={},level='B1',key='',lang='ar',ls={},width=390}={}){
  const c=await br.newContext({viewport:{width,height:844},locale:'ar',serviceWorkers:'block'});
  await c.route(u=>new URL(u).hostname!=='127.0.0.1',r=>r.abort());
  await c.addInitScript(ls=>{if(!localStorage.getItem('dt_lang_chosen'))for(const k in ls)localStorage.setItem(k,JSON.stringify(ls[k]))},{dt_map_v1:{},...ls});
  await c.addInitScript(([k,skillLv,level])=>{if(localStorage.getItem('dt_lang_chosen'))return;
    localStorage.setItem('dt_lang_chosen','true');localStorage.setItem('dt_tours_v1',JSON.stringify({today:1,path:1,chat:1,live:1,learnhub:1,skills:1,genus:1}));
    localStorage.setItem('dt_profile_v1',JSON.stringify({name:'سامي',nameLat:'Sami',goals:['dtz'],needs:[],level,skillLv,goalMin:10,gender:'m',other:'',prof:'',planSet:true}));if(k)localStorage.setItem('dt_key',JSON.stringify(k))},[key,skillLv,level]);
  const p=await c.newPage();p.errors=[];p.on('pageerror',e=>p.errors.push(String(e)));await p.goto(url);await p.waitForFunction(()=>window.DT&&DT.acctUI);
  await p.evaluate(()=>{DT.ask=async()=>({reply_de:'Guten Tag! Wie geht es Ihnen?',reply_ar:'مرحبا',ideas:[],corrections:[],new_words:[],score:80,criteria:[],tips_ar:[],corrected_text:'ok',model_answer:'ok',summary_ar:'جيد',focus_ar:[],practice:[]});DT.savePrefs({shareMine:false});DT.show('path')});
  return p;
}

const show=async(p,k)=>{await p.evaluate(k=>DT.show('skills',k),k);await p.waitForSelector('#s-map .sm-stop')};
const ids=p=>p.evaluate(()=>[...document.querySelectorAll('.sm-stop')].map(e=>e.dataset.id));
const tap=(p,id)=>p.evaluate(id=>document.querySelector(`.sm-stop[data-id="${id}"]`).dispatchEvent(new MouseEvent('click',{bubbles:true})),id);
const shot=async(p,n)=>{if(SHOTS){await p.waitForTimeout(500);await p.screenshot({path:`${SHOTS}/${n}.png`})}};
const target=p=>p.evaluate(()=>document.querySelector('.sm-halo').parentNode.dataset.id);
const map=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('dt_map_v1')));
const right=async p=>{for(let i=0;i<40;i++){if(await p.locator('#s-area .result').count())return;
  await p.evaluate(()=>{const id=window.ID,B=DT.BANK.B1,x=[...B.read,...B.listen].find(x=>x.id===id),q=[...document.querySelectorAll('#s-area .q')].find(q=>q.offsetParent&&q.querySelector('.opt:not([disabled])'));if(!q)return;
    const o=[...q.querySelectorAll('.opt')],k=x.questions.find(k=>q.querySelector('.qt').textContent.includes(k.q_de)),want=k.options_de?k.options_de[k.answer]:k.answer?'richtig':'falsch';(o.find(e=>e.textContent.trim()===want)||o[0]).click()});await p.waitForTimeout(150);
  await p.evaluate(()=>{const n=[...document.querySelectorAll('#s-area button')].find(b=>b.offsetParent&&/^(التالي|النتيجة)/.test(b.textContent));n&&n.click()})}};

test('every shipped text of every level is one stop, every stage ends with its star',async()=>{
  const p=await open();const r=await p.evaluate(()=>{const o={};for(const l of Object.keys(DT.LEVELS)){DT.S.profile.level=l;DT.show('today');DT.show('skills');const on=[...document.querySelectorAll('.sm-stop')].map(e=>e.dataset.id);
    const B=DT.BANK[l],all=['listen','read','write','diktat'].flatMap(k=>B[k].map(x=>x.id));o[l]={miss:all.filter(i=>!on.includes(i)),dup:on.length-new Set(on).size,extra:on.filter(i=>!all.includes(i)&&!i.startsWith('star-')).length,stars:on.filter(i=>i.startsWith('star-')).length,stages:document.querySelectorAll('.sm-stage').length}}return o});
  for(const l in r)assert.deepEqual(r[l],{miss:[],dup:0,extra:0,stars:7,stages:7},l);assert.deepEqual(p.errors,[]);
});
test('starts at the level of the path without any menu; a locked stop does not open',async()=>{
  const p=await open({level:'A2'});await show(p);assert.equal(await p.locator('.sm-lv .sm-de').textContent(),'A2');assert.equal(await p.locator('#v-skills .setup').isVisible(),false);
  const a=await ids(p);assert.equal(await target(p),a[0]);await tap(p,a.at(-1));assert.equal(await p.locator('.mapsheet').count(),0);assert.deepEqual(p.errors,[]);
});
test('a passed text drives the bus on, counts for the path and leads back to the map',async()=>{
  const p=await open();await show(p,'read');const id=await target(p);assert.match(id,/-r/);await tap(p,id);assert.match(await p.locator('.sm-credit').textContent(),/الوحدة/);await p.click('.sm-go');
  await p.waitForSelector('#s-area .opt');assert.equal(await p.locator('#s-map').isVisible(),false);assert.equal(await p.locator('#v-skills .focus-head').count(),1);
  await p.evaluate(id=>window.ID=id,id);await right(p);await p.waitForSelector('#s-area .result');const m=await map(p);assert.ok(m[id]>=60,JSON.stringify(m));
  assert.ok(await p.evaluate(()=>!!DT.loadPath().units[0].done.read));
  await p.locator('#s-area .result button',{hasText:'إلى الخريطة'}).click();await p.waitForSelector('#s-map .sm-town',{state:'visible'});assert.notEqual(await target(p),id);
  assert.equal(await p.locator('#v-skills .focus-head').count(),0);assert.deepEqual(p.errors,[]);
});
test('a failed text stays open and is offered again',async()=>{
  const p=await open();await show(p);const id=await target(p);await p.evaluate(id=>DT.mapDone(id,40),id);assert.deepEqual(await map(p),{});await p.evaluate(id=>DT.mapDone(id,75),id);assert.deepEqual(await map(p),{[id]:75});
  await p.evaluate(id=>DT.mapDone(id,65),id);assert.equal((await map(p))[id],75);
});
test('back from an exercise shows the map, not an empty page; also the back button of the phone',async()=>{
  for(const how of['head','phone']){const p=await open();await show(p);const id=await target(p);await tap(p,id);await p.click('.sm-go');await p.waitForSelector('#s-area .opt');await p.waitForTimeout(300);
    if(how==='head')await p.click('.focus-head .fh-x');else await p.evaluate(()=>history.back());
    await p.waitForSelector('#s-map .sm-town',{state:'visible'});assert.equal(await p.evaluate(()=>document.body.dataset.view+(document.body.dataset.focus||'')),'skills',how);assert.deepEqual(p.errors,[])}
});
test('writing opens from its stop and is done with the required length, without Gemini',async()=>{
  const p=await open();await show(p,'write');const id=await target(p);await tap(p,id);await p.click('.sm-go');await p.waitForSelector('#s-area textarea');
  assert.ok(await p.locator('#v-skills .focus-head').isVisible());await p.locator('#s-area textarea').fill(Array(140).fill('Wort').join(' '));
  await p.evaluate(()=>{const b=[...document.querySelectorAll('#s-area .btn')].find(b=>b.offsetParent&&!b.disabled);b.click()});await p.waitForTimeout(800);assert.ok(id in await map(p));
});
test('the end of a stage: the town sign once, points once, then the next stage',async()=>{
  const p=await open();await show(p);const a=await ids(p),i=a.findIndex(x=>x.startsWith('star-'));await p.evaluate(x=>{localStorage.setItem('dt_map_v1',JSON.stringify(Object.fromEntries(x.map(i=>[i,80]))));DT.show('today');DT.show('skills')},a.slice(0,i));
  assert.equal(await target(p),a[i]);await tap(p,a[i]);assert.ok(await p.locator('.sm-ort').isVisible());await p.click('.sm-go');assert.equal((await map(p))[a[i]],1);assert.equal(await target(p),a[i+1]);assert.deepEqual(p.errors,[]);
});
test('the last star of a level leads to the next level',async()=>{
  const p=await open();await show(p);const a=await ids(p);await p.evaluate(x=>{localStorage.setItem('dt_map_v1',JSON.stringify(Object.fromEntries(x.map(i=>[i,80]))));DT.show('today');DT.show('skills')},a.slice(0,-1));
  await tap(p,a.at(-1));await p.click('.sm-go');assert.equal(await p.locator('.sm-lv .sm-de').textContent(),'B2');assert.deepEqual(p.errors,[]);
});
test('a finished level can be opened again: nothing left to aim at',async()=>{
  const p=await open();await show(p);const a=await ids(p);await p.evaluate(x=>{localStorage.setItem('dt_map_v1',JSON.stringify(Object.fromEntries(x.map(i=>[i,80]))));DT.show('today');DT.show('skills')},a);
  assert.equal(await p.locator('.sm-halo').count(),0);await tap(p,a[0]);assert.match(await p.locator('.sm-go').textContent(),/أعد/);assert.deepEqual(p.errors,[]);
});
test('another level is chosen by its sign',async()=>{
  const p=await open();await show(p);await p.click('.sm-lv');assert.equal(await p.locator('.sm-lvb').count(),6);await p.locator('.sm-lvb',{hasText:'C1'}).click();assert.equal(await p.locator('.sm-lv .sm-de').textContent(),'C1');assert.match(await target(p),/c1/);
  await p.evaluate(()=>{DT.show('today');DT.show('skills')});assert.equal(await p.locator('.sm-lv .sm-de').textContent(),'B1');
});
test('what she did before the map is on it',async()=>{
  const p=await open();const a=await p.evaluate(()=>{const r=DT.BANK.B1.read.slice(0,4).map(x=>x.id);localStorage.removeItem('dt_map_v1');localStorage.setItem('dt_bank_seen_v1',JSON.stringify(r));
    DT.S.scores.push({skill:'read',lvl:'B1',score:80,at:1},{skill:'read',lvl:'B1',score:30,at:2},{skill:'read',lvl:'B1',score:70,at:3},{skill:'read',lvl:'A2',score:90,at:3});return r});
  await show(p);assert.deepEqual(Object.keys(await map(p)).sort(),a.slice(2).sort());
});
test('the same exercise inside a unit draws no map there',async()=>{
  const p=await open();await p.locator('#p-units .unit.cur .stepsrow').first().locator('.step',{hasText:'قراءة'}).click();await p.waitForSelector('#p-area .stepin .opt');assert.equal(await p.locator('.sm-town').count(),0);
});
for(const lang of['en','de'])test(`no Arabic is left on the map in ${lang}`,async()=>{
  const p=await open({ls:{dt_prefs_v1:{lang}}});assert.equal(await p.evaluate(()=>DT.lang()),lang);await show(p);await p.waitForTimeout(400);const ar=()=>p.evaluate(()=>[...document.querySelectorAll('#s-map text,#s-map span,#s-map b,#s-map small,.mapsheet *')].filter(e=>!e.children.length&&/[\u0600-\u06ff]/.test(e.textContent)).map(e=>e.textContent));
  assert.deepEqual(await ar(),[]);await tap(p,await target(p));await p.waitForTimeout(300);await shot(p,'map-'+lang);
  assert.deepEqual(await ar(),await p.evaluate(()=>[...document.querySelectorAll('.sm-t')].map(e=>e.textContent).filter(t=>/[\u0600-\u06ff]/.test(t))));
});
test('fits a narrow phone; keyboard works',async()=>{
  const p=await open({width:320});await show(p);assert.ok(await p.evaluate(()=>document.querySelector('#s-map').scrollWidth<=innerWidth&&document.querySelector('.sm-head').getBoundingClientRect().right<=innerWidth));
  await p.locator('.sm-stop').first().focus();await p.keyboard.press('Enter');assert.ok(await p.locator('.sm-go').isVisible());
});

test('one level everywhere: the map stays at the level of the path, the adapted level is only a suggestion',async()=>{
  const p=await open({skillLv:{read:'A2'}});await show(p,'read');assert.equal(await p.locator('.sm-lv .sm-de').textContent(),'B1');assert.match(await target(p),/b1/);
  await p.click('.sm-lv');assert.match(await p.locator('.mapsheet').textContent(),/قراءة: نتائجكَ? تناسب A2/);await shot(p,'levels');
  await p.locator('.mapsheet .sheet-top .mini').click();await p.evaluate(()=>DT.show('progress'));assert.match(await p.locator('.lvls').textContent(),/«مهارات» تبدأ دائماً بمستوى مسارك/);await shot(p,'card');assert.deepEqual(p.errors,[]);
});
