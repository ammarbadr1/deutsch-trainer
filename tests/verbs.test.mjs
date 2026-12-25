/* «الأفعال» (js/verbs.js) and the medals (js/medals.js; Ammar, 2026-12-24). In a real browser, no emulator: node --test verbs.test.mjs */
import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
import {chromium} from 'playwright-core';
const ROOT=path.resolve(import.meta.dirname,'..'),TYPES={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',webmanifest:'application/json',svg:'image/svg+xml',png:'image/png'},SHOTS=process.env.SHOTS;
let srv,url,br;
before(async()=>{
  srv=http.createServer((q,r)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[f.split('.').pop()]||'application/octet-stream'});r.end(fs.readFileSync(f))});
  await new Promise(r=>srv.listen(0,'127.0.0.1',r));url=`http://127.0.0.1:${srv.address().port}/`;
  br=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--no-proxy-server']});
});
after(async()=>{await br?.close();srv?.close()});
async function learner({level='B1',verbs,lang,dark=false,width=390}={}){
  const c=await br.newContext({viewport:{width,height:844},locale:'ar',colorScheme:dark?'dark':'light',hasTouch:true,serviceWorkers:'block'});await c.route(u=>new URL(u).hostname!=='127.0.0.1',r=>r.abort());
  await c.addInitScript(([level,verbs,lang])=>{if(localStorage.getItem('dt_lang_chosen'))return;localStorage.setItem('dt_lang_chosen','true');if(lang)localStorage.setItem('dt_prefs_v1',JSON.stringify({lang}));
    localStorage.setItem('dt_tours_v1',JSON.stringify({today:1,path:1,learnhub:1,progress:1,genus:1,verbs:1}));if(verbs)localStorage.setItem('dt_verbs_v1',JSON.stringify(verbs));
    localStorage.setItem('dt_profile_v1',JSON.stringify({name:'سامي',nameLat:'Sami',goals:['dtz'],needs:[],level,goalMin:10,gender:'m',other:'',prof:'',planSet:true}))},[level,verbs,lang]);
  const p=await c.newPage();p.errors=[];p.on('pageerror',e=>p.errors.push(String(e)));await p.goto(url);await p.waitForFunction(()=>window.DT&&DT.acctUI&&DT.verbsShow);
  await p.evaluate(()=>DT.show('verbs'));await p.waitForSelector('.vb-card');return p}
const end=async p=>{assert.deepEqual(p.errors,[]);await p.context().close()};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const shot=async(p,n)=>{if(SHOTS){await wait(350);await p.screenshot({path:`${SHOTS}/${n}.png`,fullPage:true})}};
/* the question on the screen, found again in the pack */
const ask=p=>p.evaluate(()=>{const C=document.querySelector('.vb-cell:not([hidden])'),w=C.querySelector('.vb-verb b').textContent,V=LANG.VERBS,slot=!!C.querySelector('.vb-slot'),inp=!!C.querySelector('.vb-form input'),
  opts=[...C.querySelectorAll('.vb-opts .opt')].map(b=>b.textContent),i=V.all.irr.find(v=>v.inf===w),s=V.all.sep.find(v=>v.inf===w),past=!!C.querySelector('.vb-lines');
  const forms=i?[i.past,i.pp]:s.s.map(x=>x.a),aux=i&&i.s.match(/\[(.+?)\]/)[1];return{w,slot,inp,opts,at:slot&&V.task(w+'|s',0).at,right:inp?(past?i.past:i.pp):opts.find(o=>i&&opts.length===2?o===aux:i&&past?o===i.past:forms.includes(o))}});
async function answer(p,ok){const q=await ask(p);
  if(q.slot)await p.locator(ok?`.vb-cell:not([hidden]) .vb-slot[data-i="${q.at}"]`:`.vb-cell:not([hidden]) .vb-slot:not([data-i="${q.at}"])`).first().click();
  else if(q.inp){await p.locator('.vb-cell:not([hidden]) .vb-form input').fill(ok?q.right:'xx');await p.locator('.vb-cell:not([hidden]) .vb-form').first().locator('[type=submit]').click()}
  else await p.locator('.vb-cell:not([hidden]) .vb-opts .opt').filter({hasText:ok?new RegExp(`^${q.right}$`):new RegExp(`^(?!${q.right}$)`)}).first().click();
  return q}
const go=async p=>{await wait(60);await p.locator('.vb-ask:visible').click()};
const pos=p=>p.locator('.qpos:visible').first().textContent();

test('a round of forms: right goes on, wrong must be put right and comes back',async()=>{
  const p=await learner({level:'A2'});assert.match(await pos(p),/1 من 12/);assert.equal(await p.locator('#vb-mode').inputValue(),'k');await shot(p,'1-choose');
  const q=await answer(p,false);await p.waitForSelector('.fixhint');await shot(p,'2-wrong');assert.equal(await p.locator('#vb-wrong .badge').textContent(),'1');
  await p.locator('.opt.fixme').click();await go(p);assert.match(await pos(p),/2 من 12/);
  await p.getByRole('button',{name:'→ السابق'}).click();assert.equal(await p.locator('.vb-verb:visible b').textContent(),q.w);await shot(p,'13-previous');await p.getByRole('button',{name:'إلى الحالي'}).click();assert.match(await pos(p),/2 من 12/);
  for(let i=0;i<11;i++){await answer(p,true);await go(p)}
  assert.match(await pos(p),/مرة أخرى/);assert.equal((await ask(p)).w,q.w);await answer(p,true);await go(p);
  await p.waitForSelector('.result');await shot(p,'3-result');assert.match(await p.locator('.result').innerText(),/92%/);await end(p)});
test('written once it was right, and a wrong one is written again',async()=>{
  const all=Object.fromEntries(['gehen|p','gehen|k','essen|p','trinken|k'].map(k=>[k,1]));const p=await learner({level:'A1',verbs:all});
  await p.evaluate(()=>{LANG.VERBS.sets[0].keys=()=>['gehen|p','trinken|k'];DT.verbsShow()});await p.waitForSelector('.vb-form');await shot(p,'4-write');
  const q=await answer(p,false);await p.locator('.vb-cell:not([hidden]) .fixrow input').fill(q.right);await shot(p,'5-write-wrong');await p.locator('.vb-cell:not([hidden]) .fixrow [type=submit]').click();await go(p);
  await answer(p,true);await go(p);const s=await p.evaluate(()=>JSON.parse(localStorage.getItem('dt_verbs_v1')));assert.deepEqual([s['gehen|p'],s['trinken|k']].sort(),[0,2]);await end(p)});
test('the separable part is put at its place',async()=>{
  const p=await learner({level:'B1'});await p.locator('[data-vb=sep]').click();await p.waitForSelector('.vb-slot');await shot(p,'6-slot');
  await answer(p,false);await p.waitForSelector('.fixhint');await shot(p,'7-slot-wrong');await p.locator('.vb-slot.fixme').click();await go(p);await answer(p,true);await shot(p,'8-slot-right');await go(p);assert.match(await pos(p),/3 من 12/);
  await p.locator('#vb-rules summary').click();await p.locator('#vb-all summary').click();await shot(p,'9-list');assert.ok(await p.locator('#vb-all .vb-row').count()>40);await end(p)});
test('every separable verb: the sentence comes back whole, at both kinds of place',async()=>{
  const p=await learner({});const bad=await p.evaluate(()=>LANG.VERBS.all.sep.map(v=>{const t=LANG.VERBS.task(v.inf+'|s',0),w=[...t.words];w.splice(t.at,0,t.part);return[w.join(' ')+t.end,t.after.de]}).filter(([a,b])=>a!==b));assert.deepEqual(bad,[]);await end(p)});
test('pause, start again, go on at the same question',async()=>{
  const p=await learner({level:'B1'});await answer(p,true);await go(p);const a=[await pos(p),(await ask(p)).w];await p.locator('.restbtn:visible').click();await p.locator('.restsheet').getByRole('button',{name:'إلى «اليوم»'}).click();
  await p.reload();await p.waitForFunction(()=>window.DT&&DT.acctUI&&DT.verbsShow);await p.evaluate(()=>DT.show('today'));await p.locator('#v-today .t-rest .rs').first().click();await p.waitForSelector('.vb-card');assert.deepEqual([await pos(p),(await ask(p)).w],a);await end(p)});
test('medals: won once, kept after a mistake, shown with the way to go',async()=>{
  const p=await learner({level:'B1'});await p.evaluate(()=>{for(let i=0;i<20;i++)DT.medals.genus(true);DT.medals.genus(false)});
  await p.evaluate(()=>{const s={};for(const v of LANG.VERBS.all.irr.slice(0,12))s[v.inf+'|k']=2;localStorage.setItem('dt_verbs_v1',JSON.stringify(s));DT.medals.check();const b=document.createElement('div');b.id='x';DT.renderStats(b);document.querySelector('#vb-area').replaceChildren(b,DT.medals.won()||'')});
  assert.equal(await p.locator('#x .mdl.on').count(),2);assert.equal(await p.locator('#x .mdl').count(),6);assert.equal(await p.evaluate(()=>DT.medals.run()),0);await shot(p,'10-medals');
  assert.ok(await p.evaluate(()=>['g20','vk10'].every(k=>DT.achievements.types().includes(k)&&DT.achievements.title(k)&&/^[a-zA-Z0-9]{1,12}$/.test(k))));await end(p)});
test('in the path, beside «جنس الكلمة»',async()=>{const p=await learner({level:'B1'});await p.evaluate(()=>DT.show('path'));await p.locator('.pextra summary').click();await shot(p,'11-path');await p.locator('.pextra .step').filter({hasText:'الأفعال'}).click();assert.ok(await p.locator('#v-verbs .vb-card').isVisible());await end(p)});
test('English and German interface, dark, narrow: no Arabic left but meanings, nothing wider than the screen',async()=>{
  for(const lang of['en','de']){const p=await learner({level:'B1',lang,dark:lang==='de',width:320});for(const part of['forms','sep']){await p.locator(`[data-vb=${part}]`).click();await wait(300);await answer(p,false);await wait(300);await shot(p,`12-${lang}-${part}`);
      const left=await p.evaluate(()=>[...document.querySelectorAll('.vb-ask,.vb-why,.fixhint,.vb-known p,#vb-tabs button,#vb-title,.vb-head,#vb-more summary,.qpos')].map(e=>e.innerText).filter(t=>/[\u0600-\u06FF]/.test(t)));assert.deepEqual(left,[]);
      assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('#v-verbs *')].filter(e=>e.offsetParent&&(e.getBoundingClientRect().right>innerWidth+1||e.getBoundingClientRect().left<-1)).map(e=>e.className||e.tagName)),[],lang+part)}await end(p)}});
