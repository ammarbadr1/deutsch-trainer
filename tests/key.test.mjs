/* Adding the Gemini key, in a real browser; Google is played by the test. Needs no emulator: node --test key.test.mjs */
import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
import {chromium} from 'playwright-core';
const ROOT=path.resolve(import.meta.dirname,'..'),TYPES={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',webmanifest:'application/json',svg:'image/svg+xml',png:'image/png'};
const OLD='AIza'+'B'.repeat(35),NEW='AQ.Ab8RN6'+'c'.repeat(44),STUDIO='https://aistudio.google.com/apikey';
let srv,url,br;
before(async()=>{
  srv=http.createServer((q,r)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[f.split('.').pop()]||'application/octet-stream'});r.end(fs.readFileSync(f))});
  await new Promise(r=>srv.listen(0,'127.0.0.1',r));url=`http://127.0.0.1:${srv.address().port}/`;
  br=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--no-proxy-server']});
});
after(async()=>{await br?.close();srv?.close()});
/* google: 'ok' | an HTTP status | 'offline' */
async function open({google='ok',clip=null,key}={}){
  const c=await br.newContext({viewport:{width:390,height:844},locale:'ar',permissions:clip?['clipboard-read','clipboard-write']:[]}),g={is:google,asked:0};
  await c.route(u=>!/^127\.0\.0\.1$/.test(new URL(u).hostname),r=>{const u=r.request().url();
    if(u.startsWith(STUDIO))return r.fulfill({contentType:'text/html',body:'<h1>AI Studio</h1>'});
    if(!/generativelanguage/.test(u))return r.abort();g.asked++;if(g.is==='offline')return r.abort();
    return g.is==='ok'?r.fulfill({json:{models:[{name:'models/gemini-flash-latest',supportedGenerationMethods:['generateContent']}]}}):r.fulfill({status:g.is,json:{error:{message:'no'}}})});
  await c.addInitScript(k=>{if(localStorage.getItem('seeded'))return;localStorage.setItem('seeded','1');localStorage.setItem('dt_lang_chosen','true');localStorage.setItem('dt_tours_v1',JSON.stringify({today:1,progress:1,chat:1,settings:1}));
    localStorage.setItem('dt_profile_v1',JSON.stringify({name:'سامي',nameLat:'Sami',goals:['dtz'],needs:[],level:'A1',goalMin:10,gender:'m',other:'',prof:'',planSet:true}));if(k)localStorage.setItem('dt_key',JSON.stringify(k))},key);
  const p=await c.newPage();p.errors=[];p.on('pageerror',e=>p.errors.push(String(e)));await p.goto(url);await p.waitForFunction(()=>window.DT&&DT.acctUI);p.g=g;return p;
}
const saved=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('dt_key')||'""')),hidden=p=>p.waitForFunction(()=>document.querySelector('#keysheet').hidden);
const says=p=>p.locator('#keysheet .keymsg').textContent(),copy=(p,t)=>p.evaluate(t=>navigator.clipboard.writeText(t),t);

test('the key is found in what was copied around it; a part of a key is told apart',async()=>{
  const p=await open(),f=x=>p.evaluate(x=>DT.findKey(x),x);
  for(const k of[OLD,NEW])for(const t of[k,` ${k}\n`,`GEMINI_API_KEY=${k}`,`"${k}"`,`curl "https://x/models?key=${k}"`,`my key ${k} thanks`,`${k.slice(0,20)}\n${k.slice(20)}`])assert.equal(await f(t),k,t);
  for(const t of['','hallo','AIzaSy','...Ab3x',STUDIO])assert.equal(await f(t),'',t);
  await p.evaluate(()=>DT.keySheet());await p.locator('#keysheet summary').click();
  await p.fill('#keysheet input','AIzaSyB');await p.click('#keysheet form button');assert.match(await says(p),/جزء/);
  await p.fill('#keysheet input','hallo');await p.click('#keysheet form button');assert.match(await says(p),/ليس مفتاح/);assert.equal(p.g.asked,0);assert.deepEqual(p.errors,[]);
});
test('one tap: «الصقي المفتاح» checks and saves, and the card in the screen goes',async()=>{
  const p=await open({clip:true});await p.evaluate(()=>DT.show('chat'));await p.locator('#v-chat .needkey .btn').first().click();await copy(p,NEW);
  await p.click('#keysheet .keypaste');await hidden(p);assert.equal(await saved(p),NEW);assert.equal(await p.locator('.needkey').count(),0);assert.deepEqual(p.errors,[]);
});
test('back from Google with the key copied: taken without a tap when the clipboard may be read',async()=>{
  const p=await open({clip:true});await p.evaluate(()=>DT.keySheet());const[s]=await Promise.all([p.context().waitForEvent('page'),p.click('#keysheet .ksteps a')]);
  assert.equal(await p.locator('#keysheet .ksteps .btn:not(.ghost)').textContent(),'الصق المفتاح');await copy(p,NEW);await s.close();await p.bringToFront();await p.evaluate(()=>window.dispatchEvent(new Event('focus')));
  await hidden(p);assert.equal(await saved(p),NEW);assert.deepEqual(p.errors,[]);
});
test('back with something else copied: nothing is said, the paste button waits',async()=>{
  const p=await open({clip:true});await p.evaluate(()=>DT.keySheet());const[s]=await Promise.all([p.context().waitForEvent('page'),p.click('#keysheet .ksteps a')]);
  await copy(p,'private text');await s.close();await p.bringToFront();await p.evaluate(()=>window.dispatchEvent(new Event('focus')));
  await p.locator('#keysheet .keypaste.nudge').waitFor();assert.equal(await says(p),'');assert.equal(await p.inputValue('#keysheet input'),'');assert.equal(p.g.asked,0);
});
test('the app was thrown away meanwhile: the sheet is open again at the paste step, and only then',async()=>{
  const p=await open();await p.evaluate(()=>DT.keySheet());const[s]=await Promise.all([p.context().waitForEvent('page'),p.click('#keysheet .ksteps a')]);await s.close();
  await p.reload();await p.locator('#keysheet .keypaste.nudge').waitFor();assert.equal(await p.locator('#keysheet .ksteps .btn:not(.ghost)').count(),1);
  await p.evaluate(()=>sessionStorage.setItem('dt_key_away',Date.now()-16*60e3));await p.reload();await p.waitForTimeout(800);assert.equal(await p.locator('#keysheet').count(),0);assert.deepEqual(p.errors,[]);
});
test('the clipboard cannot be read: the field opens',async()=>{
  const p=await open();await p.evaluate(()=>{navigator.clipboard.readText=()=>Promise.reject(new Error('no'));DT.keySheet()});await p.click('#keysheet .keypaste');
  assert.ok(await p.locator('#keysheet input').isVisible());assert.match(await says(p),/الحافظة/);
});
test('refused is not kept; busy or offline is not called a wrong key',async()=>{
  for(const[g,k]of[[400,''],[401,''],[403,''],[503,NEW],[429,NEW],['offline',NEW]]){
    const p=await open({google:g,clip:true});await p.evaluate(()=>DT.keySheet());await copy(p,NEW);await p.click('#keysheet .keypaste');
    if(k){await hidden(p);assert.doesNotMatch(await p.locator('#keyStatus').textContent(),/غير صالح/)}else await p.waitForFunction(()=>/Google/.test(document.querySelector('#keysheet .keymsg').textContent));
    assert.equal(await saved(p),k,String(g));assert.deepEqual(p.errors,[]);await p.context().close()}
});
test('settings: the same steps; a refused new key leaves the old one in place',async()=>{
  const p=await open({clip:true,key:OLD});await p.evaluate(()=>DT.show('settings','ai'));p.g.is=400;await copy(p,NEW);await p.click('#v-settings .keypaste');
  await p.waitForFunction(()=>/Google/.test(document.querySelector('#v-settings .keymsg').textContent));assert.equal(await saved(p),OLD);
  p.g.is='ok';await p.click('#v-settings .keypaste');await p.waitForFunction(()=>/متصل/.test(document.querySelector('#keyStatus').textContent)&&document.querySelector('#v-settings .keymsg').textContent==='');assert.equal(await saved(p),NEW);assert.deepEqual(p.errors,[]);
});
