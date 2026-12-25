/* gle-learner.js — Grammar Learning Engine, part 2: what one learner can do. Pure functions (docs/grammar-engine.md).
   For every micro skill four kinds of knowledge are kept apart: rec (recognises it), com (understands what it means and when it
   is used), con (forms it in an exercise), spo (uses it in a text of her own). One number would hide the difference.
   No entry = no information. It is never read as «weak». */
(root=>{
'use strict';
const GLE=root.GLE=root.GLE||{};
const DAY=864e5,V=1,DIMS=['rec','com','con','spo'];
/* everything that can be tuned, in one place */
const RULES=GLE.RULES={
  fade:.9,              // older answers count a little less with every new one
  known:{est:.7,conf:.45}, // two written answers or three chosen ones, right and without help; one is never enough
  weak:{est:.5,conf:.45},  // two wrong answers; one is never enough
  slip:.4,              // two wrong in a row make a skill weak again, once there is this much to go by
  help:{none:1,hint:.5,rule:.4,retry:0}, // what a right answer is worth after help
  guess:{rec:.6,com:.7,con:1,spo:1},     // a chosen answer may be a guess
  hard:{1:.8,2:1,3:1.2},   // difficulty: a right answer to a hard question says more, a wrong one less
  master:{days:2,contexts:2}, // right on so many days and in so many situations
  ladder:[1,3,7,16,35,90], // days until the next review
  fail:2,               // steps back after a wrong review
  forgotten:2,          // overdue by so many intervals = probably forgotten
  log:12,contexts:12,days:6,skips:30
};
GLE.DIMS=DIMS;GLE.V=V;
const dayOf=t=>{const d=new Date(t);return d.getFullYear()*1e4+(d.getMonth()+1)*100+d.getDate()};
const r3=x=>Math.round(x*1000)/1000;

GLE.fresh=()=>({v:V,skills:{},seen:{},lessons:{},skips:[]});
/* what was saved, brought to this version. A state of a newer app is returned as it is, marked readOnly: it must not be overwritten.
   aliases: {old skill id: new id}, when a pack renames a skill */
GLE.migrate=(raw,aliases={})=>{
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return GLE.fresh();
  if(raw.v>V)return{...GLE.fresh(),...raw,readOnly:true};
  const s={...GLE.fresh(),...raw,v:V};
  for(const[a,b]of Object.entries(aliases))if(s.skills[a]){if(!s.skills[b])s.skills[b]=s.skills[a];delete s.skills[a]}
  return s;
};

const blank=()=>({n:0,ok:0,bad:0,helped:0,run:0,last:0,lastOk:0,dim:{},ctx:{},days:[],errs:{},mis:{},log:[]});
const est=([a,b])=>(a+1)/(a+b+2),conf=([a,b])=>(a+b)/(a+b+2);
const isKnown=d=>!!d&&est(d)>=RULES.known.est&&conf(d)>=RULES.known.conf;

/* one answer. ev: {id, skills, dim, ok, help, d, ctx, src, blame}
   A wrong answer to a question with several skills does not say which one failed: the charge is shared between them. With blame
   (the skills a known error points at) it is shared between those only. src: diagnose | practice | assess | review | production | course */
GLE.record=(state,ev,now=Date.now())=>{
  const dim=DIMS.includes(ev.dim)?ev.dim:'rec',help=ev.help||'none',d=ev.d||2,changes=[];
  const blame=!ev.ok&&(ev.blame||[]).length?ev.blame:null,list=ev.ok?ev.skills:blame||ev.skills;
  for(const id of list||[]){
    const s=state.skills[id]=state.skills[id]||blank(),before=GLE.stage(s),gap=s.last?(now-s.last)/DAY:0;
    let w=ev.ok?(RULES.help[help]??1)*RULES.guess[dim]*(RULES.hard[d]||1):(1/(RULES.hard[d]||1))/list.length;
    const p=s.dim[dim]||[0,0];s.dim[dim]=[r3(p[0]*RULES.fade+(ev.ok?w:0)),r3(p[1]*RULES.fade+(ev.ok?0:w))];
    s.n++;if(ev.ok){s.ok++;s.run=0}else{s.bad++;s.run++}if(help!=='none')s.helped++;
    s.last=now;
    if(ev.ok&&help!=='retry'){s.lastOk=now;const k=dayOf(now);if(!s.days.includes(k))s.days=[...s.days,k].slice(-RULES.days)}
    if(ev.ctx){const c=s.ctx[ev.ctx]||[0,0];s.ctx[ev.ctx]=[c[0]+(ev.ok&&help==='none'?1:0),c[1]+1];const ks=Object.keys(s.ctx);if(ks.length>RULES.contexts)delete s.ctx[ks[0]]}
    if(!ev.ok&&ev.err)s.errs[ev.err]=(s.errs[ev.err]||0)+1;
    s.log=[...s.log,[now,dim,ev.ok?1:0,help==='none'?0:1,ev.src||'practice',Math.round(gap)]].slice(-RULES.log);
    schedule(s,ev,now);
    const after=GLE.stage(s);if(after!==before)changes.push({skill:id,from:before,to:after});
  }
  if(ev.id)state.seen[ev.id]=now;
  return changes;
};

/* the state of a cause of errors: suspected (seen in an answer) → confirmed or refuted (by a question asked for it) → resolved */
GLE.cause=(state,skill,mis,result,now=Date.now())=>{const s=state.skills[skill]=state.skills[skill]||blank(),o=s.mis[mis]||{n:0};
  if(result==='suspected'&&o.s==='confirmed'){s.mis[mis]={...o,n:o.n+1,t:now};return}
  s.mis[mis]={s:result,n:o.n+(result==='refuted'||result==='resolved'?0:1),t:now}};

/* highest kind of knowledge that is certain: '' | rec | com | con | spo */
GLE.stage=s=>{let r='';if(s)for(const k of DIMS)if(isKnown(s.dim[k]))r=k;return r};

/* def: the skill in the pack; its dims say which kinds of knowledge can be shown for it at all */
GLE.status=(state,id,def={},now=Date.now())=>{
  const s=state.skills[id],dims=def.dims||DIMS;
  if(!s||!s.n)return{id,status:'unknown',stage:'',conf:0,est:null,dims:{},missing:dims.slice(),fading:false,due:null};
  const view={};for(const k of dims){const p=s.dim[k];if(p)view[k]={est:r3(est(p)),conf:r3(conf(p)),known:isKnown(p)}}
  /* who uses or forms it also recognises it */
  if(dims.includes('rec')&&['com','con','spo'].some(k=>view[k]&&view[k].known))view.rec={...(view.rec||{est:.7,conf:.45}),known:true};
  const all=Object.values(s.dim).reduce((a,p)=>[a[0]+p[0],a[1]+p[1]],[0,0]),stage=GLE.stage(s);
  const contexts=Object.values(s.ctx).filter(c=>c[0]>0).length,missing=dims.filter(k=>!(view[k]&&view[k].known));
  if(s.days.length<RULES.master.days)missing.push('days');if(contexts<RULES.master.contexts)missing.push('contexts');
  const top=dims.includes('con')||dims.includes('spo'); // chosen answers alone never make a skill «mastered»
  const slipping=s.run>=2&&conf(all)>=RULES.slip;
  const weak=est(all)<RULES.weak.est&&conf(all)>=RULES.weak.conf||slipping;
  const due=s.rev?s.rev.due:null,iv=s.rev?RULES.ladder[s.rev.step]*DAY:0,fading=!!(due&&now>due+iv*(RULES.forgotten-1)&&stage);
  const status=weak?'weak':!missing.length&&top?'mastered':stage==='spo'||stage==='con'?'usable':stage==='com'?'understood':stage==='rec'?'recognised':'uncertain';
  return{id,status,stage,est:r3(est(all)),conf:r3(conf(all)),dims:view,missing,contexts,fading,due};
};

/* ---------- when to come back ---------- */
/* a review moves up the ladder only when it was due: ten right answers in one lesson are one success, not ten */
function schedule(s,ev,now){
  const L=RULES.ladder,r=s.rev,help=ev.help||'none';
  if(!r){s.rev={step:0,due:now+L[0]*DAY,why:ev.ok?'new':'error'};return}
  if(!ev.ok){const step=Math.max(0,r.step-RULES.fail);s.rev={step,due:now+(s.run>1?L[0]/2:L[0])*DAY,why:s.run>1?'repeated':'error'};return}
  if(now<r.due-DAY/2)return;
  const late=(now-r.due)/DAY>L[r.step]; // still right long after the date: the interval was too short
  const up=help==='none'?1+(late||(ev.d||2)>=3?1:0):0,step=Math.min(L.length-1,r.step+up);
  s.rev={step,due:now+L[step]*DAY,why:'due'};
}
/* what to review now, most urgent first. why: repeated | weak | forgotten | error | due */
GLE.dueList=(state,graph,now=Date.now(),{max=20,ahead=0}={})=>{
  const res=[];
  for(const[id,s]of Object.entries(state.skills)){if(!s.rev||!graph.skill(id)||s.rev.due>now+ahead)continue;
    const st=GLE.status(state,id,graph.skill(id),now),over=(now-s.rev.due)/(RULES.ladder[s.rev.step]*DAY);
    const why=s.run>1?'repeated':st.status==='weak'?'weak':st.fading?'forgotten':s.rev.why==='error'?'error':'due';
    res.push({skill:id,why,due:s.rev.due,score:{repeated:40,weak:30,forgotten:20,error:15,due:0}[why]+Math.min(10,over)})}
  return res.sort((a,b)=>b.score-a.score||a.due-b.due).slice(0,max);
};
/* kept after days without practice: right answers in reviews at least 3 days after the last practice. null = not tested yet */
GLE.retention=(state,ids)=>{let ok=0,n=0;for(const id of ids)for(const l of(state.skills[id]||{log:[]}).log)if(['review','course','assess'].includes(l[4])&&l[5]>=3){n++;ok+=l[2]}return n?{rate:r3(ok/n),n}:null};

/* ---------- prerequisites that were skipped ---------- */
GLE.skipped=(state,concept,skills,now=Date.now())=>{state.skips=[...state.skips.filter(x=>x.c!==concept),{c:concept,k:skills,t:now}].slice(-RULES.skips)};
/* did it matter? wrong answers since then that point at a skipped skill */
GLE.skipEffect=(state,concept)=>{const x=state.skips.find(y=>y.c===concept);if(!x)return null;
  const hit=x.k.map(id=>({skill:id,bad:((state.skills[id]||{log:[]}).log).filter(l=>l[0]>x.t&&!l[2]).length})).filter(y=>y.bad>0);
  return{t:x.t,skills:x.k,trouble:hit}};
})(typeof window!=='undefined'?window:globalThis);
