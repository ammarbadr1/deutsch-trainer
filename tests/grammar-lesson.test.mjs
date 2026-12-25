/* The Passiv lesson of the Grammar Learning Engine (js/gle-app.js, gle-ui.js) in a real browser of phone size. No Gemini, no network.
   Needs no emulator: node --test grammar-lesson.test.mjs      (SHOTS=folder keeps pictures) */
import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
import {chromium} from 'playwright-core';
const ROOT=path.resolve(import.meta.dirname,'..'),TYPES={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',webmanifest:'application/json',svg:'image/svg+xml',png:'image/png'},SHOTS=process.env.SHOTS;
let srv,url,br;
before(async()=>{
  srv=http.createServer((q,r)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[f.split('.').pop()]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
  await new Promise(r=>srv.listen(0,'127.0.0.1',r));url=`http://127.0.0.1:${srv.address().port}/`;
  br=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--no-proxy-server']})});
after(async()=>{await br?.close();srv?.close()});
const BOX='#p-area details.lsec:not([hidden]) .gle, #v-review .gle',shot=async(p,n)=>{if(SHOTS){await p.waitForTimeout(350);await p.screenshot({path:`${SHOTS}/${n}.png`})}};
async function open({state=null,lang='ar',unit=3,level='B1',gender='m',view='path',scheme='light',auto=false}={}){
  const c=await br.newContext({viewport:{width:390,height:844},locale:'ar',serviceWorkers:'block',colorScheme:scheme});await c.route(u=>new URL(u).hostname!=='127.0.0.1',r=>r.abort());
  await c.addInitScript(o=>{if(localStorage.getItem('dt_lang_chosen'))return;localStorage.setItem('dt_lang_chosen','true');localStorage.setItem('dt_tours_v1',JSON.stringify({today:1,path:1,chat:1,live:1,learnhub:1,review:1,grammar:1}));localStorage.setItem('dt_prefs_v1',JSON.stringify({lang:o.lang,autoNext:!!o.auto}));localStorage.setItem('dt_lang',o.lang);
    localStorage.setItem('dt_profile_v1',JSON.stringify({name:'سامي',nameLat:'Sami',goals:['dtz'],needs:[],level:o.level,goalMin:10,gender:o.gender,other:'',prof:'',planSet:true}));if(o.state)localStorage.setItem('dt_gram_v1',JSON.stringify(o.state))},{state,lang,level,gender,auto});
  const p=await c.newPage();p.errors=[];p.on('pageerror',e=>p.errors.push(String(e)));p.on('console',m=>/unknown (event|field)/.test(m.text())&&p.errors.push(m.text()));await p.goto(url);await p.waitForFunction(()=>window.DT&&DT.acctUI);
  await p.evaluate(()=>{window.asked=0;DT.ask=async()=>{asked++;throw Error('no Gemini here')};window.ev=[];const t=DT.trk;DT.trk=(n,x)=>{ev.push([n,x]);t(n,x)}});
  p.unit=unit;p.level=level;if(view==='path')await lesson(p);return p}
const lesson=p=>p.evaluate(([lv,i])=>{DT.show('path');window.score=null;DT.courseView(document.querySelector('#p-area'),typeof i==='string'?[...DT.COURSE_EXTRA[lv],...((DT.COURSE_START||{})[lv]||[])].find(L=>L.id===i):DT.COURSE[lv][i],{level:lv,title:'الدرس',back:{text:'رجوع',fn:()=>DT.pathShow()},onDone:s=>window.score=s})},[p.level,p.unit]);
const cardTo=async(p,k)=>{await p.evaluate(k=>{const n=[...document.querySelectorAll('#p-area details.lsec')].findIndex(d=>d.dataset.k===k);document.querySelectorAll('.fh-bar button')[n].click()},k);await p.waitForSelector(`#p-area [data-k=${k}]:not([hidden]) .gle`)};
const now=(p,name='b1-4.lesson')=>p.evaluate(n=>{const r=(JSON.parse(localStorage.getItem(DT.SK('dt_gramrun_v1')))||{})[n];if(!r)return null;const x=r.q[r.i];return x&&{...x,i:r.i,of:r.q.length,a:x.t==='act'?DT.gle.E.activity(x.id):null}},name);
const saved=p=>p.evaluate(()=>JSON.parse(localStorage.getItem(DT.SK('dt_gram_v1'))));
/* does what a finger would do */
async function answer(p,a,right=true,box=BOX){
  const g=p.locator(box).last();
  if(a.options){const w=right?a.correct_answer:(a.correct_answer+1)%a.options.length,t=await p.evaluate(x=>DT.gle.text(x).replace(/\[\[|\]\]/g,''),a.options[w]);const i=await g.locator('.opt').evaluateAll((os,t)=>{const m=s=>DT.masc?DT.masc(s):s;return os.findIndex(o=>o.textContent===t||o.textContent===m(t))},t);assert.ok(i>=0,'option not found: '+t);await g.locator('.opt').nth(i).click()}
  else if(a.activity_type==='sentence_ordering'){const ws=right?a.correct_answer.replace(/[.,?!]/g,'').split(' '):a.tokens;for(const w of ws)await g.locator('.gle-words .gle-w').evaluateAll((bs,w)=>bs.find(b=>b.textContent===w).click(),w);await g.locator('.btn').last().click()}
  else if(a.pairs){for(let i=0;i<a.pairs.length;i++)await g.locator('select').nth(i).selectOption(String(right?i:(i+1)%a.pairs.length));await g.locator('.btn').last().click()}
  else{await g.locator('textarea,input').first().fill(right?(a.correct_answer||a.model):right===null?'Ich mag Fahrräder.':a.activity_type==='free_production'?'Die Fahrräder wird repariert.':a.source&&a.activity_type==='error_correction'?a.source:'xx');await g.locator('form .btn').first().click()}
}
/* goes on after the answer: taps on, or first gives the right answer after a mistake */
async function on(p,x,name){
  const g=p.locator(BOX);
  if(await g.locator('.fixrow').count()){await g.locator('.fixrow input').fill(x.a.correct_answer);await g.locator('.fixrow .btn').click()}else if(await g.locator('.fixme').count())await g.locator('.fixme').click();
  else if(await g.locator('.gle-go').count()){await g.locator('.gle-go').click()}
  await p.waitForTimeout(60);for(let k=0;k<60;k++){const y=await now(p,name);if(!y||y.i!==x.i)return y;const b=p.locator(BOX).locator('.autonext');if(await b.count())await b.click().catch(()=>{});await p.waitForTimeout(50)}throw Error('the lesson does not go on at '+x.id)}
async function run(p,knows,{offer='نعم',name='b1-4.lesson',each=null}={}){const seen=[];
  for(let n=0;n<110;n++){const x=await now(p,name);if(!x)break;seen.push(x);
    const wide=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);assert.ok(wide<=0,`${x.id} is ${wide}px too wide`);if(each)await each(x);
    if(x.t==='offer')await p.locator(BOX).locator('button',{hasText:offer}).click();else if(x.t==='card')await p.locator(BOX).locator('.gle-go').click();
    else if(x.t==='report')break;else{await answer(p,x.a,knows(x.a));await on(p,x,name)}
    await p.waitForTimeout(20)}
  await p.locator(BOX).locator('.gle-report').waitFor();return seen}

test('a learner without data: questions first, then the whole lesson, then the test; progress, score and skills are saved',async()=>{
  const p=await open();await cardTo(p,'grammar');const cards=await p.evaluate(()=>[...document.querySelectorAll('#p-area details.lsec')].map(d=>d.dataset.k));
  assert.deepEqual(cards,['goals','grammar','text','questions','chunks','write','talk','test']);
  assert.ok(!await p.locator('.fc-nav').isVisible(),'one way on');const did={};const seen=await run(p,()=>true,{each:async x=>{const k=x.t==='act'?x.a.activity_type:x.id;if(!did[k]){did[k]=1;await shot(p,'a-'+k)}}});await shot(p,'a-report');
  assert.equal(seen[0].comp,'prerequisite_recall');for(const c of['learning_need','context_introduction','noticing','guided_discovery','arabic_bridge','grammar_contrast','independent_practice','communicative_production'])assert.ok(seen.some(x=>x.comp===c),c);
  assert.match(await p.locator(BOX).locator('.gle-report').innerText(),/لا يعني الإتقان/);assert.equal(await p.evaluate(()=>score),null,'finishing the lesson gives no score');
  assert.ok(await p.locator('.fc-nav').isVisible());await p.locator('.fc-nav .btn').last().click();await p.waitForSelector('#p-area [data-k=text]:not([hidden])',{timeout:4000});
  await cardTo(p,'test');const t=await run(p,a=>a.activity_id!=='t-t2'&&a.activity_id!=='t-t1',{name:'b1-4.assess'});assert.equal(t.filter(x=>x.t==='act').length,8);await shot(p,'a-test-report');
  const s=await saved(p),sc=await p.evaluate(()=>score);assert.equal(s.lessons['passiv-praesens-1'].score,sc);assert.ok(sc>=60&&sc<100);assert.ok(s.skills['passiv.present.formation'].dim.spo);
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem(DT.SK('dt_scores_v1'))).at(-1).course),'b1-4');
  assert.equal(await p.evaluate(()=>asked),0,'no Gemini');const ev=await p.evaluate(()=>ev.map(e=>e[0]));for(const e of['lesson_start','lesson_done','prerequisite_checked','activity_answered','skill_mastery_updated','review_scheduled','grammar_lesson_done','assessment_done'])assert.ok(ev.includes(e),e);
  /* js/track.js knows every event and field that was sent */
  const EV=fs.readFileSync(path.join(ROOT,'js/track.js'),'utf8');for(const[n,x]of await p.evaluate(()=>ev)){const m=EV.match(new RegExp(`\\n  ${n}:\\{(.*)\\}`));assert.ok(m,n);for(const k of Object.keys(x||{}))assert.ok(new RegExp(`\\b${k}:`).test(m[1]),`${n}.${k}`)}
  assert.deepEqual(p.errors,[])});
test('a weak prerequisite: notice, short review, or on without it',async()=>{
  const p=await open();await cardTo(p,'grammar');let offer=false;
  for(let n=0;n<12;n++){const x=await now(p);if(x.t==='offer'){offer=true;await shot(p,'b-offer');break}await answer(p,x.a,x.a.target_skills[0]!=='werden.present.forms');if(n===0)await shot(p,'b-wrong');await on(p,x)}
  assert.ok(offer);assert.match(await p.locator(BOX).innerText(),/werden/);await p.locator(BOX).locator('button',{hasText:'لا، إلى الدرس'}).click();
  assert.equal((await now(p)).comp,'learning_need');assert.deepEqual((await saved(p)).skips[0].k,['werden.present.forms']);assert.deepEqual(p.errors,[])});
test('the first questions can be left out, and a lesson is continued where it stopped',async()=>{
  const p=await open({auto:true});await cardTo(p,'grammar');const f=await now(p);await answer(p,f.a);await p.waitForTimeout(3000);assert.notEqual((await now(p)).id,f.id,'on by itself');await p.locator(BOX).locator('.linkbtn').click();let x=await now(p);assert.equal(x.comp,'learning_need');await p.locator('.gle-go').click();x=await now(p);
  await p.reload();await p.waitForFunction(()=>window.DT&&DT.acctUI);await lesson(p);await p.waitForSelector('#p-area [data-k=grammar]:not([hidden]) .gle');assert.deepEqual((await now(p)).id,x.id);assert.match(await p.locator(BOX).innerText(),/Der Mechaniker/);assert.deepEqual(p.errors,[])});
/* jumps to a question of the lesson */
const jump=async(p,ids)=>{await p.locator(BOX).locator('.linkbtn').click();await p.evaluate(ids=>{const k=DT.SK('dt_gramrun_v1'),m=JSON.parse(localStorage.getItem(k)),r=m['b1-4.lesson'];r.q.splice(r.i,99,...ids.map(id=>({t:'act',comp:'guided_practice',id})),{t:'report',comp:'reflection'});localStorage.setItem(k,JSON.stringify(m))},ids);await lesson(p);await cardTo(p,'grammar')};
test('«Die Briefe wird verschickt.»: what is seen, a question about the cause, the cause',async()=>{
  const p=await open();await cardTo(p,'grammar');await jump(p,['p-wer-3']);await answer(p,(await now(p)).a,false);const f=await p.locator('.gle-fb').innerText();assert.match(f,/الفاعل جمع/);assert.match(f,/الصحيح في إجابتك/);assert.match(f,/Die Briefe werden verschickt/);assert.doesNotMatch(f,/السبب/);await shot(p,'c-feedback');
  await on(p,await now(p));let x=await now(p);assert.equal(x.probe,'werden_forms_unknown');await p.locator(BOX).locator('input').fill('wird');await p.locator(BOX).locator('form .btn').click();assert.match(await p.locator('.gle-fb').innerText(),/وجدنا السبب/);await shot(p,'c-cause');await on(p,x);assert.equal((await now(p)).id,'c-werden');assert.deepEqual(p.errors,[])});
test('the rule is one tap away, counts as help, and no text of hers leaves the device',async()=>{
  const p=await open();await cardTo(p,'grammar');await jump(p,['p-wer-1','w-1']);await p.locator('.gle-tools button',{hasText:'القاعدة'}).click();assert.match(await p.locator(BOX).innerText(),/wirst/);await shot(p,'d-rule');let x=await now(p);await answer(p,x.a);const s=await saved(p);assert.equal(s.skills['passiv.werden.conjugation'].helped,1);
  await on(p,x);x=await now(p);await answer(p,x.a,null);assert.match(await p.locator('.gle-fb').innerText(),/جملة أخرى/);await shot(p,'d-more');assert.equal((await now(p)).i,x.i,'she can go on writing');await answer(p,x.a,true);assert.match(await p.locator('.gle-fb').innerText(),/أحسنت/);await shot(p,'d-free');
  assert.ok(!JSON.stringify(await p.evaluate(()=>ev)).includes('Fahrräder'));assert.ok(!JSON.stringify(await saved(p)).includes('Fahrräder'));assert.deepEqual(p.errors,[])});
const week=()=>{const t=Date.now()-8*864e5,sk=(ok)=>({n:4,ok,bad:4-ok,helped:0,run:ok?0:2,last:t,lastOk:ok?t:0,dim:{con:ok?[3,0]:[0,2]},ctx:{post:[ok,4]},days:[20270101],errs:{},mis:{},log:[[t,'con',ok?1:0,0,'practice',0]],rev:{step:1,due:t+3*864e5,why:'due'}});return{v:1,skills:{'passiv.werden.conjugation':sk(0),'passiv.word_order':sk(4),'passiv.agent.von':sk(4)},seen:{},lessons:{'passiv-praesens-1':{done:t,times:1}},skips:[]}};
test('«أراجع»: due skills have a card, the review ends there; the index says «تحتاج مراجعة»',async()=>{
  const p=await open({state:week(),view:''});await p.evaluate(()=>DT.show('review'));await p.waitForSelector('.gle-due');await shot(p,'e-review');await p.locator('.gle-due .btn').click();
  for(let n=0;n<8;n++){const x=await now(p,'review');if(!x||x.t==='report')break;await answer(p,x.a,true,'.gle');await on(p,x,'review')}
  assert.match(await p.locator('.gle').innerText(),/3 من 3/);await p.locator('.gle-go').click();await p.waitForFunction(()=>!document.querySelector('.gle-due')&&!document.querySelector('.gle'));
  const q=await open({state:week(),view:''});await q.evaluate(()=>DT.show('grammar'));assert.equal(await q.locator('.gt-row',{hasText:'Passiv im Präsens'}).locator('.gt-st').textContent(),'تحتاج مراجعة');assert.equal(await q.locator('.gt-st',{hasText:'تحتاج مراجعة'}).count(),1);assert.deepEqual([...p.errors,...q.errors],[])});
test('lessons the engine does not teach (the units on a new subject) are as before',async()=>{
  const p=await open({level:'C1',unit:'c1-x1'});assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('#p-area details.lsec')].map(d=>d.dataset.k)),['goals','text','questions','chunks','grammar','exercises','write','talk','test']);assert.equal(await p.locator('.gle,.gle-box').count(),0);assert.deepEqual(p.errors,[])});
test('a state of a newer app is not overwritten',async()=>{const p=await open({state:{v:9,skills:{},future:[1]}});await cardTo(p,'grammar');await p.locator(BOX).locator('.linkbtn').click();await p.locator('.gle-go').click();assert.deepEqual(await saved(p),{v:9,skills:{},future:[1]});assert.deepEqual(p.errors,[])});
test('interface in German and English: no Arabic is left',async()=>{for(const lang of['de','en']){
  const p=await open({lang});await cardTo(p,'grammar');const left=new Set();const look=async()=>{for(const t of(await p.locator('#p-area .gle').innerText()).split('\n'))if(/[\u0600-\u06FF]/.test(t))left.add(t)};
  const seen=await run(p,a=>!/^(p-wer-1|dg-werden|p-ord-1|w-1)/.test(a.activity_id),{offer:/Nein|No/,each:look});await look();assert.ok(!seen.some(x=>x.comp==='arabic_bridge'));await shot(p,lang+'-report');
  const s=await p.evaluate(()=>[...document.querySelectorAll('.gle-report')].length);assert.equal(s,1);assert.deepEqual([...left],[],lang);assert.deepEqual(p.errors,[])}});

test('the pronoun lesson: a listen button at every pronoun; its test completes the lesson before the units',async()=>{
  const p=await open({level:'A1',unit:'a1-0',view:''});await p.evaluate(()=>{DT.show('path');DT.startOpen(document.querySelector('#p-area'),{text:'رجوع',fn(){}})});await cardTo(p,'grammar');let n=0;
  await run(p,()=>true,{name:'a1-0.lesson',each:async()=>{n=Math.max(n,await p.locator(BOX).locator('.saycell .sayico').count())}});assert.equal(n,9);
  assert.equal(await p.evaluate(()=>DT.startDone()),false,'the lesson alone does not complete it');await cardTo(p,'test');await run(p,()=>true,{name:'a1-0.assess'});assert.equal(await p.evaluate(()=>DT.startDone()),true);assert.deepEqual(p.errors,[])});

/* every other lesson of the engine from the first question to the report, and its test; part of the answers are wrong. ONLY=a2-1,b2-3 for some */
const UNITS=[...['A1','A2','B1','B2','C1','C2'].flatMap(l=>[0,1,2,3,4,5,6,7].map(i=>[l,i,`${l.toLowerCase()}-${i+1}`])),['A2','a2-x4','a2-x4'],['A1','a1-0','a1-0']].filter(u=>u[2]!=='b1-4'&&(!process.env.ONLY||process.env.ONLY.split(',').includes(u[2])));
for(const[level,unit,id]of UNITS)test(`${id}: the whole lesson and its test`,async()=>{
  const p=await open({level,unit});await cardTo(p,'grammar');let n=0;const bad=[];
  const each=async x=>{const g=await p.locator(BOX).innerText();if(/undefined|\[\[|NaN|\bnull\b/.test(g))bad.push(x.id+': '+g.slice(0,200));if(x.t==='act'){assert.ok(await p.locator(BOX).locator('.restbtn').count(),x.id+': no break button');assert.match(g,/\d+ من \d+/,x.id+': no count')}};
  const know=a=>a.activity_type==='free_production'||++n%4!==0;
  const seen=await run(p,know,{name:id+'.lesson',each});assert.ok(seen.length>=12,'too short: '+seen.length);await cardTo(p,'test');
  const t=await run(p,know,{name:id+'.assess',each});assert.ok(t.filter(x=>x.t==='act').length>=8,'test too short');assert.equal(typeof await p.evaluate(()=>score),'number');
  assert.deepEqual(bad,[]);assert.deepEqual(p.errors,[]);await p.context().close()});
