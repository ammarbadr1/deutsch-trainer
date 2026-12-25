/* progress.js — every waiting state (".typing") shows that work is going on: a bar that fills by the expected time
   (an estimate: Gemini does not report a percentage), the seconds since it started, the real stage of the request
   (sending, Gemini analysing / watching the video, retrying after a busy server), and a word of reassurance after
   20 s and after 60 s. It disappears with the waiting state; requests themselves time out in core.js. */
(()=>{
'use strict';
const D=window.DT,{h,toast}=D;
D.progressClock=1; // tests may speed up time
const STAGE={send:'أرسل إلى Gemini…',wait:'Gemini يحلّل…',read:'أرتّب النتيجة…'};
const stageText=x=>{
  if(!x||!x.stage)return'';
  if(x.stage==='retry')return`Gemini مشغول، أحاول مرة أخرى (${x.attempt} من 3)…`;
  if(x.stage==='wait'&&x.video)return'Gemini يشاهد الفيديو ويستخرج النص…';
  return STAGE[x.stage]||'';
};
const live=new Set();
function enhance(el){
  if(el.dataset.prog||!el.isConnected)return;el.dataset.prog='1';
  if(el.closest('#log')&&!D.askLive.n)return; // the coach's short «يكتب …» bubble: no bar unless Gemini is busy
  const bar=h('i',{style:'width:2%'}),prog=h('span',{class:'prog',role:'progressbar','aria-valuemin':'0','aria-valuemax':'100','aria-label':'التقدّم'},bar);
  const meta=h('span',{class:'prog-meta','aria-live':'polite'}),note=h('span',{class:'prog-note'});
  /* «إلغاء» while Gemini works (report mxxxdvng): stops the request and goes one step back, like «رجوع» */
  const stop=h('button',{class:'mini prog-stop',type:'button',hidden:true,text:'إلغاء',onclick:()=>{D.askCancel&&D.askCancel();toast('أُلغي الطلب.');if(!(D.back&&D.back()))el.remove()}});
  el.classList.add('has-prog');el.prepend(h('span',{class:'prog-spin','aria-hidden':'true'}));el.append(prog,meta,note,stop);
  const t0=performance.now();let lastNote='';
  const tick=()=>{
    if(!el.isConnected){live.delete(tick);return}
    const s=(performance.now()-t0)/1000/(D.progressClock||1),expect=+el.dataset.expect||(D.askLive.video?45:14);
    const p=Math.min(95,Math.max(6,Math.round(6+(1-Math.exp(-s/expect))*89)));bar.style.width=p+'%';prog.setAttribute('aria-valuenow',String(p));
    stop.hidden=!D.askLive.n;
    const st=stageText(D.askLive);meta.textContent=[st,s>=2?`منذ ${Math.floor(s)} ث`:''].filter(Boolean).join(' · ');
    const n=s>=60?'يأخذ هذا وقتاً أطول من المعتاد، لكن الطلب ما زال قائماً. سأخبركِ إن توقّف.':s>=20?'ما زلت أعمل؛ الفيديوهات والنصوص الطويلة تحتاج وقتاً.':'';
    if(n!==lastNote){note.textContent=n;lastNote=n}
  };
  live.add(tick);tick();
}
setInterval(()=>{for(const f of[...live])f()},250);
window.addEventListener('dt-ask',()=>{for(const f of[...live])f()});
const scan=root=>{if(root.nodeType!==1)return;if(root.matches('.typing'))enhance(root);root.querySelectorAll&&root.querySelectorAll('.typing').forEach(enhance)};
new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)scan(n)}).observe(document.body,{childList:true,subtree:true});
scan(document.body);
})();
