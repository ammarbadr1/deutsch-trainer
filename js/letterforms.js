/* letterforms.js — «البداية: أشكال الحروف»: for a script whose letters change their shape (Arabic). Which shape stands where, the
   letters that never join the next one, all shapes in a table, and four exercises. The content is in the pack (LANG.FORMS);
   without it there is no such lesson. Static, no Gemini request. Shown after the alphabet and before the pronouns. */
(()=>{
'use strict';
const F=LANG.FORMS,D=window.DT;
if(!F||!D.alphabetOpen)return;
const{h,de,store,toast}=D,{quiz,choices,shuffle,sayLetter}=D.abcKit;
const K='dt_forms_v1',E=[1,2,3,4];
const st=()=>store.get(K,{ex:{},done:false});
D.formsDone=()=>!!st().done;
const NOJOIN=new Set([...(F.nojoin||'')]);
const BASE=/[\u0621-\u064A]/;
/* a word as letters with their signs: [{l:'ب', t:'بَ'}, …] */
const letters=w=>{const out=[];for(const c of w)if(BASE.test(c))out.push({l:c,t:c});else if(out.length)out[out.length-1].t+=c;return out};
/* the shape of letter i: joined to the one before (p), to the one after (n) */
const shapeOf=(ls,i)=>{const p=i>0&&ls[i].l!=='ء'&&!NOJOIN.has(ls[i-1].l),n=i<ls.length-1&&ls[i+1].l!=='ء'&&!NOJOIN.has(ls[i].l);return p?n?'mid':'end':n?'start':'alone'};
const shapes=l=>NOJOIN.has(l)?{alone:l,start:l,mid:'ـ'+l,end:'ـ'+l}:{alone:l,start:l+'ـ',mid:'ـ'+l+'ـ',end:'ـ'+l};
const POS=['alone','start','mid','end'];
const lat=t=>LANG.latin?h('small',{class:'lat',dir:LANG.latinDir||'ltr','data-noi18n':'',text:LANG.latin(t)}):null;
/* the word with letter i in colour; the letters stay joined */
const mark=(w,i)=>{const ls=letters(w),j=k=>ls.slice(...k).map(x=>x.t).join('');return h('span',{class:'de lf-word',lang:'de',dir:'ltr'},j([0,i]),h('b',{class:'abc-hl',text:ls[i].t}),j([i+1]))};
const plain=w=>letters(w).map(x=>x.l).join('');
const apart=w=>letters(w).map(x=>x.l).join(' + ');
const row=(w,i,...more)=>h('div',{class:'exm'},h('div',{},mark(w[0],i),lat(w[0]),h('div',{class:'why',style:'margin:0',text:w[1]}),...more),D.sayBtn(w[0]));

function save(n,score){
  const s=st(),was=s.done;s.ex[n]=Math.max(s.ex[n]||0,score);
  s.done=was||E.every(k=>s.ex[k]!=null)&&E.reduce((a,k)=>a+s.ex[k],0)/E.length>=60;store.set(K,s);
  if(s.done&&!was){D.chime('done');D.act&&D.act('path');D.gainXP&&D.gainXP(10);toast('✓ أكملتِ «البداية: أشكال الحروف»')}
  D.emit&&D.emit();
}
/* a shape → its letter */
function ex1(box){
  const pool=F.groups.flatMap(g=>[...g.l]);
  quiz(box,1,shuffle(pool),(q,l,done)=>{
    const s=shapes(l),p=NOJOIN.has(l)?'end':shuffle(['start','mid','end'])[0],g=(LANG.CONFUSE.find(c=>c.includes(l))||[]).filter(x=>x!==l&&pool.includes(x));
    q.append(h('p',{text:F.t.whichLetter}),h('p',{class:'lf-big de',lang:'de',dir:'ltr',text:s[p]}));
    choices(q,shuffle([l,...[...shuffle(g),...shuffle(pool.filter(x=>x!==l&&!g.includes(x)))].slice(0,3)]),l,done,()=>sayLetter(l));
  },{round:10,id:x=>x,save,run:'forms'});
}
/* the coloured letter → which shape it has */
function ex2(box){
  quiz(box,2,shuffle(F.which),(q,[w,i],done)=>{
    const p=shapeOf(letters(w),i);
    q.append(h('p',{text:F.t.whichShape}),h('p',{class:'lf-big'},mark(w,i)));
    choices(q,POS.map(k=>F.pos[k][0]),F.pos[p][0],done,()=>q.append(h('p',{class:'why',text:F.pos[p][1]})),{text:true});
  },{save});
}
/* letters → the word written correctly */
function ex3(box){
  quiz(box,3,shuffle(F.join),(q,w,done)=>{
    const ls=letters(w[0]).map(x=>x.l),right=ls.join(''),SEP='\u200c',cut=i=>ls.slice(0,i).join('')+SEP+ls.slice(i).join('');
    /* wrong ways to write it: a join left out, or all letters apart. The words have at least two joins */
    const joints=ls.map((l,i)=>i).filter(i=>i&&!NOJOIN.has(ls[i-1])),wrong=[...shuffle(joints).slice(0,2).map(cut),ls.join(SEP)];
    q.append(h('p',{text:F.t.joinThem}),h('p',{class:'lf-big de',lang:'de',dir:'ltr',text:apart(w[0])}));
    choices(q,shuffle([right,...wrong]),right,done,()=>{q.append(h('p',{class:'why',text:w[1]}));D.speak(w[0],{rate:.8})});
  },{save});
}
/* letters → type the word; the keyboard joins them by itself */
function ex4(box){
  quiz(box,4,shuffle(F.type).slice(0,6),(q,w,done)=>{
    const ok=v=>D.norm(v)===D.norm(plain(w[0]));
    const inp=h('input',{type:'text',dir:'ltr',lang:'de',autocomplete:'off',spellcheck:'false','aria-label':F.t.typeIt});
    const b=h('button',{class:'btn abc-check',type:'button',text:'تحقّقي',onclick:()=>{const v=inp.value.trim();if(b.disabled||!v)return;b.disabled=inp.disabled=true;const r=ok(v);
      q.append(h('p',{class:'why'},de('b',w[0]),' = '+w[1]));D.speak(w[0],{rate:.8});done(r,then=>D.fixTyped(q.lastElementChild,ok,then))}});
    inp.addEventListener('keydown',e=>{if(e.key==='Enter')b.click()});
    q.append(h('p',{text:F.t.typeIt}),h('p',{class:'lf-big de',lang:'de',dir:'ltr',text:apart(w[0])}),inp,b);setTimeout(()=>inp.focus({preventScroll:true}),30);
  },{save,again:()=>ex4(box)});
}

/* the other kind of lesson (LANG.FORMS.hand: a handwriting font): a script whose letters stand apart, with end forms and handwriting
   that differs from print (Hebrew). Same place in the path, same saved progress */
const hand=(tag,t,cls='')=>h(tag,{class:('de lf-hand '+cls).trim(),lang:'de',dir:'ltr',style:`font-family:${F.hand},cursive`,text:t});
const bare=w=>D.norm(w);
function hx1(box){ // handwritten letter → the same letter in print
  const pool=F.letters;
  quiz(box,1,shuffle(pool),(q,l,done)=>{
    const g=(LANG.CONFUSE.find(c=>c.includes(l))||[]).filter(x=>x!==l&&pool.includes(x));
    q.append(h('p',{text:F.t.whichLetter}),hand('p',l,'lf-big'));
    choices(q,shuffle([l,...[...shuffle(g),...shuffle(pool.filter(x=>x!==l&&!g.includes(x)))].slice(0,3)]),l,done,()=>sayLetter(l));
  },{round:9,id:x=>x,save,run:'forms'});
}
function hx2(box){ // handwritten word → print
  quiz(box,2,shuffle(F.words).slice(0,8),(q,w,done)=>{
    q.append(h('p',{text:F.t.whichWord}),hand('p',bare(w[0]),'lf-big'));
    choices(q,shuffle([w[0],...shuffle(F.words.filter(x=>x!==w)).slice(0,3).map(x=>x[0])]),w[0],done,()=>{q.append(h('p',{class:'why',text:w[1]}));D.speak(w[0],{rate:.8})});
  },{save,again:()=>hx2(box)});
}
function hx3(box){ // the letter that is missing at the end
  const all=F.finals.map(x=>x[1]);
  quiz(box,3,shuffle(F.ends),(q,w,done)=>{
    q.append(h('p',{text:F.t.whichEnd}),h('p',{class:'lf-big de',lang:'de',dir:'ltr',text:w[0]+'_'}),h('p',{class:'why',text:w[2]}));
    const other=F.finals.find(x=>x[1]===w[1])[0];
    choices(q,shuffle([w[1],other,...shuffle(all.filter(x=>x!==w[1])).slice(0,2)]),w[1],done,()=>q.append(h('p',{},de('b',w[0]+w[1]))));
  },{save});
}
function hx4(box){ // read the handwriting, type the word
  quiz(box,4,shuffle(F.words).slice(0,6),(q,w,done)=>{
    const ok=v=>D.norm(v)===bare(w[0]);
    const inp=h('input',{type:'text',dir:'ltr',lang:'de',autocomplete:'off',spellcheck:'false','aria-label':F.t.typeIt});
    const b=h('button',{class:'btn abc-check',type:'button',text:'تحقّقي',onclick:()=>{const v=inp.value.trim();if(b.disabled||!v)return;b.disabled=inp.disabled=true;const r=ok(v);
      q.append(h('p',{class:'why'},de('b',w[0]),' = '+w[1]));D.speak(w[0],{rate:.8});done(r,then=>D.fixTyped(q.lastElementChild,ok,then))}});
    inp.addEventListener('keydown',e=>{if(e.key==='Enter')b.click()});
    q.append(h('p',{text:F.t.typeIt}),hand('p',bare(w[0]),'lf-big'),inp,b);setTimeout(()=>inp.focus({preventScroll:true}),30);
  },{save,again:()=>hx4(box)});
}
const handPage=(area,back)=>{
  const s=st(),box=h('div',{class:'abc-ex'});
  const exBtn=(n,t)=>h('button',{class:'btn'+(s.ex[n]!=null?' ghost':''),type:'button','data-ex':String(n),text:t+(s.ex[n]!=null?` ✓ ${s.ex[n]}%`:''),onclick:()=>[null,hx1,hx2,hx3,hx4][n](box)});
  area.replaceChildren(h('div',{class:'abc lesson'},
    back?h('button',{class:'mini',type:'button',text:back.text||'رجوع',onclick:back.fn}):null,
    h('h2',{text:'البداية: أشكال الحروف'}),h('p',{text:F.intro}),
    h('h3',{text:F.t.finals}),
    h('div',{class:'examples'},F.finals.map(([a,z,w,m])=>h('div',{class:'exm'},h('div',{},h('p',{class:'lf-big de',lang:'de',dir:'ltr',style:'margin:0',text:a+' ← '+z}),h('p',{style:'margin:0'},de('b',w),' ',lat(w)),h('div',{class:'why',style:'margin:0',text:m})),D.sayBtn(w)))),
    h('h3',{text:F.t.hand}),h('p',{class:'hint',text:F.t.tap}),
    h('div',{class:'abc-grid'},F.letters.map(l=>h('button',{type:'button',class:'abc-l lf-pair',onclick:()=>sayLetter(l)},h('span',{class:'abc-big de',text:l}),hand('span',l,'abc-big')))),
    h('h3',{text:F.t.words}),
    h('div',{class:'examples'},F.words.slice(0,6).map(([w,m])=>h('div',{class:'exm'},h('div',{},h('p',{class:'lf-both'},de('b',w),hand('span',bare(w))),lat(w),h('div',{class:'why',style:'margin:0',text:m})),D.sayBtn(w)))),
    h('h3',{text:F.t.special}),h('ul',{class:'rules'},F.special.map(t=>h('li',{text:t}))),
    h('h3',{text:'تمارين'}),
    h('div',{class:'acts'},exBtn(1,F.t.ex1),exBtn(2,F.t.ex2),exBtn(3,F.t.ex3),exBtn(4,F.t.ex4)),box));
  area.scrollIntoView&&area.scrollIntoView({block:'start'});
};

D.formsOpen=(area,{back}={})=>{
  D.activityStart&&D.activityStart(area.closest('section')&&area.closest('section').id.replace('v-',''),'أشكال الحروف');
  if(F.hand)return handPage(area,back);
  const s=st(),box=h('div',{class:'abc-ex'});
  const exBtn=(n,t)=>h('button',{class:'btn'+(s.ex[n]!=null?' ghost':''),type:'button','data-ex':String(n),text:t+(s.ex[n]!=null?` ✓ ${s.ex[n]}%`:''),onclick:()=>[null,ex1,ex2,ex3,ex4][n](box)});
  const cell=(l,t)=>h('td',{class:'lf-td'},h('button',{type:'button',class:'lf-cell de',lang:'de',dir:'ltr','aria-label':t,text:t,onclick:()=>sayLetter(l)}));
  area.replaceChildren(h('div',{class:'abc lesson'},
    back?h('button',{class:'mini',type:'button',text:back.text||'رجوع',onclick:back.fn}):null,
    h('h2',{text:'البداية: أشكال الحروف'}),h('p',{text:F.intro}),
    h('h3',{text:F.t.when}),
    h('div',{class:'examples'},F.show.map(([w,m,i])=>{const p=shapeOf(letters(w),i);return row([w,m],i,h('p',{class:'lf-pos'},h('b',{text:F.pos[p][0]+': '}),h('span',{text:F.pos[p][1]})))})),
    h('h3',{text:F.t.decide}),h('ol',{class:'rules'},F.steps.map(t=>h('li',{text:t}))),
    h('h3',{text:F.t.six}),h('p',{class:'lf-big de',lang:'de',dir:'ltr',text:F.sixShown}),h('p',{text:F.sixText}),
    h('div',{class:'examples'},F.sixWords.map(w=>row(w,w[2]))),
    h('h3',{text:F.t.all}),h('p',{class:'hint',text:F.t.tap}),
    F.groups.map(g=>h('div',{class:'lf-group'},h('p',{class:'why',text:g.note}),h('div',{class:'gtable-wrap'},h('table',{class:'gtable lf-table'},
      h('thead',{},h('tr',{},POS.map(k=>h('th',{text:F.pos[k][0]})))),
      h('tbody',{},[...g.l].map(l=>{const x=shapes(l);return h('tr',{},POS.map(k=>cell(l,x[k])))})))))),
    h('h3',{text:F.t.special}),h('ul',{class:'rules'},F.special.map(t=>h('li',{text:t}))),
    h('h3',{text:'تمارين'}),
    h('div',{class:'acts'},exBtn(2,F.t.ex2),exBtn(1,F.t.ex1),exBtn(3,F.t.ex3),exBtn(4,F.t.ex4)),box));
  area.scrollIntoView&&area.scrollIntoView({block:'start'});
};
})();
