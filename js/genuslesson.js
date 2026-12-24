/* genuslesson.js — «القواعد المتقدّمة»: the second part of «جنس الكلمة» (Ammar, 2026-12-22). Short lessons made of rule cards and
   exercises in turn: find the rule before it is shown, sort words, find the odd one out, correct a mistake, fill a gap. Every rule says how
   sure it is, every wrong answer says why it is wrong. An exercise answered wrong comes back at the end of its lesson.
   Also here: the badge that says how sure a rule is (D.genusSure), used by genus.js and in the dictionary (D.genusHint).
   Everything comes from the pack (LANG.GENUS.course, docs/engine.md); no request to anyone. */
(()=>{
'use strict';
const G=LANG.GENUS,D=window.DT;
if(!G)return;
const{$,h,de,store}=D,K='dt_genus_course_v1';
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const SURE={4:'شبه قطعية',3:'قوية الاحتمال',2:'احتمال محدود',1:'لا تصلح للتعميم'};
D.genusSure=n=>SURE[n]?h('p',{class:'gn-sure s'+n},h('i',{class:'gn-dots','aria-hidden':'true'},[1,2,3,4].map(i=>h('i',{class:i<=n?'on':''}))),h('span',{text:'موثوقية القاعدة: '}),h('b',{text:SURE[n]})):null;
/* the dictionary: «der Tisch» → why this gender, or null when no rule helps */
D.genusHint=head=>{if(!G.hint||!G.of)return null;let r=null;try{r=G.of(head,{})}catch{}if(!r)return null;const x=G.hint(r[0],r[1]);
  return x?h('div',{class:'gn-hint gn-'+r[1]},h('p',{},h('b',{text:'جنس الكلمة: '}),h('span',{text:x.t})),D.genusSure(x.sure)):null};
const C=G.course;
if(!C)return;
const box=$('#gn-course'),play=$('#gn-play'),tabs=$('#gn-tabs');
const st=()=>store.get(K,{});
let tab='play',open=null,run=0;
tabs.hidden=false;
const paintTabs=()=>{tabs.hidden=!!open;for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.dataset.gn===tab));play.hidden=tab!=='play';box.hidden=tab!=='course'};
tabs.addEventListener('click',e=>{const b=e.target.closest('[data-gn]');if(!b||b.dataset.gn===tab)return;D.quiet();tab=b.dataset.gn;D.genusShow()});
// Opens the section on one of its tabs: 'play' or 'course'.
D.genusTab=t=>{D.quiet();if(t!=='course'&&open){run++;open=null}tab=t};
D.genusOpen=t=>{D.genusTab(t);D.show('genus')};
/* true: the lessons are on the screen and genus.js has nothing to do */
D.genusCourse=()=>{paintTabs();if(tab!=='course')return false;if(!open)home();return true};
D.inner.genus=()=>open?{fn:()=>{run++;open=null;D.activityDone&&D.activityDone('genus');paintTabs();home()}}:null;

/* ---------- the list of lessons and all rules by how sure they are ---------- */
function home(){
  const s=st(),nx=C.find(c=>!(s[c.id]||{}).done);
  box.replaceChildren(h('h2',{class:'h2',text:'قواعد متقدّمة لجنس الكلمة'}),
    h('p',{class:'why',text:'دروس قصيرة تكمل القواعد الأساسية. كل قاعدة معها درجة موثوقيتها واستثناءاتها، فتعرفين متى تثقين بها.'}),
    h('div',{class:'gn-lessons'},C.map(c=>{const p=s[c.id]||{},n=c.steps.filter(x=>x.k==='rule').length;
      return h('button',{type:'button',class:'gn-lesson'+(c===nx?' next':''),onclick:()=>lesson(c)},h('span',{class:'badge',dir:'ltr',text:c.lv}),h('b',{text:c.t}),h('span',{class:'gn-ld',text:c.d}),
        h('small',{text:p.done?`أنهيتِه، النتيجة ${p.best}%`:p.at?`توقفتِ عند الخطوة ${p.at+1} من ${c.steps.length}`:`القواعد: ${n} · الخطوات: ${c.steps.length}`}))})),
    reference());
  D.applyGender&&D.applyGender();
}
function reference(){
  const all=C.flatMap(c=>c.steps.filter(x=>x.k==='rule'));
  return h('div',{class:'gn-ref'},h('h3',{text:'مرجع القواعد حسب الموثوقية'}),
    [4,3,2,1].map(n=>{const rs=all.filter(r=>r.sure===n);if(!rs.length)return null;
      const d=h('details',{},h('summary',{},h('span',{text:SURE[n]}),h('span',{class:'badge',text:String(rs.length)})));
      d.addEventListener('toggle',()=>{if(d.open&&d.children.length===1){d.append(...rs.map(rule));D.applyGender&&D.applyGender()}});return d}));
}

/* ---------- a rule ---------- */
const row=([w,g,m])=>h('div',{class:'gn-row gn-'+g},de('b',G.show(w,g)),h('span',{text:m}),D.sayBtn(G.show(w,g)));
function rule(r){
  return h('article',{class:'gn-rule'},h('h3',{text:r.t}),D.genusSure(r.sure),h('p',{text:r.txt}),
    h('div',{class:'gn-list'},r.ex.map(row)),
    r.no.length?h('h4',{text:'انتبهي للاستثناءات'}):null,
    r.no.length?h('ul',{class:'gn-no'},r.no.map(([w,why,g])=>h('li',{class:g?'gn-'+g:''},de('b',w),h('span',{text:why})))):null,
    r.why?h('p',{class:'gn-note'},h('b',{text:'لماذا؟ '}),h('span',{text:r.why})):null,
    r.data?h('p',{class:'gn-note'},h('b',{text:'بالأرقام: '}),h('span',{text:r.data})):null,
    r.src?h('p',{class:'gn-src'},h('span',{text:'المصدر: '}),h('span',{text:r.src})):null);
}

D.rest.kind('genuslesson',d=>{D.genusOpen('course');const c=C.find(x=>x.id===d.id);if(c)setTimeout(()=>lesson(c),0)});
/* ---------- a lesson: its steps one after the other ---------- */
const NAME={w:'خمّني الجنس',sort:'رتّبي الكلمات حسب جنسها',q:'اختاري الجواب',odd:'الكلمة الشاذة',fix:'صحّحي الخطأ',gap:'أكملي الجملة'};
function lesson(c,from){
  const my=++run,p=st()[c.id]||{},n=c.steps.length,again=[],tasks=c.steps.filter(x=>x.k!=='rule').length;
  /* where she stopped, and what she had got wrong before that */
  let i=from??(p.done?0:Math.min(p.at||0,n-1)),bad=i?p.bad||0:0;
  open=c;paintTabs();
  const save=x=>{const s=st();s[c.id]={...s[c.id],...x};store.set(K,s)};
  const pos=h('p',{class:'why qpos','aria-live':'polite'}),bar=h('i'),area=h('div',{class:'gn-step'});
  box.replaceChildren(h('h2',{class:'h2',tabindex:'-1',text:c.t}),h('div',{class:'gn-top'},pos,h('span',{class:'badge',dir:'ltr',text:c.lv}),D.rest.btn({where:{k:'gl:'+c.id,kind:'genuslesson',title:c.t,d:{id:c.id}},n:()=>Math.min(i+1,n),of:n})),h('div',{class:'bar gn-bar'},bar),area);
  D.activityStart&&D.activityStart('genus',c.t);
  const total=()=>n+again.length;
  const next=()=>{if(my!==run)return;i++;if(i<n)save({at:i,bad});step()};
  const step=()=>{
    if(my!==run)return;
    if(i>=total())return end();
    const x=i<n?c.steps[i]:again[i-n];
    pos.textContent=i<n?`الخطوة ${i+1} من ${n}`:'مرة أخرى: تمرين أخطأتِ فيه';bar.style.width=i/total()*100+'%';
    if(x.k==='rule')area.replaceChildren(rule(x),h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:'فهمت، تابعي',onclick:next})));
    else ask(x);
    D.applyGender&&D.applyGender();
    if(i!==first)box.scrollIntoView({block:'start'});
  };
  /* one exercise. done(right, why it was wrong): the first answer counts; the explanation stays until she goes on */
  const ask=x=>{
    const q=h('div',{class:'gn-task q'},h('h3',{text:x.t||NAME[x.k]}));area.replaceChildren(q);
    let told=false,missed=false;
    const miss=()=>{if(missed)return;missed=true;if(i<n){bad++;again.push(x)}};
    const done=note=>{if(told||my!==run)return;told=true;
      const card=h('div',{class:'gn-fb'+(missed?' no':''),role:'status'},note?h('p',{},h('b',{text:'لماذا لا؟ '}),h('span',{text:note})):null,
        h('p',{},h('b',{text:'السبب: '}),h('span',{text:x.why})),
        x.more?h('div',{class:'gn-more'},h('small',{text:'مثال آخر'}),h('p',{class:'gn-ms'},de('span',x.more[0]),D.sayBtn(x.more[0])),h('p',{class:'why',text:x.more[1]})):null);
      const b=h('button',{class:'btn',type:'button',text:'التالي',onclick:next});
      q.append(card,h('div',{class:'acts'},b));D.applyGender&&D.applyGender();b.focus({preventScroll:true});card.scrollIntoView({block:'nearest'})};
    KIND[x.k](x,q,miss,done);
  };
  const end=()=>{
    const score=tasks?Math.round((tasks-Math.min(bad,tasks))/tasks*100):100,idx=C.indexOf(c),nx=C[idx+1];
    D.rest.done('gl:'+c.id);box.querySelector('.restbtn')?.remove();save({at:0,bad:0,done:true,best:Math.max(score,(st()[c.id]||{}).best||0)});
    D.activityDone&&D.activityDone('genus');D.act('genus',tasks);D.gainXP(5+Math.round(score/10));D.chime('done');D.emit();
    pos.textContent='';bar.style.width='100%';
    area.replaceChildren(h('div',{class:'result'},h('div',{class:'big de',text:score+'%'}),h('p',{class:'why',text:`${tasks-Math.min(bad,tasks)} من ${tasks} صحيحة من أول محاولة`}),
      h('p',{class:'gn-rep',text:'القواعد في هذا الدرس:'}),h('ul',{class:'gn-sum'},c.steps.filter(x=>x.k==='rule').map(r=>h('li',{},h('span',{text:r.t}),D.genusSure(r.sure)))),
      h('div',{class:'acts'},nx?h('button',{class:'btn',type:'button',text:'الدرس التالي',onclick:()=>lesson(nx)}):null,
        h('button',{class:'btn ghost',type:'button',text:'أعيدي الدرس',onclick:()=>lesson(c,0)}))));
    D.applyGender&&D.applyGender();
  };
  const first=i;step();box.scrollIntoView({block:'start'});box.querySelector('h2').focus({preventScroll:true});
}

/* ---------- the kinds of exercises ---------- */
const catBtn=(c,fn)=>h('button',{type:'button',class:'opt gn-opt gn-'+c.g,'data-g':c.g,onclick:fn},de('b',c.de),h('span',{text:c.ar}));
/* answers as text: she picks one; after a mistake only the right one stays open */
function choose(q,opts,right,miss,done,{ltr=false}={}){
  const list=h('div',{class:'gn-choices'+(ltr?' ltr':'')});
  opts.forEach(o=>{const b=h('button',{type:'button',class:'opt'+(ltr?' de':''),...(ltr?{lang:'de',dir:'ltr'}:{}),text:o.t,onclick:()=>{
    if(o===right){b.classList.add('right');[...list.children].forEach(y=>y.disabled=true);done();return}
    b.classList.add('wrong');miss();D.fixChoice(list,rb,()=>{[...list.children].forEach(y=>y.disabled=true);done(o.r)})}});if(o===right)o.b=b;list.append(b)});
  const rb=list.children[opts.indexOf(right)];q.append(list);
}
const cloze=(s,fill)=>{const[a,b]=s.split('___');return h('p',{class:'gn-sent de',lang:'de',dir:'ltr'},h('span',{text:a}),fill,h('span',{text:b}))};
const KIND={
  w(x,q,miss,done){
    const[w,g,m]=x.w,word=de('p',w,'gn-word'),card=h('div',{class:'gn-card'},word,h('p',{class:'gn-mean',text:m}));
    const opts=h('div',{class:'gn-opts',role:'group','aria-label':'ما جنس هذه الكلمة؟'});let first=true;
    const ok=()=>{card.classList.add('gn-'+g);word.textContent=G.show(w,g);[...opts.children].forEach(b=>b.disabled=true);done()};
    opts.append(...G.cats.map(c=>catBtn(c,e=>{const b=e.currentTarget,right=c.g===g;b.classList.add(right?'right':'wrong');
      if(first&&D.genusNote)D.genusNote(w,right);first=false;
      if(right)ok();else{miss();D.fixChoice(opts,opts.querySelector(`[data-g="${g}"]`),ok)}})));
    q.append(card,opts);
  },
  q(x,q,miss,done){
    if(x.ws)q.append(h('div',{class:'gn-shown'},x.ws.map(w=>de('b',w))));
    q.append(h('p',{class:'qt',text:x.q}));const o=shuffle(x.opts);choose(q,o,o.find(y=>y.ok),miss,done);
  },
  odd(x,q,miss,done){
    const odd=x.ws[x.ws.length-1],o=shuffle(x.ws).map(w=>({t:w[0],w}));
    q.append(h('p',{class:'qt',text:x.q}));
    choose(q,o,o.find(y=>y.w===odd),miss,note=>{q.querySelector('.gn-choices').replaceWith(h('div',{class:'gn-list'},x.ws.map(row)));done(note)},{ltr:true});
  },
  /* put every word under its gender: tap a word (the first is already picked), then its colour */
  sort(x,q,miss,done){
    const ws=shuffle(x.ws);let cur=0,left=ws.length;
    const chips=h('div',{class:'gn-chips',role:'group','aria-label':'الكلمات'}),bins=h('div',{class:'gn-bins'}),msg=h('p',{class:'fixhint',role:'status',text:'اختاري كلمة، ثم اضغطي على جنسها.'});
    const paint=()=>[...chips.children].forEach((b,j)=>b.setAttribute('aria-pressed',String(j===cur)));
    ws.forEach(([w,,m],j)=>chips.append(h('button',{type:'button',class:'gn-chip',onclick:()=>{cur=j;paint()}},de('b',w),h('small',{text:m}))));
    G.cats.forEach(c=>{const got=h('div',{class:'gn-got'});
      bins.append(h('div',{class:'gn-bin gn-'+c.g},catBtn(c,()=>{if(!left)return;const[w,g]=ws[cur],chip=chips.children[cur];
        if(g!==c.g){miss();msg.textContent='ليس هذا جنسها. جرّبي لوناً آخر.';chip.classList.remove('shake');void chip.offsetWidth;chip.classList.add('shake');return}
        msg.textContent='';chip.hidden=true;got.append(de('b',G.show(w,g)));left--;
        if(!left){chips.remove();msg.remove();bins.querySelectorAll('button').forEach(b=>b.disabled=true);D.chime(true);done();return}
        while(chips.children[cur].hidden)cur=(cur+1)%ws.length;paint()}),got))});
    paint();q.append(chips,msg,bins);
  },
  /* a sentence with one wrong word: find it, then choose the right form */
  fix(x,q,miss,done){
    const m=x.s.match(/^(.*?)\[([^\]]+)\](.*)$/),[wrong,right,other]=m[2].split('|');
    const toks=[...m[1].trim().split(' ').filter(Boolean).map(t=>[t]),[wrong,true],...m[3].trim().split(' ').map(t=>[t])];
    const hint=h('p',{class:'qt',text:'في الجملة كلمة خاطئة. اضغطي عليها.'});let bad;
    const sent=h('p',{class:'gn-sent de',lang:'de',dir:'ltr'},toks.flatMap(([t,x1])=>{const b=h('button',{type:'button',class:'gn-tok',text:t,onclick:()=>{
      if(!x1){miss();b.classList.add('wrong');hint.textContent='هذه الكلمة صحيحة. الخطأ في الكلمة المعلّمة.';hit();return}hit()}});if(x1)bad=b;return[b,' ']}));
    const hit=()=>{sent.querySelectorAll('button').forEach(b=>b.disabled=true);bad.classList.add('found');if(!bad.classList.contains('off'))bad.classList.add('off');
      q.append(h('p',{class:'qt',text:'ما الشكل الصحيح؟'}));const o=shuffle([right,other,wrong]).map(t=>({t}));
      choose(q,o,o.find(y=>y.t===right),miss,()=>{bad.textContent=right;bad.classList.remove('off');bad.classList.add('right');done()},{ltr:true})};
    q.append(hint,sent,h('p',{class:'why',text:x.ar}));
  },
  gap(x,q,miss,done){
    const fill=h('b',{class:'gn-gap',text:'…'}),right=x.opts.find(o=>o[0]==='+').slice(1),o=shuffle(x.opts).map(t=>({t:t.replace('+','')}));
    q.append(cloze(x.s,fill),h('p',{class:'why',text:x.ar}));
    choose(q,o,o.find(y=>y.t===right),miss,()=>{fill.textContent=right;fill.classList.add('right');done()},{ltr:true});
  }
};
})();
