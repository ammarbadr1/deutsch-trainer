/* merge.js — how the progress of two devices becomes one. Pure functions, no DOM, no storage (tests/merge.test.mjs).
   Every part is merged three-way: base = what both sides had after the last sync, null when a device joins an account.
   Rules: counters add up what each side gained; lists merge by item; a deletion wins only over an item the other side
   left alone; when in doubt the version with more progress stays. Nothing is dropped silently. */
(root=>{
'use strict';
/* what belongs to an account, in the parts it is uploaded in. A new saved key must be added here or to LOCAL (a test checks) */
const PARTS={
  main:['dt_profile_v1','dt_prefs_v1','dt_path_v1','dt_paths_v1','dt_start_v1','dt_abc_v1','dt_forms_v1','dt_units_done_v1','dt_units_log_v1','dt_comp_v1','dt_tours_v1','dt_claimed_v1','dt_friends_v1'],
  words:['dt_words_v1','dt_deleted_v1','dt_dictcards_v1','dt_lookups_v1','dt_srctexts_v1'],
  mistakes:['dt_mistakes_v1','dt_trfix_v1'],
  activity:['dt_days_v1','dt_xp_v1','dt_scores_v1','dt_sounds_v1','dt_bank_seen_v1','dt_map_v1','dt_talk_v1','dt_bridge_bank_seen_v1','dt_place_seen_v1','dt_place_last_v1','dt_pron_sent_v1','dt_genus_v1','dt_genus_course_v1','dt_verbs_v1','dt_medals_v1','dt_gram_v1'],
  content:['dt_lessons_v1','dt_stories_v1','dt_graph_v1','dt_bridge_v1']
};
/* stays on the device: secrets, sign-ins, caches, the place on a screen, and lists whose texts are only in this device's IndexedDB (dt_reads_v1) */
const LOCAL=/^dt_(key|keys_v1|gh_v1|txkey_v1|apify_v1|fb_auth_v1|uid_v1|model_v2|livemodel_v1|lastcall_v1|hublast_v1|backup_\w+|lang_chosen|onb_native|namefix_skip|dev_v1|fb_queue_v1|fb_sent_v1|links_v1|share_pending_v1|shared_\w+|think_v1|exchk_v1|wforms_v1|cloze_v1|draft_\w*|cardpos_v1|readpos_v1|session_v1|plan_snooze|key_snooze|key_away|reads_v1|resume_v1|ytpos_v1|sync_\w+|gramrun_v1|place_v1|pause_v1|trk_v1|trk_q_v1|studio_v1)$/;
/* settings of one device inside dt_prefs_v1 */
const DEVICE_PREFS=['voice','fb','koBase','dictUrl','lang','ytOk','shareMine','setOpen','pathExtra']; // the last two are consents: given on this device, never carried to another

const isObj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const own=(o,k)=>o!=null&&Object.prototype.hasOwnProperty.call(o,k)?o[k]:undefined;
function eq(a,b){
  if(a===b)return true;if(a==null||b==null||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
  const ka=Object.keys(a),kb=Object.keys(b);return ka.length===kb.length&&ka.every(k=>Object.prototype.hasOwnProperty.call(b,k)&&eq(a[k],b[k]));
}
const copy=x=>x===undefined?undefined:JSON.parse(JSON.stringify(x));
/* one value: whoever changed it wins; both changed it: decide(l,r). undefined = not there */
function pick(b,l,r,decide){
  if(eq(l,r))return l;if(b!==undefined&&eq(b,l))return r;if(b!==undefined&&eq(b,r))return l;
  if(l===undefined)return r;if(r===undefined)return l;return decide(l,r);
}
function mapMerge(b,l,r,f){
  const out={};
  for(const k of new Set([...Object.keys(l||{}),...Object.keys(r||{})])){const v=f(own(b,k),own(l,k),own(r,k),k);if(v!==undefined)Object.defineProperty(out,k,{value:v,enumerable:true,writable:true,configurable:true})}
  return out;
}
/* lists: items matched by key(x), the order of the local list first, then what only the other side has */
function listMerge(b,l,r,key,decide){
  const m=a=>new Map((Array.isArray(a)?a:[]).map(x=>[key(x),x]));const B=m(b),L=m(l),R=m(r),out=[];
  for(const k of new Set([...L.keys(),...R.keys()])){const v=pick(B.get(k),L.get(k),R.get(k),decide);if(v!==undefined)out.push(v)}
  return out;
}
const idKey=x=>isObj(x)&&x.id!=null?'#'+x.id:JSON.stringify(x);
function any(b,l,r){
  return pick(b,l,r,(x,y)=>{
    if(isObj(x)&&isObj(y))return mapMerge(isObj(b)?b:{},x,y,any);
    if(Array.isArray(x)&&Array.isArray(y))return listMerge(b,x,y,idKey,(p,q)=>any(undefined,p,q));
    if(typeof x==='number'&&typeof y==='number')return Math.max(x,y);
    if(typeof x==='boolean'&&typeof y==='boolean')return x||y;
    return x;
  });
}
const num=x=>typeof x==='number'&&isFinite(x)?x:0;
const plus=(b,l,r)=>Math.max(0,num(l)+num(r)-num(b));
const counters=(b,l,r)=>mapMerge(b,l,r,(p,q,s)=>typeof (q??s)==='number'?plus(p,q,s):any(p,q,s));

/* ---------- days and points ---------- */
/* a device that was filled from a backup file of the other one has the same days: up to there nothing may be counted twice.
   Returns the last day both know (one more day, because the file was saved in the middle of one), or '' */
function sharedUntil(l,r){
  const real=d=>isObj(d)&&Object.values(d).filter(v=>num(v)>0).length>=2;
  const same=Object.keys(l||{}).filter(k=>real(l[k])&&eq(l[k],own(r,k))).sort();if(!same.length)return'';
  const d=new Date(same.pop()+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+1);return d.toISOString().slice(0,10);
}
const daysBase=(l,r,cut)=>{const b={};for(const k of Object.keys(l||{}))if(k<=cut&&own(r,k))b[k]=Object.fromEntries(Object.keys(l[k]).map(f=>[f,Math.min(num(l[k][f]),num(r[k][f]))]));return b};
const xpAfter=(days,cut)=>Object.entries(days||{}).reduce((a,[k,d])=>a+(k>cut?num(d&&d.xp):0),0);
function xpJoin(l,r,ld,rd,cut){
  if(!cut)return num(l)+num(r);
  const a=xpAfter(ld,cut),b=xpAfter(rd,cut);return Math.max(num(l)-a,num(r)-b,0)+a+b;
}
/* dates of finished units; the same date may stand there twice */
function logMerge(b,l,r){
  const c=a=>{const m={};for(const x of Array.isArray(a)?a:[])m[x]=(m[x]||0)+1;return m};const m=counters(c(b),c(l),c(r));
  return Object.keys(m).sort().flatMap(k=>Array(m[k]).fill(k));
}

/* ---------- items with their own idea of «newer» ---------- */
const wordTime=w=>Math.max(num(w.mem&&w.mem.last),num(w.last),num(w.created));
const newerWord=(x,y)=>{const a=[wordTime(x),String(x.due||''),num(x.box)],b=[wordTime(y),String(y.due||''),num(y.box)];
  const i=a.findIndex((v,j)=>v!==b[j]);const [w,o]=i<0||a[i]>b[i]?[x,y]:[y,x];
  const out={...o,...w};if(x.forms||y.forms)out.forms=[...new Set([...(x.forms||[]),...(y.forms||[])])].slice(0,20);return out};
const mistakeTime=m=>Math.max(num(m.last),num(m.mem&&m.mem.last));
/* `from` (where it happened last) comes with the newer side; `units` (the path units where it happened, newest first) from both (docs/ux/MISTAKE_SOURCE_PLAN.md) */
const newerMistake=(x,y)=>{const w=mistakeTime(x)>=mistakeTime(y)?x:y,o=w===x?y:x,out={...o,...w,count:Math.max(num(x.count),num(y.count))||1};
  if(!w.from&&o.from)out.from=o.from;
  if(x.units||y.units)out.units=[...new Set([...(w.units||[]),...(o.units||[])])].slice(0,5);return out};
const evidence=d=>num(d&&d.n)+3*((d&&d.checks)||[]).length;
const compMerge=(b,l,r)=>pick(b,l,r,(x,y)=>({...x,dims:mapMerge(b&&b.dims,x.dims,y.dims,(p,q,s)=>pick(p,q,s,(u,v)=>evidence(u)>=evidence(v)?u:v))}));

/* ---------- grammar skills (js/gle-learner.js) ----------
   answers given on both sides add up; what they say about a kind of knowledge, and the next review, come from the side that practised last */
const byTime=(a,k=x=>x[0])=>[...new Map(a.map(x=>[JSON.stringify(x),x])).values()].sort((x,y)=>k(x)-k(y));
function skillMerge(b,l,r,join){return pick(b,l,r,(x,y)=>{
  const w=num(x.last)>=num(y.last)?x:y,o=w===x?y:x,add=(p,q,s)=>join||!b?Math.max(num(q),num(s)):plus(p,q,s),B=b||{},out={...o,...w};
  for(const k of['n','ok','bad','helped'])out[k]=add(B[k],x[k],y[k]);
  out.lastOk=Math.max(num(x.lastOk),num(y.lastOk));out.dim=mapMerge(B.dim,x.dim,y.dim,(p,q,s,k)=>pick(p,q,s,()=>own(w.dim,k)));
  out.ctx=mapMerge(B.ctx,x.ctx,y.ctx,(p,q,s)=>q&&s?[0,1].map(i=>add(p&&p[i],q[i],s[i])):q||s);out.errs=mapMerge(B.errs,x.errs,y.errs,(p,q,s)=>add(p,q,s));
  out.mis=mapMerge(B.mis,x.mis,y.mis,(p,q,s)=>!q||!s?q||s:num(q.t)>=num(s.t)?q:s);
  out.days=[...new Set([...(x.days||[]),...(y.days||[])])].sort((p,q)=>p-q).slice(-6);out.log=byTime([...(x.log||[]),...(y.log||[])]).slice(-12);return out})}
function gramMerge(b,l,r,join){
  if(!l||!r)return l||r;if(num(l.v)!==num(r.v))return num(l.v)>num(r.v)?l:r; // the older app cannot read the newer form
  const B=b||{};return{...l,...r,skills:mapMerge(B.skills,l.skills,r.skills,(p,q,s)=>q&&s?skillMerge(p,q,s,join):q||s),seen:mapMerge({},l.seen,r.seen,(_,q,s)=>Math.max(num(q),num(s))),
    lessons:mapMerge({},l.lessons,r.lessons,(_,q,s)=>{if(!q||!s)return q||s;const w=num(q.assessed)>=num(s.assessed)?q:s;const o=w===q?s:q;return{...o,...w,...(q.best!=null||s.best!=null?{best:Math.max(num(q.best),num(s.best))}:{}),...(q.done||s.done?{done:Math.min(...[q.done,s.done].filter(Boolean))}:{}),times:Math.max(num(q.times),num(s.times))}}),
    skips:[...byTime([...(l.skips||[]),...(r.skips||[])],x=>x.t).reduce((m,x)=>m.set(x.c,x),new Map()).values()].slice(-30)};
}

/* ---------- the learning path ---------- */
const started=p=>!!p&&(p.units||[]).some(u=>u.complete||Object.keys(u.done||{}).length);
function pathJoin(x,y){ // steps are never undone, so what either side finished is finished
  if(!x||!y)return x||y;const Y=new Map((y.units||[]).map(u=>[u.id,u]));
  const units=(x.units||[]).map(u=>{const v=Y.get(u.id);if(!v)return u;const scores=mapMerge({},u.scores,v.scores,any);return{...v,...u,done:mapMerge({},u.done,v.done,(_,p,q)=>p||q||undefined),scores,complete:!!(u.complete||v.complete)}});
  const have=new Set(units.map(u=>u.id));return{...y,...x,units:[...units,...(y.units||[]).filter(u=>!have.has(u.id))]};
}
function pathsMerge(l,r,level){
  const by=s=>{const m={...(own(s,'dt_paths_v1')||{})};const c=own(s,'dt_path_v1');if(c&&c.level)m[c.level]=pathJoin(c,m[c.level]);return m};
  const L=by(l),R=by(r),all={};for(const k of new Set([...Object.keys(L),...Object.keys(R)]))all[k]=pathJoin(L[k],R[k]);
  const cur=all[level]||null;delete all[level];for(const k of Object.keys(all))if(!started(all[k]))delete all[k];
  return{cur,all};
}

function mergePart(part,base,local,remote){
  const keys=PARTS[part];if(!keys)throw new Error('unknown part '+part);
  const b=base||{},l=local||{},r=remote||{},join=!base,out={};
  const put=(k,v)=>{if(v!==undefined&&v!==null)out[k]=copy(v)};
  for(const k of Object.keys(r))if(!keys.includes(k))put(k,r[k]); // written by a newer version of the app: passed on untouched
  for(const k of keys){const B=own(b,k),L=own(l,k)??B,R=own(r,k)??B; // a whole key that is gone is damage, not a deletion by the learner
    if(L===undefined&&R===undefined)continue;
    switch(k){
      case'dt_words_v1':put(k,listMerge(B,L,R,x=>x.id,newerWord));break;
      case'dt_mistakes_v1':put(k,listMerge(B,L,R,x=>x.id,newerMistake));break;
      case'dt_deleted_v1':put(k,listMerge(B,L,R,x=>x.w&&x.w.id,(x,y)=>x.at>=y.at?x:y).sort((x,y)=>y.at-x.at).slice(0,300));break;
      case'dt_scores_v1':put(k,listMerge(B,L,R,x=>x.t+'|'+x.skill,(x,y)=>y.revised&&!x.revised?y:x).sort((x,y)=>num(x.t)-num(y.t)).slice(-800));break;
      case'dt_days_v1':{const bb=join?daysBase(L,R,sharedUntil(L,R)):B;put(k,mapMerge(bb,L,R,(p,q,s)=>counters(p,q,s)));break}
      case'dt_xp_v1':put(k,join?xpJoin(L,R,l.dt_days_v1,r.dt_days_v1,sharedUntil(l.dt_days_v1,r.dt_days_v1)):plus(B,L,R));break;
      case'dt_sounds_v1':put(k,mapMerge(B,L,R,(p,q,s)=>({...counters(p,q,s),last:Math.max(num(q&&q.last),num(s&&s.last))})));break;
      case'dt_units_log_v1':put(k,logMerge(join?listShared(L,R):B,L,R));break;
      case'dt_units_done_v1':{const log=logMerge(join?listShared(l.dt_units_log_v1,r.dt_units_log_v1):b.dt_units_log_v1,l.dt_units_log_v1,r.dt_units_log_v1).length;
        put(k,join?Math.max(num(L),num(R),log):plus(B,L,R));break}
      case'dt_gram_v1':put(k,gramMerge(B,L,R,join));break;
      case'dt_comp_v1':put(k,compMerge(B,L,R));break;
      case'dt_profile_v1':put(k,join&&L&&R?{...L,...R}:any(B,L,R));break; // an account's own profile stands when a device joins it
      case'dt_path_v1':case'dt_paths_v1':break; // below, together
      default:put(k,any(B,L,R));
    }
  }
  if(part==='main'){const lv=(out.dt_profile_v1&&out.dt_profile_v1.level)||(own(l,'dt_path_v1')||own(r,'dt_path_v1')||{}).level;
    const p=pathsMerge(l,r,lv);put('dt_path_v1',p.cur);if(Object.keys(p.all).length||own(l,'dt_paths_v1')||own(r,'dt_paths_v1'))put('dt_paths_v1',p.all)}
  return out;
}
/* unit dates both devices have when one joins: with a shared history they are the same units */
const listShared=(l,r)=>{const R=[...(r||[])];return(l||[]).filter(x=>{const i=R.indexOf(x);if(i<0)return false;R.splice(i,1);return true})};

/* what leaves the device, and how it comes back: settings of this device stay here */
const outgoing=(k,v)=>{if(k!=='dt_prefs_v1'||!isObj(v))return v;const o={...v};for(const p of DEVICE_PREFS)delete o[p];return o};
const incoming=(k,v,here)=>{if(k!=='dt_prefs_v1'||!isObj(v))return v;const o={...v};for(const p of DEVICE_PREFS){delete o[p];if(own(here,p)!==undefined)o[p]=here[p]}return o};

root.DTMerge={PARTS,LOCAL,mergePart,outgoing,incoming,eq};
})(typeof window!=='undefined'?window:globalThis);
