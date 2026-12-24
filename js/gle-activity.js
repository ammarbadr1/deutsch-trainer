/* gle-activity.js — Grammar Learning Engine, part 3: kinds of activities. Pure functions (docs/grammar-engine.md).
   A kind says which knowledge it can prove, what an activity of it must contain, and how an answer is judged.
   A new kind: GLE.activity(name, {...}) here or in a pack, and a view for it in GLE.views (js/gle-ui.js). The engine stays as it is.
   judge(a, answer, env) → {ok, given (text shown), hits?, notes?}; env: {norm(text), detect:{feature: (text, activity) => …}} */
(root=>{
'use strict';
const GLE=root.GLE=root.GLE||{};
const KINDS=GLE.KINDS={};
GLE.activity=(name,k)=>{KINDS[name]=k};
const list=a=>[a.correct_answer,...(a.accepted_answers||[])].filter(x=>x!=null);
const typed=(a,v,env)=>{const g=String(v||'').trim();return{ok:list(a).some(x=>env.norm(x)===env.norm(g)),given:g}};
const needText=a=>list(a).length?[]:['no correct_answer'];
const oneGap=a=>(String(a.prompt||'').match(/___/g)||[]).length===1?[]:['prompt must contain ___ exactly once'];
const needOptions=a=>{const o=a.options||[],E=[];if(o.length<2)E.push('needs two options or more');if(!Number.isInteger(a.correct_answer)||o[a.correct_answer]==null)E.push('correct_answer must be the number of an option');
  if(new Set(o.map(x=>JSON.stringify(x))).size!==o.length)E.push('two options are the same');return E};
const choose={proves:['rec','com'],check:needOptions,judge:(a,v)=>({ok:+v===a.correct_answer,given:a.options[+v],option:+v})};
GLE.activity('multiple_choice',choose);
/* the same judging, but the situation comes first and the options are ways to say it: it proves understanding, not recognition */
GLE.activity('context_selection',{...choose,proves:['com'],check:a=>[...needOptions(a),...(a.situation?[]:['no situation'])]});
GLE.activity('fill_blank',{proves:['con'],check:a=>[...needText(a),...oneGap(a)],judge:typed});
GLE.activity('sentence_ordering',{proves:['con'],check:a=>[...needText(a),...((a.tokens||[]).length<3?['needs three tokens or more']:[]),
    ...(a.tokens&&sorted(a.tokens.join(' '))!==sorted(String(a.correct_answer))?['tokens and correct_answer differ']:[])],
  judge:(a,v,env)=>typed(a,Array.isArray(v)?v.join(' '):v,env)});
GLE.activity('sentence_transformation',{proves:['con'],check:a=>[...needText(a),...(a.source?[]:['no source'])],judge:typed});
GLE.activity('error_correction',{proves:['con'],check:a=>[...needText(a),...(a.source?[]:['no source']),...(list(a).includes(a.source)?['the source is already right']:[])],judge:typed});
GLE.activity('guided_production',{proves:['con'],check:needText,judge:typed});
/* answer: for every left side the number of the chosen right side */
GLE.activity('matching',{proves:['rec','com'],check:a=>(a.pairs||[]).length>=2?[]:['needs two pairs or more'],
  judge:(a,v)=>{const wrong=a.pairs.map((_,i)=>i).filter(i=>(v||[])[i]!==i);return{ok:!wrong.length,given:'',wrong}}});
/* a text of her own: the pack finds the feature in it (env.detect). Only what the feature proves is judged; the rest of the text is not */
GLE.activity('free_production',{proves:['spo'],check:a=>a.require&&a.require.feature&&a.require.min>0?[]:['require needs a feature and a min'],
  judge:(a,v,env)=>{const t=String(v||'').trim(),f=env.detect&&env.detect[a.require.feature],r=f?f(t,a):{hits:[],notes:[]},good=r.hits.filter(x=>x.ok).length;
    return{ok:good>=a.require.min,given:t,hits:r.hits,notes:r.notes||[],good,need:a.require.min}}});
function sorted(s){return s.toLowerCase().replace(/[.,!?؟،]/g,'').split(/\s+/).filter(Boolean).sort().join(' ')}

const USES=['diagnose','bridge','notice','discover','practice','independent','produce','probe','assess','review'];
GLE.checkActivity=(a,pack)=>{
  const k=KINDS[a.activity_type],E=[],K=new Set((pack.skills||[]).map(s=>s.skill_id));
  if(!a.activity_id)E.push('no activity_id');if(!k)return[...E,`unknown activity_type ${a.activity_type}`];
  if(!(a.target_skills||[]).length)E.push('no target_skills');for(const s of a.target_skills||[])if(!K.has(s))E.push(`unknown skill ${s}`);
  if(!k.proves.includes(a.dim))E.push(`${a.activity_type} cannot prove «${a.dim}»`);
  if(![1,2,3].includes(a.difficulty))E.push('difficulty must be 1, 2 or 3');if(!a.question)E.push('no question');if(!a.explanation)E.push('no explanation');if(!a.context)E.push('no context');
  for(const u of a.use||[])if(!USES.includes(u))E.push(`unknown use ${u}`);if(!(a.use||[]).length)E.push('no use');
  if((a.use||[]).includes('assess')&&a.use.some(u=>u!=='assess'))E.push('a test question must not be used anywhere else');
  if((a.use||[]).includes('assess')&&!['basic','apply','transfer','production'].includes(a.kind))E.push('a test question needs a kind');
  for(const c of a.common_errors||[]){if(c.set?!(pack.error_sets||{})[c.set]:!(pack.errors||{})[c.error])E.push(`unknown error ${c.set||c.error}`)}
  if(a.follow_up_activity&&!(pack.activities||[]).some(x=>x.activity_id===a.follow_up_activity))E.push(`unknown follow_up_activity ${a.follow_up_activity}`);
  return[...E,...k.check(a)];
};

/* which known error an answer shows, or null. Rules: {option:n} | {answer:'…'} | {re:'…'} | {set:'name'} (shared list of a pack) */
GLE.findError=(a,res,env,pack)=>{
  const g=env.norm(typeof res.given==='string'?res.given:''),rules=(a.common_errors||[]).flatMap(c=>c.set?(pack.error_sets||{})[c.set]||[]:[c]);
  for(const c of rules)if(c.option!=null?c.option===res.option:c.answer!=null?env.norm(c.answer)===g:c.re&&new RegExp(c.re,'i').test(g))return c.error;
  const h=(res.hits||[]).find(x=>!x.ok&&x.error);return h?h.error:null;
};
GLE.solution=a=>a.options?a.options[a.correct_answer]:a.correct_answer!=null?a.correct_answer:a.model||null;
})(typeof window!=='undefined'?window:globalThis);
