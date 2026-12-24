/* rest.js — «خذي استراحة» in every exercise (Ammar, 2026-12-23): the learner always sees how many exercises there are and can stop
   at any point. The place is kept, «اليوم» offers to go on.
   Two stores, both only on this device:
     dt_place_v1  answers given so far in a set of questions, found again by the questions themselves (D.rest.place)
     dt_pause_v1  exercises she paused, with what is needed to open them again (D.rest.kind)
   A screen with exercises:
     D.rest.at({k,kind,title,d})                    what is open now; k names it, d is plain data for opening it again
     D.rest.row({n,of,save})                        «التمرين 3 من 12» with the button; save() → more data for d
     D.rest.kind('name',(d,rec)=>…)                 opens a paused one
     D.rest.done(k)                                 finished: nothing to go on with */
(()=>{
'use strict';
const D=window.DT,{h,store}=D,PAUSE='dt_pause_v1',PLACE='dt_place_v1',KEEP=30*864e5,kinds={};
const fresh=o=>Object.fromEntries(Object.entries(o||{}).filter(([,x])=>Date.now()-x.t<KEEP).sort((a,b)=>b[1].t-a[1].t).slice(0,20));
const paused=()=>fresh(store.get(PAUSE,null)),places=()=>fresh(store.get(PLACE,null));
let now=null;
const R=D.rest={
  at:w=>{now=w},here:()=>now,
  kind(name,fn){kinds[name]=fn},
  /* what a paused exercise kept, however she comes back to it */
  kept:k=>(paused()[k]||{}).d||{},
  done(k){const m=paused();if(k&&m[k]){delete m[k];store.set(PAUSE,m)}},
  /* the answers of one set of questions: get() → saved state or null */
  place(texts){const k=D.hid(texts.join('|'));return{
    get:()=>(places()[k]||{}).s||null,set(s){const m=places();m[k]={t:Date.now(),s};store.set(PLACE,fresh(m))},drop(){const m=places();if(m[k]){delete m[k];store.set(PLACE,m)}}}},
  list:()=>Object.values(paused()).filter(x=>kinds[x.kind]),
  open(k){const x=paused()[k];if(!x)return;if(x.once)R.done(k);kinds[x.kind](x.d||{},x)},
  btn({n,of,where=now,save}){return h('button',{class:'mini restbtn',type:'button',onclick:()=>{
      const p=typeof n==='function'?n():n;D.quiet&&D.quiet();
      if(where&&kinds[where.kind]){const m=paused();m[where.k]={...where,n:p,of:typeof of==='function'?of():of,t:Date.now(),d:{...where.d,...(save?save():{})}};store.set(PAUSE,fresh(m))}
      sheet(p,typeof of==='function'?of():of)}},h('span',{'aria-hidden':'true',text:'☕ '}),h('span',{text:'خذي استراحة'}))},
  row:o=>h('div',{class:'restrow'},o.pos||h('p',{class:'why qpos','aria-live':'polite',text:`${o.word||'التمرين'} ${o.n} من ${o.of}`}),R.btn(o)),
  /* on «اليوم» */
  card(){const xs=R.list().slice(0,3);if(!xs.length)return null;
    return h('div',{class:'t-rest'},xs.map(x=>h('div',{class:'rsrow'},h('button',{type:'button',class:'rs',onclick:()=>R.open(x.k)},h('span',{class:'rs-ic','aria-hidden':'true',text:'☕'}),
      h('span',{class:'rs-tx'},h('small',{text:'تمرين متوقف'}),h('b',{dir:'auto',text:x.title||''}),x.of?h('span',{text:`وصلتِ إلى ${x.n} من ${x.of}`}):null),h('em',{text:'أكملي'})),
      h('button',{type:'button',class:'mini rsx','aria-label':'احذفي التمرين المتوقف',text:'×',onclick:e=>{R.done(x.k);e.currentTarget.parentNode.remove()}}))))}
};
function sheet(n,of){
  const last=document.activeElement,close=()=>{el.remove();removeEventListener('keydown',key,true);last&&last.isConnected&&last.focus({preventScroll:true})},key=e=>{if(e.key==='Escape'){e.stopPropagation();close()}};
  const b=h('button',{class:'btn',type:'button',text:'أكملي الآن',onclick:close});
  const el=h('div',{class:'sheet restsheet',role:'dialog','aria-modal':'true','aria-label':'استراحة'},h('div',{class:'sheet-in'},h('h3',{text:'☕ استراحة'}),
    of?h('p',{text:`وصلتِ إلى ${n} من ${of}.`}):null,h('p',{class:'why',text:'مكانكِ محفوظ. تجدين التمرين في «اليوم» وتكملين متى شئتِ.'}),
    h('div',{class:'acts'},b,h('button',{class:'btn ghost',type:'button',text:'إلى «اليوم»',onclick:()=>{close();D.show('today');window.scrollTo({top:0})}}))));
  document.body.append(el);addEventListener('keydown',key,true);D.applyGender&&D.applyGender();b.focus({preventScroll:true})}
})();
