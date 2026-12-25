/* The totals against numbers worked out by hand (tools/analytics/totals.mjs). No database needed. */
import test from 'node:test';import assert from 'node:assert/strict';
import {loadEvents,totals,returned,versions,sessionsOf,attempts,validEvent,screenTimes,EDGES,isSmall} from '../tools/analytics/totals.mjs';
const EV=loadEvents(),T=s=>Date.parse(s+'Z');
/* events: [seconds after the start, name, screen, fields] */
const ses=(sid,start,list,x={})=>{const t0=T(start);return[{sid,day:start.slice(0,10),app:'dt',ver:'dt-v1',env:'prod',plat:'web',level:'A1',created:t0+36e5,events:JSON.stringify(list.map(([s,n,scr,p],i)=>({n,t:t0+s*1000,q:i+1,s:scr,...(p?{p}:{})}))),...x}]};
const lesson=(id,upTo=9,score=80)=>[[0,'session_start','path'],[0,'screen_view','path',{how:'start'}],[0,'lesson_start','path',{id}],[1,'lesson_card','path',{id,card:'goals',i:1,n:8}],[20,'lesson_card','path',{id,card:'exercises',i:6,n:8}],
  [30,'exercise_start','path',{set:id+'.exercises',n:2}],[30,'answer','path',{set:id+'.exercises',i:0,kind:'mc',ok:1,ms:4000,hint:0}],[40,'answer','path',{set:id+'.exercises',i:1,kind:'gap',ok:0,ms:9000,hint:1}],[41,'exercise_done','path',{set:id+'.exercises',score:50,n:2}],
  [100,'lesson_done','path',{id,score}],[110,'step_start','path',{unit:'A1-0',step:'listen'}],[200,'screen_leave','path',{ms:150000}],[200,'screen_view','today',{from:'path',how:'tab'}],[205,'app_hide','today',{ms:5000}]].slice(0,upTo===9?14:upTo);
const run=(people,days,o)=>{const r=totals(EV,new Map(Object.entries(people)),days,o);return{...r,row:k=>r.rows.get(k)}};

test('one finished lesson: every number',()=>{
  const r=run({a:{batches:ses('s1','2026-01-10T10:00:00',lesson('a1-1'))}},['2026-01-10']).row('prod_all_2026-01-10');
  assert.deepEqual([r.users,r.fresh,r.sessions,r.wau,r.mau],[1,1,1,1,1]);
  assert.deepEqual(r.f.lesson,[1,1,1,1,1]);assert.deepEqual(r.f.start,[0,0,0,0,0]);
  assert.equal(r.les['a1-1'].s,1);assert.equal(r.les['a1-1'].d,1);assert.equal(r.les['a1-1'].sc,80);assert.deepEqual(r.les['a1-1'].stop,{});
  const x=r.ex['a1-1.exercises'];assert.deepEqual([x.n,x.ok,x.h,x.done],[2,1,1,1]);
  assert.equal(r.use[EDGES.indexOf(180)],1);assert.deepEqual([r.scr.path.v,r.scr.path.x,r.scr.today.v,r.scr.today.x],[1,0,1,1]);assert.deepEqual(r.nav,{'path>today':1}); // 150 + 5 seconds
});
test('a lesson left at the exercises, and gone on with later the same day, is one attempt',()=>{
  const left={batches:ses('s1','2026-01-10T10:00:00',lesson('a1-1',5))};
  let r=run({a:left},['2026-01-10']).row('prod_dt_2026-01-10');assert.deepEqual(r.f.lesson,[1,0,0,0,0]);assert.deepEqual(r.les['a1-1'].stop,{exercises:1});assert.equal(r.les['a1-1'].d,0);
  r=run({a:{batches:[...left.batches,...ses('s2','2026-01-10T20:00:00',lesson('a1-1'))]}},['2026-01-10']).row('prod_dt_2026-01-10');assert.deepEqual(r.f.lesson,[1,1,1,1,1]);assert.equal(r.les['a1-1'].s,1);assert.deepEqual(r.les['a1-1'].stop,{});assert.equal(r.sessions,2);assert.equal(r.users,1);
  r=run({a:{batches:[...left.batches,...ses('s2','2026-01-12T20:00:00',lesson('a1-1'))]}},['2026-01-10','2026-01-11','2026-01-12']);assert.equal(r.row('prod_dt_2026-01-10').les['a1-1'].d,0);assert.equal(r.row('prod_dt_2026-01-12').les['a1-1'].d,1);
});
test('opened again just before the 24 hours are over and finished after them: a new attempt, nothing is lost',()=>{
  const r=run({a:{batches:[...ses('s1','2026-01-10T10:00:00',lesson('a1-1',5)),...ses('s2','2026-01-11T09:59:00',lesson('a1-1'))]}},['2026-01-10','2026-01-11']);
  assert.deepEqual(r.row('prod_dt_2026-01-10').f.lesson,[1,1,1,0,0]);assert.deepEqual(r.row('prod_dt_2026-01-11').f.lesson,[1,1,1,1,1]);assert.equal(r.row('prod_dt_2026-01-10').les['a1-1'].d,0);assert.equal(r.row('prod_dt_2026-01-11').les['a1-1'].d,1);
});
test('a skipped stage counts as passed but has no time; the exercises of another lesson do not count',()=>{
  const l=lesson('a1-1').filter(e=>!/^exercise|answer/.test(e[1])),r=run({a:{batches:ses('s','2026-01-10T10:00:00',l)}},['2026-01-10']).row('prod_all_2026-01-10');assert.deepEqual(r.f.lesson,[1,1,1,1,1]);assert.deepEqual(r.ft.lesson.slice(1,4),[{},{},{}]);
  const o=ses('s','2026-01-10T10:00:00',[[0,'lesson_start','path',{id:'a1-1'}],[5,'exercise_start','path',{set:'a1-10.exercises',n:3}]]);assert.deepEqual(run({a:{batches:o}},['2026-01-10']).row('prod_all_2026-01-10').f.lesson,[1,0,0,0,0]);
});
test('start and key: stages, order and the 24 hours',()=>{
  const start=[[0,'onb_step','today',{step:0,mode:'new'}],[9,'onb_step','today',{step:3,mode:'new'}],[12,'onb_done','today',{mode:'new',test:0}],[20,'lesson_start','path',{id:'a1-1'}]];
  const key=[[0,'blocked','chat',{why:'key',shown:1}],[1,'blocked','chat',{why:'key',shown:0}],[5,'key_open','chat'],[9,'key_error','chat',{why:'format'}],[60,'key_saved','chat',{ok:1}]];
  const r=run({a:{batches:ses('s','2026-01-10T10:00:00',start)},b:{batches:[...ses('t','2026-01-10T11:00:00',key),...ses('u','2026-01-12T11:00:00',[[0,'ai_ok','chat']])]}},['2026-01-10']).row('prod_all_2026-01-10');
  assert.deepEqual(r.f.start,[1,1,1,1,0]);assert.deepEqual(r.f.key,[1,1,1,0]);assert.deepEqual(r.sig['key:format'],[1,1]);
  assert.equal(attempts(sessionsOf(EV,ses('e','2026-01-10T10:00:00',[[0,'onb_step','today',{step:0,mode:'edit'}]]))).length,0);
});
test('people: per day once, 7 and 30 days, new, coming back; test data stays apart',()=>{
  const v=[[0,'session_start','today'],[0,'screen_view','today',{how:'start'}]],s=(d,x)=>ses('s'+d,d+'T10:00:00',v,x);
  const old={app:'dt',first:'2025-12-20',days:['2025-12-20','2026-01-03'],vers:{'dt-v0':'2025-12-20'}};
  const r=run({a:{batches:[...s('2026-01-09'),...s('2026-01-10'),...ses('z','2026-01-10T12:00:00',v)]},b:{prod:old,batches:[]},c:{batches:s('2026-01-10',{app:'en'})},t:{batches:s('2026-01-10',{env:'test'})}},['2026-01-09','2026-01-10'],{keepFrom:'2025-10-12'});
  const all=r.row('prod_all_2026-01-10'),dt=r.row('prod_dt_2026-01-10');assert.deepEqual([all.users,all.fresh,all.sessions,all.wau,all.mau],[2,1,3,2,3]);assert.deepEqual([dt.users,dt.fresh,dt.sessions,dt.wau,dt.mau],[1,0,2,1,2]);
  assert.equal(r.row('prod_all_2026-01-09').wau,2);assert.equal(r.row('test_all_2026-01-10').users,1); // on the 9th the visit of the 3rd is still within 7 days
  assert.deepEqual(returned(r.people,'2025-12-08','2026-01-10'),{prod_all:{'2026-01-09':[1,1,null,null],'2025-12-20':[1,0,0,null],'2026-01-10':[1,null,null,null]},prod_dt:{'2026-01-09':[1,1,null,null],'2025-12-20':[1,0,0,null]},prod_en:{'2026-01-10':[1,null,null,null]},test_all:{'2026-01-10':[1,null,null,null]},test_dt:{'2026-01-10':[1,null,null,null]}});
  assert.deepEqual(versions(r.people).prod.dt,{'dt-v1':{users:1,first:'2026-01-09'},'dt-v0':{users:1,first:'2025-12-20'}});
  assert.doesNotMatch(JSON.stringify([...r.rows.values()]),/"(a|b|c|t|_u|_n)"/); // no identifier in the totals
});
test('a session over midnight belongs to the day it began, in one piece',()=>{
  const v=ses('s','2026-01-09T23:59:00',[[0,'session_start','today'],[0,'screen_view','today'],[90,'screen_leave','today',{ms:90000}],[90,'screen_view','path',{from:'today'}]]);const r=run({a:{batches:v}},['2026-01-09','2026-01-10']);
  assert.equal(r.row('prod_all_2026-01-09').sessions,1);assert.equal(r.row('prod_all_2026-01-10').sessions,0);assert.equal(r.row('prod_all_2026-01-09').scr.path.v,1);
});
test('time in front of a screen: hidden and shown again is not counted twice',()=>{
  assert.deepEqual(screenTimes([{n:'screen_view',s:'path'},{n:'app_hide',s:'path',p:{ms:10}},{n:'app_hide',s:'path',p:{ms:25}},{n:'screen_leave',s:'path',p:{ms:30}},{n:'screen_view',s:'today'},{n:'app_hide',s:'today',p:{ms:7}}]),[{s:'path',ms:30},{s:'today',ms:7}]);
});
test('invented, broken and repeated data change nothing',()=>{
  const good=ses('s','2026-01-10T10:00:00',lesson('a1-1')),bad=[{...good[0]},{...good[0],sid:'x',events:'{'},{...good[0],sid:'y',events:'[null,1,{"n":"constructor","t":1,"q":1,"s":""}]'},...ses('w','2026-01-10T10:00:00',[[0,'lesson_start','path',{id:'<script>'}],[0,'lesson_done','path',{id:'a1-1',score:'100'}],[0,'hack','path']]),...ses('v','2030-01-10T10:00:00',lesson('a1-1'),{created:T('2026-01-10T10:00:00')})];
  assert.deepEqual([...run({a:{batches:[...good,...bad]}},['2026-01-10']).rows],[...run({a:{batches:good}},['2026-01-10']).rows]);
  assert.ok(!validEvent(EV,{n:'__proto__',t:1,q:1,s:''}));assert.ok(!validEvent(EV,{n:'screen_view',t:1,q:1,s:'',p:{how:'hand'}}));
});
test('the same person errs three times: three times, one person; small parts are marked',()=>{
  const e=[[0,'dead_click','path',{el:'#x'}],[1,'dead_click','path',{el:'#x'}]],r=run({a:{batches:[...ses('s','2026-01-10T10:00:00',e),...ses('t','2026-01-10T15:00:00',e.slice(1))]}},['2026-01-10']).row('prod_all_2026-01-10');assert.deepEqual(r.sig['dead:path:#x'],[3,1]);
  assert.ok(isSmall('dt.level.A1',4)&&!isSmall('dt.level.A1',5)&&!isSmall('dt',1));
});
