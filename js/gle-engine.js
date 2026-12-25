/* gle-engine.js — Grammar Learning Engine, part 4: diagnosis, lesson orchestration, feedback, assessment, review.
   Pure functions, no DOM, no storage, no AI (docs/grammar-engine.md). A «run» is one sitting: plain data that can be saved and
   continued. The screen asks E.step(run), shows it, and calls E.answer / E.go / E.choose; the engine decides what comes next.

   const E=GLE.engine(pack,{norm,detect,lang})   pack: {concepts,skills,relations,lessons,cards,activities,errors,error_sets,aliases}
   run=E.start(state,{lesson|skills,part:'lesson'|'assess'|'review'},now) */
(root=>{
'use strict';
const GLE=root.GLE=root.GLE||{};
/* the order of a lesson by what the rule is about. A component appears only when the lesson has content for it and the learner needs it.
   «build» stands for the segments: one small piece of the rule, its practice, then the next piece */
const TEMPLATES=GLE.TEMPLATES={
  function:['warm_up','learning_need','context_introduction','noticing','guided_discovery','explicit_explanation','arabic_bridge','build','grammar_contrast','independent_practice','communicative_production','retrieval_practice','reflection'],
  form:['warm_up','learning_need','guided_discovery','explicit_explanation','arabic_bridge','build','context_introduction','noticing','independent_practice','retrieval_practice','communicative_production','reflection'],
  contrast:['warm_up','learning_need','context_introduction','guided_discovery','grammar_contrast','explicit_explanation','arabic_bridge','build','independent_practice','communicative_production','retrieval_practice','reflection'],
  style:['warm_up','learning_need','context_introduction','noticing','guided_discovery','explicit_explanation','build','grammar_contrast','independent_practice','arabic_bridge','communicative_production','retrieval_practice','reflection']
};
const LIMIT=GLE.LIMIT={checks:5,checksPerSkill:2,bridgeItems:2,probes:2,inserted:6,review:6,warm:1};
/* how many questions a small piece of the rule gets, by what is known about its skill */
const DOSE={weak:3,unknown:2,uncertain:2,recognised:2,understood:2,usable:1,mastered:0};
const uniq=a=>[...new Set(a)];

GLE.engine=(pack,env={})=>{
  const G=GLE.graph(pack),A=new Map((pack.activities||[]).map(a=>[a.activity_id,a])),cards=pack.cards||{};
  env={norm:s=>String(s||'').toLowerCase().replace(/[.,!?]/g,'').replace(/\s+/g,' ').trim(),lang:'en',...env};
  const status=(state,id,now)=>GLE.status(state,id,G.skill(id)||{},now);
  const level=(state,id,now)=>status(state,id,now).status;

  /* ---------- choosing activities ---------- */
  /* never seen first, then the one seen longest ago; the first target skill counts more than the others; then the right difficulty.
     No dice: the same learner in the same state gets the same lesson, so it can be tested */
  function choose(state,{skills,use,n=1,d=2,not=[],dims=null,kind=null,fresh=false}){
    const uses=[].concat(use),out=[];
    const list=[...A.values()].filter(a=>a.use.some(u=>uses.includes(u))&&!not.includes(a.activity_id)&&a.target_skills.some(s=>skills.includes(s))&&(!dims||dims.includes(a.dim))&&(!kind||a.kind===kind)&&(!fresh||!state.seen[a.activity_id]));
    const score=a=>(state.seen[a.activity_id]||0)/1e9*1e3+(skills.includes(a.target_skills[0])?0:5)+Math.abs(a.difficulty-d)*2;
    const contexts=[];
    while(out.length<n&&list.length){list.sort((a,b)=>score(a)+(contexts.includes(a.context)?1:0)-score(b)-(contexts.includes(b.context)?1:0));const a=list.shift();out.push(a);contexts.push(a.context)}
    return out;
  }
  const wantD=st=>({weak:1,unknown:1,uncertain:1,recognised:2,understood:2,usable:3,mastered:3}[st]||2);
  const act=(a,comp,x={})=>({t:'act',comp,id:a.activity_id,...x}),card=(id,comp,x={})=>({t:'card',comp,id,...x});

  /* ---------- D. diagnosis ---------- */
  /* no data is «unknown», never «weak»: it leads to a question, not to a review */
  function diagnose(state,concept,now){
    return G.needs(concept).map(n=>{const s=status(state,n.skill,now);
      return{...n,verdict:s.status==='weak'?'weak':s.status==='unknown'?'unknown':s.fading?'fading':['uncertain','recognised'].includes(s.status)?'uncertain':'known'}});
  }
  const lessonOf=id=>(pack.lessons||[]).find(l=>l.lesson_id===id)||null;

  /* ---------- E. the plan of a lesson ---------- */
  function plan(run,state,now){
    const L=lessonOf(run.lesson),q=[],used=()=>q.filter(x=>x.t==='act').map(x=>x.id).concat(run.used);
    const has={
      learning_need:()=>L.need&&q.push(card(L.need,'learning_need')),
      warm_up:()=>{const due=GLE.dueList(state,G,now,{ahead:0}).map(x=>x.skill).filter(s=>!L.skills.includes(s)&&!run.checked.includes(s));
        for(const a of due.length?choose(state,{skills:due,use:['review','diagnose','bridge'],n:LIMIT.warm,not:used()}):[])q.push(act(a,'warm_up'))},
      context_introduction:()=>L.context&&q.push(card(L.context,'context_introduction')),
      noticing:()=>{for(const a of(L.noticing||[]))q.push(act(A.get(a),'noticing'))},
      guided_discovery:()=>{for(const a of(L.discovery||[]))q.push(act(A.get(a),'guided_discovery'))},
      explicit_explanation:()=>L.explain&&q.push(card(L.explain,'explicit_explanation')),
      arabic_bridge:()=>bridgeCard(L.bridge),
      build:()=>{for(const g of L.segments||[])segment(g)},
      grammar_contrast:()=>{const c=L.contrast;if(!c)return;const st=level(state,c.skills[0],now);if(st==='mastered')return;q.push(card(c.card,'grammar_contrast'));
        for(const a of choose(state,{skills:c.skills,use:'practice',n:Math.max(1,DOSE[st]),d:wantD(st),not:used()}))q.push(act(a,'grammar_contrast'))},
      independent_practice:()=>{const st=L.skills.map(s=>[s,level(state,s,now)]),shaky=st.filter(x=>x[1]!=='mastered').map(x=>x[0]);
        for(const a of choose(state,{skills:shaky.length?shaky:L.skills,use:'independent',n:Math.min(L.independent||4,Math.max(2,shaky.length)),d:shaky.length>3?2:3,not:used()}))q.push(act(a,'independent_practice'))},
      communicative_production:()=>{for(const a of(L.production||[]))q.push(act(A.get(a),'communicative_production'))},
      /* back to what the lesson began with, and to prerequisites that were shaky or skipped, now after a pause */
      retrieval_practice:()=>{const back=uniq([...run.weak,...run.skipped]).slice(0,2),n=back.length?2:1;
        for(const a of choose(state,{skills:back.length?back:[L.skills[0]],use:back.length?['bridge','diagnose','review']:['independent','review'],n,not:used()}))q.push(act(a,'retrieval_practice'))},
      reflection:()=>q.push({t:'report',comp:'reflection'})
    };
    function bridgeCard(id,comp='arabic_bridge'){const c=id&&cards[id];if(c&&(!c.langs||c.langs.includes(run.lang)))q.push(card(id,comp))}
    function segment(g){const st=level(state,g.skills[0],now),dose=g.n!=null?Math.min(g.n,DOSE[st]):DOSE[st];
      if(g.card)q.push(card(g.card,'explicit_explanation',{seg:g.skills[0],brief:['usable','mastered'].includes(st)}));bridgeCard(g.bridge);
      for(const a of choose(state,{skills:g.skills,use:'practice',n:dose,d:wantD(st),not:used()}))q.push(act(a,'guided_practice',{seg:g.skills[0]}))}
    for(const c of L.components||TEMPLATES[L.focus]||TEMPLATES.function)if(has[c])has[c]();
    return q;
  }

  /* ---------- a run ---------- */
  function start(state,{lesson=null,part='lesson',skills=null},now=Date.now()){
    const L=lessonOf(lesson),run={v:1,part,lesson,lang:env.lang,at:now,stage:'',q:[],i:0,used:[],checked:[],weak:[],shaky:[],skipped:[],miss:{},probe:null,ins:0,res:[],ev:[]};
    if(part==='lesson'){
      emit(run,'lesson_started',{lesson},now);run.stage='check';
      const need=diagnose(state,L.grammar_id,now);run.weak=need.filter(n=>n.verdict==='weak').map(n=>n.skill);
      for(const n of need.filter(n=>['unknown','uncertain','fading'].includes(n.verdict)).slice(0,LIMIT.checks))
        for(const a of choose(state,{skills:[n.skill],use:'diagnose',n:1,d:1,not:run.q.map(x=>x.id)}))run.q.push(act(a,'prerequisite_recall',{check:n.skill}));
      for(const n of need)if(n.verdict==='known'||n.verdict==='weak')emit(run,'prerequisite_checked',{skill:n.skill,verdict:n.verdict,asked:false},now);
    }else if(part==='assess'){run.stage='assess';run.q=assessment(state,L,now)}
    else{run.stage='review';run.skills=skills||GLE.dueList(state,G,now).map(x=>x.skill);run.q=reviewItems(state,run.skills,now)}
    settle(run,state,now);return run;
  }
  /* the queue is empty: what comes now */
  function settle(run,state,now){
    while(run.i>=run.q.length&&run.stage!=='end'){
      if(run.stage==='check'){
        run.stage='offer';const list=uniq([...run.weak,...run.shaky]);
        if(list.length){run.q.push({t:'offer',comp:'prerequisite_recall',skills:list,weak:run.weak.slice()});break}
      }else if(run.stage==='offer'||run.stage==='bridge'){run.stage='lesson';run.q.push(...plan(run,state,now))}
      else if(run.stage==='lesson'){run.stage='end';finish(run,state,now)}
      else{if(!run.q.length||run.q[run.q.length-1].t!=='report'){run.q.push({t:'report',comp:run.stage});finish(run,state,now);run.stage='end'}else run.stage='end'}
    }
  }
  function finish(run,state,now){
    if(run.done)return;run.done=now;
    if(run.part==='lesson'){const l=state.lessons[run.lesson]=state.lessons[run.lesson]||{};l.done=l.done||now;l.times=(l.times||0)+1;emit(run,'lesson_completed',{lesson:run.lesson},now)}
    if(run.part==='assess'){const r=score(run),l=state.lessons[run.lesson]=state.lessons[run.lesson]||{};l.score=r.score;l.best=Math.max(l.best||0,r.score);l.assessed=now;l.transfer=r.kinds.transfer||null;emit(run,'assessment_done',{lesson:run.lesson,score:r.score},now)}
    if(run.part==='review')emit(run,'review_completed',{n:run.res.length,ok:run.res.filter(x=>x.ok).length},now);
  }
  const emit=(run,name,props,now)=>run.ev.push({name,t:now,...props});
  /* the events since the last call; the app decides what to do with them */
  const events=run=>run.ev.splice(0);
  const step=run=>{const x=run.q[run.i]||null;return x&&x.t==='act'?{...x,activity:A.get(x.id),n:run.i+1,of:run.q.length}:x&&x.t==='card'?{...x,card:cards[x.id],n:run.i+1,of:run.q.length}:x};
  /* how many exercises there are: the questions before the lesson, the refresher and the lesson are counted apart, because the
     lesson is put together only when the others are answered. of can grow after a mistake and shrink when a skill already sits */
  function count(run){const g=x=>x.check?'check':x.comp==='prerequisite_recall'?'bridge':'main',x=run.q[run.i];if(!x)return null;
    const k=x.t==='act'?g(x):run.stage==='bridge'?'bridge':'main',same=run.q.map((y,i)=>[y,i]).filter(([y])=>y.t==='act'&&g(y)===k);
    return{part:run.part==='lesson'?k:run.part,n:same.filter(([,i])=>i<run.i).length+(x.t==='act'?1:0),of:same.length}}
  function go(run,state,now=Date.now()){const x=run.q[run.i];if(x&&x.t==='report'&&run.part==='lesson'&&run.i===run.q.length-1){run.stage='end';finish(run,state,now)}
    run.i++;settle(run,state,now);return step(run)}
  const insert=(run,...xs)=>{const free=xs.filter(Boolean).slice(0,Math.max(0,LIMIT.inserted-run.ins));run.ins+=free.length;run.q.splice(run.i+1,0,...free)};

  /* the offer to refresh a prerequisite: 'review' | 'skip'. Skipping is always possible, it is written down and its effect is watched */
  function decide(run,state,what,now=Date.now()){
    const x=run.q[run.i];if(!x||x.t!=='offer')return step(run);const c=lessonOf(run.lesson).grammar_id;
    if(what==='skip'){run.skipped=x.skills;GLE.skipped(state,c,x.skills,now);for(const s of x.skills)emit(run,'prerequisite_skipped',{skill:s},now)}
    else{run.stage='bridge';for(const s of x.skills){const def=G.skill(s);if(def.card)run.q.push(card(def.card,'prerequisite_recall',{seg:s}));
      for(const a of choose(state,{skills:[s],use:'bridge',n:run.weak.includes(s)?LIMIT.bridgeItems:1,d:1,not:run.used}))run.q.push(act(a,'prerequisite_recall',{seg:s}))}}
    return go(run,state,now);
  }
  /* leave the questions about prerequisites: nothing is known then, and nothing is assumed */
  function skipCheck(run,state,now=Date.now()){if(run.stage!=='check')return step(run);const left=run.q.slice(run.i).map(x=>x.check);
    run.skipped=uniq(left);GLE.skipped(state,lessonOf(run.lesson).grammar_id,run.skipped,now);for(const s of run.skipped)emit(run,'prerequisite_skipped',{skill:s},now);
    run.i=run.q.length;settle(run,state,now);return step(run)}

  /* ---------- answers ---------- */
  function answer(run,state,given,{help='none'}={},now=Date.now()){
    const x=run.q[run.i],a=A.get(x.id),k=GLE.KINDS[a.activity_type],res=k.judge(a,given,env),free=a.activity_type==='free_production';
    const err=res.ok?null:GLE.findError(a,res,env,pack),fb=feedback(a,res,err);
    /* a free text without enough sentences of the wanted kind shows nothing about the skill: ask for more, charge nothing */
    if(free&&!res.ok&&!(res.hits||[]).some(h=>!h.ok)){if(!x.more){x.more=true;return{ok:false,incomplete:true,feedback:fb,res}}}
    const src=run.part==='assess'?'assess':run.part==='review'?'review':x.check?'diagnose':x.probe?'probe':free?'production':'practice';
    let changes=[];const due=s=>state.skills[s]&&state.skills[s].rev?state.skills[s].rev.due:0,was=a.target_skills.map(due);
    if(free){const hits=res.hits||[]; // one text is one success, however many good sentences it has
      for(const h of[...hits.filter(h=>h.ok).slice(0,1),...hits.filter(h=>!h.ok)])changes.push(...GLE.record(state,{skills:h.skills||a.target_skills,dim:a.dim,ok:h.ok,help,d:a.difficulty,ctx:a.context,src,err:h.error},now));state.seen[a.activity_id]=now}
    else changes=GLE.record(state,{id:a.activity_id,skills:a.target_skills,dim:a.dim,ok:res.ok,help,d:a.difficulty,ctx:a.context,src,err,blame:err?uniq(fb.causes.map(c=>c.skill)):null},now);
    run.used.push(a.activity_id);run.res.push({id:a.activity_id,ok:res.ok,help,kind:a.kind||'',err});
    emit(run,'activity_answered',{activity:a.activity_id,kind:a.activity_type,comp:x.comp,ok:res.ok,help:help!=='none'},now);
    for(const c of changes)emit(run,'skill_mastery_updated',c,now);
    a.target_skills.forEach((s,i)=>{if(due(s)!==was[i])emit(run,'review_scheduled',{skill:s,days:Math.max(0,Math.round((due(s)-now)/864e5))},now)});
    if(x.check)checkStep(run,state,x,res.ok,now);
    else if(x.probe)probeStep(run,state,x,res.ok,fb,now);
    else if(run.part!=='assess')after(run,state,x,a,res.ok,err,fb,now);
    return{ok:res.ok,feedback:fb,res,changes};
  }
  /* one right answer is enough to go on; one wrong answer asks a second question; two wrong answers mean weak */
  function checkStep(run,state,x,ok,now){
    const s=x.check,tries=(run.miss['c:'+s]=(run.miss['c:'+s]||0)+1),bad=run.miss['b:'+s]=(run.miss['b:'+s]||0)+(ok?0:1);
    if(!run.checked.includes(s))run.checked.push(s);
    if(!ok&&tries<LIMIT.checksPerSkill){const n=choose(state,{skills:[s],use:'diagnose',n:1,d:1,not:run.used})[0];if(n){run.q.splice(run.i+1,0,act(n,'prerequisite_recall',{check:s}));return}}
    const verdict=!bad?'known':bad===tries?(tries>1?'weak':'uncertain'):'uncertain';
    if(verdict==='weak')run.weak.push(s);else if(verdict==='uncertain')run.shaky.push(s);
    emit(run,'prerequisite_checked',{skill:s,verdict,asked:true},now);
  }
  /* practice after an answer: look for the cause, come back to the skill later, explain again after two misses, stop when it sits */
  function after(run,state,x,a,ok,err,fb,now){
    const s=x.seg||a.target_skills[0];
    if(ok){run.miss[s]=0;
      /* two right in a row without help: the rest of this small piece is not needed */
      const last=run.res.slice(-2);if(x.comp==='guided_practice'&&last.length===2&&last.every(r=>r.ok&&r.help==='none')&&run.q[run.i-1]&&run.q[run.i-1].seg===x.seg){for(let j=run.i+1;j<run.q.length&&run.q[j].seg===x.seg&&run.q[j].t==='act';)run.q.splice(j,1)}
      return}
    run.miss[s]=(run.miss[s]||0)+1;const add=[];
    const causes=fb.causes.filter(c=>c.probe&&A.has(c.probe)&&!run.used.includes(c.probe));
    for(const c of fb.causes)GLE.cause(state,c.skill,c.misconception,'suspected',now);
    if(fb.causes.length>1&&causes.length){run.probe={err,causes:fb.causes.map(c=>({...c,s:'suspected'}))};
      for(const c of causes.slice(0,LIMIT.probes))add.push(act(A.get(c.probe),'cause_check',{probe:c.misconception}));insert(run,...add);return}
    const again=A.get(fb.next)||choose(state,{skills:[fb.causes[0]?fb.causes[0].skill:s],use:['practice','bridge'],n:1,d:1,not:run.used.concat(run.q.map(y=>y.id))})[0];
    const c=(G.skill(s)||{}).card;if(run.miss[s]>=2&&c)add.push(card(c,'explicit_explanation',{again:true}));
    if(again&&!run.used.includes(again.activity_id))add.push(act(again,'guided_practice',{seg:x.seg}));insert(run,...add);
  }
  /* a question asked only to find the cause: wrong = this is the cause; right = it is not. All right = it was a slip */
  function probeStep(run,state,x,ok,fb,now){
    const p=run.probe;if(!p)return;const c=p.causes.find(y=>y.misconception===x.probe);if(!c)return;c.s=ok?'refuted':'confirmed';GLE.cause(state,c.skill,c.misconception,c.s,now);
    emit(run,'cause_checked',{skill:c.skill,confirmed:!ok},now);
    const more=run.q[run.i+1]&&run.q[run.i+1].probe;
    if(!ok){while(run.q[run.i+1]&&run.q[run.i+1].probe)run.q.splice(run.i+1,1);
      const def=G.skill(c.skill)||{},n=A.get(c.follow_up)||choose(state,{skills:[c.skill],use:['practice','bridge'],n:1,d:1,not:run.used.concat(run.q.map(y=>y.id))})[0];
      insert(run,def.card?card(def.card,'explicit_explanation',{again:true}):null,n?act(n,'guided_practice',{}):null);
      fb.cause={state:'confirmed',skill:c.skill,text:c.text};run.probe=null}
    else if(!more){const open=p.causes.filter(y=>y.s==='suspected');fb.cause={state:open.length?'open':'slip',skill:null};run.probe=null}
  }

  /* ---------- G. feedback ---------- */
  /* what is seen in the answer, what was right in it, the rule, why, an example, possible causes, what to do next.
     A cause is only ever «suspected» here. An error text that has nothing to do with the question's skills is not used */
  function feedback(a,res,err){
    const sol=GLE.solution(a),e=err&&(pack.errors||{})[err];
    const near=uniq(a.target_skills.flatMap(s=>[s,...G.roots(s)])),fits=e&&e.causes.some(c=>near.includes(c.skill));
    const f={ok:res.ok,state:res.ok?'right':fits?'observed':'unclear',solution:sol,parts:typeof res.given==='string'&&typeof sol==='string'&&!a.options&&!res.ok?GLE.compare(res.given,sol,env.norm):null,
      explanation:a.explanation||null,causes:[],next:a.follow_up_activity||null,rule:(G.skill(a.target_skills[0])||{}).rule||null};
    if(res.ok||!fits)return f;
    return{...f,error:err,observed:e.observed,right:e.right||null,rule:e.rule||f.rule,why:e.why||null,example:e.example||null,causes:e.causes.filter(c=>near.includes(c.skill)),next:e.follow_up||f.next};
  }

  /* ---------- H. assessment ---------- */
  /* questions from a store of their own, in situations the lesson did not use; skills are spread */
  function assessment(state,L,now){
    const q=[],b=L.assess||{},pickOne=(kind,fresh)=>{const count={};for(const x of q)for(const s of A.get(x.id).target_skills)count[s]=(count[s]||0)+1;
      const order=L.skills.slice().sort((x,y)=>(count[x]||0)-(count[y]||0)||(level(state,x,now)==='weak'?-1:0)-(level(state,y,now)==='weak'?-1:0));
      for(const s of order){const a=choose(state,{skills:[s],use:'assess',kind,n:1,not:q.map(x=>x.id),fresh})[0];if(a)return a}return null};
    for(const[kind,n]of Object.entries(b))for(let i=0;i<n;i++){let a=pickOne(kind,true),again=false;if(!a){a=pickOne(kind,false);again=true}if(a)q.push(act(a,'assessment',again?{again:true}:{}))}
    return q;
  }
  function score(run){const kinds={};let ok=0,n=0;run.res.forEach(r=>{const k=kinds[r.kind||'practice']=kinds[r.kind||'practice']||{ok:0,n:0};k.n++;n++;if(r.ok){k.ok++;ok++}});
    return{score:n?Math.round(ok/n*100):0,ok,n,kinds}}

  /* ---------- I. review ---------- */
  /* for each skill a question for the lowest kind of knowledge that is still missing; skills are mixed, not in blocks */
  function reviewItems(state,skills,now){const q=[];
    for(const s of skills){if(q.length>=LIMIT.review)break;const st=status(state,s,now),want=st.missing.filter(d=>GLE.DIMS.includes(d));
      const o={skills:[s],use:['review','independent','practice','diagnose','bridge'],n:1,d:wantD(st.status),not:q.map(x=>x.id)};
      const a=(want.length&&choose(state,{...o,dims:want.slice(0,2)})[0])||choose(state,o)[0];if(a)q.push(act(a,'review'))}
    return q}

  /* ---------- what the learner is told ---------- */
  /* finished, tested, mastered and kept are four different things and are reported apart */
  function report(state,lessonId,now=Date.now()){
    const L=lessonOf(lessonId),l=state.lessons[lessonId]||{},skills=L.skills.map(id=>({...status(state,id,now),name:G.skill(id).name}));
    const pre=diagnose(state,L.grammar_id,now),mis=L.skills.concat(pre.map(p=>p.skill)).flatMap(id=>Object.entries((state.skills[id]||{mis:{}}).mis).filter(([,m])=>m.s==='confirmed').map(([m])=>({skill:id,misconception:m})));
    const skip=GLE.skipEffect(state,L.grammar_id),due=skills.concat(pre.map(p=>status(state,p.skill,now))).filter(s=>s.due).sort((a,b)=>a.due-b.due)[0];
    const by=x=>skills.filter(s=>s.status===x),low=by('weak')[0]||pre.filter(p=>p.verdict==='weak').map(p=>({id:p.skill}))[0];
    const trouble=skip&&skip.trouble[0],noUse=skills.find(s=>s.missing.includes('spo'));
    const next=trouble?{do:'prerequisite',skill:trouble.skill}:low?{do:'review',skill:low.id}:!l.done?{do:'lesson'}:l.best==null?{do:'assess'}:noUse?{do:'produce',skill:noUse.id}:{do:'wait',due:due?due.due:null,skill:due?due.id:null};
    return{completed:!!l.done,score:l.score??null,best:l.best??null,transfer:l.transfer||null,skills,mastered:by('mastered').length,retention:GLE.retention(state,L.skills),prerequisites:pre,misconceptions:mis,skip,next};
  }
  /* the short explanation that belongs to the question on the screen */
  const ruleFor=x=>{const a=x&&A.get(x.id),d=a&&G.skill(a.target_skills[0]);return d&&d.card?cards[d.card]:null};

  function validate(){
    const E=[...G.validate()];const ids=new Set();
    for(const a of pack.activities||[]){if(ids.has(a.activity_id))E.push(`activity ${a.activity_id} is there twice`);ids.add(a.activity_id);for(const m of GLE.checkActivity(a,pack))E.push(`activity ${a.activity_id}: ${m}`)}
    for(const[id,e]of Object.entries(pack.errors||{})){if(!e.observed)E.push(`error ${id}: no text for what is seen`);if(!(e.causes||[]).length)E.push(`error ${id}: no cause`);
      for(const c of e.causes||[]){if(!G.skill(c.skill))E.push(`error ${id}: unknown skill ${c.skill}`);if(!c.misconception||!c.text)E.push(`error ${id}: a cause without id or text`);if(c.probe&&!A.has(c.probe))E.push(`error ${id}: unknown probe ${c.probe}`)}}
    for(const s of G.skills.values())if(s.card&&!cards[s.card])E.push(`skill ${s.skill_id}: unknown card ${s.card}`);
    for(const L of pack.lessons||[]){const w=`lesson ${L.lesson_id}`,own=(pack.activities||[]).filter(a=>(a.use||[]).includes('assess')&&a.target_skills.some(s=>L.skills.includes(s)));
      if(!G.concept(L.grammar_id))E.push(`${w}: unknown grammar_id ${L.grammar_id}`);if(!TEMPLATES[L.focus])E.push(`${w}: unknown focus ${L.focus}`);
      /* a part the order of this focus has no place for would be left out without a word */
      else for(const[part,has]of[['build',(L.segments||[]).length],['learning_need',L.need],['context_introduction',L.context],['explicit_explanation',L.explain],['arabic_bridge',L.bridge],['guided_discovery',(L.discovery||[]).length],['grammar_contrast',L.contrast],['communicative_production',(L.production||[]).length]])if(has&&!(L.components||TEMPLATES[L.focus]).includes(part))E.push(`${w}: the order «${L.focus}» has no place for ${part}`);
      for(const s of L.skills||[])if(!G.skill(s))E.push(`${w}: unknown skill ${s}`);
      for(const c of[L.need,L.context,L.explain,L.bridge,(L.contrast||{}).card,...(L.segments||[]).flatMap(g=>[g.card,g.bridge])])if(c&&!cards[c])E.push(`${w}: unknown card ${c}`);
      for(const a of[...(L.noticing||[]),...(L.discovery||[]),...(L.production||[])])if(!A.has(a))E.push(`${w}: unknown activity ${a}`);
      for(const[k,n]of Object.entries(L.assess||{}))if(own.filter(a=>a.kind===k).length<n)E.push(`${w}: too few test questions of the kind ${k}`);
      const learnt=new Set((pack.activities||[]).filter(a=>!(a.use||[]).includes('assess')&&a.target_skills.some(s=>L.skills.includes(s))).map(a=>a.context));for(const a of own)if(learnt.has(a.context))E.push(`${w}: test question ${a.activity_id} uses the situation «${a.context}» of the lesson`);
      for(const n of G.needs(L.grammar_id)){const c=(pack.activities||[]).filter(a=>a.use.includes('diagnose')&&a.target_skills[0]===n.skill).length;if(c<2)E.push(`${w}: prerequisite ${n.skill} has ${c} diagnostic question(s), needs 2`)}
      for(const s of L.skills)if(!(pack.activities||[]).some(a=>a.use.includes('assess')&&a.target_skills.includes(s)))E.push(`${w}: skill ${s} is never tested`)}
    return E;
  }
  return{graph:G,activity:id=>A.get(id)||null,lesson:lessonOf,status:(st,id,now)=>status(st,id,now),diagnose,plan,start,step,count,go,decide,skipCheck,answer,events,report,score,ruleFor,validate,due:(st,now,o)=>GLE.dueList(st,G,now,o),text:x=>GLE.text(x,env.lang)};
};

/* which words of an answer are right: the longest run of common words in order */
GLE.compare=(given,sol,norm)=>{
  const a=given.split(/\s+/).filter(Boolean),b=sol.split(/\s+/).filter(Boolean),x=a.map(norm),y=b.map(norm),T=[...Array(a.length+1)].map(()=>Array(b.length+1).fill(0));
  for(let i=a.length-1;i>=0;i--)for(let j=b.length-1;j>=0;j--)T[i][j]=x[i]===y[j]?T[i+1][j+1]+1:Math.max(T[i+1][j],T[i][j+1]);
  const out=[];let i=0,j=0;while(i<a.length){if(j<b.length&&x[i]===y[j]){out.push({t:a[i],ok:true});i++;j++}else if(j<b.length&&T[i][j+1]>=T[i+1][j])j++;else{out.push({t:a[i],ok:false});i++}}
  return out;
};
})(typeof window!=='undefined'?window:globalThis);
