/* exercheck.js — quality gate for AI-generated exercises, and "dispute this grading".
   1) Review: before the learner submits, a second, stricter Gemini pass reads every gap/multiple-choice item
      with the answer filled in. The resulting sentence must be complete, correct and fulfil the instruction
      (e.g. "passive with müssen" needs "muss" in the sentence). Faulty items are fixed or dropped, and other
      correct answers are added as alternatives. Results are cached, so an exercise set is reviewed once.
   Comprehension questions (D.checkQuestions) are reviewed when their text is written, before they are shown or shared:
      the reviewer gets the text and the options but not the key, and names every option that fits. Anything but exactly
      the marked one is replaced or dropped.
   2) Dispute: every answer graded wrong can be disputed. Gemini re-judges the item and the answer without
      trusting the item. If the answer was right, or the item itself was faulty, the score is revised. */
(()=>{
'use strict';
const D=window.DT,{h,de,store,norm,toast,S}=D;
const CK='dt_exchk_v1';const isAr=t=>/[\u0600-\u06FF]/.test(String(t||''));
const fnv=s=>{let x=2166136261;for(let i=0;i<s.length;i++){x^=s.charCodeAt(i);x=Math.imul(x,16777619)}return(x>>>0).toString(36)};
const isMc=x=>Array.isArray(x.options)&&(x.type==='mc'||!x.answer_de);
const setKey=items=>fnv(JSON.stringify(items.map(x=>[x.type,x.q_ar,x.prompt_de,x.answer_de,x.options,x.answer])));
const GAP=/_{2,}|…|\.\.\./;
D.exClean=x=>{const o={};for(const k in x)if(k[0]!=='_')o[k]=x[k];return o};

/* checks that need no model */
function sane(x){
  if(!x||typeof x!=='object')return'drop';
  if(isMc(x)){
    const o=x.options.map(v=>String(v??'').trim());const a=+x.answer;
    if(o.length<2||o.some(v=>!v))return'drop';
    if(!Number.isInteger(a)||a<0||a>=o.length||new Set(o.map(norm)).size<o.length)return'review';
    return'ok';
  }
  if(!String(x.answer_de||'').trim())return'drop';
  if(x.prompt_de&&!GAP.test(x.prompt_de))return'review';
  return'ok';
}
function fixOk(f){
  if(!f||typeof f!=='object')return null;
  const y={type:f.type==='mc'?'mc':'gap',q_ar:String(f.q_ar||''),prompt_de:String(f.prompt_de||''),explain_ar:String(f.explain_ar||'')};
  if(y.type==='mc'){y.options=Array.isArray(f.options)?f.options.map(String):[];y.answer=+f.answer}else y.answer_de=String(f.answer_de||'');
  for(const k of['cue_de','hint_ar','sentence_ar'])if(f[k])y[k]=String(f[k]);
  return sane(y)==='ok'?y:null;
}

const TRCHK=(trans,also)=>LANG.P.checkTranslations({also,trans});
const TRSCHEMA=LANG.TRSCHEMA;
async function review(items,{level,neutral,trans=[]}={}){
  if(!items.length){
    const r=await D.ask(LANG.P.reviewTranslations({TRCHK,trans}),{temp:.1,neutral,deep:true});
    return{items:[],trans:Array.isArray(r&&r.trans)?r.trans:[]};
  }
  const hs=x=>({...(x.cue_de?{cue_de:x.cue_de}:{}),...(x.hint_ar?{hint_ar:x.hint_ar}:{}),...(x.sentence_ar?{sentence_ar:x.sentence_ar}:{})});
  const list=items.map((x,i)=>isMc(x)?{i,type:'mc',q_ar:x.q_ar||'',prompt_de:x.prompt_de||'',options:x.options,answer:+x.answer,...hs(x)}:{i,type:'gap',q_ar:x.q_ar||'',prompt_de:x.prompt_de||'',answer_de:x.answer_de||'',...hs(x)});
  const hintNote=list.some(x=>x.hint_ar||x.sentence_ar)?LANG.P.reviewHints:'';
  const r=await D.ask(LANG.P.reviewExercises({level,hintNote,list,trans,TRCHK}),{temp:.1,neutral,deep:true});
  return{items:Array.isArray(r&&r.items)?r.items:[],trans:Array.isArray(r&&r.trans)?r.trans:[]};
}

/* Reviews items in place. Returns {items:kept, changes:[{x,status:'fixed'|'drop',problem}]}. Throws if the review could not run. */
/* reviewed already? A gap reviewed before the «cue» rule (no cue_de, no cchk) is reviewed once more */
D.exNeedsReview=x=>!x.chk||(x.type!=='mc'&&!x.cue_de&&!x.cchk);
D.checkExercises=async(items,ctx={})=>{
  items=(items||[]).filter(x=>x&&typeof x==='object');
  const tr=(ctx.trans||[]).filter(t=>t&&t.de&&t.ar).map(t=>({de:String(t.de),ar:String(t.ar)}));
  const ex=items.some(D.exNeedsReview)?items:[];
  if(!ex.length&&!tr.length)return{items,changes:[],trans:[]};
  const key=(ex.length?setKey(ex)+'|c1':'')+(tr.length?'|t'+fnv(JSON.stringify(tr.map(t=>[t.de,t.ar]))):'');const cache=store.get(CK,{});
  let res=cache[key];if(Array.isArray(res))res={ex:res,tr:[]};
  if(!res){
    const pre=ex.map(sane);const out=await review(ex,{...ctx,trans:tr});const vs=out.items;
    res={ex:ex.map((x,i)=>{
      const v=vs.find(y=>+y.i===i)||{};const f=v.status==='fixed'?fixOk(v.fix):null;
      if(pre[i]==='drop'||v.status==='drop')return{s:'drop',p:String(v.problem_ar||'')};
      if(f)return{s:'fixed',f,p:String(v.problem_ar||'')};
      if(pre[i]==='review')return{s:'drop',p:String(v.problem_ar||'')};
      return{s:'ok'};
    }),tr:tr.map((t,i)=>{const v=out.trans.find(y=>+y.i===i);const ar=v&&v.ok===false&&String(v.ar||'').trim();
      return ar&&ar!==t.ar&&isAr(ar)===isAr(t.ar)?{ar,p:String(v.problem_ar||'')}:null})};
    cache[key]=res;const ks=Object.keys(cache);for(const k of ks.slice(0,Math.max(0,ks.length-120)))delete cache[k];store.set(CK,cache);
  }
  const kept=[],changes=[],trans=[];
  if(ex.length)items.forEach((x,i)=>{const c=res.ex[i]||{s:'ok'};
    if(c.s==='drop'){changes.push({x,status:'drop',problem:c.p});return}
    if(c.s==='fixed'){for(const k of['type','q_ar','prompt_de','answer_de','options','answer','explain_ar','cue_de','hint_ar','sentence_ar'])delete x[k];Object.assign(x,c.f);changes.push({x,status:'fixed',problem:c.p})}
    x.chk=1;x.cchk=1;kept.push(x)});
  (res.tr||[]).forEach((c,i)=>{if(c&&tr[i]){if(D.trFix(tr[i].de,tr[i].ar)===tr[i].ar)D.trSet(tr[i].de,tr[i].ar,c.ar);trans.push({i,ar:c.ar,problem:c.p})}});
  return{items:ex.length?kept:items,changes,trans};
};

/* ---------- comprehension questions ---------- */
const OPTS=['options_de','options_ar','options'];const optKey=q=>OPTS.find(k=>Array.isArray(q[k]));
const tfRight=q=>q.answer===true||q.answer===0||q.answer===LANG.tf[0]?0:q.answer===false||q.answer===1||q.answer===LANG.tf[1]?1:-1;
/* index of the marked option, or -1 when the question is unusable as it stands */
function qKey(q){
  if(!q||typeof q!=='object'||!String(q.q_de||q.q_ar||q.q||'').trim())return -1;
  if(q.type==='tf')return tfRight(q);
  const k=optKey(q);if(!k)return -1;const o=q[k].map(v=>String(v??'').trim()),a=q.answer===''||q.answer==null?-1:+q.answer;
  return o.length>1&&o.every(Boolean)&&new Set(o.map(norm)).size===o.length&&Number.isInteger(a)&&a>=0&&a<o.length?a:-1;
}
/* the replacement keeps the type and the fields of the question it replaces */
function qFix(q,f){
  if(!f||typeof f!=='object')return null;const tf=q.type==='tf',k=optKey(q);
  const y={...q,answer:f.answer,explain_ar:String(f.explain_ar||'')};
  for(const x of['q_de','q_ar','q'])if(q[x]!=null){if(!String(f[x]||'').trim())return null;y[x]=String(f[x])}
  if(!tf){if(!k||!Array.isArray(f[k])||f[k].length!==q[k].length)return null;y[k]=f[k].map(v=>String(v??''))}
  return qKey(y)<0?null:y;
}
/* the model likes to put the right option first, so the order is drawn here */
const mixed=qs=>D.bankPrep({questions:qs}).questions;
/* Returns {questions, reviewed}. Never throws: without an answer from the reviewer the usable questions stay, reviewed:false. */
D.checkQuestions=async(text,questions,{level,neutral}={})=>{
  const all=(Array.isArray(questions)?questions:[]).filter(q=>q&&typeof q==='object'),usable=all.filter(q=>qKey(q)>=0);
  if(!all.length||!LANG.P.reviewQuestions||!String(text||'').trim())return{questions:mixed(usable),reviewed:false};
  const list=all.map((q,i)=>{const k=optKey(q);return{i,type:q.type==='tf'?'tf':'mc',...(q.q_de?{q_de:q.q_de}:{}),...(q.q_ar?{q_ar:q.q_ar}:{}),...(q.type!=='tf'&&k?{[k]:q[k]}:{})}});
  let vs;try{const r=await D.ask(LANG.P.reviewQuestions({level,text,list}),{temp:.1,neutral,deep:true});vs=r&&r.items}catch(e){console.warn('questions review',e)}
  if(!Array.isArray(vs)||!vs.length)return{questions:mixed(usable),reviewed:false};
  const kept=[];let seen=0;
  all.forEach((q,i)=>{const key=qKey(q),v=vs.find(y=>y&&+y.i===i&&Array.isArray(y.right));
    if(!v){if(key>=0)kept.push(q);return}
    seen++;const right=[...new Set(v.right.map(Number))],good=key>=0&&right.length===1&&right[0]===key,fix=good&&!v.weak?null:qFix(q,v.fix);
    if(fix)kept.push(fix);else if(good)kept.push(q)});
  return kept.length?{questions:mixed(kept),reviewed:seen===all.length}:{questions:mixed(usable),reviewed:false};
};

/* corrected translations, remembered per sentence (old translation → new), applied wherever the sentence is shown */
const TK='dt_trfix_v1';const trKey=(de,ar)=>fnv(String(de).replace(/\[\[|\]\]/g,'')+'|'+ar);
D.trFix=(de,ar)=>{if(!ar)return ar;const m=store.get(TK,{});return m[trKey(de,ar)]||ar};
D.trSet=(de,ar,nu)=>{const m=store.get(TK,{});m[trKey(de,ar)]=nu;const ks=Object.keys(m);for(const k of ks.slice(0,Math.max(0,ks.length-600)))delete m[k];store.set(TK,m)};
D.retranslate=async(de,ar)=>{
  const r=await D.ask(LANG.P.retranslate({de,ar}),{temp:.1,deep:true});
  const nu=String(r&&r.ar||'').trim();
  return r&&r.ok===false&&nu&&nu!==ar&&isAr(nu)===isAr(ar)?{ok:false,ar:nu,why:String(r.problem_ar||'')}:{ok:true,why:String(r&&r.problem_ar||'')};
};
/* «خطأ في الترجمة؟» next to a translated sentence. get() → {de,ar}; apply(newAr) shows it */
D.transBtn=(get,apply)=>{
  const b=h('button',{class:'trbtn',type:'button',text:'خطأ في الترجمة؟',title:'أعد ترجمة هذه الجملة بدقة'});
  b.onclick=async()=>{const{de:g,ar}=get();const clean=String(g).replace(/\[\[|\]\]/g,'');if(!S.key){D.needKey();return}
    b.disabled=true;b.textContent='أتحقّق…';
    try{const v=await D.retranslate(clean,ar);if(v.ok){toast('الترجمة صحيحة'+(v.why?': '+v.why:''));b.textContent='خطأ في الترجمة؟';b.disabled=false;return}
      D.trSet(g,ar,v.ar);apply(v.ar);toast('صحّحتُ الترجمة');b.remove()}
    catch(e){toast(D.failMsg(e));b.textContent='خطأ في الترجمة؟';b.disabled=false}};
  return b;
};

/* q: {instr, prompt, options?, answer(index)?, answer_de?, given, text?, level?} */
D.challengeAnswer=async q=>{
  const mc=Array.isArray(q.options);const opt=i=>mc&&q.options[i]!=null?`${i}) ${q.options[i]}`:LANG.P.none;
  return D.ask(LANG.P.dispute({q,mc,opt}),{temp:.1,deep:true});
};

const TITLE={learner_right:'معكِ حق! إجابتكِ صحيحة وتُحسب لكِ.',exercise_wrong:'التمرين نفسه كان خاطئاً، ولن يُحسب عليكِ.',learner_wrong:'التصحيح الأصلي صحيح.'};
D.verdictBox=v=>h('div',{class:'verdict '+(v.verdict==='learner_wrong'?'no':'ok')},h('h4',{text:TITLE[v.verdict]}),
  v.correct_de?de('div',v.correct_de,'gap'):null,v.explain_ar?h('p',{style:'margin:6px 0 0',text:v.explain_ar}):null,v.note_ar?h('p',{class:'why',style:'margin:6px 0 0;color:inherit',text:v.note_ar}):null);

/* "dispute" button. get() returns the challengeAnswer input; apply(verdict) updates the item and the score. */
/* shipped: the key was written and reviewed with the app, so Gemini does not judge it and the score stays; the learner reports it */
D.disputeBtn=(get,apply,{sharedId,shipped}={})=>{
  if(shipped&&D.fixed)return D.feedback&&D.feedback.open?h('button',{class:'mini dispute',type:'button',text:'أبلغي عن خطأ في السؤال',onclick:()=>{const q=get(),key=Array.isArray(q.options)?q.options[q.answer]:q.answer_de;
    D.feedback.open(`${q.instr||''} ${q.prompt||''}\n✓ ${key||''}\n✎ ${(Array.isArray(q.options)?q.options[q.given]:q.given)||''}\n`)}}):h('span',{hidden:true});
  const label='اعترضي على التصحيح';
  const b=h('button',{class:'mini dispute',type:'button',text:label,onclick:async()=>{
    b.disabled=true;b.textContent='أعيد تقييم إجابتكِ…';
    let v;try{v=await D.challengeAnswer(get())}catch(e){b.disabled=false;b.textContent=label;toast(D.failMsg(e));return}
    if(!v||!TITLE[v.verdict])v={...(v||{}),verdict:'learner_wrong'};
    const box=D.verdictBox(v);b.replaceWith(box);apply(v,box);
    if(sharedId&&v.verdict!=='learner_wrong'&&D.shared&&D.shared.enabled()){const q=get();D.shared.report(sharedId,`تمرين/سؤال فيه خطأ (${v.verdict}): ${q.prompt||q.instr||''} → ${v.correct_de||''}`.slice(0,300)).catch(()=>{})}
  }});
  return b;
};
})();
