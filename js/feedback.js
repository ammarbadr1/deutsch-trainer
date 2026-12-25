/* feedback.js — «أبلغي عن مشكلة»: a small flag button on every screen (development phase).
   The learner describes the problem, optionally points at the element it is about, and the report goes
   to Firestore /feedback (create-only; the owner reads them in the Firebase console).
   Each report carries the screen, the open sheet, the chosen element (selector, text, a short HTML excerpt),
   app version, language, level and device size. Offline or failed reports wait in a local queue and are resent. */
(()=>{
'use strict';
const D=window.DT,{$,h,store,toast,S}=D;
const Q='dt_fb_queue_v1',SENT='dt_fb_sent_v1';
const KINDS=[['bug','شيء لا يعمل'],['text','خطأ في نص أو ترجمة'],['audio','صوت أو نطق'],['design','شكل أو ترتيب'],['idea','اقتراح']];
const cut=(s,n)=>String(s==null?'':s).replace(/\s+/g,' ').trim().slice(0,n);

/* ---------- what screen is this ---------- */
const sheetNow=()=>[...document.querySelectorAll('.sheet:not([hidden])')].filter(s=>!['onb','tour','fbsheet'].includes(s.id)).pop();
const where=()=>{const sh=sheetNow();return{view:document.body.dataset.view||'',sheet:sh&&sh.id||''}};
let ver='';
(async()=>{try{const ks=await caches.keys();ver=ks.find(k=>k.startsWith(LANG.app.store+'-v'))||''}catch{}})();

/* ---------- a readable CSS path to the chosen element ---------- */
function selector(el){
  const parts=[];
  for(let n=el;n&&n.nodeType===1&&n!==document.body&&parts.length<6;n=n.parentElement){
    if(n.id){parts.unshift('#'+CSS.escape(n.id));break}
    let p=n.tagName.toLowerCase();
    const cls=[...n.classList].filter(c=>!/^fb-/.test(c)).slice(0,2);if(cls.length)p+='.'+cls.map(c=>CSS.escape(c)).join('.');
    for(const a of['data-view','data-v','data-go','data-hubgo','data-sub','role'])if(n.hasAttribute(a)){p+=`[${a}="${cut(n.getAttribute(a),40)}"]`;break}
    const sib=n.parentElement?[...n.parentElement.children].filter(c=>c.tagName===n.tagName):[];
    if(sib.length>1)p+=`:nth-of-type(${sib.indexOf(n)+1})`;
    parts.unshift(p);
  }
  return parts.join(' > ');
}
function describe(el){
  if(!el)return null;
  const r=el.getBoundingClientRect();
  const own=s=>D.scrubMine?D.scrubMine(s):s; /* her name on the screen is not sent */
  const html=own(el.outerHTML.replace(/\s+/g,' '));
  return{target:cut(selector(el),500),targetText:cut(own(el.innerText||el.value||el.getAttribute('aria-label')||el.title||''),300),
    targetHtml:html.length>1500?html.slice(0,1500)+'…':html,targetBox:`${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)}`};
}

/* ---------- sending ---------- */
async function send(rep){
  const sh=D.shared;if(!sh||!sh.cfg||!sh.token)throw new Error('no backend');
  const c=sh.cfg(),a=await sh.token();
  const fields={uid:{stringValue:a.uid}};
  for(const[k,v]of Object.entries(rep))if(k!=='qid'&&v!=null&&v!=='')fields[k]={stringValue:String(v)};
  fields.clientTime={stringValue:rep.clientTime||new Date().toISOString()};
  const id=rep.qid||(Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,10));
  const r=await fetch(`https://firestore.googleapis.com/v1/projects/${c.projectId}/databases/(default)/documents:commit?key=${c.apiKey}`,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+a.id},
    body:JSON.stringify({writes:[{update:{name:`projects/${c.projectId}/databases/(default)/documents/${LANG.app.col}feedback/${id}`,fields},currentDocument:{exists:false},updateTransforms:[{fieldPath:'created',setToServerValue:'REQUEST_TIME'}]}]})});
  if(!r.ok){const t=await r.text().catch(()=>'');if(r.status===409||/ALREADY_EXISTS/.test(t))return id;throw Object.assign(new Error('feedback '+r.status),{status:r.status,body:t})}
  store.set(SENT,(store.get(SENT,0)||0)+1);return id;
}
let flushing=false;
async function flush(){
  if(flushing||!navigator.onLine)return;flushing=true;
  try{let q=store.get(Q,[])||[];
    while(q.length){
      try{await send(q[0])}catch(e){if(!(e&&e.status===400))break}  /* 400 = a malformed report: drop it; anything else: try again later */
      q=q.slice(1);store.set(Q,q)}
  }finally{flushing=false}
}
addEventListener('online',flush);setTimeout(flush,4000);
/* a report with everything about the app and the device filled in */
const report=o=>({qid:Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,10),hash:cut(location.hash,200),...o,
  ver,lang:D.lang?D.lang():'ar',level:(S.profile||{}).level||'',ua:cut(navigator.userAgent,300),screen:`${innerWidth}x${innerHeight}@${devicePixelRatio||1}`,
  app:/Capacitor|wv\)/.test(navigator.userAgent)||window.Capacitor?'apk':'web',clientTime:new Date().toISOString()});
/* send now, or keep it in the queue */
async function deliver(rep){
  try{await send(rep);toast('وصل بلاغكِ، شكراً لكِ!')}
  catch(e){const q=store.get(Q,[])||[];q.push(rep);store.set(Q,q.slice(-50));toast('لا اتصال الآن: سيُرسل البلاغ تلقائياً لاحقاً')}
}

/* ---------- picking an element ---------- */
let picked=null,pickOn=false,hover=null;
const bar=document.body.appendChild(h('div',{id:'fbpick',class:'fb-pickbar',hidden:true,role:'status'},
  h('span',{text:'اضغطي على العنصر الذي فيه المشكلة'}),
  h('button',{class:'mini',type:'button',text:'رجوع',onclick:()=>stopPick(false)})));
const ring=document.body.appendChild(h('div',{class:'fb-ring',hidden:true,'aria-hidden':'true'}));
function place(el){if(!el){ring.hidden=true;return}const r=el.getBoundingClientRect();Object.assign(ring.style,{left:r.left-3+'px',top:r.top-3+'px',width:r.width+6+'px',height:r.height+6+'px'});ring.hidden=false}
const ours=n=>n&&n.closest&&n.closest('#fbpick,#fbbtn,.fb-ring');
const at=e=>{let n=document.elementFromPoint(e.clientX,e.clientY);if(!n||ours(n))return null;
  /* an icon or a word inside a button counts as the button */
  const c=n.closest('button,a,label,select,input,textarea,[role=button],[role=tab],.opt');return c||(n instanceof SVGElement&&n.ownerSVGElement?n.ownerSVGElement:n)};
function onMove(e){if(!pickOn)return;const n=at(e);if(n!==hover){hover=n;place(n)}}
function onPick(e){
  if(!pickOn||ours(e.target))return;
  e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
  if(e.type!=='click')return;
  const n=at(e);if(!n)return;picked=n;stopPick(true);
}
const block=e=>{if(pickOn&&!ours(e.target)){e.preventDefault();e.stopPropagation();e.stopImmediatePropagation()}};
/* touchstart/touchend are not cancelled: that would stop the browser from producing the click that picks */
const BLOCK=['pointerdown','mousedown','pointerup','mouseup','submit','change','input'];
function startPick(){
  pickOn=true;picked=null;sheet.hidden=true;bar.hidden=false;document.body.classList.add('fb-picking');
  addEventListener('pointermove',onMove,true);addEventListener('click',onPick,true);
  for(const t of BLOCK)addEventListener(t,block,{capture:true,passive:false});
}
function stopPick(ok){
  pickOn=false;bar.hidden=true;document.body.classList.remove('fb-picking');hover=null;
  removeEventListener('pointermove',onMove,true);removeEventListener('click',onPick,true);
  for(const t of BLOCK)removeEventListener(t,block,{capture:true});
  ring.hidden=true;
  render();sheet.hidden=false;
}

/* ---------- the sheet ---------- */
const sheet=document.body.appendChild(h('div',{id:'fbsheet',class:'sheet',role:'dialog','aria-modal':'true','aria-labelledby':'fb-h',hidden:true,onclick:e=>{if(e.target.id==='fbsheet')close()}}));
let ctx=null,kind='bug',text='';
function close(){micOff();sheet.hidden=true;ring.hidden=true;picked=null;ctx=null;text='';kind='bug'}
/* speaking instead of typing (Ammar, 2026-12-24): the browser's speech recognition in the language of the interface turns
   her words into text in the box, to read over before sending; writing always stays. Where the browser has none, no button */
const UIL={ar:'ar-SA',en:'en-US',de:'de-DE'};
const uiBcp=()=>{const l=D.lang?D.lang():'ar',n=navigator.language||'';return n.split('-')[0]===l?n:UIL[l]||'ar-SA'};
let mic=null;
const L=D.makeListener?D.makeListener({lang:uiBcp(),
  onText:t=>{text=t;const ta=$('#fb-text');if(ta)ta.value=text},
  onInterim:t=>{const ta=$('#fb-text');if(ta)ta.value=(text+(t?' '+t:'')).trim()},
  onState:on=>{if(mic){mic.textContent=on?'إيقاف':'تكلّمي';mic.classList.toggle('on',on);mic.setAttribute('aria-pressed',String(on))}},
  onDenied:()=>toast('اسمحي باستخدام الميكروفون، أو اكتبي المشكلة')}):null;
function micOff(){if(L&&L.active)L.stop()}
function render(){
  micOff();
  mic=L&&L.supported?h('button',{class:'mini fb-mic',type:'button','aria-pressed':'false',text:'تكلّمي',onclick:()=>{if(L.active){L.stop();return}text=($('#fb-text')||{}).value||text;L.start(text)}}):null;
  const ta=h('textarea',{id:'fb-text',dir:'auto',rows:4,maxlength:2000,placeholder:'ماذا حدث؟ وماذا توقّعتِ أن يحدث؟',oninput:e=>{text=e.target.value}});ta.value=text;
  const el=picked&&describe(picked);
  sheet.replaceChildren(h('div',{class:'sheet-in'},
    h('div',{class:'sheet-top'},h('h3',{id:'fb-h',text:'أبلغي عن مشكلة'}),h('button',{class:'mini',type:'button',text:'إغلاق',onclick:close})),
    h('p',{class:'hint',text:'بلاغكِ يصل إلى فريق التطوير مع اسم هذه الشاشة. لا نرسل اسمكِ ولا مفتاحكِ.'}),
    h('div',{class:'fb-kinds',role:'radiogroup','aria-label':'نوع المشكلة'},...KINDS.map(([k,l])=>h('button',{type:'button',class:'chip'+(k===kind?' on':''),role:'radio','aria-checked':String(k===kind),text:l,onclick:()=>{kind=k;render()}}))),
    h('div',{class:'fb-lab'},h('label',{class:'f',for:'fb-text',text:mic?'صفي المشكلة بالكتابة أو بصوتكِ':'صفي المشكلة'}),mic),ta,
    h('div',{class:'fb-el'},
      el?h('div',{class:'fb-chosen'},h('b',{text:'العنصر المحدَّد: '}),h('span',{text:el.targetText?'«'+cut(el.targetText,80)+'»':el.target}))
        :h('span',{class:'hint',text:'اختياري: حدّدي العنصر الذي فيه المشكلة. سيصلنا النص الظاهر فيه بلا اسمكِ.'}),
      h('div',{class:'acts'},
        h('button',{class:'btn ghost',type:'button',text:el?'غيّري العنصر':'حدّدي العنصر',onclick:startPick}),
        el?h('button',{class:'mini',type:'button',text:'بلا عنصر',onclick:()=>{picked=null;ring.hidden=true;render()}}):null)),
    h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:'أرسلي البلاغ',onclick:submit}))));
}
async function submit(){
  if(L&&L.active)await L.stop();
  text=($('#fb-text')||{}).value||text;
  if(!text.trim()&&!picked){toast('اكتبي جملة قصيرة عن المشكلة، أو حدّدي العنصر');return}
  const rep=report({kind,text:cut(text,2000),view:ctx.view,sheet:ctx.sheet,...(picked?describe(picked):{})});
  close();await deliver(rep);
}
function open(pre){ctx=where();picked=null;if(typeof pre==='string')text=pre;render();sheet.hidden=false;setTimeout(()=>{const t=$('#fb-text');if(t)t.focus()},50)}
D.feedback={open,flush,send};

/* ---------- where it opens: «أبلغي عن مشكلة هنا» in the header «؟» (tour.js), while the pref is on ----------
   (a flag on the edge of every screen lay over the content in 11 of 18 screens: re-audit 2026-12-22) */
const cb=$('#reportBtn');
if(cb){cb.checked=S.prefs.reportBtn!==false;cb.addEventListener('change',e=>{D.savePrefs({reportBtn:e.target.checked});D.helpSync&&D.helpSync()})}
D.helpSync&&D.helpSync();

/* ---------- «تسجيل سيئ؟»: while a shipped recording is heard and a few seconds after (Ammar, 2026-12-22) ----------
   Not for the device voice: nobody can re-record that. The report is an ordinary one of kind «audio»: target = the
   recording heard last, targetText = all recordings of the same sequence (a combination plays three), text = the reason. */
const AFTER=8000,JOIN=1500; /* ms: how long the button stays; a clip that follows within JOIN belongs to the same sequence */
const REASONS=['نطق خاطئ','مقطوع أو ناقص','صوت ضعيف أو مشوّش','سريع جداً','مشكلة أخرى'];
let seq=null,heard=null,endedAt=0,hideT=0;
const cbox=document.body.appendChild(h('div',{id:'clipfb',hidden:true}));
const cBtn=()=>h('button',{class:'cf-btn',type:'button','aria-expanded':'false',text:'تسجيل سيئ؟',onclick:ask});
function cHide(){clearTimeout(hideT);cbox.hidden=true;cbox.replaceChildren()}
const asking=()=>!!cbox.querySelector('.cf-ask');
function ask(){
  clearTimeout(hideT);const s={...seq,urls:[...seq.urls]}; /* what plays from now on does not change this report */
  cbox.replaceChildren(h('div',{class:'cf-ask',role:'group','aria-label':'ما مشكلة التسجيل؟'},
    h('div',{class:'cf-top'},h('b',{text:'ما مشكلة التسجيل؟'}),h('button',{class:'mini',type:'button','aria-label':'إغلاق',text:'×',onclick:cHide})),
    ...REASONS.map(r=>h('button',{class:'cf-why',type:'button',text:r,onclick:()=>{cHide();
      deliver(report({kind:'audio',text:`${r} (×${s.rate})`,view:s.view,sheet:s.sheet,target:cut(s.last,500),targetText:cut([...new Set(s.urls)].join(' '),2000)}))}}))));
  cbox.querySelector('.cf-why').focus({preventScroll:true});
}
addEventListener('dt:clip',e=>{
  const{id,url,on,done,rate}=e.detail;
  if(on){
    if(!seq||!endedAt||Date.now()-endedAt>JOIN)seq={urls:[]};
    heard=id;endedAt=0;Object.assign(seq,where(),{last:url,rate});seq.urls.push(url);
    if(S.prefs.reportBtn===false||asking())return;
    clearTimeout(hideT);if(cbox.hidden||!cbox.firstChild){cbox.replaceChildren(cBtn());cbox.hidden=false}
  }else if(id===heard){ /* not the late «pause» of a recording that another one replaced */
    endedAt=done?Date.now():0; /* stopped by hand or by another recording: the next one starts a new sequence */
    if(!asking()){clearTimeout(hideT);hideT=setTimeout(cHide,AFTER)}
  }
});
addEventListener('keydown',e=>{if(e.key==='Escape'&&asking()){e.stopPropagation();cHide()}},true);
})();
