/* «راجعي أخطاءكِ» after the placement test (js/path.js placeReview; Ammar, 2026-12-24): every wrong answer comes back with the right one
   and the reason, then the same questions again; the path offers them until all are right. In a real browser: node --test placement-review.test.mjs */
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
/* the learner of shipped.test.mjs. asks: every request that would have gone to Gemini; answer: what it gets back (null = Gemini fails) */
async function learner({level='B1',done=0,begun={},key=true,answer=null}={}){
  const c=await br.newContext({viewport:{width:390,height:844},locale:'ar',serviceWorkers:'block'});await c.route(u=>new URL(u).hostname!=='127.0.0.1',r=>r.abort());
  await c.addInitScript(([level,key])=>{if(localStorage.getItem('dt_lang_chosen'))return;localStorage.setItem('dt_lang_chosen','true');if(key)localStorage.setItem('dt_key',JSON.stringify('AIza'+'B'.repeat(35)));localStorage.setItem('dt_tours_v1',JSON.stringify({today:1,path:1,skills:1,learnhub:1,progress:1,review:1,grammar:1,bridge:1,book:1}));
    localStorage.setItem('dt_profile_v1',JSON.stringify({name:'سامي',nameLat:'Sami',goals:['dtz'],needs:[],level,goalMin:10,gender:'m',other:'',prof:'',planSet:true}))},[level,key]);
  const p=await c.newPage();p.errors=[];p.on('pageerror',e=>p.errors.push(String(e)));await p.goto(url);await p.waitForFunction(()=>window.DT&&DT.acctUI&&DT.drill);assert.equal(await p.evaluate(()=>!!DT.S.key),key);
  await p.evaluate(([done,begun,answer])=>{window.asks=[];const own=DT.ask;DT.ask=async q=>{asks.push(String(q).slice(0,160));if(!DT.S.key)return own(q);if(!answer)throw{code:'busy'};return answer};
    DT.buildPath();const x=DT.loadPath();if(isNaN(done))done=x.units.findIndex(u=>u.x===done);x.units.forEach((u,i)=>{if(i<done){for(const s of x.order)u.done[s]=true;u.complete=true}else if(i===done)u.done=begun});localStorage.setItem(DT.SK('dt_path_v1'),JSON.stringify(x));DT.show('path');DT.pathShow()},[done,begun,answer]);
  return p}
const end=async p=>{assert.deepEqual(p.errors,[]);await p.context().close()};
const shot=async(p,n)=>{if(SHOTS){await p.waitForTimeout(400);await p.screenshot({path:`${SHOTS}/${n}.png`,fullPage:true})}};


const wait=ms=>new Promise(r=>setTimeout(r,ms));
/* leaving a screen steps back in the history (js/back.js); a reload in the same moment is aborted by the browser */
const reload=async p=>{await wait(500);await p.reload()};
/* the whole test: wrong(k) says whether question k is answered wrongly ('skip' = «لا أعرف») */
async function takeTest(p,wrong){
  await p.evaluate(()=>{DT.startPlacement()});await p.locator('#p-area .acts .btn').nth(1).click();
  const bad=[];for(let k=0;k<40;k++){await p.waitForSelector('#p-area .qt, #p-area .crit');if(await p.locator('#p-area .crit').count())break;
    const q=await p.locator('#p-area .qt').textContent(),w=wrong(k),right=await p.evaluate(q=>{const x=Object.values(DT.PLACEMENT).flat().find(x=>x.q===q&&[...document.querySelectorAll('#p-area .opt')].every(o=>x.options.includes(o.textContent)));return x.options[x.answer]},q);
    const o=p.locator('#p-area .opts2 .opt'),texts=await o.allTextContents(),r=texts.indexOf(right);
    if(w){bad.push(q);if(w==='skip')await p.locator('#p-area .q>.mini').click();else await o.nth(r?0:1).click()}else await o.nth(r).click();
    await wait(430)}
  return bad}
const count=async(p)=>+(await p.locator('.pl-fix .btn').textContent()).match(/\d+/)[0];

test('every question of the bank says why, and its rule box exists',async()=>{
  const p=await learner();const r=await p.evaluate(()=>Object.values(DT.PLACEMENT).flat().filter(x=>!x.explain_ar||x.unit&&!(([l,i])=>DT.COURSE[l][i].grammar_box)(x.unit.split('.'))).map(x=>x.id));assert.deepEqual(r,[]);await end(p)});
test('the mistakes come back with the reason, then again as questions; all right takes them off the path',async()=>{
  const p=await learner({level:'A2',key:false}),bad=await takeTest(p,k=>k===1?'skip':k%4===0);await shot(p,'1-result');
  assert.ok(bad.length>=2);assert.equal(await count(p),bad.length);await p.locator('.pl-fix .btn').click();
  for(let i=0;i<bad.length;i++){assert.equal(await p.locator('#p-area .qt').textContent(),bad[i]);assert.equal(await p.locator('.pl-rev .opt.right').count(),1);assert.equal(await p.locator('.pl-rev .opt.wrong').count(),i===1?0:1);assert.ok(await p.locator('.pl-why p').textContent());
    if(i<3)await shot(p,'2-mistake-'+i);await p.locator('.pl-rev>.acts .btn').last().click()}
  await p.waitForSelector('.pl-rev .ex-row');
  for(let i=0;i<bad.length;i++){const row=p.locator('.pl-rev .ex-row:visible').first();if(!i)await shot(p,'3-again');
    const j=await p.evaluate(()=>{const row=[...document.querySelectorAll('.pl-rev .ex-row')].find(e=>e.offsetParent),t=row.querySelector('.gap').textContent,os=[...row.querySelectorAll('.opt')].map(o=>o.textContent);const x=Object.values(DT.PLACEMENT).flat().find(x=>t.endsWith(x.q)&&os.every(o=>x.options.includes(o)));return os.indexOf(x.options[x.answer])});
    await row.locator('.opt').nth(j).click();await wait(2600)}
  await p.waitForSelector('.pl-rev .result');await shot(p,'4-done');assert.equal(await p.evaluate(()=>DT.store.get('dt_place_last_v1').items.length),0);
  await p.locator('.pl-rev .result .btn').first().click();assert.equal(await p.locator('.plinks',{hasText:'أخطاؤك في اختبار'}).count(),0);await end(p)});
test('left without looking: the path still offers them; a break goes on at the same mistake',async()=>{
  const p=await learner({level:'B1',key:false}),bad=await takeTest(p,k=>k%3===0);await p.locator('#p-area>.s-area>.acts .btn').first().click();
  await reload(p);await p.waitForFunction(()=>window.DT&&DT.acctUI&&DT.drill);await p.evaluate(()=>DT.show('path'));await shot(p,'5-path');await p.getByRole('button',{name:/أخطاؤك في اختبار المستوى/}).click();
  await p.locator('.pl-rev>.acts .btn').last().click();assert.equal(await p.locator('#p-area .qt').textContent(),bad[1]);
  await p.locator('.restbtn:visible').click();await p.locator('.restsheet').getByRole('button',{name:'إلى «اليوم»'}).click();await reload(p);await p.waitForFunction(()=>window.DT&&DT.acctUI&&DT.drill);await p.evaluate(()=>DT.show('today'));await p.locator('.t-rest .rs').click();
  assert.equal(await p.locator('#p-area .qt').textContent(),bad[1]);
  /* a break inside the second round */
  for(let i=1;i<bad.length;i++)await p.locator('.pl-rev>.acts .btn').last().click();await p.waitForSelector('.pl-rev .ex-row');const q=await p.locator('.pl-rev .ex-row:visible .gap').textContent();
  await p.locator('.restbtn:visible').click();await p.locator('.restsheet').getByRole('button',{name:'إلى «اليوم»'}).click();await p.locator('.t-rest .rs').click();assert.equal(await p.locator('.pl-rev .ex-row:visible .gap').textContent(),q);await end(p)});
test('no mistakes: it says so, nothing to review',async()=>{
  const p=await learner({level:'C1',key:false});assert.deepEqual(await takeTest(p,()=>false),[]);assert.equal(await p.locator('.pl-fix').count(),1);assert.equal(await p.locator('.pl-fix .btn').count(),0);await shot(p,'6-none');await end(p)});

test('a kept mistake shows the reason the bank has now, not the one saved with it',async()=>{
  const p=await learner();
  const want=await p.evaluate(()=>{const x=DT.PLACEMENT.A1[0];localStorage.setItem('dt_place_last_v1',JSON.stringify({t:Date.now(),level:'A1',items:[{...x,L:'A1',sel:(x.answer+1)%4,explain_ar:undefined,unit:undefined}]}));DT.placeReview();return x.explain_ar});
  assert.equal((await p.locator('.pl-why p').textContent()).replace(/[\u2066-\u2069]/g,''),want);assert.equal(await p.locator('.pl-rule').count(),1);
  await end(p)});

test('English interface: the Arabic reasons are not translated word by word',async()=>{
  const p=await learner();await p.evaluate(()=>{localStorage.setItem('dt_prefs_v1',JSON.stringify({lang:'en'}));localStorage.setItem('dt_place_last_v1',JSON.stringify({t:Date.now(),level:'A1',items:Object.values(DT.PLACEMENT).flat().map(x=>({...x,L:'A1',sel:(x.answer+1)%4}))}))});
  await reload(p);await p.waitForFunction(()=>window.DT&&DT.acctUI&&DT.placeReview);
  const bad=await p.evaluate(async()=>{const bad=[],all=Object.values(DT.PLACEMENT).flat();DT.placeReview();for(let i=0;i<all.length;i++){await new Promise(r=>setTimeout(r,20));const t=document.querySelector('.pl-why p').textContent.replace(/[\u2066-\u2069]/g,'');if(t.replace(/ *[،,]/g,',')!==all[i].explain_ar.replace(/ *[،,]/g,','))bad.push(all[i].id);if(i<all.length-1)[...document.querySelectorAll('.pl-rev .acts .btn')].at(-1).click()}return bad});
  assert.deepEqual(bad,[]);await end(p)});
