/* The app in real browsers against the local emulators: every browser context is a device of its own. Run through run.sh. */
import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import {execFileSync} from 'node:child_process';
import {chromium} from 'playwright-core';
const ROOT=path.resolve(import.meta.dirname,'..'),PW='a-long-password',PROJ='demo-accounts';
const TYPES={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',webmanifest:'application/json',svg:'image/svg+xml',png:'image/png'};
const MINI=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'mini-')),'app'); // a second app under the same address
let srv,url,br;
before(async()=>{
  execFileSync('node',['tools/build-app.mjs','tools/mini-pack',MINI],{cwd:ROOT});
  srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'),base=u.startsWith('/mini/')?MINI:ROOT,f=path.join(base,u.replace(/^\/mini\//,'/'));if(!f.startsWith(base)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[f.split('.').pop()]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
  await new Promise(r=>srv.listen(0,'127.0.0.1',r));url=`http://127.0.0.1:${srv.address().port}/`;
  br=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--no-proxy-server']});
});
after(async()=>{await br?.close();srv?.close()});
const day=n=>{const d=new Date();d.setDate(d.getDate()-n);return d.toLocaleDateString('sv')};
const profile={name:'سامي',nameLat:'Sami',goals:['dtz'],needs:[],level:'A1',goalMin:10,gender:'m',other:'',prof:''};
const word=(id,x={})=>({id:'w'+id,de:id,ar:'كلمة',kind:'w',box:0,due:day(0),created:1,...x});
async function device({seed={dt_profile_v1:profile},dev=true,emu=true}={}){
  const c=await br.newContext({viewport:{width:390,height:844},locale:'ar'});
  await c.route(u=>!/^(127\.0\.0\.1|localhost)$/.test(new URL(u).hostname),r=>r.abort());
  await c.addInitScript(([s,d,e])=>{if(localStorage.getItem('seeded'))return;localStorage.setItem('seeded','1');if(e)localStorage.setItem('acct_emu','1');if(d)localStorage.setItem('dt_dev_v1','1');localStorage.setItem('dt_lang_chosen','true');localStorage.setItem('dt_tours_v1',JSON.stringify({today:1,progress:1})); /* the first-use tour would lie over what is tapped */for(const k in s)localStorage.setItem(k,JSON.stringify(s[k]))},[seed,dev,emu]);
  const p=await c.newPage();p.errors=[];p.on('pageerror',e=>p.errors.push(String(e)));await p.goto(url);await p.waitForFunction(()=>window.DT&&DT.acctUI);return p;
}
let n=0;const address=()=>`t${Date.now()}${n++}@example.com`;
const store=(p,k)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),k);
const reg=async(p,mail=address())=>{await p.evaluate(([m,w])=>DT.acct.signUp(m,w),[mail,PW]);return mail};
const enter=(p,mail)=>p.evaluate(([m,w])=>DT.acct.signIn(m,w),[mail,PW]);
const join=(p,mode='merge')=>p.evaluate(m=>DT.sync.join(m),mode);
const sync=async p=>{const ok=await p.evaluate(()=>DT.sync.now());assert.ok(ok,await p.evaluate(()=>DT.sync.state().error))};
const uid=p=>p.evaluate(()=>DT.acct.user().uid);
const docs=async u=>(await(await fetch(`http://127.0.0.1:8080/v1/projects/${PROJ}/databases/(default)/documents/accounts/${u}/state?pageSize=50`,{headers:{Authorization:'Bearer owner'}})).json()).documents||[];
const words=async p=>(await store(p,'dt_words_v1')||[]).map(w=>w.de).sort();
const code=async(mail,type)=>(await(await fetch(`http://127.0.0.1:9099/emulator/v1/projects/${PROJ}/oobCodes`)).json()).oobCodes.filter(x=>x.email===mail&&x.requestType===type).pop();
const verify=async(p,mail)=>{await fetch((await code(mail,'VERIFY_EMAIL')).oobLink);assert.equal(await p.evaluate(()=>DT.acct.refreshUser()),true)};
const title=p=>p.locator('#ac-h').textContent();
const failsWith=(p,f,arg)=>p.evaluate(async([f,a])=>{try{await (0,eval)('('+f+')')(a);return'ok'}catch(e){return e.code||String(e)}},[f.toString(),arg]);

test('a guest learns without being asked for an account and without a request to it',async()=>{
  const p=await device({dev:false}),asked=[];p.on('request',r=>{if(/9099|8080|identitytoolkit|firestore/.test(r.url()))asked.push(r.url())});
  await p.reload();await p.waitForTimeout(3500);
  assert.deepEqual(asked,[]);assert.equal(await p.locator('#acctOffer').count(),0);assert.equal(await p.evaluate(()=>document.querySelector('#acctCard').hidden),false); // open to everybody, in the settings only
  const fresh=await device();assert.equal(await fresh.locator('#acctOffer').count(),0);assert.deepEqual(p.errors,[]);
  const later=await device({seed:{dt_profile_v1:profile,dt_days_v1:{[day(3)]:{mins:5},[day(2)]:{mins:5},[day(1)]:{mins:5}}}});
  await later.locator('#acctOffer').waitFor();await later.locator('#acctOffer .ghost').click();assert.equal(await later.locator('#acctOffer').count(),0);
  await later.reload();await later.waitForTimeout(800);assert.equal(await later.locator('#acctOffer').count(),0);
});
test('register through the screens: nothing is uploaded before the yes, then a second device has it all',async()=>{
  const p=await device({seed:{dt_profile_v1:profile,dt_words_v1:[word('haus')],dt_days_v1:{[day(1)]:{mins:7,xp:3}},dt_xp_v1:3,dt_key:'SECRET-GEMINI',dt_gh_v1:'SECRET-GH',dt_reads_v1:[{id:'r1'}]}});
  await p.evaluate(()=>DT.show('settings'));const mail=address();
  await p.locator('#acctCard .btn').first().click();await p.fill('#acctsheet input[type=email]',mail);await p.fill('#acctsheet input[type=password]',PW);await p.check('#acctsheet input[type=checkbox]');await p.click('#acctsheet form:has(input) button[type=submit]');
  await p.waitForFunction(()=>/ننقل/.test(document.querySelector('#ac-h').textContent));const u=await uid(p);
  assert.equal((await docs(u)).length,0);await p.locator('#acctsheet .ghost').click();await p.waitForTimeout(500);assert.equal((await docs(u)).length,0);
  await p.evaluate(()=>DT.acctUI.after());await p.waitForFunction(()=>/ننقل/.test(document.querySelector('#ac-h').textContent));await p.locator('#acctsheet .acts .btn').first().click();
  await p.waitForFunction(()=>/أمان/.test(document.querySelector('#ac-h').textContent));assert.ok((await docs(u)).length>=3);
  const sent=await p.evaluate(async()=>JSON.stringify(await DT.sync.exportAccount()));assert.ok(!/SECRET|dt_reads_v1/.test(sent));assert.match(sent,/haus/);
  const q=await device({seed:{}});await enter(q,mail);await join(q);
  assert.deepEqual(await words(q),['haus']);assert.equal((await store(q,'dt_profile_v1')).nameLat,'Sami');assert.equal(await q.evaluate(()=>DT.S.words.size),1);assert.equal((await store(q,'dt_days_v1'))[day(1)].mins,7);
  assert.deepEqual([...p.errors,...q.errors],[]);
});
async function pair(seed){const p=await device({seed:{dt_profile_v1:profile,...seed}}),mail=await reg(p);await join(p);const q=await device({seed:{}});await enter(q,mail);await join(q);return[p,q,mail]}
test('two devices: minutes add up, a deleted word stays deleted, nothing is counted twice',async()=>{
  const [p,q]=await pair({dt_words_v1:[word('a'),word('b')],dt_days_v1:{[day(0)]:{mins:10,xp:5}},dt_xp_v1:5});
  await p.evaluate(()=>{DT.addMinutes(3);DT.removeWord('wa')});await q.evaluate(()=>{DT.addMinutes(4);DT.addWord({de:'c',ar:'ج'})});
  for(const x of[p,q,p,q,p])await sync(x);
  for(const x of[p,q]){const d=(await store(x,'dt_days_v1'))[day(0)];assert.equal(Math.floor(d.mins),17);assert.deepEqual(await words(x),['b','c'])}
  assert.equal(await store(p,'dt_xp_v1'),6);assert.equal(await store(q,'dt_xp_v1'),6);
});
test('the upload arrived but its answer was lost: the next sync adds nothing twice',async()=>{
  const [p,q]=await pair({dt_xp_v1:100});await p.waitForFunction(()=>performance.now()>4000&&!DT.sync.state().busy);await p.evaluate(()=>DT.gainXP(10)); // after the sync that runs by itself soon after opening: it would repeat the lost upload at once
  await p.route('**/documents:commit*',async r=>{await r.fetch();await r.abort()});assert.equal(await p.evaluate(()=>DT.sync.now()),false);assert.equal(await p.evaluate(()=>DT.sync.state().error),'network');
  await p.unroute('**/documents:commit*');await q.evaluate(()=>DT.gainXP(1));await sync(q);await sync(p);await sync(q);
  assert.equal(await store(p,'dt_xp_v1'),111);assert.equal(await store(q,'dt_xp_v1'),111);
});
test('both upload at the same moment, and practice during a sync survives',async()=>{
  const [p,q]=await pair({dt_xp_v1:0});await p.evaluate(()=>DT.gainXP(2));await q.evaluate(()=>DT.gainXP(3));await Promise.all([sync(p),sync(q)]);
  await p.route('**/documents:commit*',async r=>{await p.evaluate(()=>{if(!window.once){window.once=1;DT.gainXP(40);DT.addWord({de:'neu',ar:'جديد'})}});await r.continue()});
  await p.evaluate(()=>DT.gainXP(1));await sync(p);await p.unroute('**/documents:commit*');await sync(p);await sync(q);await sync(p);
  assert.equal(await store(p,'dt_xp_v1'),47);assert.equal(await store(q,'dt_xp_v1'),47);assert.ok((await words(q)).includes('neu'));
});
test('moving in is interrupted: nothing is lost here, and it finishes after a reload',async()=>{
  const p=await device({seed:{dt_profile_v1:profile,dt_words_v1:[word('a')],dt_mistakes_v1:[{id:'m1',wrong:'x',right:'y',count:1,last:1}],dt_xp_v1:9}});await reg(p);
  let c=0;await p.route('**/documents:commit*',r=>/state/.test(r.request().postData())&&++c>1?r.abort():r.continue());assert.equal(await join(p),false);
  assert.ok((await store(p,'dt_sync_v1')).left.parts.length>=3);assert.deepEqual(await words(p),['a']);await p.unroute('**/documents:commit*');
  await p.reload();await p.waitForFunction(()=>{const s=JSON.parse(localStorage.getItem('dt_sync_v1'));return s.at&&!s.left},null,{timeout:15000});
  assert.equal(await store(p,'dt_xp_v1'),9);assert.ok((await docs(await uid(p))).length>=4);
});
test('another person signs in on the same device: the progress stays apart, and a copy can be brought back',async()=>{
  const p=await device({seed:{dt_profile_v1:profile,dt_words_v1:[word('annas')],dt_xp_v1:50}});await reg(p);await join(p);
  const other=await device({seed:{dt_profile_v1:{...profile,nameLat:'Bert'},dt_words_v1:[word('berts')]}}),bert=await reg(other);await join(other);
  await p.evaluate(()=>DT.sync.leave());assert.deepEqual(await words(p),['annas']);await enter(p,bert);assert.equal(await p.evaluate(()=>DT.sync.now()),false);
  assert.deepEqual(await words(p),['annas']);await p.evaluate(()=>DT.acctUI.after());await p.waitForFunction(()=>/أيّ/.test(document.querySelector('#ac-h').textContent));
  assert.match(await p.locator('#acctsheet').textContent(),/حساب آخر/);
  assert.ok(await join(p,'account'));assert.deepEqual(await words(p),['berts']);assert.equal((await store(p,'dt_profile_v1')).nameLat,'Bert');assert.equal(await store(p,'dt_xp_v1'),null);
  await sync(other);assert.deepEqual(await words(other),['berts']);
  await p.evaluate(async()=>{const l=await DT.sync.copies();await DT.sync.restore(l[0])});assert.deepEqual(await words(p),['annas']);assert.equal(await store(p,'dt_xp_v1'),50);
});
test('signing out of a shared computer leaves nothing behind, but not before all has arrived',async()=>{
  const p=await device({seed:{dt_profile_v1:profile,dt_words_v1:[word('a')],dt_key:'SECRET'}}),mail=await reg(p);await join(p);await p.evaluate(()=>{DT.addWord({de:'spät',ar:'م'})});
  await p.route('**/documents**',r=>r.abort());assert.equal(await failsWith(p,()=>DT.sync.leave({wipe:true})),'network');assert.equal((await words(p)).length,2);await p.unroute('**/documents**');
  assert.equal(await p.evaluate(async()=>{await DT.sync.leave({wipe:true});return Object.keys(localStorage).filter(k=>/^dt_/.test(k)).length}),0);
  const q=await device({seed:{}});await enter(q,mail);await join(q);assert.equal((await words(q)).length,2);
});
test('wrong password, taken address, forgotten password',async()=>{
  const p=await device(),mail=await reg(p);await p.evaluate(()=>DT.acct.signOut());
  assert.equal(await failsWith(p,m=>DT.acct.signIn(m,'wrong-password'),mail),'login');assert.equal(await failsWith(p,m=>DT.acct.signIn(m,'wrong-password'),address()),'login');
  assert.equal(await failsWith(p,m=>DT.acct.signUp(m,'another-password'),mail),'exists');assert.equal(await failsWith(p,()=>DT.acct.signUp('x','another-password')),'email');
  assert.equal(await failsWith(p,m=>DT.acct.resetPw(m),mail),'ok');assert.equal(await failsWith(p,m=>DT.acct.resetPw(m),address()),'ok');
  await fetch((await code(mail,'PASSWORD_RESET')).oobLink+'&newPassword=brand-new-password');
  assert.equal(await failsWith(p,([m,w])=>DT.acct.signIn(m,w),[mail,PW]),'login');assert.equal(await failsWith(p,m=>DT.acct.signIn(m,'brand-new-password'),mail),'ok');
});
test('usernames: after the address is confirmed, one owner, changing frees the old one',async()=>{
  const p=await device(),a=await reg(p),name='u'+Date.now().toString(36);const take=x=>DT.acct.setProfile(x,'Name');
  assert.equal(await failsWith(p,take,name),'unverified');await verify(p,a);assert.equal(await failsWith(p,take,'Nein!'),'name');assert.equal(await failsWith(p,take,'admin'),'name');assert.equal(await failsWith(p,take,name),'ok');
  const q=await device(),b=await reg(q);await verify(q,b);assert.equal(await failsWith(q,take,name),'taken');
  assert.equal(await failsWith(p,take,name+'2'),'ok');assert.equal(await failsWith(q,take,name),'ok');
  /* reaching for somebody else's documents with a valid sign-in */
  const u=await uid(p);for(const x of['accounts/'+u,'accounts/'+u+'/state/dt_words','profiles/'+u])assert.equal(await failsWith(q,x=>DT.acct.get(x),x),'denied');
});
test('sign out everywhere, a removed device, a changed password',async()=>{
  const [p,q,mail]=await pair({dt_words_v1:[word('a')]});await p.waitForTimeout(2100);
  await p.evaluate(w=>DT.acct.signOutAll(w),PW);await sync(p);assert.equal(await q.evaluate(()=>DT.sync.now()),false);assert.equal(await q.evaluate(()=>DT.acct.user().expired),true);assert.deepEqual(await words(q),['a']);
  await enter(q,mail);await sync(q);const l=await p.evaluate(()=>DT.sync.devices());assert.equal(l.length,2);assert.equal(l[0].me,true);
  await p.evaluate(id=>DT.sync.removeDevice(id),l[1].id);assert.equal(await q.evaluate(()=>DT.sync.now()),false);assert.equal(await q.evaluate(()=>DT.acct.user()),null);assert.deepEqual(await words(q),['a']);
  assert.equal(await failsWith(p,()=>DT.acct.changePw('wrong-password','new-long-password')),'login');await p.evaluate(w=>DT.acct.changePw(w,'new-long-password'),PW);await sync(p);
  assert.equal(await failsWith(q,([m,w])=>DT.acct.signIn(m,w),[mail,PW]),'login');
});
test('deleting the account removes every document and keeps the progress here',async()=>{
  const p=await device({seed:{dt_profile_v1:profile,dt_words_v1:[word('a')]}}),mail=await reg(p),name='d'+Date.now().toString(36);await verify(p,mail);await p.evaluate(x=>DT.acct.setProfile(x,''),name);await join(p);const u=await uid(p);
  assert.equal(await failsWith(p,()=>DT.acct.remove('wrong-password')),'login');assert.ok((await docs(u)).length);
  await p.evaluate(async w=>{await DT.acct.remove(w);await DT.sync.detach()},PW);
  for(const x of['accounts/'+u,'profiles/'+u,'usernames/'+name])assert.equal((await fetch(`http://127.0.0.1:8080/v1/projects/${PROJ}/databases/(default)/documents/${x}`,{headers:{Authorization:'Bearer owner'}})).status,404,x);
  assert.equal((await docs(u)).length,0);assert.deepEqual(await words(p),['a']);assert.equal(await failsWith(p,([m,w])=>DT.acct.signIn(m,w),[mail,PW]),'login');
});
test('one account, two apps under one address: signed in to both, progress kept apart, asked again before anything moves',async()=>{
  const p=await device({seed:{dt_profile_v1:profile,dt_words_v1:[word('haus')]}});await reg(p);await join(p);
  await p.goto(url+'mini/');await p.waitForFunction(()=>window.DT&&DT.acctUI);assert.ok(await p.evaluate(()=>DT.acct.user().uid));
  assert.equal(await p.evaluate(()=>DT.sync.now()),false);assert.equal(await p.evaluate(()=>DT.sync.remoteCounts()),null);
  await p.evaluate(()=>{DT.addWord({de:'house',ar:'x'})});await join(p);
  const ids=(await docs(await uid(p))).map(d=>d.name.split('/').pop()),store=await p.evaluate(()=>LANG.app.store);assert.ok(ids.includes('dt_words')&&ids.includes(store+'_words'));
  assert.deepEqual(await p.evaluate(()=>[...DT.S.words.values()].map(w=>w.de)),['house']);assert.deepEqual(await words(p),['haus']);
});
test('every screen opens without an error, as a guest and signed in; nothing is blocked by the content policy',async()=>{
  for(const signed of[false,true]){const p=await device({seed:{dt_profile_v1:profile,dt_words_v1:[word('haus')],dt_days_v1:{[day(1)]:{mins:7,sent:2}}}}),blocked=[];p.on('console',m=>{if(/Content Security Policy/.test(m.text()))blocked.push(m.text())});
    if(signed){await reg(p);await join(p)}
    for(const v of['today','learnhub','path','grammar','learn','stories','chat','live','pron','skills','bridge','exam','review','book','graph','progress','settings']){await p.evaluate(v=>DT.show(v),v);await p.waitForTimeout(120);assert.equal(await p.evaluate(v=>document.querySelector('#v-'+v)?.hidden,v),false,v)}
    for(const g of await p.locator('[data-g]').all())await g.evaluate(b=>b.click());
    assert.deepEqual([p.errors,blocked],[[],[]]);
    assert.equal(await p.evaluate(()=>new Promise(r=>{const s=document.createElement('script');s.textContent='window.evil=1';document.body.append(s);setTimeout(()=>r(window.evil),50)})),undefined);assert.equal(blocked.length,1)}
});
test('the label of the progress tab stays «تقدّمي» in the masculine form',async()=>{
  const p=await device();assert.match(await p.locator('.bnav').textContent(),/تقدّمي/);assert.equal(await p.evaluate(()=>DT.masc('يمكنكِ أن تقدّمي نفسكِ')),'يمكنك أن تقدّم نفسك');
});

/* ---------- profiles and following ---------- */
const member=async(name,{seed={dt_profile_v1:profile},find=true,more={}}={})=>{const p=await device({seed}),m=await reg(p);await verify(p,m);await join(p);await p.evaluate(([n,o])=>DT.acct.setProfile(n,n.toUpperCase(),o),[name,{find,...more}]);p.id=await uid(p);p.mail=m;return p};
const raw=async(path)=>{const r=await fetch(`http://127.0.0.1:8080/v1/projects/${PROJ}/databases/(default)/documents/${path}`,{headers:{Authorization:'Bearer owner'}});return r.status===404?null:r.json()};
const tag=()=>'u'+Date.now().toString(36)+(n++);
const friends=async p=>{await p.evaluate(()=>{DT.show('progress');DT.progressShow('friends')});await p.waitForFunction(()=>document.querySelector('#social .card')&&!document.querySelector('#social .typing'))};
const heading=(p,re)=>p.waitForFunction(r=>new RegExp(r).test((document.querySelector('#ac-h')||{}).textContent),re);
const sheet=p=>p.locator('#acctsheet').innerText();
const search=async(p,name)=>{await p.fill('#social input[type=text]',name);await p.click('#social button[type=submit]');await p.waitForFunction(()=>document.querySelector('#acctsheet')?.hidden===false&&!document.querySelector('#acctsheet .typing'))};

test('following through the screens: search, request, accept, and only the shown parts are visible',async()=>{
  const an=tag(),bn=tag(),a=await member(an,{seed:{dt_profile_v1:profile,dt_words_v1:[word('haus'),word('baum')],dt_days_v1:{[day(1)]:{mins:125,sent:3}}}}),b=await member(bn,{find:false});
  await friends(a);await a.locator('#social .btn').first().click();await heading(a,'والخصوصية');await a.locator('[data-part=words]').waitFor();
  assert.deepEqual(await a.locator('#acctsheet select').evaluateAll(l=>l.map(s=>s.value)),Array(6).fill('me'));
  await a.selectOption('[data-part=words]','everyone');await a.selectOption('[data-part=time]','followers');await a.waitForFunction(()=>/حُفظ/.test(document.querySelector('#acctsheet [role=status]').textContent));await a.evaluate(()=>DT.social.sections());
  assert.deepEqual(Object.keys((await raw(`profiles/${a.id}/sections`)).documents.reduce((o,d)=>({...o,[d.name.split('/').pop()]:1}),{})).sort(),['time','words']);
  await friends(b);await search(b,'@'+an.toUpperCase());let t=await sheet(b);assert.match(t,/2 كلم|كلمتان|كلمتين/);assert.doesNotMatch(t,/وقت التعلّم/);
  await b.locator('#acctsheet .acts .btn').click();await b.waitForFunction(()=>/ينتظر الموافقة/.test(document.querySelector('#acctsheet').textContent));assert.ok(await raw(`requests/${b.id}_${a.id}`));
  await a.evaluate(()=>DT.acctUI.close());await friends(a);await a.locator('#soAsk .mini').first().waitFor();await a.waitForFunction(()=>document.querySelector('[data-g=friends]').dataset.count);assert.equal(await a.locator('[data-g=friends]').getAttribute('data-count'),'1');
  await a.locator('#soAsk .mini').first().click();await a.waitForFunction(()=>!document.querySelector('#soAsk'));assert.ok(await raw(`follows/${b.id}_${a.id}`));assert.equal(await raw(`requests/${b.id}_${a.id}`),null);
  await b.evaluate(()=>DT.acctUI.close());await search(b,an);t=await sheet(b);assert.match(t,/وقت التعلّم/);assert.match(t,/إلغاء المتابعة/);
  await b.evaluate(()=>DT.acctUI.close());await b.locator('[data-list=following] summary').click();await b.locator('[data-list=following] .soopen').waitFor();assert.match(await b.locator('[data-list=following]').innerText(),new RegExp(an));
  await a.locator('[data-list=followers] summary').click();await a.locator('[data-list=followers] li .acts .mini').click();await a.waitForFunction(()=>!document.querySelector('[data-list=followers] li'));assert.equal(await raw(`follows/${b.id}_${a.id}`),null);
  assert.deepEqual([...a.errors,...b.errors],[]);
});
test('hidden, paused, blocked and missing profiles give one and the same answer',async()=>{
  const an=tag(),bn=tag(),a=await member(an),b=await member(bn),ask=()=>b.evaluate(n=>DT.social.find(n),an);assert.ok(await ask());
  await a.evaluate(()=>DT.acct.setStatus('paused'));assert.equal(await ask(),null);await a.evaluate(()=>DT.acct.setStatus('active'));assert.ok(await ask());
  await b.evaluate(async n=>DT.social.follow(await DT.social.find(n)),an);await a.evaluate(id=>DT.social.block(id),b.id);
  assert.equal(await ask(),null);assert.equal(await raw(`requests/${b.id}_${a.id}`),null);assert.equal(await b.evaluate(()=>DT.social.find('nobody_here')),null);
  await friends(a);await a.locator('[data-list=blocks] summary').click();await a.locator('[data-list=blocks] li').waitFor();assert.match(await a.locator('[data-list=blocks]').innerText(),new RegExp(bn));
  await a.locator('[data-list=blocks] .mini').first().click();await a.waitForFunction(()=>!document.querySelector('[data-list=blocks] li'));assert.ok(await ask());
  await a.evaluate(async()=>{const p=await DT.acct.profile();await DT.acct.setProfile(p.username,p.name,{find:false})});assert.equal(await ask(),null);
  await friends(b);await search(b,an);const hidden=await sheet(b);await b.evaluate(()=>DT.acctUI.close());await search(b,'nobody_here');assert.equal(await sheet(b),hidden);
});
test('the shown numbers follow the progress after a sync, and a part hidden on another device stays hidden',async()=>{
  const an=tag(),a=await member(an,{seed:{dt_profile_v1:profile,dt_words_v1:[word('haus')]}}),num=async()=>{const d=await raw(`profiles/${a.id}/sections/words`);return d&&+d.fields.dt.integerValue};
  await a.evaluate(()=>DT.social.setPart('words','followers'));assert.equal(await num(),1);
  await a.evaluate(()=>DT.addWord({de:'Tisch',ar:'x'}));await sync(a);for(let i=0;i<20&&await num()!==2;i++)await a.waitForTimeout(100);assert.equal(await num(),2);
  const q=await device({seed:{}});await enter(q,a.mail);await join(q);await q.evaluate(()=>DT.social.setPart('words','me'));assert.equal(await raw(`profiles/${a.id}/sections/words`),null);
  await a.evaluate(()=>DT.addWord({de:'Stuhl',ar:'x'}));await sync(a);await a.waitForTimeout(600);assert.equal(await raw(`profiles/${a.id}/sections/words`),null);
});
test('changing the username keeps the privacy choices; export and deletion cover profile, follows, requests and blocks',async()=>{
  const an=tag(),bn=tag(),cn=tag(),a=await member(an),b=await member(bn,{more:{open:true}}),c=await member(cn);
  await a.evaluate(n=>DT.acct.setProfile(n,'New'),an+'x');assert.equal((await raw(`profiles/${a.id}`)).fields.find.booleanValue,true);
  await a.evaluate(()=>DT.social.setPart('bio','everyone','<img src=x onerror=alert(1)>'));
  await a.evaluate(async([b,c])=>{await DT.social.follow(await DT.social.find(b));const p=await DT.social.find(c);await DT.social.report(p,'spam','x');await DT.social.block(p.uid)},[bn,cn]);
  await b.evaluate(async n=>DT.social.follow(await DT.social.find(n)),an+'x');assert.ok(await raw(`follows/${a.id}_${b.id}`));
  await b.evaluate(id=>DT.social.open({uid:id}),a.id);await b.waitForFunction(()=>document.querySelector('.sobio'));assert.equal(await b.locator('#acctsheet img').count(),0);assert.match(await b.locator('.sobio').textContent(),/<img/);
  const e=await a.evaluate(()=>DT.sync.exportAccount());assert.deepEqual([e.shown.following.length,e.shown.requests.length,e.shown.blocks.length,Object.keys(e.shown.parts)],[1,1,1,['bio']]);
  await a.evaluate(w=>DT.acct.remove(w),PW);
  for(const x of[`accounts/${a.id}`,`accounts/${a.id}/limits/social`,`profiles/${a.id}`,`profiles/${a.id}/sections/bio`,`usernames/${an}x`,`follows/${a.id}_${b.id}`,`requests/${b.id}_${a.id}`,`blocks/${a.id}_${c.id}`])assert.equal(await raw(x),null,x);
});
test('people who want nothing of this: no profile is needed, and a guest sends no request',async()=>{
  const g=await device(),asked=[];g.on('request',r=>{if(/9099|8080/.test(r.url()))asked.push(r.url())});await friends(g);assert.match(await g.locator('#social').innerText(),/اختياري تماماً/);
  await g.goto(url+'?u=somebody');await g.waitForFunction(()=>window.DT&&DT.social&&document.querySelector('#acctsheet'));assert.match(await sheet(g),/يلزم حساب/);assert.ok(!g.url().includes('?u='));assert.deepEqual(asked,[]);
  const pub=await device({dev:false});await pub.goto(url+'?u=somebody');await pub.waitForFunction(()=>window.DT&&DT.social);assert.match(await pub.locator('#acctsheet').innerText(),/كل الدروس تعمل بلا حساب/);
  await pub.evaluate(()=>{DT.show('progress');DT.progressShow('friends')});assert.equal(await pub.locator('#social .btn').count(),2); // an offer, nothing more
});

/* ---------- achievements, feed, notifications ---------- */
const follows=async(b,an)=>{await b.evaluate(async n=>DT.social.follow(await DT.social.find(n)),an)};
const rich={dt_profile_v1:profile,dt_words_v1:Array.from({length:112},(_,i)=>word('wort'+i)),dt_days_v1:{[day(1)]:{mins:77,sent:3}}};
test('an achievement is shown only after a tap, says nothing else, reaches the feed, and can be taken back',async()=>{
  const an=tag(),bn=tag(),a=await member(an,{seed:rich,more:{open:true}}),b=await member(bn);await follows(b,an);
  await friends(a);await a.locator('.achbtn',{hasText:'100 كلمة'}).waitFor();assert.equal((await raw(`posts/${a.id}_dt_w100`)),null);
  await a.locator('.achbtn',{hasText:'100 كلمة'}).click();await a.locator('.achcard').waitFor();assert.doesNotMatch(await sheet(a),/112|77/);await a.locator('#acctsheet .btn').first().click();await a.waitForFunction(()=>/إلغاء النشر/.test(document.querySelector('#acctsheet').textContent));
  const d=await raw(`posts/${a.id}_dt_w100`);assert.deepEqual(Object.keys(d.fields).sort(),['app','by','created','m','type','vis']);assert.equal(d.fields.vis.stringValue,'followers');
  await friends(b);await b.locator('#achFeed summary').click();await b.locator('.achrow').waitFor();assert.match(await b.locator('.achrow').innerText(),/100 كلمة/);
  await b.locator('.achrow .mini').first().click();await b.waitForFunction(()=>!document.querySelector('.achrow'));await b.evaluate(async()=>DT.notify.save({hid:[]}));
  const c=await member(tag());assert.deepEqual(await c.evaluate(async i=>[(await DT.achievements.shownBy(i,false)).length,(await DT.achievements.postsOf([i],DT.achievements.month())).length],a.id),[0,0]);
  await a.locator('#acctsheet .mini',{hasText:'إلغاء النشر'}).click();await a.waitForFunction(()=>/انشر/.test(document.querySelector('#acctsheet .btn')?.textContent));assert.equal(await raw(`posts/${a.id}_dt_w100`),null);
  assert.equal(await b.evaluate(async i=>(await DT.achievements.postsOf([i],DT.achievements.month())).length,a.id),0);assert.deepEqual([...a.errors,...b.errors],[]);
});
test('the feed of several people survives one who paused, newest first, and a muted person is left out',async()=>{
  const ns=[tag(),tag(),tag()],ps=await Promise.all(ns.map(n=>member(n,{more:{open:true}}))),b=await member(tag());for(const n of ns)await follows(b,n);
  for(const p of ps)await p.evaluate(()=>DT.achievements.setVis('first','followers'));
  const get=()=>b.evaluate(async i=>(await DT.achievements.postsOf(i,DT.achievements.month())).map(p=>p.by),ps.map(p=>p.id));assert.deepEqual(await get(),ps.map(p=>p.id).reverse());
  await ps[1].evaluate(()=>DT.acct.setStatus('paused'));assert.deepEqual(await get(),[ps[2].id,ps[0].id]);
  await b.evaluate(i=>DT.notify.add('mute',i),ps[0].id);await friends(b);await b.locator('#achFeed summary').click();await b.locator('.achrow').first().waitFor();assert.equal(await b.locator('.achrow').count(),1);
});
test('a public link opens without an account, names nobody by itself, and stops when the achievement is taken back',async()=>{
  const a=await member(tag(),{seed:rich}),t=await a.evaluate(()=>DT.achievements.makeLink('w100',''));assert.match(t,/^[A-Za-z0-9]{24}$/);
  const pub=JSON.stringify((await raw('shares/'+t)).fields);assert.ok(!pub.includes(a.id));
  const g=await device({dev:false});await g.goto(url+'?a='+t);await g.locator('.achcard').waitFor();assert.match(await g.locator('.achcard').innerText(),/100 كلمة/);assert.ok(!g.url().includes(t));
  await a.evaluate(()=>DT.achievements.setVis('w100','me'));assert.equal(await raw('shares/'+t),null);await g.goto(url+'?a='+t);await g.waitForFunction(()=>/لم يعد يعمل/.test((document.querySelector('#acctsheet')||{}).textContent));assert.deepEqual(g.errors,[]);
  assert.ok(await a.evaluate(async()=>(await DT.achievements.picture('w100','dt','Sami')).size)>9000);
});
test('notifications: request, acceptance, new device; read, deleted and switched off stay so on every device; nothing twice',async()=>{
  const an=tag(),a=await member(an),b=await member(tag()),kinds=p=>p.evaluate(async()=>{await DT.notify.collect();return DT.notify.unread().map(x=>x.kind)});
  await follows(b,an);assert.deepEqual(await kinds(a),['request']);assert.deepEqual(await kinds(a),['request']);await a.evaluate(i=>DT.social.accept(i),b.id);assert.deepEqual(await kinds(a),[]);assert.deepEqual(await kinds(b),['accepted']);
  await a.evaluate(()=>DT.achievements.setVis('first','followers'));assert.deepEqual(await kinds(b),['accepted']); // achievements only for those who want them
  await b.evaluate(()=>DT.notify.save({off:[]}));assert.deepEqual((await kinds(b)).sort(),['accepted','post']);
  await b.evaluate(()=>DT.notify.open());await b.locator('.acnews li.new').first().waitFor();assert.equal(await b.locator('.acnews li').count(),2);await b.locator('.acnews [data-kind=accepted] .mini').click();await b.waitForFunction(()=>document.querySelectorAll('.acnews li').length===1);
  await b.locator('#acctsheet .mini',{hasText:'الكل مقروء'}).click();await b.waitForFunction(()=>document.querySelector('.acnews li')&&!document.querySelector('.acnews li.new'));
  const q=await device({seed:{}});await enter(q,b.mail);assert.deepEqual(await kinds(q),[]);assert.deepEqual(await q.evaluate(async()=>(await DT.notify.collect()).map(x=>x.kind)),['post']);
  await a.evaluate(i=>DT.social.block(i),b.id);assert.deepEqual(await b.evaluate(async()=>(await DT.notify.collect()).map(x=>x.kind)),[]);assert.deepEqual([...a.errors,...b.errors,...q.errors],[]);
});
test('deleting while syncs run in two tabs leaves nothing behind',async()=>{
  const p=await device({seed:{dt_profile_v1:profile,dt_xp_v1:5}});await reg(p);await join(p);const u=await uid(p),tab=await p.context().newPage();await tab.goto(url);await tab.waitForFunction(()=>window.DT&&DT.acctUI);
  await tab.evaluate(()=>{window.t=setInterval(()=>DT.sync.now().catch(()=>{}),30)});assert.equal(await failsWith(p,w=>{const t=setInterval(()=>DT.sync.now().catch(()=>{}),30);return DT.acct.remove(w).finally(()=>clearInterval(t))},PW),'ok');
  assert.equal((await docs(u)).length,0);assert.equal(await raw('accounts/'+u),null);assert.equal(await p.evaluate(()=>DT.acct.user()),null);
});
test('deleting the account also ends achievements, public links and the notes about notifications',async()=>{
  const a=await member(tag(),{seed:rich}),t=await a.evaluate(async()=>{await DT.achievements.setVis('w100','everyone');await DT.notify.save({off:[]});return DT.achievements.makeLink('w100','S')});
  const e=await a.evaluate(()=>DT.sync.exportAccount());assert.deepEqual([e.shown.achievements.length,e.shown.links.length],[1,1]);
  await a.evaluate(w=>DT.acct.remove(w),PW);for(const x of['posts/'+a.id+'_dt_w100','shares/'+t,`accounts/${a.id}/shares/${t}`,`accounts/${a.id}/inbox/main`,'accounts/'+a.id])assert.equal(await raw(x),null,x);
});

/* Google's own page is played by the test; the account is made by the emulator, which takes an unsigned id token */
async function withGoogle(p,who){
  const g={who,asked:null};
  await p.route('**/accounts:createAuthUri*',r=>{g.asked=JSON.parse(r.request().postData());return r.fulfill({json:{authUri:'https://accounts.google.com/o/oauth2/auth?x=1'},headers:{'access-control-allow-origin':'*'}})});
  await p.route('https://accounts.google.com/**',r=>r.fulfill({status:302,headers:{location:g.asked.continueUri+(g.who?'?state=s&code=c1':'?error=access_denied&state=s')}}));
  await p.route('**/accounts:signInWithIdp*',async r=>{const b=JSON.parse(r.request().postData());g.sent=b;const id=JSON.stringify({sub:'g-'+g.who,email:g.who,email_verified:true});
    await r.continue({postData:JSON.stringify({requestUri:'http://localhost',returnSecureToken:true,postBody:'providerId=google.com&id_token='+encodeURIComponent(id)})})});
  return g;
}
const headed=(p,re)=>p.waitForFunction(x=>window.DT&&DT.acctUI&&new RegExp(x).test(document.querySelector('#ac-h')?.textContent||''),re);
const tapGoogle=p=>p.locator('#acctsheet button',{hasText:'Google'}).click();
test('Google: agree first, then an account; the same person comes back on a second device; no password is asked for',async()=>{
  const mail=address(),p=await device({seed:{dt_profile_v1:profile,dt_xp_v1:7}}),g=await withGoogle(p,mail);
  await p.evaluate(()=>DT.acctUI.signin());await tapGoogle(p);await headed(p,'إنشاء حساب');
  assert.equal(p.url().split('#')[0],url);assert.equal(g.asked.oauthScope,'openid email');assert.equal(g.sent.sessionId,g.asked.sessionId);assert.match(g.sent.requestUri,/auth\.html\?state=s&code=c1$/);
  assert.equal(await p.evaluate(()=>DT.acct.user()),null);assert.equal(await p.evaluate(()=>Object.keys(sessionStorage).filter(k=>k.startsWith('acct_')).length),0);
  await p.check('#acctsheet input[type=checkbox]');await p.click('#acctsheet button[type=submit]');await headed(p,'ننقل');await p.locator('#acctsheet .acts .btn').first().click();await headed(p,'أمان');
  const u=await p.evaluate(()=>DT.acct.user());assert.deepEqual([u.google,u.verified,u.email],[true,true,mail]);assert.equal(await p.locator('#acctCard .acmenu',{hasText:'كلمة السر'}).count(),0);
  const q=await device({seed:{}});await withGoogle(q,mail);await q.evaluate(()=>DT.acctUI.signin());await tapGoogle(q);await headed(q,'محفوظ');assert.equal(await uid(q),u.uid);await join(q);assert.equal(await store(q,'dt_xp_v1'),7);
  // sign out everywhere else: Google confirms, the older session ends, this one stays
  await p.waitForTimeout(2100);await p.evaluate(()=>{DT.acctUI.close();DT.show('settings')});await p.locator('#acctCard .mini',{hasText:'أجهزتي'}).click();await p.locator('#acctsheet summary').click();await tapGoogle(p);await headed(p,'أجهزتكِ|أجهزتك');
  await p.locator('#acctsheet button[type=submit]').click();await p.waitForFunction(()=>/خرجت كل/.test(document.body.textContent));await sync(p);
  assert.equal(await q.evaluate(()=>DT.sync.now()),false);assert.equal(await q.evaluate(()=>DT.acct.user().expired),true);
  // deleting: another Google account changes nothing, the right one is let through
  await p.reload();await p.waitForFunction(()=>window.DT&&DT.acctUI);g.who=address();const del=async()=>{await p.evaluate(()=>DT.show('settings'));await p.locator('#acctCard .mini.del').click();await tapGoogle(p)};
  assert.equal(await failsWith(p,()=>DT.acct.remove('')),'again');await del();await headed(p,'Google');assert.equal(await uid(p),u.uid);await p.evaluate(()=>DT.acctUI.close());
  g.who=mail;await del();await headed(p,'حذف');await p.check('#acctsheet input[type=checkbox]');await p.locator('#acctsheet button[type=submit]').click();await p.waitForFunction(()=>!DT.acct.user());
  assert.equal((await docs(u.uid)).length,0);assert.equal(await store(p,'dt_xp_v1'),7);assert.deepEqual([...p.errors,...q.errors],[]);
});
test('Google: cancelled or refused leaves nothing behind, and a stray answer does nothing',async()=>{
  const p=await device(),g=await withGoogle(p,'');
  await p.evaluate(()=>DT.acctUI.register());await tapGoogle(p);await p.waitForFunction(()=>window.DT&&DT.acctUI&&/لم يكتمل/.test(document.body.textContent));assert.equal(await p.evaluate(()=>DT.acct.user()),null);
  g.who=address();await p.evaluate(()=>DT.acctUI.register());await tapGoogle(p);await headed(p,'إنشاء حساب');await p.locator('#acctsheet .btn',{hasText:'شكراً'}).click();await p.waitForTimeout(500);assert.equal(await p.evaluate(()=>DT.acct.user()),null);
  const left=await(await fetch(`http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/${PROJ}/accounts:query`,{method:'POST',headers:{Authorization:'Bearer owner','content-type':'application/json'},body:'{}'})).json();assert.ok(!(left.userInfo||[]).some(x=>x.email===g.who));
  g.sent=null;await p.goto(url+'auth.html?code=evil&state=s');await p.waitForFunction(()=>window.DT&&DT.acctUI);assert.equal(g.sent,null);assert.equal(await p.evaluate(()=>DT.acct.user()),null);
  await p.evaluate(()=>sessionStorage.setItem('acct_go',JSON.stringify({sid:'x',then:'',t:Date.now(),back:'https://example.com/'})));await p.goto(url+'auth.html?error=x');await p.waitForFunction(()=>window.DT&&DT.acctUI);assert.equal(new URL(p.url()).origin,new URL(url).origin);assert.deepEqual(p.errors,[]);
});
