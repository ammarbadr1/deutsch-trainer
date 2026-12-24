/* flow.js — moving on without «التالي».
   A right answer goes on by itself after a short pause; a wrong one waits until she gives the right answer herself,
   then goes on. A tap on an empty spot goes on at once; pressing a button in the feedback (listen, map …) pauses it
   and leaves a «متابعة» button. With «الانتقال التلقائي» off in the settings, every place gets its «التالي» button back. */
(()=>{
'use strict';
const D=window.DT,{h,de,norm,S,toast}=D;
const auto=()=>S.prefs.autoNext!==false;
D.autoOn=auto;

/* go(): what comes next. Returns fire() so a caller can go on at once (e.g. «كانت سهلة»). */
D.autoNext=(box,go,{delay=900,label='التالي'}={})=>{
  let done=false,t=0,btn=null;
  const off=()=>{clearTimeout(t);box.removeEventListener('pointerdown',tap,true);box.removeEventListener('keydown',key,true)};
  const fire=()=>{if(done)return;done=true;off();if(btn)btn.remove();go()};
  const manual=()=>{off();if(btn||done)return;btn=h('button',{class:'btn autonext',type:'button',text:label,onclick:fire});box.append(btn)};
  const tap=e=>{if(done)return;if(e.target.closest('button,a,input,textarea,select,summary,details,[role=button]'))return manual();fire()};
  const key=e=>{if(e.key==='Enter'&&!e.target.closest('input,textarea')){e.preventDefault();fire()}};
  if(!auto()){manual();setTimeout(()=>btn&&btn.isConnected&&btn.focus({preventScroll:true}),30);return fire}
  t=setTimeout(()=>{if(box.isConnected)fire();else off()},delay);
  /* the tap that gave the answer must not count: listen from the next frame on */
  setTimeout(()=>{if(!done){box.addEventListener('pointerdown',tap,true);box.addEventListener('keydown',key,true)}},0);
  return fire;
};

/* «السابق» in a one-at-a-time set (report my0s8z84): after the auto-advance she can look back at the items already answered,
   read-only (her answer, the right one, the explanation), and «عودي إلى الحالي» brings her back. The score does not change.
   boxes(): the item elements; cur(): the open item; done(k): item k is answered; ended(): the set shows all items again;
   setPos(k,peeking): the position line. render() replaces the caller's own «show only the open item». */
D.prevNav=({boxes,cur,done,ended,setPos})=>{
  let peek=null;
  const before=v=>{for(let k=v-1;k>=0;k--)if(done(k))return k;return-1};
  const prev=h('button',{class:'mini qprev',type:'button',text:'→ السابق',onclick:()=>{const k=before(peek??cur());if(k>=0){peek=k;render()}}});
  const back=h('button',{class:'mini qprev',type:'button',hidden:true,text:'عودي إلى الحالي',onclick:()=>{peek=null;render()}});
  const tag=h('span',{class:'qpeek',hidden:true,text:'للمراجعة فقط'});
  const el=h('div',{class:'qnav'},prev,back,tag);
  function render(){
    if(ended()){peek=null;el.hidden=true;return}
    const c=cur();if(peek!=null&&peek>=c)peek=null;const v=peek??c;
    boxes().forEach((b,k)=>b.hidden=k!==v);
    prev.hidden=before(v)<0;back.hidden=tag.hidden=peek==null;el.hidden=prev.hidden&&back.hidden;setPos(v,peek!=null);
  }
  return{el,render};
};

/* wrong choice: only the right option stays open; tapping it goes on */
D.fixChoice=(holder,right,then,{prompt='اضغطي على الإجابة الصحيحة للمتابعة'}={})=>{
  const opts=[...holder.querySelectorAll('.opt')];
  for(const o of opts)if(o!==right){o.disabled=true;o.setAttribute('aria-disabled','true')}
  right.disabled=false;right.classList.add('right','fixme');
  const p=h('p',{class:'fixhint',role:'status',text:prompt});holder.after(p);
  let once=false;right.addEventListener('click',e=>{if(once)return;once=true;e.stopPropagation();right.classList.remove('fixme');p.remove();then()},{capture:true});
  setTimeout(()=>right.focus({preventScroll:true}),30);
};

/* wrong typed answer: she types the right one (shown above) in a fresh field; accept(v) decides */
D.fixTyped=(after,accept,then,{prompt='اكتبي الإجابة الصحيحة للمتابعة',hint=''}={})=>{
  const inp=h('input',{class:'de',dir:'ltr',lang:'de',type:'text',autocomplete:'off',autocorrect:'off',autocapitalize:'off',spellcheck:'false','aria-label':prompt});
  const msg=h('p',{class:'fixhint',role:'status',text:prompt});
  const ok=h('button',{class:'btn',type:'submit',text:'تأكيد'});
  const form=h('form',{class:'answer fixrow'},inp,ok);
  form.addEventListener('submit',e=>{e.preventDefault();e.stopPropagation();const v=inp.value.trim();if(!v)return;
    if(accept(v)){inp.disabled=true;ok.remove();msg.remove();form.classList.add('good');then();return}
    form.classList.remove('shake');void form.offsetWidth;form.classList.add('shake');msg.textContent=hint||'ليست هي بعد. انظري إلى الإجابة الصحيحة واكتبيها كما هي.';inp.select()});
  after.after(msg,form);setTimeout(()=>inp.focus({preventScroll:true}),30);
  return form;
};
/* a typed answer matches the right one when they are equal apart from case, punctuation and spaces */
D.sameAnswer=(a,b)=>{const x=norm(a),ys=String(b||'').split('/').map(s=>norm(s)).filter(Boolean);return ys.some(y=>y===x||y.replace(LANG.re.articleSp,'')===x&&!LANG.re.articleSp.test(y))};

/* ---------- unit session: after a step of the path, the next one starts by itself ---------- */
let bar=null,barT=0;
D.flowBarClose=()=>{clearInterval(barT);if(bar){bar.remove();bar=null}};
/* steps: [{id,t,done}], nextT: name of the next step, go(): start it; secs 0 = no countdown (long feedback to read) */
D.flowBar=({title,steps,nextT,go,secs=4})=>{
  D.flowBarClose();
  const dots=h('div',{class:'fb-dots','aria-hidden':'true'},steps.map(s=>h('i',{class:s.done?'ok':s.cur?'cur':''})));
  const left=h('span',{class:'fb-left'});
  const start=h('button',{class:'btn',type:'button',text:'ابدئي الآن',onclick:()=>{D.flowBarClose();go()}});
  const stop=h('button',{class:'mini',type:'button',text:'إيقاف',onclick:()=>{clearInterval(barT);left.textContent='';stop.remove();ring.remove()}});
  const ring=h('i',{class:'fb-ring'});
  bar=h('div',{class:'flowbar',role:'status','aria-live':'polite'},
    h('div',{class:'fb-top'},h('b',{text:title}),h('button',{class:'mini fb-x',type:'button','aria-label':'إغلاق',text:'✕',onclick:D.flowBarClose})),
    dots,
    h('div',{class:'fb-row'},h('span',{},h('span',{text:'التالي: '}),h('b',{text:nextT}),' ',left),h('span',{class:'acts',style:'margin:0'},secs&&auto()?stop:null,start)),
    secs&&auto()?ring:null);
  document.body.append(bar);
  if(secs&&auto()){let n=secs;ring.style.animationDuration=secs+'s';
    const tick=()=>{left.textContent=`(يبدأ خلال ${n})`;if(n--<=0){D.flowBarClose();go()}};tick();barT=setInterval(tick,1000)}
};
})();
