/* gle-graph.js — Grammar Learning Engine, part 1: what there is to know. Pure functions, no DOM, no storage (docs/grammar-engine.md).
   A pack describes its grammar as data (LANG.GRAM): concepts, micro skills and typed relations. This file turns the data into
   a graph that answers: what is needed before, what is built on it, what to go back to, what two rules share.
   Nothing here knows a language: names and texts are {ar,de,…} objects that are passed through. */
(root=>{
'use strict';
const GLE=root.GLE=root.GLE||{};
const REL=['hard_prerequisite','soft_prerequisite','related_concept','advanced_extension'];
const LEVELS=['A1','A2','B1','B2','C1','C2'];
const PRE=new Set(['hard_prerequisite','soft_prerequisite']);
/* a text in several languages: the wanted one, else the first of `prefer`, else any. Plain strings stand for themselves */
GLE.text=(x,lang,prefer=['en','de','ar'])=>{if(x==null)return'';if(typeof x!=='object')return String(x);for(const l of[lang,...prefer])if(x[l])return x[l];return Object.values(x).find(v=>typeof v==='string')||''};
GLE.REL=REL;

/* relations read «from needs to» (prerequisites), «from is like to», «from leads to to» (extension).
   relation.skills names the micro skills of `to` that matter for `from`; without it all of them */
GLE.graph=pack=>{
  const C=new Map((pack.concepts||[]).map(c=>[c.grammar_id,c])),K=new Map((pack.skills||[]).map(s=>[s.skill_id,s])),R=pack.relations||[];
  const out=(id,type)=>R.filter(r=>r.from===id&&(!type||r.type===type)),inc=(id,type)=>R.filter(r=>r.to===id&&(!type||r.type===type));
  const G={concepts:C,skills:K,relations:R,
    concept:id=>C.get(id)||null,skill:id=>K.get(id)||null,
    /* skills a concept teaches: listed there, or skills that name it as their home */
    skillsOf:id=>{const c=C.get(id);return c?(c.skills||[]).filter(s=>K.has(s)):[]},
    /* what a learner needs first, foundations first. deep: also what those need */
    prerequisites(id,{type=null,deep=true}={}){
      const seen=new Map(),walk=(x,depth)=>{for(const r of out(x)){if(!PRE.has(r.type)||type&&r.type!==type)continue;const old=seen.get(r.to);
        if(!old||old.depth<depth){if(depth>40)return;seen.set(r.to,{concept:r.to,type:old&&old.type==='hard_prerequisite'?old.type:r.type,depth,skills:r.skills||G.skillsOf(r.to)});if(deep)walk(r.to,depth+1)}}};
      walk(id,1);return[...seen.values()].sort((a,b)=>b.depth-a.depth)},
    /* the micro skills needed directly, hard ones first, in the order the pack gives */
    needs(id){const res=[],done=new Set(),core=id=>{const c=C.get(id);return c&&c.core?c.core.filter(s=>K.has(s)):G.skillsOf(id)}; // core: what the next rules build on
      for(const type of['hard_prerequisite','soft_prerequisite'])for(const r of out(id,type))for(const s of r.skills||core(r.to))if(!done.has(s)){done.add(s);res.push({skill:s,type,concept:r.to})}return res},
    /* the concepts that use a concept or a skill */
    dependents(id,{deep=false}={}){const set=new Set(),walk=x=>{for(const r of inc(x))if(PRE.has(r.type)&&!set.has(r.from)){set.add(r.from);if(deep)walk(r.from)}};
      if(K.has(id)){for(const r of R)if(PRE.has(r.type)&&(r.skills||G.skillsOf(r.to)).includes(id))set.add(r.from);for(const c of C.values())if((c.skills||[]).includes(id))set.add(c.grammar_id)}else walk(id);
      return[...set]},
    /* where a failing skill may come from: the skills it is built on, nearest first */
    roots(skill){const res=[],q=[...((K.get(skill)||{}).needs||[])];while(q.length){const s=q.shift();if(res.includes(s)||s===skill||!K.has(s))continue;res.push(s);q.push(...(K.get(s).needs||[]))}return res},
    shared(a,b){const all=id=>new Set([...G.skillsOf(id),...G.needs(id).map(x=>x.skill)]),B=all(b);return[...all(a)].filter(s=>B.has(s))},
    related:id=>[...out(id,'related_concept').map(r=>r.to),...inc(id,'related_concept').map(r=>r.from)].filter((x,i,a)=>a.indexOf(x)===i),
    extensions:id=>out(id,'advanced_extension').map(r=>r.to),
    /* the concept a unit of the course teaches: units[0] = [level, index] */
    forUnit:(level,i)=>[...C.values()].find(c=>(c.units||[]).some(u=>u[0]===level&&u[1]===i&&u===c.units[0]))||null,
    validate:()=>validate(pack,G)};
  return G;
};

function validate(pack,G){
  const E=[],dup=(a,k,w)=>{const s=new Set();for(const x of a||[]){if(!x[k])E.push(`${w} without ${k}`);else if(s.has(x[k]))E.push(`${w} ${x[k]} is there twice`);s.add(x[k])}};
  dup(pack.concepts,'grammar_id','concept');dup(pack.skills,'skill_id','skill');
  const rank=c=>LEVELS.indexOf(c.level)*100+(c.units&&c.units[0]?+c.units[0][1]||0:0);
  for(const c of G.concepts.values()){
    if(!LEVELS.includes(c.level))E.push(`concept ${c.grammar_id}: unknown level ${c.level}`);
    if(!c.name||!Object.keys(c.name).length)E.push(`concept ${c.grammar_id}: no name`);
    for(const s of c.skills||[])if(!G.skills.has(s))E.push(`concept ${c.grammar_id}: unknown skill ${s}`);
    if(c.ready){if(!c.about)E.push(`concept ${c.grammar_id}: no description`);if(!(c.goals||[]).length)E.push(`concept ${c.grammar_id}: no goals`);if(!(c.skills||[]).length)E.push(`concept ${c.grammar_id}: no skills`)}}
  for(const s of G.skills.values()){if(!s.name)E.push(`skill ${s.skill_id}: no name`);if(!(s.dims||[]).length)E.push(`skill ${s.skill_id}: no dimensions`);for(const n of s.needs||[])if(!G.skills.has(n))E.push(`skill ${s.skill_id}: needs unknown skill ${n}`);
    if(G.roots(s.skill_id).some(r=>(G.skills.get(r).needs||[]).includes(s.skill_id)))E.push(`skill ${s.skill_id}: needs itself in a circle`)}
  const seen=new Set();
  for(const r of G.relations){const w=`relation ${r.from} → ${r.to}`,a=G.concepts.get(r.from),b=G.concepts.get(r.to);
    if(!REL.includes(r.type))E.push(`${w}: unknown type ${r.type}`);if(!a||!b){E.push(`${w}: unknown concept ${a?r.to:r.from}`);continue}
    if(r.from===r.to)E.push(`${w}: points at itself`);const k=r.from+'|'+r.to+'|'+r.type;if(seen.has(k))E.push(`${w}: ${r.type} is there twice`);seen.add(k);
    for(const s of r.skills||[])if(!G.skills.has(s))E.push(`${w}: unknown skill ${s}`);
    if(r.type==='hard_prerequisite'&&rank(b)>rank(a))E.push(`${w}: a hard prerequisite is taught after the rule that needs it`)}
  /* no circle of hard prerequisites */
  const state=new Map(),trail=[];
  const visit=id=>{if(state.get(id)===2)return;if(state.get(id)===1){E.push('circle of hard prerequisites: '+[...trail.slice(trail.indexOf(id)),id].join(' → '));return}
    state.set(id,1);trail.push(id);for(const r of G.relations)if(r.from===id&&r.type==='hard_prerequisite'&&r.to!==id)visit(r.to);trail.pop();state.set(id,2)};
  for(const id of G.concepts.keys())visit(id);
  return E;
}
})(typeof window!=='undefined'?window:globalThis);
