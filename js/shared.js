/* shared.js — "zero loss" community library on Firebase (Firestore + anonymous auth) via REST, no SDK.
   Every shareable thing the app generates (grammar lessons, lessons from public links, language-bridge
   comparisons, word-graph nodes) is looked up first; if someone already generated it, it is reused,
   otherwise it is generated with a neutral persona (no name, no personal details) and stored for everyone.
   Documents are immutable (create-only rules); reports go to /reports for the owner to review. */
(()=>{
'use strict';
const D=window.DT,{$,h,de,store,norm,toast,LV,S}=D;
/* public web config of the project (not secret). Filled in once the Firebase project exists. */
const BUILTIN=null; // {apiKey:'…',projectId:'…'}
const AUTH='dt_fb_auth_v1',SEEN='dt_shared_seen_v1';
const cfg=()=>{const p=S.prefs.fb;if(p&&p.apiKey&&p.projectId)return p;return BUILTIN};
const enabled=()=>!!cfg()&&S.prefs.shareOff!==true;
const base=()=>`https://firestore.googleapis.com/v1/projects/${cfg().projectId}/databases/(default)/documents`;
const KINDS={lesson:'درس قواعد',learn:'درس من رابط',bridge:'جسر اللغات',graph:'خريطة كلمة'};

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
      if(!r.ok)throw new Error('auth '+r.status);
      const j=await r.json();a={p:c.projectId,id:j.idToken,refresh:j.refreshToken,uid:j.localId,exp:Date.now()+(+j.expiresIn||3600)*1000};store.set(AUTH,a);return a;
    }finally{authP=null}
  })();
  return authP;
}

/* ---------- Firestore value helpers ---------- */
const val=v=>v==null?null:'stringValue'in v?v.stringValue:'integerValue'in v?+v.integerValue:'booleanValue'in v?v.booleanValue:'timestampValue'in v?v.timestampValue:'doubleValue'in v?v.doubleValue:null;
function decode(doc){const f=doc.fields||{};const o={id:doc.name.split('/').pop()};for(const k in f)o[k]=val(f[k]);try{o.data=JSON.parse(o.data)}catch{o.data=null}return o}

async function get(kind,key,level){
  const id=await docId(kind,key,level);
  const r=await fetch(`${base()}/lessons/${id}?key=${cfg().apiKey}`);
  if(r.status===404)return null;if(!r.ok)throw new Error('get '+r.status);
  const d=decode(await r.json());return d.hidden||!d.data?null:d;
}
async function put(kind,key,level,data,{title='',src=''}={}){
  const a=await token();const id=await docId(kind,key,level);const c=cfg();
  const fields={kind:{stringValue:kind},key:{stringValue:String(key).slice(0,400)},level:{stringValue:level&&LV.includes(level)?level:'-'},title:{stringValue:String(title||'').slice(0,200)},data:{stringValue:JSON.stringify(data)},uid:{stringValue:a.uid},v:{integerValue:'1'}};
  if(src)fields.src={stringValue:String(src).slice(0,500)};
  if(fields.data.stringValue.length>300000)return null;
  const r=await fetch(`${base()}:commit?key=${c.apiKey}`,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+a.id},
    body:JSON.stringify({writes:[{update:{name:`projects/${c.projectId}/databases/(default)/documents/lessons/${id}`,fields},currentDocument:{exists:false},updateTransforms:[{fieldPath:'created',setToServerValue:'REQUEST_TIME'}]}]})});
  if(!r.ok&&r.status!==409){const t=await r.text().catch(()=>'');if(!/ALREADY_EXISTS/.test(t))throw new Error('put '+r.status)}
  bump('created');return id;
}
async function list(kind,{level,limit=50}={}){
  const f=[{fieldFilter:{field:{fieldPath:'kind'},op:'EQUAL',value:{stringValue:kind}}}];
  if(level)f.push({fieldFilter:{field:{fieldPath:'level'},op:'EQUAL',value:{stringValue:level}}});
  const r=await fetch(`${base()}:runQuery?key=${cfg().apiKey}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({structuredQuery:{from:[{collectionId:'lessons'}],where:f.length>1?{compositeFilter:{op:'AND',filters:f}}:f[0],limit:Math.min(60,limit)}})});
  if(!r.ok)throw new Error('list '+r.status);
  return(await r.json()).filter(x=>x.document).map(x=>decode(x.document)).filter(x=>!x.hidden&&x.data).sort((a,b)=>String(b.created).localeCompare(String(a.created)));
}
async function report(id,reason){
  const a=await token();const c=cfg();
  const r=await fetch(`${base()}:commit?key=${c.apiKey}`,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+a.id},
    body:JSON.stringify({writes:[{update:{name:`projects/${c.projectId}/databases/(default)/documents/reports/${id.slice(0,60)}_${a.uid.slice(0,20)}`,fields:{lesson:{stringValue:id},uid:{stringValue:a.uid},reason:{stringValue:String(reason).slice(0,300)}}},updateTransforms:[{fieldPath:'created',setToServerValue:'REQUEST_TIME'}]}]})});
  if(!r.ok)throw new Error('report '+r.status);
}
const stats=()=>store.get('dt_shared_stats_v1',{reused:0,created:0});
function bump(k){const s=stats();s[k]=(s[k]||0)+1;store.set('dt_shared_stats_v1',s)}

/* get-or-generate. gen(shared) must build a neutral prompt when shared===true. */
async function cached(kind,key,level,gen,{title='',src='',personal=false,variant=0}={}){
  if(personal||!enabled())return gen(false);
  const UL=D.lang?D.lang():'ar';const k=(variant?`${key}#${variant}`:key)+(UL!=='ar'?'@'+UL:'');
  try{const hit=await get(kind,k,level);if(hit){bump('reused');Object.defineProperty(hit.data,'_shared',{value:{id:hit.id,created:hit.created,reused:true},enumerable:false});return hit.data}}catch(e){console.warn('shared get',e)}
  const data=await gen(true);
  try{const id=await Promise.race([put(kind,k,level,data,{title,src}),new Promise(r=>setTimeout(()=>r(null),5000))]);if(id)Object.defineProperty(data,'_shared',{value:{id,created:new Date().toISOString(),reused:false},enumerable:false,configurable:true})}catch(e){console.warn('shared put',e)}
  return data;
}
/* next unseen variant for "give me another one" */
function nextVariant(kind,key){const s=store.get(SEEN,{});const k=kind+'|'+key;s[k]=(s[k]||0)+1;store.set(SEEN,s);return s[k]}

D.shared={enabled,cfg,get,put,list,report,cached,nextVariant,stats,KINDS};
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
function settingsCard(){
  const card=$('#sharedCard');if(!card)return;const c=cfg();
  const ta=h('textarea',{rows:'4',dir:'ltr',spellcheck:'false','aria-label':'إعدادات Firebase',placeholder:'const firebaseConfig = { apiKey: "…", projectId: "…", … }'});
  const st=h('p',{class:'why',text:c?`متصلة بالمشروع ${c.projectId}${S.prefs.shareOff?' (موقوفة)':''}`:'غير مفعّلة'});
  const save=h('button',{class:'btn',type:'button',text:'حفظ',onclick:()=>{const t=ta.value;const k=(t.match(/apiKey["']?\s*:\s*["']([^"']+)/)||[])[1],p=(t.match(/projectId["']?\s*:\s*["']([^"']+)/)||[])[1];
    if(!k||!p){toast('لم أجد apiKey و projectId في النص');return}D.savePrefs({fb:{apiKey:k,projectId:p}});store.del?store.del(AUTH):localStorage.removeItem(AUTH);settingsCard();toast('تم الحفظ')}});
  const test=h('button',{class:'btn ghost',type:'button',text:'اختبري الاتصال',onclick:async()=>{if(!cfg()){toast('أدخلي الإعدادات أولاً');return}st.textContent='أختبر…';
    try{await token();await list('lesson',{limit:1});st.textContent=`متصلة ✓ (${cfg().projectId})`}catch(e){st.textContent='فشل الاتصال: '+e.message}}});
  const off=h('label',{class:'acts',style:'align-items:center;margin:6px 0'},h('input',{type:'checkbox',checked:S.prefs.shareOff?null:'',onchange:ev=>{D.savePrefs({shareOff:!ev.target.checked});settingsCard()}}),h('span',{text:'استخدام مكتبة المجتمع والمشاركة فيها'}));
  card.replaceChildren(h('h2',{class:'h2',style:'margin-top:0',text:'مكتبة المجتمع (صفر ضياع)'}),h('p',{class:'hint',text:'الدروس العامة التي يولّدها التطبيق تُحفظ في قاعدة بيانات مشتركة ويُعاد استخدامها. لا تُرسل المحادثات أو الأخطاء أو الملفات أو مفتاح Gemini.'}),st,
    c?off:null,BUILTIN&&!S.prefs.fb?null:h('details',{},h('summary',{text:'إعدادات Firebase (للمشرف)'}),ta,h('div',{class:'acts'},save,test)));
}
D.sharedSettings=settingsCard;
})();
