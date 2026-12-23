/* Comprehension questions written by Gemini are reviewed before they are shown (D.checkQuestions, js/exercheck.js), in a real
   browser; Gemini is played by the test. Needs no emulator: node --test questions.test.mjs */
import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
import {chromium} from 'playwright-core';
const ROOT=path.resolve(import.meta.dirname,'..'),TYPES={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',webmanifest:'application/json',svg:'image/svg+xml',png:'image/png'};
let srv,url,br;
before(async()=>{
  srv=http.createServer((q,r)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[f.split('.').pop()]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
  await new Promise(r=>srv.listen(0,'127.0.0.1',r));url=`http://127.0.0.1:${srv.address().port}/`;
  br=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--no-proxy-server']});
});
after(async()=>{await br?.close();srv?.close()});
async function page(){
  const c=await br.newContext({viewport:{width:390,height:844},locale:'ar',serviceWorkers:'block'});await c.route(u=>new URL(u).hostname!=='127.0.0.1',r=>r.abort());
  await c.addInitScript(()=>{localStorage.setItem('dt_lang_chosen','true');localStorage.setItem('dt_key',JSON.stringify('AIza'+'B'.repeat(35)));
    localStorage.setItem('dt_tours_v1',JSON.stringify({today:1,path:1,skills:1,learnhub:1}));
    localStorage.setItem('dt_profile_v1',JSON.stringify({name:'سامي',nameLat:'Sami',goals:['dtz'],needs:[],level:'A2',goalMin:10,gender:'m',other:'',prof:'',planSet:true}))});
  const p=await c.newPage();p.errors=[];p.on('pageerror',e=>p.errors.push(String(e)));await p.goto(url);await p.waitForFunction(()=>window.DT&&DT.checkQuestions&&DT.acctUI);return p;
}
/* the question Ammar reported (2026-12-23): Lina moved AND worked, so two options are right */
const TEXT='Lina ist gestern umgezogen. Sie hat den ganzen Tag gearbeitet. Am Abend war sie müde.';
const mc=(q_de,options_de,answer)=>({type:'mc',q_de,q_ar:'سؤال',options_de,answer,explain_ar:'شرح'});
const LINA=mc('Was hat Lina gestern gemacht?',['Sie ist umgezogen.','Sie hat gearbeitet.','Sie ist einkaufen gegangen.'],0);
const GOOD=mc('Wie war Lina am Abend?',['müde','froh','krank'],0),FIXED=mc('Wie lange hat Lina gestern gearbeitet?',['den ganzen Tag','nur am Abend','eine Stunde'],0);
const TF={type:'tf',q_de:'Lina war am Abend müde.',q_ar:'جملة',answer:true,explain_ar:''};
/* runs the review with the given verdicts; returns the questions, each with the text of its marked option, and what was asked */
const run=(p,qs,items)=>p.evaluate(async([t,qs,items])=>{const seen=[],old=DT.ask;DT.ask=async q=>{seen.push(q);if(items===null)throw new Error('429');return{items}};
  const r=await DT.checkQuestions(t,qs,{level:'A2'});DT.ask=old;return{...r,seen,marked:r.questions.map(q=>q.options_de?q.options_de[q.answer]:q.answer)}},[TEXT,qs,items]);

test('two right options: the question is replaced, a good one stays',async()=>{
  const p=await page(),r=await run(p,[LINA,GOOD,TF],[{i:0,right:[0,1],fix:FIXED},{i:1,right:[0]},{i:2,right:[0]}]);
  assert.deepEqual(r.questions.map(q=>q.q_de),[FIXED.q_de,GOOD.q_de,TF.q_de]);assert.deepEqual(r.marked,['den ganzen Tag','müde',true]);assert.equal(r.reviewed,true);assert.deepEqual(p.errors,[]);
});
test('the reviewer is not told the key',async()=>{
  const p=await page(),r=await run(p,[LINA],[{i:0,right:[0]}]);assert.equal(r.seen.length,1);
  const list=r.seen[0].split('Fragen:\n')[1].split('\nGib NUR JSON')[0];assert.deepEqual(Object.keys(JSON.parse(list)[0]).sort(),['i','options_de','q_ar','q_de','type']);
});
test('no usable replacement, another key, nothing decides it: the question goes',async()=>{
  const p=await page();
  for(const v of[{i:0,right:[0,1]},{i:0,right:[1]},{i:0,right:[]},{i:0,right:[0,1],fix:{...FIXED,options_de:['a','a','b']}},{i:0,right:[0,1],fix:{...FIXED,answer:7}}]){
    const r=await run(p,[LINA,GOOD],[v,{i:1,right:[0]}]);assert.deepEqual(r.questions.map(q=>q.q_de),[GOOD.q_de],JSON.stringify(v))}
  const r=await run(p,[{...TF,answer:false},GOOD],[{i:0,right:[0]},{i:1,right:[0]}]);assert.deepEqual(r.marked,['müde']);
});
test('a weak question without a better one stays; a weak one with a better one is replaced',async()=>{
  const p=await page();let r=await run(p,[GOOD],[{i:0,right:[0],weak:true}]);assert.deepEqual(r.marked,['müde']);
  r=await run(p,[GOOD],[{i:0,right:[0],weak:true,fix:FIXED}]);assert.deepEqual(r.marked,['den ganzen Tag']);
});
test('the reviewer does not answer: the exercise is still there, marked as not reviewed',async()=>{
  const p=await page();let r=await run(p,[LINA,GOOD,{type:'mc',q_de:'?',options_de:['x','x'],answer:0}],null);assert.equal(r.questions.length,2);assert.equal(r.reviewed,false);
  r=await run(p,[LINA],[{i:0,right:[]}]);assert.equal(r.questions.length,1);assert.equal(r.reviewed,false);
});
test('the right option does not stay in first place',async()=>{
  const p=await page(),at=new Set();for(let i=0;i<40;i++){const r=await run(p,[GOOD],[{i:0,right:[0]}]);at.add(r.questions[0].answer);assert.equal(r.marked[0],'müde')}assert.equal(at.size,3);
});
for(const reviewed of[true,false])test(`«مهارات», reading: ${reviewed?'reviewed before it is shown and shared':'not reviewed: shown, kept on this device'}`,async()=>{ // a pack without LANG.SHIPPED: Gemini may still write exercises there
  const p=await page();
  await p.evaluate(([t,qs,fix,reviewed])=>{window.kinds=[];window.kept=[];DT.fixed=false;DT.BANK={};DT.shared.enabled=()=>true;DT.shared.pick=async()=>null;DT.shared.keep=async(k,l,pool,d,o)=>{kept.push({q:d.questions.map(x=>x.q_de),personal:o.personal});return d};
    DT.ask=async q=>{const rev=q.includes('"right"');kinds.push(rev?'review':'text');if(rev){if(!reviewed)throw new Error('429');return{items:[{i:0,right:[0,1],fix},{i:1,right:[0]}]}}return{title_de:'Umzug',text_de:t,translation_ar:'',glossary:[],questions:qs}};
    DT.show('skills');DT.skillsShow('read')},[TEXT,[LINA,GOOD],FIXED,reviewed]);
  await p.click('#s-go');await p.waitForSelector('#s-area .q .opt');
  assert.deepEqual(await p.evaluate(()=>kinds),['text','review']);
  assert.deepEqual(await p.evaluate(()=>kept),[{q:[reviewed?FIXED.q_de:LINA.q_de,GOOD.q_de],personal:!reviewed}]);
  assert.match(await p.locator('#s-area .q:not([hidden]) .qt').textContent(),reviewed?/Wie lange/:/Was hat Lina/);
  if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/q-'+reviewed+'.png',fullPage:true});assert.deepEqual(p.errors,[]);
});
