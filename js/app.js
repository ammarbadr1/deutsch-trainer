/* app.js — navigation, today, onboarding, chat + exam, pronunciation, review, notebook, dictionary, settings */
(()=>{
'use strict';
const D=window.DT,{$,h,de,store,today,addDays,norm,toast,LEVELS,TOPICS,GOALS,CATS,SKILLS,EXAM,S}=D;

/* =================== navigation =================== */
const VIEWS=['today','learnhub','path','grammar','learn','chat','live','skills','pron','genus','verbs','stories','bridge','graph','exam','review','book','progress','settings'];
/* ---- return to an interrupted activity (e.g. a lesson → another section → the same lesson); the way back is in back.js ---- */
const ACT={};let curView='';
const viewName=v=>{const b=document.querySelector(`.tabs [data-v="${v}"]`);return b?b.firstChild.textContent.trim():({settings:'الإعدادات',live:'مكالمة صوتية'}[v]||v)};
/* a step of the path that uses this screen's parts (js/over.js) is an activity of the path */
const actOf=v=>D.stepView&&D.stepView()===v?'path':v;
D.activityStart=(view,label,resume)=>{view=actOf(view);ACT[view]={...(ACT[view]||{}),label,t:Date.now(),resume};pill()};
D.activityDone=view=>{delete ACT[actOf(view)];pill()};
D.activityLabel=view=>ACT[view]&&ACT[view].label;
/* «أكملي: …» sits in the page under the navigation, not over the content (re-audit 2026-12-22): on the first screen
   she opens after leaving the activity, and on «اليوم»; × forgets it */
let pillAt='';
function pill(){
  let el=$('#backpill');
  const target=Object.keys(ACT).filter(v=>v!==curView).sort((a,b)=>ACT[b].t-ACT[a].t)[0];
  if(!target){if(el)el.hidden=true;pillAt='';return}
  if(!pillAt||!ACT[pillAt.split('|')[0]]||pillAt.split('|')[0]!==target)pillAt=target+'|'+curView;
  const here=curView==='today'||pillAt.split('|')[1]===curView;
  if(!el){el=h('div',{id:'backpill',class:'wrap',role:'region','aria-label':'نشاط لم يكتمل'});const nr=$('.navrow');if(nr)nr.after(el);else document.body.append(el)}
  /* «خذي استراحة» already offers it on «اليوم» (js/rest.js): not twice */
  const paused=curView==='today'&&D.rest&&D.rest.list().some(x=>x.t>=ACT[target].t);
  if(!here||paused){el.hidden=true;return}
  el.replaceChildren(h('button',{class:'bp-go',type:'button',onclick:()=>resume(target)},h('span',{'aria-hidden':'true',text:'↩'}),h('span',{text:'أكملي: '+ACT[target].label})),
    h('button',{class:'bp-x',type:'button','aria-label':'إخفاء',text:'×',onclick:()=>{delete ACT[target];pill()}}));
  el.hidden=false;
}
function resume(v){const y=(ACT[v]&&ACT[v].y)||0;show(v,undefined,{restore:true});requestAnimationFrame(()=>window.scrollTo({top:y}))}
/* four main sections; «أتعلّم» holds everything for learning and using German, its first screen is an overview of cards */
/* parts a language does not use (LANG.has in pack/lang.js) disappear from the menus */
const VIEW_PART={exam:'exam',bridge:'bridge',pron:'pronlab',stories:'stories'};
const hasView=v=>v==='genus'?!!LANG.GENUS:v==='verbs'?!!LANG.VERBS:!VIEW_PART[v]||LANG.has[VIEW_PART[v]]!==false;D.hasView=hasView;
for(const v of[...Object.keys(VIEW_PART),'genus','verbs'])if(!hasView(v)){document.querySelectorAll(`.tabs [data-v=${v}],[data-go=${v}]`).forEach(b=>b.remove())}
const HUBS={"today": ["today"], "learn": ["learnhub", "path", "grammar", "learn", "stories", "chat", "live", "pron", "genus", "verbs", "skills", "bridge", "exam"], "review": ["review", "book", "graph"], "progress": ["progress"]};
const hubOf=v=>Object.keys(HUBS).find(k=>HUBS[k].includes(v))||(v==='settings'?'progress':'');
function revealTab(){const t=$('.tabs'),b=t&&t.querySelector('button[aria-selected=true]');if(!b)return;const r=b.getBoundingClientRect(),tr=t.getBoundingClientRect();if(r.left<tr.left+8||r.right>tr.right-8)t.scrollBy({left:(r.left+r.width/2)-(tr.left+tr.width/2),behavior:'smooth'})}
function show(v,sub,opt={}){
  if(!hasView(v))v='learnhub';
  if(curView&&curView!==v){
    if(opt.user&&D.flowBarClose)D.flowBarClose(); // she went elsewhere: no step starts behind her back
    if(ACT[curView])ACT[curView].y=window.scrollY;
  }
  const keep=opt.restore||(opt.user&&ACT[v]&&!sub&&v!=='book');
  if(curView&&(curView!==v||!keep))D.quiet();
  if((v==='chat'||v==='live')&&D.talkHome)D.talkHome({end:false}); // a lesson was using it (js/talk.js)
  D.overHome&&D.overHome(); // or a sheet over it (js/over.js)
  if(D.stepView&&D.stepView()===v)D.stepHome(); // or a step of the path
  D.navEnter(v,opt);
  curView=v;document.body.dataset.view=v;D.viewSeq=(D.viewSeq||0)+1;
  D.track?.screen(v,sub,opt.user?'tab':opt.nav||opt.restore?'back':'link');
  if(v==='book')bookSub=sub||bookSub||'mistakes';
  for(const b of document.querySelectorAll('.tabs button'))b.setAttribute('aria-selected',(b.dataset.v===v&&(!b.dataset.sub||b.dataset.sub===bookSub))||(b.dataset.also||'').split(' ').includes(v));
  revealTab();
  {const hub=hubOf(v);document.body.dataset.hub=hub||'none';
   for(const b of document.querySelectorAll('.bnav [data-hubgo]')){const on=b.dataset.hubgo===hub;b.classList.toggle('on',on);if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')}
   if(hub){const last=store.get('dt_hublast_v1',{});last[hub]=v;store.set('dt_hublast_v1',last)}}
  for(const s of VIEWS){const el=$('#v-'+s);if(el)el.hidden=s!==v}
  pill();
  if(keep){try{history.replaceState(history.state,'','#'+v)}catch{}const a=ACT[v];if(a&&a.resume)try{a.resume()}catch(e){console.error(e)}if(!opt.restore)window.scrollTo({top:(a&&a.y)||0});return}
  if(!S.key&&['chat','live','exam'].includes(v)&&D.needKey)D.needKey($('#v-'+v),{quiet:true});
  if(v==='today')renderToday();
  if(v==='learnhub')learnHub();
  if(v==='review')reviewTab(sub||'cards');
  if(v==='book')bookTab(bookSub);
  if(v==='settings'){renderSettings();if(sub&&D.settingsOpen)D.settingsOpen(sub)}
  if(v==='skills'&&window.DT.skillsShow)window.DT.skillsShow(sub);
  if(v==='path'&&D.pathShow)D.pathShow();
  if(v==='grammar'&&D.grammarShow)D.grammarShow();
  if(v==='pron'&&D.pronLabShow)D.pronLabShow(sub);
  if(v==='genus'&&D.genusShow)D.genusShow();
  if(v==='verbs'&&D.verbsShow)D.verbsShow();
  if(v==='graph'&&D.graphShow)D.graphShow();
  if(v==='stories'&&D.storiesShow)D.storiesShow();
  if(v==='bridge'&&D.bridgeShow)D.bridgeShow(sub);
  if(v==='learn'&&D.learnShow)D.learnShow();
  if(v==='progress'&&D.progressShow)D.progressShow(sub);
  try{history.replaceState(history.state,'','#'+v)}catch{}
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
/* «مقترح لكِ»: two shortcuts that follow her goals */
const SUGG={dtz:['exam','امتحان DTZ','تدرّبي على أجزاء الامتحان الشفهي',1],citizen:['exam','امتحان DTZ','تدرّبي على أجزاء الامتحان الشفهي',1],cert:['skills-read','قراءة بمستوى الشهادة','نصوص وأسئلة مثل الامتحان'],
  work:['chat','مقابلة عمل','حوار مع المدرّب عن العمل',1],prof:['chat','لغة مهنتكِ','حوار مع المدرّب عن تخصّصكِ',1],study:['skills-write','كتابة','رسائل ونصوص قصيرة'],
  kids:['skills-read','رسائل المدرسة','اقرئي رسالة أو إعلاناً من الحياة اليومية'],office:['skills-read','رسائل رسمية','اقرئي رسالة من دائرة رسمية'],health:['chat','عند الطبيب','حوار عن المواعيد والأعراض',1],
  daily:['skills-listen','استماع يومي','حوار قصير من الحياة اليومية'],social:['live','مكالمة صوتية','تكلّمي بلا خوف مع المدرّب',1],speak:['pron','النطق','الأصوات الصعبة وتحليل نطقكِ']};
const lhGo=v=>{if(v==='yt'&&D.ytHome)return D.ytHome();if(v==='song'&&D.songHome)return D.songHome();if(v==='learn'&&D.learnTop)D.learnTop();const[a,b]=v.split('-');show(a,b)};
/* «أتعلّم» is one page (Ammar, 2026-12-24, UX roadmap 0.4): the two journeys side by side and the same size, then the tools to
   practise, one suggestion with its reason, and the knowledge to read. Every screen keeps its own place; none is gone. */
const LP=[
  ['تدرّبي',1,[['chat','تكلّمي','محادثة · مكالمة · النطق','💬',1],['skills','مهارات','استماع · قراءة · كتابة','🎧'],['exam','DTZ','أجزاء الامتحان الشفهي','📝',1],
    ['verbs','الأفعال','الشاذة والمنفصلة','🔁'],['genus','جنس الكلمة',(LANG.GENUS&&LANG.GENUS.cats||[]).map(c=>c.de).join(' · ')||'جنس الأسماء','🎨']]],
  ['اعرفي',2,[['grammar','القواعد','فهرس A1–C2','📘'],['bridge','التعابير','ما لا يُترجم حرفياً','💡'],['stories','القصص','قصة تسير حسب قراراتكِ','📖',1]]]];
function learnHub(){
  const n=D.pathNext&&D.pathNext(),p=D.loadPath&&D.loadPath(),u=p&&p.units.find(x=>!x.complete),lv=(p&&p.level)||D.P().level||'A2';
  const kindOf=v=>({'skills-listen':'listen','skills-read':'read','skills-write':'write',chat:'chat'})[v];
  const tile=(v,t,d,ic,k)=>{const o=kindOf(v)&&D.pathOpenFor&&D.pathOpenFor(kindOf(v));
    return h('button',{type:'button',class:'lh-tile','data-lh':v,onclick:()=>lhGo(v)},h('i',{'aria-hidden':'true',text:ic}),
      h('span',{},h('b',{text:t}),h('small',{text:d}),o?h('small',{class:'lh-pathtag',text:'يُحسب للوحدة '+o.no}):null,k&&!S.key?h('small',{class:'lh-key',text:'يحتاج مفتاح Gemini'}):null))};
  /* one suggestion from her first goal that has one, with the goal as its reason */
  let sg=null;for(const id of D.P().goals||[]){const x=SUGG[id];if(x&&hasView(x[0].split('-')[0])){const g=(D.GOALS||[]).find(y=>y.id===id);sg={x,why:g?g.t:''};break}}
  const vis=([v])=>hasView(v);
  $('#lh-body').replaceChildren(
    h('div',{class:'lh-grp','data-g':'0'},h('h3',{text:'رحلاتي'}),h('div',{class:'lh-j'},
      h('button',{type:'button',class:'lh-path','data-lh':'path',onclick:()=>show('path')},h('small',{text:'مساري · '+lv}),
        h('b',{text:u?`الوحدة ${u.no||u.i+1} من ${p.units.length}`:p?`أكملتِ وحدات ${lv}`:'ابدئي مساركِ'}),h('span',{text:'منهج منظّم من A1 إلى C2'}),h('em',{text:'أين وصلتِ ←'})),
      h('button',{type:'button',class:'lh-own','data-lh':'learn',onclick:()=>lhGo('learn')},h('small',{text:'من محتواكِ'}),
        h('b',{text:'تعلّمي مما تختارينه'}),h('span',{text:'فيديو، أغنية، نص أو رابط'}),h('em',{text:'افتحي ←'})))),
    ...LP.map(([g,i,xs])=>h('div',{class:'lh-grp','data-g':String(i)},h('h3',{text:g}),h('div',{class:'lh-tiles'},xs.filter(vis).map(x=>tile(...x))),
      i===1&&sg?h('button',{type:'button',class:'lh-sugg','data-lh':sg.x[0],onclick:()=>lhGo(sg.x[0])},h('b',{text:'مقترح لكِ: '}),h('span',{text:sg.x[1]+(sg.why?'، لأن هدفكِ: '+sg.why:'')}),h('span',{class:'lh-go-s','aria-hidden':'true',text:'←'})):null)));
  void n;D.applyGender&&D.applyGender();
}

/* =================== today =================== */
const DAYN=['أحد','إثنين','ثلاثاء','أربعاء','خميس','جمعة','سبت'];
/* asks for one missing detail in place: the Latin name ('lat'), the Arabic name ('ar') or the form of address ('gender') */
function nameAsk(kind,after){
  const lat=kind==='lat',skip=()=>{store.set('dt_namefix_skip',{...skipped(),[kind]:true});card.remove()};
  const done=x=>{D.saveProfile({...S.profile,...x});card.remove();after&&after()};
  const inp=kind==='gender'?null:h('input',{type:'text',dir:lat?'ltr':'rtl',lang:lat?'en':'ar','aria-label':lat?'الاسم بالأحرف اللاتينية':'الاسم بالعربية',placeholder:D.isMale&&D.isMale()?(lat?'Samer':'سامر'):(lat?'Salma':'سلمى'),autocomplete:lat?'given-name':'off','data-noi18n':''});
  const save=()=>{const v=inp.value.trim();
    if(lat?!D.isLatinName(v):!D.isArabicName(v)){toast(lat?NAME_MSG.lat:NAME_MSG.ar);return}
    done(lat?{nameLat:v}:{name:v,nameLat:D.nameLat()})};
  const card=h('div',{class:'card namefix'},
    h('p',{style:'margin:0 0 4px;font-weight:700',text:!inp?'كيف نخاطبك؟':lat?'اكتبي اسمكِ بالأحرف اللاتينية':'اكتبي اسمكِ بالعربية'}),
    h('p',{class:'why',style:'margin:0 0 8px',text:!inp?'ليكون كل نص في التطبيق وكل تصحيح بصيغة تناسبك.':lat?'حتى يُكتب صحيحاً في النصوص الألمانية وفي حديث المدرّب.':'حتى يظهر صحيحاً في واجهة التطبيق.'}),
    inp||genderPick('',v=>done({gender:v})),
    h('div',{class:'acts'},inp?h('button',{class:'btn',type:'button',text:'حفظ',onclick:save}):null,
      h('button',{class:'btn ghost',type:'button',text:'لاحقاً',onclick:skip})));
  return card;
}
const skipped=()=>{const v=store.get('dt_namefix_skip',null);return v===true?{lat:true,ar:true}:v||{}};
/* the two forms of address; only Arabic texts depend on them */
const genderPick=(cur,pick)=>h('div',{class:'goals'},[['f','بصيغة المؤنث','أنا امرأة: «ابدئي، أحسنتِ»'],['m','بصيغة المذكر','أنا رجل: «ابدأ، أحسنتَ»']].map(([v,t,d])=>h('button',{type:'button',class:'gopt','aria-pressed':String(cur===v),onclick:()=>pick(v)},h('b',{text:t}),h('span',{text:d,'data-nog':''}))));
/* «اليوم»: an old profile without a Latin name, or an interface switched to Arabic, which needs the form of address and the Arabic name */
function nameFixCard(){
  const old=$('#nameFix');if(old)old.remove();
  if(!S.profile)return;
  const kind=!D.nameLat()?'lat':D.needsGender()&&!S.profile.gender&&!skipped().gender?'gender':D.lang()==='ar'&&!D.nameAr()?'ar':'';
  if(!kind||skipped()[kind])return;
  const card=nameAsk(kind,()=>{D.applyGender&&D.applyGender();renderToday()});card.id='nameFix';
  D.todaySlot(card); // after the next step and «تابِعي»: it can wait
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
  const due=D.reviewTotal?D.reviewTotal():dueCards().length;$('#t-due').textContent=due;$('#t-open').textContent=D.openMistakes().length;$('#t-words').textContent=S.words.size;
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
  const badges=h('div',{class:'badges'},...D.BADGES.filter(x=>!D.medals||!D.medals.ids.includes(x[0])).map(([id,t,f],i)=>{const on=f();return h('div',{class:'bdg'+(on?' on':'')},h('i',{text:on?'✓':String(i+1)}),t)}));
  const wk=h('div',{class:'week'});let max=1;
  const days=[...Array(7)].map((_,i)=>{const k=addDays(i-6);const x=S.days[k]||{};const v=(x.sent||0)+(x.cards||0)/2+(x.listen||0)*3+(x.read||0)*3+(x.write||0)*3;max=Math.max(max,v);return{k,v,s:x.mins||0}});
  for(const x of days){const dt=new Date(x.k+'T12:00');wk.append(h('div',{class:'day'},h('small',{text:x.v?Math.round(x.v):''}),h('i',{class:x.s>=goal?'goal':x.v?'on':'',style:`height:${Math.max(3,x.v/max*100)}%`}),h('span',{text:x.k===today()?'اليوم':DAYN[dt.getDay()]})))}
  box.append(h('h3',{text:'نقاطي ورتبتي',style:'margin:16px 0 6px'}),xp,h('h3',{text:'آخر 7 أيام',style:'margin:16px 0 6px'}),wk,h('h3',{text:'أوسمتي',style:'margin:16px 0 6px'}),badges,D.medals?h('h3',{text:LANG.VERBS?'ميداليات الجنس والأفعال':'ميداليات جنس الكلمة',style:'margin:16px 0 6px'}):'',D.medals?D.medals.view():'');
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
     :!(D.pathStarted&&D.pathStarted())?card('مساري · الوحدة 1','ابدئي مساركِ التعليمي','أول درس قصير الآن، ثم وحدات قصيرة لكل مستوى: قواعد، محادثة، استماع، قراءة وكتابة.','ابدئي الدرس الأول',()=>D.goNextLesson(),goalBar())
     :card('مساري','أنهيتِ وحدات هذا المستوى','اختبار الانتقال إلى المستوى التالي ينتظركِ.','افتحي مساري',()=>show('path'),goalBar()));
  let cont=$('#t-cont');if(!cont){cont=h('div',{id:'t-cont',class:'t-cont'});box.after(cont)}
  const r=D.resumeItems?D.resumeItems():{};
  const row=(ic,small,title,sub,fn)=>h('button',{type:'button',class:'rs',onclick:fn},h('span',{class:'rs-ic','aria-hidden':'true',text:ic}),
    h('span',{class:'rs-tx'},h('small',{text:small}),h('b',{class:'de',lang:'de',text:title}),sub?h('span',{text:sub}):null),h('em',{text:'تابعي'}));
  cont.replaceChildren(...[
    r.video?row('▶','تابعي المشاهدة',r.video.title||'Video',r.video.at>15?`وصلتِ إلى ${mmss(r.video.at)}`:'',r.video.go):null,
    r.read?row('¶','تابعي القراءة',r.read.title||'Text','',r.read.go):null].filter(Boolean));
  cont.hidden=!cont.childElementCount;
  {const rc=D.rest&&D.rest.card();if(rc){cont.prepend(rc);cont.hidden=false}}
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
  onb.mode=mode;onb.seen='';onb.seq=mode==='plan'?[1,2,5]:mode==='edit'?[0,1,2,3,5]:[...(!store.get('dt_lang_chosen',false)?[-1]:[]),0,3];
  onb.pos=0;onb.step=onb.seq[0];onb.data={name:'',nameLat:'',goals:[],other:'',prof:'',level:'A2',goalMin:10,...(S.profile||{})};
  const x=onb.data;if(x.name&&!D.isArabicName(x.name)){if(!x.nameLat)x.nameLat=x.name;x.name=''} // an old Latin-only name goes to its own field
  $('#onb').hidden=false;renderOnb()}
const onbName=x=>(D.lang()==='ar'?x.name||x.nameLat:x.nameLat||x.name)||'';
const NAME_MSG={ar:'اكتبي اسمكِ بالحروف العربية',get lat(){return'اكتبي اسمكِ بالأحرف اللاتينية، مثل '+(D.isMale&&D.isMale()?'Samer':'Salma')}};
D.openOnboarding=openOnboarding;
D.onbTrk=()=>{if($('#onb').hidden)return;onb.seen=onb.mode+onb.step;D.trk('onb_step',{step:onb.step,mode:onb.mode})};
function renderOnb(){
  onb.step=onb.seq[onb.pos];if(onb.seen!==onb.mode+onb.step)D.onbTrk(); // drawn again after every choice
  const x=onb.data,body=$('#onb-body');body.replaceChildren();
  $('#onb-dots').hidden=$('#onb .onb-nav').hidden=onb.step===-1;
  if(onb.step===-1){
    const LT={ar:['العربية','واجهة التطبيق بالعربية'],en:['English','App in English'],de:['Deutsch','App auf Deutsch']};
    body.append(!D.LANGS.ar?null:h('h2',{text:'اختر لغة التطبيق',style:'margin-top:4px','data-noi18n':'',lang:'ar',dir:'rtl'}),
      h('p',{class:'why',dir:'ltr',lang:'en','data-noi18n':'',style:'margin:0;text-align:left',text:Object.entries({en:'Choose the app language',de:'Wähle die Sprache der App'}).filter(([k])=>LANG.uiLangs.includes(k)).map(x=>x[1]).join(' · ')}),
      h('div',{class:'goals',role:'group','aria-label':'لغة التطبيق','data-noi18n':''},Object.keys(D.LANGS).map(k=>h('button',{type:'button',class:'gopt','data-noi18n':'',lang:k,dir:k==='ar'?'rtl':'ltr','aria-pressed':String(D.lang()===k),
        onclick:()=>{store.set('dt_lang_chosen',true);if(k!==D.lang()){setLang(k,true);return}store.set('dt_onb_native',nativeOf(k));onb.pos++;renderOnb()}},
        h('b',{text:(LT[k]||[D.LANGS[k]])[0],'data-noi18n':''}),h('span',{text:(LT[k]||['',''])[1],'data-noi18n':''})))));
    setTimeout(()=>{const b=body.querySelector('.gopt');b&&b.focus()},50);
    return;
  }
  const vis=onb.seq.filter(v=>v!==-1),vi=vis.indexOf(onb.step),last=onb.pos===onb.seq.length-1;
  $('#onb-dots').replaceChildren(...vis.map((_,i)=>h('i',{class:i<=vi?'on':''})));
  $('#onb-back').hidden=!onbDepth();
  $('#onb-next').textContent=!last?'التالي':onb.mode!=='new'?'حفظ':(onb.data.place?'ابدئي اختبار المستوى':'ابدئي التدريب');
  if(onb.step===0){
    if(!x.native)x.native=store.get('dt_onb_native',null)||nativeOf(D.lang());
    /* the form of address comes first, and only where Arabic is used (D.needsGender).
       The name in Latin letters for everyone; the Arabic interface needs its Arabic spelling too */
    const m=x.gender!=='f',ar=D.lang()==='ar',enter=e=>{if(e.key==='Enter'){e.preventDefault();$('#onb-next').click()}};
    const nameIn=(id,key,dir,ph,ac)=>h('input',{type:'text',id,value:x[key]||'',placeholder:ph,dir,lang:dir==='rtl'?'ar':'en','data-noi18n':'',autocomplete:ac,onkeydown:enter,oninput:e=>{x[key]=e.target.value.trim()}});
    const lab=(id,t,big)=>h('label',{class:'namef',for:id,style:'margin-top:18px'},h('span',{text:t,style:big?'font-size:20px;font-weight:700':''}));
    if(D.needsGender())body.append(h('h2',{text:'أهلاً بك! كيف نخاطبك؟',style:'margin-top:4px'}),h('p',{class:'why',text:'ليكون كل نص في التطبيق وكل تصحيح بصيغة تناسبك.'}),
      genderPick(x.gender,v=>{x.gender=v;D.genderPreview=v;D.applyGender&&D.applyGender();renderOnb()}));
    else body.append(h('h2',{text:'أهلاً بك!',style:'margin-top:4px'}));
    const latIn=nameIn('o-name1','nameLat','ltr',m?'e.g. Samer':'e.g. Salma','given-name'); // «e.g.»: a bare name looked as if the field were filled
    if(ar)body.append(lab('o-name2','ما اسمك؟',true),h('p',{class:'why',text:'سيناديك المدرّب باسمك أثناء التدريب.'}),nameIn('o-name2','name','rtl',m?'مثلاً: سامر':'مثلاً: سلمى','off'),
      lab('o-name1','اسمك بالأحرف اللاتينية'),h('p',{class:'why',text:'حتى يُكتب صحيحاً في النصوص الألمانية وفي حديث المدرّب.'}),latIn);
    else body.append(lab('o-name1','ما اسمك بالأحرف اللاتينية؟',true),h('p',{class:'why',text:'سيناديك المدرّب باسمك أثناء التدريب.'}),latIn);
    setTimeout(()=>{const f=$('#o-name2')||$('#o-name1');f&&(x.gender||!D.needsGender())&&f.focus()},50);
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
    const NEEDS=LANG.NEEDS;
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
/* how many steps lie behind this one: the first launch has to be finished, the edit from the settings can be left */
const onbDepth=()=>$('#onb').hidden?0:onb.pos+(onb.mode==='new'?0:1);D.onbDepth=onbDepth;
D.onbBack=()=>{onbErr('');if(onb.pos>0){onb.pos--;renderOnb();return}
  $('#onb').hidden=true;D.genderPreview=null;D.applyGender&&D.applyGender()};
$('#onb-back').addEventListener('click',()=>D.back());
/* a problem in the step is shown in the step, next to the button, and goes away once she fixes it */
const onbErr=t=>{let e=$('#onb-err');if(!e){e=h('p',{id:'onb-err',class:'onb-err',role:'alert'});$('#onb .onb-nav').before(e)}e.textContent=t;e.hidden=!t;if(t)D.trk('onb_error',{step:onb.step,why:onb.data.gender||!D.needsGender()?'name':'gender'});D.applyGender&&D.applyGender()};
$('#onb').addEventListener('click',e=>{if(e.target.closest('.gopt'))onbErr('')});
$('#onb').addEventListener('input',()=>onbErr(''));
$('#onb-next').addEventListener('click',async()=>{
  const x=onb.data;
  if(onb.step===0&&!x.gender&&D.needsGender()){onbErr('اختاري صيغة المخاطبة أولاً');return}
  if(onb.step===0){
    const bad=(id,t)=>{onbErr(t);const f=$(id);f&&f.focus()};
    if($('#o-name2')&&!x.name){bad('#o-name2','اكتبي اسمكِ أولاً');return}
    if($('#o-name2')&&!D.isArabicName(x.name)){bad('#o-name2',NAME_MSG.ar);return}
    if(!D.isLatinName(x.nameLat)){bad('#o-name1',x.nameLat||$('#o-name2')?NAME_MSG.lat:'اكتبي اسمكِ أولاً');return}
  }
  onbErr('');
  if(onb.pos<onb.seq.length-1){onb.pos++;renderOnb();return}
  D.trk('onb_done',{mode:onb.mode,test:!!x.place});
  if(onb.mode==='plan'){D.saveProfile({...S.profile,goals:x.goals,other:x.other,prof:x.prof,needs:x.needs||[],goalMin:+x.goalMin||10,planSet:true});$('#onb').hidden=true;applyProfile();renderToday();toast('حُفظت خطتكِ ✓');return}
  const place=!!x.place;delete x.place;
  if(!x.name)x.name=x.nameLat; // no Arabic name: the Latin one everywhere
  /* a level she chose herself holds for every skill */
  D.saveProfile({...x,skillLv:x.skillLv&&!place&&x.level===(S.profile||{}).level?x.skillLv:{},created:x.created||Date.now()});if(!place&&D.buildPath)D.buildPath(true);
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
  const open=D.openMistakes().slice(0,6).map(m=>`- "${m.wrong}" → ${LANG.tf[0]}: "${m.right}"`).join('\n');
  const hist=C.turns.slice(-10).map(t=>(t.role==='coach'?LANG.P.roleTrainer:LANG.P.roleLearner)+t.de).join('\n');
  return LANG.P.coach({D,lvl,$,userText,C,open,hist});
}
function examPrompt(userText){
  const x=C.exam,lvl=$('#level').value;
  const hist=C.turns.slice(-16).map(t=>(t.role==='coach'?LANG.P.roleExaminer:LANG.P.roleCandidate)+t.de).join('\n');
  return LANG.P.exam({D,x,hist,userText});
}
function coachMsg(r,el=log){
  const ar=h('div',{class:'ar',text:r.reply_ar||''});ar.hidden=!$('#showar').checked;
  const words=(r.new_words||[]).filter(w=>w&&w.de&&w.ar);
  for(const w of words)D.addWord(w);
  el.append(h('div',{class:'msg coach'},h('div',{class:'who',text:C.exam?'الممتحِن':'المدرّب'}),de('div',r.reply_de),ar,
    words.length?h('div',{class:'words'},words.map(w=>h('span',{class:'chip',text:`${w.de} — ${w.ar}`}))):null,
    h('div',{class:'acts'},D.sayBtn(r.reply_de),h('button',{class:'mini',type:'button',text:'الترجمة',onclick:()=>{ar.hidden=!ar.hidden}}))));
  scrollEnd(el);
  if($('#auto').checked&&log.isConnected&&!log.closest('[hidden]'))D.speak(r.reply_de);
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
$('#start').addEventListener('click',()=>{
  if(D.stepView&&D.stepView()==='chat'){D.CTX.count=0;D.CTX.good=0;startChat();return} // again, still the unit's conversation
  D.CTX.unit=null;D.CTX.step=null;D.CTX.grammar='';if(D.memTargets)D.memTargets(3,true);startChat()});
D.startChat=startChat;
/* for js/talk.js: is a chat going on, and end it (with its summary) before another begins */
D.chatOn=()=>C.active&&!C.exam;
D.chatEnd=async()=>{while(C.busy)await new Promise(r=>setTimeout(r,200));if(C.active&&C.turns.length>2&&!C.exam)await summary()};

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
  const hist=C.turns.map(t=>(t.role==='coach'?LANG.P.roleExaminer:LANG.P.roleCandidate)+t.de).join('\n');
  try{
    const r=await D.ask(examEvalPrompt(x,hist));t.remove();
    renderEval(r,x,log);
  }catch(e){t.remove();note('تعذّر التقييم',D.failMsg(e))}
  C.active=false;C.exam=null;$('#end').textContent='إنهاء وملخّص';setBusy(false);
}
function examEvalPrompt(x,hist){
  return LANG.P.examEval({D,x,hist});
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
  if(x.id==='place'){const lv=r.level==='unter A2'?'A1':/^(A1|A2|B1|B2)$/.test(r.level)?r.level:null;if(lv)el.append(placeOffer(lv))}
  scrollEnd(el);
}
/* one conversation sets the speaking level only; the path level moves only when she says so */
function placeOffer(lv){
  const p=D.P(),pl=p.level||'A2';
  if(D.fixed)return h('div',{class:'card lvoffer'},h('p',{style:'margin:0 0 4px',text:`يقدّر هذا الحوار مستوى محادثتكِ بـ ${lv}، ومساركِ الآن ${pl}.`}),
    h('p',{class:'why',style:'margin:0',text:'هذا رأي Gemini فقط. مستوى المسار يحدّده اختبار المستوى واختبار الانتقال، ولا يغيّره أي حوار.'}));
  D.saveProfile({...p,skillLv:{...(p.skillLv||{}),speak:lv}});applyProfile();
  if(lv===pl)return h('div',{class:'card lvoffer'},h('p',{style:'margin:0',text:`يؤكّد هذا الحوار مستوى مساركِ: ${lv}.`}));
  const box=h('div',{class:'card lvoffer'},
    h('p',{style:'margin:0 0 4px',text:`يقدّر هذا الحوار مستوى محادثتكِ بـ ${lv}، ومساركِ الآن ${pl}.`}),
    h('p',{class:'why',style:'margin:0 0 8px',text:'ضبطتُ تمارين المحادثة على '+lv+'. مستوى المسار لا يتغيّر من نشاط واحد إلا إذا اخترتِ ذلك.'}),
    h('div',{class:'acts'},
      h('button',{class:'btn',type:'button',text:`انقلي مساري إلى ${lv}`,onclick:()=>{const q=D.P();D.saveProfile({...q,level:lv});if(D.buildPath)D.buildPath(true);applyProfile();D.emit();box.replaceChildren(h('p',{style:'margin:0',text:`مساركِ الآن ${lv}.`}));toast(`مساركِ الآن ${lv}`)}}),
      h('button',{class:'btn ghost',type:'button',text:`أبقي مساري على ${pl}`,onclick:()=>box.replaceChildren(h('p',{style:'margin:0',text:`يبقى مساركِ ${pl}.`}))})));
  return box;
}
D.renderEval=renderEval;
$('#end').addEventListener('click',()=>{if(C.busy)return;if(C.exam)evaluateExam();else summary()});

/* helpers */
$('#h-idea').addEventListener('click',async()=>{
  if(C.busy||!C.active)return;const btn=$('#h-idea');btn.disabled=true;
  const last=[...C.turns].reverse().find(t=>t.role==='coach');
  /* the ideas came with the coach's last reply (same request); Gemini is asked again only for an older chat without them */
  const ready=last&&(last.ideas||[]).filter(i=>i&&i.de);
  try{const r=ready&&ready.length?{ideas:ready}:await D.ask(LANG.P.chatIdeas({D,$,last}));
    const n=h('div',{class:'note'},h('h3',{text:'أفكار للجواب (قوليها بكلماتكِ)'}));
    for(const i of r.ideas||[])n.append(h('div',{class:'full'},de('div',i.de),h('div',{class:'why',text:i.ar,style:'margin:2px 0 0'}),h('div',{class:'acts'},D.sayBtn(i.de))));
    log.append(n);scrollEnd()}
  catch(e){toast(D.failMsg(e))}
  btn.disabled=false;
});
$('#h-how').addEventListener('click',()=>{$('#howbox').hidden=!$('#howbox').hidden;if(!$('#howbox').hidden)$('#how-in').focus()});
$('#howbox').addEventListener('submit',async e=>{
  e.preventDefault();const q=$('#how-in').value.trim();if(!q)return;
  try{const r=await D.ask(LANG.P.chatSay({D,$,q}));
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
  if(!total){box.append(D.emptyBox('لا بطاقات بعد. كل خطأ وكل كلمة جديدة من الدروس والمحادثات تصبح بطاقة تلقائياً.','ابدئي درس اليوم',()=>D.goNextLesson(),'cards'));return}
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
  box.append(h('div',{class:'quiz'},h('p',{class:'task',text:`لديكِ ${n} ${n===1?'خطأ':'أخطاء'} قيد التدريب. ستكتبين حتى 5 منها بشكل صحيح.`}),msg?h('p',{class:'why',text:msg}):null,h('button',{class:'btn',type:'button',text:'ابدئي الاختبار',onclick:startQuiz})));
}
async function startQuiz(ev){
  const btn=ev.currentTarget;btn.disabled=true;btn.textContent='يجهّز التمارين …';
  const pick=D.openMistakes().slice(0,5);
  try{
    const r=D.fixed?{items:pick.map(m=>({id:m.id,task_ar:'اكتبي الجملة صحيحة',prompt_de:m.wrong,answer_de:m.right}))}:await D.ask(LANG.P.mistakeQuiz({D,pick}));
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
  const inp=h('input',{class:'de',lang:'de',dir:'ltr',type:'text',spellcheck:'false',autocomplete:'off',autocorrect:'off','aria-label':'إجابتكِ',placeholder:LANG.P.answerHere});
  const check=h('button',{class:'btn',type:'submit',text:'تحقّقي'});const out=h('div');const form=h('form',{class:'answer'},inp,check);
  form.addEventListener('submit',async e=>{
    e.preventDefault();const ans=inp.value.trim();if(!ans||check.disabled)return;check.disabled=true;inp.disabled=true;check.textContent='…';
    const m0=S.mistakes.get(it.id);let v;
    try{v=norm(ans)===norm(it.answer_de)?{correct:true,feedback_ar:'إجابة صحيحة تماماً.',model_answer:it.answer_de,better_de:''}:D.fixed?{correct:false,feedback_ar:(m0&&m0.explain)||'',model_answer:it.answer_de}:await D.ask(LANG.P.checkQuizAnswer({it,ans,m0}))}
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
  box.append(h('div',{class:'quiz'},steps,D.rest.row({n:q.i+1,of:q.items.length,where:{k:'mquiz',kind:'mquiz',once:true,title:'اختبار أخطائي',d:{}},save:()=>q.res.length>q.i?{items:q.items,i:q.i+1,res:q.res}:{items:q.items,i:q.i,res:q.res}}),h('p',{class:'task',text:it.task_ar}),it.prompt_de?de('p',it.prompt_de,'gap'):null,form,out));inp.focus();
}

D.rest.kind('mquiz',d=>{Q.q=d;show('book','mistakes');renderQ()});
/* =================== notebook =================== */
let bfilter='open';
D.inner.book=()=>$('#b-weak [data-lesson]')?{fn:()=>{D.activityDone('book');weakTop()}}:Q.q&&!$('#b-mistakes').hidden?{fn:()=>{Q.q=null;quizIntro()}}:null;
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
function counts(){const all=[...S.mistakes.values()],open=all.filter(m=>!m.mastered).length;$('#n-book').textContent=open;{const w=$('#n-words');if(w)w.textContent=S.words.size}{const n=D.reviewTotal?D.reviewTotal():dueCards().length;$('#n-review').textContent=n;const bn=$('#bn-review');if(bn){bn.textContent=n>99?'99+':n;bn.hidden=!n;bn.setAttribute('aria-label',n+' للمراجعة')}}$('#s-open').textContent=open;$('#s-done').textContent=all.length-open;$('#s-all').textContent=all.length}
function renderBook(){
  const box=$('#book');box.replaceChildren();let list=[...S.mistakes.values()];
  if(bfilter==='open')list=list.filter(m=>!m.mastered);if(bfilter==='done')list=list.filter(m=>m.mastered);
  if(!list.length){box.append(S.mistakes.size?h('div',{class:'empty',text:'لا شيء في هذا القسم.'}):D.emptyBox('لا أخطاء بعد. أخطاؤكِ في المحادثة والتعابير تظهر هنا تلقائياً، مع تمرين على كل خطأ.','ابدئي محادثة',()=>show('chat'),'mistakes'));return}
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
    LANG.legend?h('p',{class:'glegend'},...LANG.legend.flatMap(([g,w,t])=>[h('b',{class:'de g-'+g,text:w}),h('span',{text:t})])):null);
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
const KO_CDN=LANG.dictCdn;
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
const headOf=(e,part)=>((part&&part.pos!=='Substantiv'&&e.word[0]!==e.word[0].toLowerCase()&&/^[A-ZÄÖÜ]/.test(e.word)&&/verb$/i.test(part.pos||''))?e.word.toLowerCase():(part&&part.genus&&LANG.re.article.test(part.genus)?part.genus+' ':'')+e.word);
const headOf0=(e,part)=>((part&&part.genus&&LANG.re.article.test(part.genus))?part.genus+' ':'')+e.word;
async function loadDict(){
  const url=S.prefs.dictUrl;if(!url||/\{w\}/.test(url))return null;
  if(DICT.map)return DICT.map;if(DICT.loading)return DICT.loading;
  DICT.loading=(async()=>{try{
    const res=await fetch(url);const txt=await res.text();let rows;
    if(/^\s*[\[{]/.test(txt)){const j=JSON.parse(txt);rows=Array.isArray(j)?j:(j.entries||j.words||Object.entries(j).map(([k,v])=>typeof v==='string'?{de:k,ar:v}:{de:k,...v}))}
    else{const lines=txt.split(/\r?\n/).filter(Boolean);const sep=lines[0].includes('\t')?'\t':lines[0].includes(';')?';':',';const head=lines[0].split(sep).map(s=>s.trim().toLowerCase());rows=lines.slice(1).map(l=>{const c=l.split(sep);const o={};head.forEach((k,i)=>o[k]=(c[i]||'').trim());return o})}
    const key=o=>o.de||o.word||o.wort||o.lemma||o.german||o.deutsch||'';
    const m=new Map();for(const o of rows){const k=norm(key(o)).replace(LANG.re.articleSp,'');if(k&&!m.has(k))m.set(k,{de:key(o),ar:o.ar||o.arabic||o.arabisch||o.translation||o.uebersetzung||'',def:o.def||o.de_def||o.definition||o.bedeutung||o.erklaerung||'',ex:o.example||o.beispiel||''})}
    DICT.map=m;return m}catch{return null}finally{DICT.loading=null}})();
  return DICT.loading;
}
let tapAt=null;
/* what is kept with a looked-up word: its line, and in a long text about 300 letters from the start of its sentence */
const contextOf=({text,pos})=>{if(text.length<=300)return text;const m=text.slice(Math.max(0,pos-200),pos),k=Math.max(...['.','!','?','…','\n'].map(c=>m.lastIndexOf(c)));
  return text.slice(k<0?(pos<200?0:text.indexOf(' ',pos-200)+1):pos-m.length+k+1).trimStart().slice(0,300)};
function wordAt(e){tapAt=null;
  let node,off;
  if(document.caretRangeFromPoint){const r=document.caretRangeFromPoint(e.clientX,e.clientY);if(!r)return'';node=r.startContainer;off=r.startOffset}
  else if(document.caretPositionFromPoint){const p=document.caretPositionFromPoint(e.clientX,e.clientY);if(!p)return'';node=p.offsetNode;off=p.offset}
  if(!node||node.nodeType!==3)return'';
  /* a word can be split over inline elements (coloured endings, highlights): read the whole German element */
  /* … but only up to the line or paragraph it stands in: a song's lines end without a full stop, and the text of the
     whole element would join the last word of one to the first of the next («tanzenIch») */
  let box=node.parentElement&&node.parentElement.closest('.de');
  if(box)for(let x=node.parentElement;x!==box;x=x.parentElement)if(!/^(inline|contents|ruby)/.test(getComputedStyle(x).display)){box=x;break}
  let t=node.textContent;
  if(box){const tw=D.textWalk(box);let n,pre=0;while((n=tw.nextNode())){if(n===node)break;pre+=n.nodeValue.length}if(n===node){t=D.plainText(box);off+=pre}}
  const re=new RegExp('['+D.TL+'\\-]');let a=off,b=off;while(a>0&&re.test(t[a-1]))a--;while(b<t.length&&re.test(t[b]))b++;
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
const SEP_PARTS=LANG.SEP_PARTS;
const isVerbPart=p=>p.pos!=='Adverb'&&/verb$/i.test(p.pos||'');
const IRR=(()=>{const m={};for(const[l,fs]of Object.entries(LANG.IRREGULAR))for(const f of fs.split(' '))m[f]=l;return m})(); // common irregular forms → infinitive, so the dictionary answers without Gemini
async function verbLemmas(t,ko){ // infinitives a form can belong to: the form index, else regular endings (warte → warten)
  const w=t.toLowerCase(),out=[];
  if(IRR[w])out.push(IRR[w]);
  for(const e of await ko.d.lookup(w))if((e.parts||[]).some(isVerbPart)){const l=String(e.word||'').toLowerCase();if(!out.includes(l))out.push(l)}
  for(const c of LANG.infinitiveGuesses(w))if(c.length>3&&!out.includes(c)&&(await ko.d.lookup(c)).some(e=>String(e.word||'').toLowerCase()===c&&(e.parts||[]).some(isVerbPart)))out.push(c);
  return out;
}
function clauseOf(text,pos){
  const B=new RegExp(LANG.re.clause);let a=0,b=text.length,m;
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
/* a capitalised pronoun («Ich gehe», the start of a line; «Haben Sie») is the pronoun, not the noun «das Ich», unless an article stands before it */
const isPron=(e,at)=>(e.parts||[]).some(p=>/^(Personal|Indefinit)pronomen$/.test(p.pos||''))&&!LANG.re.articleI.test(((at&&at.text||'').slice(0,at?at.pos:0).match(/(\p{L}+)\s+$/u)||['',''])[1]+' x');
async function lookup(word,context,at){
  const k=norm(word);
  const ko=await dictKO();
  if(ko&&at&&at.text){try{const sv=await sepVerb(at,ko);if(sv){const e=sv.entries[0],p=(e.parts||[])[0]||{};const s=(p.senses||[]).find(x=>x.ar)||{};remember(norm(sv.verb),headOf(e,p),s.ar||'');return{kind:'ko',entries:sv.entries,word:sv.verb,sep:sv}}}catch(e){console.warn('sep',e)}}
  if(ko){try{const ow=/^[A-ZÄÖÜ]/.test(word)&&verbFirst(at)?word.toLowerCase():word;let entries=(await ko.d.lookup(word)).map(e=>orderParts(e,at&&isPron(e,at)?word.toLowerCase():ow));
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
  if(!r&&cache[k]&&cache[k].ar&&cache[k].src==='Gemini'&&!D.glossBad(cache[k]))r={lemma:cache[k].de,ar:cache[k].ar,def_de:cache[k].def,example_de:cache[k].ex,genus:cache[k].genus,src:'محفوظ'};
  if(!r){ // neutral: the note on how to address the learner made Gemini write to her instead of giving the meaning; one more try when it still does
    for(let i=0;i<2;i++){r=await D.ask(LANG.P.dictWord({word,context}),{temp:.2,neutral:true});const c=D.glossClean(r.lemma||word,r.ar);if(c){r.ar=c;break}if(i)r.ar=''}
    r.src='Gemini'}
  /* Gemini named the dictionary form (sind → sein): show that dictionary entry, so the word is treated like any
     dictionary word (senses, gender, «+ كلماتي» per meaning, all its forms highlighted) */
  if(ko&&r&&r.lemma&&r.src!=='قائمتي'){try{const lem=String(r.lemma).replace(LANG.re.articleI,'').trim();
    const es=(await ko.d.lookup(lem)).map(e=>orderParts(e,lem)).filter(e=>hasArabic(e)&&String(e.word||'').toLowerCase()===lem.toLowerCase());
    if(es.length){const e=es[0],p=(e.parts||[])[0]||{};const s=(p.senses||[]).find(x=>x.ar)||{};remember(k,headOf(e,p),s.ar||r.ar||'');return{kind:'ko',entries:es,word}}}catch{}}
  remember(k,r.lemma||word,r.ar);const c2=store.get('dt_lookups_v1',{});c2[k]={...c2[k],def:r.def_de,ex:r.example_de,genus:r.genus||'',src:r.src};store.set('dt_lookups_v1',c2);
  return{kind:'simple',r,word};
}
/* ---- repair collected words that were saved without an Arabic meaning, or under a wrong dictionary entry
   (a lowercase form like «sind» mapped to «das Sind»; or the German definition saved as the meaning) ---- */
const AR_RE=/[\u0621-\u064A]/;
const tokenIn=(ctx,k)=>{const m=String(ctx||'').match(new RegExp('(^|[^\\p{L}])('+String(k).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+')(?=[^\\p{L}]|$)','iu'));return m?m[2]:''};
const lookupWrong=(k,x)=>{const t=tokenIn(x.from&&x.from.ctx,k);const bare=String(x.de||'').replace(LANG.re.articleI,'');return!!t&&/^[a-zäöüß]/.test(t)&&/^[A-ZÄÖÜ]/.test(bare)};
function trNeeds(){
  const L=store.get('dt_lookups_v1',{});
  const lks=Object.entries(L).filter(([k,x])=>x&&(!AR_RE.test(x.ar||'')||D.glossBad(x)||lookupWrong(k,x)));
  const ws=[...S.words.values()].filter(w=>!AR_RE.test(w.ar||'')||D.glossBad(w));
  return{lks,ws,total:lks.length+ws.length};
}
async function dictArabic(word,ctx){ // best dictionary entry with an Arabic meaning, or null
  const es=(await D.dictLookup(word)).map(e=>orderParts(e,word));
  const e=es.find(e=>!(ctx&&wrongCase(e,word))&&hasArabic(e));if(!e)return null;
  const p=(e.parts||[]).find(p=>(p.senses||[]).some(s=>s.ar))||{};const s=(p.senses||[]).find(s=>s.ar)||{};
  return{de:headOf(e,p),ar:s.ar,def:s.de||''};
}
D.repairTranslations=async only=>{ // only: ids of saved words, else everything
  await D.glossReady();
  let{lks,ws}=trNeeds();if(only){ws=ws.filter(w=>only.includes(w.id));lks=[]}const L=store.get('dt_lookups_v1',{});const ask=[];let fixed=0;const done=new Set();
  for(const[k,x]of lks){
    if(AR_RE.test(x.ar||'')&&!lookupWrong(k,x)){const r=await D.glossRight(x);if(r){L[k]={...L[k],ar:r.ar};fixed++;continue}}
    const ctx=x.from&&x.from.ctx;const tok=tokenIn(ctx,k)||String(x.de||k).replace(LANG.re.articleI,'');
    const r=await dictArabic(tok,ctx).catch(()=>null);
    if(r){L[k]={...L[k],de:r.de,ar:r.ar,def:r.def||L[k].def};done.add(k);fixed++}else ask.push({t:'l',k,word:tok,ctx})}
  for(const w of ws){if(w.lk&&lks.some(([k])=>k===w.lk)&&!D.glossBad(w))continue;
    if(D.glossBad(w)){const r=await D.glossRight(w);if(r){D.updateWord({...w,ar:r.ar,def:w.def||r.def,was:w.ar});fixed++}
      else ask.push({t:'w',w,word:w.de.replace(LANG.re.articleI,''),ctx:w.src&&w.src.ctx});continue}
    const r=await dictArabic(w.de.replace(LANG.re.articleI,''),'').catch(()=>null);
    if(r){D.updateWord({...w,ar:r.ar,def:w.def||(AR_RE.test(w.ar||'')?'':w.ar)||r.def});fixed++}else ask.push({t:'w',w,word:w.de.replace(LANG.re.articleI,'')})}
  if(ask.length&&S.key){
    try{const r=await D.ask(LANG.P.dictRepair({ask}),{temp:0,neutral:true});
      for(const it of r.items||[]){const x=ask[+it.i];if(!x||!AR_RE.test(it.ar||'')||!D.glossClean(x.word,it.ar))continue;x.ok=1;fixed++;
        if(x.t==='l'){L[x.k]={...L[x.k],de:it.lemma||L[x.k].de,ar:it.ar,def:it.def_de||L[x.k].def,src:'Gemini'};done.add(x.k)}
        else D.updateWord({...S.words.get(x.w.id)||x.w,ar:it.ar,def:x.w.def||it.def_de||'',...(AR_RE.test(x.w.ar||'')?{was:x.w.ar}:{})})}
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
    const gh=p.pos==='Substantiv'&&D.genusHint?D.genusHint(head):null;if(gh)ph.append(gh); // why der, die or das (js/genuslesson.js)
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
const sentOf=(text,word)=>{const w=norm(String(word).replace(LANG.re.articleReflI,'')).split(' ')[0];const ss=text.split(/(?<=[.!?…])\s+|\n+/).map(x=>x.trim()).filter(Boolean);return(ss.find(x=>norm(x).includes(w))||'').slice(0,400)};
D.wordSource=word=>{
  const v=curView;let box=null;
  const popOpen=$('#dictpop')&&!$('#dictpop').hidden;
  if(lastTap.el&&lastTap.el.isConnected&&lastTap.view===v&&(popOpen||Date.now()-lastTap.t<60e3))box=lastTap.el.closest('.text,.stext,.scene,.msg,.lsec,.q,.exm,.bitem,.bridge,.task-card,.s-area,.card')||lastTap.el;
  const sec=$('#v-'+v);
  if(!box&&sec)box=sec.querySelector('.stext,.lsec[data-k=text] .text,.text.de,#log')||sec;
  if(!box)return null;
  const lines=box.matches('.ytb-text')?(box.classList.contains('lyr')?[tapAt&&tapAt.el&&box.contains(tapAt.el)?tapAt.text:'']:[...box.children].map(x=>D.plainText(x))):null; // a video's text line by line; of a song only the tapped line is kept
  const des=[...box.querySelectorAll('.de')].filter(e=>!e.closest('button,select,.sheet')&&!e.querySelector('.de'));const parts=[];const seen=new Set();
  for(const e of(box.matches('.de')?[box]:des)){const t=D.plainText(e).replace(/\s+/g,' ').trim();if(t.length>1&&!seen.has(t)){seen.add(t);parts.push(t)}}
  let text=(lines||parts).join('\n').trim().slice(0,4000);if(text.split(/\s+/).length<3)return null;
  const ref=D.srcRef[v]?D.srcRef[v]():null;const title=(ref&&ref.title)||D.activityLabel(v)||viewName(v);
  const hsh='s'+D.hid(text);const all=store.get(SRCK,{});if(!all[hsh]){all[hsh]={title,text,t:Date.now(),view:v,ref:ref&&ref.ref||null};
    const used=new Set([...[...S.words.values()].map(w=>w.src&&w.src.h),...Object.values(store.get('dt_lookups_v1',{})).map(x=>x.from&&x.from.h)].filter(Boolean));used.add(hsh);for(const k of Object.keys(all))if(!used.has(k))delete all[k];store.set(SRCK,all)}
  return{h:hsh,title,ctx:sentOf(text,word),view:v,t:Date.now()};
};
const findSaved=word=>{const k=norm(String(word).replace(LANG.re.articleI,''));for(const w of S.words.values())if(norm(w.de.replace(LANG.re.articleI,''))===k)return w;return null};
D.wordHasSource=word=>{const w=typeof word==='string'?findSaved(word):word;return!!(w&&w.src&&store.get(SRCK,{})[w.src.h])};
D.openSource=word=>{
  const w=typeof word==='string'?findSaved(word):word;if(!w||!w.src){toast('لم يُسجَّل مصدر لهذه الكلمة');return}
  const s=store.get(SRCK,{})[w.src.h];if(!s){toast('النص الأصلي لم يعد محفوظاً');return}
  const pop=$('#srcpop')||document.body.appendChild(h('div',{id:'srcpop',class:'sheet',role:'dialog','aria-modal':'true','aria-label':'النص الأصلي',onclick:ev=>{if(ev.target.id==='srcpop')pop.hidden=true}}));
  const close=()=>pop.hidden=true;
  const ref=s.ref;const can=ref&&!D.inLesson()&&((ref.t==='learn'&&D.learnOpen)||(ref.t==='read'&&D.readerOpen)||(ref.t==='story'&&D.storyOpen));
  const body=de('div',s.text,'text srctext');
  pop.replaceChildren(h('div',{class:'sheet-in'},h('div',{class:'sheet-top'},h('h3',{text:'النص الأصلي'}),h('button',{class:'mini',type:'button',text:'إغلاق',onclick:close})),
    h('p',{class:'why',style:'margin:0'},h('b',{text:s.title||''}),' · ',new Date(w.src.t||s.t).toLocaleDateString(D.locale?D.locale():'ar')),
    w.src.ctx?h('div',{class:'srcctx'},h('span',{class:'why',text:'الجملة: '}),de('div',w.src.ctx)):null,
    body,h('div',{class:'acts'},can?h('button',{class:'btn',type:'button',text:'افتحي المصدر',onclick:()=>{close();ref.t==='learn'?D.learnOpen(ref.id):ref.t==='read'?D.readerOpen(ref.id):D.storyOpen(ref.id)}}):null,D.sayBtn(w.src.ctx||s.text.slice(0,300)))));
  pop.hidden=false;
  setTimeout(()=>{const m=[...body.querySelectorAll('mark.kw')].filter(x=>x.dataset.wid===w.id);m.forEach(x=>x.classList.add('focus'));if(m[0])m[0].scrollIntoView({block:'center'})},120);
};
document.addEventListener('click',async e=>{
  const el=e.target.closest('.de');if(!el||el.closest('button,input,textarea,select,.sheet,a')||e.target.closest('.ptr'))return;
  lastTap={el,t:Date.now(),view:curView};
  if(window.getSelection&&String(window.getSelection()).length>1)return;
  const w=wordAt(e);if(!w||w.length<2)return;
  const now=Date.now();if(now-tapT<400)return;tapT=now;
  dictOpen(w,contextOf(tapAt),tapAt);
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
        inWords('w'+D.hid(norm(r.lemma||w)),()=>D.addWord({de:r.lemma||w,ar:r.ar,genus:r.genus,forms:[w]}),'أضيفيها إلى كلماتي','btn'),
        h('button',{class:'btn ghost',type:'button',text:'خريطة الكلمة',onclick:()=>{close();D.graphOpen(r.lemma||w)}}),D.wordHasSource(r.lemma||w)?h('button',{class:'btn ghost',type:'button',text:'النص الأصلي',onclick:()=>{close();D.openSource(r.lemma||w)}}):null,
        S.prefs.dictUrl&&/\{w\}/.test(S.prefs.dictUrl)?h('a',{class:'mini',href:S.prefs.dictUrl.replace('{w}',encodeURIComponent(w)),target:'_blank',rel:'noopener',text:'افتحي في معجمي',style:'display:inline-flex;align-items:center;text-decoration:none'}):null),
      h('p',{class:'hint',text:'المصدر: '+r.src+(DICT.ko===null?' (معجم DE-DE-AR غير متاح حالياً)':' (الكلمة غير موجودة في المعجم)')}));
    editable();
  }catch(err){inner.lastChild.textContent=D.failMsg(err)}
}
D.dictOpen=dictOpen;

/* ---- dictionary for any word: search sheet (German ⇄ your language) + translate any selected text ---- */
const LATIN=D.RTL?new RegExp('['+D.TL+']'):/[A-Za-zÄÖÜäöüß]/,ARAB=D.RTL?(D.ARS?/\p{Script=Latin}/u:/[\p{Script=Latin}\u0621-\u064A]/u):/[\u0600-\u06FF]/; // the language taught, and the learner's
async function toGerman(q,box){
  if(!S.key){box.replaceChildren(D.keyCard());return}
  box.replaceChildren(h('div',{class:'typing',text:'أبحث…'}));
  try{const r=await D.ask(LANG.P.dictToTarget({q}),{temp:.2});
    const items=(r.items||[]).filter(x=>x&&x.de);
    box.replaceChildren(...(items.length?items.map(x=>{return h('div',{class:'exm'},h('div',{},h('div',{class:'acts',style:'margin:0;align-items:baseline'},de('b',x.de,D.gcls(x.de).trim()),x.pos?h('span',{class:'badge',text:x.pos}):null),x.when_ar?h('div',{class:'why',style:'margin:0',text:x.when_ar}):null,x.example_de?de('div',x.example_de,'why'):null),
      h('div',{class:'acts',style:'margin:0'},D.sayBtn(x.de),h('button',{class:'mini',type:'button',text:'المعجم',onclick:()=>{dictSearchClose();dictOpen(x.de.replace(LANG.re.articleI,''),x.example_de||'')}}),inWords('w'+D.hid(norm(x.de)),()=>D.addWord({de:x.de,ar:q}))))}):[h('p',{class:'why',text:'لم أجد ترجمة.'})]));
  }catch(e){box.replaceChildren(h('p',{class:'why',text:D.failMsg(e)}))}
}
function dictSearchClose(){const p=$('#dictsearch');if(p)p.hidden=true}
function dictSearch(pre=''){
  const pop=$('#dictsearch')||document.body.appendChild(h('div',{id:'dictsearch',class:'sheet',role:'dialog','aria-modal':'true','aria-label':'المعجم',onclick:ev=>{if(ev.target.id==='dictsearch')pop.hidden=true}}));
  let dir='auto';const out=h('div',{class:'dsres'});
  const inp=h('input',{type:'search',dir:'auto',autocomplete:'off',spellcheck:'false',enterkeyhint:'search','aria-label':'كلمة',placeholder:'اكتبي كلمة بالألمانية أو بالعربية أو بالإنجليزية'});
  const dirs=h('div',{class:'chips'},[['auto','تلقائي'],['from','من الألمانية'],['to','إلى الألمانية']].map(([v,t])=>h('button',{class:'chip',type:'button','aria-pressed':String(v===dir),text:t,onclick:ev=>{dir=v;[...dirs.children].forEach(c=>c.setAttribute('aria-pressed',String(c===ev.currentTarget)))}})));
  const go=()=>{const q=inp.value.trim();if(!q)return;const toDe=dir==='to'||(dir==='auto'&&(ARAB.test(q)||!LATIN.test(q)));
    if(toDe)toGerman(q,out);else{pop.hidden=true;dictOpen(q.replace(LANG.re.articleI,''),q)}};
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
  if(!D.dictCards||!D.memDictList||D.inLesson&&D.inLesson())return null;D.dictCards.promote();const n=D.memDictList().length;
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
    if(LATIN.test(t)&&!ARAB.test(t)&&t.split(' ').length===1)dictOpen(t.replace(new RegExp('[^'+D.TL+"'’-]",'g'),''),ctx);else dictSearch(t)};
  chip.hidden=false;
},250)});

/* =================== settings =================== */
const status=(t,ok)=>{const s=$('#keyStatus');s.textContent=t;s.className='status '+(ok?'ok':'no')};
async function refreshModels(quiet){
  try{const m=await D.loadModels();
    const sel=$('#model');sel.replaceChildren(...m.text.map(x=>h('option',{value:x.id,text:x.label})));if(!m.text.length)sel.append(h('option',{value:'gemini-flash-lite-latest',text:'gemini-flash-lite-latest'}));
    sel.value=m.text.some(x=>x.id===S.model)?S.model:sel.options[0].value;S.model=sel.value;store.set('dt_model_v2',S.model);
    const ls=$('#liveModel');ls.replaceChildren(...m.live.map(x=>h('option',{value:x.id,text:x.label})));if(!m.live.length)ls.append(h('option',{value:'gemini-2.5-flash-native-audio-preview-12-2025',text:'gemini-2.5-flash-native-audio-preview-12-2025'}));
    ls.value=m.live.some(x=>x.id===S.liveModel)?S.liveModel:ls.options[0].value;S.liveModel=ls.value;store.set('dt_livemodel_v1',S.liveModel);
    status('متصل ✓',true);if(!quiet)toast('تمّ الحفظ والاتصال');D.emit();return{ok:true};
  }catch(err){const bad=!err||err.code==='bad_key';status(bad?'المفتاح غير صالح':'تعذّر التحقّق الآن',false);if(!quiet)toast(D.failMsg(err));return{ok:false,err}}
}
/* the one way to save a key (js/ux.js, the settings card): a key Google refuses is not kept; one that could not be checked (offline, server busy) is */
D.setKey=async k=>{const prev=S.key;S.key=k;store.set('dt_key',k);status('يتحقّق …',true);const r=await refreshModels(true);keyTrk(r);
  if(!r.ok&&r.err&&r.err.code==='bad_key'){S.key=prev;store.set('dt_key',prev||'');if(prev)refreshModels(true);else status('',true);return r}
  if(D.keyCardsClear)D.keyCardsClear();keysCard();D.emit();return r};
const keyTrk=r=>{if(r){if(!r.ok&&r.err&&r.err.code==='bad_key')D.trk('key_error',{why:'refused'});else D.trk('key_saved',{ok:r.ok})}};
/* Gemini key. Google AI Studio gives two formats: the classic «AIza…» (39 characters) and, for newer accounts, «AQ.…» (53).
   findKey takes the key out of whatever was copied around it (GEMINI_API_KEY=…, a line of code, quotes). The format is only a first,
   offline look; whether the key works is checked by asking Google for the models list. */
const KEY_RE=/^(AIza[0-9A-Za-z_-]{30,45}|AQ\.[0-9A-Za-z_.-]{20,300})$/;
const KEY_IN=/(?:^|[^0-9A-Za-z_-])(AIza[0-9A-Za-z_-]{35,45}|AQ\.[0-9A-Za-z_.-]{36,300})/;
const KEY_BAD='هذا ليس مفتاح Gemini: المفتاح يبدأ بـ AIza أو بـ AQ. كما يظهر في Google AI Studio.';
const KEY_CUT='هذا جزء من المفتاح فقط. انسخيه كاملاً بأيقونة النسخ بجانبه.';
const findKey=v=>{v=String(v||'').trim();const m=v.match(KEY_IN);if(m)return m[1].replace(/\.+$/,'');const j=v.replace(/\s+/g,'');return KEY_RE.test(j)?j:''};
const keyCut=v=>/^(AIza|AQ\.)\S*$/.test(v)||/^(\.{2,}|…|•+|\*+)[\w-]{2,}$/.test(v);
/* «احصلي على المفتاح» opens AI Studio in another tab. The time is kept for this tab only, because a phone may throw the app away
   meanwhile: js/ux.js then opens the sheet again. Back here, the key is taken from the clipboard by itself where the browser
   already allows reading it; otherwise «الصقي المفتاح» pulses. */
const AWAY=D.SK('dt_key_away');
let keyAway=false;
D.keyWasAway=()=>{try{return Date.now()-(+sessionStorage.getItem(AWAY)||0)<15*60e3}catch{return false}};
const awaySet=on=>{keyAway=on;try{if(on)sessionStorage.setItem(AWAY,Date.now());else sessionStorage.removeItem(AWAY)}catch{}};
const clipAllowed=async()=>{try{return(await navigator.permissions.query({name:'clipboard-read'})).state==='granted'}catch{return false}};
async function keyBack(){
  if(!keyAway||document.visibilityState!=='visible')return;keyAway=false;
  const b=[...document.querySelectorAll('.keypaste')].find(x=>x.offsetParent);if(!b)return;
  if(await clipAllowed()){for(let i=0;i<20&&!document.hasFocus();i++)await new Promise(r=>setTimeout(r,50));
    let k='';try{k=findKey(await navigator.clipboard.readText())}catch{}
    if(k&&k!==S.key){b.take(k);return}}
  b.classList.remove('nudge');void b.offsetWidth;b.classList.add('nudge');b.focus()}
D.keyBack=()=>{keyAway=true;return keyBack()};
document.addEventListener('visibilitychange',keyBack);window.addEventListener('focus',keyBack);
/* the three steps with their buttons, used by the key sheet and the settings card; one main button at a time.
   A pasted key is checked and saved at once; the field is only the way out where the clipboard cannot be read. */
function keyBox({id,type='text',onSaved}={}){
  let busy=false;
  const inp=h('input',{...(id?{id}:{}),type,dir:'ltr',placeholder:'AIza… أو AQ.…',autocomplete:'off',spellcheck:'false','aria-label':'مفتاح Gemini'});
  const msg=h('p',{class:'hint keymsg',role:'status'});
  const say=(t,ok)=>{msg.textContent=t;msg.className='hint keymsg '+(ok?'ok':'no');D.applyGender&&D.applyGender()};
  const take=async v=>{v=String(v||'').trim();if(!v||busy)return;const k=findKey(v);
    if(!k){D.trk('key_error',{why:'format'});say(keyCut(v)?KEY_CUT:KEY_BAD,false);return}
    busy=true;paste.classList.remove('nudge');inp.value=k;say('أتحقّق من المفتاح…',true);
    const r=await D.setKey(k);busy=false;
    if(!r.ok&&r.err&&r.err.code==='bad_key'){say('لم يقبل Google هذا المفتاح. انسخيه من جديد من AI Studio وحاولي مرة أخرى.',false);return}
    awaySet(false);say('',true);toast(r.ok?'تمّ حفظ المفتاح ✓ يمكنكِ المتابعة الآن':'حُفظ المفتاح، لكن تعذّر التحقّق منه الآن. سنتحقّق منه عند فتح التطبيق في المرة القادمة.');
    if(onSaved)onSaved(r)};
  const man=h('details',{class:'keyman'},h('summary',{text:'لصق المفتاح يدوياً'}),
    h('form',{class:'keyrow',onsubmit:e=>{e.preventDefault();if(inp.value.trim())take(inp.value);else inp.focus()}},inp,h('button',{class:'btn ghost',type:'submit',text:'حفظ'})));
  const paste=h('button',{class:'btn ghost keypaste',type:'button',text:'الصقي المفتاح',onclick:async()=>{paste.classList.remove('nudge');let v='',read=true;
    try{v=await navigator.clipboard.readText()}catch{read=false}
    if(v.trim())take(v);else if(read)say('لم أجد شيئاً منسوخاً. انسخي المفتاح أولاً ثم ارجعي إلى هنا.',false);
    else{man.open=true;inp.focus();say('لم أستطع قراءة الحافظة: اضغطي مطوّلاً على الحقل واختاري «لصق».',false)}}});
  paste.take=take;
  inp.addEventListener('paste',e=>{const v=e.clipboardData&&e.clipboardData.getData('text');if(v){e.preventDefault();inp.value=v.trim();take(v)}});
  const get=h('a',{class:'btn',href:'https://aistudio.google.com/apikey',target:'_blank',rel:'noopener',text:'احصلي على المفتاح',onclick:()=>{awaySet(true);next()}});
  const next=()=>{get.classList.add('ghost');paste.classList.remove('ghost')};
  if(D.keyWasAway())next();
  return h('div',{class:'keybox'},h('ol',{class:'ksteps'},
    h('li',{},h('span',{text:'افتحي صفحة المفتاح في Google، وسجّلي الدخول ووافقي على الشروط.'}),get),
    h('li',{},h('span',{text:'انسخي المفتاح الظاهر هناك بأيقونة النسخ. إن لم يظهر مفتاح، فاضغطي «Create API key» أولاً.'})),
    h('li',{},h('span',{text:'ارجعي إلى هنا، والصقيه.'}),paste)),msg,man);
}
D.keyBox=keyBox;D.findKey=findKey;
$('#keyBox').replaceWith(keyBox({id:'key',type:'password'}));
/* developer tools: more keys, asked in turn when one has reached its limit (gfetch in js/core.js) */
function keysCard(){
  const box=$('#keysCard');if(!box||!document.body.classList.contains('dev'))return;
  const all=D.keyList(),tail=k=>'…'+k.slice(-4),msg=h('p',{class:'hint',role:'status'}),inp=h('input',{type:'password',dir:'ltr',placeholder:'AIza… / AQ.…',autocomplete:'off',spellcheck:'false','aria-label':'مفتاح إضافي'});
  const state=k=>{const t=D.keyOutAny(k);return t?'بلغ الحد حتى '+new Date(t).toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'}):'متاح'};
  const add=async e=>{e.preventDefault();const k=findKey(inp.value);if(!k){msg.textContent=KEY_BAD;return}
    if(D.keyList().includes(k)){msg.textContent='هذا المفتاح مضاف من قبل.';return}
    msg.textContent='جارٍ التحقّق من المفتاح…';let r;try{r=await fetch(D.API+'models?pageSize=1&key='+encodeURIComponent(k))}catch{msg.textContent='تعذّر الوصول إلى Google، ولم يُحفظ المفتاح.';return}
    if([400,401,403].includes(r.status)){msg.textContent='لم يقبل Google هذا المفتاح.';return}
    store.set('dt_keys_v1',[...store.get('dt_keys_v1',[]),k]);keysCard();toast('أُضيف المفتاح ✓')};
  box.replaceChildren(h('h2',{class:'h2',style:'margin-top:0',text:'مفاتيح Gemini إضافية'}),
    h('p',{class:'why',text:'للتطوير فقط، في هذا الجهاز. عند بلوغ حد مفتاح ينتقل التطبيق إلى التالي، ومنه استوديو الأصوات والمكالمة.'}),
    h('ul',{class:'devkeys'},all.map((k,i)=>h('li',{},h('span',{text:String(i+1)}),h('bdi',{dir:'ltr',text:tail(k)}),h('span',{class:'hint',text:(k===S.key?'الأساسي · ':'')+state(k)}),
      k===S.key?null:h('button',{class:'mini',type:'button',text:'حذف','aria-label':'حذف المفتاح '+tail(k),onclick:()=>{store.set('dt_keys_v1',store.get('dt_keys_v1',[]).filter(x=>x!==k));keysCard()}})))),
    h('form',{class:'keyrow',onsubmit:add},inp,h('button',{class:'btn ghost',type:'submit',text:'إضافة'})),msg,
    h('p',{class:'hint',text:'المفاتيح من مشروع Google واحد تتقاسم الحد نفسه.'}));
}
window.addEventListener('dt-keys',keysCard);window.addEventListener('load',keysCard);D.keysCard=keysCard;
$('#model').addEventListener('change',()=>{S.model=$('#model').value;store.set('dt_model_v2',S.model)});
$('#liveModel').addEventListener('change',()=>{S.liveModel=$('#liveModel').value;store.set('dt_livemodel_v1',S.liveModel)});
$('#goal').addEventListener('change',()=>{const p=D.P();D.saveProfile({...p,goalMin:+$('#goal').value})});
$('#voice').addEventListener('change',()=>D.savePrefs({voice:$('#voice').value}));
/* «سرعة التحدث»: one speed for coach, texts, stories and listening; the listening bar changes the same value */
D.syncRate=()=>{const r=String(D.speakRate()),s=$('#rate');if(s)s.value=[...s.options].some(o=>o.value===r)?r:'1'};D.syncRate();
$('#rate').addEventListener('change',()=>D.savePrefs({rate:+$('#rate').value}));
/* «الانتقال التلقائي» (js/flow.js): on unless she turned it off */
{const f=$('#follow');if(f){f.checked=S.prefs.follow!==false;f.addEventListener('change',e=>D.savePrefs({follow:e.target.checked}))}}$('#sounds').checked=S.prefs.sounds!==false;$('#sounds').addEventListener('change',e=>{D.savePrefs({sounds:e.target.checked});if(e.target.checked&&D.chime)D.chime(true,{force:true})});
$('#autoNext').checked=S.prefs.autoNext!==false;$('#autoNext').addEventListener('change',e=>{D.savePrefs({autoNext:e.target.checked});if(!e.target.checked&&D.flowBarClose)D.flowBarClose()});
/* «كمية النص على الأسطوانة» (كتاب يوتيوب): scales the drum's height and how many sentences it shows; 1.2 = default */
const DRK=[1,1.2,1.45,1.75];D.drumK=()=>DRK.includes(+S.prefs.drumSize)?+S.prefs.drumSize:1.2;
const drkApply=()=>document.documentElement.style.setProperty('--drk',D.drumK());drkApply();
/* D.drumSet: also used by the «⋯» menu of the YouTube book, so both selects stay in step */
D.drumSet=k=>{D.savePrefs({drumSize:+k});drkApply();$('#drumSize').value=String(D.drumK())};D.DRK=DRK;
$('#drumSize').value=String(D.drumK());$('#drumSize').addEventListener('change',e=>D.drumSet(e.target.value));
$('#rateTry').addEventListener('click',e=>{e.preventDefault();D.speak(LANG.greeting)});
function fillVoices(){const sel=$('#voice'),cur=S.prefs.voice||'';sel.replaceChildren(h('option',{value:'',text:'تلقائي'}),...(speechSynthesis.getVoices()||[]).filter(v=>LANG.voiceRe.test(v.lang)).map(v=>h('option',{value:v.name,text:v.name+' ('+v.lang+')'})));sel.value=[...sel.options].some(o=>o.value===cur)?cur:''}
if('speechSynthesis'in window){fillVoices();speechSynthesis.addEventListener('voiceschanged',fillVoices)}
/* the first language that goes with an interface language; without an Arabic interface (Arabic is taught) it is that language */
function nativeOf(k){return !D.LANGS.ar||k==='en'||LANG.two?k:'ar'}
function setLang(k,fromOnb){if(k===D.lang())return;D.savePrefs({lang:k});const p=S.profile;if(fromOnb&&p&&!p.native)D.saveProfile({...p,native:nativeOf(k)});if(fromOnb)store.set('dt_onb_native',nativeOf(k));location.reload()}
D.setLang=setLang;
const langPick=fromOnb=>h('div',{class:'langpick',role:'group','aria-label':'لغة الواجهة'},Object.entries(D.LANGS).map(([k,t])=>h('button',{type:'button',class:'gopt','aria-pressed':String(D.lang()===k),'data-noi18n':'',lang:k,onclick:()=>setLang(k,fromOnb)},h('b',{text:t}))));
function langCard(){
  const c=$('#langCard');if(!c)return;const p=D.P();const cur=D.native();
  const nat=h('select',{'aria-label':'لغتي الأم'},...(D.LANGS.ar&&!LANG.two?[['ar','العربية'],['en','English']]:Object.entries(D.LANGS)).map(([v,t])=>h('option',{value:v,text:t,'data-noi18n':''})),h('option',{value:'other',text:'لغة أخرى'}));nat.value=cur;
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
  langCard();trFixCard();D.glossReady().then(()=>trFixCard());D.track?.settings();
  $('#dictUrl').value=S.prefs.koBase||S.prefs.dictUrl||'';dictStatus(false);D.sharedSettings&&D.sharedSettings();
  const cur=p.gender||'';$('#genderSet').hidden=$('#genderSet').previousElementSibling.hidden=!D.needsGender();$('#genderSet').replaceChildren(...[['f','بصيغة المؤنث','«ابدئي، أحسنتِ»'],['m','بصيغة المذكر','«ابدأ، أحسنتَ»']].map(([v,t,d])=>h('button',{type:'button',class:'gopt','aria-pressed':String(cur===v),onclick:()=>{if(D.P().gender===v)return;D.genderPreview=null;D.saveProfile({...D.P(),gender:v});D.applyGender&&D.applyGender();renderSettings();toast(v==='m'?'سأخاطبك بصيغة المذكر':'سأخاطبكِ بصيغة المؤنث')}},h('b',{text:t}),h('span',{text:d,'data-nog':''}))));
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
D.track?.testerAsk();
})();
