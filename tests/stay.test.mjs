/* Nothing in a lesson moves the learner to another section (js/over.js), in a real browser; Gemini is played by the test.
   Needs no emulator: node --test stay.test.mjs */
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
async function lesson({card='talk',key='AIza'+'B'.repeat(35)}={}){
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
  await p.evaluate(()=>DT.savePrefs({shareMine:false}));
  await p.evaluate(c=>{const n=[...document.querySelectorAll('#p-area details.lsec')].findIndex(d=>d.dataset.k===c);document.querySelectorAll('.fh-bar button')[n].click()},card);
  await p.waitForSelector('[data-k='+card+']:not([hidden])');return p;
}
const view=p=>p.evaluate(()=>document.body.dataset.view),shot=async(p,n)=>{if(SHOTS){await p.waitForTimeout(500);await p.screenshot({path:`${SHOTS}/${n}.png`})}};
const at=(p,v)=>p.evaluate(v=>[document.body.dataset.view===v,!document.querySelector('#v-'+v).hidden],v).then(x=>assert.deepEqual(x,[true,true]));
const own=p=>p.evaluate(()=>{const l={id:'x1',type:'text',title:'Test',level:'B2',done:{},t:Date.now(),lesson:{title_ar:'درس',title_de:'Test',adapted_text_de:'Das ist ein Text.',vocab:[{de:'der Text',ar:'النص'}],grammar:[{point_de:'Passiv',ar:'المبني للمجهول'}],discussion_de:['Was denken Sie?'],questions:[],exercises:[],writing:{situation_ar:'اكتب رسالة',situation_de:'Schreiben Sie eine Nachricht.',points_de:['Grund']}}};
  localStorage.setItem(DT.SK('dt_lessons_v1'),JSON.stringify([l]));document.querySelector('#p-area').replaceChildren();DT.learnOpen('x1')});
const TEXT='Sehr geehrte Damen und Herren, ich schreibe Ihnen, weil ich eine Frage zu dem Vortrag am Montag habe und gern mehr erfahren möchte. '.repeat(10).trim();

test('writing: the place to write and the correction are in the card of the lesson',async()=>{
  const p=await lesson({card:'write'}),c='#p-area [data-k=write]';await shot(p,'w0');
  await p.fill(c+' textarea',TEXT);await p.locator(c+' .btn').click();await p.waitForSelector(c+' .result');await at(p,'path');await shot(p,'w1');
  assert.equal(await p.locator(c+' .result .btn').count(),0,'no «new exercise» in a lesson');
  assert.equal(await p.locator('.fh-n').textContent(),await p.evaluate(()=>{const s=[...document.querySelectorAll('#p-area details.lsec')];return s.findIndex(d=>d.dataset.k==='write')+1+' / '+s.length}));
  assert.deepEqual(p.errors,[]);
});
test('a step of the path credited from inside a lesson starts nothing: she is still in the lesson',async()=>{
  const p=await lesson({card:'write'});
  await p.evaluate(()=>{const o=DT.loadPath().units[0];DT.CTX.unit=o.id;DT.CTX.step='lesson';DT.CTX.flow=o.id;localStorage.setItem(DT.SK('dt_session_v1'),JSON.stringify({day:DT.today(),done:{},started:true,active:'path',stepT:'x'}))});
  await p.fill('#p-area [data-k=write] textarea',TEXT);await p.locator('#p-area [data-k=write] .btn').click();await p.waitForSelector('#p-area [data-k=write] .result');
  assert.equal(await p.evaluate(()=>!!DT.loadPath().units[0].done.write),true,'credited');
  await p.waitForTimeout(1500);assert.equal(await p.locator('.flowbar').count(),0);await at(p,'path');assert.deepEqual(p.errors,[]);
});
test('writing without a key: the card for it is at the task',async()=>{
  const p=await lesson({card:'write',key:''}),c='#p-area [data-k=write]';await p.fill(c+' textarea',TEXT);await p.locator(c+' .btn').last().click();await p.waitForSelector(c+' .needkey');await at(p,'path');assert.deepEqual(p.errors,[]);
});
test('the word map and the pronunciation open over the lesson and close to the same card',async()=>{
  const p=await lesson({card:'chunks'});
  await p.evaluate(()=>{DT.ask=async()=>({lemma:'Antrag',pos:'noun',senses:[{ar:'طلب'}],grammar:[{point_de:'Genitiv',ar:'المضاف إليه'}],topics:['alltag'],synonyms:[],antonyms:[],family:[]});DT.graphOpen('Antrag')});
  await p.waitForSelector('.sheet.over .kcard');await at(p,'path');await shot(p,'m1');
  assert.equal(await p.locator('.sheet.over .kcard button',{hasText:'محادثة'}).count(),0,'no way out of the lesson from the map');
  /* the grammar lesson from the map lies on top of it */
  await p.evaluate(()=>{DT.ask=async()=>({title_ar:'المضاف',explain_ar:'شرح',table:[],examples:[],exercises:[]})});
  await p.locator('.sheet.over .kcard button',{hasText:/^درس$/}).click();await p.waitForFunction(()=>document.querySelectorAll('.sheet.over').length===2);await at(p,'path');
  await p.waitForTimeout(200);await p.evaluate(()=>history.back());await p.waitForFunction(()=>document.querySelectorAll('.sheet.over').length===1);
  await p.waitForTimeout(200);await p.evaluate(()=>history.back());await p.waitForFunction(()=>!document.querySelector('.sheet.over'));
  assert.ok(await p.locator('#p-area [data-k=chunks]').isVisible());assert.equal(await p.locator('#v-graph #gr-card').count(),1);
  await p.evaluate(()=>DT.pron('Guten Tag'));await p.click('#pron-lab');await p.waitForSelector('.sheet.over #pl-area');await at(p,'path');await shot(p,'m2');
  await p.locator('.sheet.over .sheet-top button').click();assert.equal(await p.locator('#v-pron #pl-area').count(),1);assert.ok(await p.locator('#p-area [data-k=chunks]').isVisible());
  /* outside a lesson they are screens as before */
  await p.evaluate(()=>{DT.show('review');DT.graphOpen('Antrag')});await at(p,'graph');assert.deepEqual(p.errors,[]);
});
test('a lesson from her own content: map, grammar and writing stay in it',async()=>{
  const p=await lesson();await own(p);
  await p.evaluate(()=>{DT.ask=async()=>({title_ar:'المبني للمجهول',explain_ar:'شرح',table:[],examples:[],exercises:[],lemma:'Text',senses:[{ar:'نص'}],score:80,criteria:[],corrections:[],tips_ar:[],corrected_text:'ok',model_answer:'ok'});document.querySelectorAll('#v-learn details.lsec').forEach(d=>d.open=true)});
  await p.locator('#v-learn [data-k=grammar] button',{hasText:'درس'}).click();await p.waitForSelector('.sheet.over .task-card');await at(p,'learn');await p.locator('.sheet.over .sheet-top button').click();
  await p.locator('#v-learn [data-k=vocab] button',{hasText:'خريطة'}).click();await p.waitForSelector('.sheet.over .kcard');await at(p,'learn');await p.locator('.sheet.over .sheet-top button').click();
  await p.fill('#v-learn [data-k=write] textarea',TEXT);await p.locator('#v-learn [data-k=write] .btn').click();await p.waitForSelector('#v-learn [data-k=write] .result');
  await p.waitForSelector('#v-learn [data-k=write] summary .badge.m');await at(p,'learn');assert.deepEqual(p.errors,[]);
});
test('the alphabet: the difficult sounds open over it',async()=>{
  const p=await lesson();await p.evaluate(()=>{document.querySelector('#p-area').replaceChildren();DT.alphabetOpen(document.querySelector('#p-area'))});
  await p.locator('#p-area button',{hasText:'الأصوات الصعبة'}).click();await p.waitForSelector('.sheet.over #pl-area > *');await at(p,'path');assert.deepEqual(p.errors,[]);
});
