/* offline.js — the recordings of one level, several or all, kept on the device so that they play without internet
   (Ammar, 2026-12-25; Settings › «اللغة والصوت»). They stand in a cache of their own: sw.js deletes only the caches named after a version,
   so an update of the app keeps them. `INDEX` in that cache says which version of each file is there, `MF` is the manifest that belongs to it.
   D.playClip (core.js) asks D.offClip(url) first; D.courseAudio falls back to D.offManifest(). */
(()=>{
'use strict';
const D=window.DT,{$,h,toast}=D;
const CACHE=LANG.app.store+'-recordings',INDEX='audio/.index.json',MF='audio/manifest.json';
const has='caches'in window;
const open=()=>caches.open(CACHE);
const readJson=async k=>{const r=await(await open()).match(k);return r?r.json():null};
const putJson=async(k,v)=>(await open()).put(k,new Response(JSON.stringify(v),{headers:{'Content-Type':'application/json'}}));

/* file → version. Loaded once at the start; until then, and without downloads, playing works as if this file did not exist */
let idx={},site=null;
const ready=(async()=>{if(!has||!await caches.has(CACHE))return;idx=await readJson(INDEX)||{}})().catch(()=>{});
const verOf=e=>`${e.key||e.text||''}|${e.made||''}`;
const save=()=>putJson(INDEX,idx);
const siteManifest=async()=>{const r=await fetch(MF,{cache:'no-cache'});if(r.status===404)return{};if(!r.ok)throw new Error('manifest '+r.status);return r.json()};
D.offManifest=()=>has&&Object.keys(idx).length?readJson(MF).catch(()=>null):Promise.resolve(null);

/* one file from the site into the cache */
async function fetchFile(file,ver,signal){
  const r=await fetch(file,{cache:'no-cache',signal});if(!r.ok)throw new Error(file+' '+r.status);
  const b=await r.blob();if(!b.size||/text\/html/.test(b.type))throw new Error(file+' is not a recording');
  await(await open()).put(file,new Response(b,{headers:{'Content-Type':b.type||'audio/mpeg'}}));idx[file]=ver;return b;
}
/* the kept copy as a blob address, or null. Not async on purpose: without a copy the player starts at once, as before.
   A recording that was made again since: the new one is fetched (4 s at most) and kept, else the old one plays */
D.offClip=url=>{
  if(!has||!idx[url])return null;
  return(async()=>{
    let b=null;const e=site&&site.get(url);
    if(e&&verOf(e)!==idx[url]&&navigator.onLine){const c=new AbortController(),t=setTimeout(()=>c.abort(),4000);try{b=await fetchFile(url,verOf(e),c.signal);save().catch(()=>{})}catch{}clearTimeout(t)}
    if(!b){const r=await(await open()).match(url);if(!r)return null;b=await r.blob()}
    return URL.createObjectURL(b);
  })().catch(()=>null);
};
/* the manifest core.js has read from the site: says which kept files are out of date */
const byFile=m=>new Map(Object.values(m||{}).filter(e=>e&&e.file).map(e=>[e.file,e]));
D.offSite=m=>{site=byFile(m)};

/* ---------- groups: the folder of a file is its level; other folders (the alphabet) come first ---------- */
const bytes=e=>(e.seconds||12)*(/\.wav$/.test(e.file)?48000:8100);
const mb=n=>{const x=n/1e6;return x<10?Math.max(.1,Math.round(x*10)/10):Math.round(x)};
function groups(m){
  const g=new Map();for(const e of byFile(m).values()){const k=e.file.split('/')[1];if(!g.has(k))g.set(k,[]);g.get(k).push(e)}
  const at=k=>D.LV.findIndex(l=>l.toLowerCase()===k);
  return[...g].map(([k,list])=>{const miss=list.filter(e=>!idx[e.file]),old=list.filter(e=>idx[e.file]&&idx[e.file]!==verOf(e));
    return{k,at:at(k),name:at(k)<0?(k==='abc'?'الحروف وأصواتها':k):D.LV[at(k)],list,miss,old,todo:[...miss,...old],have:list.length-miss.length}}).sort((a,b)=>a.at-b.at);
}

/* ---------- downloading: goes on while she uses the app ---------- */
let man=null,job=null,picked=null,note='';
async function download(list){
  if(job)return;const all=list.reduce((a,e)=>a+bytes(e),0);
  const J=job={ctl:new AbortController(),n:0,of:list.length,got:0,all,why:''};note='';draw();
  try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist().catch(()=>{})}catch{}
  let lock=null;try{lock=await navigator.wakeLock.request('screen')}catch{} // a dark screen can stop the download
  const queue=[...list];let since=0;
  try{
    await putJson(MF,man);
    await Promise.all([1,2,3,4].map(async()=>{
      while(queue.length&&!J.why){const e=queue.shift();
        for(let i=0;;i++){
          try{await fetchFile(e.file,verOf(e),J.ctl.signal);break}
          catch(x){if(J.ctl.signal.aborted){J.why='stop';return}if(x&&x.name==='QuotaExceededError'){J.why='full';return}
            if(!navigator.onLine||i>1){J.why='net';return}await new Promise(r=>setTimeout(r,800*(i+1)))}}
        J.n++;J.got+=bytes(e);if(++since>=10){since=0;await save()}tick()}}));
  }catch(x){J.why=x&&x.name==='QuotaExceededError'?'full':'net'}
  try{await save()}catch{J.why=J.why||'full'}
  try{lock&&lock.release()}catch{}
  job=null;const done=!J.why;if(done)picked=null;
  note=done?'':J.why==='stop'?'توقّف التنزيل. ما نُزّل محفوظ، ويُكمَل من حيث توقّف.':J.why==='full'?'لا تكفي المساحة على هذا الجهاز. احذفي مستوى لا تحتاجينه أو أفرغي مساحة، ثم أكملي.':'انقطع الاتصال. ما نُزّل محفوظ، ويُكمَل من حيث توقّف.';
  if(done)toast('اكتمل تنزيل التسجيلات. تعمل الآن بلا إنترنت.');else if(!card().offsetParent)toast(note);
  draw();
}
async function remove(g){
  if(job)return;const c=await open();for(const e of g.list){await c.delete(e.file);delete idx[e.file]}
  if(Object.keys(idx).length)await save();else{await caches.delete(CACHE)}
  picked&&picked.delete(g.k);note='';draw();
}

/* ---------- the card ---------- */
const card=()=>$('#offCard');
const tick=()=>{const b=$('#off-bar');if(!b||!job)return;const p=Math.round(job.got/job.all*100);b.firstChild.style.width=p+'%';b.setAttribute('aria-valuenow',p);$('#off-n').textContent=`${job.n} من ${job.of} · ${p}%`};
function draw(){
  const box=$('#off-body');if(!box)return;
  if(!man){box.replaceChildren(h('p',{class:'hint',text:note||'أجهّز القائمة…'}));return}
  const gs=groups(man),me=String((D.S.profile&&D.S.profile.level)||'').toLowerCase();
  card().hidden=!gs.length;if(!gs.length)return;
  /* chosen beforehand: her own level, and what is new in a level she already keeps */
  if(!picked)picked=new Set(gs.filter(g=>g.todo.length&&(g.have||g.k===me)).map(g=>g.k));
  const open_=gs.filter(g=>g.todo.length),sel=open_.filter(g=>picked.has(g.k)),todo=sel.flatMap(g=>g.todo);
  const row=g=>{const full=!g.todo.length,state=full?'منزَّل ✓':!g.have?'':g.miss.length?`نُزّل ${g.have} من ${g.list.length}`:`${g.old.length} تسجيل أُعيد إنتاجه`;
    return h('div',{class:'off-row'},
      h('label',{},h('input',{type:'checkbox',checked:full||picked.has(g.k)?'':null,disabled:full||job?'':null,'data-off':g.k,onchange:e=>{e.target.checked?picked.add(g.k):picked.delete(g.k);draw();const n=$(`[data-off="${g.k}"]`);n&&n.focus()}}),
        h('b',{text:g.name}),h('span',{class:'hint',text:`نحو ${mb((full?g.list:g.todo).reduce((a,e)=>a+bytes(e),0))} م.ب`}),state?h('span',{class:'off-st'+(full?' ok':''),text:state}):null),
      g.have&&!job?h('button',{class:'mini',type:'button',text:'حذف','aria-label':`حذف تسجيلات ${g.name}`,onclick:()=>remove(g).catch(()=>toast('تعذّر الحذف.'))}):null)};
  box.replaceChildren(...[
    open_.length>1?h('div',{class:'off-row off-all'},h('label',{},h('input',{type:'checkbox','data-off':'*',checked:sel.length===open_.length?'':null,disabled:job?'':null,onchange:e=>{picked=new Set(e.target.checked?open_.map(g=>g.k):[]);draw();const n=$('[data-off="*"]');n&&n.focus()}}),h('b',{text:'كل المستويات'}))):null,
    ...gs.map(row),
    job?h('div',{class:'off-job'},h('div',{class:'bar',id:'off-bar',role:'progressbar','aria-label':'تقدّم التنزيل','aria-valuemin':0,'aria-valuemax':100,'aria-valuenow':0},h('i',{style:'width:0'})),
        h('div',{class:'acts'},h('span',{class:'hint',id:'off-n'}),h('button',{class:'btn ghost',type:'button',text:'أوقفي التنزيل',onclick:()=>job&&job.ctl.abort()})),
        h('p',{class:'hint',text:'يمكنكِ متابعة التعلّم أثناء التنزيل، لكن لا تغلقي التطبيق.'}))
      :open_.length?h('button',{class:'btn',type:'button',id:'off-go',disabled:todo.length?null:'',text:todo.length?`نزّلي المحدّد (نحو ${mb(todo.reduce((a,e)=>a+bytes(e),0))} م.ب)`:'اختاري مستوى للتنزيل',onclick:()=>download(todo)}):null,
    note&&!job?h('p',{class:'why',role:'status',text:note}):null].filter(Boolean));
  tick();
}
async function refresh(){
  if(job){draw();return}
  await ready;
  try{man=await siteManifest();site=byFile(man);if(/^انقطع|^لا يوجد/.test(note))note='';if(!navigator.onLine)throw 0} // sw.js may have answered with its copy
 
  catch{const kept=await D.offManifest();man=kept||man;note=man?'لا يوجد اتصال بالإنترنت الآن. ما نُزّل يعمل، والباقي يحتاج إلى الاتصال.':'لا يوجد اتصال بالإنترنت الآن. افتحي هذه الصفحة عند الاتصال لتنزيل التسجيلات.'}
  draw();
}
if(!card())return;
if(!has){card().hidden=true;return}
draw();
new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting))refresh()},{rootMargin:'20000px'}).observe(card());
})();
