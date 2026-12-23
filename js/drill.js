/* drill.js — focused practice made only of shipped content (LANG.SHIPPED, docs/engine.md): the rule as the course lesson
   states it, then its exercises in a new order. Replaces the lessons Gemini wrote for weak points, mistakes and the word map.
   The learner's own saved mistakes come first, as «write it correctly». */
(()=>{
'use strict';
const D=window.DT,{$,h,de,S,LV,norm}=D;
const clone=x=>JSON.parse(JSON.stringify(x));
const all=()=>LV.flatMap(lv=>((D.COURSE||{})[lv]||[]).map((C,i)=>({lv,i,C})));
const take=(xs,n)=>D.shuffle([...xs]).slice(0,n);
/* the lesson for a kind of mistake (LANG.CAT_LESSONS: category → lesson ids) or for the name of a rule */
function lessonFor({cat,grammar,level}){
  const L=all(),max=Math.max(0,LV.indexOf(level)),ids=cat&&(LANG.CAT_LESSONS||{})[cat];
  if(ids){const xs=L.filter(x=>ids.includes(x.C.id)),fit=xs.filter(x=>LV.indexOf(x.lv)<=max);return take(fit.length?fit:xs.slice(0,1),1)[0]||null}
  if(!grammar)return null;
  const exact=L.find(x=>x.C.grammar===grammar);if(exact)return exact;
  const words=s=>norm(s).split(/[^\p{L}]+/u).filter(w=>w.length>3),q=words(grammar);
  const hit=L.map(x=>({x,n:words(x.C.grammar).filter(w=>q.some(v=>v===w||v.length>5&&w.length>5&&v.slice(0,6)===w.slice(0,6))).length})).filter(y=>y.n)
    .sort((a,b)=>b.n-a.n||Math.abs(LV.indexOf(a.x.lv)-max)-Math.abs(LV.indexOf(b.x.lv)-max))[0];
  return hit?hit.x:null;
}
/* her own mistake as an exercise: the wrong sentence is shown, she writes the right one */
const ownItem=m=>({type:'gap',q_ar:'اكتبي الجملة صحيحة',prompt_de:m.wrong,answer_de:m.right,explain_ar:m.explain||'',chk:1,cchk:1,own:m.id});
const usable=m=>m&&m.wrong&&m.right&&!m.right.includes('/')&&m.right.length<=90&&norm(m.wrong)!==norm(m.right);
D.ownDrill=(ms,n=5)=>ms.filter(usable).slice(0,n).map(ownItem);
const mcItem=(q_ar,right,wrong,explain_ar)=>{const o=D.shuffle([right,...wrong]);return{type:'mc',q_ar,options:o,answer:o.indexOf(right),explain_ar,chk:1,cchk:1}};
/* expressions of the lessons up to her level: which one means … */
function words(level,n){
  const max=Math.max(0,LV.indexOf(level)),xs=all().filter(x=>{const k=LV.indexOf(x.lv);return k<=max&&k>=max-1}).flatMap(x=>(x.C.chunks||[]).filter(c=>c&&c.de&&c.ar));
  return take(xs,n).map(x=>{const o=take(xs.filter(y=>y.de!==x.de&&y.ar!==x.ar),2);return o.length<2?null:mcItem(`اختاري التعبير الذي يعني: «${x.ar}»`,x.de,o.map(y=>y.de),`${x.de} = ${x.ar}`)}).filter(Boolean)}
/* sentences a learner tends to translate word by word (js/bridge.js) */
function traps(level,n){
  const max=Math.max(0,LV.indexOf(level)),xs=((D.BRIDGE||{}).TRAPS||[]).filter(x=>LV.indexOf(x.lv)<=max);
  return take(xs,n).map(x=>mcItem(`أيّ جملة يقولها الألمان فعلاً؟ «${x.ar}»`,x.natural,[x.literal,x.other].filter(Boolean),x.why_ar))}
/* {lesson, items} or null when nothing shipped fits */
D.drill=({cat='',grammar='',level='A2',mistakes=null,n=8}={})=>{
  const own=D.ownDrill(mistakes||(cat?[...S.mistakes.values()].filter(m=>!m.mastered&&m.cat===cat).sort((a,b)=>(b.count||1)-(a.count||1)):[]),3);
  const lesson=lessonFor({cat,grammar,level});let rest=[];
  if(lesson)rest=take([...(lesson.C.exercises||[]),...(lesson.C.test||[])],n-own.length).map(clone);
  else if(cat==='wortschatz')rest=words(level,n-own.length);
  else if(cat==='woertlich')rest=traps(level,n-own.length);
  const items=[...own,...rest];return items.length?{lesson,items}:null;
};
/* own mistakes answered right without a hint count towards «أتقنتِه», like in «أخطائي» */
D.drillDone=items=>{for(const x of items){const m=x.own&&S.mistakes.get(x.own);if(!m||!x._st||x._st==='void')continue;const st=x._st==='right'&&!x._hint?(m.streak||0)+1:x._st==='right'?m.streak||0:0;D.updateMistake({...m,streak:st,mastered:m.mastered||st>=2,last:Date.now()})}};
/* the same exercises again after a break (js/rest.js) */
const pack=D.drillPack=d=>({lv:d.lesson?d.lesson.lv:'',i:d.lesson?d.lesson.i:0,items:clone(d.items)});
const reopen=D.drillReopen=p=>({lesson:p.lv&&D.COURSE[p.lv]&&D.COURSE[p.lv][p.i]?{lv:p.lv,i:p.i,C:D.COURSE[p.lv][p.i]}:null,items:clone(p.items)});
D.rest.kind('drill',d=>{D.show('path');D.drillView(D.$('#p-area'),d)});
/* the same frame as D.lessonView: rule, exercises, result */
D.drillView=(area,o)=>{
  const{grammar='',cat='',level,title,onDone,back=null,kept=null}=o,d=kept?reopen(kept):D.drill({cat,grammar,level});
  const view=area.closest('section'),vid=view?view.id.replace('v-',''):area.closest('.sheet')?'':'path';
  const home=back?h('button',{class:'btn',type:'button',text:back.text,onclick:()=>{area.replaceChildren();back.fn()}}):h('button',{class:'btn',type:'button',text:'رجوع إلى المسار',onclick:()=>{area.replaceChildren();D.pathShow();window.scrollTo({top:0})}});
  if(!d){area.replaceChildren(h('div',{class:'empty',text:'لا يوجد درس جاهز لهذه القاعدة بعد. كل القواعد في «القواعد».'}),h('div',{class:'acts'},home));return}
  D.rest.at({k:'drill:'+(grammar||cat),kind:'drill',title:title||grammar||cat,d:{grammar,cat,level,title,kept:pack(d)}});
  const C=d.lesson&&d.lesson.C,g=C&&D.GRAMMAR[d.lesson.lv][d.lesson.i],name=g?g[1]:D.CATS[cat]||grammar;let box=null;
  vid&&D.activityStart&&D.activityStart(vid,'درس: '+name);D.trk('lesson_start',{id:C?C.id:'drill'});
  area.replaceChildren(h('div',{class:'task-card'},h('p',{class:'why',style:'margin:0',text:title||'درس'}),h('h3',{text:name}),C?de('p',C.grammar,'why'):null,C?D.grammarBox(C.grammar_box):null),
    h('h3',{text:'تمارين',style:'margin:0'}),
    D.exercisesBlock(d.items,(sc,ok,n)=>{
      if(box)return;D.drillDone(d.items);
      area.append(box=h('div',{class:'result'},h('div',{class:'big de',text:sc+'%'}),h('p',{text:`${ok} من ${n} صحيحة. ${sc>=80?'ممتاز!':sc>=60?'جيد!':'راجعي الشرح والأمثلة وحاولي مرة أخرى.'}`}),
        h('div',{class:'acts'},h('button',{class:'btn ghost',type:'button',text:'تمارين أخرى',onclick:()=>D.drillView(area,{...o,kept:null})}),home)));
      vid&&D.activityDone&&D.activityDone(vid);D.addScore('grammar',sc,{grammar:C?C.grammar:cat,drill:true});D.gainXP(Math.round(sc/20));D.trk('lesson_done',{id:C?C.id:'drill',score:sc});onDone&&onDone(sc);
    },{level,set:'drill',shipped:true,rule:C?((C.grammar_box||{}).rules_ar||[])[0]||'':''}));
  area.scrollIntoView({block:'start'});
};
/* a sentence of the shipped texts with the word as it was saved, as a gap (js/memory.js): learner's level or below first */
let lines=null;
D.shippedCloze=word=>{
  const w=String(word||'').replace(LANG.re.articleReflI,'').trim();if(w.length<3||/\s/.test(w))return null;
  if(!lines){lines=[];for(const lv of LV){const k=LV.indexOf(lv),add=t=>{for(const s of String(t||'').split(/(?<=[.!?])\s+/))if(s.length>=20&&s.length<=130&&!/\n/.test(s))lines.push([k,s])};
    for(const C of[...((D.COURSE||{})[lv]||[]),...((D.COURSE_EXTRA||{})[lv]||[])])for(const l of C.text||[])add(l.de);
    const B=(D.BANK||{})[lv]||{};for(const c of['unitRead','extraRead','read'])for(const x of B[c]||[])add(x.text_de);for(const x of B.listen||[])for(const l of x.lines||[])add(l.de)}}
  const me=Math.max(0,LV.indexOf(D.P().level||'A2')),T=D.TL,re=new RegExp(`(^|[^${T}])(${w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')})(?![${T}])`,'g');
  const hits=lines.filter(([k,s])=>k<=me&&[...s.matchAll(re)].length===1);if(!hits.length)return null;
  const s=take(hits,1)[0][1],m=[...s.matchAll(re)][0],i=m.index+m[1].length;
  return{sentence_de:s.slice(0,i)+'___'+s.slice(i+w.length),answer:w,ar:''};
};
})();
