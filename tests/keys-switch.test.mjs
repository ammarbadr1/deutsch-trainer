/* Developer tools: several Gemini keys, the next one is asked when one has reached its limit. Google is played by the test: node --test keys-switch.test.mjs */
import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
import {chromium} from 'playwright-core';
const ROOT=path.resolve(import.meta.dirname,'..'),TYPES={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',webmanifest:'application/json',svg:'image/svg+xml',png:'image/png',woff2:'font/woff2'};
const K=['A','B','C'].map(x=>'AIza'+x.repeat(35)),DAY={error:{message:'You exceeded your current quota',details:[{violations:[{quotaId:'GenerateRequestsPerDayPerProjectPerModel-FreeTier'}]}]}},MIN={error:{message:'quota',details:[{violations:[{quotaId:'GenerateRequestsPerMinutePerProjectPerModel-FreeTier'}]},{retryDelay:'2s'}]}};
let srv,url,br;
before(async()=>{
  srv=http.createServer((q,r)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[f.split('.').pop()]||'application/octet-stream'});r.end(fs.readFileSync(f))});
  await new Promise(r=>srv.listen(0,'127.0.0.1',r));url=`http://127.0.0.1:${srv.address().port}/`;
  br=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--no-proxy-server','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
});
after(async()=>{await br?.close();srv?.close()});
async function open({dev=true,extra=[K[1],K[2]],limit={}}={}){
  const c=await br.newContext({viewport:{width:390,height:844},locale:'ar',serviceWorkers:'block'}),g={limit,asked:[],calls:[]};
  await c.route(u=>!/^127\.0\.0\.1$/.test(new URL(u).hostname),r=>{const u=new URL(r.request().url());if(!/generativelanguage/.test(u.hostname))return r.abort();
    const k=u.searchParams.get('key');if(/models$/.test(u.pathname))return r.fulfill(g.refuse?{status:400,json:{error:{message:'API key not valid'}}}:{json:{models:[{name:'models/gemini-flash-latest',supportedGenerationMethods:['generateContent']}]}});
    g.asked.push(k[4]);const l=g.limit[k];if(l)return r.fulfill(l.status?{status:l.status,json:{error:{message:'API key not valid'}}}:{status:429,json:l});
    return r.fulfill({json:{candidates:[{content:{parts:[{text:'{"ok":1}'}]}}]}})});
  await c.routeWebSocket(/generativelanguage/,ws=>{const k=new URL(ws.url()).searchParams.get('key');g.calls.push(k[4]);
    ws.onMessage(()=>g.limit[k]?ws.close({code:1011,reason:'You exceeded your current quota'}):ws.send('{"setupComplete":{}}'))});
  await c.addInitScript(([k,x,dev])=>{if(localStorage.getItem('seeded'))return;localStorage.setItem('seeded','1');localStorage.setItem('dt_lang_chosen','true');localStorage.setItem('dt_tours_v1',JSON.stringify({today:1,progress:1,chat:1,settings:1,live:1}));
    localStorage.setItem('dt_profile_v1',JSON.stringify({name:'سامي',nameLat:'Sami',goals:['dtz'],needs:[],level:'A1',goalMin:10,gender:'m',other:'',prof:'',planSet:true}));localStorage.setItem('dt_key',JSON.stringify(k));localStorage.setItem('dt_keys_v1',JSON.stringify(x));if(dev)localStorage.setItem('dt_dev_v1','1')},[K[0],extra,dev]);
  const p=await c.newPage();p.errors=[];p.on('pageerror',e=>p.errors.push(String(e)));await p.goto(url);await p.waitForFunction(()=>window.DT&&DT.acctUI&&DT.keysCard);p.g=g;return p;
}
const ask=p=>p.evaluate(()=>DT.ask('x').then(()=>'ok',e=>e.code)),order=p=>p.g.asked.splice(0).join('');

test('a key at its daily limit is left alone and the next one answers',async()=>{
  const p=await open({limit:{[K[0]]:DAY}});assert.equal(await ask(p),'ok');assert.equal(order(p),'AB');
  assert.match(await p.locator('#toast').textContent(),/2 من 3/);
  assert.equal(await ask(p),'ok');assert.equal(order(p),'B');assert.deepEqual(p.errors,[]);
});
test('a limit per minute is over after its wait: the first key is asked again',async()=>{
  const p=await open({limit:{[K[0]]:MIN}});assert.equal(await ask(p),'ok');assert.equal(order(p),'AB');p.g.limit={};
  await p.waitForTimeout(3300);assert.equal(await ask(p),'ok');assert.equal(order(p),'A');
});
test('all keys at their limit: the limit message, and the key free soonest is the one asked next',async()=>{
  const p=await open({limit:{[K[0]]:DAY,[K[1]]:MIN,[K[2]]:DAY}});assert.equal(await ask(p),'rate_limited');assert.equal(order(p),'ABC');
  assert.equal(await ask(p),'rate_limited');assert.equal(order(p),'B');
});
test('an extra key that was deleted at Google is passed over',async()=>{
  const p=await open({limit:{[K[0]]:DAY,[K[1]]:{status:400}}});assert.equal(await ask(p),'ok');assert.equal(order(p),'ABC');
});
test('without the developer tools, or with one key, only the learner’s key is used',async()=>{
  for(const o of[{dev:false},{extra:[]}]){const p=await open({...o,limit:{[K[0]]:DAY}});assert.equal(await ask(p),'rate_limited');assert.equal(order(p),'A');
    if(o.dev===false)assert.equal(await p.locator('#keysCard').isVisible(),false);await p.context().close()}
});
test('a file is read with the key that uploaded it',async()=>{
  const p=await open();await p.evaluate(k=>DT.fileKey.set('files/x',k),K[2]);
  await p.evaluate(()=>DT.ask('x',{parts:[{fileData:{fileUri:'files/x',mimeType:'application/pdf'}}]}));assert.equal(order(p),'C');
});
test('the call dials again with the next key',async()=>{
  const p=await open({limit:{[K[0]]:DAY}});await p.evaluate(()=>DT.show('live'));
  await p.locator('#l-map .sm-stop[data-id=frei]').focus();await p.keyboard.press('Enter');await p.click('.mapsheet .sm-go'); // a call begins at a person on the map (js/talkmap.js)
  await p.waitForFunction(()=>document.querySelector('#l-call').classList.contains('on'));assert.equal(p.g.calls.join(''),'AB');assert.ok(await p.locator('#l-call').isVisible());assert.deepEqual(p.errors,[]);
});
test('settings: add, refuse, delete',async()=>{
  const p=await open({extra:[]});await p.evaluate(()=>DT.show('settings','adv'));const c=p.locator('#keysCard'),saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('dt_keys_v1')));
  const add=async k=>{await c.locator('input').fill(k);await c.locator('form button').click()};
  await add('hallo');assert.match(await c.innerText(),/ليس مفتاح/);
  await add(K[0]);assert.match(await c.innerText(),/مضاف من قبل/);
  p.g.refuse=true;await add(K[1]);await c.getByText('لم يقبل Google').waitFor();assert.deepEqual(await saved(),[]);
  p.g.refuse=false;await add(K[1]);await c.locator('li').nth(1).waitFor();assert.deepEqual(await saved(),[K[1]]);
  p.g.limit={[K[0]]:DAY};await ask(p);await c.getByText('بلغ الحد').waitFor();
  await p.waitForTimeout(3500);await c.scrollIntoViewIfNeeded();await c.screenshot({path:process.env.SHOT||'/tmp/keys.png'});
  await c.locator('li button').click();assert.deepEqual(await saved(),[]);assert.deepEqual(p.errors,[]);
});
