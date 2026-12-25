/* session.js — «جلسة اليوم» (Ammar, 2026-12-21): one button on «اليوم» that runs a short review of the due cards,
   then the next step of the path, then a short summary, so the learner does not have to decide anything.
   The state is kept for the day (dt_session_v1), so leaving half-way and coming back continues where she stopped. */
(()=>{
'use strict';
const D=window.DT,{h,store,today,S}=D;
const KEY='dt_session_v1',MAXC=8;
const load=()=>{const s=store.get(KEY,null);return s&&s.day===today()?s:null};
const save=s=>store.set(KEY,s);
const dueN=()=>D.memDue?D.memDue().length:0;

/* what the session holds now: the review (while cards are due and it is not done) and the path step */
D.sessionPlan=()=>{
  const st=load()||{done:{}},n=D.pathNext&&D.pathNext(),due=dueN();
  const steps=[];
  if(st.done.review||due)steps.push({id:'review',done:!!st.done.review,t:st.done.review?`مراجعة ${D.n(st.cards||0,'bitaqa')}`:`مراجعة ${D.n(Math.min(due,MAXC),'bitaqa')}`,mins:Math.ceil(Math.min(due,MAXC)*.5)});
  if(st.done.path||n)steps.push({id:'path',done:!!st.done.path,t:st.done.path?st.stepT:(n.title||n.label),mins:8});
  return{steps,finished:!!st.finished,started:!!st.started,mins:steps.filter(x=>!x.done).reduce((a,x)=>a+x.mins,0),st};
};

const dots=()=>D.sessionPlan().steps.map(x=>({done:x.done,cur:false})).concat([{done:false,cur:true}]);
function between(doneT){
  const p=D.sessionPlan(),nx=p.steps.find(x=>!x.done);
  D.flowBar&&D.flowBar({title:`جلسة اليوم · ✓ ${doneT}`,steps:dots(),nextT:nx?nx.t:'ملخّص الجلسة',go:next,secs:5});
}
const minsNow=()=>(S.days[today()]||{}).mins||0; // time in use (core.js), not the clock
function next(){
  const st=load()||{day:today(),done:{}};if(!st.started)st.m0=minsNow();st.started=true;save(st);
  const p=D.sessionPlan(),nx=p.steps.find(x=>!x.done);
  if(!nx)return summary();
  if(nx.id==='review'){
    const list=D.memDue().slice(0,MAXC);
    if(!list.length){st.done.review=true;st.cards=0;save(st);return next()}
    st.active='review';save(st);D.show('review','cards');
    D.memStart(list,{onEnd:s=>{const t=load()||st;t.done.review=true;t.cards=s.q.length;t.ok=s.ok;t.active='';save(t);between('المراجعة')}});
    return;
  }
  const n=D.pathNext&&D.pathNext();
  if(!n){st.done.path=true;save(st);return next()}
  st.active='path';st.stepT=n.title||n.label;save(st);n.go();
}
D.sessionStart=next;
/* path.js calls this when a step is finished: true = the session takes over from the unit's own «next step» bar */
D.sessionStepDone=stepAr=>{
  const st=load();if(!st||st.active!=='path')return false;
  st.done.path=true;st.active='';st.stepT=st.stepT||stepAr;save(st);
  setTimeout(()=>between(stepAr),600);return true;
};
function summary(){
  const st=load()||{day:today(),done:{}};
  if(!st.finished)D.trk('session_done',{steps:Object.values(st.done||{}).filter(Boolean).length,mins:minsNow()-(st.m0||0)});
  st.finished=true;st.active='';save(st);
  D.flowBarClose&&D.flowBarClose();D.show('today');window.scrollTo({top:0});
}
/* the card on «اليوم» once the session is over */
D.sessionDoneCard=()=>{
  const st=load();if(!st||!st.finished)return null;
  const mins=Math.floor((S.days[today()]||{}).mins||0),parts=[];
  if(st.done.review&&st.cards)parts.push(`راجعتِ ${D.n(st.cards,'bitaqa')} (${st.ok||0} صحيحة)`);
  if(st.done.path&&st.stepT)parts.push(`أكملتِ «${st.stepT}»`);
  return h('div',{class:'card sess-done'},h('b',{text:'✓ أنهيتِ جلسة اليوم'}),
    h('p',{class:'why',style:'margin:4px 0 0',text:(parts.length?parts.join('، ')+'. ':'')+`تدرّبتِ اليوم ${D.n(mins,'daqiqa')}.`}));
};
})();
