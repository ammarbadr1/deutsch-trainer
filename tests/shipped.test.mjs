/* Gemini has no say in the learning path (Ammar, 2026-12-23; LANG.SHIPPED): with a key set, nothing below may ask it for content,
   and its marks move no step and no level. In a real browser, no emulator: node --test shipped.test.mjs */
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
/* asks: every request that would have gone to Gemini; answer: what it gets back (null = Gemini fails) */
async function learner({level='B1',done=0,begun={},key=true,answer=null}={}){
  const c=await br.newContext({viewport:{width:390,height:844},locale:'ar',serviceWorkers:'block'});await c.route(u=>new URL(u).hostname!=='127.0.0.1',r=>r.abort());
  await c.addInitScript(([level,key])=>{if(localStorage.getItem('dt_lang_chosen'))return;localStorage.setItem('dt_lang_chosen','true');if(key)localStorage.setItem('dt_key',JSON.stringify('AIza'+'B'.repeat(35)));localStorage.setItem('dt_tours_v1',JSON.stringify({today:1,path:1,skills:1,learnhub:1,progress:1,review:1,grammar:1,bridge:1,book:1}));
    localStorage.setItem('dt_profile_v1',JSON.stringify({name:'سامي',nameLat:'Sami',goals:['dtz'],needs:[],level,goalMin:10,gender:'m',other:'',prof:'',planSet:true}))},[level,key]);
  const p=await c.newPage();p.errors=[];p.on('pageerror',e=>p.errors.push(String(e)));await p.goto(url);await p.waitForFunction(()=>window.DT&&DT.acctUI&&DT.drill);assert.equal(await p.evaluate(()=>!!DT.S.key),key);
  await p.evaluate(([done,begun,answer])=>{window.asks=[];const own=DT.ask;DT.ask=async q=>{asks.push(String(q).slice(0,160));if(!DT.S.key)return own(q);if(!answer)throw{code:'busy'};return answer};
    DT.buildPath();const x=DT.loadPath();x.units.forEach((u,i)=>{if(i<done){for(const s of x.order)u.done[s]=true;u.complete=true}else if(i===done)u.done=begun});localStorage.setItem(DT.SK('dt_path_v1'),JSON.stringify(x));DT.show('path');DT.pathShow()},[done,begun,answer]);
  return p}
const asks=p=>p.evaluate(()=>asks);
const end=async p=>{assert.deepEqual(p.errors,[]);await p.context().close()};
const shot=async(p,n)=>{if(SHOTS){await p.waitForTimeout(400);await p.screenshot({path:`${SHOTS}/${n}.png`,fullPage:true})}};
const LEVELS=['A1','A2','B1','B2','C1','C2'];

test('every step of every unit but the conversation starts without a request',async()=>{
  await Promise.all(LEVELS.map(async level=>{const p=await learner({level});
    const bad=await p.evaluate(async()=>{const bad=[],n=DT.loadPath().units.length;
      for(let i=0;i<n;i++)for(const s of['lesson','listen','read','write','test']){const x=DT.loadPath();
        x.units.forEach((u,k)=>{u.done={};u.complete=k<i;if(k<=i)for(const t of x.order)u.done[t]=k<i||t!==s&&(s==='test'||t!=='test')});localStorage.setItem(DT.SK('dt_path_v1'),JSON.stringify(x));DT.show('path');DT.pathShow();
        const nx=DT.pathNext();if(!nx||!nx.label){bad.push([i,s,'no next']);continue}if(DT.CTX)DT.CTX.step=null;for(const id of['p-area','s-area'])document.getElementById(id).replaceChildren();nx.go();
        const up=()=>['p-area','s-area'].some(id=>document.getElementById(id).querySelector('.opt,textarea,input'));for(let k=0;k<200&&!up();k++)await new Promise(r=>setTimeout(r,10));
        if(!up())bad.push([i,s,nx.label])}
      return bad});
    assert.deepEqual(bad,[],level);assert.deepEqual(await asks(p),[],level);await end(p)}));
});
test('skills practice: shipped only, 20 different ones before any returns, then never the same twice in a row',async()=>{
  const p=await learner({level:'B2'});
  const r=await p.evaluate(()=>{const ids=[];for(let i=0;i<60;i++)ids.push(DT.bankPick('listen','B2','dialog','arzt',{redo:i%3===0,personal:i%4===0})._id);
    DT.store.set('dt_bank_seen_v1',[]);const f=DT.bankPick('read','B2','','arzt'),B=DT.BANK.B2.read.find(x=>x.id===f._id);return{ids,topic:B.topic}});
  assert.equal(new Set(r.ids.slice(0,20)).size,20);assert.ok(r.ids.every((x,i)=>!i||x!==r.ids[i-1]));assert.equal(r.topic,'arzt');
  for(const s of['listen','read','write'])for(const kind of(s==='listen'?['dialog','diktat']:s==='read'?['ads','email']:['opinion','sms'])){
    await p.evaluate(([s,kind])=>{DT.skillsShow(s,{kind,level:'B2',go:true});DT.show('skills')},[s,kind]);await p.waitForFunction(()=>document.querySelector('#s-area .opt,#s-area textarea,#s-area input.de'))}
  assert.deepEqual(await asks(p),[]);await end(p);
});
test('a writing step is complete when the text is long enough, whatever Gemini says; a short one is not',async()=>{
  const text='Sehr geehrte Damen und Herren, ich schreibe Ihnen wegen meines Antrags. '.repeat(8);
  for(const answer of[{score:5,criteria:[],corrections:[],better:[],praise_ar:'',tips_ar:[],corrected_text:'x',model_answer:'x'},null]){
    const p=await learner({level:'B1',done:3,begun:{lesson:true,chat:true,listen:true,read:true},answer});
    const go=async t=>{await p.evaluate(()=>{DT.show('path');DT.pathShow();DT.pathNext().go()});await p.fill('#s-area textarea',t);await p.getByRole('button',{name:'صحّح نصّي'}).click();await p.waitForTimeout(400);return p.evaluate(()=>!!DT.loadPath().units[3].done.write)};
    assert.equal(await go('Ich bin heute leider krank und kann nicht zu Ihnen kommen.'),false);assert.equal(await go(text),true);
    if(!answer)await shot(p,'write-failed');await end(p)}
  const q=await learner({level:'B1',done:3,begun:{lesson:true,chat:true,listen:true,read:true},key:false});await q.evaluate(()=>DT.pathNext().go());await q.fill('#s-area textarea',text);await q.getByRole('button',{name:'صحّح نصّي'}).click();await q.waitForTimeout(400);
  assert.equal(await q.evaluate(()=>!!DT.loadPath().units[3].done.write),true);await end(q);
});
test('marks by Gemini move no level and no step; shipped listening still does both',async()=>{
  const p=await learner({level:'B1',begun:{lesson:true}});
  const r=await p.evaluate(()=>{const P=()=>JSON.stringify([DT.P().level,DT.P().skillLv||{},DT.loadPath().units[0].done]),a=P();
    for(let i=0;i<4;i++){DT.addScore('speak',98,{live:true});DT.addScore('write',99,{});DT.addScore('write',99,{bridge:true});DT.addScore('read',100,{lesson:'x'});DT.addScore('read',100,{story:true});DT.addScore('listen',100,{ai:true})}
    const b=P();for(let i=0;i<3;i++)DT.addScore('listen',95,{lvl:'B1'});return{same:a===b,done:!!DT.loadPath().units[0].done.listen,lv:DT.P().skillLv.listen}});
  assert.deepEqual(r,{same:true,done:true,lv:'B2'});await end(p);
});
test('weak points, the mistake quiz, «explain» and the review use shipped content and her own sentences',async()=>{
  const p=await learner({level:'B1'});
  await p.evaluate(()=>{for(const[wrong,right,category]of[['Ich habe gestern nach Berlin gefahren.','Ich bin gestern nach Berlin gefahren.','verb'],['Ich helfe den Mann.','Ich helfe dem Mann.','kasus'],['Weil ich bin krank.','Weil ich krank bin.','wortstellung'],['Ich nehme eine Dusche.','Ich dusche.','woertlich'],['Ich mache Fotos schießen.','Ich fotografiere.','wortschatz'],['Ich wone hier.','Ich wohne hier.','rechtschreibung'],['Hallo du da.','Hallo zusammen.','andere']])DT.addMistake({wrong,right,explain_ar:'شرح قصير',category})});
  for(const cat of['verb','kasus','artikel','wortstellung','praeposition','woertlich','wortschatz','rechtschreibung','andere']){
    const r=await p.evaluate(cat=>{DT.show('path');DT.focusLesson(document.querySelector('#p-area'),cat,{ex:[]});return{n:document.querySelectorAll('#p-area .ex-row').length,rule:!!document.querySelector('#p-area ul.rules'),err:!!document.querySelector('#p-area .empty')}},cat);
    if(['rechtschreibung','andere'].includes(cat))assert.equal(r.n,1);else{assert.ok(r.n>=5,cat+r.n);if(!['woertlich','wortschatz'].includes(cat))assert.ok(r.rule,cat)}
    assert.equal(r.err,false);if(cat==='wortstellung')await shot(p,'drill')}
  await p.evaluate(()=>{const m=[...DT.S.mistakes.values()].find(m=>m.cat==='verb');DT.explainMistake(m)});assert.ok(await p.locator('#explain .ex-row').count()>=4);await shot(p,'explain');
  await p.evaluate(()=>{document.querySelector('#explain').hidden=true;DT.show('book','mistakes')});await p.locator('#r-quiz .btn').click();await p.fill('#r-quiz input','falsch');await p.locator('#r-quiz button[type=submit]').click();await p.waitForSelector('#r-quiz .verdict.no');
  const cz=await p.evaluate(()=>DT.shippedCloze('Termin'));assert.ok(cz&&cz.answer==='Termin'&&cz.sentence_de.includes('___')&&!cz.sentence_de.includes('Termin '));
  const lessons=await p.evaluate(()=>['Perfekt','Trennbare Verben','Dativ','Passiv','Relativsätze'].map(g=>DT.drill({grammar:g,level:'B1'})?.lesson?.C.id));assert.deepEqual(lessons,['a2-1','a1-6','a2-2','b1-4','b1-2']);
  assert.deepEqual(await asks(p),[]);await end(p);
});
test('a wrong answer in a lesson can be reported, but Gemini does not judge the key',async()=>{
  const p=await learner({level:'B1'});await p.evaluate(()=>{const b=DT.exercisesBlock([{type:'mc',q_ar:'سؤال',prompt_de:'x ___',options:['a','b'],answer:0,chk:1}],()=>{},{shipped:true});document.querySelector('#p-area').replaceChildren(b)});
  await p.locator('#p-area .opt').nth(1).click();await p.getByRole('button',{name:'أبلغ عن خطأ في السؤال'}).click();assert.match(await p.inputValue('#fb-text'),/✓ a/);assert.deepEqual(await asks(p),[]);await end(p);
});
test('the competency checks take their tasks from the bank',async()=>{
  const p=await learner({level:'B1'});
  for(const[id,sel]of[['listen','.player'],['read','.opt'],['write','textarea'],['adapt','textarea']]){await p.evaluate(id=>{DT.show('progress');DT.progressShow('comp');DT.compRun(id)},id);await p.waitForSelector('#g-comp '+sel);if(id==='adapt')await shot(p,'adapt')}
  assert.deepEqual(await asks(p),[]);
  const n=await p.evaluate(()=>['A1','A2','B1','B2','C1','C2'].flatMap(l=>['speak','adapt','write'].map(c=>!!DT.bankPick(c,l,'',''))).every(Boolean));assert.equal(n,true);await end(p);
});
test('bridge rounds: every round is shipped, also after the bank was seen',async()=>{
  const p=await learner({level:'A1'});for(const m of['trap','reform','trap','reform','trap','trap','define']){await p.evaluate(m=>DT.bridgeRun(m),m);await p.waitForTimeout(120)}
  assert.deepEqual(await asks(p),[]);await end(p);
});
