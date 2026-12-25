/* gle-ui.js — the screens of the Grammar Learning Engine. Shows one step at a time and sends the answer back; decides nothing about
   learning (docs/grammar-engine.md). A view for a new kind of activity: D.gle.views[name]=(a,send,opts)=>element; send(answer) judges it.
   Arabic is written in the feminine source form; gender.js turns it masculine when needed. */
(()=>{
'use strict';
const D=window.DT;if(!D.gle)return;
const{h,de,norm}=D,{E,G}=D.gle,T=D.gle.text;
/* text of the pack in the language of the interface; [[…]] is marked. German sentences run left to right */

/* an arrow between two German words in an Arabic sentence keeps the direction of the sentence */
const rtlArrow=s=>/[\u0600-\u06FF]|←/.test(s)?s.replace(/←/g,'\u200F←\u200F'):s;
const marked=(el,s)=>{rtlArrow(String(s||'')).split(/\[\[|\]\]/).forEach((p,i)=>{if(p)el.append(i%2?h('span',{class:'gmk',text:p}):D.RTL&&!/(^| )de( |$)/.test(el.className)?h('span',{'data-noi18n':'',text:p}):p)});return el};
const tl=(tag,s,cls='')=>marked(h(tag,{class:('de '+cls).trim(),lang:'de',dir:'ltr'}),s);
/* explanations are {ar,de,…}; a plain string is a sentence of the language taught */
const tx=(tag,x,cls='')=>x&&typeof x==='object'?marked(h(tag,{class:cls,'data-noi18n':''}),['p','h3'].includes(tag)?termed(T(x)):T(x)):tl(tag,x,cls);
/* a grammar term of the taught language gets its name in her language beside it, once in a text: «Passiv (المبني للمجهول)» (report my0pnra3) */
const TERMS=Object.entries(LANG.GRAM.terms||{}).sort((a,b)=>b[0].length-a[0].length).map(([de,x])=>[de,x,new RegExp('(?<![\\p{L}\\p{N}])'+de+'(?![\\p{L}\\p{N}])(?!\\s*[(=])','u')]);
function termed(s){const l=D.lang?D.lang():'ar',held=[];if(l===LANG.code)return s;let k=0;
  for(const[de,x,re]of TERMS){const t=x[l]||x.ar;if(k>1||s.includes(t))continue;const m=re.exec(s);if(m){k++;s=s.slice(0,m.index)+`\u0001${held.length}\u0001`+s.slice(m.index+m[0].length);held.push(`${de} (${t})`)}}
  return s.replace(/\u0001(\d+)\u0001/g,(_,i)=>held[i])}

const PART={warm_up:'تذكّر سريع',prerequisite_recall:'قبل أن نبدأ',learning_need:'لماذا؟',context_introduction:'الموقف',noticing:'لاحظي',guided_discovery:'اكتشفي القاعدة',explicit_explanation:'الشرح',arabic_bridge:'مقارنة بالعربية',grammar_contrast:'قارني',guided_practice:'تدريب',cause_check:'سؤال للتأكّد',independent_practice:'تدريب مختلط',communicative_production:'اكتبي أنتِ',retrieval_practice:'هل ما زلتِ تتذكّرين؟',reflection:'النتيجة',assessment:'اختبار',review:'مراجعة'};
const STATE={unknown:'لم تُختبر بعد',uncertain:'نحتاج إلى إجابات أكثر',weak:'تحتاج إلى تقوية',recognised:'تتعرّفين عليها',understood:'تفهمينها',usable:'تستعملينها في التمارين',mastered:'ثابتة'};
const DIM={rec:'التعرّف',com:'الفهم',con:'التكوين',spo:'الاستعمال الحرّ'};

/* ---------- explanation cards ---------- */
/* the first column stands where reading begins: on the right only when the taught language and the interface are both written from right to left */
const tdir=()=>D.RTL&&D.lang()==='ar'?'rtl':'ltr';
const BLOCK={
  p:b=>tx('p',b.p),
  ex:b=>h('div',{class:'examples'},b.ex.map(x=>h('div',{class:'exm'},h('div',{},tl('div',x.de),trans(x.tr)),D.sayBtn?sayOf(plain(x.de)):null))),
  pair:b=>h('div',{class:'gle-pair'},b.pair.map(x=>h('div',{class:'gle-side'},x.icon?h('span',{class:'gle-ic','aria-hidden':'true',text:x.icon}):null,typeof x.title==='string'?tl('small',x.title):tx('small',x.title),tl('b',x.de),trans(x.tr),x.note?tx('small',x.note,'why'):null))),
  table:b=>h('div',{class:'gtable-wrap',dir:tdir()},h('table',{class:'gtable',dir:tdir()},b.table.head.some(c=>T(c))?h('thead',{},h('tr',{},b.table.head.map((c,i)=>h('th',{'data-noi18n':'',...(D.RTL&&/[\u0590-\u06FF]/.test(JSON.stringify((b.table.rows[0]||[])[i]||''))?{style:'text-align:right'}:{}),text:T(c)})))):null,h('tbody',{},b.table.rows.map(r=>h('tr',{},r.map(c=>c&&c.say?h('td',{},h('span',{class:'saycell'},tl('span',c.say),D.sayBtn?sayOf(plain(c.say)):null)):c&&c.tr?h('td',{},tl('span',c.de),trans(c.tr)):h('td',{},tx('span',c))))))))
};
/* a sentence or word with a studio recording in the course is played from there, everything else by the device voice */
const sayOf=t=>D.sayBtn(t,undefined,D.startPhrase&&D.startPhrase(t));
const plain=s=>String(s||'').replace(/\[\[|\]\]/g,'');
/* the meaning of a sentence in the language of the interface: {ar,en}, or a plain string, which is Arabic. None in the interface of the taught language */
const trans=(t,cls='')=>{const l=D.lang?D.lang():'ar',s=!t?'':typeof t==='string'?(l==='ar'?t:''):t[l]||'';return s?h('div',{class:('why gle-tr '+cls).trim(),dir:'auto','data-nog':'','data-noi18n':'',text:s}):null};
/* under the sentence of a question at once, unless the meaning would give the answer away (questions about the meaning, `late`, a test) */
const trEarly=(a,test)=>!test&&!a.late&&a.dim!=='com';
function cardView(c,{brief=false}={}){
  if(brief&&c.short)return h('div',{class:'gle-card'},tx('h3',c.title),tx('p',c.short),h('details',{class:'gle-more'},h('summary',{text:'الشرح كاملاً'}),c.blocks.map(blockView)));
  return h('div',{class:'gle-card'},tx('h3',c.title),c.blocks.map(blockView))}
const blockView=b=>{const k=Object.keys(BLOCK).find(k=>k in b);return k?BLOCK[k](b):null};

/* ---------- activities: one view per kind ----------
   view(a, send, {again}) → {el, fix(solution, then)?}; fix: she gives the right answer herself after a mistake, as everywhere in the app */
const field=(tag,x={})=>h(tag,{class:'de',dir:'ltr',lang:'de',autocomplete:'off',autocorrect:'off',autocapitalize:'off',spellcheck:'false','aria-label':'الإجابة',...x});
const answerForm=(input,send,label='تحقّقي')=>{const b=h('button',{class:'btn',type:'submit',text:label});const f=h('form',{class:'answer gle-answer',onsubmit:e=>{e.preventDefault();e.stopPropagation();if(b.disabled||!input.value.trim())return;send(input.value.trim(),()=>{b.remove();input.disabled=true})}},input,b);return f};
const situation=a=>a.situation?h('p',{class:'gle-sit'},h('span',{'aria-hidden':'true',text:'💬 '}),tx('span',a.situation)):null;
const prompt=a=>a.prompt?h('div',{class:'gle-src',dir:D.RTL?'rtl':'ltr'},String(a.prompt).split('\n').map((l,i,all)=>h('div',{},tl('span',l,'gap1'),a.cue&&i===all.length-1?[' ',tl('span',`(${a.cue})`,'cue')]:null))):null;
const typedFix=a=>(then,box)=>D.fixTyped(box,v=>[a.correct_answer,...(a.accepted_answers||[])].some(x=>norm(x)===norm(v)),then);
const choices=(a,send)=>{const order=D.shuffle(a.options.map((_,i)=>i)),bs=new Map(),ob=h('div',{class:'opts2'});
  for(const i of order){const b=h('button',{type:'button',class:'opt'},tx('span',a.options[i]));b.onclick=()=>{if(ob.dataset.done)return;ob.dataset.done='1';send(i,ok=>{b.classList.add(ok?'right':'wrong');if(ok)for(const x of bs.values())x.disabled=true})};bs.set(i,b);ob.append(b)}
  return{el:h('div',{},situation(a),prompt(a),ob),fix:then=>D.fixChoice(ob,bs.get(a.correct_answer),()=>{for(const x of bs.values())x.disabled=true;then()})}};
const sentence=(a,send,{value='',rows=2}={})=>{const i=field('textarea',{rows});i.value=value;i.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();i.closest('form').requestSubmit()}});return answerForm(i,send)};
const views=D.gle.views={
  multiple_choice:choices,context_selection:choices,
  fill_blank:(a,send)=>({el:h('div',{},situation(a),prompt(a),answerForm(field('input',{type:'text'}),send)),fix:typedFix(a)}),
  sentence_transformation:(a,send)=>({el:h('div',{},situation(a),tl('p',a.source,'gle-src'),a.cue?tl('p',`(${a.cue})`,'cue'):null,sentence(a,send))}),
  error_correction:(a,send)=>({el:h('div',{},situation(a),tl('p',a.source,'gle-src'),sentence(a,send,{value:a.source}))}),
  guided_production:(a,send)=>({el:h('div',{},situation(a),prompt(a),sentence(a,send))}),
  /* words to tap; a tap on a chosen word puts it back */
  sentence_ordering:(a,send)=>{const pick=[],pool=h('div',{class:'gle-words'}),line=h('div',{class:'gle-line de',dir:'ltr',lang:'de','aria-live':'polite'}),ok=h('button',{class:'btn',type:'button',text:'تحقّقي',disabled:true});let done=false;
    const draw=()=>{line.replaceChildren(...pick.map(i=>word(i,true)));pool.replaceChildren(...a.tokens.map((_,i)=>i).filter(i=>!pick.includes(i)).map(i=>word(i,false)));ok.disabled=done||pick.length<a.tokens.length};
    const word=(i,on)=>h('button',{type:'button',class:'gle-w de',lang:'de',text:a.tokens[i],disabled:done,onclick:()=>{if(on)pick.splice(pick.indexOf(i),1);else pick.push(i);draw()}});
    ok.onclick=()=>send(pick.map(i=>a.tokens[i]),()=>{done=true;draw();ok.remove()});draw();return{el:h('div',{},situation(a),line,pool,ok)}},
  matching:(a,send)=>{const order=D.shuffle(a.pairs.map((_,i)=>i)),v=a.pairs.map(()=>-1),ok=h('button',{class:'btn',type:'button',text:'تحقّقي',disabled:true});
    const rows=a.pairs.map((p,i)=>{const s=h('select',{'aria-label':'اختاري المعنى',onchange:()=>{v[i]=+s.value;ok.disabled=v.includes(-1)}},h('option',{value:'-1',text:'اختاري…'}),order.map(j=>h('option',{value:String(j),'data-noi18n':'',text:T(a.pairs[j][1])})));return h('div',{class:'gle-match'},tx('b',a.pairs[i][0]),s)});
    ok.onclick=()=>send(v.slice(),(good,res)=>{ok.remove();rows.forEach((r,i)=>{r.querySelector('select').disabled=true;const bad=(res.wrong||[]).includes(i);r.classList.add(bad?'wrong':'right');if(bad)r.append(tx('small',a.pairs[i][1]))})});return{el:h('div',{},situation(a),rows,ok)}},
  free_production:(a,send)=>{const i=field('textarea',{rows:5});return{el:h('div',{},situation(a),a.words?h('p',{class:'gle-hintwords'},h('span',{class:'why',text:'كلمات قد تفيدكِ: '}),tl('span',a.words.join(window.LANG.code==='ar'?'، ':', '))):null,answerForm(i,send,'أرسلي'))}}
};

/* ---------- feedback: what is seen, what was right, the rule, why, an example. A cause is offered as «perhaps», until a question confirms it ---------- */
function feedbackView(r,a,test){
  const f=r.feedback,box=h('div',{class:'verdict gle-fb '+(r.ok?'ok':'no')}),mean=()=>trEarly(a,test)?null:trans(a.tr);
  if(a.activity_type==='free_production')return freeView(r,a,box);
  if(r.ok){box.append(...[h('h4',{text:'صحيح!'}),tx('p',f.explanation),mean()].filter(Boolean));return box}
  box.append(h('h4',{text:'ليس بعد'}));
  if(f.parts)box.append(h('p',{class:'de gle-diff',lang:'de',dir:'ltr'},f.parts.flatMap(p=>[p.ok?h('span',{text:p.t}):h('del',{text:p.t}),' '])));
  if(f.solution!=null)box.append(typeof f.solution==='string'?tl('p','✓ '+f.solution,'gle-sol'):tx('p',f.solution,'gle-sol'));
  if(f.state==='observed'&&!test){box.append(tx('p',f.observed));if(f.right)box.append(h('p',{class:'gle-good'},h('span',{text:'الصحيح في إجابتكِ: '}),tx('span',f.right)));box.append(h('p',{},h('b',{text:'القاعدة: '}),tx('span',f.rule)));
    box.append(h('details',{class:'gle-more',ontoggle:e=>{if(e.target.open)D.trk('feedback_viewed',{id:a.activity_id})}},h('summary',{text:'لماذا؟ ومثال آخر'}),tx('p',f.why),f.example?h('div',{},tl('p',f.example.de),trans(f.example.tr)):null))}
  else box.append(tx('p',f.explanation));
  {const m=mean();if(m)box.append(m)}
  if(f.cause)box.append(h('p',{class:'gle-cause',text:f.cause.state==='confirmed'?'وجدنا السبب، وسنراجعه الآن.':'القاعدة عندكِ واضحة، كان ذلك سهواً.'}));
  return box}
function freeView(r,a,box){const n=r.res.hits||[];
  if(r.incomplete)box.className='gle-fb gle-note';
  box.append(h('h4',{text:r.ok?'أحسنتِ!':r.incomplete?'نحتاج إلى جملة أخرى من هذا النوع':'اقتربتِ'}),
    ...n.map(x=>h('div',{class:'gle-hit'},tl('p',(x.ok?'✓ ':'✗ ')+x.text),x.ok?null:tx('p',(LANG.GRAM.errors[x.error]||{}).observed||'','why'))),
    ...(r.res.notes||[]).map(x=>h('div',{class:'gle-hit'},tl('p',x.text),tx('p',x.note,'why'))));
  if(!r.incomplete)box.append(h('p',{class:'why',text:'مثال:'}),tl('p',a.model));
  box.append(h('p',{class:'why',text:'يفحص التطبيق هنا صيغة القاعدة فقط، لا بقية النص.'}));return box}

/* ---------- the skills: four kinds of knowledge, never one percentage ---------- */
function skillsView(r){return h('div',{class:'gle-skills'},r.skills.map(s=>h('div',{class:'gle-skill s-'+s.status},h('div',{},tx('b',s.name),h('small',{text:s.fading?'ربما نُسيت، مرّ وقت طويل':STATE[s.status]})),
  h('div',{class:'gle-dims'},(E.graph.skill(s.id).dims).map(d=>{const v=s.dims[d];return h('span',{class:v&&v.known?'on':v?'some':'',text:DIM[d]})})))),
  h('div',{class:'gle-dims gle-legend'},h('span',{class:'on',text:'نجحتِ فيه'}),h('span',{class:'some',text:'بدأتِ به'}),h('span',{text:'لا نعرف بعد'})))}
const days=t=>Math.max(1,Math.ceil((t-Date.now())/864e5));
function nextText(r){const n=r.next,name=n.skill?E.graph.skill(n.skill).name:null;const say=s=>h('p',{class:'gle-next'},h('b',{text:'الخطوة التالية: '}),h('span',{text:s}),name&&n.do!=='wait'?tx('b',name):null);
  return n.do==='prerequisite'?say('راجعي ما تخطّيتِه، فقد ظهر في أخطائكِ: '):n.do==='review'?say('تدرّبي على هذه المهارة: '):n.do==='lesson'?say('أكملي درس القاعدة.'):n.do==='assess'?say('أكملي بقية الدرس، ثم الاختبار في آخره.'):n.do==='produce'?say('استعمليها في كتابتكِ أو محادثتكِ: '):say(n.due?n.due<=Date.now()?'عندكِ مراجعة الآن في «أراجع».':`المراجعة بعد ${days(n.due)} يوم في «أراجع».`:'')}
function reportView(run,sit){const r=sit.report(),k=[];
  if(run.part==='assess'){const s=sit.score();k.push(h('p',{},h('b',{text:'نتيجة الاختبار: '}),h('span',{text:s.score+'%'})));if(s.kinds.transfer)k.push(h('p',{},h('b',{text:'في مواقف جديدة: '}),h('span',{text:`${s.kinds.transfer.ok} من ${s.kinds.transfer.n}`})))}
  else k.push(h('p',{},h('b',{text:'أنهيتِ درس القاعدة ✓'})));
  if(r.retention)k.push(h('p',{},h('b',{text:'تذكّر بعد أيام: '}),h('span',{text:Math.round(r.retention.rate*100)+'%'})));
  return h('div',{class:'gle-report'},k,h('p',{class:'why',text:'إنهاء الدرس لا يعني الإتقان. تثبت المهارة عندما تنجحين فيها في أيام ومواقف مختلفة.'}),skillsView(r),nextText(r))}
/* folded overview for the first card of the lesson */
D.gle.panel=id=>{const s=D.gle.load(),r=E.report(s,id);if(!r.skills.some(x=>x.status!=='unknown'))return null;return h('details',{class:'gle-more gle-panel'},h('summary',{text:'مهاراتكِ في هذه القاعدة'}),skillsView(r),nextText(r))};

/* ---------- one sitting on the screen ----------
   end(score): called when she leaves the last step; label: text of the last button */
D.gle.mount=(box,name,opt,{end,label='متابعة',onReport}={})=>{
  const sit=D.gle.sit(name,opt),test=opt.part==='assess',where=opt.part==='review'?{k:'gle-review',kind:'gle-review',title:'مراجعة القواعد',d:{}}:D.rest?D.rest.here():null;let help='none';
  const root=h('div',{class:'gle lesson'});box.replaceChildren(root);
  const more=fn=>h('button',{class:'btn gle-go',type:'button',text:'متابعة',onclick:fn});
  const goOn=()=>{sit.go();draw(true)};
  const check=x=>x.check?h('div',{class:'gle-note'},h('p',{text:'أسئلة قصيرة لنعرف من أين نبدأ. لا تُحسب في النتيجة.'}),h('button',{class:'linkbtn',type:'button',text:'ابدئي الدرس مباشرة',onclick:()=>{sit.skipCheck();draw(true)}})):null;
  function draw(move){
    const x=sit.step();help='none';if(!x){end&&end(sit.score());return}
    const c=sit.count(),many=c&&c.of&&x.t!=='report'&&x.t!=='offer',txt=!many?'':x.t!=='act'?(c.n?`أنجزتِ ${c.n} من ${c.of} تمريناً`:`${c.of} تمريناً في هذا الجزء`):c.part==='check'?`سؤال تمهيدي ${c.n} من ${c.of}`:`التمرين ${c.n} من ${c.of}`;
    const head=h('div',{class:'gle-top'},h('div',{class:'gle-head'},h('span',{class:'badge',tabindex:'-1',text:PART[x.comp]||PART.guided_practice}),many?h('span',{class:'why qpos',text:txt}):null,x.t!=='report'&&D.rest?D.rest.btn({where,n:c?Math.max(c.n,x.t==='act'?1:0):0,of:c?c.of:0}):null),
      many?h('span',{class:'gle-bar',role:'progressbar','aria-valuemin':'0','aria-valuemax':String(c.of),'aria-valuenow':String(c.n)},h('i',{style:`width:${Math.round((x.t==='act'?c.n-1:c.n)/c.of*100)}%`})):null,
      many&&c.part==='main'&&c.n<2?h('small',{class:'why',text:'قد يتغيّر العدد قليلاً حسب إجاباتكِ.'}):null);
    root.replaceChildren(head,x.t==='card'?card(x):x.t==='offer'?offer(x):x.t==='report'?report():activity(x));
    D.applyGender&&D.applyGender();
    if(move){const r=root.getBoundingClientRect();if(r.top<100||r.top>innerHeight*.6)root.scrollIntoView({block:'start'});head.querySelector('.badge').focus({preventScroll:true})}
  }
  const card=x=>h('div',{},x.again?h('p',{class:'why',text:'لننظر إلى القاعدة مرة أخرى.'}):null,cardView(x.card,x),more(goOn));
  const offer=x=>h('div',{class:'gle-card'},h('h3',{text:'مراجعة قصيرة قبل الدرس؟'}),h('p',{text:'هذه القاعدة تُبنى على مهارات لم تثبت عندكِ بعد. دقيقتان الآن تجعلان الدرس أسهل.'}),
    h('ul',{},x.skills.map(s=>h('li',{},tx('span',E.graph.skill(s).name)))),h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:'نعم، راجعي معي',onclick:()=>{sit.decide('review');draw(true)}}),h('button',{class:'btn ghost',type:'button',text:'لا، إلى الدرس',onclick:()=>{sit.decide('skip');draw(true)}})));
  const report=()=>{D.chime&&D.chime('done');const sc=sit.score();sit.go();where&&D.rest&&opt.part!=='lesson'&&D.rest.done(where.k);root.classList.add('gle-done');onReport&&onReport(sc);return h('div',{},opt.lesson?reportView(sit.run,sit):h('div',{},h('p',{},h('b',{text:`${sc.ok} من ${sc.n} صحيحة`})),h('p',{class:'why',text:'ما ثبت يبتعد موعده، وما أخطأتِ فيه يعود قريباً.'})),end?h('button',{class:'btn gle-go',type:'button',text:label,onclick:()=>end(sc)}):null)};
  function activity(x){
    const a=x.activity,ruled=h('div',{'aria-live':'polite'}),out=h('div',{'aria-live':'polite'}),row=h('div',{class:'q gle-q'});let v,wait=false;
    const def=E.graph.skill(a.target_skills[0]),rule=E.ruleFor(x),used=()=>{if(help==='none'){D.trk('hint_requested',{id:a.activity_id})}};
    const send=(val,lock)=>{if(wait)return;wait=true;const r=sit.answer(val,{help});
      if(r.incomplete){out.replaceChildren(feedbackView(r,a,test));wait=false;D.applyGender&&D.applyGender();return}
      lock&&lock(r.ok,r.res);tools.remove();out.replaceChildren(feedbackView(r,a,test));D.applyGender&&D.applyGender();
      if(r.ok){D.autoNext(out.firstChild,goOn,{delay:a.activity_type==='free_production'?6000:2400,label:'متابعة'});return}
      if(v.fix)v.fix(()=>D.autoNext(out.firstChild,goOn,{delay:900,label:'متابعة'}),out.firstChild);else out.append(more(goOn));
      (row.querySelector('.fixrow')||out).scrollIntoView({block:'nearest'})};
    v=(views[a.activity_type]||views.guided_production)(a,send,{});
    if(trEarly(a,test)&&!x.check){const m=trans(a.tr,'gle-under'),src=v.el.querySelector('.gle-src');if(m)src?src.after(m):v.el.prepend(m)}
    /* the explanation is always one tap away, inside the exercise; not in a test and not while we look for what she knows */
    const tools=h('div',{class:'acts gle-tools'},!test&&!x.check&&!x.probe&&a.hint?h('button',{class:'mini',type:'button',text:'تلميح',onclick:e=>{used();if(help==='none')help='hint';e.currentTarget.remove();ruled.append(tx('p',a.hint,'exhint'))}}):null,
      !test&&!x.check&&!x.probe&&rule?h('button',{class:'mini',type:'button',text:'القاعدة','aria-expanded':'false',onclick:e=>{const b=e.currentTarget,open=b.getAttribute('aria-expanded')==='true';if(!open){used();help='rule'}b.setAttribute('aria-expanded',String(!open));if(open)ruled.replaceChildren();else ruled.replaceChildren(cardView(rule));D.applyGender&&D.applyGender()}}):null);
    row.append(check(x)||'',x.probe?h('p',{class:'why',text:'سؤال قصير لنعرف سبب الخطأ.'}):'',x.check||x.probe?'':h('small',{class:'gle-aim'},h('span',{text:'المهارة: '}),tx('span',def.name)),tx('p',a.question,'qt'),v.el,tools,ruled,out);return row}
  draw(false);return sit};

/* ---------- «أراجع»: one card for the grammar skills that are due ---------- */
D.gle.reviewCard=(area,back)=>{const due=D.gle.due();if(!due.length)return null;const names=due.slice(0,3).map(x=>E.graph.skill(x.skill).name);
  return h('div',{class:'card gle-due'},h('b',{text:'قواعد حان وقت مراجعتها'}),h('ul',{},names.map(n=>h('li',{},tx('span',n)))),h('button',{class:'btn',type:'button',text:`راجعي القواعد (${Math.min(G.LIMIT.review,due.length)})`,onclick:()=>{const b=h('div');area.replaceChildren(b);D.gle.backReview=back;D.gle.mount(b,'review',{part:'review'},{end:()=>back(),label:'إلى «أراجع»'});area.scrollIntoView({block:'start'})}}))};
D.rest&&D.rest.kind('gle-review',()=>{D.show('review');const b=document.querySelector('.gle-due .btn');if(b)b.click()});
})();
