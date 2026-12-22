/* sync.js — keeps the progress of this app in the account (accounts/{uid}/state/{app}_{part}), and brings it to other devices.
   It starts only after the learner agreed (join). Merging is in merge.js; here is the part that must survive interruptions:
   - before a device joins, everything saved is copied aside (IndexedDB «safety»);
   - an upload replaces only the version it was merged with (updateTime), otherwise it merges again;
   - every upload has an id that stays in the document. When the answer was lost, the id shows whether it arrived,
     so minutes and points are never added twice;
   - what is practised while a sync runs is merged in once more before anything is written on the device. */
(()=>{
'use strict';
const D=window.DT,{store,SK}=D,M=window.DTMerge,A=D.acct;
const KEY='dt_sync_v1',PARTS=Object.keys(M.PARTS);
const st=()=>store.get(KEY,null)||{};const setSt=x=>{store.set(KEY,{...st(),...x});tell()};
const subs=[];let busy=false,error='';const tell=()=>{for(const f of subs)try{f()}catch(e){console.error(e)}};
const rid=()=>{const a='abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789',v=crypto.getRandomValues(new Uint8Array(20));return[...v].map(x=>a[x%a.length]).join('')};

/* ---------- this device's own store ---------- */
let dbP=null;
const idb=(mode,f)=>(dbP||(dbP=new Promise((res,rej)=>{const r=indexedDB.open(SK('dt-sync'),1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(A.fail('store'))})))
  .then(db=>new Promise((res,rej)=>{const t=db.transaction('kv',mode),q=f(t.objectStore('kv'));t.oncomplete=()=>res(q&&q.result);t.onerror=t.onabort=()=>rej(A.fail('store'))}));
const kv={get:k=>idb('readonly',s=>s.get(k)),put:(k,v)=>idb('readwrite',s=>s.put(v,k)),del:k=>idb('readwrite',s=>s.delete(k)),keys:()=>idb('readonly',s=>s.getAllKeys())};

/* ---------- localStorage <-> parts ---------- */
const read=k=>{const v=localStorage.getItem(SK(k));if(v==null)return undefined;try{return JSON.parse(v)}catch{return undefined}};
const snap=part=>{const o={};for(const k of M.PARTS[part]){const v=read(k);if(v!==undefined&&v!==null)o[k]=M.outgoing(k,v)}return o};
/* all or nothing: when the browser's storage is full, what was there comes back */
function apply(part,data){
  const undo=[];
  try{for(const k of M.PARTS[part]){const here=read(k),v=data[k]===undefined?undefined:M.incoming(k,data[k],here);if(M.eq(here,v))continue;
    undo.push([SK(k),localStorage.getItem(SK(k))]);v===undefined?localStorage.removeItem(SK(k)):localStorage.setItem(SK(k),JSON.stringify(v))}}
  catch{for(const[k,v]of undo)localStorage.removeItem(k);for(const[k,v]of undo)if(v!=null)localStorage.setItem(k,v);throw A.fail('full')}
  if(undo.length)D.reloadState();return undo.length;
}
const own=()=>{const p=SK('dt_'),o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith(p))o[k]=localStorage.getItem(k)}return o};
const SECRET=/_(key|gh_v1|txkey_v1|fb_auth_v1)$/;
async function safety(){const data=own();for(const k of Object.keys(data))if(SECRET.test(k)||k===SK(KEY))delete data[k];
  await kv.put('safety:'+Date.now(),{at:Date.now(),data});const old=(await kv.keys()).filter(k=>k.startsWith('safety:')).sort();for(const k of old.slice(0,-3))await kv.del(k)}
const copies=async()=>(await kv.keys()).filter(k=>k.startsWith('safety:')).map(k=>+k.slice(7)).sort((a,b)=>b-a);
/* back to how this device was before it joined; the account keeps what it has, and syncing stops */
async function restore(at){
  const c=await kv.get('safety:'+at);if(!c)throw A.fail('store');await exclusive(async()=>{
    setSt({on:false,left:null,owner:''});await forget();
    for(const p of PARTS)for(const k of M.PARTS[p])localStorage.removeItem(SK(k));for(const[k,v]of Object.entries(c.data))localStorage.setItem(k,v);D.reloadState()});
}
const forget=async()=>{for(const p of PARTS){await kv.del('base:'+p);await kv.del('pending:'+p)}};

/* ---------- packing ---------- */
const pipe=async(bytes,t)=>new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(t)).arrayBuffer());
async function pack(o){const u=await pipe(new TextEncoder().encode(JSON.stringify(o)),new CompressionStream('gzip'));if(u.length>940000)throw A.fail('big');
  let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return new A.Bytes(btoa(s))}
async function unpack(b){const o=JSON.parse(new TextDecoder().decode(await pipe(Uint8Array.from(atob(b.b64),c=>c.charCodeAt(0)),new DecompressionStream('gzip'))));
  if(!o||o.v!==1)throw A.fail('newer');return o.keys||{}} // written by a version of the app this one does not know
const path=(uid,part)=>`accounts/${uid}/state/${LANG.app.store}_${part}`;

/* ---------- one part ---------- */
async function syncPart(uid,part,replace){
  for(let n=0;n<5;n++){
    const doc=await A.get(path(uid,part)),remote=doc?await unpack(doc.data.data):null;
    let base=await kv.get('base:'+part)||null;const pend=await kv.get('pending:'+part);
    if(pend){if(doc&&(doc.data.commits||[]).includes(pend.id)){base=pend.data;await kv.put('base:'+part,base)}await kv.del('pending:'+part)}
    if(!remote)base=null;
    const mine=replace?{}:snap(part),merged=M.mergePart(part,base,mine,remote||{});
    if(!Object.keys(merged).length){if(replace)apply(part,{});return}
    if(!remote||!M.eq(merged,remote)){
      const id=rid(),data=await pack({v:1,keys:merged});await kv.put('pending:'+part,{id,data:merged});
      try{await A.commit([A.set(path(uid,part),{data,commits:[...(doc&&doc.data.commits||[]),id].slice(-20),updated:A.NOW},{when:doc?{updateTime:doc.updateTime}:{exists:false}})])}
      catch(e){if(e.code==='conflict')continue;throw e}
    }
    await kv.put('base:'+part,merged);await kv.del('pending:'+part);
    /* from here to the end nothing waits, so nothing can change in between */
    const here=replace?mine:snap(part);apply(part,replace||M.eq(here,mine)?merged:M.mergePart(part,mine,here,merged));
    return;
  }
  throw A.fail('conflict');
}

/* one sync at a time, over all tabs */
const exclusive=f=>navigator.locks?navigator.locks.request(SK('dt-sync'),f):f();
let again=false,running=null;
function now(){
  if(running){again=true;return running}
  running=(async()=>{let ok;try{do{again=false;ok=await run()}while(again);return ok}finally{running=null}})();return running;
}
async function run(){
  const u=A.user();if(!u||u.expired||!st().on||st().owner!==u.uid)return false;
  busy=true;error='';tell();
  try{
    await exclusive(async()=>{const s=st();if(!s.on||s.owner!==u.uid)return; // another tab signed out
      await device(u.uid);
      const left=s.left||null;
      for(const p of left?left.parts:PARTS){await syncPart(u.uid,p,left&&left.mode==='account');
        if(left)setSt({left:{mode:left.mode,parts:st().left.parts.filter(x=>x!==p)}})}
      setSt({left:null,at:Date.now()});dirty=false});
    return true;
  }catch(e){error=e&&e.code||'server';if(!e.code)console.error(e);return false}
  finally{busy=false;tell()}
}

/* ---------- devices ---------- */
const devId=()=>{let d=localStorage.getItem('acct_dev');if(!d){d=rid();localStorage.setItem('acct_dev',d)}return d};
const devName=()=>{const a=navigator.userAgent,b=/Edg\//.test(a)?'Edge':/SamsungBrowser/.test(a)?'Samsung Internet':/Firefox|FxiOS/.test(a)?'Firefox':/Chrome|CriOS/.test(a)?'Chrome':/Safari/.test(a)?'Safari':'Browser',
  o=/Android/.test(a)?'Android':/iPhone|iPad/.test(a)?'iOS':/Windows/.test(a)?'Windows':/Mac OS/.test(a)?'macOS':/Linux/.test(a)?'Linux':'';return o?b+' · '+o:b};
/* removed from the list on another device: this one signs out by itself at its next sync */
async function device(uid){
  const p=`accounts/${uid}/devices/${devId()}`,reg=localStorage.getItem('acct_devreg');
  const d=await A.get(p);
  if(!d&&reg===uid){localStorage.removeItem('acct_devreg');A.signOut();throw A.fail('expired')}
  if(!d||Date.now()-new Date(d.data.last)>12*3600e3){await A.commit([A.set(p,{name:devName(),last:A.NOW,...(d?{}:{first:A.NOW})},{only:true})]);localStorage.setItem('acct_devreg',uid)}
}
const devices=async()=>{const u=A.user();return(await A.list(`accounts/${u.uid}/devices`)).map(d=>({id:d.id,name:d.data.name,last:d.data.last,first:d.data.first,me:d.id===devId()})).sort((a,b)=>b.me-a.me||b.last-a.last)};
const removeDevice=id=>A.commit([A.del(`accounts/${A.user().uid}/devices/${id}`)]);

/* ---------- joining and leaving ---------- */
const counts=o=>({words:(o.dt_words_v1||[]).length,days:Object.keys(o.dt_days_v1||{}).length,units:o.dt_units_done_v1||0,xp:o.dt_xp_v1||0});
const all=f=>PARTS.reduce((o,p)=>Object.assign(o,f(p)),{});
const localCounts=()=>counts(all(snap));
/* what the account already has for this app; null = nothing yet */
async function remoteCounts(){const u=A.user(),o={};let any=false;for(const p of PARTS){const d=await A.get(path(u.uid,p));if(d){any=true;Object.assign(o,await unpack(d.data.data))}}return any?counts(o):null}
/* mode 'merge': the progress here goes into the account; 'account': the account's progress replaces it here (a copy stays aside) */
async function join(mode){
  const u=A.user();if(!u)throw A.fail('expired');
  await exclusive(async()=>{await safety();await forget();setSt({owner:u.uid,on:true,at:0,left:{mode,parts:PARTS}})});
  return now();
}
/* the owner of the progress on this device signed in again: goes on where it stopped */
const resume=()=>{const u=A.user();if(u&&st().owner===u.uid&&!st().on)setSt({on:true})};
/* wipe: take this app's data off the device (a shared computer); only after everything has arrived in the account */
async function leave({wipe=false}={}){
  const was=st().on&&A.user()&&!A.user().expired,ok=was?await now():false;if(wipe&&!ok)throw A.fail(error||'network');
  if(was){localStorage.removeItem('acct_devreg');await removeDevice(devId()).catch(()=>{})}
  A.signOut();
  if(!wipe){if(st().owner)setSt({on:false});return ok}
  await exclusive(async()=>{for(const k of Object.keys(own()))localStorage.removeItem(k);
    const dbs=['dt-sync','dt','dt-lib'].map(SK);dbP&&(await dbP).close();dbP=null;for(const n of dbs)await new Promise(r=>{const q=indexedDB.deleteDatabase(n);q.onsuccess=q.onerror=q.onblocked=r})});
  return true;
}
/* the account is gone: the progress here stays, as a guest's */
const detach=async()=>{await forget();localStorage.removeItem('acct_devreg');store.set(KEY,null);tell()};
/* everything the account holds, for «download my data» */
async function exportAccount(){
  const u=A.user(),a=await A.get('accounts/'+u.uid),state={};
  for(const d of await A.list(`accounts/${u.uid}/state`))state[d.id]=await unpack(d.data.data);
  return{exported:new Date().toISOString(),email:u.email,account:a&&a.data,profile:await A.profile(),shown:D.social?await D.social.exported():undefined,devices:await devices(),progress:state};
}

/* ---------- when ---------- */
let dirty=true;D.on(()=>{dirty=true});
const auto=()=>{if(st().on&&navigator.onLine)now()};
setTimeout(auto,2500);addEventListener('online',auto);
setInterval(()=>{if(dirty&&document.visibilityState==='visible')auto()},5*60e3);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'?dirty:Date.now()-(st().at||0)>10*60e3)auto()});
/* another tab saved something: without this its words would be overwritten by this tab's older list, and look deleted */
let rl;addEventListener('storage',e=>{if(e.key&&e.key.startsWith(SK('dt_'))&&st().on&&Object.values(M.PARTS).flat().some(k=>SK(k)===e.key)){clearTimeout(rl);rl=setTimeout(D.reloadState,0)}});

D.sync={state:()=>({...st(),busy,error}),on:f=>subs.push(f),now,join,resume,leave,detach,localCounts,remoteCounts,devices,removeDevice,copies,restore,exportAccount,_part:syncPart};
})();
