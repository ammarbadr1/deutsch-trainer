/* genus.js — «جنس الكلمة»: which gender does the word have? (Ammar, 2026-12-22) A card with a word, one coloured answer per gender:
   masculine blue, feminine red, neuter green, the same colours as in the dictionary and in «كلماتي». After the answer the card takes
   the colour, shows the word with its article (or «this») and says why. A word answered wrong comes back at the end of the round.
   The words are in the pack (pack/genus-bank.js, LANG.GENUS); without it there is no such exercise. Static, no Gemini request. */
(()=>{
'use strict';
const G=LANG.GENUS,D=window.DT;
if(!G)return;
const{$,h,de,store}=D,K='dt_genus_v1',ROUND=12;
const LV=Object.keys(G.words);
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
/* what she knows: word → times right in a row, 0 after a mistake */
const st=()=>store.get(K,{});
const note=(w,right)=>{const s=st();s[w]=right?Math.min((s[w]||0)+1,9):0;store.set(K,s)};
/* a round: words she got wrong first, then new ones, then the least known; each gender gets its share */
function pick(lvl){
  const s=st(),rank=w=>s[w]===0?-1:s[w]||0,per=Math.ceil(ROUND/G.cats.length);
  return shuffle(G.cats.flatMap(c=>shuffle(G.words[lvl].filter(x=>x[1]===c.g)).sort((a,b)=>rank(a[0])-rank(b[0])).slice(0,per)));
}
let lvl='',run=0;
function round(list){
  const area=$('#gn-area'),my=++run,queue=[...list],wrong=[],n=list.length;let done=0,seen=0;
  const pos=h('p',{class:'why qpos','aria-live':'polite'}),bar=h('i'),box=h('div',{class:'gn-box'});
  area.replaceChildren(pos,h('div',{class:'bar gn-bar'},bar),box);
  D.activityStart&&D.activityStart('genus','جنس الكلمة');
  const next=()=>{if(my!==run)return;bar.style.width=done/n*100+'%';if(!queue.length)return end();ask(queue.shift())};
  const ask=x=>{
    const[w,g,m,why]=x,again=wrong.includes(x);if(!again)seen++;
    pos.textContent=again?'مرة أخرى: كلمة أخطأتِ فيها':`الكلمة ${seen} من ${n}`;
    const word=de('p',w,'gn-word'),extra=h('div',{class:'gn-extra'});
    const card=h('div',{class:'gn-card'},word,h('p',{class:'gn-mean',text:m}),extra);
    const opts=h('div',{class:'gn-opts',role:'group','aria-label':'ما جنس هذه الكلمة؟'},G.cats.map(c=>{
      const b=h('button',{type:'button',class:'opt gn-opt gn-'+c.g,onclick:()=>answer(c.g,b)},de('b',c.de),h('span',{text:c.ar}));return b}));
    const btn=k=>opts.children[G.cats.findIndex(c=>c.g===k)];
    let answered=false;
    const answer=(k,b)=>{if(answered||my!==run)return;answered=true;const right=k===g;
      card.classList.add('gn-'+g);word.textContent=G.show(w,g);
      extra.append(...[why?h('p',{class:'gn-why',text:why}):null,D.sayBtn(G.show(w,g))].filter(Boolean));
      b.classList.add(right?'right':'wrong');
      if(!again)note(w,right);
      const lock=()=>[...opts.children].forEach(o=>o.disabled=true);
      if(right){done++;lock();D.autoNext(box,next,{delay:why?2400:1300})}
      else{if(!again)wrong.push(x);queue.push(x);D.fixChoice(opts,btn(g),()=>{lock();D.autoNext(box,next,{delay:900})})}
    };
    box.replaceChildren(card,opts);
    if(!matchMedia('(pointer:coarse)').matches)opts.firstChild.focus({preventScroll:true});
  };
  const end=()=>{
    const ok=n-wrong.length,score=Math.round(ok/n*100);
    D.activityDone&&D.activityDone('genus');D.act('genus',n);D.gainXP(3+Math.round(score/10));D.chime('done');D.emit();
    pos.textContent='';
    box.replaceChildren(h('div',{class:'result'},h('div',{class:'big de',text:score+'%'}),h('p',{class:'why',text:`${ok} من ${n} صحيحة`}),
      wrong.length?h('p',{class:'gn-rep',text:'كلمات تحتاج إلى تكرار:'}):null,
      wrong.length?h('div',{class:'gn-list'},wrong.map(([w,g,m])=>h('div',{class:'gn-row gn-'+g},de('b',G.show(w,g)),h('span',{text:m}),D.sayBtn(G.show(w,g))))):null,
      h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:'جولة جديدة',onclick:()=>round(pick(lvl))}))));
  };
  next();
}
const sel=$('#gn-level');
sel.replaceChildren(...LV.map(l=>h('option',{value:l,text:l})));
sel.addEventListener('change',()=>{lvl=sel.value;D.savePrefs({genusLvl:lvl});round(pick(lvl))});
D.genusShow=()=>{const p=D.S.prefs.genusLvl||D.P().level;lvl=LV.includes(p)?p:LV[0];sel.value=lvl;round(pick(lvl))};
})();
