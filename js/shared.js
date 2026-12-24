/* shared.js — "zero loss" community library on Firebase (Firestore + anonymous auth) via REST, no SDK.
   Every shareable thing the app generates (grammar lessons, lessons from public links, language-bridge
   comparisons, word-graph nodes) is looked up first; if someone already generated it, it is reused,
   otherwise it is generated with a neutral persona (no name, no personal details) and stored for everyone.
   Documents are immutable (create-only rules); reports go to /reports for the owner to review. */
(()=>{
'use strict';
const D=window.DT,{$,h,de,store,norm,toast,LV,S}=D;
/* public web config of the project (not secret). Filled in once the Firebase project exists. */
const BUILTIN={apiKey:'AIzaSyDFPn2SqJlEG-CtxHsMQ4mjQdvkKHXwwE4',authDomain:'deutsch-trainer-61b8e.firebaseapp.com',projectId:'deutsch-trainer-61b8e',authBack:'https://ammarbadr1.github.io/deutsch-trainer/auth.html',privacy:'https://ammarbadr1.github.io/deutsch-trainer/privacy.html',appId:'1:996442025215:web:612feb1c0342c39e19f0ca'};
const AUTH='dt_fb_auth_v1',SEEN='dt_shared_seen_v1';
const cfg=()=>{const p=S.prefs.fb;if(p&&p.apiKey&&p.projectId)return p;return BUILTIN};
const enabled=()=>!!cfg()&&S.prefs.shareOff!==true;
const base=()=>`https://firestore.googleapis.com/v1/projects/${cfg().projectId}/databases/(default)/documents`;
const KINDS={lesson:'درس قواعد',learn:'درس من رابط',bridge:'تعبير',graph:'خريطة كلمة',read:'تمرين قراءة',listen:'تمرين استماع',diktat:'إملاء',video:'كتاب يوتيوب'};
/* ---------- local library on the device (IndexedDB): everything generated is kept, also without Firebase ---------- */
let ldb=null;
const lopen=()=>ldb||(ldb=new Promise(res=>{try{const q=indexedDB.open(D.SK('dt-lib'),1);q.onupgradeneeded=()=>q.result.createObjectStore('docs',{keyPath:'id'});q.onsuccess=()=>res(q.result);q.onerror=()=>res(null)}catch{res(null)}}));
const ltx=async(mode,fn)=>{const db=await lopen();if(!db)return null;return new Promise(res=>{try{const t=db.transaction('docs',mode),st=t.objectStore('docs');const r=fn(st);t.oncomplete=()=>res(r&&'result'in r?r.result:null);t.onerror=()=>res(null)}catch{res(null)}})};
const lget=id=>ltx('readonly',st=>st.get(id));
async function lput(doc){await ltx('readwrite',st=>st.put({...doc,t:doc.t||Date.now()}));
  const all=await ltx('readonly',st=>st.getAll())||[];if(all.length>400){const old=all.sort((a,b)=>a.t-b.t).slice(0,all.length-400);await ltx('readwrite',st=>{for(const d of old)st.delete(d.id)})}}
const lhist=async kinds=>((await ltx('readonly',st=>st.getAll()))||[]).filter(d=>kinds.includes(d.kind)&&d.mine).sort((a,b)=>b.t-a.t);

async function sha(s){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
const docId=async(kind,key,level)=>`${kind}_${(level||'x').toLowerCase()}_${(await sha(kind+'|'+(level||'-')+'|'+key)).slice(0,40)}`;

/* ---------- anonymous auth ---------- */
let authP=null;
async function token(){
  const c=cfg();let a=store.get(AUTH,null);
  if(a&&a.p===c.projectId&&a.exp>Date.now()+60e3)return a;
  if(authP)return authP;
  authP=(async()=>{
    try{
      if(a&&a.p===c.projectId&&a.refresh){
        const r=await fetch(`https://securetoken.googleapis.com/v1/token?key=${c.apiKey}`,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'grant_type=refresh_token&refresh_token='+encodeURIComponent(a.refresh)});
        if(r.ok){const j=await r.json();a={p:c.projectId,id:j.id_token,refresh:j.refresh_token,uid:j.user_id,exp:Date.now()+(+j.expires_in||3600)*1000};store.set(AUTH,a);return a}
      }
      const r=await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${c.apiKey}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({returnSecureToken:true})});
      if(!r.ok)throw await fbErr('auth',r);
      const j=await r.json();a={p:c.projectId,id:j.idToken,refresh:j.refreshToken,uid:j.localId,exp:Date.now()+(+j.expiresIn||3600)*1000};store.set(AUTH,a);return a;
    }finally{authP=null}
  })();
  return authP;
}

/* errors with the step, the HTTP status and Firebase's own message, so the owner sees what to fix */
async function fbErr(stage,r){let m='';try{const j=await r.json();const e=Array.isArray(j)?j[0]&&j[0].error:j.error;m=String(e&&(e.message||e.status)||'')}catch{}
  return Object.assign(new Error(`${stage} ${r.status}${m?' '+m:''}`),{stage,status:r.status,fbmsg:m})}
function fbHint(e){
  const m=String(e&&e.fbmsg||e&&e.message||''),st=e&&e.status;
  if(/CONFIGURATION_NOT_FOUND/.test(m))return'خدمة Authentication لم تُفعَّل بعد: افتح Firebase ← Authentication واضغط Get started، ثم فعّل Anonymous.';
  if(/OPERATION_NOT_ALLOWED|ADMIN_ONLY_OPERATION/.test(m))return'تسجيل الدخول المجهول غير مفعّل: Firebase ← Authentication ← Sign-in method ← Anonymous ← Enable ← Save.';
  if(/API key not valid|API_KEY_INVALID/i.test(m))return'المفتاح (apiKey) غير صالح لهذا المشروع: تأكّد من نسخه من إعدادات تطبيق الويب.';
  if(/referer|referrer|API_KEY_HTTP_REFERRER_BLOCKED/i.test(m))return'المفتاح مقيَّد بعناوين لا تشمل هذا الموقع: أضف https://ammarbadr1.github.io/* و https://localhost/* في Google Cloud ← Credentials.';
  if(/Datastore mode/i.test(m))return'قاعدة البيانات في وضع Datastore: يجب إنشاء Cloud Firestore بوضع Native.';
  if(st===404||/NOT_FOUND|does not exist/i.test(m))return'لم أجد قاعدة البيانات (default): أنشئ Cloud Firestore باسم (default) في هذا المشروع.';
  if(st===403||/PERMISSION_DENIED/.test(m))return'الرفض من قواعد الأمان (Rules): انشر ملف firestore.rules في Firestore ← Rules ← Publish.';
  return'';
}
/* ---------- Firestore value helpers ---------- */
const val=v=>v==null?null:'stringValue'in v?v.stringValue:'integerValue'in v?+v.integerValue:'booleanValue'in v?v.booleanValue:'timestampValue'in v?v.timestampValue:'doubleValue'in v?v.doubleValue:null;
function decode(doc){const f=doc.fields||{};const o={id:doc.name.split('/').pop()};for(const k in f)o[k]=val(f[k]);try{o.data=JSON.parse(o.data)}catch{o.data=null}return o}

async function get(kind,key,level){
  const id=await docId(kind,key,level);
  const r=await fetch(`${base()}/${LANG.app.col}lessons/${id}?key=${cfg().apiKey}`);
  if(r.status===404)return null;if(!r.ok)throw new Error('get '+r.status);
  const d=decode(await r.json());return d.hidden||!d.data?null:d;
}
/* What comes from the learner's own words or links is published only after she said yes (pref shareMine; privacy page, section 7):
   a phrase, a word, a gap sentence for a saved word, a lesson from a web address, a lesson topic with her profession in it.
   Not asked for here: a pasted text or file, which is shared by a button with its own warning. */
const fromHer=(kind,key,src)=>['bridge','graph','cloze'].includes(kind)||(['learn','trans'].includes(kind)&&!!src&&!/^https:\/\/www\.youtube\.com\//.test(src))
  ||(kind==='lesson'&&!!(D.P().prof||'').trim()&&String(key).includes(D.P().prof.trim()));
const mineBox=()=>$('#shareMine');
const setMine=v=>{D.savePrefs({shareMine:v});if(mineBox())mineBox().checked=v};
let asked=false;
function askMine(then){
  if(asked)return;asked=true;
  const close=()=>s.remove(),say=v=>{setMine(v);close();if(v)then()};
  const s=document.body.appendChild(h('div',{id:'minesheet',class:'sheet',role:'dialog','aria-modal':'true','aria-labelledby':'mine-h',onclick:e=>{if(e.target.id==='minesheet')close()}},
    h('div',{class:'sheet-in'},h('div',{class:'sheet-top'},h('h3',{id:'mine-h',tabindex:'-1',text:'هل ننشر هذا في مكتبة المجتمع؟'}),h('button',{class:'mini',type:'button',text:'إغلاق',onclick:close})),
      h('p',{class:'why',text:'يستفيد متعلّمون آخرون من الشروح التي تُنشأ من كلماتكِ وعباراتكِ وروابطكِ. ما يُنشر يراه الجميع، ولا يمكن حذفه من التطبيق. لا ننشر اسمكِ.'}),
      h('p',{class:'why',text:'يسري اختياركِ على المرات القادمة أيضاً، ويمكنكِ تغييره في الإعدادات.'}),
      h('div',{class:'acts'},h('button',{class:'btn ghost',type:'button',text:'نعم، انشروه',onclick:()=>say(true)}),h('button',{class:'btn ghost',type:'button',text:'لا، يبقى عندي',onclick:()=>say(false)})))));
  D.applyGender&&D.applyGender();$('#mine-h').focus();
}
if(mineBox()){mineBox().checked=S.prefs.shareMine===true;mineBox().addEventListener('change',e=>setMine(e.target.checked))}
async function put(kind,key,level,data,o={}){
  const{title='',src=''}=o;
  if(fromHer(kind,key,src)&&S.prefs.shareMine!==true){
    if(S.prefs.shareMine===undefined&&kind!=='cloze')askMine(()=>put(kind,key,level,data,o).catch(e=>console.warn('shared put',e))); // not in the middle of a review
    return null}
  const a=await token();const id=await docId(kind,key,level);const c=cfg();
  const fields={kind:{stringValue:kind},key:{stringValue:String(key).slice(0,400)},level:{stringValue:level&&LV.includes(level)?level:'-'},title:{stringValue:String(title||'').slice(0,200)},data:{stringValue:JSON.stringify(data)},uid:{stringValue:a.uid},v:{integerValue:'1'}};
  if(src)fields.src={stringValue:String(src).slice(0,500)};
  if(fields.data.stringValue.length>300000)return null;
  const r=await fetch(`${base()}:commit?key=${c.apiKey}`,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+a.id},
    body:JSON.stringify({writes:[{update:{name:`projects/${c.projectId}/databases/(default)/documents/${LANG.app.col}lessons/${id}`,fields},currentDocument:{exists:false},updateTransforms:[{fieldPath:'created',setToServerValue:'REQUEST_TIME'}]}]})});
  if(!r.ok&&r.status!==409){const t=await r.text().catch(()=>'');if(!/ALREADY_EXISTS/.test(t))throw new Error('put '+r.status)}
  bump('created');return id;
}
async function list(kind,{level,src,limit=50}={}){
  const f=[{fieldFilter:{field:{fieldPath:'kind'},op:'EQUAL',value:{stringValue:kind}}}];
  if(level)f.push({fieldFilter:{field:{fieldPath:'level'},op:'EQUAL',value:{stringValue:level}}});
  if(src)f.push({fieldFilter:{field:{fieldPath:'src'},op:'EQUAL',value:{stringValue:src}}}); // equality filters only: no composite index needed
  const r=await fetch(`${base()}:runQuery?key=${cfg().apiKey}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({structuredQuery:{from:[{collectionId:LANG.app.col+'lessons'}],where:f.length>1?{compositeFilter:{op:'AND',filters:f}}:f[0],limit:Math.min(60,limit)}})});
  if(!r.ok)throw await fbErr('list',r);
  return(await r.json()).filter(x=>x.document).map(x=>decode(x.document)).filter(x=>!x.hidden&&x.data).sort((a,b)=>String(b.created).localeCompare(String(a.created)));
}
async function report(id,reason){
  const a=await token();const c=cfg();
  const r=await fetch(`${base()}:commit?key=${c.apiKey}`,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+a.id},
    body:JSON.stringify({writes:[{update:{name:`projects/${c.projectId}/databases/(default)/documents/${LANG.app.col}reports/${id.slice(0,60)}_${a.uid.slice(0,20)}`,fields:{lesson:{stringValue:id},uid:{stringValue:a.uid},reason:{stringValue:String(reason).slice(0,300)}}},updateTransforms:[{fieldPath:'created',setToServerValue:'REQUEST_TIME'}]}]})});
  if(!r.ok)throw new Error('report '+r.status);
}
const stats=()=>store.get('dt_shared_stats_v1',{reused:0,created:0});
function bump(k){const s=stats();s[k]=(s[k]||0)+1;store.set('dt_shared_stats_v1',s)}

/* get-or-generate. gen(shared) must build a neutral prompt when shared===true. */
async function cached(kind,key,level,gen,{title='',src='',personal=false,variant=0}={}){
  const UL=D.lang?D.lang():'ar';const k=(variant?`${key}#${variant}`:key)+(UL!=='ar'?'@'+UL:'');
  const lid='local_'+await docId(kind,k+(personal?'|me':''),level);
  const mine=await lget(lid);if(mine&&mine.data){bump('local');return mine.data} // already generated on this device: no request
  if(personal||!enabled()){const data=await gen(false);await lput({id:lid,kind,key:k,level,title,data});return data}
  try{const hit=await get(kind,k,level);if(hit){bump('reused');await lput({id:lid,kind,key:k,level,title,data:hit.data});Object.defineProperty(hit.data,'_shared',{value:{id:hit.id,created:hit.created,reused:true},enumerable:false});return hit.data}}catch(e){console.warn('shared get',e)}
  const data=await gen(true);await lput({id:lid,kind,key:k,level,title,data});
  try{const id=await Promise.race([put(kind,k,level,data,{title,src}),new Promise(r=>setTimeout(()=>r(null),5000))]);if(id)Object.defineProperty(data,'_shared',{value:{id,created:new Date().toISOString(),reused:false},enumerable:false,configurable:true})}catch(e){console.warn('shared put',e)}
  return data;
}
/* exercises (reading, listening, dictation): reuse one nobody on this device has seen, before generating.
   pool = "type|topic"; each generated exercise gets its own document in that pool. */
const SEEN_DOCS='dt_shared_seendocs_v1';
const seen=()=>new Set(store.get(SEEN_DOCS,[]));
const markSeen=id=>{const s=[...seen()];if(!s.includes(id)){s.push(id);store.set(SEEN_DOCS,s.slice(-2000))}};
const mark=(data,x)=>{try{Object.defineProperty(data,'_shared',{value:x,enumerable:false,configurable:true})}catch{}return data};
async function pick(kind,level,pool){
  if(!enabled())return null;
  try{const xs=await Promise.race([list(kind,{level,src:pool,limit:40}),new Promise(r=>setTimeout(()=>r([]),5000))]);
    const s=seen();const x=xs.find(x=>!s.has(x.id)&&x.data);if(!x)return null;
    markSeen(x.id);bump('reused');await lput({id:'ex_'+x.id,kind,key:pool,level,title:x.title,data:x.data,mine:true});return mark(x.data,{id:x.id,created:x.created,reused:true});
  }catch(e){console.warn('shared pick',e);return null}
}
async function keep(kind,level,pool,data,{title='',personal=false}={}){
  const uniq=`${pool}#${Date.now().toString(36)}${Math.random().toString(36).slice(2,6)}`;
  let id=null;
  if(!personal&&enabled())try{id=await Promise.race([put(kind,uniq,level,data,{title,src:pool}),new Promise(r=>setTimeout(()=>r(null),5000))])}catch(e){console.warn('shared keep',e)}
  if(id){markSeen(id);mark(data,{id,created:new Date().toISOString(),reused:false})}
  await lput({id:id?'ex_'+id:'ex_local_'+uniq,kind,key:pool,level,title,data,mine:true});
  return data;
}
/* next unseen variant for "give me another one" */
function nextVariant(kind,key){const s=store.get(SEEN,{});const k=kind+'|'+key;s[k]=(s[k]||0)+1;store.set(SEEN,s);return s[k]}

D.shared={enabled,cfg,builtin:BUILTIN,token,get,put,list,report,cached,nextVariant,stats,KINDS,pick,keep,history:lhist};
D.sharedBadgeId=id=>D.sharedBadge({_shared:{id,reused:true}});
D.sharedBadge=data=>{const x=data&&data._shared;if(!x)return null;
  const rep=h('button',{class:'mini',type:'button',text:'إبلاغ',onclick:async()=>{const why=prompt('ما المشكلة في هذا الدرس؟ (خطأ لغوي، محتوى غير مناسب…)');if(!why)return;try{await report(x.id,why);toast('وصل البلاغ، شكراً!');rep.remove()}catch{toast('تعذّر إرسال البلاغ')}}});
  return h('p',{class:'shared-badge'},h('span',{text:x.reused?'من مكتبة المجتمع ✓ (بلا انتظار ولا استهلاك لحصّتكِ)':'أُضيف إلى مكتبة المجتمع ليستفيد منه الآخرون'}),' ',rep)};

/* ---------- community library view ---------- */
D.communityView=(el,{onOpen}={})=>{
  if(!enabled()){el.replaceChildren(h('div',{class:'empty',text:'مكتبة المجتمع غير مفعّلة بعد.'}));return}
  let kind='learn',level='';
  const list0=h('div');
  const kinds=h('div',{class:'chips'},Object.entries(KINDS).map(([k,t])=>h('button',{class:'chip',type:'button','aria-pressed':String(k===kind),text:t,onclick:ev=>{kind=k;[...kinds.children].forEach(c=>c.setAttribute('aria-pressed',String(c===ev.currentTarget)));load()}})));
  const lv=h('select',{'aria-label':'المستوى'},h('option',{value:'',text:'كل المستويات'}),...LV.map(l=>h('option',{value:l,text:l})));lv.value=level;lv.addEventListener('change',()=>{level=lv.value;load()});
  async function load(){list0.replaceChildren(h('div',{class:'typing',text:'أحمّل…'}));
    try{const xs=await list(kind,{level});
      list0.replaceChildren(...(xs.length?xs.map(x=>h('div',{class:'wk'},h('div',{class:'acts',style:'margin:0;justify-content:space-between;align-items:baseline'},h('b',{text:x.title||x.key}),h('span',{class:'badge de',text:x.level})),
        h('p',{class:'why',style:'margin:4px 0'},`${KINDS[x.kind]||x.kind}${x.created?' · '+new Date(x.created).toLocaleDateString(D.locale?D.locale():'ar'):''}`),
        h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:'افتحي',onclick:()=>{Object.defineProperty(x.data,'_shared',{value:{id:x.id,created:x.created,reused:true},enumerable:false,configurable:true});bump('reused');onOpen&&onOpen(x)}})))):[h('div',{class:'empty',text:'لا شيء هنا بعد. كل درس يولّده أي مستخدم يُضاف تلقائياً.'})]));
    }catch(e){list0.replaceChildren(h('div',{class:'empty',text:'تعذّر الاتصال بمكتبة المجتمع.'}))}}
  const s=stats();
  el.replaceChildren(h('div',{class:'task-card'},h('h3',{text:'مكتبة المجتمع'}),h('p',{style:'margin:0',text:'كل درس عام يولّده أي مستخدم يُحفظ هنا ولا يضيع، ويستفيد منه الجميع دون انتظار ودون استهلاك حصّة Gemini. لا يُشارَك شيء شخصي: لا محادثات ولا أخطاء ولا ملفات مرفوعة.'}),
    h('p',{class:'why',style:'margin:6px 0 0',text:`استفدتِ من ${s.reused} وأضفتِ ${s.created}`})),kinds,lv,list0);
  load();
};

/* ---------- settings card ---------- */
function savedLine(){const s=stats();const n=(s.reused||0)+(s.local||0);return `وفّرتِ ${n} طلباً بإعادة الاستعمال، وأضفتِ ${s.created||0} إلى مكتبة المجتمع.`}
function settingsCard(){
  const card=$('#sharedCard');if(!card)return;const c=cfg();
  const ta=h('textarea',{rows:'4',dir:'ltr',spellcheck:'false','aria-label':'إعدادات Firebase',placeholder:'const firebaseConfig = { apiKey: "…", projectId: "…", … }'});
  const st=h('p',{class:'why fbst',text:c?`متصلة بالمشروع ${c.projectId}${S.prefs.shareOff?' (موقوفة)':''}`:'غير مفعّلة'});
  const save=h('button',{class:'btn',type:'button',text:'حفظ',onclick:()=>{const t=ta.value;const k=(t.match(/apiKey["']?\s*:\s*["']([^"']+)/)||[])[1],p=(t.match(/projectId["']?\s*:\s*["']([^"']+)/)||[])[1];
    if(!k||!p){toast('لم أجد apiKey و projectId في النص');return}D.savePrefs({fb:{apiKey:k,projectId:p}});store.del?store.del(AUTH):localStorage.removeItem(D.SK(AUTH));settingsCard();toast('تم الحفظ')}});
  const test=h('button',{class:'btn ghost',type:'button',text:'اختبري الاتصال',onclick:async()=>{if(!cfg()){toast('أدخلي الإعدادات أولاً');return}st.textContent='أختبر…';
    try{await token();await list('lesson',{limit:1});st.textContent=`متصلة ✓ (${cfg().projectId})`}catch(e){
      const step=e.stage==='auth'?'تسجيل الدخول':e.stage==='list'?'قراءة المكتبة':'الاتصال';
      st.replaceChildren(h('b',{text:`فشل ${step} (${e.status||''})`}),h('br'),h('span',{text:fbHint(e)}),h('br'),h('code',{dir:'ltr',style:'font-size:12px;word-break:break-all',text:e.fbmsg||e.message}))}}});
  const off=h('label',{class:'acts',style:'align-items:center;margin:6px 0'},h('input',{type:'checkbox',checked:S.prefs.shareOff?null:'',onchange:ev=>{D.savePrefs({shareOff:!ev.target.checked});settingsCard()}}),h('span',{text:'استخدام مكتبة المجتمع والمشاركة فيها'}));
  card.replaceChildren(h('h2',{class:'h2',style:'margin-top:0',text:'مكتبة المجتمع'}),h('p',{class:'hint',text:'الدروس العامة التي يولّدها التطبيق تُحفظ في قاعدة بيانات مشتركة ويُعاد استخدامها. لا تُرسل المحادثات أو الأخطاء أو الملفات أو مفتاح Gemini.'}),st,
    c?off:null,c?h('div',{class:'acts'},test):null,h('p',{class:'why',style:'margin:4px 0 0',text:savedLine()}),
    BUILTIN&&!S.prefs.fb?null:h('details',{},h('summary',{text:'إعدادات Firebase (للمشرف)'}),ta,h('div',{class:'acts'},save)));
}
D.sharedSettings=settingsCard;
})();
