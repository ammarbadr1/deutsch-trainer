/* node --test tests/merge.test.mjs */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import '../js/merge.js';
const {PARTS,LOCAL,mergePart,outgoing,incoming}=globalThis.DTMerge;
const act=(b,l,r)=>mergePart('activity',b,l,r),days=(o)=>({dt_days_v1:o});

test('every saved key is synced or declared local, never both',()=>{
  const synced=Object.values(PARTS).flat(),seen=new Set();
  for(const f of fs.readdirSync('js'))if(f.endsWith('.js')&&f!=='merge.js')for(const m of fs.readFileSync('js/'+f,'utf8').matchAll(/['"`](dt_[a-zA-Z0-9_]+)/g))seen.add(m[1]);
  assert.ok(seen.size>50);
  for(const k of seen){if(k==='dt_')continue;assert.ok(synced.includes(k)||LOCAL.test(k),`${k}: add it to PARTS or LOCAL in js/merge.js`)}
  for(const k of synced)assert.ok(!LOCAL.test(k),k);
  assert.equal(new Set(synced).size,synced.length);
  for(const k of['dt_key','dt_keys_v1','dt_gh_v1','dt_txkey_v1','dt_apify_v1','dt_fb_auth_v1'])assert.ok(LOCAL.test(k)&&!synced.includes(k),k);
});
test('minutes and points of two devices add up',()=>{
  const m=act({...days({'2026-12-01':{mins:10,xp:5}}),dt_xp_v1:100},{...days({'2026-12-01':{mins:15,xp:7}}),dt_xp_v1:102},{...days({'2026-12-01':{mins:12,xp:5},'2026-12-02':{mins:3}}),dt_xp_v1:110});
  assert.deepEqual(m.dt_days_v1,{'2026-12-01':{mins:17,xp:7},'2026-12-02':{mins:3}});assert.equal(m.dt_xp_v1,112);
});
test('joining: two separate histories are added',()=>{
  const m=act(null,{...days({'2026-12-01':{mins:10,xp:5}}),dt_xp_v1:50},{...days({'2026-12-01':{mins:4,xp:9}}),dt_xp_v1:70});
  assert.equal(m.dt_days_v1['2026-12-01'].mins,14);assert.equal(m.dt_xp_v1,120);
});
test('joining a device filled from a backup file counts nothing twice',()=>{
  const old={'2026-12-01':{mins:10,xp:20},'2026-12-02':{mins:8,xp:10}};
  const a={...days({...old,'2026-12-03':{mins:20,xp:9},'2026-12-05':{mins:5,xp:5}}),dt_xp_v1:144},b={...days({...old,'2026-12-03':{mins:6,xp:3},'2026-12-04':{mins:7,xp:4},'2026-12-05':{mins:1,xp:2}}),dt_xp_v1:139};
  const m=act(null,a,b);
  assert.equal(m.dt_days_v1['2026-12-01'].mins,10);assert.equal(m.dt_days_v1['2026-12-03'].mins,20);assert.equal(m.dt_days_v1['2026-12-05'].mins,6);
  assert.equal(m.dt_xp_v1,139+11);
  assert.deepEqual(act(null,a,a),act(a,a,a));
});
const W=(id,x={})=>({id,de:id,ar:'x',box:0,due:'2026-12-01',created:1,...x}),words=(...a)=>({dt_words_v1:a});
const wm=(b,l,r)=>mergePart('words',b,l,r).dt_words_v1;
test('a deleted word stays deleted, unless the other device practised it',()=>{
  assert.deepEqual(wm(words(W('a'),W('b')),words(W('b')),words(W('a'),W('b'))).map(x=>x.id),['b']);
  assert.deepEqual(wm(words(W('a'),W('b')),words(W('b')),words(W('a',{box:2}),W('b'))).map(x=>x.id).sort(),['a','b']);
  assert.deepEqual(wm(null,words(W('a')),words(W('b'))).map(x=>x.id),['a','b']);
});
test('both practised a word: the later practice stays, forms are joined',()=>{
  const [w]=wm(words(W('a')),words(W('a',{mem:{last:5},box:1,forms:['x']})),words(W('a',{mem:{last:9},box:3,forms:['y']})));
  assert.equal(w.box,3);assert.deepEqual(w.forms,['x','y']);
});
test('mistakes: latest entry, highest count',()=>{
  const M=(last,count,x)=>({dt_mistakes_v1:[{id:'m',last,count,...x}]});
  const [m]=mergePart('mistakes',null,M(5,4,{mastered:true}),M(9,2,{mastered:false})).dt_mistakes_v1;
  assert.equal(m.last,9);assert.equal(m.count,4);assert.equal(m.mastered,false);
});
test('mistakes: where they happened (docs/ux/MISTAKE_SOURCE_PLAN.md) — units from both sides, from with the newer side, old ones untouched',()=>{
  const M=(last,x)=>({dt_mistakes_v1:[{id:'m',last,count:1,...x}]});
  let [m]=mergePart('mistakes',null,M(5,{from:{u:'a1-7',s:'write',v:'skills',t:5},units:['a1-7']}),M(9,{from:{u:'a2-3',s:'lesson',v:'path',t:9},units:['a2-3']})).dt_mistakes_v1;
  assert.equal(m.from.u,'a2-3');assert.deepEqual(m.units,['a2-3','a1-7']);
  [m]=mergePart('mistakes',null,M(5,{from:{u:'a1-7',v:'skills',t:5},units:['a1-7']}),M(9,{})).dt_mistakes_v1; // the newer side is an older app
  assert.equal(m.from.u,'a1-7');assert.deepEqual(m.units,['a1-7']);
  [m]=mergePart('mistakes',null,M(5,{}),M(9,{})).dt_mistakes_v1; // saved before: nothing is added
  assert.equal('from' in m,false);assert.equal('units' in m,false);
  [m]=mergePart('mistakes',null,M(5,{units:['a','b','c']}),M(9,{units:['d','e','f']})).dt_mistakes_v1;
  assert.deepEqual(m.units,['d','e','f','a','b']);
});
const U=(i,done,complete=false,scores={})=>({id:'A1-'+i,i,done,scores,complete}),path=(lv,...units)=>({level:lv,order:['lesson','test'],units});
test('path: finished on either side is finished, the level comes from the account',()=>{
  const l={dt_profile_v1:{name:'x',level:'A2'},dt_path_v1:{...path('A2'),units:[{id:'A2-0',i:0,done:{lesson:true},scores:{},complete:false}]},dt_paths_v1:{A1:path('A1',U(0,{lesson:true},false,{lesson:70}))}};
  const r={dt_profile_v1:{name:'y',level:'A1'},dt_path_v1:path('A1',U(0,{test:true},true,{lesson:90}),U(1,{}))};
  const m=mergePart('main',null,l,r);
  assert.equal(m.dt_profile_v1.name,'y');assert.equal(m.dt_path_v1.level,'A1');
  assert.deepEqual(m.dt_path_v1.units[0].done,{lesson:true,test:true});assert.equal(m.dt_path_v1.units[0].complete,true);assert.equal(m.dt_path_v1.units[0].scores.lesson,90);
  assert.equal(m.dt_path_v1.units.length,2);assert.equal(m.dt_paths_v1.A2.units[0].done.lesson,true);
});
test('units done: counted once per unit, twice on one day is two',()=>{
  const x=(n,...log)=>({dt_units_done_v1:n,dt_units_log_v1:log});
  let m=mergePart('main',x(1,'d1'),x(2,'d1','d1'),x(2,'d1','d2'));assert.equal(m.dt_units_done_v1,3);assert.deepEqual(m.dt_units_log_v1,['d1','d1','d2']);
  m=mergePart('main',null,x(2,'d1','d2'),x(2,'d1','d2'));assert.equal(m.dt_units_done_v1,2);
});
test('a new empty device takes everything, an empty account loses nothing',()=>{
  const full={...days({'2026-12-01':{mins:3}}),dt_xp_v1:9,dt_scores_v1:[{t:1,skill:'read',score:50}]};
  assert.deepEqual(act(null,{},full),full);assert.deepEqual(act(null,full,{}),full);
});
test('merging again changes nothing, and inputs stay untouched',()=>{
  const b={...days({a:{mins:1}}),dt_xp_v1:1},l={...days({a:{mins:3}}),dt_xp_v1:4},r={...days({a:{mins:2}}),dt_xp_v1:2},copy=JSON.stringify([b,l,r]);
  const m=act(b,l,r);assert.equal(JSON.stringify([b,l,r]),copy);assert.deepEqual(act(m,m,m),m);assert.deepEqual(act(b,l,r),act(b,l,r));
  assert.deepEqual(act(r,l,r).dt_days_v1,l.dt_days_v1);
});
test('settings of one device neither leave nor get overwritten',()=>{
  const p={autoNext:false,voice:'Anna',lang:'de',fb:{apiKey:'k'}};assert.deepEqual(outgoing('dt_prefs_v1',p),{autoNext:false});
  assert.deepEqual(incoming('dt_prefs_v1',{autoNext:true,voice:'z'},p),{autoNext:true,voice:'Anna',lang:'de',fb:{apiKey:'k'}});
});
test('hostile keys do not reach the prototype',()=>{
  const r=JSON.parse('{"dt_lookups_v1":{"__proto__":{"polluted":1}}}');mergePart('words',null,{dt_lookups_v1:{a:{n:1}}},r);assert.equal({}.polluted,undefined);
});
test('a key that vanished is not a deletion, and keys of a newer version survive',()=>{
  const b=words(W('a'));assert.deepEqual(wm(b,{},b).map(x=>x.id),['a']);assert.deepEqual(wm(b,b,{}).map(x=>x.id),['a']);
  assert.deepEqual(mergePart('words',null,{},{dt_future_v9:{x:1}}).dt_future_v9,{x:1});
});

/* ---------- grammar skills (dt_gram_v1) ---------- */
await import('../js/gle-learner.js');
{const GLE=globalThis.GLE,t0=1.8e12,D1=864e5,gm=(b,l,r)=>mergePart('activity',b&&{dt_gram_v1:b},{dt_gram_v1:l},{dt_gram_v1:r}).dt_gram_v1,cl=x=>JSON.parse(JSON.stringify(x)),rec=(s,sk,ok,t,x={})=>{GLE.record(s,{id:x.id||'q'+t,skills:[sk],dim:x.dim||'con',ok,ctx:x.ctx||'a',err:ok?null:'e'},t);return s};
test('grammar skills: answers of both devices add up, each once',()=>{const b=rec(GLE.fresh(),'s',true,t0),l=rec(rec(cl(b),'s',true,t0+D1),'x',true,t0+D1),r=rec(rec(cl(b),'s',false,t0+2*D1),'s',false,t0+2*D1+1),m=gm(b,l,r),s=m.skills.s;
  assert.deepEqual([s.n,s.ok,s.bad],[4,2,2]);assert.equal(s.log.length,4);assert.deepEqual(s.errs,{e:2});assert.equal(s.run,2);assert.equal(s.lastOk,t0+D1);assert.equal(s.rev.due,r.skills.s.rev.due);assert.equal(m.skills.x.n,1);assert.deepEqual(s.ctx.a,[2,4]);
  assert.deepEqual(gm(m,m,m),m);const back=gm(b,r,l).skills.s;assert.deepEqual([back.n,back.log.length,back.rev.due],[4,4,s.rev.due]);assert.deepEqual(back.dim,s.dim)});
test('grammar skills: joining an account counts nothing twice; one side only is kept',()=>{const a=rec(rec(GLE.fresh(),'s',true,t0),'s',true,t0+1);const m=gm(null,cl(a),cl(a));assert.deepEqual(m,a);assert.deepEqual(gm(null,a,undefined),a);assert.deepEqual(gm(null,undefined,a),a)});
test('grammar skills: lessons, skips and seen questions stay; a newer form is never cut down',()=>{const l=GLE.fresh(),r=GLE.fresh();l.lessons.p={done:5,times:1};r.lessons.p={done:9,score:80,best:80,assessed:10,times:1};l.seen.q=3;r.seen.q=7;GLE.skipped(l,'c',['s'],4);GLE.skipped(r,'c',['s','t'],6);const m=gm(null,l,r);
  assert.deepEqual(m.lessons.p,{done:5,times:1,score:80,best:80,assessed:10});assert.equal(m.seen.q,7);assert.deepEqual(m.skips,[{c:'c',k:['s','t'],t:6}]);const n={v:2,skills:{},neu:1};assert.deepEqual(gm(null,l,n),n)});
}
