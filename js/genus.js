/* genus.js — «جنس الكلمة»: which gender does the word have? (Ammar, 2026-12-22) A card with a word, one coloured answer per gender:
   masculine blue, feminine red, neuter green, the same colours as in the dictionary and in «كلماتي». After the answer the card takes
   the colour, shows the word with its article (or «this») and says why. A word answered wrong comes back at the end of the round.
   A round is made of the learner's own saved words (Ammar, 2026-12-22); the pack's list for her level only fills it up when fewer
   than twelve of them are nouns whose gender is certain. Below the cards stand the rules that help to guess a gender, and a wrong
   answer shows the one that would have helped.
   Words, rules and LANG.GENUS.of (saved word → gender) are in the pack (pack/genus-bank.js); without it there is no such exercise.
   Static, no Gemini request and no dictionary request: a pack may bring a larger list of nouns (G.ready), and a round never waits
   longer than WAIT for it; until it is there the gender comes from the word itself and the pack's list fills the round. */
(()=>{
'use strict';
const G=LANG.GENUS,D=window.DT;
if(!G)return;
const{$,h,de,store}=D,K='dt_genus_v1',ROUND=12;
const LV=Object.keys(G.words);
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
/* what she knows: word → times right in a row */
const st=()=>store.get(K,{});
/* a mistake sets it to -2: the word stands in the list of mistakes until it was right twice in a row (0: a mistake noted before that list) */
const note=(w,right)=>{const s=st(),n=s[w];if(!right)delete s[w];s[w]=!right?-2:n===undefined?1:n===0||n===-2?-1:n===-1?1:Math.min(n+1,9);store.set(K,s)};
/* how sure the rule is that explains a word, when the pack knows (G.hint) */
const sureOf=(w,g,why)=>{const x=G.hint&&G.hint(w,g);return x&&x.t===why?x.sure:0};
const isWrong=n=>typeof n==='number'&&n<=0;
D.genusNote=(w,right)=>{note(w,right);wrongList()};
const rank=w=>{const n=st()[w];return isWrong(n)?n-1:n||0};
/* her saved words whose gender is certain, as [word, gender, meaning, why]; what was found out is kept until the page closes */
const known=new Map(),WAIT=1200;
const gender=w=>{const k=w.id+w.de;if(!known.has(k)){let r=null;try{r=G.of(w.de,{genus:w.genus,ar:w.ar})}catch(e){console.warn(e)}known.set(k,r)}return known.get(k)};
let waited=false,full=false;
const prepare=()=>{
  if(!G.ready||full)return null;
  const p=G.ready().then(()=>{if(!full){full=true;known.clear();wrongList()}},e=>console.warn(e));
  if(waited)return null;
  return Promise.race([p,new Promise(f=>setTimeout(f,WAIT))]).then(()=>{waited=true})};
function own(max){
  const xs=shuffle([...D.S.words.values()].filter(w=>w.kind!=='p'&&w.de&&w.ar)).map(w=>[w,gender(w)]).filter(x=>x[1]).sort((a,b)=>rank(a[1][0])-rank(b[1][0]));
  const out=[],have=new Set();
  for(const[w,r]of xs){if(out.length>=max)break;if(!have.has(r[0])){have.add(r[0]);out.push([r[0],r[1],w.ar,r[2],true])}}
  return out;
}
/* a round: her words first, those she got wrong before the new and the least known ones; the pack's words fill the gaps,
   the gender that is rarest so far first */
function pick(lvl){
  const mine=own(ROUND),have=new Set(mine.map(x=>LANG.norm?LANG.norm(x[0]):x[0])),list=[...mine];
  const pool=shuffle(G.words[lvl].filter(x=>!have.has(LANG.norm?LANG.norm(x[0]):x[0]))).sort((a,b)=>rank(a[0])-rank(b[0]));
  while(list.length<ROUND&&pool.length){
    const n=g=>list.filter(x=>x[1]===g).length,g=shuffle(G.cats.map(c=>c.g)).filter(g=>pool.some(x=>x[1]===g)).sort((a,b)=>n(a)-n(b))[0];
    list.push(pool.splice(pool.findIndex(x=>x[1]===g),1)[0]);
  }
  return shuffle(list);
}
/* the words she got wrong, from her own words and the pack's lists of all levels, the latest first. Closed at first: it names the
   genders, and these words are the first to be asked again */
let shown=10;
function mistakes(){
  const s=st(),bad=Object.keys(s).filter(w=>isWrong(s[w])).reverse();if(!bad.length)return[];
  const all=new Map([...(G.extra||[]),...Object.values(G.words).flat(),...Object.keys(G.units||{}).flatMap(unitWords)].map(x=>[x[0],x]));
  for(const w of D.S.words.values()){if(w.kind==='p'||!w.de||!w.ar)continue;const r=gender(w);if(r&&isWrong(s[r[0]]))all.set(r[0],[r[0],r[1],w.ar,r[2],true])}
  return bad.map(w=>all.get(w)).filter(Boolean);
}
function wrongList(){
  const box=$('#gn-wrong'),xs=mistakes(),open=!!(box.firstChild&&box.firstChild.open);
  const d=h('details',{},h('summary',{},h('span',{text:'كلمات أخطأتِ في جنسها'}),h('span',{class:'badge',text:String(xs.length)})),
    h('p',{class:'why',text:xs.length?'تخرج الكلمة من القائمة بعد إجابتين صحيحتين متتاليتين.':'لا أخطاء الآن. كل كلمة تخطئين في جنسها تظهر هنا.'}),
    xs.length?h('div',{class:'gn-list'},xs.slice(0,shown).map(row)):null,
    xs.length?h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:'تدرّبي على هذه الكلمات',onclick:()=>{run++;round(shuffle(mistakes().slice(0,ROUND)));$('#gn-area').scrollIntoView({block:'start'})}}),
      xs.length>shown?h('button',{class:'btn ghost',type:'button',text:'أظهري الكل',onclick:()=>{shown=Infinity;wrongList()}}):null):null);
  d.open=open;box.replaceChildren(d);
}
const row=([w,g,m])=>h('div',{class:'gn-row gn-'+g},de('b',G.show(w,g)),h('span',{text:m}),D.sayBtn(G.show(w,g)));
/* the rules, always there under the cards: the four headings stay in view, each opens its rules with one tap
   (UX roadmap 1.5, Ammar 2026-12-25 «اطوِه»: the page was 4400 px long on a phone) */
const nRules=n=>n===1?'قاعدة واحدة':n===2?'قاعدتان':n<=10?`${n} قواعد`:`${n} قاعدة`;
/* examples: words, or one line per case as [case, words …] */
const examples=ex=>Array.isArray(ex[0])?h('div',{class:'gn-cases'},ex.map(([c,...ws])=>h('div',{class:'gn-case'},h('b',{dir:'auto',text:c}),h('span',{class:'gn-ex'},ws.map(x=>de('span',x)))))):h('span',{class:'gn-ex'},ex.map(x=>de('span',x)));
const cat=g=>G.cats.find(c=>c.g===g);
function rules(){
  const box=$('#gn-rules');if(!G.rules||box.firstChild)return;
  box.append(h('h3',{text:'كيف تعرف جنس الكلمة؟'}),h('p',{class:'why',text:G.tip}),
    ...[...new Set(G.rules.map(r=>r[0]))].map(g=>[g,G.rules.filter(r=>r[0]===g)]).filter(x=>x[1].length).map(([g,rs])=>h('details',{class:'gn-rules'+(g?' gn-'+g:'')},
      h('summary',{class:'gn-rh'},g?de('b',cat(g).de):null,h('span',{text:g?cat(g).ar:'قواعد عامة'}),h('small',{class:'gn-rn',text:nRules(rs.length)})),
      h('ul',{},rs.map(([,t,ex])=>h('li',{},h('span',{text:t}),examples(ex)))))));
}
let lvl='',run=0,unit=null,nextUnit=null,nextWrong=false;
/* a unit of the learning path: its 20 most important nouns (pack/course-genus.js, 'gender:Word=meaning;…'), an optional exercise at the
   end of the unit (Ammar, 2026-12-23). The rule that explains a word is the one the pack gives for it (G.of with its article). */
const uCache=new Map(),unitWords=id=>uCache.get(id)||uCache.set(id,unitW(id)).get(id),unitW=id=>((G.units||{})[id]||'').split(';').map(x=>x.match(/^([mfn]):([^=]+)=(.+)$/)).filter(Boolean).map(([,g,w,m])=>{
  let r=null;try{r=G.of((G.cats.find(c=>c.g===g)||{}).de+' '+w)}catch(e){}return[w,g,m,r&&r[1]===g?r[2]:'']});
D.genusUnitWords=unitWords;
/* opens the exercise on the unit's words: id is the course unit (a1-3), n its number, done(score) is told the result */
D.genusUnit=(id,n,done,inside)=>{const list=unitWords(id);if(!list.length)return false;nextUnit={id,list,n,done,title:`كلمات الوحدة ${n}: ما جنسها؟`};
  if(inside){D.genusTab&&D.genusTab('play');D.genusShow();return true}
  if(D.genusOpen)D.genusOpen('play');else D.show('genus');return true};
async function go(){const my=++run,wait=prepare();if(wait){$('#gn-area').replaceChildren(h('div',{class:'typing',text:'لحظة من فضلكِ…'}));await wait}if(my===run)round(pick(lvl))}
function round(list,kept){
  const area=$('#gn-area'),my=++run,queue=kept?kept.queue:[...list],wrong=kept?kept.wrong:[],n=list.length;let done=kept?kept.done:0,seen=kept?kept.seen:0,now=null;
  const pos=h('p',{class:'why qpos','aria-live':'polite'}),src=h('span',{class:'badge'}),bar=h('i'),box=h('div',{class:'gn-box'});
  const uid=unit&&unit.id,where={k:'genus',kind:'genus',once:true,title:unit?unit.title:'جنس الكلمة',d:{}},
    brk=D.rest.btn({where,n:()=>seen,of:n,save:()=>({list,done,wrong:wrong.map(x=>list.indexOf(x)),queue:(now?[now,...queue]:queue).map(x=>list.indexOf(x)),seen:now&&!wrong.includes(now)?seen-1:seen,unit:uid||null,un:unit&&unit.n,lvl})});
  area.replaceChildren(h('div',{class:'gn-top'},pos,src,brk),h('div',{class:'bar gn-bar'},bar),box);
  D.activityStart&&D.activityStart('genus','جنس الكلمة');
  const next=()=>{if(my!==run)return;bar.style.width=done/n*100+'%';if(!queue.length)return end();ask(now=queue.shift())};
  const ask=x=>{
    const[w,g,m,why,mine]=x,again=wrong.includes(x);if(!again)seen++;
    pos.textContent=again?'مرة أخرى: كلمة أخطأتِ فيها':`الكلمة ${seen} من ${n}`;src.textContent=mine?'من كلماتكِ':unit?`من الوحدة ${unit.n}`:'من قائمة المستوى';src.classList.toggle('m',!!mine);
    const word=de('p',w,'gn-word'),extra=h('div',{class:'gn-extra'});
    const card=h('div',{class:'gn-card'},word,h('p',{class:'gn-mean',text:m}),extra);
    const opts=h('div',{class:'gn-opts',role:'group','aria-label':'ما جنس هذه الكلمة؟'},G.cats.map(c=>{
      const b=h('button',{type:'button',class:'opt gn-opt gn-'+c.g,onclick:()=>answer(c.g,b)},de('b',c.de),h('span',{text:c.ar}));return b}));
    const btn=k=>opts.children[G.cats.findIndex(c=>c.g===k)];
    let answered=false;
    const answer=(k,b)=>{if(answered||my!==run)return;answered=true;const right=k===g;
      card.classList.add('gn-'+g);word.textContent=G.show(w,g);
      const rule=why||(!right&&G.none);
      extra.append(...[rule?h('p',{class:'gn-why'},right?null:h('b',{text:'القاعدة: '}),h('span',{text:rule})):null,why&&D.genusSure?D.genusSure(sureOf(w,g,why)):null,D.sayBtn(G.show(w,g))].filter(Boolean));
      b.classList.add(right?'right':'wrong');
      now=null;if(!again){note(w,right);D.medals&&D.medals.genus(right);wrongList()}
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
    pos.textContent='';src.remove();brk.remove();
    box.replaceChildren(h('div',{class:'result'},h('div',{class:'big de',text:score+'%'}),h('p',{class:'why',text:`${ok} من ${n} صحيحة`}),D.medals&&D.medals.won(),
      wrong.length?h('p',{class:'gn-rep',text:'كلمات تحتاج إلى تكرار:'}):null,
      wrong.length?h('div',{class:'gn-list'},wrong.map(row)):null,
      unit?h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:'عودي إلى مساري',onclick:()=>D.show('path')}),h('button',{class:'btn ghost',type:'button',text:'أعيدي التمرين',onclick:()=>round(shuffle(unit.list))}))
        :h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:'جولة جديدة',onclick:go}))));
    if(unit&&unit.done)unit.done(score);
  };
  next();
}
D.rest.kind('genus',d=>{const L=d.list,at=xs=>xs.map(i=>L[i]).filter(Boolean),kept={queue:at(d.queue),wrong:at(d.wrong),done:d.done,seen:d.seen};
  if(d.unit&&D.genusUnitGo&&D.genusUnitGo(d.unit))setTimeout(()=>{if(unit)round(L,kept)},0);
  else{if(D.genusOpen)D.genusOpen('play');else D.show('genus');setTimeout(()=>round(L,kept),0)}});
const sel=$('#gn-level');
sel.replaceChildren(...LV.map(l=>h('option',{value:l,text:l})));
sel.addEventListener('change',()=>{lvl=sel.value;D.savePrefs({genusLvl:lvl});go()});
/* a step of the path gives the exercise back (js/over.js) */
D.genusStop=()=>{run++;unit=null;$('#gn-area').replaceChildren()};
D.genusShow=()=>{if(D.genusCourse&&D.genusCourse())return;
  unit=nextUnit;nextUnit=null;$('#v-genus').classList.toggle('gn-unit',!!unit);
  if(unit){$('#gn-utitle').textContent=unit.title;rules();wrongList();run++;round(shuffle(unit.list));return}
  const p=D.S.prefs.genusLvl||D.P().level;lvl=LV.includes(p)?p:LV[0];sel.value=lvl;rules();wrongList();
  if(nextWrong){nextWrong=false;const xs=mistakes();if(xs.length){run++;round(shuffle(xs.slice(0,ROUND)));return}}go()};
/* «أراجع» (memory.js): the words whose gender she got wrong, and a round of only those */
let wc=null;D.genusWrong=()=>{const k=JSON.stringify(st())+'|'+D.S.words.size;if(!wc||wc.k!==k)wc={k,v:mistakes()};return wc.v};
D.genusWrongGo=()=>{if(!mistakes().length)return false;nextWrong=true;if(document.body.dataset.hub==='review')D.hubOnce='review';if(D.genusOpen)D.genusOpen('play');else D.show('genus');return true};
})();
