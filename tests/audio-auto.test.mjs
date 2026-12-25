/* The job that makes recordings by itself (tools/audio-auto.mjs), with a real browser and a real git branch; Gemini is played by the test.
   node --test audio-auto.test.mjs */
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {execFileSync} from 'node:child_process';
import {chromium} from 'playwright-core';import {run,isDue} from '../tools/audio-auto.mjs';
const KEY='AIza'+'S'.repeat(35);
const pcm=s=>{const n=Math.round(s*24000),b=Buffer.alloc(n*2);for(let i=0;i<n;i++)b.writeInt16LE(Math.round(9000*Math.sin(i/12)),i*2);return b.toString('base64')};
function repo(files){
  const d=fs.mkdtempSync(path.join(os.tmpdir(),'aa-')),bare=path.join(d,'r.git'),w=path.join(d,'w'),git=(cwd,...a)=>execFileSync('git',a,{cwd,encoding:'utf8',maxBuffer:1<<28,stdio:['ignore','pipe','pipe']});
  execFileSync('git',['init','-q','--bare',bare]);execFileSync('git',['init','-q',w]);git(w,'config','user.name','t');git(w,'config','user.email','t@t');git(w,'checkout','-q','-b','audio-pending');
  const put=(files,m='x')=>{for(const[f,c]of Object.entries(files))fs.writeFileSync(path.join(w,f),JSON.stringify(c));git(w,'add','-A');git(w,'commit','-qm',m);git(w,'push','-q',bare,'HEAD:audio-pending')};put(files);
  return{bare,put,pull:()=>{git(w,'fetch','-q',bare,'audio-pending');git(w,'reset','-q','--hard','FETCH_HEAD')},show:f=>JSON.parse(git(bare,'show','audio-pending:'+f)),files:()=>git(bare,'ls-tree','-r','--name-only','audio-pending').trim().split('\n'),commits:()=>+git(bare,'rev-list','--count','audio-pending')};
}
test('it works through the missing texts until the daily limit, publishes nothing and makes nothing twice',{timeout:170e3},async()=>{
  const T0=Date.now(),plan={git:true,every:24,at:'09:15',tz:'Europe/Berlin',kinds:['read'],saved:T0-3e3,runNow:T0-1e3};
  const r=repo({'auto.json':plan});let calls=[],allow=2;const lines=[];
  const go=(more={})=>run({remote:r.bare,keys:[KEY],minutes:2,chromium,chrome:process.env.CHROME||'/usr/bin/google-chrome',poll:500,log:t=>lines.push(t),route:c=>c.route(u=>new URL(u).hostname!=='127.0.0.1',async q=>{const u=q.request().url();
    if(!/generativelanguage/.test(u))return q.abort();if(/models\?/.test(u))return q.fulfill({json:{models:[{name:'models/gemini-3.8-flash-tts'}]}});
    if(allow--<=0)return q.fulfill({status:429,json:{error:{message:'Quota exceeded: requests per day'}}});
    calls.push(JSON.parse(q.request().postData()).contents[0].parts.map(p=>p.text).join(' '));return q.fulfill({json:{candidates:[{content:{parts:[{inlineData:{mimeType:'audio/L16;rate=24000',data:pcm(6)}}]}}]}})}),...more});
  const a=await go();assert.equal(a.made,2);assert.match(a.end,/لم يبقَ نموذج/);assert.ok(a.left>100);
  const ix=r.show('index.json'),ids=Object.keys(ix.clips);assert.equal(ids.length,2);for(const id of ids){const c=ix.clips[id];assert.ok(c.text&&c.key&&c.model==='gemini-3.8-flash-tts'&&/-read\.mp3$/.test(c.file));assert.ok(r.files().includes(c.path))}
  assert.deepEqual(r.show('auto.json'),plan);assert.equal(r.commits(),1);assert.ok(!JSON.stringify([ix,r.show('state.json'),lines]).includes('SSSS'));
  /* not due any more, until asked again. One is thrown away by the studio: it alone is made again; the next text is held by a device */
  assert.equal(await go(),null);assert.equal(isDue(plan,r.show('state.json')),false);
  const[first]=calls;r.pull();r.put({'auto.json':{...plan,runNow:Date.now()},'device-abc.json':{at:new Date().toISOString(),have:{[ids[1]]:ix.clips[ids[1]].text},gone:{[ids[0]]:ix.clips[ids[0]].made}}});
  calls=[];allow=1;const b=await go();assert.equal(b.made,1);assert.equal(calls[0],first);const ix2=r.show('index.json');assert.deepEqual(Object.keys(ix2.clips).sort(),ids.sort());assert.ok(ix2.clips[ids[0]].made>=ix.clips[ids[0]].made);assert.ok(r.files().includes('device-abc.json'));
  /* without a key it says so and does not try every hour */
  r.pull();r.put({'auto.json':{...plan,runNow:Date.now()}});assert.equal((await go({keys:[]})).end,'no_key');assert.equal(await go(),null);assert.equal(Object.keys(r.show('index.json').clips).length,2);
});
