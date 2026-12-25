/* The chat and the call stay inside the lesson (js/talk.js), in a real browser; Gemini is played by the test.
   Needs no emulator: node --test talk.test.mjs */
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
  br=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--no-proxy-server','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
});
after(async()=>{await br?.close();srv?.close()});
/* a page with the lesson of unit 1 open on its card «تحدّث» */
async function lesson({key='AIza'+'B'.repeat(35)}={}){
  const c=await br.newContext({viewport:{width:390,height:844},locale:'ar',serviceWorkers:'block',permissions:['microphone']});
  await c.route(u=>new URL(u).hostname!=='127.0.0.1',r=>r.abort());
  await c.addInitScript(k=>{
    localStorage.setItem('dt_lang_chosen','true');localStorage.setItem('dt_tours_v1',JSON.stringify({today:1,path:1,chat:1,live:1,learnhub:1}));
    localStorage.setItem('dt_profile_v1',JSON.stringify({name:'سامي',nameLat:'Sami',goals:['dtz'],needs:[],level:'B2',goalMin:10,gender:'m',other:'',prof:'',planSet:true}));if(k)localStorage.setItem('dt_key',JSON.stringify(k));
    window.calls=[];
    window.WebSocket=class{constructor(){this.readyState=1;calls.push(this);setTimeout(()=>{this.onopen?.();setTimeout(()=>{this.say({setupComplete:{}});this.say({serverContent:{outputTranscription:{text:'Guten Tag!'}}});this.say({serverContent:{inputTranscription:{text:'Hallo, ich bin da.'}}})},60)},60)}
      say(o){if(this.readyState===1)this.onmessage?.({data:JSON.stringify(o)})}send(){}close(){this.readyState=3;setTimeout(()=>this.onclose?.({reason:''}),0)}};
  },key);
  const p=await c.newPage();p.errors=[];p.on('pageerror',e=>p.errors.push(String(e)));await p.goto(url);await p.waitForFunction(()=>window.DT&&DT.acctUI);
  await p.evaluate(()=>{window.asked=0;const S=DT.S;window.realAsk=DT.ask;
    DT.ask=async()=>{asked++;return{reply_de:'Guten Tag! Worum geht es in Ihrem Vortrag? '+asked,reply_ar:'ما موضوع محاضرتك؟',ideas:[],corrections:[],new_words:[],score:80,summary_ar:'جيد',focus_ar:[],practice:[]}};
    DT.show('path');window.L0=DT.COURSE.B2[0];
    DT.courseView(document.querySelector('#p-area'),L0,{level:'B2',title:'الوحدة 1 — الدرس',back:{text:'رجوع',fn:()=>DT.pathShow()}})});
  await p.evaluate(()=>{const n=[...document.querySelectorAll('#p-area details.lsec')].findIndex(d=>d.dataset.k==='talk');document.querySelectorAll('.fh-bar button')[n].click()});
  await p.waitForSelector('[data-k=talk]:not([hidden])');return p;
}
const talk='#p-area [data-k=talk]',btn=(p,i)=>p.locator(talk+' .acts').first().locator('button').nth(i);
const view=p=>p.evaluate(()=>document.body.dataset.view),shot=async(p,n)=>{if(SHOTS){await p.waitForTimeout(500);await p.screenshot({path:`${SHOTS}/${n}.png`})}};
const back=p=>p.evaluate(()=>history.back());

test('the written chat opens under the task and the lesson stays',async()=>{
  const p=await lesson();await shot(p,'0-before');await btn(p,0).click();
  await p.waitForSelector(talk+' .msg.coach');assert.equal(await view(p),'path');
  assert.equal(await p.locator(talk+' #log .note').count(),1,'only this chat is in the lesson');
  await p.fill('#input','Es geht um die Umwelt.');await p.click('#send');await p.waitForFunction(()=>document.querySelectorAll('#p-area .msg.coach').length===2);
  await shot(p,'1-chat');
  /* another card and back: the chat waits */
  await p.locator('.fc-nav button').first().click();assert.equal(await p.locator(talk).isVisible(),false);
  await p.locator('.fc-nav button').last().click();assert.equal(await p.locator(talk+' .msg.coach').count(),2);
  /* back closes the chat, then opened again it goes on */
  await p.waitForTimeout(200);await back(p);await p.waitForSelector(talk+' .talkin',{state:'hidden'});assert.ok(await p.locator(talk).isVisible());
  assert.equal(await p.locator('#v-chat #log').count(),1);
  await btn(p,0).click();await p.waitForSelector(talk+' .talkin');assert.equal(await p.locator(talk+' .msg.coach').count(),2);assert.equal(await p.evaluate(()=>asked),2);
  /* the end of the chat is shown in the lesson too */
  await p.click('#end');await p.waitForFunction(()=>/ملخّص الجلسة/.test(document.querySelector('#p-area #log')?.textContent));
  /* ✕ twice: the talk, then the lesson; the chat screen is whole again */
  await p.click('.fh-x');await p.waitForSelector(talk+' .talkin',{state:'hidden'});await p.waitForTimeout(300);await p.click('.fh-x');await p.waitForSelector('#p-area .focus-head',{state:'detached'});
  await p.evaluate(()=>DT.show('chat'));
  assert.deepEqual(await p.evaluate(()=>[...document.querySelector('#v-chat').children].map(e=>e.id||e.classList[0])),['subtabs','c-map','setup','opts','log','helpers','howbox','composer','hint']);
  assert.ok(await p.locator('#c-map .sm-stop').first().isVisible());assert.deepEqual(p.errors,[]);
});
test('the call runs in the lesson and ends when its place closes',async()=>{
  const p=await lesson();await btn(p,1).click();
  await p.waitForSelector(talk+' .callbtn.on');await p.waitForSelector(talk+' .msg.me');assert.equal(await view(p),'path');await shot(p,'2-call');
  await p.locator('.fc-nav button').first().click();await p.waitForFunction(()=>calls[0].readyState===3);
  await p.locator('.fc-nav button').last().click();await p.waitForFunction(()=>/التصحيح في الأسفل/.test(document.querySelector('#p-area #l-state')?.textContent));await shot(p,'3-call-done');
  await p.click('#l-call');await p.waitForSelector('.callbtn.on');
  /* the other button: the call ends, the chat takes its place */
  await btn(p,0).click();await p.waitForSelector(talk+' #log .msg.coach');assert.equal(await p.evaluate(()=>calls[1].readyState),3);
  assert.equal(await p.locator('#v-live #l-log').count(),1);assert.deepEqual(p.errors,[]);
});
test('closed while it connects: no call begins behind her back',async()=>{
  const p=await lesson();await btn(p,1).click();await p.waitForSelector(talk+' .call');await p.evaluate(()=>DT.back());await p.waitForTimeout(600);
  assert.equal(await p.evaluate(()=>calls.filter(c=>c.readyState===1).length),0);assert.equal(await p.locator('.callbtn.on').count(),0);
  assert.equal(await p.locator('#l-call').isDisabled(),false);assert.ok(await p.locator(talk).isVisible());assert.deepEqual(p.errors,[]);
});
test('the lesson is replaced or left for the chat screen: nothing is lost',async()=>{
  const p=await lesson();await btn(p,0).click();await p.waitForSelector(talk+' .msg.coach');
  await p.evaluate(()=>DT.show('chat'));assert.ok(await p.locator('#v-chat .msg.coach').isVisible());
  await p.evaluate(()=>DT.show('path'));
  const q=await lesson();await btn(q,0).click();await q.waitForSelector(talk+' .msg.coach');
  await q.evaluate(()=>document.querySelector('#p-area').replaceChildren());await q.waitForTimeout(50);assert.equal(await q.locator('#v-chat #composer').count(),1);
  assert.deepEqual([...p.errors,...q.errors],[]);
});
test('without a key the card for it appears at the task, not in another screen',async()=>{
  const p=await lesson({key:''});await btn(p,0).click();await p.waitForSelector(talk+' .needkey');assert.equal(await view(p),'path');await shot(p,'4-nokey');assert.deepEqual(p.errors,[]);
});
test('a lesson from her own content: the talk stays in it too',async()=>{
  const p=await lesson();
  await p.evaluate(()=>{const l={id:'x1',type:'text',title:'Test',level:'B2',done:{},t:Date.now(),lesson:{title_ar:'درس',title_de:'Test',adapted_text_de:'Das ist ein Text.',vocab:[{de:'der Text',ar:'النص'}],discussion_de:['Was denken Sie?'],questions:[],exercises:[]}};
    localStorage.setItem(DT.SK('dt_lessons_v1'),JSON.stringify([l]));document.querySelector('#p-area').replaceChildren();DT.learnOpen('x1')});
  const box='#v-learn [data-k=talk]';await p.locator(box+' > summary').click();await p.locator(box+' .acts button').first().click();
  await p.waitForSelector(box+' .msg.coach');assert.equal(await view(p),'learn');await shot(p,'5-learn');
  await p.waitForTimeout(200);await back(p);await p.waitForSelector(box+' .talkin',{state:'hidden'});assert.ok(await p.locator(box).isVisible());assert.deepEqual(p.errors,[]);
});
