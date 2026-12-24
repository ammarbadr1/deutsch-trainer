/* «خذي استراحة» (js/rest.js; Ammar, 2026-12-23): every exercise shows how many there are and can be stopped; after a new start of the
   app «اليوم» opens it again at the same question. In a real browser, no emulator: node --test rest.test.mjs */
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


/* what is on the screen: the count and the question */
const see=p=>p.evaluate(()=>{const vis=e=>e.offsetParent!==null,b=[...document.querySelectorAll('.restbtn')].filter(vis);if(b.length!==1)return{err:b.length+' break buttons'};
  const v=b[0].closest('.view')||document.body,pos=[...v.querySelectorAll('.qpos')].filter(vis).map(e=>e.textContent).join(' '),q=[...v.querySelectorAll('.qt,.gn-word,.ex-row,.gle-src,.fc .de,.word,.kind,.opts2,.grade,.quiz .task,.quiz .gap')].filter(vis).map(e=>e.innerText.split('\n').sort().join(' ').replace(/\d+%/,'')).join('|');return{pos,q}});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
/* pause, close the app, open it, go on */
async function round(p,name,{count=/\d+ .*\d+/,same=true,n}={}){
  await wait(300);const a=await see(p);assert.ok(!a.err,name+': '+a.err);assert.match(a.pos,count,name);if(n)assert.match(a.pos,new RegExp(`(^|\\D)${n} (من|/)`),name+': '+a.pos);assert.ok(a.q,name+': no question found');
  await p.locator('.restbtn:visible').click();await shot(p,name+'-sheet');await p.locator('.restsheet').getByRole('button',{name:'إلى «اليوم»'}).click();
  assert.ok(await p.locator('#v-today .t-rest .rs').isVisible(),name+': not on «اليوم»');assert.ok(!await p.locator('#backpill:visible').count(),name+': offered twice');await shot(p,name+'-today');
  await p.reload();await p.waitForFunction(()=>window.DT&&DT.acctUI&&DT.drill);await p.evaluate(()=>DT.show('today'));await p.locator('#v-today .t-rest .rs').first().click();await wait(700);const b=await see(p);await shot(p,name+'-back');
  if(same)assert.deepEqual(b,a,name);assert.deepEqual(p.errors,[]);await end(p)}
/* right answers through the first options: a wrong one asks for the right one, so both are pressed */
const tap=async(p,k)=>{for(let i=0;i<k;i++){const was=(await see(p)).pos;for(let j=0;j<8&&(await see(p)).pos===was;j++){
  const A=p.locator('#p-area,#s-area,#gn-area').locator('visible=true'),o=A.locator('.opt:visible:not([disabled])'),c=await o.count(),t=A.locator('.ex-row:visible input:visible:not([disabled])');
  if(c)await o.nth(j%c).click().catch(()=>{});else if(await t.count()){const w=(await A.first().innerText()).match(/✓ (.+)/);await t.last().fill(w?w[1].trim():'x');await t.last().press('Enter')}
  await wait(700);const nx=A.getByRole('button',{name:/^(التالي|النتيجة)$/}).locator('visible=true');if(await nx.count())await nx.first().click().catch(()=>{});await wait(900)}}};
const block=()=>Array.from({length:4},(_,i)=>({type:'mc',q_ar:'سؤال '+i,prompt_de:`Satz ${i} ___`,options:['a'+i,'b'+i,'c'+i],answer:0,explain_ar:'',chk:1}));

test('a unit: its questions, its listening, reading and test',async()=>{
  for(const s of['listen','read','test']){const done={lesson:true,chat:true,listen:true,read:true,write:true};delete done[s];
    const p=await learner({level:'C1',begun:done});await p.evaluate(()=>DT.pathNext().go());await p.waitForSelector('.restbtn:visible');await tap(p,1);await round(p,'unit-'+s,{n:2})}});
test('the questions of a lesson without the grammar engine',async()=>{
  const p=await learner({level:'C1',done:'c1-x1'});await p.evaluate(()=>DT.pathNext().go());await p.waitForSelector('#p-area details.lsec');
  for(let i=0;i<9&&!await p.locator('.restbtn:visible').count();i++){await p.locator('.fc-nav .btn:visible').last().click();await wait(150)}
  await tap(p,1);await round(p,'course',{n:2})});
test('a grammar lesson with the engine: the same question, the same count',async()=>{
  const p=await learner({level:'B1'});await p.evaluate(()=>DT.pathNext().go());await p.waitForSelector('#p-area details.lsec');for(let i=0;i<4&&!await p.locator('.gle-box:visible').count();i++){await p.locator('.fc-nav .btn:visible').last().click();await wait(150)}
  await round(p,'engine',{count:/\d+ من \d+/})});
test('the genders',async()=>{const p=await learner({level:'A2'});await p.evaluate(()=>DT.genusUnit(DT.COURSE.A2[0].id,1,()=>{}));await p.waitForSelector('.gn-word');await tap(p,2);await round(p,'genus',{n:3})});
test('the placement test',async()=>{const p=await learner({level:'B1'});await p.evaluate(()=>{DT.startPlacement()});await p.getByRole('button',{name:'بلا توقيت'}).click();await p.waitForSelector('.qt');await p.locator('#p-area .opt').first().click();await wait(700);await round(p,'placement',{count:/السؤال 2 من \d/})});
test('a focus lesson on her mistakes, the mistake quiz, the cards',async()=>{
  const fill=p=>p.evaluate(()=>{for(const[wrong,right,category]of[['Ich habe gestern nach Berlin gefahren.','Ich bin gestern nach Berlin gefahren.','verb'],['Ich helfe den Mann.','Ich helfe dem Mann.','kasus'],['Weil ich bin krank.','Weil ich krank bin.','wortstellung']])DT.addMistake({wrong,right,explain_ar:'شرح قصير',category})});
  let p=await learner();await fill(p);await p.evaluate(()=>{DT.show('path');DT.focusLesson(document.querySelector('#p-area'),'kasus',{ex:[]})});await p.waitForSelector('.ex-row');await round(p,'drill',{n:1});
  p=await learner();await fill(p);await p.evaluate(()=>DT.show('book','mistakes'));await p.locator('#r-quiz .btn').first().click();await p.waitForSelector('.restbtn:visible');await round(p,'mquiz',{n:1,same:false});
  p=await learner();await fill(p);await p.evaluate(()=>DT.show('review','cards'));await p.locator('#r-cards .btn:visible').first().click();await p.waitForSelector('.restbtn:visible');await round(p,'cards',{n:1,same:false})});
test('finished means gone, and «×» takes a paused exercise away',async()=>{
  const p=await learner({level:'B2',begun:{lesson:true,chat:true}});await p.evaluate(()=>DT.pathNext().go());await p.waitForSelector('.restbtn:visible');await p.locator('.restbtn:visible').click();await p.locator('.restsheet').getByRole('button',{name:'أكمل الآن'}).click();assert.equal(await p.locator('.restsheet').count(),0);
  assert.equal(await p.evaluate(()=>DT.rest.list().length),1);await p.evaluate(()=>DT.show('today'));await p.locator('.t-rest .rsx').click();assert.equal(await p.evaluate(()=>DT.rest.list().length),0);assert.equal(await p.locator('.t-rest .rs').count(),0);
  await p.evaluate(b=>{DT.show('path');DT.rest.at({k:'x',kind:'content',title:'x',d:{}});const e=DT.exercisesBlock(b,()=>{},{shipped:true});document.querySelector('#p-area').replaceChildren(e)},block());await p.locator('.restbtn:visible').click();await p.locator('.restsheet .btn').first().click();
  assert.equal(await p.evaluate(()=>DT.rest.list().length),1);await tap(p,4);assert.equal(await p.evaluate(()=>DT.rest.list().length),0,'finished');await end(p)});
