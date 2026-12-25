#!/usr/bin/env node
/* Makes the missing recordings by itself (docs/audio-auto.md): .github/workflows/audio-auto.yml calls it every hour.
     node tools/audio-auto.mjs gate     is it time? (due=true in $GITHUB_OUTPUT)
     node tools/audio-auto.mjs          opens «استوديو الأصوات» in Chrome, lets it work, and leaves the result on the branch «audio-pending»
   Nothing is published: Ammar fetches the recordings in the studio, listens and uploads them.
   Env: GEMINI_API_KEY (one key a line), GITHUB_TOKEN, GITHUB_REPOSITORY, PLAYWRIGHT (folder of playwright-core), CHROME, MINUTES.
   The log is public: ids and counts only, never a key. */
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import http from 'node:http';import vm from 'node:vm';
import {spawnSync} from 'node:child_process';import {fileURLToPath,pathToFileURL} from 'node:url';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const box={module:{exports:{}},Intl,Date};vm.runInNewContext(fs.readFileSync(path.join(ROOT,'js/autogen.js'),'utf8'),box);
export const Auto=box.module.exports;
const json=(f,d)=>{try{return JSON.parse(fs.readFileSync(f,'utf8'))}catch{return d}};
const keysOf=t=>[...new Set(String(t||'').split(/[\s,;]+/).filter(Boolean))];
/* no key and no token in the log or on the branch */
const clean=(t,secrets)=>{t=String(t);for(const s of secrets)if(s)t=t.split(s).join('***');return t.replace(/([?&]key=)[^&\s"']+/g,'$1***').replace(/AIza[\w-]{20,}|AQ\.[\w-]{10,}/g,'***').slice(0,400)};

export const isDue=(plan,state,now=Date.now())=>!!plan&&!!plan.git&&Auto.due(plan,state&&state.last&&state.last.at,now);

/* ---------- the branch, in a folder of its own ---------- */
function branch(remote,token){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pending-')),env={...process.env,GIT_TERMINAL_PROMPT:'0',...(token?{GIT_CONFIG_COUNT:'1',GIT_CONFIG_KEY_0:'http.https://github.com/.extraheader',GIT_CONFIG_VALUE_0:'AUTHORIZATION: basic '+Buffer.from('x-access-token:'+token).toString('base64')}:{})};
  const git=(...a)=>{const r=spawnSync('git',a,{cwd:dir,env,encoding:'utf8',maxBuffer:1<<28});return{ok:r.status===0,out:r.stdout||'',err:r.stderr||''}},must=(...a)=>{const r=git(...a);if(!r.ok)throw new Error(`git ${a[0]}: ${r.err.trim().split('\n').pop()}`);return r.out.trim()};
  must('init','-q');must('config','user.name','github-actions[bot]');must('config','user.email','41898282+github-actions[bot]@users.noreply.github.com');
  let head='';
  const fetch=()=>{must('fetch','-q','--depth','1',remote,`+refs/heads/${Auto.BRANCH}:refs/pend`);head=must('rev-parse','refs/pend')};
  const own=f=>f==='auto.json'||/^device-[\w-]+\.json$/.test(f); /* written by the studio, never by the job */
  return{dir,open(){fetch();must('checkout','-q','-f','-B','work','refs/pend')},
    read:()=>({plan:json(path.join(dir,'auto.json'),null),index:json(path.join(dir,'index.json'),{clips:{},raws:{}}),state:json(path.join(dir,'state.json'),{}),devices:fs.readdirSync(dir).filter(f=>/^device-/.test(f)).map(f=>json(path.join(dir,f),null)).filter(Boolean)}),
    /* the newest files of the studio, then one commit without a past, so that recordings fetched long ago do not stay in the repository */
    push(write){for(let k=1;;k++){
      for(const f of must('ls-tree','--name-only','refs/pend').split('\n').filter(own))fs.writeFileSync(path.join(dir,f),must('show','refs/pend:'+f)+'\n');
      write();must('add','-A');const tree=must('write-tree'),c=must('commit-tree',tree,'-m','Automatic recordings, waiting to be checked');
      const r=git('push','-q',`--force-with-lease=refs/heads/${Auto.BRANCH}:${head}`,remote,`${c}:refs/heads/${Auto.BRANCH}`);if(r.ok)return;
      if(k>4)throw new Error('git push: '+r.err.trim().split('\n').pop());fetch()}}};
}

/* ---------- the app in a browser ---------- */
const TYPES={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',mp3:'audio/mpeg',svg:'image/svg+xml',png:'image/png',woff2:'font/woff2',webmanifest:'application/json'};
const serve=root=>new Promise(res=>{const s=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));
  if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[f.split('.').pop()]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});s.listen(0,'127.0.0.1',()=>res(s))});

/* onRecord(record, bytes): every new recording, as soon as it is there. Returns how the run ended and all texts of the app */
async function record({root,keys,kinds,skip,minutes,onRecord,chromium,chrome,route,poll=15e3}){
  const srv=await serve(root),br=await chromium.launch({executablePath:chrome,args:['--no-sandbox']});
  try{
    const c=await br.newContext({serviceWorkers:'block',locale:'ar'});if(route)await route(c);
    await c.addInitScript(keys=>{window.DT_AUTO_JOB=true;const set=(k,v)=>localStorage.setItem(k,JSON.stringify(v));set('dt_lang_chosen',true);set('dt_profile_v1',{name:'Studio',nameLat:'Studio',goals:['dtz'],needs:[],level:'A1',goalMin:10,gender:'m',other:'',prof:'',planSet:true});set('dt_key',keys[0]);set('dt_keys_v1',keys.slice(1))},keys);
    const p=await c.newPage();await p.goto(`http://127.0.0.1:${srv.address().port}/?dev`,{waitUntil:'load'});await p.waitForFunction(()=>window.DT&&DT.audioStudioOpen);
    const open=await p.evaluate(async()=>{await DT.audioStudioOpen();return DT.studio?'':document.querySelector('#audioCard').textContent.slice(0,300)});if(open)throw new Error(open);
    const texts=await p.evaluate(()=>DT.studio.texts()),seen=new Map();
    const collect=async()=>{const list=await p.evaluate(async()=>(await DT.studio.clips()).map(c=>[c.id,c.made+(c.sure?'+':'')]));
      for(const[id,sig]of list){if(seen.get(id)===sig)continue;
        const x=await p.evaluate(async id=>{const c=(await DT.studio.clips()).find(c=>c.id===id),{mp3,pcm,...rest}=c,u=pcm?new Uint8Array(pcm.buffer,pcm.byteOffset,pcm.byteLength):mp3?new Uint8Array(await mp3.arrayBuffer()):null;let s='';if(u&&!(pcm&&c.sure))for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode(...u.subarray(i,i+0x8000));return{rest,b:btoa(s)}},id);
        seen.set(id,sig);if(x.b)await onRecord(x.rest,Buffer.from(x.b,'base64'),texts)}};
    await p.evaluate(([kinds,skip])=>{window.jobEnd=null;DT.studio.auto(kinds,skip).then(r=>{jobEnd=r||{end:'?'}},e=>{jobEnd={end:String(e&&e.message||e)}})},[kinds,skip]);
    const until=Date.now()+minutes*6e4;let end=null,late=false;
    while(!end){await new Promise(r=>setTimeout(r,poll));await collect();end=await p.evaluate(()=>jobEnd);
      if(!end&&!late&&Date.now()>until){late=true;await p.evaluate(()=>DT.studio.stop())}else if(!end&&Date.now()>until+5*6e4)end={end:'timeout'}}
    await collect();if(late)end.end='';return{end,texts};
  }finally{await br.close();srv.close()}
}

export async function run({root=ROOT,remote,token='',keys,minutes=70,now=()=>Date.now(),log=console.log,...browser}){
  const secrets=[...keys,token],b=branch(remote,token);
  try{
    b.open();const{plan,index,state,devices}=b.read();if(!isDue(plan,state,now())){log('Not due.');return null}
    const at=now(),last={at,made:0,failed:0,left:0,unclear:0,end:''},manifest=json(path.join(root,'audio/manifest.json'),{}),fresh={clips:{},raws:{}};let texts=null;
    if(!keys.length)last.end='no_key';
    else try{
      const skip=Auto.taken(Auto.prune(index,manifest,devices,null),devices,at);
      const r=await record({root,keys,kinds:plan.kinds,skip,minutes,...browser,onRecord:async(x,bytes,all)=>{
        const raw=/^raw:/.test(x.id),file=raw?`raw/${x.id.slice(4)}.pcm`:`clips/${x.id}.mp3`;if(!/^[\w/.-]+$/.test(file))throw new Error('bad id');
        fs.mkdirSync(path.join(b.dir,path.dirname(file)),{recursive:true});fs.writeFileSync(path.join(b.dir,file),bytes);const{id,...rest}=x;
        if(raw)fresh.raws[id]={...rest,texts:x.ids.map(i=>all[i]),path:file};else fresh.clips[id]={...rest,path:file};log(`${id}: ${Math.round(bytes.length/1024)} KB`)}});
      texts=r.texts;Object.assign(last,{made:r.end.made||0,failed:r.end.failed||0,left:r.end.left||0,unclear:r.end.unclear||0,end:clean(r.end.end||'',secrets)});
    }catch(e){last.end=clean(e&&e.message||e,secrets)}
    b.push(()=>{const d=b.read(),ix=Auto.prune({clips:{...d.index.clips,...fresh.clips},raws:{...d.index.raws,...fresh.raws}},manifest,d.devices,texts);
      const keep=new Set([...Object.values(ix.clips),...Object.values(ix.raws)].map(x=>x.path));
      for(const dir of['clips','raw'])if(fs.existsSync(path.join(b.dir,dir)))for(const f of fs.readdirSync(path.join(b.dir,dir)))if(!keep.has(`${dir}/${f}`))fs.rmSync(path.join(b.dir,dir,f));
      fs.writeFileSync(path.join(b.dir,'index.json'),JSON.stringify(ix)+'\n');fs.writeFileSync(path.join(b.dir,'state.json'),JSON.stringify({last})+'\n')});
    log(`Made ${last.made}, failed ${last.failed}, left ${last.left}, cuts to check ${last.unclear}.${last.end?' End: '+last.end:''}`);return last;
  }catch(e){throw new Error(clean(e&&e.message||e,secrets))}finally{fs.rmSync(b.dir,{recursive:true,force:true})}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(fs.realpathSync(process.argv[1])).href){
  const repo=process.env.GITHUB_REPOSITORY||'';
  if(process.argv[2]==='gate'){
    const read=async f=>{const r=await fetch(`https://raw.githubusercontent.com/${repo}/${Auto.BRANCH}/${f}`);if(r.status===404)return null;if(!r.ok)throw new Error('GitHub '+r.status);return r.json()};
    const due=isDue(await read('auto.json'),await read('state.json'));console.log(due?'It is time.':'Not yet.');if(process.env.GITHUB_OUTPUT)fs.appendFileSync(process.env.GITHUB_OUTPUT,`due=${due}\n`);
  }else{
    const keys=keysOf(process.env.GEMINI_API_KEY);for(const k of keys)console.log('::add-mask::'+k);
    const{chromium}=await import(pathToFileURL(path.join(process.env.PLAYWRIGHT,'index.mjs')).href);
    await run({remote:`https://github.com/${repo}.git`,token:process.env.GITHUB_TOKEN,keys,minutes:+process.env.MINUTES||70,chromium,chrome:process.env.CHROME||'/usr/bin/google-chrome'});
  }
}
