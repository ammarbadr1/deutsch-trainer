/* ClearCaption (js/clearcap.js): the whole translation of a video from Apify. Apify, Gemini and YouTube are played by the test;
   the answers have the fields that the service's own client (clearcaption-js) reads. node --test clearcap.test.mjs */
import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
import {chromium} from 'playwright-core';
const ROOT=path.resolve(import.meta.dirname,'..'),TYPES={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',webmanifest:'application/json',svg:'image/svg+xml',png:'image/png',woff2:'font/woff2'};
const SHOTS=process.env.SHOTS;
let srv,url,br;
before(async()=>{
  srv=http.createServer((q,r)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[f.split('.').pop()]||'application/octet-stream'});r.end(fs.readFileSync(f))});
  await new Promise(r=>srv.listen(0,'127.0.0.1',r));url=`http://127.0.0.1:${srv.address().port}/`;
  br=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--no-proxy-server']});
});
after(async()=>{await br?.close();srv?.close()});
const LINES=['Ich gehe heute in die Stadt.','Dort treffe ich meine Freundin Anna, und wir trinken zusammen einen Kaffee in unserem Lieblingscafé.','Danach kaufen wir ein Geschenk für ihren Bruder.','Er hat morgen Geburtstag und wird dreißig Jahre alt.','Am Abend sind wir müde, aber glücklich.'];
const AR={[LINES[0]]:'أذهب اليوم إلى المدينة.',[LINES[1]]:'هناك ألتقي بصديقتي آنا، ونشرب معاً فنجان قهوة في مقهانا المفضّل.',[LINES[2]]:'بعد ذلك نشتري هدية لأخيها.',[LINES[3]]:'عيد ميلاده غداً وسيبلغ الثلاثين.',[LINES[4]]:'في المساء نكون متعبتين، لكن سعيدتين.'};
AR[LINES[0]+' '+LINES[1]]=AR[LINES[0]]+' '+AR[LINES[1]];AR[LINES[2]+' '+LINES[3]]=AR[LINES[2]]+' '+AR[LINES[3]];
const S=Array.from({length:60},(_,i)=>({t:i*4,de:i<5?LINES[i]:`Satz Nummer ${i} steht hier.`}));
/* the community library, played: DB lives as long as the test, so two pages are two learners */
let DB={};
async function page({key='AIza'+'B'.repeat(35),lang='ar',vp={width:390,height:844}}={}){
  const c=await br.newContext({viewport:vp,locale:lang,serviceWorkers:'block',bypassCSP:true});
  await c.route(u=>new URL(u).hostname!=='127.0.0.1',r=>r.request().url().includes('lrclib.net')?r.fulfill({json:{id:7,trackName:'Lied',artistName:'Band',duration:60,syncedLyrics:LINES.map((l,i)=>`[00:${10+i*4}.00] ${l}`).join('\n')},headers:{'access-control-allow-origin':'*'}}):r.abort());
  await c.route(/googleapis\.com/,async r=>{const q=r.request(),u=q.url(),cors={'access-control-allow-origin':'*','access-control-allow-headers':'*'};
    if(q.method()==='OPTIONS')return r.fulfill({status:204,headers:cors});
    if(/signUp/.test(u))return r.fulfill({json:{idToken:'t',refreshToken:'r',localId:'u',expiresIn:'3600'},headers:cors});
    if(/:commit/.test(u)){const w=q.postDataJSON().writes[0].update;DB[w.name.split('/').pop()]=w;return r.fulfill({json:{},headers:cors})}
    const id=u.split('?')[0].split('/').pop();return DB[id]?r.fulfill({json:DB[id],headers:cors}):r.fulfill({status:404,json:{},headers:cors})});
  await c.route(/api\.apify\.com/,async r=>{const q=r.request(),cors={'access-control-allow-origin':'*','access-control-allow-headers':'*'};if(q.method()==='OPTIONS')return r.fulfill({status:204,headers:cors});
    CC.push({auth:q.headers().authorization,url:q.url(),...q.postDataJSON()});const a=await answer(q.postDataJSON());return r.fulfill({status:a.http||201,json:a.http?{error:{message:a.msg}}:[a],headers:cors})});
  await c.addInitScript(([k,lang])=>{
    if(localStorage.getItem('dt_lang_chosen'))return;
    localStorage.setItem('dt_lang_chosen','true');localStorage.setItem('dt_dev_v1','1');localStorage.setItem('dt_tours_v1',JSON.stringify({today:1,path:1,learn:1,learnhub:1,'#dictpop':1}));localStorage.setItem('dt_prefs_v1',JSON.stringify({lang}));
    localStorage.setItem('dt_profile_v1',JSON.stringify({name:'سامي',nameLat:'Sami',goals:['dtz'],needs:[],level:'B1',goalMin:10,gender:'m',other:'',prof:'',planSet:true}));if(k)localStorage.setItem('dt_key',JSON.stringify(k));
  },[key,lang]);
  const p=await c.newPage();p.errors=[];p.on('pageerror',e=>p.errors.push(String(e)));await boot(p);return p;
}
async function boot(p){
  await p.goto(url);await p.waitForFunction(()=>window.DT&&DT.acctUI);
  await p.evaluate(AR=>{window.asked=[];window.fail=null;DT.ask=async q=>{const lines=[...q.matchAll(/^\d+\. (".*")$/gm)].map(m=>JSON.parse(m[1]));asked.push(lines);await new Promise(r=>setTimeout(r,120));if(fail)throw fail;return{lines:lines.map((t,i)=>({i:i+1,t:AR[t]||'ترجمة: تريدين '+t.length}))}};
    const now=()=>window.T||0;let st=2;window.YT={Player:class{constructor(id,o){setTimeout(()=>o.events.onReady({target:this}),20)}getCurrentTime(){return now()}getDuration(){return 240}getPlayerState(){return st}playVideo(){st=1}pauseVideo(){st=2}seekTo(t){window.T=t}setPlaybackRate(){}getVideoData(){return{title:'Ein Tag in der Stadt',author:'x'}}destroy(){}}};DT.savePrefs({ytOk:true,shareMine:false})},AR);
}
const shot=async(p,n)=>{if(SHOTS){await p.waitForTimeout(700);await p.screenshot({path:`${SHOTS}/${n}.png`})}};
const video=async p=>{await p.evaluate(S=>DT.ytOpen('abcdefghijk',{title:'Ein Tag in der Stadt',tx:{S}}),S);await p.waitForSelector('.ytb-text .yts');await p.waitForTimeout(500)};

/* the subtitles are cut elsewhere than the app's sentences: two pieces a sentence, a sound in between */
const cues=list=>list.flatMap((x,i)=>{const w=x.de.split(' '),h=Math.ceil(w.length/2);return[{start:x.t,dur:2.4,text:w.slice(0,h).join(' ')},{start:x.t+2,dur:2,text:w.slice(h).join(' ')},...(i===3?[{start:x.t+3.9,dur:.1,text:'[Musik]'}]:[])]});
const ok=(over={})=>{const segments=cues(S);return{videoId:'abcdefghijk',status:'OK',lang:'de',title:'Ein Tag',isGenerated:false,chargedUsd:.01,segments,translation:{lang:'ar',source:'ai',segments:segments.map((c,k)=>({...c,text:/Musik/.test(c.text)?'[موسيقى]':'قطعة '+k}))},...over}};
const CC=[];let answer=async()=>ok();
const open=async p=>{await p.click('.ytb-more summary');await p.click('.ytb-menu button:has-text("ClearCaption")');await p.waitForSelector('.ytb-add:not([hidden]) input')};
const ptr=(p,n)=>p.locator('.yts').nth(n).locator('.ptr').textContent();
test('the card: token kept on the device, one request, every sentence gets its pieces, no Gemini; the next visit asks nobody',async()=>{
  CC.length=0;answer=async()=>{await new Promise(r=>setTimeout(r,300));return ok()};const p=await page();await video(p);await open(p);await shot(p,'c0');
  await p.fill('.ytb-add input','apify_api_x');await p.locator('.ytb-add .btn').first().click();await p.waitForFunction(()=>document.querySelectorAll('.ptr[data-tr=ok]').length===60);await p.waitForTimeout(400);await shot(p,'c1');
  assert.equal(CC.length,1);assert.equal(CC[0].auth,'Bearer apify_api_x');assert.ok(!CC[0].url.includes('apify_api_x'),'the token is not in the address');assert.deepEqual(CC[0].videos,['abcdefghijk']);assert.equal(CC[0].targetLanguage,'ar');
  assert.equal(await ptr(p,0),'قطعة 0 قطعة 1');assert.equal(await ptr(p,3),'قطعة 6 قطعة 7');assert.equal(await ptr(p,4),'قطعة 9 قطعة 10');assert.equal(await ptr(p,59),'قطعة 119 قطعة 120');
  assert.match(await p.locator('.ytb-add:not(.ptask):not([hidden])').textContent(),/60\/60.*0\.010/);assert.equal(await p.evaluate(()=>asked.length),0);assert.equal(await p.locator('.ptall').getAttribute('aria-pressed'),'true');
  await p.waitForTimeout(200);await boot(p);await video(p);await p.waitForFunction(()=>document.querySelectorAll('.ptr[data-tr=ok]').length===60);await p.waitForTimeout(300);assert.equal(CC.length,1);assert.equal(await p.evaluate(()=>asked.length),0);assert.deepEqual(p.errors,[]);
});
const withToken=async p=>{await p.evaluate(()=>localStorage.setItem(DT.SK('dt_apify_v1'),JSON.stringify('t')))};
test('with a token «all» asks it once; Gemini only for what is missing',async()=>{
  CC.length=0;answer=async()=>{const o=ok();o.translation.segments=o.translation.segments.slice(0,-2);return o};const p=await page();await withToken(p);await video(p);await p.click('.ptall');
  await p.waitForFunction(()=>document.querySelectorAll('.ptr[data-tr=ok]').length===60);assert.equal(CC.length,1);assert.deepEqual(await p.evaluate(()=>asked),[[S[59].de]]);assert.equal(await ptr(p,1),'قطعة 2 قطعة 3');assert.deepEqual(p.errors,[]);
});
test('another text than the subtitles: nothing is used, Gemini translates, and the service is not paid again',async()=>{
  CC.length=0;answer=async()=>ok({segments:cues(S).map(c=>({...c,text:'Etwas völlig anderes'}))});const p=await page();await withToken(p);await video(p);await p.click('.ptall');
  await p.waitForFunction(()=>document.querySelectorAll('.ptr[data-tr=ok]').length===60);assert.ok((await ptr(p,0)).includes(AR[LINES[0]]));assert.equal(CC.length,1);
  await p.evaluate(()=>new Promise(r=>{const q=indexedDB.open(DT.SK('dt'));q.onsuccess=()=>{const t=q.result.transaction('sources','readwrite'),o=t.objectStore('sources'),k=o.getAllKeys();k.onsuccess=()=>k.result.filter(x=>/^tr_/.test(x)).forEach(x=>o.delete(x));t.oncomplete=()=>r()}}));
  await boot(p);await video(p);await p.waitForFunction(()=>document.querySelectorAll('.ptr[data-tr=ok]').length===60);assert.equal(CC.length,1,'not again');assert.deepEqual(p.errors,[]);
});
test('a wrong token and no credit: said in the card, nothing lost',async()=>{
  CC.length=0;answer=async()=>({http:401,msg:'User was not found'});const p=await page();await video(p);await open(p);await p.fill('.ytb-add input','x');await p.locator('.ytb-add .btn').first().click();
  await p.waitForFunction(()=>/غير صالح/.test(document.querySelector('.ytb-add').textContent));answer=async()=>({http:402,msg:'Not enough usage'});await p.locator('.ytb-add .btn').first().click();await p.waitForFunction(()=>/Not enough usage/.test(document.querySelector('.ytb-add').textContent));
  assert.equal(await p.locator('.ptr').count(),0);assert.deepEqual(p.errors,[]);
});
test('a video without text: its subtitles come from the service; without ?dev there is no card',async()=>{
  CC.length=0;answer=async()=>ok({translation:undefined});const p=await page();await withToken(p);await p.evaluate(()=>DT.ytOpen('zzzzzzzzzzz',{title:'Neu'}));await p.waitForSelector('.yts');
  assert.equal(CC.length,1);assert.equal(CC[0].targetLanguage,undefined);assert.equal(await p.locator('.yts .ytt').first().textContent(),LINES[0]);
  await p.evaluate(()=>localStorage.removeItem(DT.SK('dt_dev_v1')));await boot(p);await video(p);assert.equal(await p.locator('.ytb-menu button',{hasText:'ClearCaption'}).count(),0);assert.deepEqual(p.errors,[]);
});
