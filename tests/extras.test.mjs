/* Lessons between units (D.COURSE_EXTRA, js/path.js) in a real browser: node --test extras.test.mjs (needs no emulator) */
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
/* a learner of the level with the first `done` units complete; `begun` = steps done in the next one */
async function learner({level='B1',done=0,begun={},start={}}={}){
  const c=await br.newContext({viewport:{width:390,height:844},locale:'ar',serviceWorkers:'block'});
  await c.route(u=>new URL(u).hostname!=='127.0.0.1',r=>r.abort());
  await c.addInitScript(([level,start])=>{localStorage.setItem('dt_lang_chosen','true');localStorage.setItem('dt_tours_v1',JSON.stringify({today:1,path:1,skills:1,learnhub:1}));localStorage.setItem('dt_start_v1',JSON.stringify(start));
    localStorage.setItem('dt_profile_v1',JSON.stringify({name:'سامي',nameLat:'Sami',goals:['dtz'],needs:[],level,goalMin:10,gender:'m',other:'',prof:'',planSet:true}))},[level,start]);
  const p=await c.newPage();p.errors=[];p.on('pageerror',e=>p.errors.push(String(e)));await p.goto(url);await p.waitForFunction(()=>window.DT&&DT.acctUI);
  await p.evaluate(([done,begun])=>{DT.buildPath();const x=DT.loadPath();x.units.forEach((u,i)=>{if(i<done){for(const s of x.order)u.done[s]=true;u.complete=true}else if(i===done)u.done=begun});localStorage.setItem(DT.SK('dt_path_v1'),JSON.stringify(x));DT.show('path');DT.pathShow()},[done,begun]);return p;
}
const next=p=>p.evaluate(()=>(DT.pathNext()||{}).label);
const shot=async(p,n)=>{if(SHOTS){await p.waitForTimeout(400);await p.screenshot({path:`${SHOTS}/${n}.png`,fullPage:n.startsWith('path')})}};

test('the new lessons stand between the units whose subject returns',async()=>{
  for(const[level,want]of[['A1',[1,2,3,'a1-x1',4,'a1-x2',5,6,'a1-x3',7,8]],['A2',[1,'a2-x1',2,3,'a2-x2',4,5,6,'a2-x3',7,8]],
    ['C1',[1,2,'c1-x1',3,4,5,6,'c1-x2',7,'c1-x3',8]],['C2',[1,'c2-x1',2,3,4,'c2-x2',5,6,7,'c2-x3',8]],['B1',[1,2,3,'b1-x1',4,5,'b1-x2',6,7,'b1-x3',8]],['B2',[1,'b2-x1',2,'b2-x2',3,4,5,'b2-x3',6,7,8]]]){
    const p=await learner({level,done:7}),got=await p.evaluate(()=>[...document.querySelectorAll('#p-units .unit')].filter(e=>e.dataset.extra||/^الوحدة/.test(e.querySelector('h3')?.textContent||'')).map(e=>e.dataset.extra||+e.querySelector('h3').textContent.match(/\d+/)[0]));
    assert.deepEqual(got,want);await shot(p,'path-'+level);assert.deepEqual(p.errors,[]);await p.context().close()}
});
test('it is next after its unit, but does not lead back a learner who is further on',async()=>{
  let p=await learner({done:3});assert.match(await next(p),/يوم في المتحف/);await p.context().close();
  p=await learner({done:3,begun:{lesson:true}});assert.match(await next(p),/الوحدة 4/);await p.context().close();
  p=await learner({done:4});assert.match(await next(p),/الوحدة 5/);await p.context().close();
  p=await learner({done:3,start:{'b1-x1':90}});assert.match(await next(p),/الوحدة 4/);await p.context().close();
  p=await learner({done:2});assert.equal(await p.locator('[data-extra=b1-x1] button').count(),0);await p.context().close();
});
test('it opens, is saved when passed, and goes on to its listening and then the next unit',async()=>{
  const p=await learner({done:3});await p.click('[data-extra=b1-x1] .btn');await p.waitForSelector('#p-area [data-k=goals]');await shot(p,'lesson');
  await p.evaluate(()=>{const n=[...document.querySelectorAll('#p-area details.lsec')].findIndex(d=>d.dataset.k==='test');document.querySelectorAll('.fh-bar button')[n].click()});
  const T=await p.evaluate(()=>DT.COURSE_EXTRA.B1[0].test);
  for(let i=0;i<T.length;i++){const x=T[i],row=p.locator('[data-k=test] .ex-row').nth(i);await row.waitFor({state:'visible'});
    if(x.type==='gap'){await row.locator('input').fill(x.answer_de.split('/')[0]);await row.locator('button[type=submit]').click()}else await row.locator('.opt',{hasText:new RegExp('^'+x.options[x.answer]+'$')}).click();await p.waitForTimeout(1100)}
  await p.waitForSelector('.flowbar');assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('dt_start_v1'))['b1-x1']),100);assert.match(await next(p),/الوحدة 4/);await shot(p,'done');
  await p.click('.flowbar .btn');await p.waitForFunction(()=>document.body.dataset.view==='skills'&&DT.CTX.unit==='x:b1-x1');await shot(p,'listen');
  await p.evaluate(()=>DT.addScore('listen',100,{}));
  assert.deepEqual(await p.evaluate(()=>DT.loadPath().units[3].done),{});await p.waitForFunction(()=>/الوحدة|الدرس/.test(document.querySelector('.flowbar')?.textContent||''));assert.deepEqual(p.errors,[]);
});
test('two exercises on a returning subject never follow each other while there is a choice',async()=>{
  const p=await learner();const bad=await p.evaluate(()=>{let bad=0;for(let k=0;k<60;k++){localStorage.removeItem(DT.SK('dt_bank_seen_v1'));let was=false;for(let i=0;i<7;i++){const x=DT.bankPick('listen','B1','','');const r=!!x&&LANG.REPEATS.includes(x._id);if(r&&was)bad++;was=r}}return bad});
  assert.equal(bad,0);
});
