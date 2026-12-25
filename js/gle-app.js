/* gle-app.js — Grammar Learning Engine, the glue: loads and saves the learner's state, sends the events, and tells the app which lessons
   the engine teaches. The logic is in gle-graph/learner/activity/engine.js, the screens in gle-ui.js (docs/grammar-engine.md).
   A pack without LANG.GRAM has no D.gle: everything stays as it was. */
(()=>{
'use strict';
const D=window.DT,G=window.GLE,P=LANG.GRAM;
if(!P||!G||!G.engine)return;
const{store,norm}=D,KEY='dt_gram_v1',RUN='dt_gramrun_v1',KEEP=7*864e5; // an unfinished lesson can be continued for a week
const E=G.engine(P,{norm,detect:P.detect,lang:D.lang?D.lang():'ar'});
/* read every time: a sync may have brought answers from another device in between */
const load=()=>G.migrate(store.get(KEY,null),P.aliases),save=s=>{if(!s.readOnly)store.set(KEY,s)};

/* unfinished runs stay on this device. One that belongs to an older version of the lesson is dropped, the answers are kept */
const runs=()=>store.get(RUN,null)||{},vOf=r=>(E.lesson(r.lesson)||{}).version||0;
function keep(name,run){const m=runs();if(run&&run.stage!=='end')m[name]={...run,ver:vOf(run),saved:Date.now()};else delete m[name];store.set(RUN,m)}
function resume(name){const r=runs()[name];if(!r||r.v!==1||r.ver!==vOf(r)||Date.now()-r.saved>KEEP||(r.lang&&D.lang&&r.lang!==D.lang())||r.q.some(x=>x.t==='act'&&!E.activity(x.id)||x.t==='card'&&!P.cards[x.id]))return null;return r}

/* events of the engine → js/track.js (only with consent, names and numbers only) */
const TRACK={prerequisite_checked:e=>({skill:e.skill,result:e.verdict,asked:e.asked}),prerequisite_skipped:e=>({skill:e.skill}),activity_answered:e=>({id:e.activity,kind:e.kind,part:e.comp,ok:e.ok,help:e.help}),
  cause_checked:e=>({skill:e.skill,ok:e.confirmed}),skill_mastery_updated:e=>({skill:e.skill,from:e.from,to:e.to}),review_scheduled:e=>({skill:e.skill,days:e.days}),review_completed:e=>({n:e.n,ok:e.ok}),
  assessment_done:e=>({id:e.lesson,score:e.score}),grammar_lesson_done:e=>({id:e.lesson})};
function send(run){for(const e of E.events(run)){const n=e.name==='lesson_completed'?'grammar_lesson_done':e.name;if(TRACK[n])D.trk(n,TRACK[n](e))}}

/* one sitting: what the screens use. Every step is saved, so nothing is lost when the app is closed */
function sit(name,{lesson,part='lesson',skills}={}){
  let run=resume(name);const resumed=!!run;
  if(!run){const s=load();run=E.start(s,{lesson,part,skills});save(s);keep(name,run);send(run)}
  const done=s=>{save(s);keep(name,run);send(run)};
  return{resumed,run,part,step:()=>E.step(run),count:()=>E.count(run),
    answer(v,o){const s=load(),r=E.answer(run,s,v,o);done(s);return r},
    go(){const s=load(),x=E.go(run,s);done(s);return x},
    decide(w){const s=load(),x=E.decide(run,s,w);done(s);return x},
    skipCheck(){const s=load(),x=E.skipCheck(run,s);done(s);return x},
    score:()=>E.score(run),report:()=>E.report(load(),run.lesson)};
}

D.gle={E,G,load,sit,text:x=>E.text(x),
  /* the engine's lesson for a unit of the course, or null */
  forCourse:id=>E.lesson(P.course[id]),
  /* an answer to one of the older exercises also says something about a skill, when the pack names it */
  fromExercise(x,right,hint){const sk=P.course_skills[x.prompt_de];if(!sk)return;const s=load(),d=x.type==='mc'?'rec':'con';
    G.record(s,{skills:sk,dim:d,ok:right,help:hint?'hint':'none',d:2,ctx:'course',src:'course'});save(s)},
  due:()=>E.due(load()),
  /* a rule in the index: does something in it need a review? */
  needsReview(level,i){const c=E.graph.forUnit(level,i);if(!c||!c.ready)return false;const s=load(),ids=new Set(E.graph.skillsOf(c.grammar_id));return E.due(s).some(x=>ids.has(x.skill))||[...ids].some(id=>E.status(s,id).status==='weak')}
};
})();
