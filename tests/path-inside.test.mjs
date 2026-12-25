/* Every step of a path unit stays on «مساري» (js/over.js D.stepIn), and «مهارات» starts at the level of the path (Ammar, 2026-12-24),
   in a real browser; Gemini is played by the test. Needs no emulator: node --test path-inside.test.mjs */
import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
import {chromium} from 'playwright-core';
const ROOT=path.resolve(import.meta.dirname,'..'),TYPES={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',webmanifest:'application/json',svg:'image/svg+xml',png:'image/png'};
const SHOTS=process.env.SHOTS;
let srv,url,br;
before(async()=>{
  srv=http.createServer((q,r)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[f.split('.').pop()]||'application/octet-stream'});r.end(fs.readFileSync(f))});
  await new Promise(r=>srv.listen(0,'127.0.0.1',r));url=`http://127.0.0.1:${srv.address().port}/`;
  br=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--no-proxy-server']});
});
after(async()=>{await br?.close();srv?.close()});
async function open({skillLv={},level='B1',key='AIza'+'B'.repeat(35)}={}){
  const c=await br.newContext({viewport:{width:390,height:844},locale:'ar',serviceWorkers:'block'});
  await c.route(u=>new URL(u).hostname!=='127.0.0.1',r=>r.abort());
  await c.addInitScript(([k,skillLv,level])=>{if(localStorage.getItem('dt_lang_chosen'))return;
    localStorage.setItem('dt_lang_chosen','true');localStorage.setItem('dt_tours_v1',JSON.stringify({today:1,path:1,chat:1,live:1,learnhub:1,skills:1,genus:1}));
    localStorage.setItem('dt_profile_v1',JSON.stringify({name:'سامي',nameLat:'Sami',goals:['dtz'],needs:[],level,skillLv,goalMin:10,gender:'m',other:'',prof:'',planSet:true}));if(k)localStorage.setItem('dt_key',JSON.stringify(k))},[key,skillLv,level]);
  const p=await c.newPage();p.errors=[];p.on('pageerror',e=>p.errors.push(String(e)));await p.goto(url);await p.waitForFunction(()=>window.DT&&DT.acctUI);
  await p.evaluate(()=>{DT.ask=async()=>({reply_de:'Guten Tag! Wie geht es Ihnen?',reply_ar:'مرحبا',ideas:[],corrections:[],new_words:[],score:80,criteria:[],tips_ar:[],corrected_text:'ok',model_answer:'ok',summary_ar:'جيد',focus_ar:[],practice:[]});DT.savePrefs({shareMine:false});DT.show('path')});
  return p;
}
const step=(p,t)=>p.locator('#p-units .unit.cur .stepsrow').first().locator('.step',{hasText:t}).click();
const shot=async(p,n)=>{if(SHOTS){await p.waitForTimeout(500);await p.screenshot({path:`${SHOTS}/${n}.png`})}};
/* on the path, with the header of a lesson, nothing of the other screen around it */
const inside=async(p,sel)=>{await p.waitForSelector('#p-area .stepin '+sel);
  assert.deepEqual(await p.evaluate(()=>[document.body.dataset.view,document.body.dataset.focus,!!document.querySelector('#v-skills').offsetParent]),['path','lesson',false])};
const back=async p=>{await p.waitForTimeout(200);await p.evaluate(()=>history.back());await p.waitForFunction(()=>!document.querySelector('.stepin')&&document.querySelector('#p-units .unit.cur').offsetParent&&document.body.dataset.view==='path')};
/* the parts are at home again */
const home=p=>p.evaluate(()=>[!!document.querySelector('#v-skills #s-area'),!!document.querySelector('#v-chat #log'),!!document.querySelector('#v-genus #gn-area')]).then(x=>assert.deepEqual(x,[true,true,true]));
const answerAll=async p=>{for(let i=0;i<30;i++){if(await p.locator('.stepin .result').count())return;
  await p.evaluate(()=>{const q=[...document.querySelectorAll('.stepin .qflow .q')].find(x=>x.offsetParent);const b=q&&[...q.querySelectorAll('.opt:not([disabled])')];if(b&&b.length)b[0].click()});await p.waitForTimeout(250);
  await p.evaluate(()=>{const n=[...document.querySelectorAll('.stepin button')].find(b=>b.offsetParent&&/^(التالي|النتيجة)/.test(b.textContent));n&&n.click()})}};

for(const [t,sel] of [['استماع','.player'],['قراءة','.text.de'],['كتابة','textarea'],['محادثة','#log .msg, #log .bub, #log > *'],['جنس','.gn-card']])
test(`${t}: opens on the path, back leads to the units`,async()=>{
  const p=await open();await step(p,t);await inside(p,sel);await shot(p,'in-'+sel.replace(/\W/g,''));await back(p);await home(p);assert.deepEqual(p.errors,[]);
});
test('the header button leads back too, and the step can be opened again',async()=>{
  const p=await open();for(let i=0;i<2;i++){await step(p,'قراءة');await inside(p,'.text.de');await p.waitForTimeout(200);await p.click('.focus-head .fh-x');await p.waitForFunction(()=>!document.querySelector('.stepin'));await home(p)}
  await p.evaluate(()=>DT.show('skills'));assert.ok(await p.locator('#s-map .sm-town').isVisible());assert.deepEqual(p.errors,[]);
});
test('a finished reading counts for the unit; the next step opens on the path; another exercise stays there',async()=>{
  const p=await open();await step(p,'قراءة');await inside(p,'.opt');
  await p.evaluate(()=>{window.S0=DT.S.scores.length});await answerAll(p);await p.waitForSelector('.stepin .result');await shot(p,'read-done');
  const sc=await p.evaluate(()=>DT.S.scores[DT.S.scores.length-1]);assert.equal(sc.skill,'read');assert.equal(sc.lvl,'B1');
  const ok=await p.evaluate(()=>!!DT.loadPath().units[0].done.read);assert.equal(ok,sc.score>=50);
  if(!ok)await p.evaluate(()=>DT.completeStep(DT.loadPath().units[0].id,'read',90));
  await p.waitForSelector('.flowbar');await shot(p,'read-next');
  await p.locator('.flowbar .fb-x').click();await p.locator('.stepin .result button',{hasText:'تمرين إضافي'}).click();await inside(p,'.opt:not([disabled])');
  await p.evaluate(()=>DT.completeStep(DT.loadPath().units[0].id,'read',90));await p.locator('.flowbar .btn').click();
  await p.waitForFunction(()=>document.body.dataset.view==='path'&&document.body.dataset.focus==='lesson');assert.deepEqual(p.errors,[]);
});
test('a pause: the exercise goes on inside its unit',async()=>{
  const p=await open();await step(p,'استماع');await inside(p,'.opt');await p.locator('.stepin .restbtn').first().click();await p.locator('.restsheet .btn.ghost').click();
  await p.waitForFunction(()=>document.body.dataset.view==='today');await p.locator('.t-rest .rs').first().click();await inside(p,'.player');assert.deepEqual(p.errors,[]);
});
test('she looks at another screen and comes back to the open step; the screen that owns the parts gets them',async()=>{
  const p=await open();await step(p,'كتابة');await inside(p,'textarea');await p.fill('.stepin textarea','Hallo');
  await p.evaluate(()=>DT.show('today'));await p.locator('#backpill .bp-go').click();await inside(p,'textarea');assert.equal(await p.inputValue('.stepin textarea'),'Hallo');
  await p.evaluate(()=>DT.show('skills'));await home(p);assert.ok(await p.locator('#s-map .sm-town').isVisible());
  await p.evaluate(()=>DT.show('path'));assert.ok(await p.locator('#p-units .unit.cur').isVisible());assert.deepEqual(p.errors,[]);
});
test('the unit’s conversation: a new start is still the unit’s, 8 sentences complete the step; the chat lesson can take the chat',async()=>{
  const p=await open();await step(p,'محادثة');await inside(p,'#log > *');await p.waitForFunction(()=>!document.querySelector('#input').disabled);
  await p.click('.stepin #start');await p.waitForFunction(()=>!document.querySelector('#input').disabled);
  assert.equal(await p.evaluate(()=>DT.CTX.step),'chat');await p.evaluate(()=>{for(let i=0;i<8;i++)DT.onChatSentence(true)});
  assert.equal(await p.evaluate(()=>!!DT.loadPath().units[0].done.chat),true);
  await p.evaluate(()=>DT.show('chat'));await home(p);assert.ok(await p.locator('#v-chat #composer').isVisible());
  assert.deepEqual(await p.evaluate(()=>[...document.querySelector('#v-chat').children].map(e=>e.id||e.className).filter(x=>!/tour|needkey|lvline|focus-head/.test(x)).slice(0,4)),['subtabs chatmode','c-map','setup','opts']);assert.deepEqual(p.errors,[]);
});
test('«مهارات» starts at the level of the path in each skill, whatever the results say; another choice does not stay',async()=>{
  const p=await open({level:'B1',skillLv:{listen:'A2',read:'B2',write:'B1',speak:'B1'}});
  for(const s of['listen','read','write']){await p.evaluate(s=>DT.show('skills',s),s);assert.equal(await p.inputValue('#s-level'),'B1',s)}
  await p.evaluate(()=>DT.show('skills','read'));await p.waitForTimeout(50);assert.match(await p.locator('#v-skills .lvline .hint').textContent(),/B2/);await shot(p,'skills-level');
  await p.evaluate(()=>{const x=document.querySelector('#s-level');x.value='A1';x.dispatchEvent(new Event('change'));DT.show('today');DT.show('skills')});assert.equal(await p.inputValue('#s-level'),'B1');assert.deepEqual(p.errors,[]);
});
test('without a key the shipped steps still open on the path',async()=>{
  const p=await open({key:''});await step(p,'استماع');await inside(p,'.player');await back(p);assert.deepEqual(p.errors,[]);
});
