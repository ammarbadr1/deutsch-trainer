/* «تكلّم» as a map of people (js/talkmap.js, Ammar 2026-12-24) in a real browser; Gemini is played by the test. node --test talkmap.test.mjs */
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
async function open({view='chat',level='A2',skillLv={},key='AIza'+'B'.repeat(35),lang='',ls={},width=390,scheme='light',gender='m'}={}){
  const c=await br.newContext({viewport:{width,height:844},deviceScaleFactor:SHOTS?2:1,colorScheme:scheme,locale:'ar',serviceWorkers:'block',permissions:['microphone']});
  await c.route(u=>new URL(u).hostname!=='127.0.0.1',r=>r.abort());
  await c.addInitScript(([key,level,skillLv,lang,ls,gender])=>{
    window.calls=[];window.sent=[];
    window.WebSocket=class{constructor(){this.readyState=1;calls.push(this);setTimeout(()=>{this.onopen?.();setTimeout(()=>{this.say({setupComplete:{}});for(let i=0;i<3;i++){this.say({serverContent:{outputTranscription:{text:'Guten Tag!'}}});this.say({serverContent:{inputTranscription:{text:'Hallo.'}}})}},60)},60)}
      say(o){if(this.readyState===1)this.onmessage?.({data:JSON.stringify(o)})}send(x){sent.push(x)}close(){this.readyState=3;setTimeout(()=>this.onclose?.({reason:''}),0)}};
    if(localStorage.getItem('dt_lang_chosen'))return;
    localStorage.setItem('dt_lang_chosen','true');localStorage.setItem('dt_tours_v1',JSON.stringify({today:1,path:1,chat:1,live:1,learnhub:1}));if(lang)localStorage.setItem('dt_prefs_v1',JSON.stringify({lang}));
    localStorage.setItem('dt_profile_v1',JSON.stringify({name:'سامي',nameLat:'Sami',goals:['dtz'],needs:[],level,skillLv,goalMin:10,gender,other:'',prof:'',planSet:true}));if(key)localStorage.setItem('dt_key',JSON.stringify(key));
    for(const k in ls)localStorage.setItem(k,JSON.stringify(ls[k]))},[key,level,skillLv,lang,ls,gender]);
  const p=await c.newPage();p.errors=[];p.on('pageerror',e=>p.errors.push(String(e)));await p.goto(url);await p.waitForFunction(()=>window.DT&&DT.acctUI);
  await p.evaluate(v=>{window.prompts=[];DT.ask=async q=>{prompts.push(q);return{reply_de:'Guten Tag! Was fehlt Ihnen?',reply_ar:'مرحبا',ideas:[],corrections:[],new_words:[],score:80,summary_ar:'جيد',focus_ar:[],practice:[]}};DT.show(v)},view);
  await p.waitForSelector(`#${view==='chat'?'c':'l'}-map .sm-stop`);await p.waitForTimeout(100);return p;
}
const map=v=>v==='live'?'#l-map':'#c-map';
const tap=(p,id,v='chat')=>p.evaluate(([m,id])=>document.querySelector(`${m} .sm-stop[data-id="${id}"]`).dispatchEvent(new MouseEvent('click',{bubbles:true})),[map(v),id]);
const aim=(p,v='chat')=>p.evaluate(m=>document.querySelector(m+' .sm-halo').parentNode.dataset.id,map(v));
const say=async(p,n)=>{for(let i=0;i<n;i++){const k=await p.locator('#log .msg.coach').count();await p.fill('#input','Ich habe Kopfschmerzen.');await p.click('#send');await p.waitForFunction(k=>document.querySelectorAll('#log .msg.coach').length>k,k)}};
const back=p=>p.evaluate(()=>history.back());
const shot=async(p,n)=>{if(SHOTS){await p.waitForTimeout(500);await p.screenshot({path:`${SHOTS}/${n}.png`})}};
const talk=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('dt_talk_v1')));

test('one person for every topic, on both maps; no menu on display; everybody opens at every level',async()=>{
  const p=await open(),q=await open({view:'live'}),topics=await p.evaluate(()=>Object.keys(DT.TOPICS).sort());
  const ids=(p,v)=>p.evaluate(m=>[...document.querySelectorAll(m+' .sm-stop')].map(e=>e.dataset.id),map(v));
  assert.deepEqual((await ids(p,'chat')).sort(),topics);assert.deepEqual((await ids(q,'live')).sort(),[...topics,'exam'].sort());
  for(const s of['#topic','#level','#start'])assert.equal(await p.locator(s).isVisible(),false,s);for(const s of['#l-topic','#l-level','#l-call'])assert.equal(await q.locator(s).isVisible(),false,s);
  for(const l of['A1','C2']){await p.click('#c-map .sm-lv');await p.locator('.sm-lvb',{hasText:l}).click();assert.equal(await p.locator('#c-map .sm-lv .sm-de').textContent(),l);
    for(const id of topics){await tap(p,id);assert.ok(await p.locator('.mapsheet .sm-go').isVisible(),id);await p.locator('.mapsheet .sheet-top .mini').click()}}
  await shot(q,'live');assert.deepEqual([...p.errors,...q.errors],[]);
});
test('a chat: starts, lights the house after 5 sentences, ends, back to the map at the next person',async()=>{
  const p=await open();await shot(p,'chat');const id=await aim(p);assert.equal(id,'arzt');await tap(p,id);await shot(p,'sheet');await p.click('.mapsheet .sm-go');
  await p.waitForSelector('#v-chat .msg.coach');assert.equal(await p.locator('#c-map').isVisible(),false);assert.equal(await p.locator('#v-chat .focus-head').count(),1);assert.equal(await p.locator('#v-chat .chatmode').isVisible(),false);
  assert.match(await p.evaluate(()=>prompts[0]),/Du heißt Dr\. Weber\. Deine ersten Worte sind: „Guten Tag! Was fehlt Ihnen\?“/);
  await say(p,4);assert.ok(!(await talk(p))['chat|A2|arzt']);await say(p,1);assert.equal((await talk(p))['chat|A2|arzt'],1);await shot(p,'talking');
  await p.click('#end');await p.locator('.tm-next .btn').click();await p.waitForSelector('#c-map .sm-stop',{state:'visible'});
  assert.equal(await p.locator('#c-map .tm-ok').count(),1);assert.equal(await aim(p),'apotheke');assert.equal(await p.locator('.focus-head').count(),0);await p.waitForTimeout(300);
  /* the call map has its own ticks */
  await p.evaluate(()=>DT.show('live'));assert.equal(await p.locator('#l-map .tm-ok').count(),0);assert.deepEqual(p.errors,[]);
});
test('starts at the level of the path and at the last conversation, also after a visit to another level',async()=>{
  const p=await open({skillLv:{speak:'B2'},ls:{dt_talk_v1:{'chat|A2|arzt':1,'t|chat|A2|arzt':5,'t|chat|A2|amt':9,'t|chat|B1|frei':20}}});
  assert.equal(await p.locator('#c-map .sm-lv .sm-de').textContent(),'A2');assert.equal(await aim(p),'amt');
  assert.ok(await p.evaluate(()=>{const r=document.querySelector('#c-map .sm-halo').getBoundingClientRect();return r.top>0&&r.bottom<innerHeight}));
  await p.click('#c-map .sm-lv');await shot(p,'levels');await p.locator('.sm-lvb',{hasText:'B1'}).click();assert.equal(await aim(p),'frei');await tap(p,'frei');await p.click('.mapsheet .sm-go');await p.waitForSelector('#v-chat .msg.coach');
  assert.match(await p.evaluate(()=>prompts[0]),/Niveau: B1/);const pr=await p.evaluate(()=>DT.P());assert.equal(pr.level,'A2');assert.equal(pr.skillLv.speak,'B2');
  await back(p);await p.waitForSelector('#c-map .sm-stop',{state:'visible'});assert.equal(await p.locator('#c-map .sm-lv .sm-de').textContent(),'B1');
  await p.evaluate(()=>{DT.show('today');DT.show('chat')});assert.equal(await p.locator('#c-map .sm-lv .sm-de').textContent(),'A2');assert.equal(await aim(p),'amt');assert.deepEqual(p.errors,[]);
});
test('back leaves a chat for the map; it goes on when she wants, and another one folds it away',async()=>{
  const p=await open();await tap(p,'amt');await p.click('.mapsheet .sm-go');await p.waitForSelector('#v-chat .msg.coach');await say(p,1);
  await back(p);await p.waitForSelector('#c-map .sm-stop',{state:'visible'});assert.equal(await aim(p),'amt');
  await tap(p,'amt');assert.match(await p.locator('.mapsheet .sm-go').textContent(),/تابع/);await p.click('.mapsheet .sm-go');assert.equal(await p.locator('#v-chat .msg.coach').count(),2);assert.ok(await p.locator('#input').isEnabled());
  await p.waitForTimeout(200);await p.click('.focus-head .fh-x');await tap(p,'frei');await p.click('.mapsheet .sm-go');await p.waitForFunction(()=>document.querySelectorAll('#log > .msg.coach').length===1);
  assert.equal(await p.locator('#log > .tm-old .msg.coach').count(),2);assert.deepEqual(p.errors,[]);
});
test('a chat in progress is still there after a look at another screen',async()=>{
  const p=await open();await tap(p,'amt');await p.click('.mapsheet .sm-go');await p.waitForSelector('#v-chat .msg.coach');await p.evaluate(()=>{DT.show('book');DT.show('chat')});
  assert.ok(await p.locator('#v-chat .msg.coach').isVisible());assert.equal(await p.locator('#v-chat .focus-head').count(),1);assert.deepEqual(p.errors,[]);
});
test('a call: the person has a voice, «رجوع» hangs up and shows the correction, then the map',async()=>{
  const p=await open({view:'live',scheme:'dark'});await shot(p,'live-dark');await tap(p,'wohnung','live');await shot(p,'sheet-live');await p.click('.mapsheet .sm-go');await p.waitForSelector('#v-live .callbtn.on');await shot(p,'calling');
  assert.match(await p.evaluate(()=>sent[0]),/"voiceName":"Puck".*Herr Krüger/s);await p.waitForSelector('#l-log .msg.me');
  await p.waitForTimeout(200);await back(p);await p.waitForSelector('#l-log .tm-next');assert.ok(await p.locator('#l-log').isVisible());assert.equal((await talk(p))['live|A2|wohnung'],1);
  await p.waitForTimeout(300);await back(p);await p.waitForSelector('#l-map .sm-stop',{state:'visible'});assert.equal(await p.locator('#l-map .tm-ok').count(),1);assert.deepEqual(p.errors,[]);
});
test('«رجوع» while it connects: no call, the map',async()=>{
  const p=await open({view:'live'});await tap(p,'frei','live');await p.click('.mapsheet .sm-go');await p.waitForTimeout(60);await p.evaluate(()=>DT.back());await p.waitForSelector('#l-map .sm-stop',{state:'visible'});await p.waitForTimeout(500);
  assert.equal(await p.evaluate(()=>calls.filter(c=>c.readyState===1).length),0);assert.deepEqual(p.errors,[]);
});
test('the other way of talking from the same sheet',async()=>{
  const p=await open();await tap(p,'kita');await p.click('.tm-other');await p.waitForSelector('#v-live .callbtn.on');assert.equal(await p.evaluate(()=>document.body.dataset.view),'live');assert.match(await p.evaluate(()=>sent[0]),/Frau Lehmann/);assert.deepEqual(p.errors,[]);
});
test('the exam parts are the last stop of the calls',async()=>{
  const p=await open({view:'live'});await tap(p,'exam','live');const n=await p.evaluate(()=>LANG.EXAM.length);assert.equal(await p.locator('.mapsheet .part').count(),n);await shot(p,'exam');
  await p.locator('.mapsheet .part .btn').first().click();await p.waitForSelector('#v-live .callbtn.on');assert.match(await p.evaluate(()=>sent[0]),/DTZ Sprechen Teil 1/);await p.click('#l-call');await p.waitForSelector('#l-log .tm-next');assert.equal((await talk(p))['live|A2|dtz1'],1);assert.deepEqual(p.errors,[]);
});
test('an exam part in writing, and a chat about a word map topic, open the conversation, not the map',async()=>{
  const p=await open();await p.evaluate(()=>{document.querySelector('#exLive').checked=false;DT.startExam('dtz2')});await p.waitForSelector('#v-chat .msg.coach');assert.ok(await p.locator('#v-chat .msg.coach').isVisible());assert.match(await p.locator('.focus-head').textContent(),/DTZ/);
  const q=await open();await q.evaluate(()=>{DT.show('today');DT.show('chat');document.querySelector('#topic').value='beruf';DT.startChat()});await q.waitForSelector('#v-chat .msg.coach');await q.waitForTimeout(200);assert.match(await q.locator('.focus-head').textContent(),/مهنتي/);assert.deepEqual([...p.errors,...q.errors],[]);
});
test('a call without its correction is offered above the map',async()=>{
  const p=await open({view:'live',ls:{dt_lastcall_v1:{hist:'x',mine:['Hallo'],exam:null,level:'A2',t:Date.now()}}});await p.locator('#l-map .note .btn').click();assert.ok(await p.locator('#l-log .lastcall').isVisible());
  await p.locator('#l-log .lastcall .btn').click();await p.waitForSelector('#l-log .tm-next');assert.deepEqual(p.errors,[]);
});
test('without a key the map is there and the card for the key appears',async()=>{
  const p=await open({key:''});await tap(p,'arzt');await p.click('.mapsheet .sm-go');await p.waitForSelector('#v-chat > .needkey');assert.equal(await p.locator('.msg').count(),0);assert.ok(await p.locator('#c-map').isVisible());assert.deepEqual(p.errors,[]);
});
test('the step of a unit uses the chat without the map, and gives everything back',async()=>{
  const p=await open();await p.evaluate(()=>DT.show('path'));await p.locator('#p-units .unit.cur .stepsrow .step',{hasText:'محادثة'}).first().click();await p.waitForSelector('#p-area .msg.coach');assert.equal(await p.locator('#p-area .tmap').count(),0);
  await p.evaluate(()=>DT.back());await p.evaluate(()=>DT.show('live'));await p.evaluate(()=>DT.show('chat'));assert.equal(await p.locator('#v-chat > #composer').count(),1);assert.equal(await p.locator('#v-chat > #c-map').count(),1);assert.deepEqual(p.errors,[]);
});
for(const lang of['en','de'])test(`no Arabic is left in ${lang}`,async()=>{
  const ar=p=>p.evaluate(()=>[...document.querySelectorAll('.tmap text,.tmap span,.tmap b,.tmap small,.mapsheet *')].filter(e=>!e.children.length&&e.getClientRects().length&&/[\u0600-\u06ff]/.test(e.textContent)).map(e=>e.textContent));
  for(const view of['chat','live']){const p=await open({lang,view});await p.waitForTimeout(400);assert.deepEqual(await ar(p),[]);await shot(p,view+'-'+lang);
    for(const id of await p.evaluate(m=>[...document.querySelectorAll(m+' .sm-stop')].map(e=>e.dataset.id),map(view))){await tap(p,id,view);await p.waitForTimeout(30);assert.deepEqual(await ar(p),[],id);await p.locator('.mapsheet .sheet-top .mini').click()}}
});
test('a man is addressed as a man everywhere on the map',async()=>{
  const p=await open(),bad=[];for(const id of await p.evaluate(()=>[...document.querySelectorAll('#c-map .sm-stop')].map(e=>e.dataset.id))){await tap(p,id);await p.waitForTimeout(30);bad.push(...(await p.locator('.mapsheet').innerText()).split(/[\s.،:]+/).filter(w=>/(كِ|تِ|ين|ي)$/.test(w)).map(w=>id+' '+w));await p.locator('.mapsheet .sheet-top .mini').click()}
  const fine=/ (في|الاعتراف|مهنتي|المهني|التي|يومي|تلتقي|الرأي|أي)$/;assert.deepEqual(bad.filter(w=>!fine.test(w)),[]);
});
test('fits a narrow phone; keyboard works; the head stays inside',async()=>{
  const p=await open({width:320});assert.ok(await p.evaluate(()=>['.tmap','.sm-head'].every(s=>{const r=document.querySelector('#v-chat '+s).getBoundingClientRect();return r.left>=0&&r.right<=innerWidth})));await p.locator('#c-map .sm-stop').first().focus();await p.keyboard.press('Enter');assert.ok(await p.locator('.sm-go').isVisible());
});
