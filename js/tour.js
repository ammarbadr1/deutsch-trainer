/* tour.js — a short guided tour the first time she uses a screen (Ammar, 2026-12-20):
   at most 4 highlights per screen, one line each, shown once, «تخطّي» always visible, a «؟» button replays it.
   A tour starts only when its screen is really in use (the dictionary: after the first word is shown, not before). */
(()=>{
'use strict';
const D=window.DT,{$,h,store,S}=D;
const SEEN='dt_tours_v1';
const vis=el=>{if(!el)return false;const r=el.getBoundingClientRect();return r.width>0&&r.height>0&&!el.closest('[hidden]')};
const q=s=>typeof s==='function'?s():document.querySelector(s);
const byText=(root,sel,re)=>[...document.querySelectorAll(root+' '+sel)].find(b=>new RegExp(re).test(b.textContent));

/* ctx: the screen (data-view) or an open sheet (#id). ready: the tour waits until this element is on screen */
const TOURS={
  today:{ready:'#t-next .nx',steps:[
    ['#t-next .nx','خطوتكِ التالية في المسار: اضغطي هنا كل يوم وتابعي من حيث توقّفتِ.'],
    ['.bnav','الأقسام الأربعة: اليوم، أتعلّم، أراجع، وتقدّمي.']]},
  skills:{ready:'#s-map .sm-bub',steps:[
    ['#s-map .sm-bub','هنا تقف حافلتكِ. اضغطي المحطة لتبدئي تمرينها.'],
    ['#s-map .sm-lv','هذا مستوى مساركِ. اضغطي اللافتة لتزوري مستوى آخر.']]},
  learnhub:{ready:'.lh-path',steps:[
    ['#lh-body [data-g="0"]','رحلتاكِ: مساركِ المنظّم من A1 إلى C2، والتعلّم من فيديو أو نص تختارينه.'],
    ['#lh-body [data-g="1"]','تدرّبي: محادثة ومكالمة ونطق، ومهارات، وامتحان DTZ، والأفعال، وجنس الكلمة.'],
    ['#lh-body [data-g="2"]','اعرفي: فهرس القواعد من A1 إلى C2، والتعابير، والقصص.']]},
  path:{ready:'#p-units .unit',steps:[
    ['#p-head','مستواكِ الحالي في المسار.'],
    ['#p-units .unit.cur .stepsrow','كل وحدة 6 خطوات بالترتيب: درس، محادثة، استماع، قراءة، كتابة، ثم اختبار قصير.'],
    ['#p-units .unit.locked','الوحدات التالية تُفتح عندما تكملين التي قبلها.']]},
  chat:{ready:()=>[...document.querySelectorAll('#c-map .sm-bub,#v-chat .setup')].find(vis),steps:[
    ['#v-chat .chatmode','اختاري: محادثة مكتوبة، مكالمة صوتية، امتحان DTZ، أو تدريب النطق.'],
    ['#c-map .sm-bub','كل شخص موقف من الحياة في ألمانيا. كلهم مفتوحون، والفقاعة تقترح عليكِ التالي.'],
    ['#c-map .sm-lv','تبدئين بمستوى مساركِ. اضغطي اللافتة لتتحدّثي بأي مستوى آخر.'],
    ['#v-chat .setup','مستواكِ والموقف الذي تريدين التدرّب عليه، ثم «ابدئي محادثة».'],
    ['#composer','اكتبي هنا بالألمانية أو استخدمي الميكروفون. المدرّب يصحّح كل جملة.']]},
  learn:{ready:'#ln-area textarea',steps:[
    ['#ln-area textarea','الصقي هنا رابط فيديو أو مقالة، أو نصاً بالألمانية.'],
    [()=>byText('#ln-area','.btn','حوّل'),'«حوّليه إلى درس»: درس كامل بمستواكِ مع أسئلة وكلمات.'],
    [()=>byText('#ln-area','.btn','اقرئ|اقرأ'),'«اقرئيه كما هو»: النص نفسه، واضغطي أي كلمة لترين معناها.'],
    ['#ln-area .community-entry','مكتبة المجتمع: دروس يمكن فتحها فوراً دون انتظار.']]},
  book:{ready:'.tabs button[data-sub="words"]',steps:[
    ['.tabs button[data-sub="words"]','كلماتي: كل كلمة حفظتِها من المعجم والتدريب.'],
    ['.tabs button[data-sub="mistakes"]','أخطائي: أخطاؤكِ مع تمرين عليها، والأكثر تكراراً في الأعلى.'],
    ['#filters','اعرضي الأخطاء التي تتدرّبين عليها، أو التي أتقنتِها.']]},
  progress:{ready:'#g-area',steps:[
    ['#p-sum','ملخّصكِ: أين وصلتِ في مساركِ، وأيامكِ ودقائقكِ.'],
    ['#v-progress .subtabs','مستواكِ، ما تعلّمتِه هذا الشهر، وإنجازاتكِ وأصدقاؤكِ.'],
    ['.backup2','احفظي نسخة من تقدّمكِ في ملف من هنا.']]},
  genus:{ready:'.gn-opts',steps:[
    ['.gn-card','اقرئي الكلمة ومعناها.'],
    ['.gn-opts','اختاري جنسها. لكل جنس لون ثابت في التطبيق كله، وبعد الإجابة ترين السبب.'],
    ['#gn-tabs:not([hidden]) [data-gn="course"]','دروس قصيرة بقواعد أخرى، وكل قاعدة معها درجة موثوقيتها.']]},
  verbs:{ready:'.vb-card',steps:[
    ['#vb-tabs','قسمان: أشكال الأفعال الشاذة، ومكان الجزء المنفصل في الجملة.'],
    ['.vb-card','أجيبي عن السؤال. في المرة الأولى تختارين، وبعدها تكتبين الشكل بنفسكِ.'],
    ['.vb-known','هنا عدد الأفعال التي أتقنتِها، وتحته أخطاؤكِ وقائمة كل الأفعال.']]},
  '#dictpop':{ready:'#dictpop .ksenses li',steps:[
    ['#dictpop .sheet-top h3','الكلمة كما في المعجم، ولونها يدلّ على جنسها: der أو die أو das. وبزر ✎ تعدّلين الكلمة وتبحثين من جديد.'],
    ['#dictpop .ksenses li .kar','المعنى بالعربية.'],
    [()=>document.querySelector('#dictpop .ksenses li .kex')||document.querySelector('#dictpop .ksenses li .kdef'),'الشرح والمثال بالألمانية.'],
    ['#dictpop .inw','أضيفيها إلى كلماتكِ لتعود إليكِ في المراجعة.']]},
  '#dictsearch':{ready:'#dictsearch input',steps:[
    ['#dictsearch input','اكتبي كلمة بالألمانية أو بالعربية أو بالإنجليزية.'],
    ['#dictsearch .chips','اختاري اتجاه البحث، أو اتركيه «تلقائي».']]}
};

const seen=()=>store.get(SEEN,{});
const mark=id=>{const s=seen();s[id]=1;store.set(SEEN,s)};
const ctxNow=()=>{const sh=[...document.querySelectorAll('.sheet:not([hidden])')].filter(s=>s.id!=='onb'&&s.id!=='tour').pop();if(sh)return sh.id?'#'+sh.id:null;return document.body.dataset.view||null};

/* ---------- the overlay ---------- */
let T=null;
function end(done=true){
  if(!T)return;const t=T;T=null;
  if(done){mark(t.id);D.trk('tour',{id:t.id,auto:t.auto,done:!t.skip&&t.i>=t.steps.length-1})} // done: every step seen; «تخطّي» or Escape = not done
  else if(t.auto)try{sessionStorage.removeItem(ONCE)}catch{} // the screen was redrawn under it: it did not use up this visit's tour
  t.ring.remove();t.tip.remove();window.removeEventListener('resize',t.place);window.removeEventListener('scroll',t.place,true);
  if(t.back&&t.back.isConnected)try{t.back.focus({preventScroll:true})}catch{}
}
function start(id,force){
  const tr=TOURS[id];if(!tr||T)return false;
  const steps=tr.steps.map(([s,text])=>({el:q(s),text})).filter(x=>vis(x.el));
  if(!steps.length)return false;
  const ring=h('div',{class:'tour-ring','aria-hidden':'true'});
  const txt=h('p',{class:'tour-t',id:'tour-t'}),cnt=h('span',{class:'tour-n'});
  const next=h('button',{class:'btn',type:'button'}),skip=h('button',{class:'btn ghost',type:'button',text:'تخطّي الجولة'});
  const tip=h('div',{class:'tour-tip',role:'dialog','aria-modal':'false','aria-labelledby':'tour-t'},cnt,txt,h('div',{class:'acts'},next,skip));
  document.body.append(ring,tip);
  T={id,steps,i:0,ring,tip,back:document.activeElement,place:null,auto:!force};
  const place=()=>{if(!T)return;const el=T.steps[T.i].el;if(!el.isConnected){end(false);return}
    const r=el.getBoundingClientRect(),pad=6;
    Object.assign(ring.style,{top:(r.top-pad)+'px',left:(r.left-pad)+'px',width:(r.width+pad*2)+'px',height:(r.height+pad*2)+'px'});
    const tw=Math.min(340,innerWidth-24),th=tip.offsetHeight||120;
    let top=r.bottom+pad+10;if(top+th>innerHeight-8)top=Math.max(8,r.top-pad-10-th);
    if(top+th>innerHeight-8)top=Math.max(8,innerHeight-th-8); // tall element: the note sits at the bottom of the screen
    const left=Math.min(Math.max(12,r.left+r.width/2-tw/2),innerWidth-tw-12);
    Object.assign(tip.style,{top:top+'px',left:left+'px',width:tw+'px'})};
  T.place=place;
  const show=()=>{const s=T.steps[T.i];
    txt.textContent=s.text;cnt.textContent=(T.i+1)+' / '+T.steps.length;
    next.textContent=T.i===T.steps.length-1?'فهمت':'التالي';
    D.applyGender&&D.applyGender();
    const r=s.el.getBoundingClientRect();if(r.top<70||r.bottom>innerHeight-140)s.el.scrollIntoView({block:'center',behavior:'auto'});
    requestAnimationFrame(()=>{place();next.focus({preventScroll:true})})};
  next.onclick=()=>{if(T.i<T.steps.length-1){T.i++;show()}else end(true)};
  skip.onclick=()=>{T.skip=true;end(true)};
  window.addEventListener('resize',place);window.addEventListener('scroll',place,true);
  show();return true;
}
/* Escape ends the tour before anything else (the sheet behind it stays open) */
document.addEventListener('keydown',e=>{if(T&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();T.skip=true;end(true)}},true);
D.tour=start;D.tourEnd=end;

/* ---------- when to start: the first time a screen is in use ---------- */
/* At most one tour starts by itself per visit, so two never come in the first minute (re-audit 2026-12-22).
   Before her first finished lesson only «اليوم» has one: the other screens wait until she has learned something. «؟» always works. */
const ONCE='tourOnce';
const learnedOnce=()=>S.scores.some(x=>x.course||x.grammar)||Object.keys(store.get('dt_start_v1',{})||{}).length>0
  ||!!(D.loadPath&&(D.loadPath()||{units:[]}).units.some(u=>Object.keys(u.done||{}).length));
const may=id=>{try{if(sessionStorage.getItem(ONCE))return false}catch{}return id==='today'||learnedOnce()};
let tm=0;
function check(){
  clearTimeout(tm);tm=setTimeout(()=>{
    syncQ();
    if(T||!$('#onb').hidden)return;
    const id=ctxNow();if(!id||!TOURS[id]||seen()[id])return;
    if(!vis(q(TOURS[id].ready)))return;
    if(!may(id))return;
    if(start(id))try{sessionStorage.setItem(ONCE,'1')}catch{}
  },700);
}
new MutationObserver(check).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','data-view']});

/* ---------- «؟»: replay the tour of this screen (in the header, and in the dictionary sheets) ---------- */
const qBtn=id=>h('button',{class:'tourq',type:'button','aria-label':'جولة تعريفية في هذه الشاشة',title:'جولة تعريفية في هذه الشاشة',text:'؟',
  onclick:()=>{const c=id||ctxNow();if(T)end(false);if(c&&TOURS[c])start(c,true)}});
/* the header «؟» is the one help place (re-audit 2026-12-22): a tour of this screen, and «أبلغي عن مشكلة هنا»
   instead of a flag that lay over the content on the edge of every screen */
const canReport=()=>!!D.feedback&&S.prefs.reportBtn!==false;
const needGem=c=>!!(c&&D.keyNeedViews&&D.keyNeedViews.includes(c));
const hq=h('button',{class:'tourq gear',type:'button','aria-haspopup':'menu','aria-expanded':'false','aria-label':'مساعدة',title:'مساعدة'},'؟');
const hm=h('div',{class:'helpmenu',role:'menu',hidden:true});
const hmClose=()=>{if(hm.hidden)return;hm.hidden=true;hq.setAttribute('aria-expanded','false')};
hq.onclick=e=>{
  e.stopPropagation();if(!hm.hidden){hmClose();return}
  const c=ctxNow(),tour=c&&TOURS[c]&&!c.startsWith('#')?c:null;
  const items=[];
  /* Gemini's state, only on a screen that needs it (UX roadmap 1.3; Ammar 2026-12-25: nowhere else) */
  const gem=needGem(c);
  if(gem)items.push(h('button',{type:'button',role:'menuitem',class:'hm-gem',onclick:()=>{hmClose();D.keySheet&&D.keySheet()}},
    h('b',{text:D.S.key?'Gemini: يعمل':'Gemini: بلا مفتاح'}),
    h('small',{text:D.S.key?'هذه الشاشة تستعمله، والمفتاح محفوظ في جهازكِ.':'هذه الشاشة تحتاجه. الدروس والمراجعة والمعجم تعمل بدونه.'})));
  if(tour)items.push(h('button',{type:'button',role:'menuitem',text:'جولة في هذه الشاشة',onclick:()=>{hmClose();D.trk('help',{pick:'tour'});if(T)end(false);start(tour,true)}}));
  if(canReport())items.push(h('button',{type:'button',role:'menuitem',text:'أبلغي عن مشكلة هنا',onclick:()=>{hmClose();D.trk('help',{pick:'report'});D.feedback.open()}}));
  if(items.length===1&&tour&&!gem){items[0].click();return}
  if(!items.length)return;
  hm.replaceChildren(...items);D.applyGender&&D.applyGender();
  hm.hidden=false;hq.setAttribute('aria-expanded','true');items[0].focus();
};
document.addEventListener('click',e=>{if(!hm.contains(e.target))hmClose()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!hm.hidden){e.stopPropagation();hmClose();hq.focus()}},true);
{const hb=$('.band .hbtns');if(hb){hb.prepend(hq);hb.append(hm)}}
D.helpSync=()=>syncQ();
function syncQ(){
  const c=ctxNow();hq.hidden=!(c&&TOURS[c]&&!c.startsWith('#'))&&!canReport()&&!needGem(c);if(hq.hidden)hmClose();
  for(const id of['dictpop','dictsearch']){const top=document.querySelector('#'+id+' .sheet-top');if(top&&!top.querySelector('.tourq')){const b=qBtn('#'+id);top.querySelector('button')?top.querySelector('button').before(b):top.append(b)}}
}
syncQ();
})();
