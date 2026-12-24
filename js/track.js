/* track.js — how the app is used: which screens, where a lesson stops, what blocks people (docs/analytics.md).
   Nothing is recorded before the learner says yes; without CFG (the second Firebase project) nobody is even asked.
   Only names from EV and short tokens leave the device, never text: a value that is not a number, a yes/no or a token is dropped.
   A mistake in here must never reach the app: every entry point is wrapped in quiet(). */
(()=>{
'use strict';
const D=window.DT,{$,h,store,S}=D;
/* web config of the analytics project (not secret, as in js/shared.js) */
const BUILTIN={apiKey:'AIzaSyBf0FoyDNAGdpP364CMOEnV2zsGo4SfDRM',projectId:'app-usage-6fea9'};
const EMU=/^(localhost|127\.0\.0\.1)$/.test(location.hostname)&&localStorage.getItem('trk_emu')==='1';
const CFG=EMU?{apiKey:'demo',projectId:'demo-analytics'}:BUILTIN;
const KEY='dt_trk_v1',QUEUE='dt_trk_q_v1';
const SCHEMA=1,CONSENT='2026-12-22'; // version of the events; version of the text agreed to
const MAX=60,KEEP=600,IDLE=30*60e3,GAP=60e3; // events per batch; events kept offline; a new session after this pause; a longer pause does not count as use

/* every event and its fields: n number, b yes/no, s token, or the list of allowed values. tools and docs read this table */
const EV={
  session_start:{},
  app_hide:{ms:'n'},
  screen_view:{from:'s',how:['tab','link','back','start']},
  screen_leave:{ms:'n'},
  onb_step:{step:'n',mode:['new','edit','plan']},
  onb_error:{step:'n',why:['gender','name']},
  onb_done:{mode:['new','edit','plan'],test:'b'},
  placement_start:{},
  placement_done:{level:'s',n:'n'},
  step_start:{unit:'s',step:'s'},
  step_done:{unit:'s',step:'s',score:'n'},
  lesson_start:{id:'s'},
  lesson_card:{id:'s',card:'s',i:'n',n:'n'},
  lesson_done:{id:'s',score:'n'},
  lesson_leave:{id:'s',i:'n',n:'n'},
  exercise_start:{set:'s',n:'n'},
  answer:{set:'s',i:'n',kind:['mc','gap','tf'],ok:'b',ms:'n',hint:'b'},
  hint:{set:'s',i:'n',k:'n'},
  exercise_done:{set:'s',score:'n',n:'n'},
  blocked:{why:['key'],shown:'b',mini:'b'},
  key_open:{},
  key_later:{},
  key_error:{why:['format','refused']},
  key_saved:{ok:'b'},
  ai_ok:{},
  session_done:{steps:'n',mins:'n'},
  empty_seen:{where:['review','cards','mistakes','graph','learn']},
  empty_go:{where:['review','cards','mistakes','graph','learn']},
  tour:{id:'s',auto:'b',done:'b'},
  help:{pick:['tour','report']},
  path_credit:{unit:'s',step:['listen','read','write','chat']},
  map_stop:{level:'s',kind:'s',score:'n'},
  unit_genus:{unit:'s',done:'b',score:'n'},
  /* grammar engine (js/gle-app.js): names of skills and questions, never an answer */
  prerequisite_checked:{skill:'s',result:['known','uncertain','weak'],asked:'b'},
  prerequisite_skipped:{skill:'s'},
  activity_answered:{id:'s',kind:'s',part:'s',ok:'b',help:'b'},
  hint_requested:{id:'s'},
  feedback_viewed:{id:'s'},
  cause_checked:{skill:'s',ok:'b'},
  skill_mastery_updated:{skill:'s',from:'s',to:'s'},
  review_scheduled:{skill:'s',days:'n'},
  review_completed:{n:'n',ok:'n'},
  grammar_lesson_done:{id:'s'},
  assessment_done:{id:'s',score:'n'},
  op_fail:{code:'s'},
  js_error:{at:'s'},
  rage_click:{el:'s',n:'n'},
  dead_click:{el:'s'}
};
const TOKEN=/^[A-Za-z0-9_.:|#+-]{1,60}$/;
const quiet=f=>(...a)=>{try{return f(...a)}catch(e){console.warn('track',e)}};
const later=f=>(window.requestIdleCallback||(g=>setTimeout(g,1)))(quiet(f),{timeout:2000});
const hex=n=>[...crypto.getRandomValues(new Uint8Array(n))].map(b=>b.toString(16).padStart(2,'0')).join('');

/* ---------- state: {ok, at, v, id, sid, last, seq, nb, del:[ids whose data must still be deleted], ask} ---------- */
const st=()=>store.get(KEY,null)||{},setSt=x=>store.set(KEY,{...st(),...x});
const on=()=>!!CFG&&st().ok===true&&st().v===CONSENT;
const queue=()=>{const q=store.get(QUEUE,null)||{};return{ev:q.ev||[],out:q.out||[]}},setQueue=q=>store.set(QUEUE,q);
let buf=[],timer=0,sending=false;

function clean(name,p){
  const f=EV[name];if(!f)throw Error('unknown event '+name);const out={};
  for(const k of Object.keys(p||{})){const t=f[k];let v=p[k];if(v==null)continue;if(!t)throw Error(`unknown field ${name}.${k}`);
    if(t==='n'){if(typeof v==='number'&&isFinite(v))out[k]=Math.round(v)}
    else if(t==='b')out[k]=v?1:0;
    else if(t==='s'){v=String(v);if(TOKEN.test(v))out[k]=v}
    else if(t.includes(v))out[k]=v}
  return out;
}
/* screen: the open one; the level and the rest that is the same for a whole batch is added when it is sent */
let aiFor=null; // «ai_ok» once per visit of a screen
function add(name,p,screen){
  if(!on())return;if(name==='ai_ok'){if(aiFor===cur)return;aiFor=cur}if(name==='lesson_card')markAt=Date.now();const props=clean(name,p),t=Date.now(),s=st();
  if(!s.sid||t-(s.last||0)>IDLE||t<s.last-IDLE){persist();cut();setSt({sid:hex(8),seq:0,nb:0,last:t});if(name!=='session_start')push('session_start',{},t)}
  push(name,props,t,screen);
}
function push(name,p,t,screen){const s=st(),seq=(s.seq||0)+1;setSt({seq,last:t});
  buf.push({n:name,t,q:seq,s:screen||document.body.dataset.view||'',...(Object.keys(p).length?{p}:{})});
  clearTimeout(timer);timer=setTimeout(()=>later(()=>{persist();if(queue().ev.length>=MAX)flush()}),400)}
function persist(){if(!buf.length)return;const q=queue();q.ev=q.ev.concat(buf);buf=[];
  const over=q.ev.length+q.out.reduce((a,b)=>a+b.ev.length,0)-KEEP;if(over>0){if(q.out.length)q.out.shift();else q.ev=q.ev.slice(over)} // months offline: the oldest go
  setQueue(q)}

/* ---------- sending: a batch gets its name before it is sent, so a repeated one is recognised by the database ---------- */
let ver='';quiet(async()=>{ver=(await caches.keys()).filter(k=>k.startsWith(LANG.app.store+'-v')).sort((a,b)=>a.localeCompare(b,'en',{numeric:true})).pop()||''})();
const env=()=>EMU||navigator.webdriver||/^(localhost|127\.)/.test(location.hostname)||store.get('dt_dev_v1',0)?'test':'prod';
function cut(){ // the waiting events become batches
  const q=queue(),s=st();if(!q.ev.length||!s.id||!s.sid)return;let nb=s.nb||0;
  while(q.ev.length)q.out.push({id:`${s.sid}_${++nb}`,aid:s.id,sid:s.sid,ev:q.ev.splice(0,MAX),meta:{v:SCHEMA,app:LANG.app.store,ver,env:env(),
    plat:window.Capacitor?'android':'web',dev:Math.min(screen.width,screen.height)<600?'phone':Math.min(screen.width,screen.height)<900?'tablet':'desktop',
    lang:D.lang?D.lang():'ar',level:(S.profile&&S.profile.level)||'-'}});
  setSt({nb});setQueue(q)}
const HOST=EMU?'http://127.0.0.1:8080':'https://firestore.googleapis.com',ROOT=()=>`projects/${CFG.projectId}/databases/(default)/documents`;
const api=(path,body,o={})=>fetch(`${HOST}/v1/${path}${path.includes('?')?'&':'?'}key=${CFG.apiKey}`,{method:body?'POST':'GET',referrerPolicy:'origin',...(body?{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{}),...o});
const val=x=>typeof x==='number'?{integerValue:String(x)}:{stringValue:String(x)};
async function send(b,o){
  const name=`${ROOT()}/u/${b.aid}/b/${b.id}`,fields={sid:val(b.sid),day:val(new Date(b.ev[0].t).toISOString().slice(0,10)),n:val(b.ev.length),events:val(JSON.stringify(b.ev))};
  for(const[k,v]of Object.entries(b.meta))fields[k]=val(v);
  const r=await api(ROOT()+':commit',{writes:[{update:{name,fields},currentDocument:{exists:false},updateTransforms:[{fieldPath:'created',setToServerValue:'REQUEST_TIME'}]}]},o);
  if(r.ok||r.status===409)return true;
  if(r.status===429||r.status>=500)return false;
  /* anything else (403, 400): it is there already, because the answer to the first try was lost, or it is malformed. Both are finished */
  return true;
}
async function flush(o){
  if(!CFG||sending)return;persist();if(on())cut();if(!navigator.onLine)return;sending=true;
  try{await wipe();
    while(on()){const b=queue().out[0];if(!b||!await send(b,o))break;const q=queue();q.out=q.out.filter(x=>x.id!==b.id);setQueue(q)}
  }catch{/* offline: next time */}finally{sending=false}
}
/* leaving: there may be no time for one batch after the other, so all go at once; what does not arrive is sent next time */
function leaving(){if(!on())return;persist();cut();if(navigator.onLine&&!sending)for(const b of queue().out.slice(0,3))send(b,{keepalive:true}).then(ok=>{if(ok){const q=queue();q.out=q.out.filter(x=>x.id!==b.id);setQueue(q)}}).catch(()=>{})}

/* ---------- yes, no, delete ---------- */
function answer(yes){
  buf=[];setQueue({ev:[],out:[]});
  setSt({ok:yes,at:Date.now(),v:CONSENT,sid:'',ask:0,...(yes&&!st().id?{id:hex(16)}:{})});
  for(const x of['trkCard','trkSheet']){const e=$('#'+x);if(e)e.remove()}
  if(yes){cur=null;screenView(document.body.dataset.view||'today',null,'start');D.onbTrk&&D.onbTrk()}else stopTime(); // a tester says yes while the first step is already open
  settings();
}
/* deletes what was sent. Without a connection it is remembered and done later; the identifier is given up at once */
async function erase(){const s=st();buf=[];setQueue({ev:[],out:[]});setSt({ok:false,at:Date.now(),v:CONSENT,sid:'',id:'',del:[...(s.del||[]),...(s.id?[s.id]:[])]});settings();
  while(sending)await new Promise(r=>setTimeout(r,100)); // a batch on its way must land before the deletion
  try{await wipe()}catch{}return!(st().del||[]).length}
async function wipe(){for(const id of st().del||[]){
  for(;;){const r=await api(`${ROOT()}/u/${id}/b?pageSize=300&mask.fieldPaths=n`);if(!r.ok)throw Error('list '+r.status);const docs=(await r.json()).documents||[];if(!docs.length)break;
    const d=await api(ROOT()+':commit',{writes:docs.map(x=>({delete:x.name}))});if(!d.ok)throw Error('delete '+d.status)}
  const m=await api(ROOT()+':commit',{writes:[{delete:`${ROOT()}/u/${id}`}]});if(!m.ok)throw Error('delete '+m.status); // the active days the nightly job remembers
  setSt({del:st().del.filter(x=>x!==id)})}}

/* ---------- time in use and screens ---------- */
let cur=null,used=0,lastAt=Date.now();
const tick=()=>{const t=Date.now(),d=t-lastAt;lastAt=t;if(d>0)used+=d<=GAP||D.mediaBusy?d:GAP}; // lastAt starts again when the page is shown again
const stopTime=()=>{used=0;lastAt=Date.now()};
let markAt=Date.now(); // when the present card or screen came up: an answer cannot have started earlier
function screenView(v,_sub,how){
  if(!on()||cur===v)return;tick();const from=cur;
  if(from)add('screen_leave',{ms:used},from);
  used=0;markAt=Date.now();cur=v;aiFor=null;add('screen_view',{from:from||undefined,how});
}
for(const e of['pointerdown','keydown','scroll'])addEventListener(e,quiet(()=>{if(on())tick()}),{passive:true,capture:true});
document.addEventListener('visibilitychange',quiet(()=>{if(!on())return;
  if(document.visibilityState==='hidden'){tick();add('app_hide',{ms:used});leaving()}else lastAt=Date.now()}));
addEventListener('pagehide',quiet(leaving));
addEventListener('online',quiet(()=>{flush()}));
setInterval(quiet(()=>{if(CFG&&document.visibilityState==='visible')flush()}),180e3);
setTimeout(quiet(()=>{flush()}),6000); // what the last visit left behind

/* ---------- a set of questions: start with the first answer, time per answer ---------- */
function set(id,n){
  id=String(id||document.body.dataset.view||'').replace(/[^A-Za-z0-9_.:|#+-]/g,'').slice(0,60)||'other';let started=false,at=Date.now();
  return{shown:()=>{at=Date.now()},
    hint:quiet((i,k)=>add('hint',{set:id,i,k})),
    answer:quiet((i,kind,ok,hint)=>{if(!started){started=true;add('exercise_start',{set:id,n})}add('answer',{set:id,i,kind,ok,hint,ms:Math.min(Date.now()-Math.max(at,markAt),600e3)})}),
    done:quiet(score=>{if(started)add('exercise_done',{set:id,score,n})})};
}

/* ---------- signs of trouble: clicks in anger, clicks without effect, errors ---------- */
const PRESS='button,a[href],summary,[role=button],[role=tab]';
/* the name of an element: its data-… of a menu, its id or its classes; never its text */
function nameOf(el){
  for(const a of['data-v','data-hubgo','data-go','data-lh','data-g','data-b','data-s','data-pl','data-f'])if(el.hasAttribute(a))return a.slice(5)+':'+el.getAttribute(a);
  if(el.id)return'#'+el.id;
  const box=el.closest('[id]'),c=[...el.classList].filter(x=>!/^(on|sel|right|wrong|cur|ok)$/.test(x)).slice(0,2).join('.');
  return((box?'#'+box.id:'')+(c?'.'+c:'')||el.tagName.toLowerCase()).slice(0,60);
}
/* pressed many times on purpose: listen again, faster/slower, next/previous card, keys of the keyboard, «+» */
const REPEAT='.spk,.say,.speed,.fc-nav,.fh-bar,.kbd,.steps,.addone,.dkey,[data-key]';
let burst={el:null,at:[],sent:false};
addEventListener('click',quiet(e=>{
  if(!on()||!e.target.closest||document.body.classList.contains('fb-picking'))return;
  const el=e.target.closest(PRESS);if(!el)return;const t=Date.now(),many=el.closest(REPEAT);
  if(burst.el!==el)burst={el,at:[],sent:false};burst.at=burst.at.filter(x=>t-x<1000).concat(t);
  if(burst.at.length===1)burst.sent=false;
  if(burst.at.length>=3&&!burst.sent&&!many){burst.sent=true;add('rage_click',{el:nameOf(el),n:burst.at.length})}
  watch(el,nameOf(el));
}),true);
let watching=false;
function watch(el,name){
  if(watching||el.matches('a[href],[aria-pressed=true],[aria-selected=true],[aria-current],.sel,label'))return; // a link opens elsewhere; the chosen one stays chosen
  watching=true;let alive=false;const y=scrollY,hit=()=>{alive=true};
  const mo=new MutationObserver(hit);mo.observe(document.documentElement,{subtree:true,childList:true,attributes:true,characterData:true});
  const evs=['scroll','blur','input','change','play'];for(const x of evs)addEventListener(x,hit,true);
  const speaking=()=>D.mediaBusy||(window.speechSynthesis&&(speechSynthesis.speaking||speechSynthesis.pending));
  setTimeout(quiet(()=>{watching=false;mo.disconnect();for(const x of evs)removeEventListener(x,hit,true);
    if(!alive&&!speaking()&&y===scrollY&&document.visibilityState==='visible')add('dead_click',{el:name})}),1000);
}
const seenErr=new Set();
const jsError=(file,line)=>{const at=String(file||'').split('?')[0].split('/').pop()+':'+(line||0);if(seenErr.has(at)||seenErr.size>20)return;seenErr.add(at);add('js_error',{at})};
addEventListener('error',quiet(e=>{if(e.filename)jsError(e.filename,e.lineno)}));
addEventListener('unhandledrejection',quiet(e=>{const m=String(e.reason&&e.reason.stack||'').match(/([\w-]+\.js)[^:]*:(\d+)/);if(m)jsError(m[1],m[2])}));

/* ---------- the question: once, after the first finished lesson; for testers (?tester) before anything else ---------- */
const text=()=>[h('p',{class:'why',text:'إذا وافقتِ، نسجّل كيف تستخدمين التطبيق: الشاشات والأزرار، وأين تتوقّفين في الدروس، ونتائج التمارين. لا نسجّل اسمكِ ولا ما تكتبينه أو تقولينه.'}),
  h('p',{class:'why',text:'تُحفظ التسجيلات برقم عشوائي وتُحذف بعد 90 يوماً. يمكنكِ إيقافها وحذفها من الإعدادات متى شئتِ، والتطبيق يعمل كاملاً إن رفضتِ. الموافقة لمن بلغ 16 سنة.'}),
  h('p',{class:'why'},h('a',{href:D.shared.builtin.privacy,target:'_blank',rel:'noopener',text:'سياسة الخصوصية'}))];
/* both answers look the same: a «no» as easy as a «yes» */
const buttons=()=>h('div',{class:'acts'},h('button',{class:'btn ghost',type:'button','data-trk':'yes',text:'أوافق',onclick:quiet(()=>answer(true))}),h('button',{class:'btn ghost',type:'button','data-trk':'no',text:'لا، شكراً',onclick:quiet(()=>answer(false))}));
const undecided=()=>!!CFG&&(st().ok==null||(st().ok===true&&st().v!==CONSENT));
const learned=()=>S.scores.some(s=>s.course||s.grammar)||Object.keys(store.get('dt_start_v1',{})||{}).length>0;
if(CFG&&new URLSearchParams(location.search).has('tester')&&undecided())setSt({ask:1});
function card(){
  const old=$('#trkCard');if(old)old.remove();
  if(!undecided()||!S.profile||!learned()||!D.todaySlot||!$('#t-next'))return false;
  D.todaySlot(h('div',{id:'trkCard',class:'card namefix'},h('p',{style:'margin:0 0 4px;font-weight:700',text:'هل تريدين المساعدة في تحسين التطبيق؟'}),...text(),buttons()));
  D.applyGender&&D.applyGender();return true;
}
function testerAsk(){
  if(!undecided()||!st().ask||$('#trkSheet'))return;
  document.body.append(h('div',{id:'trkSheet',class:'sheet',role:'dialog','aria-modal':'true','aria-labelledby':'trk-h',style:'z-index:60'},h('div',{class:'sheet-in'},h('h3',{id:'trk-h',tabindex:'-1',style:'outline:0',text:'هل تريدين المساعدة في تحسين التطبيق؟'}),...text(),buttons())));
  D.applyGender&&D.applyGender();$('#trk-h').focus(); // not a button: neither answer is suggested
}
/* settings: the switch and «delete» */
function settings(){
  const c=$('#trkSet');if(!c)return;c.hidden=!CFG;if(!CFG)return;
  const box=h('input',{type:'checkbox',id:'trkOn',onchange:quiet(e=>answer(e.target.checked))});box.checked=on();
  const msg=h('p',{class:'hint',role:'status'});
  c.replaceChildren(h('h2',{class:'h2',style:'margin-top:0',text:'المساعدة في تحسين التطبيق'}),...text(),
    h('label',{class:'acts',style:'align-items:center;margin:8px 0 0'},box,h('span',{text:'تسجيل طريقة استخدامي للتطبيق'})),
    st().id?h('div',{class:'acts'},h('button',{class:'btn ghost',type:'button',id:'trkDel',text:'احذفي ما سُجّل عني',onclick:async()=>{const ok=await erase();const m=$('#trkSet [role=status]');if(m)m.textContent=ok?'حُذفت التسجيلات من قاعدة البيانات ✓':'لا اتصال الآن: ستُحذف التسجيلات تلقائياً عند عودة الاتصال.';D.applyGender&&D.applyGender()}})):null,msg);
  D.applyGender&&D.applyGender();
}

D.trk=quiet(add);
D.track={EV,on,card:quiet(card)||(()=>false),testerAsk:quiet(testerAsk),settings:quiet(settings),screen:quiet(screenView),set:quiet(set),flush,answer,erase,
  fail:quiet(e=>{const c=e&&(e.code||e.status);add('op_fail',{code:c!=null&&TOKEN.test(String(c))?c:'other'})})};
})();
