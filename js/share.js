/* share.js — «شاركي»: a link to one lesson or exercise, to send to someone, e.g. on WhatsApp (Ammar, 2026-12-21).
   The link opens the same lesson or exercise in the app of whoever taps it.
   What the app ships (course lessons, the practice bank, the ready videos) travels as its id alone: no upload.
   Something generated (a lesson from her own content, a Gemini exercise, a transcript) is uploaded once to
   Firestore /links with her name taken out: it can be read by id only (nobody can list /links), so only
   people who have the link see it. Community library documents travel as their own id.
   Link: <site>?s=<t>.<id>   t: c course lesson · b bank item or course listening · s community doc ·
   p private link doc · y ready video. */
(()=>{
'use strict';
const D=window.DT,{$,h,store,toast,S}=D;
const SITE=LANG.app.site;
const LINKS='dt_links_v1',PENDING='dt_share_pending_v1';
/* the website's address; the Android app (https://localhost) sends the website's */
const site=()=>/^https?:$/.test(location.protocol)&&!/^(localhost|127\.|10\.|192\.168\.)/.test(location.hostname)?location.origin+location.pathname:SITE;
const fb=()=>D.shared&&D.shared.cfg&&D.shared.cfg();
const base=()=>`https://firestore.googleapis.com/v1/projects/${fb().projectId}/databases/(default)/documents`;
async function sha(s){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
const rid=()=>{const a='abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789',v=crypto.getRandomValues(new Uint8Array(20));return[...v].map(x=>a[x%a.length]).join('')};
const KINDS=['lesson','learn','read','listen','diktat','video'];

/* ---------- upload: once per content, private (read by id only) ---------- */
async function publish(kind,level,title,payload){
  if(!fb())throw{code:'src',message:'المشاركة غير متاحة الآن'};
  const clean=D.scrubMine?D.scrubMine(payload):payload;
  const data=JSON.stringify(clean);if(data.length>300000)throw{code:'src',message:'المحتوى أكبر من حدّ المشاركة'};
  const hk=(await sha(kind+'|'+level+'|'+data)).slice(0,24);const known=store.get(LINKS,{});if(known[hk])return known[hk].id;
  const a=await D.shared.token(),c=fb(),id=rid();
  const fields={kind:{stringValue:kind},level:{stringValue:D.LV.includes(level)?level:'-'},title:{stringValue:String(title||'').slice(0,200)},data:{stringValue:data},uid:{stringValue:a.uid},v:{integerValue:'1'}};
  const r=await fetch(`${base()}:commit?key=${c.apiKey}`,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+a.id},
    body:JSON.stringify({writes:[{update:{name:`projects/${c.projectId}/databases/(default)/documents/${LANG.app.col}links/${id}`,fields},currentDocument:{exists:false},updateTransforms:[{fieldPath:'created',setToServerValue:'REQUEST_TIME'}]}]})});
  if(!r.ok)throw{code:'src',message:r.status===403?'المشاركة لم تُفعَّل بعد في قاعدة البيانات':'تعذّر رفع المحتوى ('+r.status+')'};
  known[hk]={id,t:Date.now()};const ks=Object.keys(known);if(ks.length>300)ks.sort((x,y)=>known[x].t-known[y].t).slice(0,ks.length-300).forEach(k=>delete known[k]);
  store.set(LINKS,known);return id;
}
async function fetchDoc(col,id){
  const r=await fetch(`${base()}/${LANG.app.col}${col}/${encodeURIComponent(id)}?key=${fb().apiKey}`);
  if(r.status===404||r.status===403)return null;if(!r.ok)throw new Error('get '+r.status);
  const f=(await r.json()).fields||{},o={id};for(const k in f){const v=f[k];o[k]='stringValue'in v?v.stringValue:'integerValue'in v?+v.integerValue:'booleanValue'in v?v.booleanValue:'timestampValue'in v?v.timestampValue:null}
  try{o.data=JSON.parse(o.data)}catch{o.data=null}return o.hidden||!o.data?null:o;
}

/* ---------- finding shipped content by id ---------- */
function findCourse(id){
  for(const src of[D.COURSE||{},D.COURSE_START||{},D.COURSE_EXTRA||{}])for(const lv in src)for(const L of src[lv]||[])if(L&&L.id===id)return{L,level:lv};
  return null;
}
const BANK_KIND={read:'read',unitRead:'read',extraRead:'read',compRead:'read',listen:'listen',comp:'listen',diktat:'diktat',write:'write'};
function findBank(id){
  for(const lv in D.BANK||{})for(const cat in D.BANK[lv]){const xs=D.BANK[lv][cat];if(!Array.isArray(xs))continue;const x=xs.find(y=>y&&y.id===id);if(x)return{x,level:lv,kind:BANK_KIND[cat]||'read'}}
  return null;
}

/* ---------- the token of what is on screen ---------- */
/* spec: {course:L} | {kind,level,title,data,meta,sharedId} | {video:{vid,title,S,untimed,inLib}} */
async function tokenOf(spec){
  if(spec.course)return'c.'+spec.course.id;
  if(spec.video){const v=spec.video;if(v.inLib&&await v.inLib)return'y.'+v.vid;
    return'p.'+await publish('video','-',v.title||'',{m:{vid:v.vid,title:v.title||''},d:v.lrc?{S:[],lrc:v.lrc}:{S:v.S,untimed:!!v.untimed}})}
  const d=spec.data||{};
  const sid=spec.sharedId||(d._shared&&d._shared.id);if(sid&&!/^ex_local|^local_/.test(sid))return's.'+sid;
  if(d._id&&(findBank(d._id)||(findCourse(d._id)||{}).L))return'b.'+d._id;
  return'p.'+await publish(spec.kind,spec.level,spec.title||'',{m:spec.meta||{},d});
}

/* ---------- the preview (Ammar, 2026-12-21): optional picture sent with the link — title, a bit of the text,
   the video's frame. A web page can't give WhatsApp a preview per lesson (no server), so it goes as an image. ---------- */
const cut=(t,n)=>{t=String(t||'').replace(/\[\[|\]\]/g,'').replace(/\s+/g,' ').trim();return t.length>n?t.slice(0,n).replace(/\s+\S*$/,'')+' …':t};
function previewOf(spec){
  const d=spec.data||{},L=spec.course,v=spec.video;
  if(L)return{kind:'درس',level:spec.level||'',title:L.title_ar,sub:L.title_de,text:(L.text||[]).map(x=>x.de).join(' ')};
  if(v)return{kind:'فيديو مع النص',title:v.title||'YouTube',text:(v.S||[]).slice(0,6).map(x=>x.de).join(' '),thumb:`https://i.ytimg.com/vi/${v.vid}/hqdefault.jpg`};
  const K={read:'تمرين قراءة',listen:'تمرين استماع',diktat:'إملاء',lesson:'درس قواعد',learn:'درس'};
  const text=spec.kind==='read'?d.text_de:spec.kind==='learn'?(d.lesson||{}).adapted_text_de:spec.kind==='lesson'?d.explain_ar:''; // listening and dictation: the text stays a surprise
  return{kind:K[spec.kind]||'درس',level:spec.level||'',title:spec.title||d.title_ar||d.title_de||'',sub:spec.kind==='learn'?(d.lesson||{}).title_de:'',text};
}
const loadImg=src=>new Promise(res=>{const i=new Image();i.crossOrigin='anonymous';i.onload=()=>res(i);i.onerror=()=>res(null);i.src=src;setTimeout(()=>res(null),4000)});
const isAr=t=>/[\u0600-\u06ff]/.test(t);
function lines(ctx,t,w,max){const out=[];let cur='';for(const word of String(t).split(' ')){const x=cur?cur+' '+word:word;if(ctx.measureText(x).width>w&&cur){out.push(cur);cur=word;if(out.length===max)break}else cur=x}
  if(out.length<max&&cur)out.push(cur);if(out.length===max&&ctx.measureText(out[max-1]+' …').width<=w&&String(t).length>out.join(' ').length)out[max-1]+=' …';return out}
async function card(p){
  const W=1200,H=675,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
  const AR='"IBM Plex Sans Arabic","IBM Plex Sans",system-ui,sans-serif',LA='"IBM Plex Sans",system-ui,sans-serif';
  try{await Promise.all([document.fonts.load('700 40px "IBM Plex Sans Arabic"'),document.fonts.load('400 30px "IBM Plex Sans"')])}catch{}
  const thumb=p.thumb&&S.prefs.ytOk===true?await loadImg(p.thumb):null;
  x.fillStyle='#fffdf5';x.fillRect(0,0,W,H);
  x.fillStyle='#ffcc00';x.fillRect(0,0,W,96);
  x.fillStyle='#1d1d1f';x.direction='rtl';x.textAlign='right';x.textBaseline='middle';x.font=`700 38px ${AR}`;x.fillText(LANG.app.title,W-56,50);
  x.direction='ltr';x.textAlign='left';x.font=`600 30px ${LA}`;x.fillText(LANG.app.tagline,56,50);
  let right=W-56,left=56,y=150;
  if(thumb){const tw=480,th=360;x.drawImage(thumb,0,45,480,270,56,140,tw,th*0.75);left=56+tw+40;
    x.fillStyle='rgba(0,0,0,.55)';x.beginPath();x.arc(56+tw/2,140+th*0.375,42,0,7);x.fill();x.fillStyle='#fff';x.beginPath();x.moveTo(56+tw/2-14,140+th*0.375-22);x.lineTo(56+tw/2+24,140+th*0.375);x.lineTo(56+tw/2-14,140+th*0.375+22);x.fill()}
  const w=right-left;
  /* kind · level */
  x.direction='rtl';x.textAlign='right';x.font=`600 28px ${AR}`;x.fillStyle='#8a6d00';x.fillText([p.kind,p.level].filter(Boolean).join(' · '),right,y);y+=62;
  const t=p.title||'';x.fillStyle='#1d1d1f';x.font=`700 52px ${isAr(t)?AR:LA}`;x.direction=isAr(t)?'rtl':'ltr';x.textAlign=isAr(t)?'right':'left';
  for(const l of lines(x,t,w,2)){x.fillText(l,isAr(t)?right:left,y);y+=66}
  if(p.sub&&p.sub!==t){x.font=`400 32px ${LA}`;x.direction='ltr';x.textAlign='left';x.fillStyle='#55565c';x.fillText(lines(x,p.sub,w,1)[0]||'',left,y);y+=56}
  const body=cut(p.text,400);
  if(body){y+=10;const ar=isAr(body);x.font=`400 32px ${ar?AR:LA}`;x.direction=ar?'rtl':'ltr';x.textAlign=ar?'right':'left';x.fillStyle='#333';
    x.fillStyle='#ffcc00';x.fillRect(ar?right+16:left-24,y-22,6,Math.min(4,Math.floor((H-110-y)/46))*46-10);x.fillStyle='#333';
    for(const l of lines(x,body,w,Math.max(1,Math.floor((H-110-y)/46)))){x.fillText(l,ar?right:left,y);y+=46}}
  x.fillStyle='#f3efe2';x.fillRect(0,H-78,W,78);x.fillStyle='#1d1d1f';x.direction='rtl';x.textAlign='right';x.font=`600 28px ${AR}`;x.fillText('الدرس كاملاً في الرابط المرفق ↙',W-56,H-39);
  return new Promise(res=>c.toBlob(b=>res(b),'image/jpeg',.88));
}

/* ---------- send: a small sheet (preview on or off), then the phone's share menu (WhatsApp, Telegram …) ---------- */
async function send(spec,btn){
  if(btn){btn.disabled=true;btn.classList.add('busy')}
  try{
    const t=await tokenOf(spec),url=site()+'?s='+encodeURIComponent(t);
    const title=String(spec.title||(spec.course&&spec.course.title_ar)||(spec.video&&spec.video.title)||'').trim();
    const text=(title?`«${title}»: `:'')+'درس ألمانية في تطبيق «مدرّبتك للألمانية» 👇';
    sheet(url,text,previewOf(spec));
  }catch(e){toast('تعذّرت المشاركة: '+(D.failMsg?D.failMsg(e):e.message||e))}
  finally{if(btn){btn.disabled=false;btn.classList.remove('busy')}}
}
function sheet(url,text,pv){
  const pop=$('#sharesheet')||document.body.appendChild(h('div',{id:'sharesheet',class:'sheet',role:'dialog','aria-modal':'true','aria-labelledby':'sh-h',hidden:true,onclick:e=>{if(e.target.id==='sharesheet')close()}}));
  const close=()=>{pop.hidden=true;if(img.src)URL.revokeObjectURL(img.src)};
  let blob=null,ready=false;const img=h('img',{class:'sh-prev',alt:'معاينة الدرس',hidden:true});
  const wantPv=()=>S.prefs.sharePreview!==false;
  const pvBox=h('label',{class:'sh-opt'},h('input',{type:'checkbox',checked:wantPv()?'':null,onchange:e=>{D.savePrefs({sharePreview:e.target.checked});img.hidden=!e.target.checked||!blob}}),h('span',{text:'أرسلي صورة معاينة مع الرابط'}));
  const inp=h('input',{type:'text',readonly:'',dir:'ltr',value:url,'aria-label':'رابط المشاركة',onfocus:e=>e.target.select()});
  /* with the preview: the phone's share menu carries the image (WhatsApp's own link can carry text only). The link is
     copied first: some phones (iPhone) drop the text when an image is shared, then she pastes it as the caption. */
  const canFiles=()=>{try{return!!(navigator.share&&navigator.canShare&&navigator.canShare({files:[new File([new Blob(['x'])],'x.jpg',{type:'image/jpeg'})]}))}catch{return false}};
  const shareNative=async()=>{
    const file=wantPv()&&blob?new File([blob],LANG.app.shareFile,{type:'image/jpeg'}):null;
    try{if(file&&canFiles()){try{await navigator.clipboard.writeText(text+'\n'+url)}catch{}await navigator.share({files:[file],text:text+'\n'+url});toast('إن وصلت الصورة بلا رابط: الرابط منسوخ، الصقيه تحتها')}
      else await navigator.share({title:'مدرّبتك للألمانية',text,url});close()}
    catch(e){if(!(e&&e.name==='AbortError'))toast('تعذّر فتح قائمة المشاركة: انسخي الرابط')}};
  /* the share button waits until the picture is ready (a video's frame takes a moment): before, it went without it */
  const go=h('button',{class:'btn',type:'button',text:'شاركي…',onclick:shareNative});go.dataset.t=go.textContent;
  const copy=h('button',{class:navigator.share?'btn ghost':'btn',type:'button',text:'انسخي الرابط',onclick:async()=>{try{await navigator.clipboard.writeText(text+'\n'+url)}catch{inp.select();document.execCommand&&document.execCommand('copy')}copy.textContent='نُسخ ✓';toast('نُسخ الرابط: الصقيه في أي محادثة')}});
  const wa=h('a',{class:'btn ghost wa',href:'https://wa.me/?text='+encodeURIComponent(text+'\n'+url),target:'_blank',rel:'noopener',text:'واتساب'});
  wa.addEventListener('click',e=>{if(wantPv()&&canFiles()){e.preventDefault();if(ready)shareNative();else toast('لحظة: أجهّز صورة المعاينة')}});
  const save=h('button',{class:'btn ghost',type:'button',text:'احفظي الصورة',onclick:()=>{if(!blob)return;const a=h('a',{href:img.src,download:LANG.app.shareFile});document.body.append(a);a.click();a.remove()}});
  if(wantPv()){go.disabled=true;go.textContent='أجهّز المعاينة…'}
  card(pv).then(b=>{blob=b;if(b){img.src=URL.createObjectURL(b);img.hidden=!wantPv()}}).catch(()=>{}).finally(()=>{ready=true;go.disabled=false;go.textContent=go.dataset.t});
  pop.replaceChildren(h('div',{class:'sheet-in share-in'},
    h('div',{class:'sheet-top'},h('h3',{id:'sh-h',text:'شاركي هذا الدرس'}),h('button',{class:'mini',type:'button',text:'إغلاق',onclick:close})),
    h('p',{class:'hint',text:'من يفتح الرابط يجد نفس الدرس في التطبيق.'}),img,pvBox,inp,
    h('div',{class:'acts'},navigator.share?go:null,copy,wa),
    navigator.share?null:h('p',{class:'hint',text:'لإرسال صورة المعاينة من الحاسوب: احفظيها ثم أرفقيها مع الرابط.'},' ',save)));
  pop.hidden=false;setTimeout(()=>(navigator.share?go:copy).focus(),50);
}
const ICON='<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>';
/* get(): the spec at the moment of the tap. icon: the round button of the lesson's top bar */
D.shareBtn=(get,{icon=false,cls=''}={})=>{
  const b=h('button',{class:(icon?'fh-share':'mini sharebtn')+(cls?' '+cls:''),type:'button','aria-label':'شاركي هذا الدرس',title:'شاركي هذا الدرس'});
  b.innerHTML=ICON+(icon?'':'<span>شاركي</span>');
  b.addEventListener('click',e=>{e.stopPropagation();const s=typeof get==='function'?get():get;if(s)send(s,b)});
  return b;
};
D.shareSend=send;

/* ---------- open: a link that brought her here ---------- */
const backToPath={text:'رجوع إلى المسار',fn:()=>{D.pathShow&&D.pathShow();window.scrollTo({top:0})}};
async function open(tok){
  const t=tok.slice(0,1),id=tok.slice(2);if(!id||tok[1]!=='.')return false;
  if(t==='c'){const f=findCourse(id);if(!f)return false;D.show('path');D.courseView($('#p-area'),f.L,{level:f.level,title:'درس وصلكِ',back:backToPath});return true}
  if(t==='b'){const f=findBank(id);
    if(f&&f.kind==='write'){D.show('skills');D.skillsShow('write',{task:{...f.x,kind:'unit'},level:f.level});return true}
    if(f){D.skillsOpenShared({kind:f.kind,level:f.level,key:(f.x.kind||f.kind)+'|link',data:D.bankPrep(f.x)});return true}
    const c=findCourse(id);if(c&&c.L.listen){D.skillsOpenShared({kind:'listen',level:c.level,key:(c.L.listen.kind||'dialog')+'|course',data:{...c.L.listen,_id:c.L.id}});return true}
    return false}
  if(t==='y'){D.ytOpen&&D.ytOpen(id);return true}
  if(!fb())return false;
  if(t==='s'){const x=await fetchDoc('lessons',id);if(!x)return false;try{Object.defineProperty(x.data,'_shared',{value:{id:x.id,created:x.created,reused:true},enumerable:false,configurable:true})}catch{}
    return D.openCommunityDoc?(D.openCommunityDoc(x),true):false}
  if(t==='p'){const x=await fetchDoc('links',id);if(!x||!KINDS.includes(x.kind))return false;const m=x.data.m||{},d=x.data.d;if(!d)return false;
    if(x.kind==='video'){D.ytOpen&&D.ytOpen(m.vid,{title:m.title,tx:d});return true}
    if(['read','listen','diktat'].includes(x.kind)){D.skillsOpenShared({kind:x.kind,level:x.level,key:(d.kind||x.kind)+'|link',data:d});return true}
    if(x.kind==='learn'&&D.learnOpenLink){D.learnOpenLink({level:x.level,data:d});return true}
    if(x.kind==='lesson'&&D.lessonView){D.show('path');D.lessonView($('#p-area'),{grammar:m.g||d.title_ar||'',level:x.level,topic:m.t||'',title:'درس وصلكِ',preset:d});return true}
  }
  return false;
}
async function run(tok){
  toast('أفتح الدرس الذي وصلكِ…');
  let ok=false;try{ok=await open(tok)}catch(e){console.warn('share open',e)}
  if(!ok)toast('تعذّر فتح الرابط: ربما حُذف المحتوى أو الرابط ناقص');
}
/* without a profile she first introduces herself; the lesson opens right after (D.shareAfterOnb, app.js) */
D.shareAfterOnb=()=>{const t=store.get(PENDING,null);if(!t)return;store.set(PENDING,null);setTimeout(()=>run(t),400)};
function boot(){
  const q=new URLSearchParams(location.search);const tok=q.get('s');
  if(tok){q.delete('s');const rest=q.toString();history.replaceState(history.state,'',location.pathname+(rest?'?'+rest:'')+location.hash)}
  const t=tok||(S.profile&&store.get(PENDING,null));if(!t)return;if(!tok)store.set(PENDING,null);
  if(!S.profile){store.set(PENDING,t);toast('عرّفي بنفسكِ أولاً، ثم يُفتح الدرس الذي وصلكِ');return}
  setTimeout(()=>run(t),300);
}
if(document.readyState==='complete')boot();else window.addEventListener('load',boot,{once:true});
})();
