/* gle-kit.js — Grammar Learning Engine: short notation for the lessons (pack/grammar-a1.js … grammar-c2.js, docs/grammar-engine.md).
   Shared by all apps; pack/grammar-kit.js gives the texts and calls GLE.kit(LANG.GRAM, {…}). Loaded before it.
   LANG.GRAM.unit(level, index, spec) fills in what every lesson has in common, so that a lesson file holds only what is special about its rule.
   Texts: one part for each language of K.langs, e.g. 'Arabic|German|English'. Meaning of a sentence of the taught language: 'Arabic|English'.
   A question: [kind, skill, uses, difficulty, situation, …]. uses, by letter: d finds out what is missing · b refresher · c discovery ·
   p practice · i mixed practice · r review · w own text · T test (Tb basic, Ta applying it, Tt new situation, Tp own text).
     g gap       …prompt with ___, answer, explanation, meaning, x
     m choice    …question ('' = the usual one), options (the first is right), explanation, x {p prompt, s situation, tr meaning}
     o order     …sentence, explanation, meaning, x {alt}
     c change    …question, source, answer, explanation, meaning, x {alt, cue}
     f find it   …wrong sentence, right sentence, explanation, meaning, x {alt}
     k key words …question, prompt, answer, explanation, meaning, x {alt}
     w own text  …question, model, x {re, min, words}
   explanation '' = the rule of the skill. x.bad: {answer:error} for typed answers, {number of the option:error}, or [[pattern,error]].
   spec.lends: key → skill of another rule that this one needs; its questions may be written here, but it is no part of the lesson.
   x.alt: other right answers. x.late: the meaning would give the answer away, show it afterwards. */
(root=>{
'use strict';
const GLE=root.GLE=root.GLE||{};
/* G: the grammar of the pack (LANG.GRAM). K: what depends on the languages of the pack
   langs: the languages of a text, in the order they are written; Q: the usual questions; cause(skill): what may be behind an error;
   tr: the languages of the meaning of a sentence (['ar','en']); bridge: the interface languages the card «bridge» is written for (['ar']);
   plain(text): what the pattern of a text of her own is compared with, e.g. without vowel signs, optional;
   own: explanation of a text of her own; variants(answer, question): other ways to write the same answer (contractions), optional */
GLE.kit=(G,K)=>{
const Q=K.Q,T=s=>{if(s==null||typeof s!=='string')return s;const p=s.split('|');return Object.fromEntries(K.langs.slice(0,Math.max(2,p.length)).map((l,i)=>[l,p[i]??p[0]]).filter(([,x],i)=>i<2||x))},M=s=>{if(!s||typeof s!=='string')return s||undefined;const p=s.split('|');return Object.fromEntries((K.tr||['ar','en']).map((l,i)=>[l,p[i]||'']))};
const DIM={r:'rec',u:'com',c:'con',s:'spo'},USE={d:'diagnose',b:'bridge',c:'discover',p:'practice',i:'independent',r:'review',w:'produce',x:'probe'},KIND={b:'basic',a:'apply',t:'transfer',p:'production'};
/* the same question keeps its id when others are added around it, so that saved progress stays right */
const hash=s=>{let x=5381;for(const c of s)x=(x*33^c.charCodeAt(0))>>>0;return x.toString(36)};
G.langs=K.langs;
G.unit=(level,index,spec)=>{
  const c=G.concepts.find(c=>c.units.some(u=>u[0]===level&&u[1]===index)),u=`${level.toLowerCase()}-${typeof index==='number'?index+1:index}`,id=c.grammar_id,own={},skills=[],cards={},errors={},activities=[];
  /* skills: key → [name, kinds of knowledge (r u c s), rule, {needs}] or the id of a skill shared by several rules */
  for(const[k,s]of Object.entries(spec.skills)){if(typeof s==='string'){own[k]=s;const old=G.skills.find(x=>x.skill_id===s);if(spec.dims&&spec.dims[k])old.dims=[...spec.dims[k]].map(d=>DIM[d]);continue}
    const[name,dims,rule,x={}]=s;own[k]=`${id}.${k}`;skills.push({skill_id:own[k],name:T(name),dims:[...dims].map(d=>DIM[d]),rule:T(rule),...(spec.cards[k]?{card:`${u}:${k}`}:{}),...(x.needs?{needs:x.needs}:{})})}
  const all=[...G.skills,...skills],ref=k=>own[k]||(spec.lends||{})[k],rule=k=>all.find(s=>s.skill_id===ref(k)).rule;
  /* cards: key → [title, block …]; 'text', {ex:[[sentence, meaning]…]}, {pair:[[title, sentence, meaning, note]…]}, {table:[[head…],[row…]…]}; a cell {say:'[[ich]]'} gets a listen button */
  const cell=x=>Array.isArray(x)?{de:x[0],tr:M(x[1])}:/\|/.test(x)?T(x):x;
  const block=b=>typeof b==='string'?{p:T(b)}:b.ex?{ex:b.ex.map(([de,tr])=>({de,tr:M(tr)}))}:b.pair?{pair:b.pair.map(([t,de,tr,note])=>({title:T(t),de,tr:M(tr),...(note?{note:T(note)}:{})}))}:{table:{head:b.table[0].map(cell),rows:b.table.slice(1).map(r=>r.map(cell))}};
  for(const[k,[title,...bs]]of Object.entries(spec.cards)){const ar=k==='bridge';cards[`${u}:${k}`]={title:T(title),...(ar?{langs:K.bridge||['ar']}:{}),blocks:bs.map(block)}}
  const cd=k=>spec.cards[k]?`${u}:${k}`:undefined;
  /* errors: key → [skill, what is seen, why it is so, example, meaning, what was right] */
  for(const[k,[sk,seen,why,ex,tr,right]]of Object.entries(spec.errors||{})){const s=all.find(x=>x.skill_id===ref(sk));
    errors[`${u}:${k}`]={observed:T(seen),why:T(why),rule:s.rule,example:{de:ex,tr:M(tr)},...(right?{right:T(right)}:{}),causes:[{skill:ref(sk),misconception:`${u}:${k}`,text:K.cause(s.name)}]}}
  const er=k=>`${u}:${k}`,bad=b=>!b?{}:{common_errors:Array.isArray(b)?b.map(([re,e])=>({re,error:er(e)})):Object.entries(b).map(([a,e])=>/^\d+$/.test(a)?{option:+a,error:er(e)}:{answer:a,error:er(e)})};
  const named={},others=(a,alt)=>{const xs=[].concat(alt||[]);if(K.variants&&typeof a.correct_answer==='string')for(const s of[a.correct_answer,...xs])for(const v of K.variants(s,a))if(v!==a.correct_answer&&!xs.includes(v))xs.push(v);return xs.length?{accepted_answers:xs}:{}};
  for(const q of spec.q){
    const[kind,sk,uses,d,context,...r]=q,keys=sk.split(' '),test=uses[0]==='T',use=test?['assess']:[...uses].map(l=>USE[l]);
    const a={target_skills:keys.map(ref),difficulty:d,context,use,...(test?{kind:KIND[uses[1]]}:{})};let x={},ex;
    const typed=(o,answer,expl,tr,y={})=>{x=y;ex=expl;Object.assign(a,o,{dim:'con',correct_answer:answer,tr:M(tr)})};
    if(kind==='g')typed({activity_type:'fill_blank',question:T(Q.g),prompt:r[0]},r[1],r[2],r[3],r[4]);
    else if(kind==='m'){const y=x=r[3]||{};ex=r[2];Object.assign(a,{activity_type:y.s?'context_selection':'multiple_choice',dim:y.dim?DIM[y.dim]:y.s?'com':'rec',question:T(r[0]||(y.s?Q.s:y.p&&/___/.test(y.p)?Q.g:Q.m)),options:r[1].map(o=>/\|/.test(o)?T(o):o),correct_answer:0,...(y.p?{prompt:y.p}:{}),...(y.s?{situation:T(y.s)}:{}),tr:M(y.tr)})}
    else if(kind==='o'){const tk=r[0].replace(/[.?!؟]$/,'').replace(/[,،]/g,'').split(' ');typed({activity_type:'sentence_ordering',question:T(Q.o),tokens:tk.slice().sort((a,b)=>a.toLowerCase()<b.toLowerCase()?-1:1)},r[0],r[1],r[2],r[3])}
    else if(kind==='c')typed({activity_type:'sentence_transformation',question:T(r[0]),source:r[1]},r[2],r[3],r[4],r[5]);
    else if(kind==='f')typed({activity_type:'error_correction',question:T(Q.f),source:r[0]},r[1],r[2],r[3],r[4]);
    else if(kind==='k')typed({activity_type:'guided_production',question:T(r[0]||Q.k),prompt:r[1]},r[2],r[3],r[4],r[5]);
    else if(kind==='w'){x=r[2];ex=K.own;Object.assign(a,{activity_type:'free_production',dim:'spo',question:T(r[0]),model:r[1],re:x.re,require:{feature:'pattern',min:x.min||2},words:x.words})}
    else throw Error(`${u}: unknown kind ${kind}`);
    Object.assign(a,{explanation:ex?T(ex):rule(keys[0]),...others(a,x.alt),...(x.cue?{cue:x.cue}:{}),...(x.late?{late:true}:{}),...(x.hint?{hint:T(x.hint)}:{}),...bad(x.bad)});
    a.activity_id=`${u}.${hash([kind,a.prompt||a.source||a.model||'',JSON.stringify(a.correct_answer),a.options?JSON.stringify(r[1]):'',a.situation?a.situation[K.langs[1]]:'',test?'T':''].join('|'))}`;
    activities.push(a);for(const l of uses)(named[l]=named[l]||[]).push(a.activity_id)}
  const ks=Object.keys(own).map(k=>own[k]),count=k=>activities.filter(a=>a.kind===k).length;
  c.skills=[...new Set([...ks])];c.core=(spec.core||[Object.keys(own)[0]]).map(k=>own[k]);c.ready=true;c.about=T(spec.about);c.goals=c.goals||[c.about];
  const con=spec.contrast;
  const lesson={lesson_id:u+'.g',grammar_id:id,version:1,focus:spec.focus,minutes:spec.minutes||15,skills:ks,need:cd('need'),context:cd('context'),explain:cd('explain'),bridge:cd('bridge'),discovery:named.c||[],
    segments:Object.keys(own).filter(k=>k!==con&&(cd(k)||activities.some(a=>a.use.includes('practice')&&a.target_skills[0]===own[k]))).map(k=>({skills:[own[k]],card:cd(k)})),
    ...(con?{contrast:{card:cd(con),skills:[own[con]]}}:{}),independent:4,production:(named.w||[]).slice(0,1),
    assess:Object.fromEntries(Object.entries({basic:3,apply:3,transfer:3,production:1}).map(([k,n])=>[k,Math.min(n,count(k))]).filter(x=>x[1]))};
  G.add({skills,cards,errors,activities,lessons:[lesson],course:{[u]:lesson.lesson_id}});
};
/* a text of her own: which sentences show the pattern of the rule. It never says that something is wrong */
G.add({detect:{pattern:(text,a)=>{const re=new RegExp(a.re,'iu');return{hits:text.split(/(?<=[.!?؟])\s+|\n+/).map(s=>s.trim()).filter(s=>s&&re.test(K.plain?K.plain(s):s)).map(s=>({ok:true,text:s})),notes:[]}}}});
};
})(typeof window!=='undefined'?window:globalThis);
