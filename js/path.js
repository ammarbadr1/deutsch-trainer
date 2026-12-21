/* path.js — CEFR placement (A1–C2), personal learning path, lessons, weaknesses, explanations, challenges, friends, monthly report */
(()=>{
'use strict';
const D=window.DT,{$,h,de,store,today,addDays,norm,toast,LEVELS,LV,TOPICS,SKILLS,CATS,S,CTX}=D;

/* =================== curriculum =================== */
const GRAMMAR={
 A1:[['Verbkonjugation im Präsens','تصريف الأفعال في المضارع'],['Artikel der, die, das und ein, eine','أدوات التعريف والتنكير'],['Akkusativ (den, einen)','حالة المفعول به Akkusativ'],['W-Fragen und Ja/Nein-Fragen','صياغة الأسئلة'],['Modalverben (können, müssen, wollen)','الأفعال المساعدة (können, müssen…)'],['Trennbare Verben','الأفعال المنفصلة'],['Possessivartikel (mein, dein, sein, ihr)','ضمائر الملكية'],['Negation mit nicht und kein','النفي بـ nicht و kein']],
 A2:[['Perfekt mit haben und sein','الماضي التام Perfekt'],['Dativ (dem, der, einem)','حالة Dativ'],['Wechselpräpositionen (in, auf, an …)','حروف الجر المتغيّرة'],['Nebensätze mit weil und dass','الجمل التابعة مع weil و dass'],['Nebensätze mit wenn','الجمل الشرطية مع wenn'],['Komparativ und Superlativ','المقارنة والتفضيل'],['Reflexive Verben','الأفعال الانعكاسية'],['Präteritum von sein, haben und Modalverben','الماضي البسيط لـ sein و haben']],
 B1:[['Präteritum regelmäßiger und unregelmäßiger Verben','الماضي البسيط Präteritum'],['Relativsätze','جمل الصلة (الذي، التي)'],['Konjunktiv II (würde, hätte, wäre, könnte)','صيغة التمنّي والتهذيب Konjunktiv II'],['Passiv im Präsens','المبني للمجهول'],['Infinitiv mit zu','المصدر مع zu'],['Adjektivdeklination','تصريف الصفات'],['Nebensätze mit obwohl, als, damit','الجمل التابعة مع obwohl و als و damit'],['Genitiv und Präpositionen mit Genitiv','حالة Genitiv']],
 B2:[['Passiv mit Modalverben und im Perfekt','المجهول مع الأفعال المساعدة'],['Indirekte Rede mit Konjunktiv I','الكلام المنقول Konjunktiv I'],['Partizipien als Adjektive','اسم الفاعل والمفعول كصفة'],['Nominalisierung','تحويل الأفعال إلى أسماء'],['Zweiteilige Konnektoren (je … desto, sowohl … als auch)','أدوات الربط الثنائية'],['Futur I und II für Vermutungen','المستقبل للتعبير عن الاحتمال'],['Verben mit festen Präpositionen','أفعال مع حروف جر ثابتة'],['Konzessive und adversative Sätze','جمل التنازل والمقابلة']],
 C1:[['Nominalstil und Verbalstil','الأسلوب الاسمي والفعلي'],['Erweiterte Partizipialattribute','الصفات الموسّعة باسم المفعول'],['Funktionsverbgefüge','التراكيب الفعلية الثابتة'],['Modalpartikeln (ja, doch, eben, halt)','أدوات التلوين في الكلام'],['Konjunktiv II der Vergangenheit','Konjunktiv II في الماضي'],['Textkohärenz und komplexe Konnektoren','ترابط النص وأدوات الربط المعقّدة'],['Subjektive Bedeutung der Modalverben','المعنى الذاتي للأفعال المساعدة'],['Register: formell und informell','المستوى الرسمي وغير الرسمي']],
 C2:[['Stilistische Feinheiten und Register','دقائق الأسلوب'],['Idiomatische Wendungen','التعابير الاصطلاحية'],['Wortbildung und Komposita','بناء الكلمات المركّبة'],['Rhetorische Mittel in der Argumentation','الأدوات البلاغية في الحِجاج'],['Fachsprachliche Strukturen','تراكيب اللغة المتخصّصة'],['Ironie und Implikatur','السخرية والمعنى الضمني'],['Komplexe Satzgefüge','الجمل المركّبة المعقّدة'],['Textsortenmerkmale','خصائص أنواع النصوص']]
};
D.GRAMMAR_ALL=Object.values(GRAMMAR).flat();D.GRAMMAR=GRAMMAR;
const CEFR_AR={A1:'تفهمين وتستخدمين عبارات يومية بسيطة جداً، وتعرّفين بنفسكِ.',A2:'تتواصلين في مواقف يومية روتينية بجمل بسيطة.',B1:'تتدبّرين معظم المواقف اليومية وتتحدّثين عن تجاربكِ وآرائكِ.',B2:'تتحدّثين بطلاقة نسبية وتفهمين نصوصاً معقّدة في مواضيع مألوفة.',C1:'تعبّرين بدقّة ومرونة وتفهمين نصوصاً طويلة وصعبة.',C2:'تفهمين تقريباً كل ما تسمعينه أو تقرئينه، وتعبّرين بدقّة عن الفروق الدقيقة.'};
const STEPS=['lesson','chat','listen','read','write','test'];
const STEP_AR={lesson:'الدرس',chat:'محادثة',listen:'استماع',read:'قراءة',write:'كتابة',test:'اختبار الوحدة'};
const CATDE={artikel:'Artikel (der, die, das) und Genus',kasus:'Akkusativ und Dativ',verb:'Verbkonjugation und Zeitformen',wortstellung:'Wortstellung (Verb an Position 2, Verb am Ende im Nebensatz)',praeposition:'Präpositionen und ihre Kasus',wortschatz:'passende Wörter und Wendungen',rechtschreibung:'Rechtschreibung und Großschreibung',woertlich:'Denken auf Deutsch statt wörtlich aus dem Arabischen übersetzen (typische Lehnübersetzungen und ihre natürlichen deutschen Entsprechungen)',andere:'häufige Fehler'};

/* =================== path state =================== */
const loadPath=()=>store.get('dt_path_v1',null);
const savePath=p=>{store.set('dt_path_v1',p);D.emit()};
/* paths of the other levels: kept when she moves on, so earlier levels stay open for review */
const loadArch=()=>store.get('dt_paths_v1',{});
const saveArch=a=>store.set('dt_paths_v1',a);
const levelOf=unitId=>String(unitId).split('-')[0];
function getPath(lv){const cur=loadPath();if(cur&&cur.level===lv)return cur;return loadArch()[lv]||makePath(lv)}
function putPath(p){const cur=loadPath();if(cur&&cur.level===p.level){savePath(p);return}const a=loadArch();a[p.level]=p;saveArch(a);D.emit()}
let viewLv=null; /* level shown in «مساري»; null = her current level */
function buildPath(force){
  const prof=D.P();if(!S.profile)return null;
  const lv=prof.level||'A2';const old=loadPath();
  if(old&&old.level===lv&&!force)return old;
  if(old&&old.level===lv&&force&&old.units.some(u=>Object.keys(u.done||{}).length))return old;
  const a=loadArch();
  if(old&&old.level!==lv&&old.units.some(u=>Object.keys(u.done||{}).length))a[old.level]=old;
  const back=a[lv];delete a[lv];saveArch(a);
  if(back){savePath(back);return back}
  const p=makePath(lv);savePath(p);return p;
}
function makePath(lv){
  const prof=D.P();
  let tps=D.goalTopics();if(!tps.length)tps=['alltag','einkaufen','arzt','freizeit','wohnung','arbeit','verkehr','nachbarn'];
  const needs=prof.needs||[];
  const order=['lesson','chat','listen','read','write'].sort((a,b)=>pri(b)-pri(a));
  function pri(s){if(s==='lesson')return 9;const m={chat:'Sprechen',listen:'Hören',read:'Lesen',write:'Schreiben'};return needs.includes(m[s])?2:needs.length?0:1}
  return{level:lv,built:today(),order:[...order,'test'],units:GRAMMAR[lv].map((g,i)=>({id:lv+'-'+i,i,grammar:g,topic:tps[i%tps.length],done:{},scores:{},complete:false}))};
}
D.buildPath=buildPath;
const curUnit=p=>p&&p.units.find(u=>!u.complete);
function nextStep(u,p){return u&&p.order.find(s=>!u.done[s])}
const openAbc=()=>D.alphabetOpen($('#p-area'),{back:{text:'رجوع إلى المسار',fn:()=>{$('#p-area').replaceChildren();pathShow()}}});
/* «البداية: الضمائر»: a course lesson after the alphabet and before unit 1 (D.COURSE_START.A1 in js/course-a1.js).
   Not a path unit: its result is kept apart (dt_start_v1), so the units and saved paths stay as they are. */
const KS='dt_start_v1';
const startL=()=>((D.COURSE_START||{}).A1||[])[0]||null;
const startDone=()=>{const L=startL();return!L||!!store.get(KS,{})[L.id]};
D.startDone=startDone;
D.startOpen=(area,back)=>{const L=startL();if(!L)return;
  D.courseView(area,L,{level:'A1',title:'البداية: الضمائر',back,onDone:sc=>{
    if(sc<60){toast('حاولي مرة أخرى: تحتاجين 60% لإكمال الدرس');return}
    const s=store.get(KS,{}),first=!s[L.id];s[L.id]=Math.max(s[L.id]||0,sc);store.set(KS,s);
    if(first){D.act&&D.act('path');toast('✓ أكملتِ «البداية: الضمائر»')}D.emit&&D.emit()}})};
D.startListen=()=>{const L=startL();if(L&&L.listen&&D.skillsOpenShared)D.skillsOpenShared({kind:'listen',level:'A1',key:(L.listen.kind||'dialog')+'|course',data:{...L.listen,_id:L.id}})};
const openStart=()=>D.startOpen($('#p-area'),{text:'رجوع إلى المسار',fn:()=>{pathShow();window.scrollTo({top:0})}});
D.pathStarted=()=>!!loadPath();
D.pathNext=()=>{
  if(S.profile&&(D.P().level||'A2')==='A1'){const p0=loadPath(),fresh=!(p0&&p0.units.some(u=>Object.keys(u.done||{}).length));
    if(fresh&&D.abcDone&&!D.abcDone())return{label:'البداية: الأبجدية الألمانية',go:()=>{D.show('path');openAbc()}};
    if(fresh&&!startDone())return{label:'البداية: الضمائر',go:()=>{D.show('path');openStart()}}}
  const p=loadPath();const u=curUnit(p);if(!u)return null;const s=nextStep(u,p);if(!s)return null;
  /* where she is in the unit, and the step she finished last (the one before this) */
  const k=p.order.indexOf(s),prev=p.order.slice(0,k).reverse().find(x=>u.done[x]);
  return{label:`${STEP_AR[s]} — الوحدة ${u.i+1}: ${u.grammar[1]}`,title:`${STEP_AR[s]}: ${u.grammar[1]}`,where:`الوحدة ${u.i+1} · الخطوة ${k+1} من ${p.order.length}`,prev:prev?STEP_AR[prev]:'',go:()=>{D.show('path');launch(u.id,s)}}};

function completeStep(unitId,step,score){
  if(!S.profile)return;const p=getPath(levelOf(unitId));const u=p.units.find(x=>x.id===unitId);if(!u)return;
  const first=!u.done[step];u.done[step]=true;u.scores[step]=Math.max(u.scores[step]||0,Math.round(score));putPath(p);
  if(first){D.act('path');D.gainXP(10);toast(`✓ أكملتِ «${STEP_AR[step]}» في الوحدة ${u.i+1}`)}
  /* «جلسة اليوم» waits for this step: it leads on to its summary instead (session.js) */
  if(D.sessionStepDone&&D.sessionStepDone(STEP_AR[step]))return;
  /* unit session: a step started from the path leads straight to the unit's next step */
  if(CTX.flow===unitId&&CTX.step===step){const nx=p.order.find(s=>!u.done[s]&&canRun(p,u,s));
    if(nx)setTimeout(()=>D.flowBar({title:`الوحدة ${u.i+1} · ✓ ${STEP_AR[step]}`,steps:p.order.map(s=>({done:!!u.done[s],cur:s===nx})),nextT:STEP_AR[nx],
      go:()=>launch(unitId,nx),secs:step==='write'?0:step==='chat'?8:5}),step==='lesson'?0:600)}
}
D.completeStep=completeStep;D.loadPath=loadPath;

/* =================== path view =================== */
function pathShow(){
  const head=$('#p-head'),list=$('#p-units'),area=$('#p-area');
  if(!S.profile){head.replaceChildren(h('div',{class:'empty'},'أكملي التعريف بنفسكِ أولاً.',h('div',{class:'acts',style:'justify-content:center'},h('button',{class:'btn',type:'button',text:'ابدئي',onclick:()=>D.openOnboarding()}))));list.replaceChildren();return}
  const curP=buildPath(false),curLv=curP.level,ci=LV.indexOf(curLv);
  if(viewLv&&LV.indexOf(viewLv)>=ci)viewLv=null;
  const review=!!viewLv,p=review?getPath(viewLv):curP;const lv=p.level;const doneN=p.units.filter(u=>u.complete).length;
  const started=p.units.some(u=>Object.keys(u.done||{}).length); // after the first step the placement test is a plain link
  const tabs=ci>0?h('div',{class:'acts lvtabs',role:'group','aria-label':'المستويات',style:'margin-top:10px'},LV.slice(0,ci+1).map(l=>h('button',{type:'button',class:'mini de','aria-pressed':String(l===lv),text:l,onclick:()=>{viewLv=l===curLv?null:l;area.replaceChildren();pathShow()}}))):null;
  head.replaceChildren(h('div',{class:'lvlhero'},h('div',{class:'lv de',text:lv}),h('div',{style:'flex:1;min-width:200px'},h('p',{style:'font-weight:700;font-size:18px',text:review?`مراجعة المستوى ${lv}`:`مستواكِ الحالي: ${LEVELS[lv][0]}`}),h('p',{style:'opacity:.85',text:CEFR_AR[lv]}),h('div',{class:'cefr'},LV.map(x=>h('i',{class:x===lv?'cur':LV.indexOf(x)<LV.indexOf(lv)?'on':''})))),
    review?null:started?null:h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:'اختبار تحديد المستوى',onclick:startPlacement}))),
    tabs,
    review?null:h('div',{class:'acts plinks',style:'margin-top:8px'},started?h('button',{class:'linkbtn',type:'button',text:'أعيدي اختبار المستوى',onclick:startPlacement}):null,h('button',{class:'linkbtn',type:'button',text:'فهرس القواعد ←',onclick:()=>D.show('grammar')})),
    review?h('p',{class:'why',style:'margin-top:10px',text:`مراجعة ${lv}: كل الوحدات مفتوحة، ويمكنكِ إعادة أي خطوة. التقدّم هنا لا يغيّر مستواكِ.`}):h('p',{class:'why',style:'margin-top:10px',text:`الوحدات المكتملة: ${doneN} من ${D.n(p.units.length,'wahda')}. كل وحدة: درس قواعد مبسّط، ثم تطبيقه في محادثة واستماع وقراءة وكتابة على موضوع من أهدافكِ، ثم اختبار قصير.`}));
  const cu=review?null:curUnit(p);list.replaceChildren();
  if(lv==='A1'&&D.alphabetOpen){const ok=D.abcDone();
    list.append(h('div',{id:'p-abc',class:'unit'+(ok?' done':' cur')},h('h3',{},'البداية: الأبجدية الألمانية',h('small',{text:ok?'مكتملة ✓':''})),
      h('p',{class:'g',text:ok?'الحروف وأسماؤها والتهجئة.':'ابدئي من هنا إن كانت الحروف الألمانية جديدة عليكِ: الحروف وأسماؤها والتهجئة.'}),
      h('div',{class:'acts'},h('button',{class:ok?'btn ghost':'btn',type:'button',text:ok?'راجعي الأبجدية':'افتحي',onclick:openAbc}))))}
  if(lv==='A1'&&startL()){const ok=startDone(),ready=!D.abcDone||D.abcDone(),L0=startL();
    list.append(h('div',{id:'p-start',class:'unit'+(ok?' done':ready?' cur':'')},h('h3',{},'البداية: الضمائر',h('small',{text:ok?'مكتملة ✓':''})),
      h('p',{class:'g'},h('span',{text:'من هو ومن هي؟ '}),de('span','ich, du, er, sie, es, wir, ihr, sie, Sie')),
      h('div',{class:'acts'},h('button',{class:ok||!ready?'btn ghost':'btn',type:'button',text:ok?'راجعي الدرس':'افتحي الدرس',onclick:openStart}),
        L0.listen&&D.skillsOpenShared?h('button',{class:'btn ghost',type:'button',text:'استماع',onclick:D.startListen}):null)))}
  p.units.forEach((u,i)=>{
    const unlocked=review||i===0||p.units[i-1].complete||u.complete;const isCur=cu&&cu.id===u.id;
    /* numbered steps in their order; the next one is the filled button */
    const nx=unlocked&&!u.complete?nextStep(u,p):null,nDone=p.order.filter(s=>u.done[s]).length;
    const steps=h('div',{class:'stepsrow'},p.order.map((s,k)=>h('button',{type:'button',class:'step'+(u.done[s]?' ok':'')+(nx===s?' next':''),disabled:!unlocked,'aria-current':nx===s?'step':false,onclick:()=>launch(u.id,s)},
      h('span',{class:'sn',text:u.done[s]?'✓':String(k+1)}),h('span',{class:'sl',text:STEP_AR[s]}),u.scores[s]!=null&&s!=='chat'&&s!=='lesson'?h('small',{class:'de',text:u.scores[s]+'%'}):null)));
    list.append(h('div',{class:'unit'+(u.complete?' done':isCur?' cur':!unlocked?' locked':'')},h('h3',{},`الوحدة ${i+1}: ${u.grammar[1]}`,h('small',{text:u.complete?'مكتملة ✓':!unlocked?`تُفتح بعد إكمال الوحدة ${i}`:nDone?`${nDone} من ${p.order.length}`:''})),h('p',{class:'g'},de('span',u.grammar[0]),' · الموضوع: '+TOPICS[u.topic][0]),unlocked?steps:null,
      !review&&!u.complete&&unlocked&&!u.done.lesson?h('p',{class:'hint',text:'تعرفين هذه القواعد جيداً؟ اختبار الوحدة مباشرة يتجاوزها إذا نجحتِ.'}):null));
  });
  if(!cu&&!review)list.append(h('div',{class:'celebrate'},h('b',{text:`أنهيتِ كل وحدات ${lv}! 🎉`}),h('p',{text:'هل أنتِ مستعدّة للمستوى التالي؟'}),LV.indexOf(lv)<5?h('button',{class:'btn',type:'button',text:'اختبار الانتقال إلى '+LV[LV.indexOf(lv)+1],onclick:levelUpTest}):h('p',{text:'وصلتِ إلى أعلى مستوى. استمرّي في الممارسة!'})));
  if(!area.dataset.keep)area.replaceChildren();
}
D.pathShow=pathShow;D.on(()=>{if(!$('#v-path').hidden&&!$('#p-area').dataset.busy)renderUnitsOnly()});
function renderUnitsOnly(){const a=$('#p-area');a.dataset.keep='1';pathShow();delete a.dataset.keep}

/* without a Gemini key only the steps with shipped content can start (the same rule as in launch) */
function canRun(p,u,step){if(S.key)return true;const C=D.courseLesson&&D.courseLesson(p.level,u.i,u.grammar[0]);if(!C)return false;
  return step==='lesson'||step==='test'||(step==='listen'&&!!C.listen&&!!D.skillsOpenShared)||(step==='write'&&!!C.write)||(step==='read'&&!!(D.skillsOpenShared&&D.BANK&&D.BANK[p.level]&&(D.BANK[p.level].unitRead||[])[u.i]))}
function launch(unitId,step){
  const p=getPath(levelOf(unitId));const u=p.units.find(x=>x.id===unitId);if(!u)return;
  const C=D.courseLesson&&D.courseLesson(p.level,u.i,u.grammar[0]),course=step==='lesson'&&C,cl=step==='listen'&&C&&C.listen&&D.skillsOpenShared?C:null;
  /* the unit's own reading text (js/bank-*.js) and the course writing task: no request to write them */
  const ur=step==='read'&&C&&D.skillsOpenShared&&D.BANK&&D.BANK[p.level]&&(D.BANK[p.level].unitRead||[])[u.i]||null,cw=step==='write'&&C&&C.write||null;
  if(!course&&!cl&&!ur&&!(step==='test'&&C)&&!S.key){D.needKey();return}
  CTX.unit=u.id;CTX.step=step;CTX.grammar=u.grammar[0];CTX.count=0;CTX.good=0;CTX.flow=u.id;D.flowBarClose&&D.flowBarClose();
  if(ur){D.skillsOpenShared({kind:'read',level:p.level,key:(ur.kind||'info')+'|unit',data:D.bankPrep?D.bankPrep(ur):ur});return}
  if(cw){D.show('skills');D.skillsShow('write',{task:{...cw,kind:'unit'},level:p.level});return}
  if(cl){D.skillsOpenShared({kind:'listen',level:p.level,key:(cl.listen.kind||'dialog')+'|course',data:{...cl.listen,_id:cl.id}});return}
  if(course){D.courseView($('#p-area'),course,{level:p.level,title:`الوحدة ${u.i+1} — الدرس`,back:{text:'رجوع إلى المسار',fn:()=>{pathShow();window.scrollTo({top:0})}},onDone:sc=>{if(sc>=60)completeStep(u.id,'lesson',sc);else toast('حاولي مرة أخرى: تحتاجين 60% لإكمال الدرس')}});return}
  if(step==='lesson'){lessonView($('#p-area'),{grammar:u.grammar[0],level:p.level,topic:D.topicText(u.topic),title:`الوحدة ${u.i+1} — الدرس`,onDone:sc=>{if(sc>=60)completeStep(u.id,'lesson',sc);else toast('حاولي مرة أخرى: تحتاجين 60% لإكمال الدرس')}});return}
  if(step==='test'){unitTest(u,p);return}
  if(step==='chat'){D.show('chat');const t=$('#topic');if(t.querySelector(`option[value="${u.topic}"]`))t.value=u.topic;if($('#level').querySelector(`option[value="${p.level}"]`))$('#level').value=p.level;D.toast('محادثة الوحدة: 8 جمل تستخدمين فيها قواعد الدرس');D.startChat();return}
  D.show('skills');D.skillsShow(step,{topic:u.topic,go:true,level:p.level});
}
D.onChatSentence=good=>{
  if(CTX.step!=='chat'||!CTX.unit)return;CTX.count++;if(good)CTX.good++;
  if(CTX.count===8)completeStep(CTX.unit,'chat',Math.round(CTX.good/8*100));
};
D.onScore((skill,score)=>{
  if(!CTX.unit||CTX.step!==skill||!['listen','read','write'].includes(skill))return;
  if(score>=50)completeStep(CTX.unit,skill,score);else toast('تحتاجين 50% لإكمال هذه الخطوة. جرّبي تمريناً آخر.');
});

/* =================== lesson + exercises component =================== */
D.exercisesBlock=(items,onScore,opts)=>exercisesBlock(items,onScore,opts);
/* opts: {level, neutral, sharedId, onChecked(items)} — onScore(sc,ok,n,rev) is called again with rev={prev} after a successful dispute */
function exercisesBlock(items,onScore,opts={}){
  let live=(items||[]).filter(x=>x&&typeof x==='object');
  const wrap=h('div',{class:'lesson s-area'}),list=h('div',{class:'ex-list'});
  const mc=x=>x.type==='mc'&&Array.isArray(x.options);
  /* «تلميح» ladder: what to think about → meaning of the sentence → first letter and length / one wrong option removed */
  const hintBox=x=>{
    const ans=mc(x)?String(x.options[+x.answer]||''):String(x.answer_de||'').split('/')[0].trim();
    const leaks=t=>{const a=norm(ans);return a.length>1&&norm(t).split(/\s+/).some(w=>w===a)||a.length>3&&norm(t).includes(a)};
    const full=String(x.prompt_de||'').replace(/_{2,}|…/,ans);
    const steps=[];const think=x.hint_ar&&!leaks(x.hint_ar)?x.hint_ar:opts.rule;
    if(think)steps.push(()=>think);
    if(x.sentence_ar&&!x._meaningShown)steps.push(()=>D.trFix?D.trFix(full,x.sentence_ar):x.sentence_ar);
    steps.push(()=>{
      if(mc(x)){const wrong=x.options.map((_,j)=>j).filter(j=>j!==+x.answer&&j!==x._sel&&!(x._ob&&x._ob.children[j].disabled));
        const j=wrong[Math.floor(Math.random()*wrong.length)];if(j!=null&&x._ob){const c=x._ob.children[j];c.disabled=true;c.classList.add('elim')}return'حذفتُ إجابة خاطئة.'}
      return h('span',{},h('span',{text:'أول حرف وعدد الحروف: '}),h('span',{class:'de',dir:'ltr',text:ans.split(/\s+/).map(w=>[w[0],...Array(Math.max(0,w.length-1)).fill('_')].join(' ')).join('   ')}))});
    const box=h('div',{class:'exhints'});let k=0;
    const b=h('button',{class:'mini hintbtn',type:'button',text:'تلميح',onclick:()=>{if(wrap.dataset.done||x._st)return;x._hint=true;
      const v=steps[k++]();box.append(typeof v==='string'?h('p',{class:'exhint',text:v}):h('p',{class:'exhint'},v));
      if(k>=steps.length)b.remove();else b.textContent='تلميح آخر'}});
    return[b,box];
  };
  const build=(x,i)=>{x._hint=false;
    const cue=!mc(x)&&D.gapCue(x);
    const meaning=!mc(x)&&!cue&&x.sentence_ar?(D.trFix?D.trFix(String(x.prompt_de||'').replace(/_{2,}|…/,String(x.answer_de||'').split('/')[0]),x.sentence_ar):x.sentence_ar):'';
    x._meaningShown=!!meaning;
    const row=h('div',{class:'ex-row'},x._num=h('b',{text:`${i+1}. ${x.q_ar||''}`}),x.prompt_de?h('div',{class:'gapline'},de('span',x.prompt_de,'gap'),cue?de('span',`(${cue})`,'cue'):null):null,meaning?h('p',{class:'cue-ar',text:meaning}):null);
    if(mc(x)){const ob=h('div',{class:'opts2 q',style:'border:0;padding:0'});if(x._opts!==JSON.stringify(x.options))x._sel=null;x._opts=JSON.stringify(x.options);
      x.options.forEach((o,j)=>ob.append(h('button',{type:'button',class:'opt de'+(x._sel===j?' sel':''),text:o,onclick:()=>{if(wrap.dataset.done||x._st)return;x._sel=j;[...ob.children].forEach((c,k)=>c.classList.toggle('sel',k===j));judge(x)}})));row.append(ob);x._ob=ob;x._in=null}
    else{const prev=x._in?x._in.value:'';x._in=h('input',{class:'de',dir:'ltr',lang:'de',type:'text',autocomplete:'off',autocorrect:'off',spellcheck:'false','aria-label':'الإجابة'});x._in.value=prev;const chk=h('button',{class:'btn',type:'submit',text:'تحقّقي'});row.append(h('form',{class:'answer',onsubmit:e=>{e.preventDefault();if(wrap.dataset.done||x._st||!x._in.value.trim())return;chk.remove();judge(x)}},x._in,chk));x._ob=null}
    if(opts.hints!==false)row.append(...hintBox(x));
    x._row=row;return row};
  list.append(...live.map(build));
  const note=h('p',{class:'hint',hidden:true,text:'حُذفت تمارين فيها أخطاء ولم يمكن إصلاحها.'});
  let res=null;
  const tally=()=>{let ok=0,n=0;for(const x of live){if(x._st==='void')continue;n++;if(x._st==='right')ok+=x._hint?.5:1} /* right after a hint: half a point */return{sc:n?Math.round(ok/n*100):100,ok,n}};
  const dispute=x=>D.disputeBtn(()=>({instr:x.q_ar,prompt:x.prompt_de,options:x._ob?x.options:null,answer:+x.answer,answer_de:x.answer_de,given:x._ob?x._sel:x._in.value.trim(),level:opts.level}),v=>{
    if(v.verdict==='learner_wrong')return;
    const prev=res;
    if(v.verdict==='learner_right'){x._st='right';x._row.classList.replace('wrong','right');if(x._ob&&x._sel!=null)x._ob.children[x._sel].classList.replace('wrong','right');if(!x._ob)x.answer_de=[x.answer_de,x._in.value.trim()].filter(Boolean).join('/')}
    else{x._st='void';x._row.classList.replace('wrong','void')}
    if(wrap.dataset.done){res=tally();onScore(res.sc,res.ok,res.n,{prev})}
  },{sharedId:opts.sharedId});
  /* one exercise at a time (Ammar, 2026-12-21): judged at once, with a sound; right → the next one by itself,
     wrong → the right answer and the explanation show, she gives the right answer, then on. At the end all show again. */
  let cur=0;const pos=h('p',{class:'why qpos','aria-live':'polite'});
  const showX=()=>{if(wrap.dataset.done)return;live.forEach((x,k)=>x._row.hidden=k!==cur);pos.textContent=live.length?`التمرين ${cur+1} من ${live.length}`:''};
  const end=()=>{if(wrap.dataset.done)return;wrap.dataset.done='1';pos.remove();wrap.querySelectorAll('.hintbtn').forEach(b=>b.remove());
    for(const x of live){x._row.hidden=false;if(x._st)continue;x._st='wrong';x._row.classList.add('wrong');
      if(x._ob)[...x._ob.children].forEach((c,k)=>{c.disabled=true;if(k===+x.answer)c.classList.add('right')});
      else{x._in.disabled=true;const f=x._in.closest('form');f&&f.querySelector('button')?.remove();x._row.append(h('div',{class:'de',style:'font-weight:700'},'✓ '+String(x.answer_de||'').split('/')[0]))}}
    res=tally();onScore(res.sc,res.ok,res.n)};
  const next=()=>{if(wrap.dataset.done)return;if(cur<live.length-1){cur++;showX();const f=live[cur]._row.querySelector('.opt,input');f&&f.focus({preventScroll:true})}else end()};
  function judge(x){
    const i=live.indexOf(x),lbl=i+1<live.length?'التالي':'النتيجة';let right;
    if(x._ob){right=x._sel===+x.answer;[...x._ob.children].forEach((c,k)=>{if(k===x._sel)c.classList.add(right?'right':'wrong')})}
    else{const a=norm(x._in.value);right=String(x.answer_de||'').split('/').some(v=>norm(v)===a);x._in.disabled=true}
    x._st=right?'right':'wrong';x._row.querySelector('.hintbtn')?.remove();x._row.classList.add(x._st);
    if(right&&x._hint)x._row.append(h('p',{class:'withhint',text:'صحيح بتلميح'}));
    const ex=x.explain_ar?h('p',{class:'ex',style:'margin:0',text:x.explain_ar}):null;
    if(right){if(x._ob)[...x._ob.children].forEach(c=>c.disabled=true);if(ex)x._row.append(ex);D.autoNext(x._row,next,{delay:ex?2200:900,label:lbl});return}
    if(!x._ob)x._row.append(h('div',{class:'de',style:'font-weight:700'},'✓ '+String(x.answer_de||'').split('/')[0]));
    if(ex)x._row.append(ex);x._row.append(dispute(x));
    const go=()=>D.autoNext(x._row,next,{delay:700,label:lbl});
    if(x._ob)D.fixChoice(x._ob,x._ob.children[+x.answer],()=>{[...x._ob.children].forEach(c=>c.disabled=true);go()});
    else D.fixTyped(x._row.lastElementChild,v=>String(x.answer_de||'').split('/').some(a=>norm(a)===norm(v)),go);
  }
  const wait=h('p',{class:'hint',hidden:true,text:'لحظة، أراجع صحّة التمارين…'});
  wrap.append(note,pos,wait,list);showX();
  /* review the generated items before she submits (runs while she reads the lesson; at most once per set) */
  const exNeed=live.some(D.exNeedsReview);
  if(exNeed||(opts.trans&&opts.trans.length)){
    if(exNeed){wait.hidden=false;list.hidden=true}
    const ready=()=>{wait.hidden=true;list.hidden=false;showX()};const t=setTimeout(ready,30000);
    D.checkExercises(live,{level:opts.level,neutral:opts.neutral,trans:opts.trans}).then(r=>{
      if(r.trans&&r.trans.length&&opts.onTrans)opts.onTrans(r.trans);
      if(wrap.dataset.done)return;
      for(const c of r.changes){
        if(c.status==='drop'){c.x._row.remove();note.hidden=false;continue}
        const old=c.x._row,nr=build(c.x,0);old.replaceWith(nr);
        nr.append(h('p',{class:'fixnote'},h('b',{text:'صُحّح هذا التمرين قبل أن تبدئي.'}),c.problem?' ':null,c.problem?h('span',{text:c.problem}):null));
      }
      live=r.items;live.forEach((x,i)=>{x._num.textContent=`${i+1}. ${x.q_ar||''}`});
      if(!live.length){pos.remove();list.replaceChildren(h('div',{class:'empty',text:'لم تجتز هذه التمارين المراجعة. جرّبي درساً آخر.'}))}
      opts.onChecked&&opts.onChecked(live.map(D.exClean));
    }).catch(e=>console.warn('exercise review',e)).finally(()=>{clearTimeout(t);ready()});
  }
  return wrap;
}
const GAP_RULE='Bei gap: Setzt man answer_de für ___ ein, entsteht ein vollständiger, korrekter Satz, der die Anweisung erfüllt; alle anderen nötigen Wörter (z. B. das konjugierte Modalverb) stehen schon im Satz. Weitere richtige Lösungen mit / angeben. Jede gap-Übung muss eindeutig lösbar sein UND etwas abprüfen: Ist die Lösung eine veränderte Form eines Wortes (konjugiertes Verb, dekliniertes Adjektiv, Nomen im Plural oder Dativ, Pronomen im Akkusativ/Dativ), steht dessen Grundform in cue_de (z. B. "ausfüllen" → füllen … aus, "groß" → großen, "das Kind" → den Kindern). cue_de darf NIE gleich der Lösung sein: Wäre die Grundform schon die Lösung (z. B. Lösung "Formular", Grundform "das Formular"), bleibt cue_de leer – dann muss die Anweisung (q_ar) die Bedeutung des gesuchten Wortes auf Arabisch nennen, ohne das deutsche Wort zu verraten, oder du wählst besser eine Lücke, bei der eine Form gebildet werden muss. Nur wenn die Lösung allein aus Regel und Satz eindeutig folgt (z. B. Artikel oder Präposition), bleibt cue_de ebenfalls leer. „Ich ___ das Formular.“ ohne cue_de ist FALSCH, weil viele Verben passen.';
/* the cue shown next to a gap: hidden when it is the answer itself (then the gap would test nothing) */
const normG=t=>String(t||'').toLowerCase().replace(/[()\[\].,!?;:„“"]/g,' ').replace(/\b(der|die|das|den|dem|des|ein|eine|einen|einem|einer|eines)\b/g,' ').replace(/\s+/g,' ').trim();
D.gapCue=x=>{const c=String(x.cue_de||'').replace(/^\(|\)$/g,'').trim();if(!c)return'';const cn=normG(c);return String(x.answer_de||'').split('/').some(a=>{const an=normG(a);return an&&(an===cn||normG(a+' '+c)===cn)})?'':c};
D.GAP_RULE=GAP_RULE;
/* every exercise carries a think-hint that never gives the answer, and the meaning of the whole sentence */
const HINT_RULE=`Jede Übung hat außerdem "hint_ar": einen kurzen Denkanstoß auf Arabisch (welche Regel, worauf achten, z. B. Subjekt, Zeitform, Kasus), der die Lösung NICHT verrät und das Lösungswort nicht enthält; und "sentence_ar": die Übersetzung des vollständigen Satzes mit der Lösung.`;
D.HINT_RULE=HINT_RULE;
const LESSON_SCHEMA=`{"title_ar":"","explain_ar":"einfache Erklärung auf Arabisch in 3–5 kurzen Sätzen, ohne Fachjargon","table":[{"de":"","ar":""}],"examples":[{"de":"","ar":""}],"tip_ar":"Merkhilfe auf Arabisch","exercises":[{"type":"gap","q_ar":"Anweisung auf Arabisch","prompt_de":"Satz mit ___","answer_de":"fehlendes Stück (Alternativen mit /)","cue_de":"Grundform in Klammern oder leer","explain_ar":"","hint_ar":"","sentence_ar":""},{"type":"mc","q_ar":"","prompt_de":"Satz mit ___","options":["","",""],"answer":0,"explain_ar":"","hint_ar":"","sentence_ar":""}]}`;
/* the part of an example the rule is about (ending, article, case ending …) in ONE colour used across the app,
   so the learner sees at once «this is the rule». Gemini marks it as [[…]]; older lessons without marks:
   a conjugation table (pronoun + verb) gets the endings after the shared stem. Gender colours stay separate. */
const MARK=/\[\[([^\]]+)\]\]/g,hasMark=s=>/\[\[[^\]]+\]\]/.test(String(s||'')),unmark=s=>String(s||'').replace(MARK,'$1');
/* a translated line: shows a saved correction, offers «خطأ في الترجمة؟», and can be corrected by the review */
function trLine(x,cls='why'){
  const el=h('div',{class:cls,text:D.trFix?D.trFix(x.de,x.ar):x.ar,style:'margin:0'});
  const box=h('div',{class:'trl'},el,D.transBtn&&x.ar?D.transBtn(()=>({de:x.de,ar:el.textContent}),nu=>{el.textContent=nu}):null);
  box.fix=(nu,why)=>{el.textContent=nu;box.append(h('p',{class:'trnote',text:'صُحّحت الترجمة'+(why?': '+why:'.')}))};return box;
}
function marker(){
  return(tag,text,cls='')=>{const s=String(text||'');const el=h(tag,{class:('de '+cls).trim(),lang:'de',dir:'ltr'});let i=0;
    for(const m of s.matchAll(MARK)){if(m.index>i)el.append(s.slice(i,m.index));el.append(h('span',{class:'gmk',text:m[1]}));i=m.index+m[0].length}
    if(i<s.length)el.append(s.slice(i));return el};
}
const PRON=/^(ich|du|er|sie|es|man|wir|ihr)\s+(\p{L}+)(.*)$/iu;
function autoMark(rows){
  const ps=rows.map(r=>String(r.de||'').match(PRON));if(ps.filter(Boolean).length<3)return rows;
  const verbs=ps.filter(Boolean).map(m=>m[2].toLowerCase());let stem=verbs[0];
  for(const v of verbs)while(stem&&!v.startsWith(stem))stem=stem.slice(0,-1);
  if(stem.length<3)return rows;
  return rows.map((r,i)=>{const m=ps[i];if(!m||m[2].length<=stem.length)return r;return{...r,de:`${m[1]} ${m[2].slice(0,stem.length)}[[${m[2].slice(stem.length)}]]${m[3]}`}});
}
D.unmark=unmark;
async function lessonView(area,{grammar,level,topic,title,extra='',onDone,variant=0,preset=null,back=null}){
  area.dataset.busy='1';area.replaceChildren(h('div',{class:'typing',text:'يجهّز الدرس…'}));area.scrollIntoView({block:'start'});
  try{
    const gen=shared=>D.ask(`Du bist eine geduldige Deutschlehrerin für arabischsprachige Lernende. ${D.personaFor(shared)} Erstelle eine Mini-Lektion auf Niveau ${level} (${LEVELS[level][1]}) zur Grammatik: "${grammar}". Beispiele und Übungen aus diesem Kontext: ${topic}. ${extra}
table: 0–8 Zeilen (z. B. Endungen oder Formen), sonst leer. examples: genau 4.
ALLE PERSONEN: Wenn sich die Regel nach der Person richtet oder mit jeder Person benutzt wird (z. B. Konjugation, Perfekt, Präteritum, Modalverben, trennbare oder reflexive Verben, Possessivartikel, Personalpronomen), zeigt table die Regel mit allen Personen in dieser Reihenfolge, je eine Zeile: ich, du, er/sie/es, wir, ihr, sie/Sie – jeweils mit arabischer Übersetzung (أنا، أنتَ/أنتِ، هو/هي، نحن، أنتم، هم/حضرتك). Dann gibt es genau 6 examples, jedes mit einer anderen Person. Bei Regeln ohne Personenbezug (z. B. Artikel, Kasus, Wortstellung) wie oben. exercises: genau 6, gemischt gap und mc, steigende Schwierigkeit, eindeutige Lösungen. ${GAP_RULE} ${HINT_RULE}
Markiere in table[].de und examples[].de jeweils den Teil, auf den es bei dieser Regel ankommt (z. B. Endung, Artikel, Kasusendung, Präposition, Verb an Position 2), mit doppelten eckigen Klammern, z. B. "du lern[[st]]", "mit [[dem]] Mann". Höchstens zwei Markierungen pro Eintrag, sonst nirgends.
${D.TRANS_RULE||''}
Gib NUR JSON: ${LESSON_SCHEMA}`,{neutral:shared,deep:true,temp:.5}).then(async r=>{if(shared&&Array.isArray(r.exercises))try{ // one review for exercises AND translations, before it goes to the library
      const tl=[...(r.table||[]),...(r.examples||[])].filter(x=>x&&x.de&&x.ar);
      const ck=await D.checkExercises(r.exercises,{level,neutral:true,trans:tl.map(x=>({de:unmark(x.de),ar:x.ar}))});
      r.exercises=ck.items.map(D.exClean);for(const f of ck.trans||[])if(tl[f.i])tl[f.i].ar=f.ar;r.trchk=1}catch(e){console.warn(e)}return r});
    const r=preset||await (D.shared?D.shared.cached('lesson',`${grammar}|${topic}${extra?'|'+extra:''}`,level,gen,{title:grammar,personal:!!extra,variant}):gen(false));
    const view=area.closest('section');const vid=view?view.id.replace('v-',''):'path';let resBox=null;
    const mk=marker();const table=(r.table||[]).some(t=>hasMark(t.de))?(r.table||[]):autoMark(r.table||[]);
    for(const x of r.exercises||[]){for(const k of['prompt_de','answer_de'])if(x[k])x[k]=unmark(x[k]);if(Array.isArray(x.options))x.options=x.options.map(unmark)}
    D.activityStart&&D.activityStart(vid,'درس: '+(r.title_ar||grammar));
    const trEls=[],trans=r.trchk?[]:[...table,...(r.examples||[])].map(x=>({de:unmark(x.de),ar:x.ar})); // library lessons arrive already checked // checked with the exercises, in the same review
    area.replaceChildren(D.sharedBadge?D.sharedBadge(r):null,D.shareBtn?h('div',{class:'acts share-row'},D.shareBtn(()=>({kind:'lesson',level,title:r.title_ar||grammar,data:r,meta:{g:grammar,t:topic}}))):null,h('div',{class:'task-card'},h('p',{class:'why',text:title||'درس',style:'margin:0'}),h('h3',{text:r.title_ar||grammar}),de('p',grammar,'why'),h('p',{text:r.explain_ar||''}),
      table.length?h('div',{class:'examples rtable'},table.map((t,i)=>h('div',{class:'exm'},h('div',{},mk('div',t.de),trEls[i]=trLine(t)),D.sayBtn(unmark(t.de))))):null,
      r.tip_ar?h('p',{class:'tip',text:'💡 '+r.tip_ar}):null),
      h('h3',{text:'أمثلة',style:'margin:0'}),h('div',{class:'examples'},(r.examples||[]).map((x,i)=>h('div',{class:'exm'},h('div',{},mk('div',x.de),trEls[table.length+i]=trLine(x)),D.sayBtn(unmark(x.de))))),
      h('h3',{text:'تمارين',style:'margin:0'}),
      exercisesBlock(r.exercises||[],(sc,ok,n,rev)=>{
        const box=h('div',{class:'result'},h('div',{class:'big de',text:sc+'%'}),h('p',{text:`${ok} من ${n} صحيحة. ${sc>=80?'ممتاز!':sc>=60?'جيد!':'راجعي الشرح والأمثلة وحاولي مرة أخرى.'}`}),
          h('div',{class:'acts'},h('button',{class:'btn ghost',type:'button',text:'درس آخر بتمارين جديدة',onclick:()=>lessonView(area,{grammar,level,topic,title,extra,onDone,back,variant:D.shared?D.shared.nextVariant('lesson',`${grammar}|${topic}`):0})}),back?h('button',{class:'btn',type:'button',text:back.text,onclick:()=>{area.replaceChildren();back.fn()}}):h('button',{class:'btn',type:'button',text:'رجوع إلى المسار',onclick:()=>{area.replaceChildren();pathShow();window.scrollTo({top:0})}})));
        if(rev&&resBox&&resBox.isConnected){resBox.replaceWith(box);resBox=box;D.reviseScore('grammar',rev.prev.sc,sc);D.gainXP(Math.round(sc/20)-Math.round(rev.prev.sc/20));if(sc>rev.prev.sc)onDone&&onDone(sc);return}
        area.append(box);resBox=box;
        D.activityDone&&D.activityDone(vid);D.addScore('grammar',sc,{grammar});D.gainXP(Math.round(sc/20));onDone&&onDone(sc);
      },{level,rule:r.tip_ar||String(r.explain_ar||'').split(/[.!؟]/)[0],sharedId:r._shared&&r._shared.id,trans,onTrans:fx=>fx.forEach(f=>trEls[f.i]&&trEls[f.i].fix(f.ar,f.problem))}));
  }catch(e){area.replaceChildren(h('div',{class:'empty',text:D.failMsg(e)}))}
  delete area.dataset.busy;
}
D.lessonView=lessonView;

/* unit test from the reviewed course lesson: 4 of its exercises, 2 of its short test and 2 expressions from its text,
   drawn at random so a repeat is not the same test */
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function courseTest(C){
  const cl=x=>JSON.parse(JSON.stringify(x||[]));
  const g=[...shuffle(cl(C.exercises)).slice(0,4),...shuffle(cl(C.test)).slice(0,2)];
  const ch=shuffle((C.chunks||[]).filter(x=>x&&x.de&&x.ar));
  const voc=ch.length>=3?ch.slice(0,2).map((x,k)=>{const others=ch.filter(y=>y!==x&&y.de!==x.de).slice(k*2,k*2+2);if(others.length<2)return null;
    const o=shuffle([x.de,...others.map(y=>y.de)]);return{type:'mc',q_ar:`اختاري التعبير الذي يعني: «${x.ar}»`,options:o,answer:o.indexOf(x.de),explain_ar:`${x.de} = ${x.ar}`}}).filter(Boolean):[];
  return shuffle([...g,...voc]);
}
async function unitTest(u,p){
  const area=$('#p-area');let out=null;area.dataset.busy='1';area.replaceChildren(h('div',{class:'typing',text:'يجهّز اختبار الوحدة…'}));area.scrollIntoView({block:'start'});
  try{
    const C=D.courseLesson&&D.courseLesson(p.level,u.i,u.grammar[0]);
    const r=C?{exercises:courseTest(C)}:await D.ask(`Erstelle einen Einheitentest auf Niveau ${p.level} für eine arabischsprachige Lernerin. Grammatik: "${u.grammar[0]}". Wortschatz-Thema: ${D.topicText(u.topic)}. 8 Aufgaben: 5 zur Grammatik (gap oder mc), 3 zum Wortschatz des Themas (mc: deutsches Wort → richtige arabische Bedeutung, oder Lückensatz). Eindeutige Lösungen. ${GAP_RULE}
Gib NUR JSON: {"exercises":[{"type":"gap","q_ar":"","prompt_de":"Satz mit ___","answer_de":"","cue_de":"Grundform in Klammern oder leer","explain_ar":""},{"type":"mc","q_ar":"","prompt_de":"","options":["","",""],"answer":0,"explain_ar":""}]}`);
    area.replaceChildren(h('div',{class:'task-card'},h('h3',{text:`اختبار الوحدة ${u.i+1}: ${u.grammar[1]}`}),h('p',{class:'why',text:'تحتاجين 70% لإكمال الوحدة.',style:'margin:0'})),
      exercisesBlock(r.exercises||[],(sc,ok,n,rev)=>{
        if(rev)D.reviseScore('grammar',rev.prev.sc,sc);else D.addScore('grammar',sc,{unit:u.id});
        if(out)out.remove();
        if(sc>=70){
          const pp=getPath(p.level);const uu=pp.units.find(x=>x.id===u.id);const was=uu.complete;uu.done.test=true;uu.scores.test=Math.max(uu.scores.test||0,sc);uu.complete=true;
          for(const s of pp.order)uu.done[s]=uu.done[s]||(s!=='chat'&&s!=='listen'&&s!=='read'&&s!=='write'?true:uu.done[s]);
          putPath(pp);
          if(!was){store.set('dt_units_done_v1',store.get('dt_units_done_v1',0)+1);const lg=store.get('dt_units_log_v1',[]);lg.push(today());store.set('dt_units_log_v1',lg);D.gainXP(50+(sc>=90?25:0));D.act('path')}
          area.append(out=h('div',{class:'celebrate'},h('b',{text:`أنهيتِ الوحدة ${u.i+1}! 🎉`}),h('p',{text:`نتيجتكِ ${sc}% · +${50+(sc>=90?25:0)} نقطة${sc>=90?' (مكافأة التفوّق)':''}`}),h('button',{class:'btn',type:'button',text:'الوحدة التالية',onclick:()=>{area.replaceChildren();D.flowBarClose();
            /* straight into the next unit's first step; at the end of the level, back to the path */
            const p2=getPath(p.level),u2=curUnit(p2),s2=u2&&nextStep(u2,p2);if(s2&&p2.level===(loadPath()||{}).level){launch(u2.id,s2)}else{pathShow();window.scrollTo({top:0})}}})));
        }else area.append(out=h('div',{class:'result'},h('div',{class:'big de',text:sc+'%'}),h('p',{text:'لم تكتمل الوحدة بعد. راجعي الدرس ثم أعيدي الاختبار.'}),h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:'راجعي الدرس',onclick:()=>launch(u.id,'lesson')}),h('button',{class:'btn ghost',type:'button',text:'أعيدي الاختبار',onclick:()=>unitTest(u,p)}))));
      },{level:p.level,hints:false}));
  }catch(e){area.replaceChildren(h('div',{class:'empty',text:D.failMsg(e)}))}
  delete area.dataset.busy;
}

/* =================== CEFR placement (adaptive) =================== */
/* placement and level-up questions: drawn from the reviewed bank (js/placement-bank.js), 2 grammar + 2 vocab + 1 reading,
   questions she has not seen first; Gemini writes them only for a level the bank lacks */
const hasBank=L=>!!(D.PLACEMENT&&(D.PLACEMENT[L]||[]).length>=5);
/* used: what this test (or level-up test) has shown so far — no two questions in one test share the right answer or the
   same set of options, so answers do not repeat from stage to stage */
function bankItems(L,used={}){
  const bank=D.PLACEMENT[L],seen=new Set(store.get('dt_place_seen_v1',[]));
  const ans=used.ans||(used.ans=new Set()),sets=used.sets||(used.sets=new Set());
  const kA=x=>norm(String(x.options[+x.answer]||'')),kS=x=>x.options.map(o=>norm(o)).sort().join('|');
  const pick=(type,n)=>{const all=bank.filter(x=>x.type===type),fresh=all.filter(x=>!seen.has(x.id));
    const order=[...D.shuffle(fresh),...D.shuffle(all.filter(x=>seen.has(x.id)))],xs=[];
    for(const x of order){if(xs.length>=n)break;if(ans.has(kA(x))||sets.has(kS(x)))continue;xs.push(x);ans.add(kA(x));sets.add(kS(x))}
    for(const x of order){if(xs.length>=n)break;if(!xs.includes(x))xs.push(x)} /* never fewer than n */
    return xs};
  const items=[...pick('grammar',2),...pick('vocab',2),...pick('reading',1)];
  const kept=[...seen].filter(id=>!items.some(x=>x.id===id));store.set('dt_place_seen_v1',[...kept,...items.map(x=>x.id)].slice(-400));
  return items.map(x=>{const opts=x.options.map((o,i)=>({o,ok:i===+x.answer}));const sh=D.shuffle(opts);return{...x,options:sh.map(y=>y.o),answer:sh.findIndex(y=>y.ok)}});
}
async function stageItems(L,used){
  if(hasBank(L))return bankItems(L,used);
  const r=await D.ask(`Erstelle 5 Einstufungsfragen für Deutsch exakt auf GER-Niveau ${L} (${LEVELS[L][1]}): 2 Grammatik (Lückensatz), 2 Wortschatz/Ausdruck, 1 Leseverstehen (kurzer Text mit 2–4 Sätzen plus Frage). Je 4 Optionen, genau eine richtig, die falschen plausibel. ${['A1','A2'].includes(L)?'Fragen dürfen eine arabische Anweisung haben.':'Fragen auf Deutsch.'}
Gib NUR JSON: {"items":[{"type":"grammar|vocab|reading","text_de":"nur bei reading, sonst leer","q":"Frage oder Satz mit ___","options":["","","",""],"answer":0}]}`,{temp:.5});
  return(r.items||[]).filter(x=>Array.isArray(x.options)&&x.options.length>=3).map(x=>{const opts=x.options.map((o,i)=>({o,ok:i===+x.answer}));const sh=D.shuffle(opts);return{...x,options:sh.map(y=>y.o),answer:sh.findIndex(y=>y.ok)}});
}
async function startPlacement(){
  if(!S.key&&!LV.every(hasBank)){D.needKey();return}
  D.show('path');const area=$('#p-area');
  const st={L:D.P().level&&!D.P().place?D.P().level:'A2',res:{},types:{},n:0,used:{}};
  area.dataset.busy='1';
  area.replaceChildren(h('div',{class:'task-card'},h('h3',{text:'اختبار تحديد المستوى (A1–C2)'}),h('p',{text:'أسئلة قصيرة في القواعد والمفردات والقراءة. تصبح أصعب إذا أجبتِ جيداً وأسهل إذا واجهتِ صعوبة. أجيبي دون مساعدة لتكون النتيجة دقيقة. المدة: 5–10 دقائق.',style:'margin:0'})));
  area.scrollIntoView({block:'start'});
  const box=h('div',{class:'s-area'});area.append(box);
  /* timed or not, for the whole test: with a timer, what is unanswered when time runs out counts as «لا أعرف» */
  let tEnd=0,tInt=0,tEl=null,grade=null;
  const stopTimer=()=>{clearInterval(tInt);tInt=0;if(tEl){tEl.remove();tEl=null}};
  const tick=()=>{if(!box.isConnected){stopTimer();return}
    const left=Math.max(0,Math.ceil((tEnd-Date.now())/1000));
    tEl.textContent=`⏱ ${Math.floor(left/60)}:${String(left%60).padStart(2,'0')}`;tEl.classList.toggle('low',left<=60);
    if(!left){stopTimer();toast('انتهى الوقت');if(grade)grade(true);else done()}};
  const begin=min=>{if(min){tEnd=Date.now()+min*60000;tEl=document.body.appendChild(h('div',{class:'ptimer',role:'timer','aria-label':'الوقت المتبقي'}));tick();tInt=setInterval(tick,1000)}stage()};
  box.replaceChildren(h('div',{class:'task-card'},h('h3',{text:'هل تريدين الاختبار بتوقيت؟'}),
    h('p',{class:'why',style:'margin:0',text:'التوقيت للاختبار كله لا لكل سؤال. عند انتهاء الوقت يُحسب ما لم تجيبي عنه «لا أعرف» وتظهر النتيجة.'}),
    h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:'بتوقيت (10 دقائق)',onclick:()=>begin(10)}),h('button',{class:'btn ghost',type:'button',text:'بلا توقيت',onclick:()=>begin(0)}))));
  async function stage(){
    st.n++;box.replaceChildren(h('div',{class:'typing',text:`المرحلة ${st.n}…`}));
    grade=null;let items;try{items=await stageItems(st.L,st.used)}catch(e){stopTimer();box.replaceChildren(h('div',{class:'empty',text:D.failMsg(e)}));delete area.dataset.busy;return}
    if(tEnd&&!tInt)return; // time ran out while the questions were loading
    const sel=items.map(()=>null);
    /* one question on the screen: a tap answers it and the next one comes (no «التالي»); no right/wrong shown during the test */
    let qi=0;
    const show=()=>{
      if(qi>=items.length){grade&&grade(false);return}
      const x=items[qi],i=qi;
      const ob=h('div',{class:'opts2'});
      const pickAns=j=>{if(sel[i]!=null||qi!==i)return;sel[i]=j;if(j>=0)ob.children[j].classList.add('sel');for(const c of ob.children)c.disabled=true;
        setTimeout(()=>{if(!box.isConnected||qi!==i)return;qi++;show()},D.autoOn()?350:0)};
      x.options.forEach((o,j)=>ob.append(h('button',{type:'button',class:'opt de',text:o,onclick:()=>pickAns(j)})));
      box.replaceChildren(h('div',{class:'steps'},items.map((_,k)=>h('i',{class:k<qi?'ok':k===qi?'cur':''}))),h('p',{class:'why',text:`المرحلة ${st.n} · سؤال ${qi+1} من ${items.length}`}),
        h('div',{class:'q'},x.q_ar?h('p',{class:'why',text:x.q_ar}):null,x.text_de?de('div',x.text_de,'text'):null,de('p',x.q,'qt'),ob,
          h('button',{class:'mini',type:'button',text:'لا أعرف',style:'margin-top:10px',onclick:()=>pickAns(-1)})));
    };
    grade=timeUp=>{
      if(timeUp)sel.forEach((x,i)=>{if(x==null)sel[i]=-1});
      else if(sel.some(x=>x==null)){toast('أجيبي عن كل الأسئلة أو اختاري «لا أعرف»');return}
      grade=null;let ok=0;items.forEach((x,i)=>{const r=sel[i]===x.answer;if(r)ok++;const t=st.types[x.type]||(st.types[x.type]={ok:0,n:0});t.n++;if(r)t.ok++});
      const i=LV.indexOf(st.L);
      if(timeUp){st.res[st.L]=ok>=3?'pass':'fail';return done()}
      if(ok>=4){st.res[st.L]='pass';if(i<5&&st.res[LV[i+1]]!=='fail'&&st.n<6){st.L=LV[i+1];return stage()}return done()}
      if(ok===3){st.res[st.L]='pass';return done()}
      st.res[st.L]='fail';const lowerPassed=LV.slice(0,i).some(l=>st.res[l]==='pass');
      if(!lowerPassed&&i>0&&st.n<6){st.L=LV[i-1];return stage()}
      return done();
    };
    show();
    box.scrollIntoView({block:'start'});
  }
  function done(){
    stopTimer();grade=null;
    const passed=LV.filter(l=>st.res[l]==='pass');const lv=passed.length?passed[passed.length-1]:'A1';
    const prof=D.P();D.saveProfile({...prof,level:lv,place:false,skillLv:{speak:lv,listen:lv,read:lv,write:lv}});
    D.addScore('placement',LV.indexOf(lv)/5*100,{level:lv});if(D.compSeedFromPlacement)D.compSeedFromPlacement(lv);buildPath(true);if(D.applyProfile)D.applyProfile();
    const tn={grammar:'القواعد',vocab:'المفردات',reading:'القراءة'};
    box.replaceChildren(h('div',{class:'lvlhero'},h('div',{class:'lv de',text:lv}),h('div',{style:'flex:1;min-width:200px'},h('p',{style:'font-weight:700;font-size:18px',text:'نتيجة اختبار المستوى'}),h('p',{style:'opacity:.85',text:CEFR_AR[lv]}),h('div',{class:'cefr'},LV.map(x=>h('i',{class:x===lv?'cur':LV.indexOf(x)<LV.indexOf(lv)?'on':''}))))),
      h('div',{class:'crit'},Object.entries(st.types).map(([k,v])=>h('div',{class:'crow'},h('b',{text:tn[k]||k}),h('div',{class:'bar'},h('i',{style:`width:${v.ok/v.n*100}%`})),h('span',{text:`${v.ok}/${v.n}`})))),
      h('p',{class:'why',text:'هذا تقدير تقريبي من أسئلة مكتوبة، وسيتكيّف التطبيق مع تقدّمكِ تلقائياً. إن أردتِ تقدير التحدّث أيضاً فأكّدي مستواكِ بحوار قصير (اختياري، حوالي 4 دقائق).'}),
      h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:'ابدئي مساري',onclick:()=>{area.replaceChildren();pathShow();window.scrollTo({top:0})}}),
        h('button',{class:'btn ghost',type:'button',text:'أكّدي مستواكِ بحوار قصير',onclick:()=>{if(!S.key){D.needKey();return}D.startExam('place')}})));
    delete area.dataset.busy;D.emit();
  }
}
D.startPlacement=startPlacement;
async function levelUpTest(){
  const p=loadPath();const next=LV[LV.indexOf(p.level)+1];const area=$('#p-area');area.dataset.busy='1';
  area.replaceChildren(h('div',{class:'typing',text:'يجهّز اختبار الانتقال…'}));area.scrollIntoView({block:'start'});
  let items;try{items=await stageItems(next)}catch(e){area.replaceChildren(h('div',{class:'empty',text:D.failMsg(e)}));delete area.dataset.busy;return}
  const ex=items.map(x=>({type:'mc',q_ar:x.q_ar||'',prompt_de:(x.text_de?x.text_de+'\n':'')+x.q,options:x.options,answer:x.answer}));let out=null,leveled=false;
  area.replaceChildren(h('div',{class:'task-card'},h('h3',{text:'اختبار الانتقال إلى '+next}),h('p',{class:'why',text:'تحتاجين 4 من 5 للانتقال.',style:'margin:0'})),exercisesBlock(ex,(sc,ok,n)=>{
    if(leveled)return;
    if(out)out.remove();
    if(n&&ok/n>=.8){leveled=true;const prof=D.P();const lv={...(prof.skillLv||{})};for(const k of Object.keys(SKILLS))if(LV.indexOf(lv[k]||prof.level)<LV.indexOf(next))lv[k]=next;D.saveProfile({...prof,level:next,skillLv:lv});buildPath(true);D.gainXP(100);if(D.applyProfile)D.applyProfile();
      area.append(out=h('div',{class:'celebrate'},h('b',{text:`مبروك! انتقلتِ إلى ${next} 🎉`}),h('p',{text:'+100 نقطة · مسار جديد بانتظاركِ'}),h('button',{class:'btn',type:'button',text:'افتحي المسار الجديد',onclick:()=>{area.replaceChildren();pathShow()}})))}
    else area.append(out=h('div',{class:'result'},h('p',{text:`${ok} من ${n}. راجعي وحداتكِ وتدرّبي أكثر، ثم أعيدي المحاولة.`}),h('button',{class:'btn ghost',type:'button',text:'أعيدي المحاولة',onclick:levelUpTest})));
  },{level:next,hints:false}));
  delete area.dataset.busy;
}

/* =================== explain a mistake =================== */
D.explainMistake=async m=>{
  const pop=$('#explain')||document.body.appendChild(h('div',{id:'explain',class:'sheet',role:'dialog','aria-modal':'true',onclick:e=>{if(e.target.id==='explain')pop.hidden=true}}));
  const inner=h('div',{class:'sheet-in'},h('div',{class:'sheet-top'},h('h3',{text:'شرح الخطأ'}),h('button',{class:'mini',type:'button',text:'إغلاق',onclick:()=>pop.hidden=true})),
    h('div',{class:'pair'},de('del',m.wrong),h('span',{class:'arrow',text:'←'}),de('ins',m.right)),h('div',{class:'typing',text:'يجهّز شرحاً مبسّطاً مع أمثلة…'}));
  pop.replaceChildren(inner);pop.hidden=false;
  try{
    const stored=m.id&&S.mistakes.get(m.id);
    const r=(stored&&stored.more)||await D.ask(`Erkläre einer arabischsprachigen Lernerin (Niveau ${D.P().level}) diesen Fehler sehr einfach: falsch "${m.wrong}" → richtig "${m.right}". ${m.explain?'Kurzhinweis: '+m.explain:''}
Gib NUR JSON: {"rule_ar":"die Regel in 2–3 einfachen Sätzen auf Arabisch","why_ar":"warum ihre Form falsch ist, ein Satz","examples":[{"de":"","ar":""}],"memory_ar":"eine Merkhilfe","practice":[{"type":"gap","q_ar":"أكملي","prompt_de":"Satz mit ___","answer_de":"","cue_de":"Grundform in Klammern oder leer","explain_ar":"","hint_ar":"","sentence_ar":""}]} — genau 3 examples und 2 practice. ${GAP_RULE} ${HINT_RULE}${D.TRANS_RULE||''}`,{deep:true,temp:.5});
    if(stored&&!stored.more)D.updateMistake({...stored,more:r});
    inner.lastChild.remove();
    inner.append(h('p',{style:'font-weight:600',text:r.rule_ar||''}),r.why_ar?h('p',{class:'why',text:r.why_ar}):null,
      h('div',{class:'examples'},(r.examples||[]).map(x=>h('div',{class:'exm'},h('div',{},de('div',x.de),trLine(x)),D.sayBtn(x.de)))),
      r.memory_ar?h('p',{class:'tip',text:'💡 '+r.memory_ar}):null,h('h3',{text:'جرّبي بنفسكِ',style:'margin:12px 0 6px'}),
      exercisesBlock(r.practice||[],(sc,ok,n,rev)=>{if(!rev)D.gainXP(sc>=100?3:1);if(stored&&sc>=100&&!(rev&&rev.prev.sc>=100)){const s2=(stored.streak||0)+1;D.updateMistake({...S.mistakes.get(stored.id),streak:s2,mastered:s2>=2})}},
        {level:D.P().level,rule:r.rule_ar,onChecked:its=>{const m=stored&&S.mistakes.get(stored.id);if(m&&m.more)D.updateMistake({...m,more:{...m.more,practice:its}})}}));
  }catch(e){inner.lastChild.textContent=D.failMsg(e)}
};

/* =================== challenges =================== */
const weekStart=(d=new Date())=>{const x=new Date(d);const k=(x.getDay()+6)%7;x.setDate(x.getDate()-k);return today(x)};
const daysOfWeek=()=>{const s=weekStart();return[...Array(7)].map((_,i)=>addDays(i,new Date(s+'T12:00')))};
function seeded(n,seed){let x=0;for(const c of seed)x=(x*31+c.charCodeAt(0))>>>0;return()=>{x=(x*1103515245+12345)>>>0;return x%n}}
function weakSkill(){let best='listen',v=999;for(const k of['listen','read','write']){const a=D.skillAvg(k);const x=a==null?-1:a;if(x<v){v=x;best=k}}return best}
/* each challenge opens its activity (Ammar, 2026-12-21: «زر عند كل تحدٍّ ينقلنا مباشرة إليه») */
const goPath=()=>{const n=D.pathNext&&D.pathNext();n?n.go():D.show('path')};
const goChat=()=>D.show('chat');
function dailyChallenges(){
  const t=today(),d=S.days[t]||{},ws=weakSkill();
  const sc=S.scores.filter(s=>s.date===t);
  const pool=[
    {id:'cards',t:'راجعي 10 بطاقات',need:10,val:d.cards||0,xp:15,go:()=>D.show('review','cards')},
    {id:'skill',t:`تمرين ${SKILLS[ws]} بنتيجة 70% أو أكثر`,need:1,val:sc.filter(s=>s.skill===ws&&s.score>=70).length,xp:25,go:()=>{D.show('skills');D.skillsShow&&D.skillsShow(ws)}},
    {id:'pron',t:'تدرّبي على نطق 3 جمل',need:3,val:d.pron||0,xp:15,go:()=>D.show('pron')},
    {id:'good',t:'قولي 5 جمل صحيحة تماماً',need:5,val:d.good||0,xp:20,go:goChat},
    {id:'path',t:'أكملي خطوة في مساركِ',need:1,val:d.path||0,xp:20,go:goPath},
    {id:'live',t:'أجري مكالمة صوتية',need:1,val:d.live||0,xp:20,go:()=>D.show('live')}
  ];
  const r=seeded(pool.length,t+(D.P().name||''));const pick=new Set();while(pick.size<2)pick.add(r());
  return[{id:'sent',t:`تكلّمي ${D.n(10,'jumla')}`,need:10,val:d.sent||0,xp:20,go:goChat},...[...pick].map(i=>pool[i])].map(c=>({...c,key:'d:'+t+':'+c.id}));
}
function weeklyChallenges(){
  const ds=daysOfWeek(),wk=ds[0];const act=ds.filter(k=>{const d=S.days[k];return d&&((d.sent||0)+(d.cards||0)+(d.listen||0)+(d.read||0)+(d.write||0)+(d.path||0)+(d.live||0))>0}).length;
  const sc=S.scores.filter(s=>ds.includes(s.date));const skills=['listen','read','write'].filter(k=>sc.some(s=>s.skill===k)).length+(ds.some(k=>(S.days[k]||{}).sent>0)?1:0);
  const mastered=[...S.mistakes.values()].filter(m=>m.masteredAt&&ds.includes(today(new Date(m.masteredAt)))).length;
  const units=store.get('dt_units_log_v1',[]).filter(x=>ds.includes(x)).length;
  return[{id:'days',t:'تدرّبي 5 أيام هذا الأسبوع',need:5,val:act,xp:100},{id:'skills',t:'تمرّني على المهارات الأربع',need:4,val:skills,xp:100,go:()=>D.show('skills')},{id:'master',t:'أتقني 5 أخطاء',need:5,val:mastered,xp:100,go:()=>D.show('book','mistakes')},{id:'unit',t:'أكملي وحدة من مساركِ',need:1,val:units,xp:100,go:goPath}].map(c=>({...c,key:'w:'+wk+':'+c.id}));
}
function claim(list){
  const cl=store.get('dt_claimed_v1',{});let changed=false;
  for(const c of list)if(c.val>=c.need&&!cl[c.key]){cl[c.key]=Date.now();changed=true;S.xp+=0;D.gainXP(c.xp);toast(`🎯 تحدٍّ مكتمل: ${c.t} · +${c.xp} نقطة`)}
  if(changed)store.set('dt_claimed_v1',cl);
}
D.renderChallenges=(el,which)=>{
  const list=which==='week'?weeklyChallenges():dailyChallenges();claim(list);
  el.replaceChildren(...list.map(c=>{const done=c.val>=c.need;return h('div',{class:'ch'+(done?' done':'')},h('div',{class:'ic',text:done?'✓':''}),h('div',{},h('b',{text:c.t}),h('div',{class:'bar'},h('i',{style:`width:${Math.min(100,c.val/c.need*100)}%`}))),h('span',{class:'xpv',text:done?'تمّ':`${Math.min(c.val,c.need)}/${c.need} · +${c.xp}`}),!done&&c.go?h('button',{class:'mini ch-go',type:'button',text:'ابدئي',onclick:c.go}):null)}));
};

/* =================== progress tab =================== */
let gtab='comp';
D.progressShow=sub=>{if(sub)gtab=sub;for(const b of document.querySelectorAll('[data-g]'))b.setAttribute('aria-pressed',b.dataset.g===gtab);({comp:()=>D.compShow&&D.compShow($('#g-area')),weak:()=>{gtab='comp';D.show('book','mistakes');requestAnimationFrame(()=>{const w=$('#b-weak');if(w&&w.firstChild)w.scrollIntoView({block:'start'})})},chal:chalView,friends:friendsView,report:reportView})[gtab]()};
for(const b of document.querySelectorAll('[data-g]'))b.addEventListener('click',()=>D.progressShow(b.dataset.g));

/* her most frequent open mistake types: [[cat,{n,w,ex}],…] (w counts repeats) */
function weakCats(){
  const open=[...S.mistakes.values()].filter(m=>!m.mastered);
  const by={};for(const m of open){const c=by[m.cat]||(by[m.cat]={n:0,w:0,ex:[]});c.n++;c.w+=m.count||1;if(c.ex.length<3)c.ex.push(m)}
  return Object.entries(by).sort((x,y)=>y[1].w-x[1].w).slice(0,3);
}
D.weakCats=weakCats;D.weakView=el=>weakView(el);
function focusLesson(area,cat,v,back=null){
  lessonView(area,{grammar:CATDE[cat]||cat,level:D.P().level||'A2',topic:D.topicText(D.goalTopics()[0]||'alltag'),title:'درس مركّز: '+(CATS[cat]||cat),extra:`Nutze diese echten Fehler der Lernerin als Ausgangspunkt: ${v.ex.map(m=>`"${m.wrong}" → "${m.right}"`).join('; ')}.`,onDone:()=>{},back});
}
D.focusLesson=focusLesson;
function weakView(a=$('#g-area')){a.replaceChildren(h('p',{class:'why',text:'يحلّل التطبيق أخطاءكِ ونتائجكِ ويقترح تمارين مركّزة على ما يحتاج إلى تقوية.'}));
  const cats=weakCats();
  const list=h('div',{class:'weak'});
  for(const[cat,v]of cats){
    list.append(h('div',{class:'wk'},h('h3',{text:CATS[cat]||cat}),h('p',{class:'why',text:`${v.n} ${v.n===1?'خطأ':'أخطاء'} قيد التدريب${v.w>v.n?`، تكرّر بعضها (${v.w} مرة إجمالاً)`:''}`}),
      ...v.ex.map(m=>h('div',{class:'pair',style:'font-size:16px'},de('del',m.wrong),h('span',{class:'arrow',text:'←'}),de('ins',m.right))),
      h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:'درس مركّز على هذا',onclick:()=>focusLesson(a,cat,v)}),
        h('button',{class:'btn ghost',type:'button',text:'اختبريني في هذه الأخطاء',onclick:()=>D.show('book','mistakes')}))));
  }
  const sk=['listen','read','write','speak'].map(k=>[k,D.skillAvg(k)]).filter(x=>x[1]!=null).sort((x,y)=>x[1]-y[1]);
  if(sk.length&&sk[0][1]<75){const[k,v]=sk[0];list.append(h('div',{class:'wk'},h('h3',{text:`مهارة ${SKILLS[k]}`}),h('p',{class:'why',text:`متوسط آخر النتائج ${v}%، وهي الأضعف عندكِ الآن.`}),
    h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:'تمرين الآن',onclick:()=>{if(k==='speak')D.show('chat');else{D.show('skills');D.skillsShow(k)}}}))))}
  const gr=S.scores.filter(s=>s.skill==='grammar').slice(-5);
  if(gr.length>=3){const av=Math.round(gr.reduce((x,y)=>x+y.score,0)/gr.length);if(av<70)list.append(h('div',{class:'wk'},h('h3',{text:'القواعد في دروس المسار'}),h('p',{class:'why',text:`متوسط آخر الدروس ${av}%. أعيدي درس الوحدة الحالية قبل الانتقال.`}),h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:'افتحي المسار',onclick:()=>D.show('path')}))))}
  if(!list.children.length)list.append(h('div',{class:'empty',text:S.mistakes.size||S.scores.length?'لا نقاط ضعف واضحة الآن. أحسنتِ! استمرّي في التدرّب لتظهر صورة أدق.':'تدرّبي قليلاً أولاً (محادثة أو تمرين)، وسيظهر هنا تحليل نقاط ضعفكِ.'}));
  a.append(list);
}
function chalView(){
  const a=$('#g-area');a.replaceChildren(h('h3',{text:'تحديات اليوم',style:'margin:0'}),h('div',{class:'chal',id:'g-day'}),h('h3',{text:'تحديات الأسبوع',style:'margin:8px 0 0'}),h('div',{class:'chal',id:'g-week'}),
    h('p',{class:'why',text:'التحديات مبنية على تعلّم حقيقي (جمل صحيحة، نتائج جيدة، أخطاء أتقنتِها) وليس على عدد النقرات. تتجدّد يومياً وكل يوم إثنين.'}));
  D.renderChallenges($('#g-day'),'day');D.renderChallenges($('#g-week'),'week');
  D.renderStats&&D.renderStats(a);
}

/* friends: share codes, no server */
const uid=()=>{let u=store.get('dt_uid_v1','');if(!u){u=Math.random().toString(36).slice(2,10);store.set('dt_uid_v1',u)}return u};
const weekXP=()=>daysOfWeek().reduce((s,k)=>s+((S.days[k]||{}).xp||0),0);
const enc=o=>'DT1:'+btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/=+$/,'');
const dec=c=>{const m=String(c).match(/DT1:([A-Za-z0-9+/]+)/);if(!m)return null;try{return JSON.parse(decodeURIComponent(escape(atob(m[1]))))}catch{return null}};
function myCode(){return enc({i:uid(),n:D.nameUI()||'?',w:weekXP(),wk:weekStart(),x:S.xp,s:D.streak(),l:D.P().level||'',t:Date.now()})}
function friendsView(){
  const a=$('#g-area');a.replaceChildren();
  const fr=store.get('dt_friends_v1',{});const wk=weekStart();
  const rows=[{i:uid(),n:(D.nameUI()||'أنا')+' (أنا)',w:weekXP(),s:D.streak(),me:true},...Object.values(fr).map(f=>({...f,w:f.wk===wk?f.w:0,old:f.wk!==wk}))].sort((x,y)=>y.w-x.w);
  a.append(h('h3',{text:'ترتيب هذا الأسبوع (نقاط XP)',style:'margin:0'}),h('div',{class:'board'},rows.map((r,i)=>h('div',{class:'brow'+(r.me?' me':'')},h('span',{class:'pos',text:i+1}),h('div',{},h('b',{text:r.n}),h('div',{class:'why',style:'margin:0;font-size:13px;color:inherit;opacity:.75',text:`سلسلة ${D.n(r.s||0,'yawm')}${r.l?' · '+r.l:''}${r.old?' · لم ترسل كوداً هذا الأسبوع':''}${!r.me&&r.t?' · آخر تحديث '+new Date(r.t).toLocaleDateString(D.locale?D.locale():'ar'):''}`})),h('b',{text:r.w}),
    r.me?h('span'):h('button',{class:'mini',type:'button',text:'حذف',onclick:()=>{const f=store.get('dt_friends_v1',{});delete f[r.i];store.set('dt_friends_v1',f);friendsView()}})))));
  const code=myCode();
  a.append(h('div',{class:'card'},h('h3',{text:'شاركي تقدّمكِ',style:'margin:0 0 6px'}),h('p',{class:'why',text:'لا يوجد خادم ولا حسابات: كل صديقة ترسل «كود التقدّم» الخاص بها (عبر واتساب مثلاً)، والأخرى تلصقه هنا. يتحدّث الترتيب كلما وصل كود جديد.'}),
    h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:'أرسلي كودي',onclick:async()=>{const txt=`تحدّيني في تعلّم الألمانية! 💪\nكود تقدّمي: ${code}\nالتطبيق: ${location.origin+location.pathname}`;
      try{if(navigator.share){await navigator.share({text:txt});return}}catch{}
      try{await navigator.clipboard.writeText(txt);toast('نُسخ الكود، الصقيه في رسالة')}catch{toast('انسخي الكود يدوياً')}}}),h('code',{class:'de',text:code,style:'font-size:12px;word-break:break-all'}))),
    h('div',{class:'card'},h('h3',{text:'أضيفي كود صديقة',style:'margin:0 0 6px'}),(()=>{const f=h('form',{class:'keyrow'},h('input',{id:'frIn',dir:'ltr',placeholder:'DT1:…','aria-label':'كود الصديقة'}),h('button',{class:'btn',type:'submit',text:'أضيفي'}));
      f.addEventListener('submit',e=>{e.preventDefault();const o=dec($('#frIn').value);if(!o||!o.i){toast('الكود غير صالح');return}if(o.i===uid()){toast('هذا كودكِ أنتِ')
        ;return}const fr2=store.get('dt_friends_v1',{});if(!fr2[o.i]||(fr2[o.i].t||0)<o.t)fr2[o.i]=o;store.set('dt_friends_v1',fr2);toast('تمّت الإضافة: '+o.n);friendsView()});return f})()));
}

/* monthly report */
let rmonth=today().slice(0,7);
function monthStats(ym){
  const ds=Object.entries(S.days).filter(([k])=>k.startsWith(ym));
  const sum=f=>ds.reduce((a,[,d])=>a+(d[f]||0),0);
  const sc=S.scores.filter(s=>s.date&&s.date.startsWith(ym)&&!s.pron&&s.skill!=='placement');
  const inM=t=>t&&today(new Date(t)).startsWith(ym);
  const cats={};for(const m of S.mistakes.values())if(inM(m.created))cats[m.cat]=(cats[m.cat]||0)+1;
  const sk={};for(const k of['speak','listen','read','write','grammar']){const xs=sc.filter(s=>s.skill===k);sk[k]=xs.length?Math.round(xs.reduce((a,b)=>a+b.score,0)/xs.length):null}
  return{days:ds.filter(([,d])=>((d.sent||0)+(d.cards||0)+(d.listen||0)+(d.read||0)+(d.write||0)+(d.path||0)+(d.live||0))>0).length,mins:Math.round(sum('mins')),sent:sum('sent'),ex:sc.length,avg:sc.length?Math.round(sc.reduce((a,b)=>a+b.score,0)/sc.length):0,
    words:[...S.words.values()].filter(w=>inM(w.created)).length,mastered:[...S.mistakes.values()].filter(m=>inM(m.masteredAt)).length,xp:sum('xp'),units:store.get('dt_units_log_v1',[]).filter(x=>x.startsWith(ym)).length,cats,sk};
}
function reportView(){
  const a=$('#g-area');a.replaceChildren();
  const months=[...new Set([today().slice(0,7),...Object.keys(S.days).map(k=>k.slice(0,7))])].sort().reverse();
  const sel=h('select',{'aria-label':'الشهر',onchange:e=>{rmonth=e.target.value;reportView()}},months.map(m=>h('option',{value:m,text:new Date(m+'-15').toLocaleDateString(D.locale?D.locale():'ar',{month:'long',year:'numeric'})})));sel.value=rmonth;
  const prevD=new Date(rmonth+'-15');prevD.setMonth(prevD.getMonth()-1);const prev=today(prevD).slice(0,7);
  const m=monthStats(rmonth),p=monthStats(prev);
  const kpi=(v,lab,pv)=>{const d=v-pv;return h('div',{class:'kpi'},h('b',{text:v}),h('span',{text:lab}),pv||v?h('small',{class:d>0?'up':d<0?'down':'',text:d>0?`▲ ${d} عن الشهر السابق`:d<0?`▼ ${-d} عن الشهر السابق`:'مثل الشهر السابق'}):null)};
  const name=D.nameUI();
  const summary=`${name?name+'، ':''}في هذا الشهر تدرّبتِ ${D.n(m.days,'yawm')} (${D.n(m.mins,'daqiqa')})، وقلتِ ${D.n(m.sent,'jumla')}، وأكملتِ ${D.n(m.ex,'tamrin')} بمتوسط ${m.avg}%، وتعلّمتِ ${D.n(m.words,'kalima')}، وأتقنتِ ${D.n(m.mastered,'khata')}.`;
  const topc=Object.entries(m.cats).sort((x,y)=>y[1]-x[1]).slice(0,3);
  a.append(h('div',{class:'report s-area'},h('div',{class:'acts',style:'margin:0'},sel),h('p',{style:'font-weight:600;font-size:18px;margin:0',text:summary}),
    h('div',{class:'kpis'},kpi(m.days,'أيام تدريب',p.days),kpi(m.mins,'دقائق',p.mins),kpi(m.sent,'جمل منطوقة/مكتوبة',p.sent),kpi(m.ex,'تمارين',p.ex),kpi(m.words,'كلمات جديدة',p.words),kpi(m.mastered,'أخطاء أتقنتِها',p.mastered),kpi(m.units,'وحدات مكتملة',p.units),kpi(m.xp,'نقاط XP',p.xp),kpi(m.avg,'متوسط النتائج %',p.avg)),
    h('h3',{text:'المهارات هذا الشهر',style:'margin:0'}),h('div',{class:'crit'},Object.entries(m.sk).filter(([,v])=>v!=null).map(([k,v])=>h('div',{class:'crow'},h('b',{text:SKILLS[k]||'القواعد'}),h('div',{class:'bar'},h('i',{style:`width:${v}%`})),h('span',{text:v+'%'})))),
    topc.length?h('div',{},h('h3',{text:'أكثر الأخطاء هذا الشهر',style:'margin:0 0 6px'}),h('ul',{},topc.map(([c,n])=>h('li',{text:`${CATS[c]||c}: ${n}`})))):null,
    h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:'مشاركة التقرير',onclick:async()=>{const t='تقرير تعلّم الألمانية — '+sel.selectedOptions[0].textContent+'\n'+summary;try{if(navigator.share){await navigator.share({text:t});return}}catch{}try{await navigator.clipboard.writeText(t);toast('نُسخ التقرير')}catch{}}}),h('button',{class:'btn ghost',type:'button',text:'طباعة / PDF',onclick:()=>window.print()}))));
}
})();

