/* account.js — the optional account (docs/accounts.md): Firebase Authentication and Firestore over REST, no SDK, no screens.
   One account for all apps under this address, so its session (acct_v1) has no app prefix. It is a new Firebase user and never
   the anonymous one of the community library (shared.js): that one's id stands in public documents.
   Without an account nothing here sends a request. Errors are {code}: login, weak, email, exists, many, network, expired,
   unverified, conflict, denied, taken, server; with Google also off, link, other, again. */
(()=>{
'use strict';
const D=window.DT;
const KEY='acct_v1';
/* tests: the emulators of tests/run.sh, only on a local address */
const EMU=/^(localhost|127\.0\.0\.1)$/.test(location.hostname)&&localStorage.getItem('acct_emu')==='1';
const C=EMU?{apiKey:'demo',projectId:'demo-accounts'}:D.shared.builtin;
const AUTH=(EMU?'http://127.0.0.1:9099/':'https://')+'identitytoolkit.googleapis.com/v1/accounts:';
const TOKEN=(EMU?'http://127.0.0.1:9099/':'https://')+'securetoken.googleapis.com/v1/token';
const STORE=(EMU?'http://127.0.0.1:8080':'https://firestore.googleapis.com')+'/v1/';
const ROOT=`projects/${C.projectId}/databases/(default)/documents`;
const CONSENT='2026-12-22'; // version of the text agreed to when registering

let ses=null;
const subs=[];const tell=()=>{for(const f of subs)try{f()}catch(e){console.error(e)}};
const load=()=>{try{const s=JSON.parse(localStorage.getItem(KEY)||'null');ses=s&&s.p===C.projectId&&s.uid?s:null}catch{ses=null}};
const keep=s=>{ses=s;try{s?localStorage.setItem(KEY,JSON.stringify(s)):localStorage.removeItem(KEY)}catch{}tell()};
load();
addEventListener('storage',e=>{if(e.key===KEY){load();tell()}}); // signed in or out in another tab or app

const claims=t=>{try{return JSON.parse(decodeURIComponent(escape(atob(t.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')))))}catch{return{}}};
const fail=(code,more={})=>Object.assign(new Error(code),{code,...more});
const CODES=[[/EMAIL_EXISTS/,'exists'],[/INVALID_LOGIN|EMAIL_NOT_FOUND|INVALID_PASSWORD|USER_DISABLED/,'login'],[/WEAK_PASSWORD|PASSWORD_DOES_NOT_MEET|MISSING_PASSWORD/,'weak'],[/OPERATION_NOT_ALLOWED|CONFIGURATION_NOT_FOUND/,'off'],[/INVALID_EMAIL|MISSING_EMAIL|INVALID_NEW_EMAIL/,'email'],
  [/TOO_MANY|QUOTA|RESOURCE_EXHAUSTED/,'many'],[/TOKEN_EXPIRED|INVALID_ID_TOKEN|USER_NOT_FOUND|CREDENTIAL_TOO_OLD|INVALID_REFRESH/,'expired']];
async function send(url,body,head={}){
  let r;const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),30e3);
  try{r=await fetch(url,{signal:ctl.signal,...(body===undefined?{}:{method:'POST',body:typeof body==='string'?body:JSON.stringify(body)}),headers:{...(body===undefined?{}:{'Content-Type':typeof body==='string'?'application/x-www-form-urlencoded':'application/json'}),...head}});
    const j=await r.json().catch(()=>({}));return{r,j,m:String((Array.isArray(j)?j[0]:j)?.error?.message||(Array.isArray(j)?j[0]:j)?.error?.status||'')}}
  catch{throw fail('network')}finally{clearTimeout(t)}
}
async function auth(what,body){
  const{r,j,m}=await send(AUTH+what+'?key='+C.apiKey,body,what==='sendOobCode'?{'X-Firebase-Locale':D.lang?D.lang():'ar'}:{});
  if(r.ok)return j;const c=CODES.find(([re])=>re.test(m));throw fail(c?c[1]:r.status===429?'many':'server',{status:r.status,message:m});
}
const session=(j,old={})=>{const id=j.idToken||j.id_token,c=claims(id);
  return{p:C.projectId,uid:c.user_id||c.sub||j.localId||old.uid,email:c.email||j.email||old.email||'',verified:!!c.email_verified,by:(c.firebase||{}).sign_in_provider||old.by||'password',at:+c.auth_time||0,...(old.status?{status:old.status}:{}),id,refresh:j.refreshToken||j.refresh_token||old.refresh,exp:Date.now()+(+(j.expiresIn||j.expires_in)||3600)*1000}};

let refreshing=null;
async function token(force){
  if(!ses||ses.dead)throw fail('expired');
  if(!force&&ses.exp>Date.now()+60e3)return ses.id;
  return refreshing||(refreshing=(async()=>{const mine=ses;
    try{const{r,j,m}=await send(TOKEN+'?key='+C.apiKey,'grant_type=refresh_token&refresh_token='+encodeURIComponent(mine.refresh));
      if(!ses||ses.uid!==mine.uid)throw fail('expired'); // signed out meanwhile
      if(r.ok){keep(session(j,mine));return ses.id}
      if(r.status===400||r.status===403){keep({...mine,id:'',refresh:'',exp:0,dead:true});throw fail('expired',{message:m})}
      throw fail(r.status===429?'many':'server',{message:m})}
    finally{refreshing=null}})());
}

/* ---------- Firestore values ---------- */
const NOW=Symbol('server time');
class Bytes{constructor(b64){this.b64=b64}}
const enc=v=>v===null?{nullValue:null}:v instanceof Bytes?{bytesValue:v.b64}:v instanceof Date?{timestampValue:v.toISOString()}:Array.isArray(v)?{arrayValue:{values:v.map(enc)}}:typeof v==='string'?{stringValue:v}:typeof v==='boolean'?{booleanValue:v}:typeof v==='number'?(Number.isInteger(v)?{integerValue:String(v)}:{doubleValue:v}):{mapValue:{fields:Object.fromEntries(Object.entries(v).map(([k,x])=>[k,enc(x)]))}};
const dec=v=>'integerValue'in v?+v.integerValue:'timestampValue'in v?new Date(v.timestampValue):'bytesValue'in v?new Bytes(v.bytesValue):'arrayValue'in v?(v.arrayValue.values||[]).map(dec):'mapValue'in v?fields(v.mapValue.fields):'nullValue'in v?null:Object.values(v)[0];
const fields=f=>Object.fromEntries(Object.entries(f||{}).map(([k,v])=>[k,dec(v)]));
const out=d=>({id:d.name.split('/').pop(),updateTime:d.updateTime,data:fields(d.fields)});
/* writes for commit(). when: {exists:bool} or {updateTime}; only: change these fields and leave the others */
const set=(path,data,{when,only}={})=>{const f={},t=[];for(const[k,v]of Object.entries(data))v===NOW?t.push({fieldPath:k,setToServerValue:'REQUEST_TIME'}):f[k]=enc(v);
  return{update:{name:ROOT+'/'+path,fields:f},...(only?{updateMask:{fieldPaths:Object.keys(f)}}:{}),...(t.length?{updateTransforms:t}:{}),...(when?{currentDocument:when}:{})}};
const del=path=>({delete:ROOT+'/'+path});

/* the database said no: was this sign-in ended elsewhere («sign out everywhere»), or is it a real refusal? */
async function refused(){
  if(!ses)return fail('expired');
  const{r,j}=await send(`${STORE}${ROOT}/accounts/${ses.uid}`,undefined,{Authorization:'Bearer '+await token()});
  if(r.ok){const a=fields(j.fields);if(a.validAfter&&a.validAfter.getTime()/1000-1>ses.at){keep({...ses,id:'',refresh:'',exp:0,dead:true});return fail('expired')}}
  return fail('denied');
}
async function db(url,body){
  const{r,j,m}=await send(url,body,{Authorization:'Bearer '+await token()});
  if(r.ok)return j;
  if(r.status===404){if(body)throw fail('conflict',{message:m});return null} // a write to something that is gone: merge again
  if(r.status===401)throw fail('expired');
  if(r.status===403)throw await refused();
  if(r.status===409||/FAILED_PRECONDITION|ALREADY_EXISTS|ABORTED/.test(m+JSON.stringify(j)))throw fail('conflict',{message:m});
  throw fail(r.status===429?'many':'server',{status:r.status,message:m});
}
const get=async path=>{const j=await db(`${STORE}${ROOT}/${path}`);return j&&j.name?out(j):null};
/* readable without an account (the rules say which): sends no sign-in */
const open=async path=>{const{r,j}=await send(`${STORE}${ROOT}/${path}?key=${C.apiKey}`);if(r.ok)return out(j);if(r.status===404||r.status===403)return null;throw fail('server')};
const list=async path=>{const all=[];let p='';do{const j=await db(`${STORE}${ROOT}/${path}?pageSize=100${p?'&pageToken='+encodeURIComponent(p):''}`);all.push(...((j&&j.documents)||[]).map(out));p=j&&j.nextPageToken||''}while(p);return all};
/* where: [[field,'EQUAL'|'IN',value]]; the rules answer only when every result may be read */
const query=async(coll,where,{parent='',max=200}={})=>{const w=where.map(([f,op,v])=>({fieldFilter:{field:{fieldPath:f},op,value:enc(v)}}));
  const j=await db(`${STORE}${ROOT}${parent&&'/'+parent}:runQuery`,{structuredQuery:{from:[{collectionId:coll}],where:w.length>1?{compositeFilter:{op:'AND',filters:w}}:w[0],limit:max}});
  return(Array.isArray(j)?j:[]).filter(x=>x.document).map(x=>out(x.document))};
const commit=writes=>db(`${STORE}${ROOT}:commit`,{writes});

/* ---------- the account ---------- */
/* its document is written right after registering; if that was interrupted, at the next sign-in */
async function ensure(){
  const a=await get('accounts/'+ses.uid);if(a)return a.data;
  await commit([set('accounts/'+ses.uid,{created:NOW,validAfter:new Date(ses.at*1000),status:'active',consent:CONSENT},{when:{exists:false}})]).catch(e=>{if(e.code!=='conflict')throw e});
  return{status:'active'};
}
async function signUp(email,password){
  const j=await auth('signUp',{email,password,returnSecureToken:true});keep(session(j));
  await ensure();await sendVerify().catch(()=>{}); // the screen offers to send it again
}
async function signIn(email,password){
  const j=await auth('signInWithPassword',{email,password,returnSecureToken:true});const before=ses;keep(session(j));
  try{const a=await ensure();if(ses)keep({...ses,status:a.status});return a}catch(e){if(e.code!=='network'){keep(before);throw e}return{}}
}
const signOut=()=>{fresh=0;keep(null)};

/* ---------- Google: a full-page visit there and back, without Google's script. Firebase holds the secret and checks the answer;
   the session id in this tab ties the answer to the question. Only the address is asked for, no name and no picture ---------- */
const BACK=EMU?location.origin+'/auth.html':D.shared.builtin.authBack;
/* not inside the Android app: Google refuses sign-in in an embedded browser */
const google=!!BACK&&new URL(BACK).origin===location.origin&&!(window.Capacitor&&window.Capacitor.isNativePlatform&&window.Capacitor.isNativePlatform());
let fresh=0,waiting=null; // fresh: when this page came back from a confirmation (a plain sign-in does not count: signOutAll must be newer than every other device); waiting: a new account that was not agreed to yet
/* then: what the screens do afterwards ('' = sign in; otherwise the signed-in person confirms who they are) */
async function goGoogle(then=''){
  if(!google)throw fail('off');
  const sid=[...crypto.getRandomValues(new Uint8Array(24))].map(x=>x.toString(16).padStart(2,'0')).join('');
  const j=await auth('createAuthUri',{providerId:'google.com',continueUri:BACK,sessionId:sid,authFlowType:'CODE_FLOW',oauthScope:'openid email',customParameter:then&&ses?{login_hint:ses.email}:{prompt:'select_account'}});
  if(new URL(j.authUri||'about:blank').origin!=='https://accounts.google.com')throw fail('server');
  sessionStorage.setItem('acct_go',JSON.stringify({sid,then,uid:then&&ses?ses.uid:'',t:Date.now(),back:location.pathname+location.search}));
  location.assign(j.authUri);
}
/* after the return: null when there is nothing to finish, else {then} or {then,isNew:true} (agree or refuse comes next) */
async function backFromGoogle(){
  let go,url;try{go=JSON.parse(sessionStorage.getItem('acct_go')||'null');url=sessionStorage.getItem('acct_back');if(url||go&&Date.now()-go.t>36e5){sessionStorage.removeItem('acct_go');sessionStorage.removeItem('acct_back')}}catch{}
  if(!go||!url)return null;
  const q=new URL(url).searchParams;if(q.get('error')||!q.get('code'))return{then:go.then,cancelled:true};
  const j=await auth('signInWithIdp',{requestUri:url,sessionId:go.sid,returnSecureToken:true,returnIdpCredential:false});
  if(j.needConfirmation||!j.idToken)throw fail('link');
  const s=session(j);
  if(go.then){ // the same person as before, or nothing changes
    if(!ses||s.uid!==go.uid||ses.uid!==go.uid){if(j.isNewUser)await auth('delete',{idToken:s.id}).catch(()=>{});throw fail('other')}
    keep({...s,...(ses.status?{status:ses.status}:{})});fresh=Date.now();return{then:go.then};
  }
  const{r,j:doc}=await send(`${STORE}${ROOT}/accounts/${s.uid}`,undefined,{Authorization:'Bearer '+s.id});
  if(r.status===404){waiting=s;return{then:'',isNew:true,email:s.email}}
  if(!r.ok)throw fail('server');
  keep({...s,status:fields(doc.fields).status});return{then:''};
}
async function agree(){const s=waiting;if(!s)throw fail('expired');const before=ses;keep(s);try{await ensure();waiting=null}catch(e){keep(before);throw e}}
async function refuse(){const s=waiting;waiting=null;if(s)await auth('delete',{idToken:s.id})}
/* does this session confirm with Google, and must it do so now? */
const byGoogle=()=>!!ses&&ses.by==='google.com',mustAsk=()=>byGoogle()&&Date.now()-fresh>4*60e3;
const sendVerify=async()=>auth('sendOobCode',{requestType:'VERIFY_EMAIL',idToken:await token()});
/* the same answer whether the address has an account or not */
const resetPw=email=>auth('sendOobCode',{requestType:'PASSWORD_RESET',email}).catch(e=>{if(e.code!=='login'&&e.code!=='expired')throw e});
/* after she opened the link in the mail: a new token carries the verified address */
const refreshUser=async()=>{await token(true);return ses.verified};
/* asks for the password again before anything that cannot be taken back */
const confirm=async password=>{const mine=ses;if(!mine)throw fail('expired');if(byGoogle()){if(mustAsk())throw fail('again');return}const j=await auth('signInWithPassword',{email:mine.email,password,returnSecureToken:true});const s=session(j);if(s.uid!==mine.uid)throw fail('login');keep(s)};
const cutOld=()=>commit([set('accounts/'+ses.uid,{validAfter:NOW},{only:true})]);
async function signOutAll(password){await confirm(password);
  if(byGoogle())return commit([set('accounts/'+ses.uid,{validAfter:new Date(ses.at*1000)},{only:true})]); // everything older than the sign-in of a moment ago
  await cutOld();await confirm(password)}
async function changePw(old,password){
  await confirm(old);keep(session(await auth('update',{idToken:ses.id,password,returnSecureToken:true}),ses));
  await confirm(password);await cutOld();await confirm(password);
}
/* deletes everything the account has, the sign-in itself last, so an interrupted deletion can be finished by signing in again.
   Progress, devices and the account go in one commit: a sync running meanwhile (another tab too) that misses its device signs out */
async function remove(password){
  await confirm(password);const a='accounts/'+ses.uid;await ensure();
  await commit([set(a,{status:'deleting'},{only:true})]);
  for(const w of await links())await commit([del(w)]);
  for(const d of await list('profiles/'+ses.uid+'/sections'))await commit([del(`profiles/${ses.uid}/sections/${d.id}`)]);
  for(const d of await list(a+'/shares'))await commit([del('shares/'+d.id),del(`${a}/shares/${d.id}`)]);
  const p=await get('profiles/'+ses.uid);if(p)await commit([del('usernames/'+p.data.username),del('profiles/'+ses.uid)]);
  const rest=[];for(const c of['state','devices'])for(const d of await list(`${a}/${c}`))rest.push(del(`${a}/${c}/${d.id}`));
  const id=await token();await commit([...rest,del(a+'/limits/social'),del(a+'/inbox/main'),del(a)]);
  await auth('delete',{idToken:id});keep(null);
}

/* follows and requests in both directions, and the people this account blocked: the paths of all documents */
async function links(){const u=ses.uid,all=[];for(const[c,f]of[['follows','from'],['follows','to'],['requests','from'],['requests','to'],['blocks','from'],['posts','by']])all.push(...(await query(c,[[f,'EQUAL',u]],{max:5000})).map(d=>c+'/'+d.id));return all}
/* paused: the rules hide the profile from everybody; learning and syncing go on */
async function setStatus(status){await commit([set('accounts/'+ses.uid,{status},{only:true})]);keep({...ses,status})}

/* ---------- the username, the shown name, and who may find the profile (js/social.js has the rest) ---------- */
const NAME_RE=/^[a-z][a-z0-9_]{2,19}$/;
const profile=async()=>{const p=await get('profiles/'+ses.uid);return p&&p.data};
async function setProfile(username,name,more={}){ // more: {find,open}
  if(!NAME_RE.test(username))throw fail('name');if(!ses||!ses.verified)throw fail('unverified');
  const old=await profile(),u=ses.uid,W=[];
  if(!old||old.username!==username){if(await get('usernames/'+username))throw fail('taken');
    W.push(set('usernames/'+username,{uid:u,created:NOW},{when:{exists:false}}));if(old)W.push(del('usernames/'+old.username))}
  W.push(set('profiles/'+u,{username,name:String(name||'').trim().slice(0,40),find:false,open:false,...(old?{find:!!old.find,open:!!old.open}:{}),...more,created:old?old.created:NOW}));
  try{await commit(W)}catch(e){throw e.code==='conflict'?fail('taken'):e.code==='denied'?fail('name'):e}
}

D.acct={user:()=>ses&&{uid:ses.uid,email:ses.email,verified:ses.verified,expired:!!ses.dead,status:ses.status||'active',google:byGoogle()},on:f=>subs.push(f),
  signUp,signIn,signOut,sendVerify,resetPw,refreshUser,signOutAll,changePw,remove,profile,setProfile,NAME_RE,
  google,goGoogle,backFromGoogle,agree,refuse,mustAsk,setStatus,links,open,get,list,query,commit,set,del,NOW,Bytes,fail};
})();
