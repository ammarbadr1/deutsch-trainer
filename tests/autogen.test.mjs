/* the rules of the automatic recordings (js/autogen.js): node --test autogen.test.mjs */
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
const box={module:{exports:{}},Intl,Date};vm.runInNewContext(fs.readFileSync(new URL('../js/autogen.js',import.meta.url),'utf8'),box);const A=box.module.exports;
const T=s=>Date.parse(s),plan=x=>({every:24,at:'09:15',tz:'Europe/Berlin',...x}),iso=t=>new Date(t).toISOString(),same=(a,b)=>assert.deepEqual(JSON.parse(JSON.stringify(a)),b);
test('the time is the one of the plan’s owner, in winter and in summer',()=>{
  assert.equal(iso(A.slotAfter(plan(),T('2026-12-25T01:00Z'))),'2026-12-25T08:15:00.000Z');assert.equal(iso(A.slotAfter(plan(),T('2026-07-01T01:00Z'))),'2026-07-01T07:15:00.000Z');
  assert.equal(iso(A.slotBefore(plan(),T('2026-12-25T01:00Z'))),'2026-12-24T08:15:00.000Z');
  assert.equal(iso(A.slotAfter(plan({at:'00:30'}),T('2026-12-24T23:00Z'))),'2026-12-24T23:30:00.000Z');
});
test('every six hours',()=>{same(A.slots(plan({every:6}),T('2026-12-25T01:00Z')).filter(t=>t>T('2026-12-25T00:00Z')).slice(0,3).map(iso),['2026-12-25T02:15:00.000Z','2026-12-25T08:15:00.000Z','2026-12-25T14:15:00.000Z'])});
test('it runs once for each time, late rather than never, and not at once after saving',()=>{
  const p=plan({saved:T('2026-12-25T12:00Z')});assert.equal(A.due(p,0,T('2026-12-25T13:00Z')),false);assert.equal(A.due(p,0,T('2026-12-26T08:14Z')),false);assert.equal(A.due(p,0,T('2026-12-26T09:50Z')),true);
  assert.equal(A.due(p,T('2026-12-26T09:51Z'),T('2026-12-26T10:50Z')),false);assert.equal(A.due(p,T('2026-12-26T09:51Z'),T('2026-12-27T08:20Z')),true);
  const r={...p,runNow:T('2026-12-25T12:30Z')};assert.equal(A.due(r,0,T('2026-12-25T13:00Z')),true);assert.equal(A.due(r,T('2026-12-25T13:00Z'),T('2026-12-25T14:00Z')),false);
});
const M1='2026-12-25T08:20:00.000Z',M2='2026-12-26T08:20:00.000Z',NOW=T('2026-12-27T00:00Z');
test('a text that waits, or that a device holds, is not made again',()=>{
  const ix={clips:{a:{text:'1',made:M1}},raws:{'raw:b':{ids:['b','c'],texts:['2','3'],made:M1}}};
  same(A.taken(ix,[{at:M2,have:{d:'4'}},{at:'2026-11-01T00:00:00Z',have:{e:'5'}}],NOW),{a:'1',b:'2',c:'3',d:'4'});
});
test('what is published, thrown away or out of date stops waiting; a newer recording stays',()=>{
  const ix={clips:{pub:{text:'1',made:M1},gone:{text:'2',made:M1},again:{text:'3',made:M2},old:{text:'4',made:M1},stay:{text:'5',made:M1},better:{text:'6',made:M2}},raws:{'raw:x':{ids:['pub','stay'],texts:['1','5'],made:M1},'raw:y':{ids:['pub'],texts:['1'],made:M1}}};
  const out=A.prune(ix,{pub:{text:'1',made:M2,key:'k'},better:{text:'6',made:M1,key:'k'}},[{gone:{gone:M1,again:M1}}],{pub:'1',gone:'2',again:'3',old:'NEW',stay:'5',better:'6'});
  same(Object.keys(out.clips),['again','stay','better']);same(Object.keys(out.raws),['raw:x']);
});
