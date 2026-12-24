/* Usage tracking in a real browser against the local emulator: what is stored must be what happened, and nothing without a yes. Run through analytics.sh. */
import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
import {chromium} from 'playwright-core';
const ROOT=path.resolve(import.meta.dirname,'..'),DB='http://127.0.0.1:8080/v1/projects/demo-analytics/databases/(default)/documents';
const TYPES={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',webmanifest:'application/json',svg:'image/svg+xml',png:'image/png'};
let srv,url,br;
before(async()=>{
  srv=http.createServer((q,r)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[f.split('.').pop()]||'application/octet-stream'});r.end(fs.readFileSync(f))});
  await new Promise(r=>srv.listen(0,'127.0.0.1',r));url=`http://127.0.0.1:${srv.address().port}/`;
  br=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--no-proxy-server']});
});
after(async()=>{await br?.close();srv?.close()});
const profile={name:'سامي',nameLat:'Sami',goals:[],needs:[],level:'A2',goalMin:10,gender:'m',other:'',prof:'Krankenpfleger',planSet:true};
const CID='2026-12-22',yes={ok:true,v:CID,at:1};
let n=0;const id=()=>(++n).toString(16).padStart(32,'a');
async function device({seed={dt_profile_v1:profile},emu=true,q='',block=[],lang=true}={}){
  const c=await br.newContext({viewport:{width:390,height:844},locale:'ar'});
  await c.route(u=>!/^(127\.0\.0\.1|localhost)$/.test(new URL(u).hostname),r=>r.abort());for(const b of block)await c.route('**/'+b,r=>r.abort());
  await c.addInitScript(([s,e,l])=>{if(localStorage.getItem('seeded'))return;localStorage.setItem('seeded','1');if(e)localStorage.setItem('trk_emu','1');if(l)localStorage.setItem('dt_lang_chosen','true');localStorage.setItem('dt_tours_v1',JSON.stringify({today:1,progress:1,path:1,lesson:1}));for(const k in s)localStorage.setItem(k,JSON.stringify(s[k]))},[seed,emu,lang]);
  const p=await c.newPage();p.errors=[];p.warned=[];p.asked=[];p.on('pageerror',e=>p.errors.push(String(e)));p.on('console',m=>{if(/^track/.test(m.text()))p.warned.push(m.text())});p.on('request',r=>{if(/:8080|firestore/.test(r.url()))p.asked.push(r.url())});
  await p.goto(url+q);await p.waitForFunction(()=>window.DT&&DT.acctUI);return p;
}
const consenting=async(x={})=>{const a=id(),p=await device({...x,seed:{dt_profile_v1:profile,dt_trk_v1:{...yes,id:a},...x.seed}});p.aid=a;return p};
const store=(p,k)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),k);
const flush=async p=>{await p.waitForTimeout(500);await p.evaluate(()=>DT.track.flush())};
const batches=async a=>((await(await fetch(`${DB}/u/${a}/b?pageSize=300`,{headers:{Authorization:'Bearer owner'}})).json()).documents||[]).map(d=>Object.fromEntries(Object.entries(d.fields).map(([k,v])=>[k,v.integerValue!=null?+v.integerValue:v.stringValue??v.timestampValue])));
const events=async a=>(await batches(a)).flatMap(b=>JSON.parse(b.events)).sort((x,y)=>x.t-y.t||x.q-y.q);
const names=ev=>ev.map(e=>e.n);
const quiet=p=>{assert.deepEqual(p.errors,[]);assert.deepEqual(p.warned,[])};
/* answers the exercise on display; right=false takes a wrong option first */
async function solve(p,box,items,wrong=[]){
  for(let i=0;i<items.length;i++){const x=items[i],row=p.locator(`${box} .ex-row:not([hidden])`);
    if(x.type==='mc'){const o=row.locator('.opt');if(wrong.includes(i))await o.nth((+x.answer+1)%x.options.length).click();await o.nth(+x.answer).click()}
    else{const a=x.answer_de.split('/')[0].trim();if(wrong.includes(i)){await row.locator('input').fill('xxprivatexx');await row.locator('form button').first().click();await row.locator('input:not([disabled])').last().fill(a);await row.locator('input:not([disabled])').last().press('Enter')}else{await row.locator('input').fill(a);await row.locator('form button').first().click()}}
    if(i<items.length-1)await p.waitForFunction(([b,i])=>{const r=[...document.querySelectorAll(b+' .ex-row')];return r[i+1]&&!r[i+1].hidden},[box,i],{timeout:8000});else await p.waitForSelector(`${box} [data-done]`,{timeout:8000,state:'attached'})}
}

test('without an answer and after a «no» nothing is recorded, stored or sent',async()=>{
  const p=await device();await p.evaluate(()=>{for(const v of['path','grammar','today'])DT.show(v)});await flush(p);
  assert.deepEqual(p.asked,[]);assert.equal(await store(p,'dt_trk_v1'),null);assert.equal(await store(p,'dt_trk_q_v1'),null);assert.equal(await p.locator('#trkCard').count(),0); // not before the first lesson
  const q=await device({seed:{dt_profile_v1:profile,dt_scores_v1:[{skill:'grammar',score:80,course:'a2-1',d:'2026-12-22'}]}});await q.locator('#trkCard').waitFor();
  assert.equal(await q.locator('#trkCard .btn.ghost').count(),2);await q.locator('#trkCard [data-trk=no]').click();await q.evaluate(()=>{for(const v of['path','grammar','today'])DT.show(v)});await flush(q);
  assert.deepEqual(q.asked,[]);const s=await store(q,'dt_trk_v1');assert.equal(s.ok,false);assert.equal(s.id,undefined);assert.equal(await q.locator('#trkCard').count(),0);
  await q.reload();await q.waitForTimeout(800);assert.equal(await q.locator('#trkCard').count(),0);quiet(p);quiet(q);
});
test('the real project is never asked before the yes; the question alone sends nothing',async()=>{
  const p=await device({emu:false,q:'?tester'});await p.locator('#trkSheet').waitFor();await p.evaluate(()=>{for(const v of['path','settings','today'])DT.show(v)});await flush(p);
  assert.equal(await p.locator('#trkSet').count(),1);assert.deepEqual(p.asked,[]);assert.equal((await store(p,'dt_trk_v1')).id,undefined);quiet(p);
});
test('journey 1, a tester from the first screen: every step is stored in order, the name is not',async()=>{
  const p=await device({seed:{},q:'?tester'});await p.locator('#trkSheet').waitFor();await p.locator('[data-trk=yes]').click();const a=(await store(p,'dt_trk_v1')).id;assert.match(a,/^[0-9a-f]{32}$/);
  await p.click('#onb-next');/* nothing filled in: an error */ if(await p.locator('#onb .gopt').count())await p.locator('#onb .gopt').first().click();await p.click('#onb-next');
  await p.fill('#o-name2','سلمى');await p.fill('#o-name1','Salma');await p.click('#onb-next');await p.locator('#onb .gopt').nth(1).click();await p.click('#onb-next');await p.waitForFunction(()=>document.querySelector('#onb').hidden);
  await p.evaluate(()=>DT.pathNext().go());await flush(p);const ev=await events(a),nm=names(ev);
  assert.equal(nm[0],'session_start');assert.equal(nm.filter(x=>x==='session_start').length,1);
  assert.deepEqual(ev.filter(e=>e.n==='onb_step').map(e=>e.p.step),[0,3]); // she agreed while the first step was open
  assert.deepEqual(ev.filter(e=>e.n==='onb_error').map(e=>e.p.why),['gender','name']);assert.deepEqual(ev.find(e=>e.n==='onb_done').p,{mode:'new',test:0});
  assert.ok(nm.indexOf('onb_done')<nm.lastIndexOf('screen_view'));assert.doesNotMatch(JSON.stringify(await batches(a)),/Salma|سلمى|[\u0600-\u06ff]/);
  assert.deepEqual((await batches(a)).map(b=>[b.env,b.app,b.dev,b.v])[0],['test','dt','phone',1]);quiet(p);
});
/* the first C1 unit as if the engine did not teach it: the units with a lesson of the Grammar Learning Engine have no card «exercises» (their events: grammar-lesson.test.mjs) */
test('journey 2, a whole lesson: cards, answers, hints and scores as they happened',async()=>{
  const p=await consenting();const L=await p.evaluate(()=>{delete LANG.GRAM.course['c1-1'];DT.S.profile.level='C1';DT.buildPath(true);const u=DT.loadPath();const L=DT.courseLesson('C1',0,u.units[0].grammar[0]);DT.show('path');DT.pathNext().go();return JSON.parse(JSON.stringify(L))});
  await p.locator('.focus-head').waitFor();const k=async name=>{for(let i=0;i<12;i++){if(await p.locator(`details.lsec[data-k=${name}]:not([hidden])`).count())return;await p.locator('.fc-nav .btn').last().click()}};
  await k('exercises');const box='details[data-k=exercises]';await p.locator(`${box} .ex-row:not([hidden]) .hintbtn`).click();await solve(p,box,L.exercises,[1]);
  await p.waitForTimeout(1600);await k('test');await solve(p,'details[data-k=test]',L.test);await flush(p);
  const ev=await events(p.aid),nm=names(ev),of=x=>ev.filter(e=>e.n===x);
  assert.deepEqual(of('step_start').map(e=>e.p),[{unit:'C1-0',step:'lesson'}]);assert.deepEqual(of('lesson_start').map(e=>e.p),[{id:L.id}]);
  assert.equal(of('lesson_card')[0].p.card,'goals');assert.equal(of('lesson_card').at(-1).p.card,'test');
  const ex=of('answer').filter(e=>e.p.set===L.id+'.exercises');assert.equal(ex.length,L.exercises.length);assert.deepEqual(ex.map(e=>e.p.ok),L.exercises.map((_,i)=>i===1?0:1));assert.deepEqual(ex.map(e=>e.p.hint),L.exercises.map((_,i)=>i===0?1:0));
  assert.ok(ex.every(e=>e.p.ms>0&&e.p.ms<20000),JSON.stringify(ex.map(e=>e.p.ms)));assert.equal(of('hint').length,1);
  assert.equal(of('exercise_start').length,2);assert.equal(of('exercise_done').length,2);const sc=(L.exercises.length-1.5)/L.exercises.length*100;assert.equal(of('exercise_done')[0].p.score,Math.round(sc));
  assert.deepEqual(of('lesson_done').map(e=>e.p),[{id:L.id,score:100}]);assert.deepEqual(of('step_done').map(e=>e.p),[{unit:'C1-0',step:'lesson',score:100}]);assert.equal(of('lesson_leave').length,0);
  assert.ok(nm.indexOf('lesson_start')<nm.indexOf('exercise_start')&&nm.lastIndexOf('exercise_done')<nm.indexOf('step_done'));
  assert.doesNotMatch(JSON.stringify(ev),/xxprivatexx/);assert.deepEqual([...new Set(ev.map(e=>e.q))].length,ev.length);quiet(p);
});
test('a lesson closed in the middle is a lesson left, with the card she stopped at',async()=>{
  const p=await consenting();await p.evaluate(()=>{delete LANG.GRAM.course['c1-1'];DT.S.profile.level='C1';DT.buildPath(true);DT.show('path');DT.pathNext().go()});await p.locator('.fc-nav .btn').last().click();await p.locator('.fc-nav .btn').last().click();await p.locator('.fh-x').click();await flush(p);
  const ev=await events(p.aid);assert.deepEqual(ev.filter(e=>e.n==='lesson_leave').map(e=>e.p.i),[3]);assert.equal(ev.filter(e=>e.n==='lesson_done').length,0);quiet(p);
});
test('journey 3, the Gemini key: blocked, opened, wrong format, refused, saved, used; the key itself is never recorded',async()=>{
  const p=await consenting(),KEY='AIza'+'B'.repeat(35);let ok=false;
  await p.context().route('**/generativelanguage.googleapis.com/**',r=>ok?r.fulfill({json:r.request().method()==='GET'?{models:[{name:'models/gemini-flash-latest',supportedGenerationMethods:['generateContent']}]}:{candidates:[{content:{parts:[{text:'{"a":1}'}]}}]}}):r.fulfill({status:400,json:{error:{message:'bad'}}}));
  await p.evaluate(()=>DT.show('chat'));await p.evaluate(()=>DT.needKey());await p.locator('#v-chat .needkey .btn').first().click();
  await p.locator('#keysheet summary').click();const put=async v=>{await p.fill('#keysheet input',v);await p.click('#keysheet form button')};await put('hallo');await put(KEY);await p.waitForFunction(()=>/Google/.test(document.querySelector('#keysheet .keymsg').textContent));ok=true;await put(KEY);await p.waitForFunction(()=>document.querySelector('#keysheet').hidden);
  await p.evaluate(async()=>{await DT.ask('x');await DT.ask('x')});await flush(p);const ev=await events(p.aid);
  assert.deepEqual(names(ev).filter(x=>/^(blocked|key_|ai_)/.test(x)),['blocked','blocked','key_open','key_error','key_error','key_saved','ai_ok']);
  assert.deepEqual(ev.filter(e=>e.n==='blocked').map(e=>[e.s,e.p.shown]),[['chat',1],['chat',0]]);assert.deepEqual(ev.filter(e=>e.n==='key_error').map(e=>e.p.why),['format','refused']);assert.doesNotMatch(JSON.stringify(ev),/AIza|hallo/);quiet(p);
});
test('«لاحقاً» on the key card: kept on the device; the one-line reminder is told apart from the card',async()=>{
  const p=await consenting();await p.evaluate(()=>DT.show('chat'));await p.locator('#v-chat > .needkey .btn.ghost').click();
  await p.reload();await p.waitForFunction(()=>window.DT&&DT.acctUI);await p.evaluate(()=>DT.show('chat'));await p.locator('#v-chat > .needkey.nk-mini').waitFor();await flush(p);const ev=await events(p.aid);
  assert.ok(names(ev).includes('key_later'));assert.deepEqual(ev.filter(e=>e.n==='blocked').map(e=>[e.p.shown,e.p.mini]),[[1,0],[1,1]]);
  assert.ok(await store(p,'dt_key_snooze')>Date.now()+6*864e5);quiet(p);
});
test('empty states: seen once per visit of the screen, the tap on their button recorded',async()=>{
  const p=await consenting();await p.evaluate(()=>DT.show('review'));await p.locator('#v-review .empty button').waitFor();
  await p.evaluate(()=>{DT.emptyBox('x','y',()=>{},'review');DT.emptyBox('x','y',()=>{},'review')}); // a redraw in the same visit
  await p.locator('#v-review .empty button').first().click();await p.evaluate(()=>{DT.show('book','mistakes')});await p.locator('#v-book .empty button').waitFor();await flush(p);
  const ev=(await events(p.aid)).filter(e=>/^empty_/.test(e.n)).map(e=>e.n+':'+e.p.where);
  assert.deepEqual(ev,['empty_seen:review','empty_go:review','empty_seen:mistakes']);quiet(p);
});
test('tours and the help menu: how a tour ended, whether it started by itself, what was picked',async()=>{
  const p=await consenting({seed:{dt_tours_v1:{}}});await p.locator('.tour-tip').waitFor();await p.locator('.tour-tip .btn.ghost').click();
  await p.click('.band .tourq');await p.locator('.helpmenu button').first().click();await p.locator('.tour-tip').waitFor();
  while(await p.locator('.tour-tip').count())await p.locator('.tour-tip .btn:not(.ghost)').click();
  await p.click('.band .tourq');await p.locator('.helpmenu button').last().click();await p.keyboard.press('Escape');await flush(p);const ev=await events(p.aid);
  assert.deepEqual(ev.filter(e=>e.n==='tour').map(e=>[e.p.id,e.p.auto,e.p.done]),[['today',1,0],['today',0,1]]);
  assert.deepEqual(ev.filter(e=>e.n==='help').map(e=>e.p.pick),['tour','report']);quiet(p);
});
test('«جلسة اليوم» finished: how many steps and the minutes in use, once',async()=>{
  const p=await consenting();
  await p.evaluate(()=>{DT.store.set('dt_session_v1',{day:DT.today(),done:{review:true,path:true},started:true,m0:2});DT.S.days[DT.today()]={...(DT.S.days[DT.today()]||{}),mins:7};DT.sessionStart();DT.sessionStart()});
  await flush(p);assert.deepEqual((await events(p.aid)).filter(e=>e.n==='session_done').map(e=>e.p),[{steps:2,mins:5}]);quiet(p);
});
test('practice outside the path fills the open unit step: path_credit, then step_done',async()=>{
  const p=await consenting();await p.evaluate(()=>{DT.buildPath(false);DT.addScore('listen',80,{lvl:'A2'});DT.addScore('read',40,{lvl:'A2'})});await flush(p);
  const ev=(await events(p.aid)).filter(e=>/^(path_credit|step_done)$/.test(e.n)).map(e=>e.n+':'+e.p.step);
  assert.deepEqual(ev,['step_done:listen','path_credit:listen']);quiet(p);
});
test('the optional gender exercise of a unit: unit_genus when it opens and when it ends, no step_done',async()=>{
  const p=await consenting();await p.evaluate(()=>{for(const k in LANG.GENUS.units)LANG.GENUS.units[k]='m:Tisch=x;f:Lampe=y';DT.buildPath(false);DT.show('path')}); // two words: a short round
  await p.click('.unit .step.opt');await p.waitForSelector('#v-genus.gn-unit .gn-opt');
  for(let k=0;k<2;k++){await p.waitForSelector('#gn-area .gn-opt:not([disabled])');const w=await p.textContent('#gn-area .gn-word');await p.click('#gn-area .gn-opt.gn-'+(w==='Tisch'?'m':'f'));await p.waitForTimeout(2600)}
  await p.waitForSelector('#gn-area .result');await flush(p);
  const ev=(await events(p.aid)).filter(e=>/^(unit_genus|step_done)$/.test(e.n)).map(e=>e.n+':'+e.p.done);
  assert.deepEqual(ev,['unit_genus:0','unit_genus:1']);quiet(p);
});
test('offline: events wait on the device, survive a reload and arrive once; a lost answer makes no duplicate',async()=>{
  const p=await consenting();await flush(p);const before=(await events(p.aid)).length;
  await p.context().route('**/documents:commit*',r=>r.abort());await p.evaluate(()=>{DT.show('grammar');DT.show('path')});await flush(p);assert.equal((await events(p.aid)).length,before);
  await p.reload();await p.waitForFunction(()=>window.DT&&DT.acctUI);await p.context().unroute('**/documents:commit*');
  let lost=0;await p.context().route('**/documents:commit*',async r=>{if(!lost++){await r.fetch();return r.abort()}return r.continue()}); // stored, but the answer never came
  await flush(p);await flush(p);await flush(p);assert.ok(lost>=2);const ev=await events(p.aid);
  assert.equal(new Set(ev.map(e=>e.q)).size,ev.length);assert.deepEqual(ev.map(e=>e.q),ev.map((_,i)=>i+1));assert.deepEqual(ev.filter(e=>e.n==='screen_view').map(e=>e.s),['today','grammar','path','path']); // reloaded at #path
  assert.equal((await store(p,'dt_trk_q_v1')).out.length,0);quiet(p);
});
test('switching off stops at once; «delete» empties the database, also when it was offline',async()=>{
  const p=await consenting();await flush(p);assert.ok((await batches(p.aid)).length);await p.evaluate(()=>DT.show('settings'));
  await p.locator('#trkOn').uncheck();const n0=p.asked.length;await p.evaluate(()=>DT.show('path'));await flush(p);assert.equal(p.asked.length,n0);assert.equal((await store(p,'dt_trk_q_v1')).ev.length,0);
  await p.context().route('**/127.0.0.1:8080/**',r=>r.abort());await p.evaluate(()=>DT.show('settings'));await p.locator('#trkDel').click();await p.waitForFunction(()=>/لا اتصال/.test(document.querySelector('#trkSet [role=status]').textContent));assert.ok((await batches(p.aid)).length);
  await p.context().unroute('**/127.0.0.1:8080/**');await p.evaluate(()=>DT.track.flush());assert.equal((await batches(p.aid)).length,0);const s=await store(p,'dt_trk_v1');assert.deepEqual(s.del,[]);assert.equal(s.id,'');assert.equal(s.ok,false);
  await p.locator('#trkOn').check();const s2=await store(p,'dt_trk_v1');assert.notEqual(s2.id,p.aid);assert.match(s2.id,/^[0-9a-f]{32}$/);quiet(p);
});
test('clicks: anger and no effect are seen, normal use is not',async()=>{
  const p=await consenting();await p.evaluate(()=>{const b=document.createElement('button');b.id='dead';b.textContent='geheim';b.style.cssText='position:fixed;top:0;left:0;z-index:99;width:60px;height:60px';document.body.append(b);
    const s=b.cloneNode();s.id='say';s.className='speed';s.style.left='70px';let n=0;s.onclick=()=>{s.dataset.n=++n};document.body.append(s)});
  await p.waitForTimeout(1500);for(let i=0;i<4;i++)await p.click('#dead');await p.waitForTimeout(1300);for(let i=0;i<4;i++)await p.click('#say');await p.waitForTimeout(1200);
  await p.evaluate(()=>document.querySelectorAll('#dead,#say').forEach(b=>b.remove()));await p.locator('.bnav [data-hubgo=learn]').click();await p.waitForTimeout(1200);await p.locator('.bnav [data-hubgo=learn]').click();await p.waitForTimeout(1200);await flush(p);
  const ev=(await events(p.aid)).filter(e=>/click/.test(e.n));assert.deepEqual(ev.filter(e=>e.n==='rage_click').map(e=>e.p),[{el:'#dead',n:3}]);assert.deepEqual([...new Set(ev.filter(e=>e.n==='dead_click').map(e=>e.p.el))],['#dead']);assert.doesNotMatch(JSON.stringify(ev),/geheim/);quiet(p);
});
test('only known events and tokens pass',async()=>{
  const p=await consenting();await p.evaluate(()=>{DT.trk('lesson_start',{id:'Ich heiße Sami'});DT.trk('lesson_start',{id:'a1-1'});DT.trk('nonsense',{a:1});DT.trk('op_fail',{code:'timeout',text:'x'});DT.track.fail({code:'busy',message:'secret words'});DT.track.fail({message:'secret'})});await flush(p);
  const ev=await events(p.aid);assert.deepEqual(ev.filter(e=>/lesson|nonsense|op_/.test(e.n)).map(e=>e.p||{}),[{},{id:'a1-1'},{code:'busy'},{code:'other'}]);assert.equal(p.warned.length,2);assert.deepEqual(p.errors,[]);
});
test('a new session after half an hour; the time in front of a screen counts only while it is used',async()=>{
  const a=id(),p=await device({seed:{dt_profile_v1:profile,dt_trk_v1:{...yes,id:a,sid:'00000000000000ab',seq:7,nb:2,last:Date.now()-31*60e3}}});await p.waitForTimeout(700);await p.evaluate(()=>DT.show('path'));await flush(p);const ev=await events(a);
  assert.equal(ev[0].n,'session_start');assert.notEqual((await batches(a))[0].sid,'00000000000000ab');const le=ev.find(e=>e.n==='screen_leave');assert.equal(le.s,'today');const l=le.p.ms;assert.ok(l>500&&l<30000,String(l));quiet(p);
});
test('the tracker missing or broken, or its storage full: the app works as before',async()=>{
  const works=async p=>{await p.evaluate(()=>{DT.buildPath(true);DT.show('path');DT.pathNext().go()});await p.locator('.fc-nav .btn').last().click();await p.locator('.fh-x').click();await p.evaluate(()=>{DT.show('settings');DT.failMsg({code:'busy'});DT.needKey(document.querySelector('#v-chat'));DT.show('today')});assert.deepEqual(p.errors,[])};
  await works(await device({block:['js/track.js']}));
  const p=await consenting();await p.evaluate(()=>{const s=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(/trk/.test(k))throw new DOMException('full','QuotaExceededError');return s.call(this,k,v)};crypto.getRandomValues=()=>{throw Error('no')}});await works(p);
});
