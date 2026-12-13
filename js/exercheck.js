/* exercheck.js — quality gate for AI-generated exercises, and "dispute this grading".
   1) Review: before the learner submits, a second, stricter Gemini pass reads every gap/multiple-choice item
      with the answer filled in. The resulting sentence must be complete, correct and fulfil the instruction
      (e.g. "passive with müssen" needs "muss" in the sentence). Faulty items are fixed or dropped, and other
      correct answers are added as alternatives. Results are cached, so an exercise set is reviewed once.
   2) Dispute: every answer graded wrong can be disputed. Gemini re-judges the item and the answer without
      trusting the item. If the answer was right, or the item itself was faulty, the score is revised. */
(()=>{
'use strict';
const D=window.DT,{h,de,store,norm,toast}=D;
const CK='dt_exchk_v1';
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
  return sane(y)==='ok'?y:null;
}

async function review(items,{level,neutral}={}){
  const list=items.map((x,i)=>isMc(x)?{i,type:'mc',q_ar:x.q_ar||'',prompt_de:x.prompt_de||'',options:x.options,answer:+x.answer}:{i,type:'gap',q_ar:x.q_ar||'',prompt_de:x.prompt_de||'',answer_de:x.answer_de||''});
  const r=await D.ask(`Du bist eine sehr genaue Prüferin für Deutschübungen (deutsche Muttersprachlerin, erfahrene DaF-Lehrerin). Eine KI hat die folgenden Übungen${level?` für Niveau ${level}`:''} erstellt; sie enthalten manchmal Fehler. Prüfe jede Aufgabe einzeln und streng:
- gap: Setze answer_de (jede Alternative, getrennt mit /) anstelle von ___ in prompt_de ein und lies den ganzen Satz.
  (1) Ist der Satz vollständig und grammatisch korrekt (Wortstellung, Verbposition, Kasus, Endungen, Rechtschreibung)?
  (2) Erfüllt er genau die Anweisung in q_ar (Zeitform, Modalverb, Passiv, Kasus …)? Fehlt außerhalb der Lücke ein Wort, das die Anweisung verlangt (z. B. das konjugierte Modalverb an Position 2), ist die Aufgabe fehlerhaft.
  (3) Ist die Lösung eindeutig? Gibt es weitere richtige Lösungen, ergänze sie in answer_de, getrennt mit /.
- mc: Setze jede Option ein. Genau eine Option darf richtig sein, und answer muss ihr Index sein (ab 0).
status "ok": alles stimmt. status "fixed": etwas ist falsch, unvollständig oder mehrdeutig – gib in fix die vollständige korrigierte Aufgabe (gleiche Felder, möglichst gleicher Typ; bei gap ersetzt ___ genau das fehlende Stück, alle anderen nötigen Wörter stehen im Satz; explain_ar passend zur korrigierten Lösung, kurz). status "drop": nur wenn die Aufgabe nicht sinnvoll zu retten ist.
Aufgaben:
${JSON.stringify(list)}
Gib NUR JSON: {"items":[{"i":0,"status":"ok|fixed|drop","problem_ar":"nur bei fixed/drop: was falsch war, ein kurzer Satz auf Arabisch","fix":{"type":"gap|mc","q_ar":"","prompt_de":"","answer_de":"","options":[],"answer":0,"explain_ar":""}}]}`,{temp:.1,neutral,deep:true});
  return Array.isArray(r&&r.items)?r.items:[];
}

/* Reviews items in place. Returns {items:kept, changes:[{x,status:'fixed'|'drop',problem}]}. Throws if the review could not run. */
D.checkExercises=async(items,ctx={})=>{
  items=(items||[]).filter(x=>x&&typeof x==='object');
  if(!items.length||items.every(x=>x.chk))return{items,changes:[]};
  const key=setKey(items);const cache=store.get(CK,{});
  let res=cache[key];
  if(!res){
    const pre=items.map(sane);const vs=await review(items,ctx);
    res=items.map((x,i)=>{
      const v=vs.find(y=>+y.i===i)||{};const f=v.status==='fixed'?fixOk(v.fix):null;
      if(pre[i]==='drop'||v.status==='drop')return{s:'drop',p:String(v.problem_ar||'')};
      if(f)return{s:'fixed',f,p:String(v.problem_ar||'')};
      if(pre[i]==='review')return{s:'drop',p:String(v.problem_ar||'')};
      return{s:'ok'};
    });
    cache[key]=res;const ks=Object.keys(cache);for(const k of ks.slice(0,Math.max(0,ks.length-120)))delete cache[k];store.set(CK,cache);
  }
  const kept=[],changes=[];
  items.forEach((x,i)=>{const c=res[i]||{s:'ok'};
    if(c.s==='drop'){changes.push({x,status:'drop',problem:c.p});return}
    if(c.s==='fixed'){for(const k of['type','q_ar','prompt_de','answer_de','options','answer','explain_ar'])delete x[k];Object.assign(x,c.f);changes.push({x,status:'fixed',problem:c.p})}
    x.chk=1;kept.push(x)});
  return{items:kept,changes};
};

/* q: {instr, prompt, options?, answer(index)?, answer_de?, given, text?, level?} */
D.challengeAnswer=async q=>{
  const mc=Array.isArray(q.options);const opt=i=>mc&&q.options[i]!=null?`${i}) ${q.options[i]}`:'keine';
  return D.ask(`Eine Deutschlernerin${q.level?` (Niveau ${q.level})`:''} widerspricht der automatischen Bewertung einer Aufgabe. Die Aufgabe wurde von einer KI erstellt und kann selbst fehlerhaft sein. Prüfe unabhängig und sorgfältig, ohne der Aufgabe blind zu vertrauen.
${q.text?`Text, auf den sich die Aufgabe bezieht:\n"""${String(q.text).slice(0,5000)}"""\n`:''}Anweisung: ${q.instr||'-'}
${q.prompt?`Aufgabe: ${q.prompt}\n`:''}${mc?`Optionen: ${q.options.map((o,i)=>`${i}) ${o}`).join(' | ')}\nAls richtig markiert: ${opt(q.answer)}\nIhre Wahl: ${opt(q.given)}`:`Erwartete Lösung: ${q.answer_de}\nIhre Antwort: ${q.given||'(leer)'}`}
Prüfe: 1) Ist die Aufgabe selbst korrekt (ergibt die erwartete Lösung einen vollständigen, richtigen Satz bzw. eine richtige Antwort, die die Anweisung erfüllt, und ist sie eindeutig)? 2) Ist ihre Antwort im Sinne der Anweisung richtig? Groß-/Kleinschreibung am Satzanfang und Zeichensetzung zählen nicht.
verdict: "learner_right" = ihre Antwort ist richtig (auch wenn die Aufgabe etwas anderes erwartete); "exercise_wrong" = die Aufgabe ist fehlerhaft oder mehrdeutig und ihre Antwort ist auch nicht eindeutig richtig; "learner_wrong" = die Aufgabe stimmt und ihre Antwort ist falsch.
Gib NUR JSON: {"verdict":"learner_right|exercise_wrong|learner_wrong","explain_ar":"2–3 kurze, einfache Sätze auf Arabisch: was richtig ist und warum","correct_de":"die richtige Lösung als vollständiger Satz bzw. die richtige Antwort","note_ar":"falls ihre Antwort in einem anderen Zusammenhang richtig wäre (z. B. im Nebensatz) oder nur ein kleiner Fehler vorliegt (z. B. Großschreibung): ein kurzer Satz; sonst leer"}`,{temp:.1,deep:true});
};

const TITLE={learner_right:'معكِ حق! إجابتكِ صحيحة وتُحسب لكِ.',exercise_wrong:'التمرين نفسه كان خاطئاً، ولن يُحسب عليكِ.',learner_wrong:'التصحيح الأصلي صحيح.'};
D.verdictBox=v=>h('div',{class:'verdict '+(v.verdict==='learner_wrong'?'no':'ok')},h('h4',{text:TITLE[v.verdict]}),
  v.correct_de?de('div',v.correct_de,'gap'):null,v.explain_ar?h('p',{style:'margin:6px 0 0',text:v.explain_ar}):null,v.note_ar?h('p',{class:'why',style:'margin:6px 0 0;color:inherit',text:v.note_ar}):null);

/* "dispute" button. get() returns the challengeAnswer input; apply(verdict) updates the item and the score. */
D.disputeBtn=(get,apply,{sharedId}={})=>{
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
