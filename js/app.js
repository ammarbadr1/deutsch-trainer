/* app.js — navigation, today, onboarding, chat + exam, pronunciation, review, notebook, dictionary, settings */
(()=>{
'use strict';
const D=window.DT,{$,h,de,store,today,addDays,norm,toast,LEVELS,TOPICS,GOALS,CATS,SKILLS,EXAM,S}=D;

/* =================== navigation =================== */
const VIEWS=['today','learnhub','path','grammar','learn','chat','live','skills','pron','stories','bridge','graph','exam','review','book','progress','settings'];
/* ---- return to an interrupted activity (e.g. reading → word map → back to the same text) ---- */
const ACT={};let back=null,curView='',pillT=0;
const viewName=v=>{const b=document.querySelector(`.tabs [data-v="${v}"]`);return b?b.firstChild.textContent.trim():({settings:'الإعدادات',live:'مكالمة صوتية'}[v]||v)};
D.activityStart=(view,label,resume)=>{ACT[view]={...(ACT[view]||{}),label,t:Date.now(),resume};pill()};
D.activityDone=view=>{delete ACT[view];if(back&&back.v===view)back=null;pill()};
D.activityLabel=view=>ACT[view]&&ACT[view].label;
function pill(){
  let el=$('#backpill');const cur=curView;
  let target=back&&back.v!==cur?back.v:null;
  if(!target){const o=Object.keys(ACT).filter(v=>v!==cur).sort((a,b)=>ACT[b].t-ACT[a].t)[0];if(o)target=o}
  if(!target){if(el)el.hidden=true;return}
  const label=(ACT[target]&&ACT[target].label)||viewName(target);
  if(!el){el=h('div',{id:'backpill',role:'region','aria-label':'رجوع'});document.body.append(el)}
  el.replaceChildren(h('button',{class:'bp-go',type:'button',onclick:()=>goBack(target)},h('span',{'aria-hidden':'true',text:'↩'}),h('span',{text:(ACT[target]?'أكملي: ':'ارجعي إلى: ')+label})),
    h('button',{class:'bp-x',type:'button','aria-label':'إخفاء',text:'×',onclick:()=>{delete ACT[target];if(back&&back.v===target)back=null;pill()}}));
  el.hidden=false;clearTimeout(pillT);pillT=setTimeout(()=>{el.hidden=true},6000);
}
function goBack(v){const y=back&&back.v===v?back.y:(ACT[v]&&ACT[v].y)||0;back=null;show(v,undefined,{restore:true});requestAnimationFrame(()=>window.scrollTo({top:y}))}
D.goBack=goBack;
/* four main sections; «أتعلّم» holds everything for learning and using German, its first screen is an overview of cards */
const HUBS={"today": ["today"], "learn": ["learnhub", "path", "grammar", "learn", "stories", "chat", "live", "pron", "skills", "bridge", "exam"], "review": ["review", "book", "graph"], "progress": ["progress"]};
const hubOf=v=>Object.keys(HUBS).find(k=>HUBS[k].includes(v))||(v==='settings'?'progress':'');
function revealTab(){const t=$('.tabs'),b=t&&t.querySelector('button[aria-selected=true]');if(!b)return;const r=b.getBoundingClientRect(),tr=t.getBoundingClientRect();if(r.left<tr.left+8||r.right>tr.right-8)t.scrollBy({left:(r.left+r.width/2)-(tr.left+tr.width/2),behavior:'smooth'})}
function show(v,sub,opt={}){
  if(curView&&curView!==v){
    if(opt.user&&D.flowBarClose)D.flowBarClose(); // she went elsewhere: no step starts behind her back
    if(opt.user||hubOf(curView)===hubOf(v))back=null;else if(!opt.restore)back={v:curView,y:window.scrollY};
    if(ACT[curView])ACT[curView].y=window.scrollY;
  }
  const keep=opt.restore||(opt.user&&ACT[v]&&!sub&&v!=='book');
  curView=v;document.body.dataset.view=v;
  if(v==='book')bookSub=sub||bookSub||'mistakes';
  for(const b of document.querySelectorAll('.tabs button'))b.setAttribute('aria-selected',(b.dataset.v===v&&(!b.dataset.sub||b.dataset.sub===bookSub))||(b.dataset.also||'').split(' ').includes(v));
  revealTab();
  {const hub=hubOf(v);document.body.dataset.hub=hub||'none';
   for(const b of document.querySelectorAll('.bnav [data-hubgo]')){const on=b.dataset.hubgo===hub;b.classList.toggle('on',on);if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')}
   if(hub){const last=store.get('dt_hublast_v1',{});last[hub]=v;store.set('dt_hublast_v1',last)}}
  for(const s of VIEWS){const el=$('#v-'+s);if(el)el.hidden=s!==v}
  pill();
  if(keep){try{history.replaceState(null,'','#'+v)}catch{}const a=ACT[v];if(a&&a.resume)try{a.resume()}catch(e){console.error(e)}if(!opt.restore)window.scrollTo({top:(a&&a.y)||0});return}
  if(!S.key&&['chat','live','exam'].includes(v)&&D.needKey)D.needKey($('#v-'+v),{quiet:true});
  if(v==='today')renderToday();
  if(v==='learnhub')learnHub();
  if(v==='review')reviewTab(sub||'cards');
  if(v==='book')bookTab(bookSub);
  if(v==='settings')renderSettings();
  if(v==='skills'&&window.DT.skillsShow)window.DT.skillsShow(sub);
  if(v==='path'&&D.pathShow)D.pathShow();
  if(v==='grammar'&&D.grammarShow)D.grammarShow();
  if(v==='pron'&&D.pronLabShow)D.pronLabShow(sub);
  if(v==='graph'&&D.graphShow)D.graphShow();
  if(v==='stories'&&D.storiesShow)D.storiesShow();
  if(v==='bridge'&&D.bridgeShow)D.bridgeShow(sub);
  if(v==='learn'&&D.learnShow)D.learnShow();
  if(v==='progress'&&D.progressShow)D.progressShow(sub);
  try{history.replaceState(null,'','#'+v)}catch{}
  window.scrollTo({top:0});
}
D.show=show;
let bookSub='mistakes'; // «أراجع»: «كلماتي» and «أخطائي» are two tabs of the same screen
for(const b of document.querySelectorAll('.tabs button'))b.addEventListener('click',()=>show(b.dataset.v,b.dataset.sub,{user:true}));
/* main sections: a tap opens the section's last screen; a second tap returns to its first screen */
for(const b of document.querySelectorAll('.bnav [data-hubgo]'))b.addEventListener('click',()=>{const hb=b.dataset.hubgo,H=HUBS[hb],last=store.get('dt_hublast_v1',{})[hb];
  show(H.includes(curView)?H[0]:(last&&H.includes(last)?last:H[0]),undefined,{user:true})});
document.addEventListener('click',e=>{const g=e.target.closest('[data-go]');if(!g)return;const[v,sub]=g.dataset.go.split('-');show(v,sub)});

/* =================== «أتعلّم»: overview =================== */
/* grouped by what she wants to do (UX audit 2026-12-20): continue · speak · practise a skill · read and explore.
   «القواعد» is the index of all lessons, reached from the path and from the link at the end. */
const LH=[
  ['تكلّمي',[['chat','تكلّمي مع المدرّب','محادثة مكتوبة، مكالمة صوتية، أو تدريب على امتحان DTZ',1]]],
  ['تدرّبي على مهارة',[['skills-listen','استماع',''],['skills-read','قراءة',''],['skills-write','كتابة',''],['pron','النطق','']]],
  ['اقرئي واستكشفي',[['learn','من محتواكِ','درس من فيديو أو نص أو رابط من اختياركِ'],['yt','كتاب يوتيوب','فيديو ألماني ونصّه يتبع الكلام'],['stories','قصص','قصة تفاعلية تسير حسب قراراتكِ',1],['bridge','تعابير لا تُترجم حرفياً','كيف يقول الألمان ما تقولينه بالعربية']]]];
/* «مقترح لكِ»: two shortcuts that follow her goals */
const SUGG={dtz:['exam','امتحان DTZ','تدرّبي على أجزاء الامتحان الشفهي',1],citizen:['exam','امتحان DTZ','تدرّبي على أجزاء الامتحان الشفهي',1],cert:['skills-read','قراءة بمستوى الشهادة','نصوص وأسئلة مثل الامتحان'],
  work:['chat','مقابلة عمل','حوار مع المدرّب عن العمل',1],prof:['chat','لغة مهنتكِ','حوار مع المدرّب عن تخصّصكِ',1],study:['skills-write','كتابة','رسائل ونصوص قصيرة'],
  kids:['skills-read','رسائل المدرسة','اقرئي رسالة أو إعلاناً من الحياة اليومية'],office:['skills-read','رسائل رسمية','اقرئي رسالة من دائرة رسمية'],health:['chat','عند الطبيب','حوار عن المواعيد والأعراض',1],
  daily:['skills-listen','استماع يومي','حوار قصير من الحياة اليومية'],social:['live','مكالمة صوتية','تكلّمي بلا خوف مع المدرّب',1],speak:['pron','النطق','الأصوات الصعبة وتحليل نطقكِ']};
const lhGo=v=>{if(v==='yt'&&D.ytHome)return D.ytHome();const[a,b]=v.split('-');show(a,b)};
function learnHub(){
  const n=D.pathNext&&D.pathNext();
  const card=(v,t,d,k)=>h('button',{type:'button',class:'lh-card','data-lh':v,onclick:()=>lhGo(v)},h('b',{text:t}),d?h('span',{text:d}):null,k&&!S.key?h('span',{class:'lh-key',text:'يحتاج مفتاح Gemini'}):null);
  const seen=new Set(),sg=[];for(const id of D.P().goals||[]){const x=SUGG[id];if(x&&!seen.has(x[0])){seen.add(x[0]);sg.push(x)}if(sg.length===2)break}
  $('#lh-body').replaceChildren(
    h('button',{type:'button',class:'lh-path','data-lh':'path',onclick:()=>n?n.go():show('path')},h('small',{text:'مساري'}),h('b',{text:n?n.label:'افتحي مساركِ'}),h('span',{class:'lh-go',text:n?'تابعي ←':'←'})),
    sg.length?h('div',{class:'lh-grp lh-sugg'},h('h3',{text:'مقترح لكِ'}),h('div',{class:'lh-grid'},sg.map(x=>card(...x)))):null,
    ...LH.map(([g,xs],i)=>h('div',{class:'lh-grp','data-g':i},h('h3',{text:g}),h('div',{class:'lh-grid'+(xs.length===4?' lh-four':'')},xs.map(x=>card(...x))))),
    h('p',{class:'lh-more'},h('button',{type:'button',class:'linkbtn','data-lh':'grammar',text:'فهرس القواعد A1–C2 ←',onclick:()=>show('grammar')})));
  D.applyGender&&D.applyGender();
}

/* =================== today =================== */
const DAYN=['أحد','إثنين','ثلاثاء','أربعاء','خميس','جمعة','سبت'];
/* existing profiles: complete the missing half of the name once (Arabic for the Arabic interface, Latin for German texts) */
function nameFixCard(){
  const old=$('#nameFix');if(old)old.remove();
  const p=S.profile;if(!p||store.get('dt_namefix_skip',false))return;
  const lat=D.nameLat(),needLat=!lat,needAr=!needLat&&D.lang()==='ar'&&!D.nameAr();
  if(!needLat&&!needAr)return;
  const inp=h('input',{type:'text',dir:needLat?'ltr':'rtl',lang:needLat?'en':'ar',placeholder:D.isMale&&D.isMale()?(needLat?'Samer':'سامر'):(needLat?'Salma':'سلمى'),autocomplete:needLat?'given-name':'off',...(needLat?{}:{'data-noi18n':''})});
  const card=h('div',{id:'nameFix',class:'card namefix'},
    h('p',{style:'margin:0 0 4px;font-weight:700',text:needLat?'اكتبي اسمكِ بالأحرف اللاتينية':'اكتبي اسمكِ بالعربية'}),
    h('p',{class:'why',style:'margin:0 0 8px',text:needLat?'حتى يُكتب صحيحاً في النصوص الألمانية وفي حديث المدرّب.':'حتى يظهر صحيحاً في واجهة التطبيق.'}),inp,
    h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:'حفظ',onclick:()=>{const v=inp.value.trim();
        if(needLat?!D.isLatinName(v):!D.isArabicName(v)){toast(needLat?NAME_MSG.lat:NAME_MSG.ar);return}
        D.saveProfile(needLat?{...S.profile,nameLat:v}:{...S.profile,name:v,nameLat:S.profile.nameLat||lat});card.remove();renderToday()}}),
      h('button',{class:'btn ghost',type:'button',text:'لاحقاً',onclick:()=>{store.set('dt_namefix_skip',true);card.remove()}})));
  D.todaySlot(card); // after the next step and «تابِعي»: the name can wait
}
/* the daily goal is in minutes of any activity (Ammar, 2026-12-21); the old goal counted chat sentences only */
const goalMin=()=>+D.P().goalMin||10;D.goalMin=goalMin;
/* context cards (backup, plan, name) go right after the next step and «تابِعي» */
D.todaySlot=card=>{const a=$('#t-learn')||$('#t-next');a.insertAdjacentElement('afterend',card);return true};
function renderToday(){
  const d=S.days[today()]||{},goal=goalMin(),mins=d.mins||0;
  /* greeting and streak: one small line, the first of the page (Ammar, 2026-12-21: first at the bottom, then «ارفعه إلى أول سطر») */
  const st=D.streak();$('#t-hello').replaceChildren(h('span',{text:D.nameUI()?`أهلاً ${D.nameUI()}!`:'أهلاً!'}),st?h('span',{class:'t-streak',text:st===1?'أول يوم تدريب':st===2?'يومان متتاليان':`${st} ${st<=10?'أيام متتالية':'يوماً متتالياً'}`}):null);
  renderNext();
  if(!(D.todayCard&&D.todayCard()))nameFixCard();
  const due=dueCards().length;$('#t-due').textContent=due;$('#t-open').textContent=D.openMistakes().length;$('#t-words').textContent=S.words.size;
  /* only the counters that say something: a new learner sees no wall of zeros */
  {const vals={'t-due':due,'t-open':D.openMistakes().length,'t-words':S.words.size};let any=0;for(const[id,v]of Object.entries(vals)){const t=$('#'+id).closest('.tile');t.hidden=!v;if(v)any++}$('#t-tiles').hidden=!any}
  // tip
  const tip=$('#t-tip');tip.replaceChildren();
  const tipBtn=(t,fn)=>h('button',{class:'mini',type:'button',text:t,onclick:fn,style:'margin-inline-start:8px'});
  const inSess=!!$('#t-next .nx.sess'); // the session card already offers the review
  if(due>0&&inSess){}
  else if(due>0)tip.append(`لديكِ ${D.n(due,'bitaqa')} للمراجعة اليوم، وتأخذ دقائق قليلة.`,tipBtn('راجعي الآن',()=>show('review','cards')));
  else if(mins<goal&&S.key){const tp=suggestTopic();tip.append(`اقتراح اليوم: محادثة عن «${TOPICS[tp][0]}».`,tipBtn('ابدئي',()=>{show('chat');$('#topic').value=tp;startChat()}))}
  else if(mins>=goal){const sk=weakestSkill();tip.append(`حقّقتِ هدف اليوم! إن أردتِ المزيد: تمرين ${SKILLS[sk]}.`,tipBtn('هيّا',()=>{show('skills');D.skillsShow&&D.skillsShow(sk)}))}
  tip.hidden=!tip.childNodes.length;
  // today's new dictionary words
  let dl=$('#t-dict');if(!dl){dl=h('p',{id:'t-dict',class:'why'});tip.after(dl)}
  const dt=D.dictCards?D.dictCards.today():{intro:0};dl.replaceChildren();dl.hidden=!dt.intro;
  if(dt.intro)dl.append(`كلمات اليوم: ${dt.done} من ${dt.intro}`,dt.done<dt.intro?tipBtn('بطاقاتي',()=>{show('review','cards');D.memStartDict()}):null);
  // a mistake type that keeps coming back → its focused lesson in «القواعد»
  let gl=$('#t-gram');if(!gl){gl=h('p',{id:'t-gram',class:'why'});dl.after(gl)}
  const rep=D.weakCats?D.weakCats().find(([,v])=>v.w>=2):null;gl.replaceChildren();gl.hidden=!rep;
  if(rep)gl.append(`خطأ يتكرّر عندكِ: ${CATS[rep[0]]||rep[0]}.`,tipBtn('درس قصير',()=>D.grammarFocus(rep[0])));
  // plan + challenges
  renderPlan();if(D.renderChallenges)D.renderChallenges($('#t-chal'),'day');$('#t-chal-h').hidden=!$('#t-chal').childElementCount;
}
/* points, rank, badges and the last 7 days: shown in «تقدّمي ← إنجازاتي» */
function renderStats(box){
  const p=D.P(),goal=goalMin(),r=D.rank();
  const xp=h('div',{class:'xp'},h('div',{},h('b',{text:String(S.xp)}),' نقطة · ',h('span',{text:r.name})),h('div',{class:'bar'},h('i',{style:'width:'+(r.next?Math.min(100,(S.xp-r.from)/(r.next[0]-r.from)*100)+'%':'100%')})),
    h('p',{class:'hint',text:r.next?`${r.next[0]-S.xp} نقطة حتى «${r.next[1]}»`:'وصلتِ إلى أعلى رتبة!'}));
  const badges=h('div',{class:'badges'},...D.BADGES.map(([id,t,f],i)=>{const on=f();return h('div',{class:'bdg'+(on?' on':'')},h('i',{text:on?'✓':String(i+1)}),t)}));
  const wk=h('div',{class:'week'});let max=1;
  const days=[...Array(7)].map((_,i)=>{const k=addDays(i-6);const x=S.days[k]||{};const v=(x.sent||0)+(x.cards||0)/2+(x.listen||0)*3+(x.read||0)*3+(x.write||0)*3;max=Math.max(max,v);return{k,v,s:x.mins||0}});
  for(const x of days){const dt=new Date(x.k+'T12:00');wk.append(h('div',{class:'day'},h('small',{text:x.v?Math.round(x.v):''}),h('i',{class:x.s>=goal?'goal':x.v?'on':'',style:`height:${Math.max(3,x.v/max*100)}%`}),h('span',{text:x.k===today()?'اليوم':DAYN[dt.getDay()]})))}
  box.append(h('h3',{text:'نقاطي ورتبتي',style:'margin:16px 0 6px'}),xp,h('h3',{text:'آخر 7 أيام',style:'margin:16px 0 6px'}),wk,h('h3',{text:'أوسمتي',style:'margin:16px 0 6px'}),badges);
}
D.renderStats=renderStats;
/* the ways in (Ammar, 2026-12-21): the path is always there (its next step, after the one she finished last),
   then «تابِعي المشاهدة» for the last video and «تابِعي القراءة» for the last text, when there are any,
   then a lesson from any video or text */
const mmss=t=>`${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}`;
function renderNext(){
  const box=$('#t-next');if(!box)return;
  const n=D.pathNext&&D.pathNext(),d=S.days[today()]||{},mins=Math.floor(d.mins||0),goal=goalMin();
  const card=(small,title,sub,cta,fn,extra)=>h('button',{type:'button',class:'nx',onclick:fn},h('small',{text:small}),h('b',{text:title}),h('span',{text:sub}),h('div',{class:'nx-go'},h('em',{text:cta}),extra||null));
  const goalBar=()=>h('div',{class:'nx-goal'},h('small',{text:mins>=goal?`حقّقتِ هدف اليوم: ${D.n(mins,'daqiqa')}`:`هدف اليوم: ${mins} من ${D.n(goal,'daqiqa')}`}),h('div',{class:'bar'},h('i',{style:`width:${Math.min(100,mins/goal*100)}%`})));
  /* «جلسة اليوم» (Ammar, 2026-12-21): when cards are due and a path step waits, one button runs both, then a summary */
  const sp=D.sessionPlan?D.sessionPlan():null;
  if(sp&&!sp.finished&&sp.steps.length>1){
    const list=h('ol',{class:'sess-steps'},sp.steps.map(x=>h('li',{class:x.done?'ok':''},h('i',{'aria-hidden':'true',text:x.done?'✓':''}),h('span',{text:x.t}))),h('li',{},h('i',{'aria-hidden':'true'}),h('span',{text:'ملخّص قصير'})));
    const b=h('button',{type:'button',class:'nx sess',onclick:()=>D.sessionStart()},h('small',{text:`جلسة اليوم · نحو ${D.n(Math.max(1,sp.mins),'daqiqa')}`}),h('b',{text:sp.started?'تابعي جلسة اليوم':'ابدئي جلسة اليوم'}),list,h('div',{class:'nx-go'},h('em',{text:sp.started?'تابعي':'ابدئي'}),goalBar()));
    box.replaceChildren(b,n?h('button',{type:'button',class:'linkbtn sess-alt',text:'أو ابدئي درس المسار وحده ←',onclick:n.go}):null);
  }else box.replaceChildren(
    D.sessionDoneCard&&D.sessionDoneCard(),
    n?card(n.where?'مساري · '+n.where:'مساري · خطوتكِ التالية',(D.lang&&D.lang()==='ar'&&n.title)||n.label /* the translations know the long label */,n.prev?`أكملتِ قبلها: ${n.prev}.`:'درس قصير ثم تمرين، بمستواكِ.','ابدئي',n.go,goalBar())
     :!(D.pathStarted&&D.pathStarted())?card('مساري','ابدئي مساركِ التعليمي','8 وحدات لكل مستوى: قواعد، محادثة، استماع، قراءة وكتابة.','ابدئي',()=>show('path'),goalBar())
     :card('مساري','أنهيتِ وحدات هذا المستوى','اختبار الانتقال إلى المستوى التالي ينتظركِ.','افتحي مساري',()=>show('path'),goalBar()));
  let cont=$('#t-cont');if(!cont){cont=h('div',{id:'t-cont',class:'t-cont'});box.after(cont)}
  const r=D.resumeItems?D.resumeItems():{};
  const row=(ic,small,title,sub,fn)=>h('button',{type:'button',class:'rs',onclick:fn},h('span',{class:'rs-ic','aria-hidden':'true',text:ic}),
    h('span',{class:'rs-tx'},h('small',{text:small}),h('b',{class:'de',lang:'de',text:title}),sub?h('span',{text:sub}):null),h('em',{text:'تابعي'}));
  cont.replaceChildren(...[
    r.video?row('▶','تابعي المشاهدة',r.video.title||'Video',r.video.at>15?`وصلتِ إلى ${mmss(r.video.at)}`:'',r.video.go):null,
    r.read?row('¶','تابعي القراءة',r.read.title||'Text','',r.read.go):null].filter(Boolean));
  cont.hidden=!cont.childElementCount;
  let lb=$('#t-learn');if(!lb){lb=h('div',{id:'t-learn',class:'next2'});cont.after(lb)}
  lb.replaceChildren(card('تعلّمي من أي محتوى','من فيديو أو مقالة أو نص','الصقي رابط YouTube أو مقالة أو نصاً، ويتحوّل إلى درس بمستواكِ.','الصقي رابطاً',()=>{show('learn');requestAnimationFrame(()=>{const i=$('#v-learn input[type=url]');if(i){i.scrollIntoView({block:'center'});i.focus({preventScroll:true})}})}));
}
function suggestTopic(){const t=D.goalTopics();const pool=t.length?t:['alltag','einkaufen','arzt','freizeit'];return pool[(new Date().getDate())%pool.length]}
function weakestSkill(){let best='listen',v=999;for(const k of['listen','read','write','speak']){const a=D.skillAvg(k);const x=a==null?-1:a;if(x<v){v=x;best=k}}return best==='speak'?'listen':best}
function renderPlan(){
  const p=D.P(),box=$('#t-plan');const gs=D.profGoals();
  if(!gs.length){box.hidden=true;return}
  box.hidden=false;box.replaceChildren(h('summary',{text:'خطّتكِ حسب أهدافكِ'}));
  const ul=h('ul');
  ul.append(h('li',{text:`كل يوم: ${D.n(goalMin(),'daqiqa')} تدريب + مراجعة البطاقات المستحقّة.`}));
  const tps=D.goalTopics().slice(0,4).map(id=>TOPICS[id][0]);if(tps.length)ul.append(h('li',{text:'مواضيعكِ الأهم: '+tps.join('، ')+'.'}));
  if(gs.some(g=>['dtz','cert','citizen'].includes(g.id)))ul.append(h('li',{text:'مرتين في الأسبوع: جزء من محاكاة امتحان DTZ، وتمرين كتابة رسالة.'}));
  if(gs.some(g=>['speak','social'].includes(g.id)))ul.append(h('li',{text:'يومياً: مكالمة صوتية قصيرة وتدريب نطق على جملة واحدة على الأقل.'}));
  if(gs.some(g=>['office','kids','health'].includes(g.id)))ul.append(h('li',{text:'مرتين في الأسبوع: تمرين قراءة لرسالة أو إعلان من الحياة اليومية.'}));
  ul.append(h('li',{text:'مرة في الأسبوع: تمرين استماع وتمرين كتابة لتوازن المهارات.'}));
  box.append(ul);
}
D.on(()=>{if(!$('#v-today').hidden)renderToday();counts()});
/* «اليوم» is first drawn before path.js and learn.js load (the next step, challenges, «تابِعي»): draw it again once all are in */
document.addEventListener('DOMContentLoaded',()=>{if(!$('#v-today').hidden)renderToday()},{once:true});

/* =================== onboarding =================== */
const onb={step:0,pos:0,seq:[0],mode:'new',data:null};
/* steps: -1 app language · 0 address form + name · 1 goals · 2 needs · 3 level · 5 daily goal.
   First launch (Ammar, 2026-12-20): language, then name, then level, and she is in. Goals, needs and the daily goal
   are asked later on «اليوم» («خصّصي خطتكِ», mode 'plan'); «تعديل الاسم والأهداف» in the settings shows them all. */
function openOnboarding(mode){
  mode=typeof mode==='string'?mode:(S.profile?'edit':'new');
  onb.mode=mode;onb.seq=mode==='plan'?[1,2,5]:mode==='edit'?[0,1,2,3,5]:[...(!store.get('dt_lang_chosen',false)?[-1]:[]),0,3];
  onb.pos=0;onb.step=onb.seq[0];onb.orig=null;onb.data={name:'',nameLat:'',goals:[],other:'',prof:'',level:'A2',goalMin:10,...(S.profile||{})};
  const x=onb.data;if(x.name&&!D.isArabicName(x.name)&&!x.nameLat){x.nameLat=x.name;x.name=''} // an old Latin-only name goes to its own field
  $('#onb').hidden=false;renderOnb()}
const onbName=x=>(D.lang()==='ar'?x.name||x.nameLat:x.nameLat||x.name)||'';
const NAME_MSG={ar:'اكتبي اسمكِ بالحروف العربية',get lat(){return'اكتبي اسمكِ بالأحرف اللاتينية، مثل '+(D.isMale&&D.isMale()?'Samer':'Salma')}};
D.openOnboarding=openOnboarding;
function renderOnb(){
  onb.step=onb.seq[onb.pos];
  const x=onb.data,body=$('#onb-body');body.replaceChildren();
  $('#onb-dots').hidden=$('#onb .onb-nav').hidden=onb.step===-1;
  if(onb.step===-1){
    const LT={ar:['العربية','واجهة التطبيق بالعربية'],en:['English','App in English'],de:['Deutsch','App auf Deutsch']};
    body.append(h('h2',{text:'اختر لغة التطبيق',style:'margin-top:4px','data-noi18n':'',lang:'ar',dir:'rtl'}),
      h('p',{class:'why',dir:'ltr',lang:'en','data-noi18n':'',style:'margin:0;text-align:left',text:'Choose the app language · Wähle die Sprache der App'}),
      h('div',{class:'goals',role:'group','aria-label':'لغة التطبيق','data-noi18n':''},Object.keys(D.LANGS).map(k=>h('button',{type:'button',class:'gopt','data-noi18n':'',lang:k,dir:k==='ar'?'rtl':'ltr','aria-pressed':String(D.lang()===k),
        onclick:()=>{store.set('dt_lang_chosen',true);if(k!==D.lang()){setLang(k,true);return}store.set('dt_onb_native',k==='en'?'en':'ar');onb.pos++;renderOnb()}},
        h('b',{text:(LT[k]||[D.LANGS[k]])[0],'data-noi18n':''}),h('span',{text:(LT[k]||['',''])[1],'data-noi18n':''})))));
    setTimeout(()=>{const b=body.querySelector('.gopt');b&&b.focus()},50);
    return;
  }
  const vis=onb.seq.filter(v=>v!==-1),vi=vis.indexOf(onb.step),last=onb.pos===onb.seq.length-1;
  $('#onb-dots').replaceChildren(...vis.map((_,i)=>h('i',{class:i<=vi?'on':''})));
  $('#onb-back').hidden=onb.pos===0;
  $('#onb-next').textContent=!last?'التالي':onb.mode!=='new'?'حفظ':(onb.data.place?'ابدئي اختبار المستوى':'ابدئي التدريب');
  if(onb.step===0){
    if(!x.native)x.native=store.get('dt_onb_native',null)||(D.lang()==='en'?'en':'ar');
    /* address form first: until it is chosen, the texts on this screen are neutral */
    const m=x.gender!=='f';
    /* two questions only: the address form and one name (in either script); the other spelling is asked later, when it is needed */
    const nameIn=h('input',{type:'text',id:'o-name1',value:(D.lang()==='ar'?x.name||x.nameLat:x.nameLat||x.name)||'',placeholder:m?'سامر / Samer':'سلمى / Salma',dir:'auto','data-noi18n':'',autocomplete:'given-name',
      onkeydown:e=>{if(e.key==='Enter'){e.preventDefault();$('#onb-next').click()}},
      oninput:e=>{const v=e.target.value.trim(),o=onb.orig||(onb.orig={name:x.name,nameLat:x.nameLat});if(D.isArabicName(v)){x.name=v;x.nameLat=o.nameLat&&o.nameLat!==o.name?o.nameLat:''}else{x.nameLat=v;x.name=D.isArabicName(o.name)?o.name:''}}});
    body.append(h('h2',{text:'أهلاً بك! كيف نخاطبك؟',style:'margin-top:4px'}),h('p',{class:'why',text:'ليكون كل نص في التطبيق وكل تصحيح بصيغة تناسبك.'}),
      h('div',{class:'goals'},[['f','بصيغة المؤنث','أنا امرأة: «ابدئي، أحسنتِ»'],['m','بصيغة المذكر','أنا رجل: «ابدأ، أحسنتَ»']].map(([v,t,d])=>h('button',{type:'button',class:'gopt','aria-pressed':String(x.gender===v),onclick:()=>{x.gender=v;D.genderPreview=v;D.applyGender&&D.applyGender();renderOnb()}},h('b',{text:t}),h('span',{text:d,'data-nog':''})))),
      h('label',{class:'namef',for:'o-name1',style:'margin-top:18px'},h('span',{text:'ما اسمك؟',style:'font-size:20px;font-weight:700'})),h('p',{class:'why',text:'سيناديك المدرّب باسمك أثناء التدريب.'}),
      nameIn
      );
    setTimeout(()=>{const f=$('#o-name1');f&&x.gender&&f.focus()},50);
  }
  if(onb.step===1){
    body.append(h('h2',{text:`${onbName(x)?onbName(x)+'، ':''}ما هدفكِ من تعلّم الألمانية؟`}),h('p',{class:'why',text:'اختاري كل ما يناسبكِ. سيتكيّف التطبيق مع أهدافكِ.'}));
    const grid=h('div',{class:'goals'});
    for(const g of GOALS)grid.append(h('button',{type:'button',class:'gopt','aria-pressed':String(x.goals.includes(g.id)),onclick:()=>{x.goals=x.goals.includes(g.id)?x.goals.filter(i=>i!==g.id):[...x.goals,g.id];renderOnb()}},h('b',{text:g.t}),h('span',{text:g.d})));
    body.append(grid);
    const rel=[];for(const id of x.goals){const g=GOALS.find(y=>y.id===id);for(const r of g.rel)if(!x.goals.includes(r)&&!rel.includes(r))rel.push(r)}
    if(rel.length){const sg=h('div',{class:'sugg'},h('p',{text:'أهداف مرتبطة باختياركِ قد تفيدكِ أيضاً:'}));
      const row=h('div',{class:'acts'});for(const id of rel.slice(0,4)){const g=GOALS.find(y=>y.id===id);row.append(h('button',{class:'mini',type:'button',text:'+ '+g.t,onclick:()=>{x.goals.push(id);renderOnb()}}))}
      sg.append(row);body.append(sg)}
    body.append(h('input',{type:'text',value:x.other,placeholder:'هدف آخر؟ اكتبيه هنا (اختياري)',oninput:e=>x.other=e.target.value.trim()}));
    if(x.goals.includes('prof')||x.goals.includes('work'))body.append(h('input',{type:'text',value:x.prof,placeholder:'ما مهنتكِ أو تخصّصكِ؟ (مثلاً: ممرّضة، مهندسة، معلّمة)',oninput:e=>x.prof=e.target.value.trim()}));
  }
  if(onb.step===2){
    body.append(h('h2',{text:'ما الذي تحتاجين إليه أكثر؟'}),h('p',{class:'why',text:'اختاري ما يهمّكِ، وسنعطيه وزناً أكبر في مساركِ.'}));
    const NEEDS=[['Sprechen','التحدّث بثقة'],['Hören','فهم ما أسمعه'],['Lesen','قراءة الرسائل والنصوص'],['Schreiben','كتابة الرسائل'],['Grammatik','القواعد'],['Wortschatz','المفردات'],['Aussprache','النطق']];
    x.needs=x.needs||[];const grid=h('div',{class:'goals'});
    for(const[v,t]of NEEDS)grid.append(h('button',{type:'button',class:'gopt','aria-pressed':String(x.needs.includes(v)),onclick:()=>{x.needs=x.needs.includes(v)?x.needs.filter(i=>i!==v):[...x.needs,v];renderOnb()}},h('b',{text:t}),h('span',{class:'de',text:v})));
    body.append(grid);
  }
  if(onb.step===3){
    body.append(h('h2',{text:'ما مستواكِ الحالي تقريباً؟'}));
    const grid=h('div',{class:'goals'});
    const desc={A1:'أعرف كلمات وجملاً بسيطة جداً',A2:'أتكلّم عن أمور يومية بجمل بسيطة',B1:'أتدبّر معظم المواقف اليومية',B2:'أتكلّم بطلاقة نسبية في مواضيع كثيرة',C1:'أفهم نصوصاً صعبة وأعبّر بدقّة',C2:'قريبة من مستوى اللغة الأم'};
    for(const[v,[t]]of Object.entries(LEVELS))grid.append(h('button',{type:'button',class:'gopt','aria-pressed':String(x.level===v),onclick:()=>{x.level=v;x.place=false;renderOnb()}},h('b',{text:t}),h('span',{text:desc[v]})));
    grid.append(h('button',{type:'button',class:'gopt','aria-pressed':String(!!x.place),onclick:()=>{x.place=!x.place;renderOnb()}},h('b',{text:'لا أعرف / اختبريني'}),h('span',{text:'اختبار قصير يتكيّف مع إجاباتكِ ويحدّد مستواكِ من A1 إلى C2'})));
    body.append(grid);
  }
  if(onb.step===5){
    body.append(h('h2',{text:'كم دقيقة يمكنكِ التدرّب يومياً؟'}));
    const row=h('div',{class:'acts'});for(const n of[5,10,15,20,30])row.append(h('button',{class:'mini',type:'button','aria-pressed':String((+x.goalMin||10)===n),text:n+(n===10?' (مقترح)':''),onclick:()=>{x.goalMin=n;renderOnb()}}));
    body.append(row,h('p',{class:'why',text:'حتى 10 دقائق يومياً تصنع فرقاً كبيراً إذا كانت كل يوم.',style:'margin-top:8px'}));
  }
}
$('#onb-back').addEventListener('click',()=>{onb.pos=Math.max(0,onb.pos-1);renderOnb()});
/* a problem in the step is shown in the step, next to the button, and goes away once she fixes it */
const onbErr=t=>{let e=$('#onb-err');if(!e){e=h('p',{id:'onb-err',class:'onb-err',role:'alert'});$('#onb .onb-nav').before(e)}e.textContent=t;e.hidden=!t;D.applyGender&&D.applyGender()};
$('#onb').addEventListener('click',e=>{if(e.target.closest('.gopt'))onbErr('')});
$('#onb').addEventListener('input',()=>onbErr(''));
$('#onb-next').addEventListener('click',async()=>{
  const x=onb.data;
  if(onb.step===0&&!x.gender){onbErr('اختاري صيغة المخاطبة أولاً');return}
  if(onb.step===0){
    if(!x.name&&!x.nameLat){onbErr('اكتبي اسمكِ أولاً');const f=$('#o-name1');f&&f.focus();return}
    if(x.nameLat&&!D.isLatinName(x.nameLat)&&!x.name){onbErr('اكتبي اسمكِ بحروف عربية أو لاتينية');return}
  }
  onbErr('');
  if(onb.pos<onb.seq.length-1){onb.pos++;renderOnb();return}
  if(onb.mode==='plan'){D.saveProfile({...S.profile,goals:x.goals,other:x.other,prof:x.prof,needs:x.needs||[],goalMin:+x.goalMin||10,planSet:true});$('#onb').hidden=true;applyProfile();renderToday();toast('حُفظت خطتكِ ✓');return}
  const place=!!x.place;delete x.place;
  if(!x.name)x.name=x.nameLat; // no Arabic name (other interfaces): the Latin one everywhere
  D.saveProfile({...x,skillLv:x.skillLv&&!place?x.skillLv:{},created:x.created||Date.now()});if(!place&&D.buildPath)D.buildPath(true);
  $('#onb').hidden=true;D.genderPreview=null;D.applyGender&&D.applyGender();
  applyProfile();renderToday();
  if(place&&(S.key||D.PLACEMENT)&&D.startPlacement){show('path');D.startPlacement()}
  else if(place){show('path');D.needKey()}
  else if(D.shareAfterOnb)D.shareAfterOnb(); // a shared lesson that brought her here (js/share.js)
});
function applyProfile(){D.fillLevel($('#level'),'speak');D.fillLevel($('#l-level'),'speak');if(D.skillsShow&&!$('#v-skills').hidden)D.skillsShow();D.fillTopics($('#topic'));D.fillTopics($('#l-topic'),{exam:true});if(S.prefs.topic&&$('#topic').querySelector(`option[value="${S.prefs.topic}"]`))$('#topic').value=S.prefs.topic;D.emit()}
D.applyProfile=applyProfile;

/* =================== chat (+ exam) =================== */
const C={turns:[],busy:false,active:false,voice:false,session:[],exam:null,timer:null};
const log=$('#log');
const scrollEnd=el=>{const last=(el||log).lastElementChild;if(last)last.scrollIntoView({block:'end',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})};
const note=(title,text,el=log)=>{el.append(h('div',{class:'note'},h('h3',{text:title}),text?h('p',{text,style:'margin:0'}):null));scrollEnd(el)};
D.note=note;
{const p=S.prefs;for(const k of['auto','showar'])if(k in p)$('#'+k).checked=p[k]}
for(const id of['auto','showar'])$('#'+id).addEventListener('change',()=>{D.savePrefs({[id]:$('#'+id).checked});if(id==='showar')for(const a of document.querySelectorAll('.coach .ar'))a.hidden=!$('#showar').checked});
$('#topic').addEventListener('change',()=>D.savePrefs({topic:$('#topic').value}));
$('#level').addEventListener('change',()=>{const p=D.P();D.saveProfile({...p,skillLv:{...(p.skillLv||{}),speak:$('#level').value}})});

function coachPrompt(userText){
  const lvl=$('#level').value;
  const open=D.openMistakes().slice(0,6).map(m=>`- "${m.wrong}" → richtig: "${m.right}"`).join('\n');
  const hist=C.turns.slice(-10).map(t=>(t.role==='coach'?'Trainer: ':'Lernerin: ')+t.de).join('\n');
  return `Du bist ein geduldiger, warmherziger Deutsch-Gesprächstrainer. ${D.persona()} Niveau: ${lvl} (${LEVELS[lvl][1]}). Thema bzw. Rollenspiel: ${D.topicText($('#topic').value)}.${D.focusText()}
Regeln:
- reply_de: Deutsch, passend zum Niveau, höchstens 2–3 kurze Sätze, natürlich und freundlich. Ende fast immer mit genau einer Frage. Im Rollenspiel bleibst du in deiner Rolle.
- ${userText==null?'Beginne jetzt das Gespräch: kurze Begrüßung (mit ihrem Namen) und eine erste einfache Frage. corrections und better bleiben leer.':`Korrigiere ihre letzte Nachricht: höchstens 2 Fehler, nur die wichtigsten. ${C.voice?'Der Text kam per Spracherkennung: ignoriere Rechtschreibung, Groß-/Kleinschreibung und Zeichensetzung.':'Ignoriere Zeichensetzung und kleine Tippfehler.'} Benutzt sie ein arabisches oder englisches Wort, gib das deutsche Wort als Korrektur (Kategorie wortschatz). Keine Korrektur, wenn der Satz richtig ist.`}
- ${D.BETTER_RULE}
- new_words: 0–2 nützliche Wörter aus reply_de, die für ihr Niveau neu sein könnten (Nomen mit Artikel), mit arabischer Bedeutung.
- explain_ar, why_ar, praise_ar: einfaches Arabisch, je ein kurzer Satz.
- ideas: 2 kurze, einfache mögliche Antworten der Lernerin auf deine Frage in reply_de (ihr Niveau, in ihrer Rolle), mit arabischer Bedeutung. Sie werden nur gezeigt, wenn sie um Hilfe bittet.
${open?`- Etwa in jeder dritten Antwort, wenn es natürlich passt, stelle eine Frage, deren Antwort eine dieser früheren Fehlerstellen braucht:\n${open}`:''}${D.memTargetText?D.memTargetText(3):''}
Bisheriges Gespräch:
${hist||'(noch nichts)'}
${userText==null?'':`Letzte Nachricht der Lernerin: """${userText}"""`}
Gib NUR JSON zurück: {${D.CORR_SCHEMA},"corrected":"ihr ganzer Satz korrigiert, leer wenn keine Fehler","praise_ar":"","reply_de":"","reply_ar":"arabische Übersetzung","new_words":[{"de":"der Termin","ar":"موعد"}],"ideas":[{"de":"","ar":""}]}`;
}
function examPrompt(userText){
  const x=C.exam,lvl=$('#level').value;
  const hist=C.turns.slice(-16).map(t=>(t.role==='coach'?'Prüfer: ':'Teilnehmerin: ')+t.de).join('\n');
  return `Du bist Prüfer in einer mündlichen Deutschprüfung. ${D.persona()} ${x.de}
Regeln: Sprich natürlich und prüfungsgerecht, 1–3 Sätze pro Beitrag, auf Niveau A2–B1. Korrigiere NICHT während der Prüfung. Setze "done": true, wenn dieser Prüfungsteil vollständig ist (meist nach 5–8 Beiträgen der Teilnehmerin), und verabschiede dich dann kurz.
Bisher:
${hist||'(Beginn)'}
${userText==null?'Beginne jetzt mit der Begrüßung und der ersten Aufgabe.':`Letzter Beitrag der Teilnehmerin: """${userText}"""`}
Gib NUR JSON zurück: {"reply_de":"","reply_ar":"arabische Übersetzung","done":false}`;
}
function coachMsg(r,el=log){
  const ar=h('div',{class:'ar',text:r.reply_ar||''});ar.hidden=!$('#showar').checked;
  const words=(r.new_words||[]).filter(w=>w&&w.de&&w.ar);
  for(const w of words)D.addWord(w);
  el.append(h('div',{class:'msg coach'},h('div',{class:'who',text:C.exam?'الممتحِن':'المدرّب'}),de('div',r.reply_de),ar,
    words.length?h('div',{class:'words'},words.map(w=>h('span',{class:'chip',text:`${w.de} — ${w.ar}`}))):null,
    h('div',{class:'acts'},D.sayBtn(r.reply_de),h('button',{class:'mini',type:'button',text:'الترجمة',onclick:()=>{ar.hidden=!ar.hidden}}))));
  scrollEnd(el);
  if($('#auto').checked)D.speak(r.reply_de);
}
const meMsg=(text,el=log)=>{el.append(h('div',{class:'msg me'},h('div',{class:'who',text:'أنتِ'}),de('div',text)));scrollEnd(el)};
const typing=(el=log)=>{const t=h('div',{class:'typing',text:'يكتب …'});el.append(t);scrollEnd(el);return t};
function setBusy(b){C.busy=b;$('#send').disabled=b||!C.active;$('#input').disabled=!C.active;$('#start').disabled=b;$('#end').disabled=b||!C.active||C.turns.length<2;$('#helpers').hidden=!C.active||!!C.exam;$('#h-idea').disabled=b;$('#h-how').disabled=b}

async function startChat(){
  if(C.busy)return;
  if(C.active&&C.turns.length>2&&!C.exam)await summary();
  stopTimer();C.turns=[];C.session=[];C.voice=false;C.active=true;C.exam=null;$('#end').textContent='إنهاء وملخّص';
  log.append(h('div',{class:'note'},h('h3',{text:'محادثة جديدة: '+$('#topic').selectedOptions[0].textContent+' — المستوى '+$('#level').value})));
  setBusy(true);const t=typing();
  try{const r=await D.ask(coachPrompt(null));t.remove();C.turns.push({role:'coach',de:r.reply_de,ideas:r.ideas});coachMsg(r);$('#start').textContent='محادثة جديدة'}
  catch(e){t.remove();C.active=false;note('لم تبدأ المحادثة',D.failMsg(e))}
  setBusy(false);if(C.active)$('#input').focus();
}
$('#start').addEventListener('click',()=>{D.CTX.unit=null;D.CTX.step=null;D.CTX.grammar='';if(D.memTargets)D.memTargets(3,true);startChat()});
D.startChat=startChat;

async function startExam(id){
  const part=EXAM.find(x=>x.id===id);if(!part)return;
  if($('#exLive').checked&&id!=='place'&&D.liveStart){show('live');D.liveStart({exam:part});return}
  show('chat');
  stopTimer();C.turns=[];C.session=[];C.voice=false;C.active=true;C.exam={...part,...part.make(),t0:Date.now()};
  $('#end').textContent='إنهاء وتقييم';
  const box=h('div',{class:'note'},h('h3',{},part.ar,' ',h('span',{class:'timer',id:'exTimer',text:'00:00'})),h('p',{text:C.exam.task_ar,style:'margin:0 0 6px'}));
  if(C.exam.points.length)box.append(h('div',{class:'words'},C.exam.points.map(p=>h('span',{class:'chip de',text:p}))));
  log.append(box);
  C.timer=setInterval(()=>{const s=Math.floor((Date.now()-C.exam.t0)/1000);const e=$('#exTimer');if(e)e.textContent=String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')},1000);
  setBusy(true);const t=typing();
  try{const r=await D.ask(examPrompt(null));t.remove();C.turns.push({role:'coach',de:r.reply_de});coachMsg(r)}
  catch(e){t.remove();C.active=false;stopTimer();note('لم يبدأ الامتحان',D.failMsg(e))}
  setBusy(false);if(C.active)$('#input').focus();
}
D.startExam=startExam;
const stopTimer=()=>{if(C.timer){clearInterval(C.timer);C.timer=null}};

$('#composer').addEventListener('submit',async ev=>{
  ev.preventDefault();if(C.busy||!C.active)return;
  await chatMic.stop();
  const text=$('#input').value.trim();if(!text)return;
  $('#input').value='';$('#partial').textContent='';$('#howbox').hidden=true;
  meMsg(text);setBusy(true);const t=typing();
  try{
    if(C.exam){
      const r=await D.ask(examPrompt(text));t.remove();
      C.turns.push({role:'me',de:text},{role:'coach',de:r.reply_de});D.act('sent');D.gainXP(1);
      coachMsg(r);if(r.done)await evaluateExam();
    }else{
      const r=await D.ask(coachPrompt(text));t.remove();
      const{card,cs}=D.fixCard(r);log.append(card);
      C.turns.push({role:'me',de:text,ok:!cs.length},{role:'coach',de:r.reply_de,ideas:r.ideas});
      for(const c of cs){const m=D.addMistake(c);if(m)C.session.push(m)}
      if(D.memUsage)D.memUsage(text,cs);
      D.act('sent');if(!cs.length)D.act('good');D.gainXP(cs.length?1:2);if(D.onChatSentence)D.onChatSentence(!cs.length);
      coachMsg(r);
    }
  }catch(e){t.remove();$('#input').value=text;note('لم يصل الردّ',D.failMsg(e))}
  C.voice=false;setBusy(false);$('#input').focus();
});
$('#input').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&matchMedia('(pointer:fine)').matches){e.preventDefault();$('#composer').requestSubmit()}});
$('#input').addEventListener('input',()=>{if(!$('#input').value)C.voice=false});

/* end of a written chat: the summary is built here from what the chat already recorded (each sentence's corrections),
   no Gemini call: how many sentences were right, the kinds of mistakes, and the right forms to practise */
async function summary(){
  const me=C.turns.filter(x=>x.role==='me'),n=me.length,good=me.filter(x=>x.ok).length;
  if(!n){C.active=false;setBusy(false);return}
  const rate=good/n,score=Math.round(30+70*rate);
  const byCat={};for(const m of C.session)(byCat[m.cat]||(byCat[m.cat]=[])).push(m);
  const cats=Object.entries(byCat).sort((a,b)=>b[1].length-a[1].length).slice(0,3);
  const head=`تكلّمتِ ${D.n(n,'jumla')}، منها ${good} بلا أي تصحيح.`;
  const cheer=rate>=.9?'ممتاز! كلامكِ صحيح تقريباً في كل جملة.':rate>=.6?'أحسنتِ، معظم جملكِ صحيحة. ركّزي على النقاط أدناه.':'كل تصحيح خطوة إلى الأمام. تدرّبي على الصيغ الصحيحة أدناه ثم جرّبي محادثة جديدة.';
  const focus=cats.map(([c,ms])=>`${CATS[c]||CATS.andere}: ${ms.length===1?'مرة واحدة':D.n(ms.length,'marra')} (مثلاً «${ms[0].wrong}» ← «${ms[0].right}»)`);
  const seen=new Set(),practice=[];for(const m of C.session){const k=norm(m.right);if(seen.has(k))continue;seen.add(k);practice.push({de:m.right,ar:m.explain||''});if(practice.length>=3)break}
  renderSummary({summary_ar:head+' '+cheer,focus_ar:focus,practice},log);D.addScore('speak',score,{topic:$('#topic').value,local:true});
  C.active=false;setBusy(false);
}
function renderSummary(r,el){
  const n=h('div',{class:'note'},h('h3',{text:'ملخّص الجلسة'}),h('p',{text:r.summary_ar||'',style:'margin:0 0 6px'}));
  if((r.focus_ar||[]).length)n.append(h('ul',{},r.focus_ar.map(f=>h('li',{text:f}))));
  for(const p of r.practice||[])n.append(h('div',{class:'full'},de('div',p.de),h('div',{class:'why',text:p.ar,style:'margin:2px 0 0'}),h('div',{class:'acts'},D.sayBtn(p.de),h('button',{class:'mini',type:'button',text:'تدرّبي على النطق',onclick:()=>D.pron(p.de)}))));
  el.append(n);scrollEnd(el);
}
D.renderSummary=renderSummary;
async function evaluateExam(){
  stopTimer();setBusy(true);const t=typing();const x=C.exam;
  const hist=C.turns.map(t=>(t.role==='coach'?'Prüfer: ':'Teilnehmerin: ')+t.de).join('\n');
  try{
    const r=await D.ask(examEvalPrompt(x,hist));t.remove();
    renderEval(r,x,log);
  }catch(e){t.remove();note('تعذّر التقييم',D.failMsg(e))}
  C.active=false;C.exam=null;$('#end').textContent='إنهاء وملخّص';setBusy(false);
}
function examEvalPrompt(x,hist){
  return `Du bist erfahrene Prüferin für den Deutsch-Test für Zuwanderer (DTZ). ${D.persona()} Bewerte die Leistung der Teilnehmerin in diesem Teil: ${x.de}
Verlauf:
${hist}
Bewerte ehrlich, aber ermutigend. ${x.id==='place'?'Dies war ein Einstufungsgespräch: schätze ihr Niveau (A1, A2, B1 oder B2).':''}
Gib NUR JSON zurück: {"level":"unter A2|A2|B1|B2","score":0-100,"criteria":[{"name_ar":"تنفيذ المهمة","score":0-5,"comment_ar":""},{"name_ar":"التواصل","score":0-5,"comment_ar":""},{"name_ar":"المفردات","score":0-5,"comment_ar":""},{"name_ar":"القواعد","score":0-5,"comment_ar":""}],"strengths_ar":"ein Satz","improve_ar":["bis zu 3 konkrete Tipps auf Arabisch"],${D.CORR_SCHEMA}}
corrections: bis zu 6 wichtige Fehler aus ihren Beiträgen. better: bis zu 3 bessere Formulierungen für Sätze, die richtig, aber einfach waren.`;
}
D.examEvalPrompt=examEvalPrompt;
function renderEval(r,x,el){
  const n=h('div',{class:'result'},h('h3',{text:'نتيجة: '+x.ar,style:'margin:0 0 6px'}),h('div',{class:'big de',text:r.level||'—'}),h('p',{class:'why',text:`التقدير العام: ${r.score??'—'}/100 (تقدير تقريبي وليس نتيجة رسمية)`}));
  const crit=h('div',{class:'crit'});
  for(const c of r.criteria||[])crit.append(h('div',{class:'crow'},h('b',{text:c.name_ar}),h('div',{class:'bar'},h('i',{style:`width:${(c.score||0)/5*100}%`})),h('span',{text:`${c.score}/5`}),c.comment_ar?h('p',{text:c.comment_ar}):null));
  n.append(crit);
  if(r.strengths_ar)n.append(h('p',{text:'نقاط قوّتكِ: '+r.strengths_ar}));
  if((r.improve_ar||[]).length)n.append(h('ul',{},r.improve_ar.map(t=>h('li',{text:t}))));
  el.append(n);
  const{card,cs}=D.fixCard({corrections:r.corrections,better:r.better});if(cs.length||(r.better||[]).length)el.append(card);
  for(const c of cs)D.addMistake(c);
  if(typeof r.score==='number')D.addScore('speak',r.score,{exam:x.id});
  D.act('exam');
  if(x.id==='place'&&/^(A1|A2|B1|B2)$/.test(r.level)){const p=D.P();D.saveProfile({...p,level:r.level});applyProfile();toast('تمّ ضبط مستواكِ على '+r.level)}
  else if(x.id==='place'&&r.level==='unter A2'){const p=D.P();D.saveProfile({...p,level:'A1'});applyProfile();toast('تمّ ضبط مستواكِ على A1')}
  scrollEnd(el);
}
D.renderEval=renderEval;
$('#end').addEventListener('click',()=>{if(C.busy)return;if(C.exam)evaluateExam();else summary()});

/* helpers */
$('#h-idea').addEventListener('click',async()=>{
  if(C.busy||!C.active)return;const btn=$('#h-idea');btn.disabled=true;
  const last=[...C.turns].reverse().find(t=>t.role==='coach');
  /* the ideas came with the coach's last reply (same request); Gemini is asked again only for an older chat without them */
  const ready=last&&(last.ideas||[]).filter(i=>i&&i.de);
  try{const r=ready&&ready.length?{ideas:ready}:await D.ask(`${D.persona()} Niveau ${$('#level').value}. Der Trainer hat gefragt: "${last?last.de:''}". Schlage 2 kurze, einfache mögliche Antworten auf Deutsch vor (auf ihrem Niveau), mit arabischer Bedeutung. Gib NUR JSON: {"ideas":[{"de":"","ar":""}]}`);
    const n=h('div',{class:'note'},h('h3',{text:'أفكار للجواب (قوليها بكلماتكِ)'}));
    for(const i of r.ideas||[])n.append(h('div',{class:'full'},de('div',i.de),h('div',{class:'why',text:i.ar,style:'margin:2px 0 0'}),h('div',{class:'acts'},D.sayBtn(i.de))));
    log.append(n);scrollEnd()}
  catch(e){toast(D.failMsg(e))}
  btn.disabled=false;
});
$('#h-how').addEventListener('click',()=>{$('#howbox').hidden=!$('#howbox').hidden;if(!$('#howbox').hidden)$('#how-in').focus()});
$('#howbox').addEventListener('submit',async e=>{
  e.preventDefault();const q=$('#how-in').value.trim();if(!q)return;
  try{const r=await D.ask(`${D.persona()} Niveau ${$('#level').value}. Übersetze ins natürliche Deutsch auf ihrem Niveau: "${q}". Gib NUR JSON: {"de":"","note_ar":"kurzer Hinweis auf Arabisch, falls nötig","words":[{"de":"wichtiges Wort mit Artikel","ar":""}]}`);
    const n=h('div',{class:'note'},h('h3',{text:'«'+q+'» بالألمانية:'}),de('div',r.de,'gap'),r.note_ar?h('p',{class:'why',text:r.note_ar}):null,
      h('div',{class:'acts'},D.sayBtn(r.de),h('button',{class:'mini',type:'button',text:'ضعيها في خانة الكتابة',onclick:()=>{$('#input').value=($('#input').value+' '+r.de).trim();$('#input').focus()}})));
    for(const w of r.words||[])D.addWord(w);
    log.append(n);scrollEnd();$('#how-in').value='';
  }catch(err){toast(D.failMsg(err))}
});

/* chat mic */
const chatMic=D.makeListener({
  onText:(t,fin)=>{$('#input').value=t;if(fin)C.voice=true},
  onInterim:t=>{$('#partial').textContent=t},
  onState:on=>{const m=$('#mic');m.classList.toggle('on',on);m.setAttribute('aria-pressed',String(on));m.setAttribute('aria-label',on?'إيقاف الميكروفون':'تحدّثي بالميكروفون');$('#micState').hidden=!on},
  onDenied:()=>note('الميكروفون غير مسموح','اسمحي للمتصفح باستخدام الميكروفون لهذه الصفحة، أو استخدمي ميكروفون لوحة المفاتيح.')
});
chatMic.current=()=>$('#input').value.trim();
if(chatMic.supported){
  $('#mic').hidden=false;
  $('#mic').addEventListener('click',()=>{if(chatMic.active){chatMic.stop();return}if(C.busy||!C.active){note('ابدئي المحادثة أولاً','اضغطي «ابدئي محادثة» ثم استخدمي الميكروفون.');return}chatMic.start($('#input').value.trim())});
}else $('#hint').textContent='هذا المتصفح لا يدعم الميكروفون داخل الصفحة: استخدمي ميكروفون لوحة المفاتيح بعد اختيار اللغة الألمانية فيها، أو افتحي الصفحة في Chrome.';

/* =================== exam tab =================== */
$('#parts').replaceChildren(...EXAM.filter(x=>x.id!=='place').map(x=>h('div',{class:'part'},h('div',{class:'num',text:x.n||'?'}),h('div',{},h('h3',{text:x.ar}),h('p',{text:x.d+` (حوالي ${x.mins} دقائق)`})),h('button',{class:'btn',type:'button',text:'ابدئي',onclick:()=>startExam(x.id)}))));

/* =================== pronunciation =================== */
let pronTarget='';
const pronMic=D.makeListener({onText:t=>{pronHeard=t;$('#pron-heard').textContent='سمعتُ: '+t},onInterim:()=>{},onState:on=>{$('#pron-rec').textContent=on?'انتهيت':'ابدئي القراءة';if(!on&&pronHeard)scorePron()},onDenied:()=>toast('اسمحي باستخدام الميكروفون')});
let pronHeard='';
function tokens(s){return norm(s).split(' ').filter(Boolean)}
function scorePron(){
  const tw=tokens(pronTarget),hw=tokens(pronHeard);
  const m=tw.length,n=hw.length,L=[...Array(m+1)].map(()=>Array(n+1).fill(0));
  for(let i=m-1;i>=0;i--)for(let j=n-1;j>=0;j--)L[i][j]=tw[i]===hw[j]?L[i+1][j+1]+1:Math.max(L[i+1][j],L[i][j+1]);
  const ok=new Set();let i=0,j=0;while(i<m&&j<n){if(tw[i]===hw[j]){ok.add(i);i++;j++}else if(L[i+1][j]>=L[i][j+1])i++;else j++}
  const spans=[...$('#pron-target').querySelectorAll('.w')];spans.forEach((s,k)=>s.className='w '+(ok.has(k)?'ok':'no'));
  const sc=m?Math.round(ok.size/m*100):0;
  $('#pron-score').textContent=`${sc}% — ${sc>=90?'ممتاز!':sc>=70?'جيد جداً، أعيدي الكلمات الحمراء.':'استمعي مرة أخرى ثم حاولي ببطء.'}`;
  D.act('pron');D.addScore('speak',sc,{pron:true});
}
D.pron=text=>{
  pronTarget=text;pronHeard='';$('#pron-heard').textContent='';$('#pron-score').textContent='';
  $('#pron-target').replaceChildren(...String(text).split(/\s+/).flatMap((w,i)=>[i?' ':'',h('span',{class:'w',text:w})]));
  $('#pron').hidden=false;
  $('#pron-rec').disabled=!pronMic.supported;if(!pronMic.supported)$('#pron-heard').textContent='المتصفح لا يدعم التعرّف على الكلام. جرّبي Chrome.';
};
pronMic.current=()=>'';
$('#pron-rec').addEventListener('click',()=>{if(pronMic.active){pronMic.stop();return}pronHeard='';$('#pron-heard').textContent='أستمع…';pronMic.start('')});
$('#pron-listen').addEventListener('click',()=>D.speak(pronTarget,{rate:.8}));
$('#pron-x').addEventListener('click',()=>{pronMic.stop();$('#pron').hidden=true});
$('#pron-lab').addEventListener('click',()=>{pronMic.stop();$('#pron').hidden=true;D.pronLab(pronTarget)});
$('#pron').addEventListener('click',e=>{if(e.target.id==='pron'){pronMic.stop();$('#pron').hidden=true}});

/* =================== review: cards (SRS) + quiz =================== */
const INT=[0,1,2,4,8,16,32];
function dueCards(){
  if(D.memDue)return D.memDue();
  const t=today(),out=[];
  for(const m of S.mistakes.values())if(!m.mastered&&(m.due||t)<=t)out.push({k:'m',x:m});
  for(const w of S.words.values())if((w.due||t)<=t&&(w.box||0)<6)out.push({k:'w',x:w});
  return out.sort((a,b)=>(a.x.box||0)-(b.x.box||0));
}
D.dueCards=dueCards;
/* «مراجعة» = the due cards; mistakes live in one place: «دفتري ← أخطائي», with their practice on top */
function reviewTab(r){
  if(r==='quiz'){show('book','mistakes');return}
  $('#r-cards').hidden=false;
  if(D.memShow){D.memShow($('#r-cards'));return}
  if(!RC.q)cardsIntro();
}
const RC={q:null};
function cardsIntro(){
  const box=$('#r-cards');box.replaceChildren();const due=dueCards();
  const total=S.words.size+[...S.mistakes.values()].filter(m=>!m.mastered).length;
  if(!total){box.append(h('div',{class:'empty',text:'لا بطاقات بعد. كل خطأ وكل كلمة جديدة من المحادثات تصبح بطاقة تلقائياً.'}));return}
  if(!due.length){box.append(h('div',{class:'empty',text:`لا بطاقات مستحقّة اليوم 🎉 لديكِ ${D.n(total,'bitaqa')}، وستعود كل واحدة في موعدها.`}));return}
  box.append(h('div',{class:'quiz'},h('p',{class:'task',text:`${D.n(due.length,'bitaqa')} مستحقّة اليوم`}),
    h('p',{class:'why',text:'البطاقة التي تتذكّرينها تعود بعد مدة أطول (1، 2، 4، 8… أيام)، والتي تنسينها تعود غداً.'}),
    h('button',{class:'btn',type:'button',text:'ابدئي المراجعة',onclick:()=>{RC.q={items:due.slice(0,25),i:0,ok:0};renderCard()}})));
}
function renderCard(){
  const box=$('#r-cards');box.replaceChildren();const q=RC.q;
  if(q.i>=q.items.length){box.append(h('div',{class:'quiz'},h('div',{class:'score de',text:`${q.ok}/${q.items.length}`}),h('p',{class:'task',text:'انتهت المراجعة! أحسنتِ.'}),h('button',{class:'btn',type:'button',text:'رجوع',onclick:()=>{RC.q=null;cardsIntro()}})));D.act('cards',q.items.length);D.gainXP(q.ok,'cards');return}
  const{k,x}=q.items[q.i];
  const fc=h('div',{class:'fc'});
  const answer=k==='w'?x.de:x.right;
  if(k==='w')fc.append(h('div',{class:'kind',text:x.kind==='p'?'عبارة':'كلمة'}),h('div',{class:'front',text:x.ar}),h('p',{class:'why',text:'ما هي بالألمانية؟ قوليها بصوت عالٍ ثم اكشفي الجواب.'}));
  else fc.append(h('div',{class:'kind',text:'صحّحي الخطأ · '+(CATS[x.cat]||'')}),de('div',x.wrong,'front'),h('p',{class:'why',text:'كيف تصبح صحيحة؟ قوليها ثم اكشفي الجواب.'}));
  const back=h('div',{hidden:true},de('div',answer,'back'),k==='m'&&x.explain?h('p',{class:'ex',text:x.explain}):null,h('div',{class:'acts',style:'justify-content:center'},D.sayBtn(answer),h('button',{class:'mini',type:'button',text:'نطق',onclick:()=>D.pron(answer)})));
  fc.append(back);
  const grade=h('div',{class:'grade',hidden:true},
    h('button',{class:'btn no',type:'button',text:'لم أتذكّر',onclick:()=>next(false)}),
    h('button',{class:'btn ok',type:'button',text:'تذكّرت',onclick:()=>next(true)}));
  const reveal=h('button',{class:'btn',type:'button',text:'اكشفي الجواب',style:'width:100%;margin-top:12px',onclick:()=>{back.hidden=false;reveal.hidden=true;grade.hidden=false}});
  box.append(h('div',{class:'steps'},q.items.map((_,i)=>h('i',{class:i<q.i?'ok':i===q.i?'cur':''}))),fc,reveal,grade);
  function next(ok){
    const box2=ok?Math.min(6,(x.box||0)+1):0;const due=addDays(ok?INT[box2]:1);
    if(k==='w')D.updateWord({...x,box:box2,due});else D.updateMistake({...x,box:box2,due,mastered:x.mastered||box2>=5});
    if(ok)q.ok++;q.i++;renderCard();
  }
}
/* quiz on mistakes */
const Q={q:null};
function quizIntro(msg){
  const box=$('#r-quiz');box.replaceChildren();const n=D.openMistakes().length;
  if(!n){if(S.mistakes.size)box.append(h('p',{class:'why',text:'أتقنتِ كل أخطائكِ المحفوظة. تحدّثي أكثر لتظهر أخطاء جديدة.'}));return}
  box.append(h('div',{class:'quiz'},h('p',{class:'task',text:`لديكِ ${n} ${n===1?'خطأ':'أخطاء'} قيد التدريب. سيختار المدرّب حتى 5 منها ويصنع لكِ تمريناً لكل واحد.`}),msg?h('p',{class:'why',text:msg}):null,h('button',{class:'btn',type:'button',text:'ابدئي الاختبار',onclick:startQuiz})));
}
async function startQuiz(ev){
  const btn=ev.currentTarget;btn.disabled=true;btn.textContent='يجهّز التمارين …';
  const pick=D.openMistakes().slice(0,5);
  try{
    const r=await D.ask(`Du bist Deutschtrainer. ${D.persona()} Niveau ${D.P().level}. Erstelle für jeden dieser früheren Fehler genau eine kurze Übung, die sie zwingt, die richtige Form selbst zu bilden. Abwechselnd: (a) Lückensatz auf Deutsch mit "___" und arabischer Aufgabe, oder (b) kurzer arabischer Satz zum Übersetzen. Verrate die Lösung nicht. Neue Sätze, möglichst aus ihren Zielthemen.
Fehler:
${pick.map(m=>`id=${m.id}: falsch "${m.wrong}" → richtig "${m.right}" (${m.explain})`).join('\n')}
Gib NUR JSON: {"items":[{"id":"","task_ar":"","prompt_de":"Lückensatz mit ___ oder leer","answer_de":"erwartete Antwort"}]}`);
    const items=(r.items||[]).filter(i=>S.mistakes.has(i.id)&&i.answer_de);if(!items.length)throw{code:'empty'};
    Q.q={items,i:0,res:[]};renderQ();
  }catch(e){quizIntro(D.failMsg(e))}
}
function renderQ(){
  const q=Q.q,box=$('#r-quiz');box.replaceChildren();
  const steps=h('div',{class:'steps'},q.items.map((_,k)=>h('i',{class:k<q.res.length?(q.res[k]?'ok':'no'):k===q.i?'cur':''})));
  if(q.i>=q.items.length){const ok=q.res.filter(Boolean).length;
    box.append(h('div',{class:'quiz'},steps,h('div',{class:'score de',text:`${ok}/${q.items.length}`}),h('p',{class:'task',text:ok===q.items.length?'ممتاز! كل الإجابات صحيحة.':'أحسنتِ في المحاولة. ما لم يُتقَن بعد سيعود في المراجعة القادمة.'}),
      h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:'اختبار جديد',onclick:()=>{Q.q=null;quizIntro()}}))));D.gainXP(ok*2);return}
  const it=q.items[q.i];
  const inp=h('input',{class:'de',lang:'de',dir:'ltr',type:'text',spellcheck:'false',autocomplete:'off',autocorrect:'off','aria-label':'إجابتكِ',placeholder:'Antwort …'});
  const check=h('button',{class:'btn',type:'submit',text:'تحقّقي'});const out=h('div');const form=h('form',{class:'answer'},inp,check);
  form.addEventListener('submit',async e=>{
    e.preventDefault();const ans=inp.value.trim();if(!ans||check.disabled)return;check.disabled=true;inp.disabled=true;check.textContent='…';
    const m0=S.mistakes.get(it.id);let v;
    try{v=norm(ans)===norm(it.answer_de)?{correct:true,feedback_ar:'إجابة صحيحة تماماً.',model_answer:it.answer_de,better_de:''}:await D.ask(`Prüfe die Antwort einer Deutschlernerin. Aufgabe: ${it.task_ar} ${it.prompt_de||''}\nErwartet: "${it.answer_de}"\nIhre Antwort: "${ans}"\nZiel: richtige Form "${m0?m0.right:''}" statt "${m0?m0.wrong:''}".\nAlles grammatisch Richtige mit korrekter Zielform zählt als richtig. Ignoriere Groß-/Kleinschreibung und Zeichensetzung. Wenn richtig, aber eine natürlichere Formulierung existiert, gib sie in better_de, sonst leer.\nGib NUR JSON: {"correct":true,"feedback_ar":"ein kurzer Satz auf Arabisch","model_answer":"richtige Lösung","better_de":"","better_why_ar":""}`)}
    catch(err){check.disabled=false;inp.disabled=false;check.textContent='تحقّقي';out.replaceChildren(h('p',{class:'why',text:D.failMsg(err)}));return}
    if(m0){const st=v.correct?(m0.streak||0)+1:0;D.updateMistake({...m0,streak:st,mastered:st>=2,last:Date.now()})}
    q.res.push(!!v.correct);form.hidden=true;
    const bb=v.correct&&v.better_de?D.betterBox([{original:ans,suggestion:v.better_de,why_ar:v.better_why_ar}]):null;
    out.replaceChildren(h('div',{class:'verdict '+(v.correct?'ok':'no')},h('h4',{text:v.correct?'صحيح!':'ليس تماماً'}),h('p',{class:'why',text:v.feedback_ar||'',style:'margin:0 0 6px;color:inherit'}),de('div',v.model_answer||it.answer_de,'gap'),bb,
      h('div',{class:'acts'},D.sayBtn(v.model_answer||it.answer_de))));
    steps.children[q.i].className=v.correct?'ok':'no';
    /* right: on by itself (a better wording to read keeps a button); wrong: she types the right answer, then on */
    const lbl=q.i+1<q.items.length?'التالي':'النتيجة',model=v.model_answer||it.answer_de;
    const on=(d=900)=>D.autoNext(out,()=>{q.i++;renderQ()},{delay:d,label:lbl});
    if(v.correct){if(bb)out.append(h('button',{class:'btn autonext',type:'button',text:lbl,onclick:()=>{q.i++;renderQ()}}));else on(1200)}
    else D.fixTyped(out.lastElementChild,a=>D.sameAnswer(a,model)||D.sameAnswer(a,it.answer_de),()=>on(700));
  });
  box.append(h('div',{class:'quiz'},steps,h('p',{class:'why',text:`تمرين ${q.i+1} من ${q.items.length}`}),h('p',{class:'task',text:it.task_ar}),it.prompt_de?de('p',it.prompt_de,'gap'):null,form,out));inp.focus();
}

/* =================== notebook =================== */
let bfilter='open';
function bookTab(b){
  bookSub=b;for(const x of document.querySelectorAll('.tabs button[data-sub]'))x.setAttribute('aria-selected',curView==='book'&&x.dataset.sub===b);
  for(const x of document.querySelectorAll('[data-b]'))x.setAttribute('aria-pressed',x.dataset.b===b);
  $('#b-mistakes').hidden=b!=='mistakes';$('#b-words').hidden=b!=='words';
  if(b==='mistakes'){renderBook();if(!Q.q)quizIntro();weakTop()}else renderWords();
}
for(const x of document.querySelectorAll('[data-b]'))x.addEventListener('click',()=>bookTab(x.dataset.b));
for(const b of document.querySelectorAll('#filters button'))b.addEventListener('click',()=>{bfilter=b.dataset.f;for(const x of document.querySelectorAll('#filters button'))x.setAttribute('aria-pressed',x===b);renderBook()});
/* «أخطائي»: the most repeated kinds of mistakes first (was «نقاط ضعفي» in «تقدّمي») */
function weakTop(){const box=$('#b-weak');if(!box)return;box.replaceChildren();if(!(D.weakCats&&D.weakView)||!D.weakCats().length)return;
  box.append(h('h2',{class:'h2',style:'margin-top:0',text:'الأكثر تكراراً'}));const a=h('div');box.append(a);D.weakView(a)}
function counts(){const all=[...S.mistakes.values()],open=all.filter(m=>!m.mastered).length;$('#n-book').textContent=open;{const w=$('#n-words');if(w)w.textContent=S.words.size}{const n=dueCards().length;$('#n-review').textContent=n;const bn=$('#bn-review');if(bn){bn.textContent=n>99?'99+':n;bn.hidden=!n;bn.setAttribute('aria-label',n+' للمراجعة')}}$('#s-open').textContent=open;$('#s-done').textContent=all.length-open;$('#s-all').textContent=all.length}
function renderBook(){
  const box=$('#book');box.replaceChildren();let list=[...S.mistakes.values()];
  if(bfilter==='open')list=list.filter(m=>!m.mastered);if(bfilter==='done')list=list.filter(m=>m.mastered);
  if(!list.length){box.append(h('div',{class:'empty',text:S.mistakes.size?'لا شيء في هذا القسم.':'لا أخطاء بعد. ابدئي محادثة وستظهر أخطاؤكِ هنا تلقائياً.'}));return}
  const groups={};for(const m of list)(groups[m.cat]||(groups[m.cat]=[])).push(m);
  for(const cat of Object.keys(groups).sort((a,b)=>groups[b].length-groups[a].length)){
    const sec=h('div',{class:'cat'},h('h3',{},CATS[cat]||cat,h('small',{text:'('+groups[cat].length+')'})));
    for(const m of groups[cat].sort((a,b)=>b.count-a.count||b.last-a.last))sec.append(h('div',{class:'item'},
      h('div',{class:'pair'},de('del',m.wrong),h('span',{class:'arrow',text:'←'}),de('ins',m.right)),m.explain?h('p',{class:'why',text:m.explain}):null,
      h('div',{class:'meta'},m.mastered?h('span',{class:'badge m',text:'أتقنتِه'}):h('span',{class:m.count>1?'badge r':'badge',text:m.count>1?`تكرّر ${m.count} مرات`:'مرة واحدة'}),
        D.sayBtn(m.right),h('button',{class:'mini',type:'button',text:'اشرحي أكثر',onclick:()=>D.explainMistake(m)}),h('button',{class:'mini',type:'button',text:'نطق',onclick:()=>D.pron(m.right)}),
        h('button',{class:'mini',type:'button',text:m.mastered?'أعيديه للتدريب':'أتقنتُه',onclick:()=>{D.updateMistake({...m,mastered:!m.mastered,streak:m.mastered?0:2,box:m.mastered?0:5,due:today()});renderBook()}}),
        h('button',{class:'mini',type:'button',text:'حذف',onclick:()=>{D.removeMistake(m.id);renderBook()}}))));
    box.append(sec);
  }
}
function renderWords(){
  const box=$('#words');box.replaceChildren();
  if(D.dictCards){const btn=dictCardsBtn('btn');const t=D.dictCards.today(),dz=D.dictCards.dose();
    const known=[...S.words.values()].filter(w=>w.mem&&w.mem.s>=7).length;
    box.append(h('div',{class:'cat vocab'},h('h3',{text:'مفرداتي'}),
      h('p',{style:'margin:0;font-weight:700',text:t.intro?`كلمات اليوم: ${t.done} من ${t.intro}`:'لا كلمات جديدة اليوم بعد. اضغطي على أي كلمة ألمانية في النصوص لتدخل بطاقاتكِ.'}),
      h('p',{style:'margin:4px 0',text:`الكلمات المعروفة: ${known}`}),
      h('div',{class:'acts',style:'align-items:center'},h('span',{class:'why',style:'margin:0',text:'الجرعة اليومية:'}),h('div',{class:'chips'},D.dictCards.DOSES.map(n=>h('button',{class:'chip',type:'button','aria-pressed':String(n===dz),text:String(n),onclick:()=>{D.dictCards.setDose(n);D.dictCards.promote();renderWords()}})))),
      h('p',{class:'hint',text:'كل يوم تنتقل إلى بطاقاتكِ كلماتٌ بحثتِ عنها، بقدر الجرعة اليومية، والأكثر بحثاً أولاً.'}),
      h('div',{class:'acts'},btn)))}
  const ls=Object.entries(store.get('dt_lookups_v1',{})).sort((a,b)=>b[1].n-a[1].n);
  if(ls.length){const sec=h('div',{class:'cat'},h('h3',{},'كلمات بحثتِ عنها',h('small',{text:'('+ls.length+')'})));
    for(const[w,x]of ls.slice(0,60)){const saved=S.words.has('w'+D.hid(norm(x.de||w)));
      sec.append(h('div',{class:'wrow'},de('div',x.de||w,D.gcls(x.de||w).trim()),h('div',{text:x.ar||''}),h('div',{class:'meta'},h('span',{class:'badge',text:`بحثتِ ${D.n(x.n,'marra')}`}),D.sayBtn(x.de||w),
        saved?h('span',{class:'badge m',text:'في كلماتي'}):h('button',{class:'mini',type:'button',text:'أضيفي لكلماتي',onclick:()=>{D.addWord({de:x.de||w,ar:x.ar});renderWords()}}),
        /* off the list: it will not come to her cards */
        h('button',{class:'mini del',type:'button',text:'حذف','aria-label':'حذف '+(x.de||w),onclick:()=>{const c=store.get('dt_lookups_v1',{});delete c[w];store.set('dt_lookups_v1',c);renderWords()}}))))}
    box.append(sec)}
  const ws=[...S.words.values()].sort((a,b)=>b.created-a.created);
  const sec=h('div',{class:'cat'},h('h3',{},'كلماتي وعباراتي',h('small',{text:'('+ws.length+')'})),
    h('p',{class:'glegend'},h('b',{class:'de g-m',text:'der'}),h('span',{text:'مذكّر'}),h('b',{class:'de g-f',text:'die'}),h('span',{text:'مؤنّث'}),h('b',{class:'de g-n',text:'das'}),h('span',{text:'محايد'})));
  if(!ws.length)sec.append(h('div',{class:'empty',text:'الكلمات الجديدة من المحادثات والتمارين تُضاف هنا تلقائياً، ويمكنكِ إضافة كلمات بنفسكِ.'}));
  for(const w of ws)sec.append(h('div',{class:'wrow'},de('div',w.de,D.gcls(w.de).trim()),h('div',{text:w.ar}),h('div',{class:'meta'},h('span',{class:'badge'+((w.box||0)>=5?' m':''),text:(w.box||0)>=5?'محفوظة':`مرحلة ${w.box||0} من 6`}),D.sayBtn(w.de),w.kind!=='p'?h('button',{class:'mini',type:'button',text:'خريطة',onclick:()=>D.graphOpen(w.de)}):null,D.wordHasSource(w)?h('button',{class:'mini',type:'button',text:'النص الأصلي',onclick:()=>D.openSource(w)}):null,h('button',{class:'mini del',type:'button',text:'حذف','aria-label':'حذف '+w.de,onclick:()=>D.deleteWord(w.id,renderWords)})),w.src&&w.src.ctx?de('div',w.src.ctx,'why wctx'):null));
  box.append(sec);
  /* deleted words: restorable */
  const tr=D.trashedWords();
  if(tr.length){const fmt=t=>new Date(t).toLocaleDateString(D.locale?D.locale():'ar',{day:'numeric',month:'short'});
    box.append(h('details',{class:'cat trash'},h('summary',{},h('b',{text:'الكلمات المحذوفة'}),' ',h('small',{text:'('+tr.length+')'})),
      h('p',{class:'hint',text:'يمكنكِ استرجاع أي كلمة حذفتِها، فتعود إلى بطاقاتكِ كما كانت.'}),
      ...tr.map(({w,at})=>h('div',{class:'wrow'},de('div',w.de,D.gcls(w.de).trim()),h('div',{text:w.ar||''}),h('div',{class:'meta'},h('span',{class:'badge',text:'حُذفت '+fmt(at)}),D.sayBtn(w.de),
        S.words.has(w.id)?h('span',{class:'badge m',text:'في كلماتي'}):h('button',{class:'mini',type:'button',text:'استرجاع',onclick:()=>{D.restoreWord(w);toast(`عادت «${w.de}» إلى كلماتي`);renderWords();const d=$('#words details.trash');if(d)d.open=true}})))),
      h('div',{class:'acts'},h('button',{class:'mini del',type:'button',text:'إفراغ القائمة',onclick:()=>{store.set('dt_deleted_v1',[]);renderWords()}}))))}
}
$('#addWord').addEventListener('submit',e=>{e.preventDefault();const w={de:$('#aw-de').value.trim(),ar:$('#aw-ar').value.trim()};if(!w.de||!w.ar)return;D.addWord(w)?toast('أُضيفت إلى البطاقات'):toast('الكلمة موجودة مسبقاً');$('#aw-de').value='';$('#aw-ar').value='';renderWords()});

/* =================== dictionary: tap any German word =================== */
/* 1) the user's DE-DE-AR dictionary (122k entries, sharded JSON, loaded on demand)
   2) a custom JSON/CSV list or a search-URL template from settings
   3) Gemini as fallback for words the dictionary does not know */
const KO_CDN='https://cdn.jsdelivr.net/gh/ammarbadr1/DE-DE-AR-woerterbuch@main/data/web/';
const POS_AR={Substantiv:'اسم',Verb:'فعل',Adjektiv:'صفة',Adverb:'ظرف','Präposition':'حرف جر',Konjunktion:'أداة ربط',Subjunktion:'أداة ربط',Pronomen:'ضمير','Personalpronomen':'ضمير',Artikel:'أداة',Numerale:'عدد',Interjektion:'تعجّب',Partikel:'أداة',Eigenname:'اسم علم',Toponym:'اسم مكان',Abkürzung:'اختصار',Redewendung:'تعبير',Sprichwort:'مثل',Wortverbindung:'تركيب',Hilfsverb:'فعل مساعد',Modalverb:'فعل مساعد'};
const DICT={map:null,loading:null,koP:null,ko:undefined};
function dictKO(){
  if(DICT.koP)return DICT.koP;
  DICT.koP=(async()=>{
    const cands=[...new Set([S.prefs.koBase,'./dict/',KO_CDN].filter(Boolean))];
    for(const base0 of cands){const base=base0.endsWith('/')?base0:base0+'/';
      try{const r=await fetch(base+'index.json');if(!r.ok)continue;const idx=await r.json();if(!idx||!idx.entries)continue;
        const mod=await import(new URL('js/vendor/de-de-ar.js',document.baseURI).href);
        DICT.ko={d:mod.createDictionary({baseUrl:base}),base,entries:idx.entries,title:idx.title,rights:idx.rights};return DICT.ko}catch{}}
    DICT.ko=null;return null})();
  return DICT.koP;
}
D.dictKO=dictKO;D.dictHead=(e,p)=>headOf(e,p);D.dictOrder=(e,w)=>orderParts(e,w);
D.dictLookup=async w=>{try{const ko=await dictKO();return ko?await ko.d.lookup(w):[]}catch{return[]}};
const orderParts=(e,word)=>{const low=word[0]===word[0].toLowerCase();const ps=[...(e.parts||[])];ps.sort((a,b)=>low?((a.pos==='Substantiv')-(b.pos==='Substantiv')):((b.pos==='Substantiv')-(a.pos==='Substantiv')));return{...e,parts:ps}};
const headOf=(e,part)=>((part&&part.pos!=='Substantiv'&&e.word[0]!==e.word[0].toLowerCase()&&/^[A-ZÄÖÜ]/.test(e.word)&&/verb$/i.test(part.pos||''))?e.word.toLowerCase():(part&&part.genus&&/^(der|die|das)$/.test(part.genus)?part.genus+' ':'')+e.word);
const headOf0=(e,part)=>((part&&part.genus&&/^(der|die|das)$/.test(part.genus))?part.genus+' ':'')+e.word;
async function loadDict(){
  const url=S.prefs.dictUrl;if(!url||/\{w\}/.test(url))return null;
  if(DICT.map)return DICT.map;if(DICT.loading)return DICT.loading;
  DICT.loading=(async()=>{try{
    const res=await fetch(url);const txt=await res.text();let rows;
    if(/^\s*[\[{]/.test(txt)){const j=JSON.parse(txt);rows=Array.isArray(j)?j:(j.entries||j.words||Object.entries(j).map(([k,v])=>typeof v==='string'?{de:k,ar:v}:{de:k,...v}))}
    else{const lines=txt.split(/\r?\n/).filter(Boolean);const sep=lines[0].includes('\t')?'\t':lines[0].includes(';')?';':',';const head=lines[0].split(sep).map(s=>s.trim().toLowerCase());rows=lines.slice(1).map(l=>{const c=l.split(sep);const o={};head.forEach((k,i)=>o[k]=(c[i]||'').trim());return o})}
    const key=o=>o.de||o.word||o.wort||o.lemma||o.german||o.deutsch||'';
    const m=new Map();for(const o of rows){const k=norm(key(o)).replace(/^(der|die|das) /,'');if(k&&!m.has(k))m.set(k,{de:key(o),ar:o.ar||o.arabic||o.arabisch||o.translation||o.uebersetzung||'',def:o.def||o.de_def||o.definition||o.bedeutung||o.erklaerung||'',ex:o.example||o.beispiel||''})}
    DICT.map=m;return m}catch{return null}finally{DICT.loading=null}})();
  return DICT.loading;
}
let tapAt=null;
function wordAt(e){tapAt=null;
  let node,off;
  if(document.caretRangeFromPoint){const r=document.caretRangeFromPoint(e.clientX,e.clientY);if(!r)return'';node=r.startContainer;off=r.startOffset}
  else if(document.caretPositionFromPoint){const p=document.caretPositionFromPoint(e.clientX,e.clientY);if(!p)return'';node=p.offsetNode;off=p.offset}
  if(!node||node.nodeType!==3)return'';
  /* a word can be split over inline elements (coloured endings, highlights): read the whole German element */
  const box=node.parentElement&&node.parentElement.closest('.de');let t=node.textContent;
  if(box){const tw=document.createTreeWalker(box,NodeFilter.SHOW_TEXT);let n,pre=0;while((n=tw.nextNode())){if(n===node)break;pre+=n.nodeValue.length}if(n===node){t=box.textContent;off+=pre}}
  const re=/[A-Za-zÄÖÜäöüß\-]/;let a=off,b=off;while(a>0&&re.test(t[a-1]))a--;while(b<t.length&&re.test(t[b]))b++;
  while(t[a]==='-')a++;
  tapAt={text:t,pos:a,el:box||node.parentElement};
  return t.slice(a,b).replace(/^-+|-+$/g,'');
}
const NOUNISH=new Set(['Substantiv','Toponym','Nachname','Vorname','Eigenname','Familienname']);
const wrongCase=(e,w)=>/^[a-zäöüß]/.test(w)&&/^[A-ZÄÖÜ]/.test(e.word||'')&&(e.parts||[]).length>0&&(e.parts||[]).every(p=>NOUNISH.has(p.pos));
const hasArabic=e=>(e.parts||[]).some(p=>(p.senses||[]).some(s=>s.ar));
function remember(k,de0,ar){const cache=store.get('dt_lookups_v1',{});cache[k]={...(cache[k]||{}),de:de0,ar,n:((cache[k]&&cache[k].n)||0)+1,last:Date.now()};store.set('dt_lookups_v1',cache)}
/* separable verbs: «Ich stehe früh auf» → aufstehen, whether she taps «stehe» or «auf». The clause must end with the
   particle and particle+verb must be a dictionary verb, so «Ich warte auf dich» stays «warten». All local, no Gemini. */
const SEP_PARTS=new Set('ab an auf aus bei dabei dagegen dazu durch ein empor entgegen fern fest fort frei her herab heran herauf heraus herbei herein herüber herum herunter hervor hin hinab hinauf hinaus hinein hinüber hinunter hinweg hinzu kennen los mit nach nieder statt teil um vor voran voraus vorbei weg weiter wieder zu zurecht zurück zusammen übrig'.split(' '));
const isVerbPart=p=>p.pos!=='Adverb'&&/verb$/i.test(p.pos||'');
const IRR=(()=>{const m={};for(const[l,fs]of Object.entries({"sein": "bin bist ist sind seid war warst waren wart gewesen sei", "haben": "habe hast hat habt hatte hattest hatten hattet gehabt", "werden": "werde wirst wird werdet wurde wurdest wurden wurdet geworden", "können": "kann kannst könnt konnte konntest konnten gekonnt", "müssen": "muss musst müsst musste musstest mussten", "dürfen": "darf darfst dürft durfte durften", "wollen": "will willst wollt wollte wollten", "sollen": "soll sollst sollt sollte sollten", "mögen": "mag magst mögt mochte mochten möchte möchtest möchten", "wissen": "weiß weißt wisst wusste wussten gewusst", "gehen": "ging gingen gegangen", "kommen": "kam kamen gekommen", "sehen": "sieht siehst sah sahen gesehen", "geben": "gibt gibst gab gaben gegeben", "nehmen": "nimmt nimmst nahm nahmen genommen", "essen": "isst aß aßen gegessen", "fahren": "fährt fährst fuhr fuhren gefahren", "lesen": "liest las lasen gelesen", "sprechen": "spricht sprichst sprach sprachen gesprochen", "helfen": "hilft hilfst half halfen geholfen", "schlafen": "schläft schläfst schlief schliefen", "laufen": "läuft läufst lief liefen gelaufen", "tun": "tue tust tut tat taten getan", "bringen": "brachte brachten gebracht", "denken": "dachte dachten gedacht", "finden": "fand fanden gefunden", "bleiben": "blieb blieben geblieben", "schreiben": "schrieb schrieben geschrieben", "trinken": "trank tranken getrunken", "stehen": "stand standen gestanden", "sitzen": "saß saßen gesessen", "liegen": "lag lagen gelegen"}))for(const f of fs.split(' '))m[f]=l;return m})(); // common irregular forms → infinitive, so the dictionary answers without Gemini
async function verbLemmas(t,ko){ // infinitives a form can belong to: the form index, else regular endings (warte → warten)
  const w=t.toLowerCase(),out=[];
  if(IRR[w])out.push(IRR[w]);
  for(const e of await ko.d.lookup(w))if((e.parts||[]).some(isVerbPart)){const l=String(e.word||'').toLowerCase();if(!out.includes(l))out.push(l)}
  for(const c of[w+'n',w.replace(/(est|st|et|t|e|en|n)$/,'')+'en'])if(c.length>3&&!out.includes(c)&&(await ko.d.lookup(c)).some(e=>String(e.word||'').toLowerCase()===c&&(e.parts||[]).some(isVerbPart)))out.push(c);
  return out;
}
function clauseOf(text,pos){
  const B=/[.!?;:,„“"»«()\n]|\s(?:und|oder|aber|denn|sondern|doch)\s/gi;let a=0,b=text.length,m;
  while((m=B.exec(text))){if(m.index+m[0].length<=pos)a=m.index+m[0].length;else if(m.index>=pos){b=m.index;break}}
  return[...text.slice(a,b).matchAll(/[\p{L}-]+/gu)].map(x=>({w:x[0],i:a+x.index}));
}
async function sepVerb(at,ko){
  const toks=clauseOf(at.text,at.pos);if(toks.length<2)return null;
  const last=toks[toks.length-1],part=last.w.toLowerCase();if(!SEP_PARTS.has(part))return null;
  const me=toks.find(t=>t.i===at.pos);if(!me)return null;
  /* the finite verb is lowercase inside the clause; a capitalised word there is a noun or a name
     («Das Unternehmen … stellt … her» is herstellen, not her+unternehmen) — only the clause's first word may be capitalised */
  const verbish=t=>t===toks[0]||!/^[A-ZÄÖÜ]/.test(t.w);
  const rest=toks.slice(0,-1);const cands=(me===last?[rest[1],rest[0],...rest.slice(2)]:[me]).filter(t=>t&&verbish(t)).slice(0,8);
  for(const t of cands)for(const lem of await verbLemmas(t.w,ko)){
    const comp=part+lem;
    const es=(await ko.d.lookup(comp)).filter(e=>String(e.word||'').toLowerCase()===comp&&(e.parts||[]).some(isVerbPart)&&hasArabic(e));
    if(es.length)return{entries:es.map(e=>orderParts(e,comp)),verb:comp,finite:t.w,particle:last.w,pos:[[t.i,t.w.length],[last.i,last.w.length]]};
  }
  return null;
}
/* a capitalised first word that is a verb: «Kommst du …?», «Hast du …», «Geh …!» */
function verbFirst(at){
  if(!at||!at.text)return false;const t=at.text,pos=at.pos;let a=0;const re=/[.!?\n]/g;let m;while((m=re.exec(t))&&m.index<pos)a=m.index+1;
  if(/\p{L}/u.test(t.slice(a,pos)))return false;
  const end=t.slice(pos).search(/[.!?\n]/),tail=end<0?'':t[pos+end];const next=(t.slice(pos).match(/^[\p{L}-]+\s+(\p{L}+)/u)||[])[1]||'';
  return tail==='?'||tail==='!'||/^(ich|du|er|sie|es|wir|ihr|man)$/i.test(next);
}
async function lookup(word,context,at){
  const k=norm(word);
  const ko=await dictKO();
  if(ko&&at&&at.text){try{const sv=await sepVerb(at,ko);if(sv){const e=sv.entries[0],p=(e.parts||[])[0]||{};const s=(p.senses||[]).find(x=>x.ar)||{};remember(norm(sv.verb),headOf(e,p),s.ar||'');return{kind:'ko',entries:sv.entries,word:sv.verb,sep:sv}}}catch(e){console.warn('sep',e)}}
  if(ko){try{const ow=/^[A-ZÄÖÜ]/.test(word)&&verbFirst(at)?word.toLowerCase():word;let entries=(await ko.d.lookup(word)).map(e=>orderParts(e,ow));
    /* a lowercase word inside a sentence is not a noun or a name: the dictionary's form index sometimes maps
       it to one (sind → das Sind, hast → die Hast, schöne → Schöne). Such entries, and entries without any
       Arabic meaning, are skipped so the meaning comes from her sentence instead (Gemini). */
    const inSentence=String(context||'').trim().split(/\s+/).length>=3;
    const fit=entries.filter(e=>!(inSentence&&wrongCase(e,word))&&hasArabic(e));
    if(!fit.length&&inSentence&&/^[a-zäöüß]/.test(word))for(const lem of await verbLemmas(word,ko)){ // «warte» → warten: the dictionary first, Gemini only for words it does not have
      const es=(await ko.d.lookup(lem)).filter(e=>String(e.word||'').toLowerCase()===lem&&hasArabic(e)&&(e.parts||[]).some(isVerbPart));if(es.length){fit.push(...es.map(e=>orderParts(e,lem)));break}}
    if(fit.length||!S.key)entries=fit.length?fit:entries;else entries=[];
    if(entries.length){const e=entries[0],p=(e.parts||[])[0]||{};const s=(p.senses||[]).find(x=>x.ar)||{};remember(k,headOf(e,p),s.ar||'');return{kind:'ko',entries,word}}}catch{}}
  const map=await loadDict();let r=null;
  if(map){const x=map.get(k)||map.get(k.replace(/(en|e|n|s|er|es)$/,''));if(x)r={lemma:x.de,ar:x.ar,def_de:x.def,example_de:x.ex,src:'قائمتي'}}
  const cache=store.get('dt_lookups_v1',{});
  if(!r&&cache[k]&&cache[k].ar&&cache[k].src==='Gemini')r={lemma:cache[k].de,ar:cache[k].ar,def_de:cache[k].def,example_de:cache[k].ex,src:'محفوظ'};
  if(!r){r=await D.ask(`Erkläre das deutsche Wort "${word}" im Kontext: "${context}". Ist es im Satz Teil eines trennbaren Verbs (z. B. „stehe … auf“), dann gib als lemma das ganze Verb (aufstehen) und dessen Bedeutung. Gib NUR JSON: {"lemma":"Grundform, Nomen mit Artikel, Verben im Infinitiv","ar":"arabische Bedeutung (kurz)","def_de":"sehr einfache deutsche Erklärung","example_de":"kurzer Beispielsatz"}`,{temp:.2});r.src='Gemini'}
  /* Gemini named the dictionary form (sind → sein): show that dictionary entry, so the word is treated like any
     dictionary word (senses, gender, «+ كلماتي» per meaning, all its forms highlighted) */
  if(ko&&r&&r.lemma&&r.src!=='قائمتي'){try{const lem=String(r.lemma).replace(/^(der|die|das)\s+/i,'').trim();
    const es=(await ko.d.lookup(lem)).map(e=>orderParts(e,lem)).filter(e=>hasArabic(e)&&String(e.word||'').toLowerCase()===lem.toLowerCase());
    if(es.length){const e=es[0],p=(e.parts||[])[0]||{};const s=(p.senses||[]).find(x=>x.ar)||{};remember(k,headOf(e,p),s.ar||r.ar||'');return{kind:'ko',entries:es,word}}}catch{}}
  remember(k,r.lemma||word,r.ar);const c2=store.get('dt_lookups_v1',{});c2[k]={...c2[k],def:r.def_de,ex:r.example_de,src:r.src};store.set('dt_lookups_v1',c2);
  return{kind:'simple',r,word};
}
/* ---- repair collected words that were saved without an Arabic meaning, or under a wrong dictionary entry
   (a lowercase form like «sind» mapped to «das Sind»; or the German definition saved as the meaning) ---- */
const AR_RE=/[\u0621-\u064A]/;
const tokenIn=(ctx,k)=>{const m=String(ctx||'').match(new RegExp('(^|[^\\p{L}])('+String(k).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+')(?=[^\\p{L}]|$)','iu'));return m?m[2]:''};
const lookupWrong=(k,x)=>{const t=tokenIn(x.from&&x.from.ctx,k);const bare=String(x.de||'').replace(/^(der|die|das)\s+/i,'');return!!t&&/^[a-zäöüß]/.test(t)&&/^[A-ZÄÖÜ]/.test(bare)};
function trNeeds(){
  const L=store.get('dt_lookups_v1',{});
  const lks=Object.entries(L).filter(([k,x])=>x&&(!AR_RE.test(x.ar||'')||lookupWrong(k,x)));
  const ws=[...S.words.values()].filter(w=>!AR_RE.test(w.ar||''));
  return{lks,ws,total:lks.length+ws.length};
}
async function dictArabic(word,ctx){ // best dictionary entry with an Arabic meaning, or null
  const es=(await D.dictLookup(word)).map(e=>orderParts(e,word));
  const e=es.find(e=>!(ctx&&wrongCase(e,word))&&hasArabic(e));if(!e)return null;
  const p=(e.parts||[]).find(p=>(p.senses||[]).some(s=>s.ar))||{};const s=(p.senses||[]).find(s=>s.ar)||{};
  return{de:headOf(e,p),ar:s.ar,def:s.de||''};
}
D.repairTranslations=async()=>{
  const{lks,ws}=trNeeds();const L=store.get('dt_lookups_v1',{});const ask=[];let fixed=0;const done=new Set();
  for(const[k,x]of lks){const ctx=x.from&&x.from.ctx;const tok=tokenIn(ctx,k)||String(x.de||k).replace(/^(der|die|das)\s+/i,'');
    const r=await dictArabic(tok,ctx).catch(()=>null);
    if(r){L[k]={...L[k],de:r.de,ar:r.ar,def:r.def||L[k].def};done.add(k);fixed++}else ask.push({t:'l',k,word:tok,ctx})}
  for(const w of ws){if(w.lk&&lks.some(([k])=>k===w.lk))continue;
    const r=await dictArabic(w.de.replace(/^(der|die|das)\s+/i,''),'').catch(()=>null);
    if(r){D.updateWord({...w,ar:r.ar,def:w.def||(AR_RE.test(w.ar||'')?'':w.ar)||r.def});fixed++}else ask.push({t:'w',w,word:w.de.replace(/^(der|die|das)\s+/i,'')})}
  if(ask.length&&S.key){
    try{const r=await D.ask(`Gib für jedes deutsche Wort die Grundform (lemma: Nomen mit Artikel, Verben im Infinitiv), die kurze Arabische Bedeutung (ar), passend zum Satz, wenn einer angegeben ist, und eine sehr einfache deutsche Erklärung (def_de).
Wörter:
${ask.slice(0,40).map((x,i)=>`${i}: "${x.word}"${x.ctx?` — Satz: "${x.ctx}"`:''}`).join('\n')}
Gib NUR JSON: {"items":[{"i":0,"lemma":"","ar":"","def_de":""}]}`,{temp:0});
      for(const it of r.items||[]){const x=ask[+it.i];if(!x||!AR_RE.test(it.ar||''))continue;x.ok=1;fixed++;
        if(x.t==='l'){L[x.k]={...L[x.k],de:it.lemma||L[x.k].de,ar:it.ar,def:it.def_de||L[x.k].def,src:'Gemini'};done.add(x.k)}
        else D.updateWord({...S.words.get(x.w.id)||x.w,ar:it.ar,def:x.w.def||it.def_de||''})}
    }catch(e){console.warn('repair',e)}}
  store.set('dt_lookups_v1',L);
  /* cards that came from a repaired lookup follow it (new headword → a fresh card) */
  for(const w of[...S.words.values()]){if(!w.lk||!done.has(w.lk))continue;const x=L[w.lk];
    if(norm(x.de)===norm(w.de)){D.updateWord({...w,ar:x.ar,def:x.def||w.def});fixed++;continue}
    D.removeWord(w.id);const nw=D.addWord({de:x.de,ar:x.ar,src:w.src||null});if(nw)D.updateWord({...nw,from:w.from,lk:w.lk,def:x.def||''});fixed++}
  const left=ask.filter(x=>!x.ok).length;
  return{fixed,left,needKey:left>0&&!S.key};
};
function trFixCard(msg){
  const c=$('#trFix');if(!c)return;if(D.native&&D.native()!=='ar'){c.replaceChildren();return} // meanings are kept in her own language then
  const n=trNeeds().total;
  const st=h('p',{class:'tip',hidden:!msg,text:msg||''});
  const b=n?h('button',{class:'btn ghost',type:'button',text:'حدّثي الترجمات',onclick:async()=>{b.disabled=true;st.hidden=false;st.textContent='أحدّث الترجمات…';
    try{const r=await D.repairTranslations();trFixCard([`حُدّثت الترجمات: ${r.fixed}`,r.left?`بقيت بلا ترجمة: ${r.left}`:'',r.needKey?'أضيفي مفتاح Gemini لتحديث الباقي.':''].filter(Boolean).join(' · '))}
    catch(e){b.disabled=false;st.textContent=D.failMsg(e)}}}):null;
  c.replaceChildren(h('h3',{style:'margin:14px 0 4px;font-size:16px',text:'ترجمات كلماتي'}),h('p',{class:'why',style:'margin:0 0 6px',text:n?`${n} من كلماتكِ المحفوظة بلا ترجمة عربية أو محفوظة بمعنى خاطئ.`:'كل كلماتكِ المحفوظة لها ترجمة عربية.'}),b,st);
}
/* «في كلماتي» + «حذف» when the word is saved, «+ كلماتي» otherwise; repaints after add, delete and undo */
const inWords=(id,add,label='+ كلماتي',cls='mini')=>{const box=h('span',{class:'acts inw',style:'margin:0','data-wid':id});
  const all=()=>document.querySelectorAll('.inw').forEach(b=>b.dataset.wid===id&&b._paint&&b._paint()); // every meaning of the same word
  const paint=()=>box.replaceChildren(...(S.words.has(id)?[h('span',{class:'badge m',text:'في كلماتي'}),h('button',{class:'mini',type:'button',text:'حذف',title:'حذف من كلماتي',onclick:()=>D.deleteWord(id,all)})]
    :[h('button',{class:cls,type:'button',text:label,onclick:()=>{add();all()}})]));
  box._paint=paint;paint();return box};
function koView(res,context,close){
  const ko=DICT.ko;const box=h('div');
  const addBtn=(de0,ar)=>{const id='w'+D.hid(norm(de0)),saved=S.words.get(id);
    if(saved){const f=String(res.word||'').toLowerCase();if(f&&!(saved.forms||[]).includes(f))D.updateWord({...saved,forms:[...(saved.forms||[]),f].slice(-20)})} // the form she just met is highlighted from now on
    return inWords(id,()=>D.addWord({de:de0,ar,forms:[res.word]}))};
  const allSenses=[];
  for(const e of res.entries.slice(0,3))for(const p of e.parts||[]){
    const head=headOf(e,p);
    const ph=h('div',{class:'kpart'},h('div',{class:'acts',style:'margin:0;align-items:baseline'},de('b',head,'khead'+D.gcls(head,p.pos==='Substantiv'?p.genus:'')),p.plural?h('span',{class:'de why',style:'margin:0',text:'Pl. '+p.plural}):null,p.ipa?h('span',{class:'de why',style:'margin:0',text:'['+p.ipa+']'}):null,h('span',{class:'badge',text:POS_AR[p.pos]||p.pos||''}),D.sayBtn(head)));
    const senses=(p.senses||[]).filter(s=>s.ar||s.de);
    const list=h('ol',{class:'ksenses'});
    const nat=!D.native||D.native()==='ar';
    senses.forEach((s,i)=>{const mean=nat?s.ar:(s.de||s.ar);const li=h('li',{class:i>=4?'more':''},h('div',{class:'acts',style:'margin:0;justify-content:space-between;align-items:baseline'},nat?h('span',{class:'kar',text:s.ar||'—'}):de('span',s.de||'—','kar kdef'),mean?addBtn(head,mean):null),
      s.label?h('span',{class:'chip de',text:s.label}):null,nat&&s.de?h('div',{class:'why',dir:'ltr',style:'text-align:left'},de('span',s.de,'kdef')):null,s.ex?de('div','„'+s.ex+'“','kex'):null);
      allSenses.push({li,s,head});list.append(li)});
    ph.append(list);
    if(senses.length>4)ph.append(h('button',{class:'mini',type:'button',text:`كل المعاني (${senses.length})`,onclick:ev=>{list.classList.add('all');ev.currentTarget.remove()}}));
    box.append(ph);
  }
  const first=res.entries[0],fp=(first.parts||[])[0]||{};
  return h('div',{},h('div',{class:'sheet-top'},de('h3',headOf(first,fp),D.gcls(headOf(first,fp),fp.pos==='Substantiv'?fp.genus:'').trim()),h('button',{class:'mini',type:'button',text:'إغلاق',onclick:close})),
    res.word.toLowerCase()!==first.word.toLowerCase()?h('p',{class:'why',text:`«${res.word}» صيغة من «${first.word}»`}):null,
    box,
    h('div',{class:'acts'},h('button',{class:'btn ghost',type:'button',text:'خريطة الكلمة',onclick:()=>{close();D.graphOpen(first.word)}}),D.wordHasSource(first.word)?h('button',{class:'btn ghost',type:'button',text:'النص الأصلي',onclick:()=>{close();D.openSource(first.word)}}):null),
    h('p',{class:'hint',text:`المصدر: ${ko&&ko.title||'معجم DE-DE-AR'} · Wiktionary contributors، CC BY-SA 4.0. قد تحتوي بعض الترجمات على أخطاء.`}));
}
let tapT=0,lastTap={el:null,t:0,view:''};
/* ---- where a saved word came from: snapshot of the German text + the sentence + a way back ---- */
const SRCK='dt_srctexts_v1';
D.srcRef={};
const sentOf=(text,word)=>{const w=norm(String(word).replace(/^(der|die|das|sich)\s+/i,'')).split(' ')[0];const ss=text.split(/(?<=[.!?…])\s+|\n+/).map(x=>x.trim()).filter(Boolean);return(ss.find(x=>norm(x).includes(w))||'').slice(0,400)};
D.wordSource=word=>{
  const v=curView;let box=null;
  const popOpen=$('#dictpop')&&!$('#dictpop').hidden;
  if(lastTap.el&&lastTap.el.isConnected&&lastTap.view===v&&(popOpen||Date.now()-lastTap.t<60e3))box=lastTap.el.closest('.text,.stext,.scene,.msg,.lsec,.q,.exm,.bitem,.bridge,.task-card,.s-area,.card')||lastTap.el;
  const sec=$('#v-'+v);
  if(!box&&sec)box=sec.querySelector('.stext,.lsec[data-k=text] .text,.text.de,#log')||sec;
  if(!box)return null;
  const des=[...box.querySelectorAll('.de')].filter(e=>!e.closest('button,select,.sheet')&&!e.querySelector('.de'));const parts=[];const seen=new Set();
  for(const e of(box.matches('.de')?[box]:des)){const t=(e.textContent||'').replace(/\s+/g,' ').trim();if(t.length>1&&!seen.has(t)){seen.add(t);parts.push(t)}}
  let text=parts.join('\n').slice(0,4000);if(text.split(/\s+/).length<3)return null;
  const ref=D.srcRef[v]?D.srcRef[v]():null;const title=(ref&&ref.title)||D.activityLabel(v)||viewName(v);
  const hsh='s'+D.hid(text);const all=store.get(SRCK,{});if(!all[hsh]){all[hsh]={title,text,t:Date.now(),view:v,ref:ref&&ref.ref||null};
    const used=new Set([...[...S.words.values()].map(w=>w.src&&w.src.h),...Object.values(store.get('dt_lookups_v1',{})).map(x=>x.from&&x.from.h)].filter(Boolean));used.add(hsh);for(const k of Object.keys(all))if(!used.has(k))delete all[k];store.set(SRCK,all)}
  return{h:hsh,title,ctx:sentOf(text,word),view:v,t:Date.now()};
};
const findSaved=word=>{const k=norm(String(word).replace(/^(der|die|das)\s+/i,''));for(const w of S.words.values())if(norm(w.de.replace(/^(der|die|das)\s+/i,''))===k)return w;return null};
D.wordHasSource=word=>{const w=typeof word==='string'?findSaved(word):word;return!!(w&&w.src&&store.get(SRCK,{})[w.src.h])};
D.openSource=word=>{
  const w=typeof word==='string'?findSaved(word):word;if(!w||!w.src){toast('لم يُسجَّل مصدر لهذه الكلمة');return}
  const s=store.get(SRCK,{})[w.src.h];if(!s){toast('النص الأصلي لم يعد محفوظاً');return}
  const pop=$('#srcpop')||document.body.appendChild(h('div',{id:'srcpop',class:'sheet',role:'dialog','aria-modal':'true','aria-label':'النص الأصلي',onclick:ev=>{if(ev.target.id==='srcpop')pop.hidden=true}}));
  const close=()=>pop.hidden=true;
  const ref=s.ref;const can=ref&&((ref.t==='learn'&&D.learnOpen)||(ref.t==='read'&&D.readerOpen)||(ref.t==='story'&&D.storyOpen));
  const body=de('div',s.text,'text srctext');
  pop.replaceChildren(h('div',{class:'sheet-in'},h('div',{class:'sheet-top'},h('h3',{text:'النص الأصلي'}),h('button',{class:'mini',type:'button',text:'إغلاق',onclick:close})),
    h('p',{class:'why',style:'margin:0'},h('b',{text:s.title||''}),' · ',new Date(w.src.t||s.t).toLocaleDateString(D.locale?D.locale():'ar')),
    w.src.ctx?h('div',{class:'srcctx'},h('span',{class:'why',text:'الجملة: '}),de('div',w.src.ctx)):null,
    body,h('div',{class:'acts'},can?h('button',{class:'btn',type:'button',text:'افتحي المصدر',onclick:()=>{close();ref.t==='learn'?D.learnOpen(ref.id):ref.t==='read'?D.readerOpen(ref.id):D.storyOpen(ref.id)}}):null,D.sayBtn(w.src.ctx||s.text.slice(0,300)))));
  pop.hidden=false;
  setTimeout(()=>{const m=[...body.querySelectorAll('mark.kw')].filter(x=>x.dataset.wid===w.id);m.forEach(x=>x.classList.add('focus'));if(m[0])m[0].scrollIntoView({block:'center'})},120);
};
document.addEventListener('click',async e=>{
  const el=e.target.closest('.de');if(!el||el.closest('button,input,textarea,select,.sheet,a'))return;
  lastTap={el,t:Date.now(),view:curView};
  if(window.getSelection&&String(window.getSelection()).length>1)return;
  const w=wordAt(e);if(!w||w.length<2)return;
  const now=Date.now();if(now-tapT<400)return;tapT=now;
  dictOpen(w,el.textContent.slice(0,300),tapAt);
});
const sepClear=()=>{try{CSS.highlights&&CSS.highlights.delete('dt-sep')}catch{}};
function sepPaint(el,sv){
  try{if(!el||!window.Highlight||!CSS.highlights)return;const rs=[];
    for(const[a,n]of sv.pos){const tw=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let x,p=0,r=null;
      while((x=tw.nextNode())){const L=x.nodeValue.length;if(!r&&a<p+L){r=document.createRange();r.setStart(x,a-p)}if(r&&a+n<=p+L){r.setEnd(x,a+n-p);break}p+=L}
      if(r)rs.push(r)}
    if(rs.length)CSS.highlights.set('dt-sep',new Highlight(...rs))}catch{}
}
async function dictOpen(w,context='',at=null){
  sepClear();
  const pop=$('#dictpop')||document.body.appendChild(h('div',{id:'dictpop',class:'sheet',role:'dialog','aria-modal':'true',onclick:ev=>{if(ev.target.id==='dictpop'){pop.hidden=true;sepClear()}}}));
  const close=()=>{pop.hidden=true;sepClear()};
  const inner=h('div',{class:'sheet-in'},h('div',{class:'sheet-top'},de('h3',w),h('button',{class:'mini',type:'button',text:'إغلاق',onclick:close})),h('p',{class:'why',text:'أبحث…'}));
  /* «✎»: change the looked-up word (a wrong tap, a different form, a typo) and search again in the same sheet */
  const editable=()=>{const top=inner.querySelector('.sheet-top');if(!top||top.querySelector('.dedit'))return;
    const b=h('button',{class:'mini dedit',type:'button',text:'✎',title:'تعديل الكلمة','aria-label':'تعديل الكلمة',onclick:()=>{
      const inp=h('input',{type:'text',dir:'ltr',lang:'de',value:w,autocomplete:'off',autocapitalize:'off',spellcheck:'false','aria-label':'الكلمة'});
      const back=()=>{f.remove();top.hidden=false};
      const f=h('form',{class:'keyrow dedrow',onsubmit:ev=>{ev.preventDefault();const q=inp.value.trim();if(!q){inp.focus();return}if(q===w){back();return}dictOpen(q,context,null)}},
        inp,h('div',{class:'acts',style:'margin:0'},h('button',{class:'btn',type:'submit',text:'ابحثي'}),h('button',{class:'mini',type:'button',text:'إلغاء',onclick:back})));
      inp.addEventListener('keydown',ev=>{if(ev.key==='Escape'){ev.preventDefault();ev.stopPropagation();back()}});
      top.hidden=true;top.after(f);inp.focus();inp.select()}});
    top.lastElementChild.before(b)};
  editable();
  pop.replaceChildren(inner);pop.hidden=false;
  /* where she met the word (only right after a tap on German text): kept for the dictionary flashcards */
  let from=null;try{if(lastTap.el&&lastTap.el.isConnected&&lastTap.view===curView&&Date.now()-lastTap.t<5000)from=D.wordSource(w)}catch(e){console.warn(e)}
  try{
    const res=await lookup(w,context,at);
    if(from){const c=store.get('dt_lookups_v1',{}),k=norm(res.sep?res.word:w);if(c[k]){c[k].from=from;store.set('dt_lookups_v1',c)}}
    if(res.kind==='ko'){const v=koView(res,context,close);
      if(res.sep){v.firstChild.after(h('p',{class:'sepnote'},h('span',{text:'فعل منفصل:'}),' ',h('span',{class:'de',dir:'ltr',lang:'de',text:res.sep.finite+' … '+res.sep.particle})));if(at)sepPaint(at.el,res.sep)}
      inner.replaceChildren(v);editable();return}
    const r=res.r;
    inner.replaceChildren(h('div',{class:'sheet-top'},de('h3',r.lemma||w,D.gcls(r.lemma||w).trim()),h('button',{class:'mini',type:'button',text:'إغلاق',onclick:close})),
      h('p',{style:'font-size:22px;font-weight:700;margin:6px 0',text:r.ar||''}),
      r.def_de?de('p',r.def_de,'why'):null,r.example_de?de('p',r.example_de,'gap'):null,
      h('div',{class:'acts'},D.sayBtn(r.lemma||w),
        inWords('w'+D.hid(norm(r.lemma||w)),()=>D.addWord({de:r.lemma||w,ar:r.ar,forms:[w]}),'أضيفيها إلى كلماتي','btn'),
        h('button',{class:'btn ghost',type:'button',text:'خريطة الكلمة',onclick:()=>{close();D.graphOpen(r.lemma||w)}}),D.wordHasSource(r.lemma||w)?h('button',{class:'btn ghost',type:'button',text:'النص الأصلي',onclick:()=>{close();D.openSource(r.lemma||w)}}):null,
        S.prefs.dictUrl&&/\{w\}/.test(S.prefs.dictUrl)?h('a',{class:'mini',href:S.prefs.dictUrl.replace('{w}',encodeURIComponent(w)),target:'_blank',rel:'noopener',text:'افتحي في معجمي',style:'display:inline-flex;align-items:center;text-decoration:none'}):null),
      h('p',{class:'hint',text:'المصدر: '+r.src+(DICT.ko===null?' (معجم DE-DE-AR غير متاح حالياً)':' (الكلمة غير موجودة في المعجم)')}));
    editable();
  }catch(err){inner.lastChild.textContent=D.failMsg(err)}
}
D.dictOpen=dictOpen;

/* ---- dictionary for any word: search sheet (German ⇄ your language) + translate any selected text ---- */
const LATIN=/[A-Za-zÄÖÜäöüß]/,ARAB=/[\u0600-\u06FF]/;
async function toGerman(q,box){
  if(!S.key){box.replaceChildren(D.keyCard());return}
  box.replaceChildren(h('div',{class:'typing',text:'أبحث…'}));
  try{const r=await D.ask(`Übersetze ins Deutsche: "${q}" (Sprache automatisch erkennen). Gib die häufigsten deutschen Entsprechungen, vom üblichsten zum seltensten. Gib NUR JSON: {"items":[{"de":"Nomen mit Artikel, Verben im Infinitiv, oder kurze Wendung","pos":"Nomen|Verb|Adjektiv|Adverb|Wendung|andere","when_ar":"wann man es benutzt, kurz auf Arabisch","example_de":"kurzer Beispielsatz"}]} – höchstens 4 Einträge.`,{temp:.2});
    const items=(r.items||[]).filter(x=>x&&x.de);
    box.replaceChildren(...(items.length?items.map(x=>{return h('div',{class:'exm'},h('div',{},h('div',{class:'acts',style:'margin:0;align-items:baseline'},de('b',x.de,D.gcls(x.de).trim()),x.pos?h('span',{class:'badge',text:x.pos}):null),x.when_ar?h('div',{class:'why',style:'margin:0',text:x.when_ar}):null,x.example_de?de('div',x.example_de,'why'):null),
      h('div',{class:'acts',style:'margin:0'},D.sayBtn(x.de),h('button',{class:'mini',type:'button',text:'المعجم',onclick:()=>{dictSearchClose();dictOpen(x.de.replace(/^(der|die|das)\s+/i,''),x.example_de||'')}}),inWords('w'+D.hid(norm(x.de)),()=>D.addWord({de:x.de,ar:q}))))}):[h('p',{class:'why',text:'لم أجد ترجمة.'})]));
  }catch(e){box.replaceChildren(h('p',{class:'why',text:D.failMsg(e)}))}
}
function dictSearchClose(){const p=$('#dictsearch');if(p)p.hidden=true}
function dictSearch(pre=''){
  const pop=$('#dictsearch')||document.body.appendChild(h('div',{id:'dictsearch',class:'sheet',role:'dialog','aria-modal':'true','aria-label':'المعجم',onclick:ev=>{if(ev.target.id==='dictsearch')pop.hidden=true}}));
  let dir='auto';const out=h('div',{class:'dsres'});
  const inp=h('input',{type:'search',dir:'auto',autocomplete:'off',spellcheck:'false',enterkeyhint:'search','aria-label':'كلمة',placeholder:'اكتبي كلمة بالألمانية أو بالعربية أو بالإنجليزية'});
  const dirs=h('div',{class:'chips'},[['auto','تلقائي'],['from','من الألمانية'],['to','إلى الألمانية']].map(([v,t])=>h('button',{class:'chip',type:'button','aria-pressed':String(v===dir),text:t,onclick:ev=>{dir=v;[...dirs.children].forEach(c=>c.setAttribute('aria-pressed',String(c===ev.currentTarget)))}})));
  const go=()=>{const q=inp.value.trim();if(!q)return;const toDe=dir==='to'||(dir==='auto'&&(ARAB.test(q)||!LATIN.test(q)));
    if(toDe)toGerman(q,out);else{pop.hidden=true;dictOpen(q.replace(/^(der|die|das)\s+/i,''),q)}};
  inp.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();go()}});
  const recent=Object.entries(store.get('dt_lookups_v1',{})).sort((a,b)=>(b[1].last||0)-(a[1].last||0)).slice(0,12);
  pop.replaceChildren(h('div',{class:'sheet-in'},h('div',{class:'sheet-top'},h('h3',{text:'المعجم'}),h('button',{class:'mini',type:'button',text:'إغلاق',onclick:()=>pop.hidden=true})),
    h('div',{class:'keyrow'},inp,h('button',{class:'btn',type:'button',text:'ترجمي',onclick:go})),dirs,
    h('p',{class:'hint',text:'كلمة ألمانية: تفتح في معجم DE-DE-AR. كلمة عربية أو إنجليزية: تُترجَم إلى الألمانية. ويمكنكِ تحديد أي كلمة في التطبيق ثم الضغط على «ترجمي».'}),
    out,h('div',{class:'acts'},dictCardsBtn()),recent.length?h('div',{},h('h4',{text:'بحثتِ مؤخراً',style:'margin:12px 0 6px'}),h('div',{class:'chips'},recent.map(([k,x])=>h('button',{class:'chip de',type:'button',text:x.de||k,onclick:()=>{pop.hidden=true;dictOpen(x.de||k)}})))):null));
  pop.hidden=false;if(pre){inp.value=pre;go()}else setTimeout(()=>inp.focus(),50);
}
D.dictSearch=dictSearch;
/* «بطاقاتي (n)»: the dictionary words due now (promotes today's dose first) */
function dictCardsBtn(cls='btn ghost'){
  if(!D.dictCards||!D.memDictList)return null;D.dictCards.promote();const n=D.memDictList().length;
  return h('button',{class:cls,type:'button',text:`بطاقاتي (${n})`,disabled:!n,onclick:()=>{for(const id of['dictsearch','dictpop'])if($('#'+id))$('#'+id).hidden=true;show('review','cards');if(!D.memStartDict())toast('لا بطاقات مستحقة الآن')}})}
D.dictCardsBtn=dictCardsBtn;
document.addEventListener('click',e=>{if(e.target.closest('[data-dict]'))dictSearch()});
/* any selected text, anywhere: a floating "translate" chip */
let selTimer=0;
document.addEventListener('selectionchange',()=>{clearTimeout(selTimer);selTimer=setTimeout(()=>{
  const sel=window.getSelection();const t=String(sel||'').replace(/\s+/g,' ').trim();let chip=$('#selchip');
  const node=sel&&sel.anchorNode;const el=node&&(node.nodeType===1?node:node.parentElement);
  if(!t||t.length>60||t.split(' ').length>5||(el&&el.closest('input,textarea,#selchip'))){if(chip)chip.hidden=true;return}
  if(!chip){chip=h('button',{id:'selchip',type:'button'});document.body.append(chip)}
  chip.replaceChildren(h('span',{'aria-hidden':'true',text:'⇄'}),h('span',{text:'ترجمي: '}),h('b',{dir:'auto',text:t.length>24?t.slice(0,24)+'…':t}));
  chip.onclick=()=>{chip.hidden=true;const ctx=el?el.textContent.slice(0,300):'';try{sel.removeAllRanges()}catch{}
    if(LATIN.test(t)&&!ARAB.test(t)&&t.split(' ').length===1)dictOpen(t.replace(/[^A-Za-zÄÖÜäöüß-]/g,''),ctx);else dictSearch(t)};
  chip.hidden=false;
},250)});

/* =================== settings =================== */
const status=(t,ok)=>{const s=$('#keyStatus');s.textContent=t;s.className='status '+(ok?'ok':'no')};
async function refreshModels(quiet){
  try{const m=await D.loadModels();
    const sel=$('#model');sel.replaceChildren(...m.text.map(x=>h('option',{value:x.id,text:x.label})));if(!m.text.length)sel.append(h('option',{value:'gemini-flash-lite-latest',text:'gemini-flash-lite-latest'}));
    sel.value=m.text.some(x=>x.id===S.model)?S.model:sel.options[0].value;S.model=sel.value;store.set('dt_model_v2',S.model);
    const ls=$('#liveModel');ls.replaceChildren(...m.live.map(x=>h('option',{value:x.id,text:x.label})));if(!m.live.length)ls.append(h('option',{value:'gemini-2.5-flash-native-audio-preview-12-2025',text:'gemini-2.5-flash-native-audio-preview-12-2025'}));
    ls.value=m.live.some(x=>x.id===S.liveModel)?S.liveModel:ls.options[0].value;S.liveModel=ls.value;store.set('dt_livemodel_v1',S.liveModel);S.ttsModel=m.tts[0]||'';
    status('متصل ✓',true);if(!quiet)toast('تمّ الحفظ والاتصال');D.emit();return{ok:true};
  }catch(err){status('المفتاح غير صالح',false);if(!quiet)toast(D.failMsg(err));return{ok:false,err}}
}
/* one way to save a key, used by the key sheet (js/ux.js): a key Google refuses is not kept; a network problem keeps it */
D.setKey=async k=>{const prev=S.key;S.key=k;store.set('dt_key',k);status('يتحقّق …',true);const r=await refreshModels(true);
  if(!r.ok&&r.err&&r.err.code==='bad_key'){S.key=prev;store.set('dt_key',prev||'');if(prev)refreshModels(true);else status('',true);return r}
  D.emit();return r};
/* Gemini key: «احصلي على المفتاح» opens AI Studio; back in the app, «الصقي المفتاح» pulses and reads the clipboard.
   A pasted key is checked and saved at once, so there is no field to find and no «حفظ» to press. */
/* a first, offline look at the format only; whether the key works is checked by asking Google for the models list.
   Google AI Studio gives two formats: the classic «AIza…» (39 characters) and, for newer accounts, «AQ.…» (longer) */
const KEY_RE=/^(AIza[0-9A-Za-z_-]{30,45}|AQ\.[0-9A-Za-z_.-]{20,300})$/;
const KEY_BAD='هذا ليس مفتاح Gemini: المفتاح يبدأ بـ AIza أو بـ AQ. كما يظهر في Google AI Studio.';
let keyAway=false;
const keyBack=()=>{if(!keyAway||document.visibilityState!=='visible')return;keyAway=false;
  const b=[...document.querySelectorAll('.keypaste')].find(x=>x.offsetParent);if(b){b.classList.remove('nudge');void b.offsetWidth;b.classList.add('nudge');b.focus()}};
document.addEventListener('visibilitychange',keyBack);window.addEventListener('focus',keyBack);
function keyTools(input,save,say){
  const take=v=>{v=(v||'').trim().replace(/\s+/g,'');if(!v)return;input.value=v;if(KEY_RE.test(v))save(v);else say(KEY_BAD,false)};
  const paste=h('button',{class:'btn keypaste',type:'button',text:'الصقي المفتاح'});
  paste.addEventListener('click',async()=>{paste.classList.remove('nudge');let v='';try{v=await navigator.clipboard.readText()}catch{}
    if(v)take(v);else{input.focus();say('لم أستطع قراءة الحافظة: اضغطي مطوّلاً على الحقل واختاري «لصق».',false)}});
  input.addEventListener('paste',e=>{const v=e.clipboardData&&e.clipboardData.getData('text');if(v){e.preventDefault();take(v)}});
  const get=h('a',{class:'btn ghost',href:'https://aistudio.google.com/apikey',target:'_blank',rel:'noopener',text:'احصلي على المفتاح',onclick:()=>{keyAway=true}});
  return h('div',{class:'keyacts'},get,paste);
}
const keyMsg=(t,ok)=>{const m=$('#keyMsg');m.textContent=t;m.className='hint keymsg '+(ok?'ok':'no')};
const saveKey=k=>{S.key=k;store.set('dt_key',k);keyMsg('',true);status('يتحقّق …',true);refreshModels(false)};
$('#keyActs').replaceWith(keyTools($('#key'),saveKey,keyMsg));
D.keyTools=keyTools;D.KEY_RE=KEY_RE;D.KEY_BAD=KEY_BAD;
$('#keyForm').addEventListener('submit',e=>{e.preventDefault();const k=$('#key').value.trim().replace(/\s+/g,'');if(!k)return;if(!KEY_RE.test(k)){keyMsg(KEY_BAD,false);return}saveKey(k)});
$('#model').addEventListener('change',()=>{S.model=$('#model').value;store.set('dt_model_v2',S.model)});
$('#liveModel').addEventListener('change',()=>{S.liveModel=$('#liveModel').value;store.set('dt_livemodel_v1',S.liveModel)});
$('#goal').addEventListener('change',()=>{const p=D.P();D.saveProfile({...p,goalMin:+$('#goal').value})});
$('#voice').addEventListener('change',()=>D.savePrefs({voice:$('#voice').value}));
/* «سرعة التحدث»: one speed for coach, texts, stories and listening; the listening bar changes the same value */
D.syncRate=()=>{const r=String(D.speakRate()),s=$('#rate');if(s)s.value=[...s.options].some(o=>o.value===r)?r:'1'};D.syncRate();
$('#rate').addEventListener('change',()=>D.savePrefs({rate:+$('#rate').value}));
/* «الانتقال التلقائي» (js/flow.js): on unless she turned it off */
$('#sounds').checked=S.prefs.sounds!==false;$('#sounds').addEventListener('change',e=>{D.savePrefs({sounds:e.target.checked});if(e.target.checked&&D.chime)D.chime(true,{force:true})});
$('#autoNext').checked=S.prefs.autoNext!==false;$('#autoNext').addEventListener('change',e=>{D.savePrefs({autoNext:e.target.checked});if(!e.target.checked&&D.flowBarClose)D.flowBarClose()});
/* «كمية النص على الأسطوانة» (كتاب يوتيوب): scales the drum's height and how many sentences it shows; 1.2 = default */
const DRK=[1,1.2,1.45,1.75];D.drumK=()=>DRK.includes(+S.prefs.drumSize)?+S.prefs.drumSize:1.2;
const drkApply=()=>document.documentElement.style.setProperty('--drk',D.drumK());drkApply();
/* D.drumSet: also used by the «⋯» menu of the YouTube book, so both selects stay in step */
D.drumSet=k=>{D.savePrefs({drumSize:+k});drkApply();$('#drumSize').value=String(D.drumK())};D.DRK=DRK;
$('#drumSize').value=String(D.drumK());$('#drumSize').addEventListener('change',e=>D.drumSet(e.target.value));
$('#rateTry').addEventListener('click',e=>{e.preventDefault();D.speak('Guten Tag! Wie geht es Ihnen heute?')});
function fillVoices(){const sel=$('#voice'),cur=S.prefs.voice||'';sel.replaceChildren(h('option',{value:'',text:'تلقائي'}),...(speechSynthesis.getVoices()||[]).filter(v=>/^de/i.test(v.lang)).map(v=>h('option',{value:v.name,text:v.name+' ('+v.lang+')'})));sel.value=[...sel.options].some(o=>o.value===cur)?cur:''}
if('speechSynthesis'in window){fillVoices();speechSynthesis.addEventListener('voiceschanged',fillVoices)}
function setLang(k,fromOnb){if(k===D.lang())return;D.savePrefs({lang:k});const p=S.profile;if(fromOnb&&p&&!p.native)D.saveProfile({...p,native:k==='en'?'en':'ar'});if(fromOnb)store.set('dt_onb_native',k==='en'?'en':'ar');location.reload()}
D.setLang=setLang;
const langPick=fromOnb=>h('div',{class:'langpick',role:'group','aria-label':'لغة الواجهة'},Object.entries(D.LANGS).map(([k,t])=>h('button',{type:'button',class:'gopt','aria-pressed':String(D.lang()===k),'data-noi18n':'',lang:k,onclick:()=>setLang(k,fromOnb)},h('b',{text:t}))));
function langCard(){
  const c=$('#langCard');if(!c)return;const p=D.P();const cur=p.native||'ar';
  const nat=h('select',{'aria-label':'لغتي الأم'},h('option',{value:'ar',text:'العربية','data-noi18n':''}),h('option',{value:'en',text:'English','data-noi18n':''}),h('option',{value:'other',text:'لغة أخرى'}));nat.value=cur;
  const other=h('input',{type:'text',value:p.nativeOther||'',placeholder:'اكتبي اسم لغتكِ','aria-label':'اكتبي اسم لغتكِ',hidden:cur!=='other'});
  nat.addEventListener('change',()=>{other.hidden=nat.value!=='other';D.saveProfile({...D.P(),native:nat.value,nativeSet:true})});
  other.addEventListener('change',()=>D.saveProfile({...D.P(),native:'other',nativeOther:other.value.trim(),nativeSet:true}));
  c.replaceChildren(h('h2',{class:'h2',style:'margin-top:0',text:'اللغة'}),h('p',{class:'why',style:'margin:0',text:'لغة الواجهة'}),langPick(false),
    h('p',{class:'hint',text:'تُكتب الشروحات والتصحيحات والترجمات بلغة الواجهة.'}),h('p',{class:'hint',text:'تغيير اللغة يعيد تحميل التطبيق.'}),
    h('label',{class:'fld'},h('span',{text:'لغتي الأم'}),nat),other);
}
function renderSettings(){
  D.noGermanVoice().then(n=>{let w=$('#noDeVoice');const lab=$('#voice').closest('label');if(!w){w=h('p',{id:'noDeVoice',class:'tip',role:'note',text:D.NO_DE_VOICE});lab.after(w)}w.hidden=!n});
  const p=D.P();$('#goal').value=String(p.goalMin||10);
  const gs=D.profGoals().map(g=>g.t);
  $('#profSum').textContent=`${[D.nameAr(),D.nameLat()].filter(Boolean).join(' / ')||p.name||'بلا اسم'} · المستوى ${p.level||'A2'}${p.prof?' · '+p.prof:''}${gs.length?' · الأهداف: '+gs.join('، '):''}${p.other?'، '+p.other:''}`;
  langCard();trFixCard();
  $('#dictUrl').value=S.prefs.koBase||S.prefs.dictUrl||'';dictStatus(false);D.sharedSettings&&D.sharedSettings();
  const cur=p.gender||'';$('#genderSet').replaceChildren(...[['f','بصيغة المؤنث','«ابدئي، أحسنتِ»'],['m','بصيغة المذكر','«ابدأ، أحسنتَ»']].map(([v,t,d])=>h('button',{type:'button',class:'gopt','aria-pressed':String(cur===v),onclick:()=>{if((D.P().gender||'f')===v)return;D.genderPreview=null;D.saveProfile({...D.P(),gender:v});D.applyGender&&D.applyGender();renderSettings();toast(v==='m'?'سأخاطبك بصيغة المذكر':'سأخاطبكِ بصيغة المؤنث')}},h('b',{text:t}),h('span',{text:d,'data-nog':''}))));
}
$('#editProf').addEventListener('click',openOnboarding);
$('#export').addEventListener('click',D.exportAll);
$('#import').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;try{const n=D.importAll(JSON.parse(await f.text()));const r=D.importAll.restored||0;$('#backupMsg').textContent=`تمّ الاستيراد (${n+r} عنصر).`;applyProfile();if(r)setTimeout(()=>location.reload(),1200)}catch{$('#backupMsg').textContent='الملف غير صالح.'}e.target.value=''});
$('#dictForm').addEventListener('submit',async e=>{e.preventDefault();const u=$('#dictUrl').value.trim();
  if(!u||(/\/$/.test(u)&&!/\{w\}/.test(u))){D.savePrefs({koBase:u,dictUrl:''});DICT.koP=null;DICT.ko=undefined;await dictStatus(true);return}
  D.savePrefs({dictUrl:u});DICT.map=null;
  if(/\{w\}/.test(u)){toast('تمّ: سيظهر زر «افتحي في معجمي»');return}
  const m=await loadDict();toast(m?`تمّ تحميل القائمة: ${m.size} كلمة`:'تعذّر تحميل الملف. تأكّدي من الرابط وصيغة الملف.')});
async function dictStatus(notify){const el=$('#dictStatus');if(!el)return;el.textContent='يتحقّق…';el.className='status';const ko=await dictKO();
  if(ko){el.textContent=`متصل ✓ ${ko.entries.toLocaleString(D.locale?D.locale():'ar')} مدخلاً`;el.className='status ok';if(notify)toast('المعجم متصل')}
  else{el.textContent='غير متاح';el.className='status no';if(notify)toast('تعذّر الوصول إلى بيانات المعجم')}}

/* =================== init =================== */
applyProfile();
if(S.key){$('#key').value=S.key;status('متصل',true);refreshModels(true)}else status('أضيفي المفتاح',false);
counts();
const start=(location.hash||'').slice(1);
show(VIEWS.includes(start)?start:'today');
/* a link straight to a screen whose script loads after this one (#path, #progress …): render it again once every script is in */
if(VIEWS.includes(start)&&start!=='today')document.addEventListener('DOMContentLoaded',()=>{if(curView===start)show(start)},{once:true});
if(!S.profile)openOnboarding();
})();
