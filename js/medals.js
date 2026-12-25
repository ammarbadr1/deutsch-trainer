/* medals.js — medals for the gender of nouns and for verbs (Ammar, 2026-12-24), shown in «إنجازاتي» with the way still to go.
   A medal once earned stays, also when a later mistake lowers the count. They are entries of D.BADGES, so a learner can share them like
   the others (js/achievements.js). Counts come from js/genus.js (right answers in a row) and from the pack (LANG.VERBS.medals).
     dt_medals_v1 = {run, best: genders right in a row, now and at most; got: {id: day}} */
(()=>{
'use strict';
const D=window.DT,{h,store}=D,K='dt_medals_v1',G=LANG.GENUS,V=LANG.VERBS;
const st=()=>({run:0,best:0,got:{},...store.get(K,{})}),got=id=>!!st().got[id];
const times=k=>store.get('dt_verbs_v1',{})[k]||0;
const LIST=[];
if(G)for(const n of[20,50])LIST.push({id:'g'+n,t:n+(n===20?' جنساً صحيحاً على التوالي':' جنساً صحيحاً متتالياً'),of:n,n:()=>st().best});
if(V)for(const m of V.medals)LIST.push({...m,n:()=>m.n(times)});
const top=V&&V.medals.find(m=>m.top);
if(G&&top)LIST.push({id:'gv',t:'التفوّق في الجنس والتصريف',of:2,n:()=>got('g50')+got(top.id)});
if(!LIST.length)return;
const fresh=[];
/* writes down what was reached; the new ones wait for the result screen */
function check(){const s=st(),now=[];for(const m of LIST){if(got(m.id)||m.n()<m.of)continue;s.got[m.id]=D.today();store.set(K,s);now.push(m)}fresh.push(...now);return now}
D.medals={
  /* one answer about a gender, the first one given to a word */
  genus(right){const s=st();s.run=right?s.run+1:0;s.best=Math.max(s.best,s.run);store.set(K,s);check()},
  check,run:()=>st().run,ids:LIST.map(m=>m.id),
  /* for the end of a round: the medals won since the last one, or null */
  won(){const xs=fresh.splice(0);return xs.length?h('div',{class:'mdl-won',role:'status'},xs.map(m=>h('p',{},star(),h('span',{},h('small',{text:'ميدالية جديدة'}),h('b',{text:m.t}))))):null},
  view(){check();fresh.length=0;return h('div',{class:'mdls'},LIST.map(m=>{const on=got(m.id),n=Math.min(m.n(),m.of);
    return h('div',{class:'mdl'+(on?' on':'')},star(),h('b',{text:m.t}),on?h('small',{text:'حصلتِ عليها'}):h('small',{text:`${n} من ${m.of}`}),on?null:h('div',{class:'bar','aria-hidden':'true'},h('i',{style:`width:${n/m.of*100}%`})))}))}
};
const star=()=>h('span',{class:'mdl-i','aria-hidden':'true',text:'★'});
D.BADGES.push(...LIST.map(m=>[m.id,m.t,()=>got(m.id)]));
})();
