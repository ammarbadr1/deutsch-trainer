/* verbs.js — «الأفعال»: irregular and separable verbs (Ammar, 2026-12-24). Two parts: the forms of irregular verbs, and the place of the
   separable part in the sentence. A question is a choice first, then written; a tap on the right place puts the separable part there.
   A question answered wrong comes back at the end of the round. Below: her mistakes, the rules and the whole list.
   Everything comes from the pack (LANG.VERBS, pack/verbs.js, docs/engine.md): no request to anyone. dt_verbs_v1 = key → right in a row, 0 a mistake. */
(()=>{
'use strict';
const V=LANG.VERBS,D=window.DT;
if(!V)return;
const{$,h,de,store}=D,K='dt_verbs_v1',ROUND=12;
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const st=()=>store.get(K,{}),times=k=>st()[k]||0;
const note=(k,right)=>{const s=st();s[k]=right?Math.min((s[k]||0)+1,9):0;store.set(K,s);D.medals&&D.medals.check()};
const known=(set,lv)=>{const xs=set.verbs(lv);return[xs.filter(x=>x.need.every(([k,n])=>times(k)>=n)).length,xs.length]};
let set=V.sets[0],lvl='',mode='',run=0;
/* her mistakes first, then what was right once, then new verbs; each verb at most once in a round while there are others */
function pick(){
  const s=st(),rank=k=>s[k]===0?0:s[k]===1?1:s[k]===undefined?2:3+s[k],need=new Map(set.verbs(lvl).flatMap(v=>v.need));
  const pool=shuffle(set.keys(lvl,mode)).map(k=>[k,times(k)>=(need.get(k)||2)?9:rank(k)]).sort((a,b)=>a[1]-b[1]).map(x=>x[0]);
  const old=pool.filter(k=>s[k]===1).slice(ROUND/2),list=[],used=new Set(),take=(ks,twice)=>{for(const k of ks){const w=k.split('|')[0];if(list.length>=ROUND||list.includes(k)||(!twice&&used.has(w)))continue;used.add(w);list.push(k)}};
  take(pool.filter(k=>!old.includes(k)&&times(k)<(need.get(k)||2)));take(old);take(pool);take(pool,true);
  return shuffle(list).map(task);
}
const task=k=>V.task(k,times(k));
const mistakes=()=>{const s=st(),mine=new Set(set.keys(V.levels.at(-1),''));return Object.keys(s).filter(k=>s[k]===0&&V.has(k)&&mine.has(k)).reverse()};

/* ---------- one round ---------- */
function round(list,kept){
  const area=$('#vb-area'),my=++run,at=xs=>xs.map(i=>list[i]).filter(Boolean),queue=kept?at(kept.queue):[...list],wrong=kept?at(kept.wrong):[],n=list.length;let done=kept?kept.done:0,seen=kept?kept.seen:0,now=null;
  const pos=h('p',{class:'why qpos','aria-live':'polite'}),bar=h('i'),hold=h('div',{class:'gn-box'}),cells=[],idx=xs=>xs.map(x=>list.indexOf(x)),sid=set.id;
  const brk=D.rest.btn({where:{k:'verbs',kind:'verbs',once:true,title:set.head,d:{}},n:()=>seen,of:n,
    save:()=>({list,done,set:sid,lvl,mode,wrong:idx(wrong),queue:idx(now?[now,...queue]:queue),seen:now&&!wrong.includes(now)?seen-1:seen})});
  area.replaceChildren(h('div',{class:'gn-top'},pos,brk),h('div',{class:'bar gn-bar'},bar),hold);
  D.activityStart&&D.activityStart('verbs',set.head);
  const next=()=>{if(my!==run)return;bar.style.width=done/n*100+'%';if(!queue.length)return end();ask(now=queue.shift())};
  const ask=x=>{
    const again=wrong.includes(x);if(!again)seen++;
    pos.textContent=again?'مرة أخرى: سؤال أخطأتِ فيه':`السؤال ${seen} من ${n}`;
    /* «السابق» shows the answered ones again, to read only (D.prevNav, js/flow.js) */
    const box=h('div',{class:'vb-cell'}),label=pos.textContent;cells.push(box);
    const nav=D.prevNav({boxes:()=>cells,cur:()=>cells.length-1,done:k=>k<cells.length-1,ended:()=>false,setPos:(k,peek)=>{pos.textContent=peek?`السؤال ${k+1}`:label}});
    hold.replaceChildren(nav.el,...cells);nav.render();
    const extra=h('div',{class:'vb-extra'}),card=h('div',{class:'vb-card'},h('p',{class:'vb-verb'},de('b',x.verb),h('span',{text:x.ar})),h('h3',{class:'vb-ask',text:x.ask}));
    let answered=false,fix=null;
    /* after the answer: the forms, the whole sentence with its meaning, and the reason. They stand below, so that the options stay where they were */
    const finish=(right,el,lock)=>{if(answered||my!==run)return;answered=true;now=null;
      if(!again){note(x.k,right);paint()}
      const a=x.after;if(!right&&x.right)card.append(h('p',{class:'vb-right'},h('span',{text:'الصحيح: '}),de('b',x.right)));
      extra.append(...[a.forms?de('p',a.forms,'vb-forms'):null,
        h('div',{class:'vb-full'},de('p',a.de),D.sayBtn(a.de)),a.ar&&(x.lines||!x.sentAr)?h('p',{class:'vb-ar',text:a.ar}):null,a.why?h('p',{class:'vb-why',text:a.why}):null].filter(Boolean));
      box.append(extra);D.applyGender&&D.applyGender();
      if(right){done++;lock();D.autoNext(hold,next,{delay:2600})}
      else{if(!again)wrong.push(x);queue.push(x);fix(()=>{lock();D.autoNext(hold,next,{delay:900})})}
    };
    const gap=h('span',{class:'gn-gap',text:' '}),withGap=s=>{const i=s.indexOf('___');return i<0?[s]:[s.slice(0,i),gap,s.slice(i+3)]};
    let first=null;
    if(x.kind==='slot'){
      const line=h('p',{class:'de vb-line',dir:'ltr',lang:LANG.code}),spots=[];
      x.words.forEach((w,i)=>{if(i>x.verbAt)spot(i);line.append(h('span',{class:i===x.verbAt?'vb-v':'',text:w}))});spot(x.words.length);line.append(h('span',{text:x.end}));
      function spot(i){const b=h('button',{type:'button',class:'opt vb-slot','aria-label':`المكان ${spots.length+1}`,onclick:()=>{if(answered)return;const ok=i===x.at;b.classList.add(ok?'right':'wrong');if(ok)fill(b);finish(ok,b,lock)}},h('span',{'aria-hidden':'true',text:'+'}));b.dataset.i=i;spots.push(b);line.append(b)}
      const fill=b=>{b.replaceChildren(h('b',{text:x.part}));b.setAttribute('aria-label',x.part)},lock=()=>spots.forEach(b=>{b.disabled=true;if(!b.classList.contains('right'))b.classList.add('off')});
      const good=()=>spots.find(b=>+b.dataset.i===x.at);
      fix=then=>D.fixChoice(line,good(),()=>{fill(good());then()},{prompt:'اضغطي على المكان الصحيح للمتابعة'});
      card.append(line,h('p',{class:'vb-ar',text:x.sentAr}));box.replaceChildren(card);first=null;
    }else{
      if(x.lines)card.append(h('div',{class:'vb-lines',dir:'ltr'},x.lines.map(([l,t])=>h('p',{class:'de',lang:LANG.code},h('small',{text:l}),h('span',{},withGap(t))))));
      if(x.sent)card.append(h('p',{class:'de vb-sent',dir:'ltr',lang:LANG.code},withGap(x.sent)),h('p',{class:'vb-ar',text:x.sentAr}));
      const show=t=>{gap.textContent=t;gap.classList.add('right')};
      if(x.kind==='choose'){
        const opts=h('div',{class:'vb-opts',role:'group','aria-label':x.ask},x.opts.map(o=>{const b=h('button',{type:'button',class:'opt de',lang:LANG.code,dir:'ltr',text:o,onclick:()=>{if(answered)return;const ok=o===x.right;b.classList.add(ok?'right':'wrong');if(ok)show(o);finish(ok,b,lock)}});return b}));
        const lock=()=>[...opts.children].forEach(o=>o.disabled=true);
        fix=then=>D.fixChoice(opts,[...opts.children].find(b=>b.textContent===x.right),()=>{show(x.right);then()});
        box.replaceChildren(card,opts);first=opts.firstChild;
      }else{
        const inp=h('input',{class:'de',dir:'ltr',lang:LANG.code,type:'text',autocomplete:'off',autocorrect:'off',autocapitalize:'off',spellcheck:'false','aria-label':x.ask}),
          ok=h('button',{class:'btn',type:'submit',text:'تأكيد'}),no=h('button',{class:'btn ghost',type:'button',text:'لا أعرف',onclick:()=>send(false)}),form=h('form',{class:'answer vb-form'},inp,ok,no),lock=()=>{inp.disabled=true;ok.remove();no.remove()};
        const send=good=>{if(answered)return;lock();form.classList.add(good?'good':'shake');if(good)show(x.right);finish(good,form,()=>{})};
        form.addEventListener('submit',e=>{e.preventDefault();if(inp.value.trim())send(D.sameAnswer(inp.value,x.right))});
        fix=then=>D.fixTyped(form,v=>D.sameAnswer(v,x.right),()=>{show(x.right);then()});
        box.replaceChildren(card,form);first=inp;
      }
    }
    D.applyGender&&D.applyGender();
    if(first&&!matchMedia('(pointer:coarse)').matches)first.focus({preventScroll:true});
  };
  const end=()=>{
    const ok=n-wrong.length,score=Math.round(ok/n*100),[a,b]=known(set,lvl),won=D.medals&&D.medals.won();
    D.activityDone&&D.activityDone('verbs');D.act('verbs',n);D.gainXP(3+Math.round(score/10));D.chime('done');D.emit();
    pos.textContent='';brk.remove();
    const rows=[...new Set(wrong.map(x=>x.verb))].map(w=>V.row(w,sid)).filter(Boolean);
    hold.replaceChildren(h('div',{class:'result'},h('div',{class:'big de',text:score+'%'}),h('p',{class:'why',text:`${ok} من ${n} صحيحة`}),won,
      h('p',{class:'why',text:`الأفعال المتقنة: ${a} من ${b}`}),
      rows.length?h('p',{class:'gn-rep',text:'أفعال تحتاج إلى تكرار:'}):null,rows.length?h('div',{class:'vb-list'},rows.map(row)):null,
      h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:'جولة جديدة',onclick:()=>round(pick())}))));
    D.applyGender&&D.applyGender();
  };
  next();
}

/* ---------- below the round: progress, mistakes, rules, the list ---------- */
const row=r=>h('div',{class:'vb-row'},h('div',{},de('b',r.de),h('span',{text:r.ar}),de('p',r.forms)),D.sayBtn(r.forms.replace(/ · /g,', ')));
const part=(id,title,n,body)=>{const old=$('#'+id),d=h('details',{id,class:'vb-part'},h('summary',{},h('span',{text:title}),n===null?null:h('span',{class:'badge',text:String(n)})));
  const fill=()=>{if(d.children.length===1){d.append(...[].concat(body()).filter(Boolean));D.applyGender&&D.applyGender()}};
  d.addEventListener('toggle',()=>{if(d.open)fill()});if(old&&old.open){d.open=true;fill()}return d};
function paint(){
  const[a,b]=known(set,lvl),bad=mistakes(),verbs=[...new Set(bad.map(k=>k.split('|')[0]))];
  $('#vb-more').replaceChildren(h('div',{class:'vb-known'},h('p',{text:`الأفعال المتقنة: ${a} من ${b}`}),h('div',{class:'bar','aria-hidden':'true'},h('i',{style:`width:${b?a/b*100:0}%`})),h('p',{class:'why',text:set.hint})),
    part('vb-wrong','أفعال أخطأتِ فيها',verbs.length,()=>verbs.length?[h('div',{class:'vb-list'},verbs.slice(0,20).map(w=>V.row(w,set.id)).filter(Boolean).map(row)),
      h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:'تدرّبي على هذه الأفعال',onclick:()=>{round(shuffle(mistakes().slice(0,ROUND)).map(task));$('#v-verbs').scrollIntoView({block:'start'})}}))]
      :h('p',{class:'why',text:'لا أخطاء الآن. كل فعل تخطئين فيه يظهر هنا.'})),
    set.rules?part('vb-rules','القواعد مع مثال',null,()=>h('ul',{class:'vb-rl'},set.rules.map(([t,x])=>h('li',{},h('span',{text:t}),de('p',x))))):'',
    part('vb-all','كل الأفعال حتى مستواكِ',b,()=>V.groups(lvl,set.id).map(g=>h('section',{class:'vb-group'},h('h4',{},g.de?de('span',g.t):h('span',{text:g.t})),h('div',{class:'vb-list'},g.xs.map(w=>row(V.row(w,set.id))))))));
}

/* ---------- the screen ---------- */
const sel=$('#vb-level'),ms=$('#vb-mode'),tabs=$('#vb-tabs');
sel.replaceChildren(...V.levels.map(l=>h('option',{value:l,text:l})));
tabs.replaceChildren(...V.sets.map(s=>h('button',{class:'mini',type:'button','data-vb':s.id,text:s.t,onclick:()=>{if(s===set)return;D.quiet();open(s)}})));
function open(s,kept){
  set=s;for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.dataset.vb===set.id));
  const p=D.S.prefs.verbsLvl||D.P().level;lvl=kept&&kept.lvl||(V.levels.includes(p)?p:p>V.levels.at(-1)?V.levels.at(-1):V.levels[0]);sel.value=lvl;
  mode=set.modes?kept&&kept.mode||D.S.prefs.verbsMode||set.mode(lvl):'';ms.parentNode.hidden=!set.modes;if(set.modes){ms.replaceChildren(...set.modes.map(([v,t])=>h('option',{value:v,text:t})));ms.value=mode}
  $('#vb-title').textContent=set.head;paint();
  if(kept)round(kept.list,kept);else round(pick());
}
sel.addEventListener('change',()=>{D.savePrefs({verbsLvl:sel.value});open(set)});
ms.addEventListener('change',()=>{D.savePrefs({verbsMode:ms.value});open(set)});
let back=null;
D.verbsShow=()=>{const k=back;back=null;open(k?V.sets.find(s=>s.id===k.set)||set:set,k)};
D.rest.kind('verbs',d=>{back=d;D.show('verbs')});
})();
