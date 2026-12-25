/* course.js — reviewed course lessons, written once with Claude and reviewed a second time.
   They open without any Gemini request. Structure (from the lesson architecture Ammar chose):
   goals and context → text (listen first, then read) → comprehension (German) → expressions →
   grammar from the text → exercises → own writing → conversation → short test.
   Arabic is written in the feminine source form; gender.js turns it masculine when needed. */
(()=>{
'use strict';
const D=window.DT,{h,de,toast}=D;
D.COURSE=D.COURSE||{};
/* the course lesson for a path unit, when one exists for this level and grammar */
D.courseLesson=(level,i,grammar)=>{const L=(D.COURSE[level]||[])[i];return L&&(!grammar||L.grammar===grammar)?L:null};
const num=n=>(D.lang&&D.lang()!=='ar'?String(n):String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]))+'. ';
const clone=x=>JSON.parse(JSON.stringify(x||[]));
/* German with [[marked]] parts */
const deM=(tag,text,cls='')=>{const el=h(tag,{class:('de '+cls).trim(),lang:'de',dir:'ltr'});String(text||'').split(/\[\[|\]\]/).forEach((p,i)=>{if(p)el.append(i%2?h('span',{class:'gmk',text:p}):p)});return el};
const unmark=s=>String(s||'').replace(/\[\[|\]\]/g,'');
/* the pronoun lesson (D.COURSE_START) has a «listen» button at every pronoun of its table: the first column in the language
   taught (Ammar, 2026-12-22). It also shows the sound in Latin letters where the pack can write it (LANG.latin) */
const isStart=L=>Object.values(D.COURSE_START||{}).some(a=>a.some(x=>x.id===L.id));
const tablePhrases=L=>{const g=L.grammar_box||{};return isStart(L)?(g.rows||[]).map(r=>unmark(r[g.firstAr?1:0])):[]};
/* the sound of a text of the language taught, in small Latin letters below it */
const lat=t=>h('small',{class:'lat',dir:LANG.latinDir||'ltr','data-noi18n':'',text:LANG.latin(t)});

/* the recordings of a lesson (made in «استوديو الأصوات»): the text in stretches of at most two speakers, because one Gemini
   recording holds two voices, and one clip for each expression and example. Without them the device voice reads */
D.lessonClips=L=>{
  const text=[];for(const l of L.text||[]){const x={speaker:l.s||'-',gender:l.g||'',de:l.de};let t=text[text.length-1];
    if(!t||new Set([...t.lines.map(y=>y.speaker),x.speaker]).size>2)text.push(t={id:`${L.id}-t${text.length+1}`,lines:[]});t.lines.push(x)}
  const phrases=[...new Set([...[...(L.chunks||[]),...((L.grammar_box||{}).examples||[])].filter(x=>x&&x.de).map(x=>unmark(x.de)),...tablePhrases(L)])]
    .map((t,i)=>({id:`${L.id}-p${i+1}`,lines:[{speaker:'Beispiel',gender:'f',de:t}]}));
  return{text,phrases};
};
/* the recording of a pronoun or an example of the lesson before the units, for the cards of the grammar engine */
D.startPhrase=t=>{for(const L of Object.values(D.COURSE_START||{}).flat()){const p=D.lessonClips(L).phrases.find(p=>p.lines[0].de===t);if(p)return p}};
/* table, rules and examples of a grammar box, for focused practice (js/drill.js) */
D.grammarBox=g=>!g?null:h('div',{},g.head?h('div',{class:'gtable-wrap'},h('table',{class:'gtable',dir:D.RTL&&!D.ARS&&D.lang()==='ar'?'rtl':'ltr'},
    h('thead',{},h('tr',{},g.head.map(c=>h('th',{text:c})))),
    h('tbody',{},(g.rows||[]).map(r=>h('tr',{},r.map((c,j)=>j===0&&g.firstAr?h('td',{class:'ar',dir:D.lang()==='ar'?'rtl':'ltr',text:c}):h('td',{},deM('span',c)))))))):null,
  h('ul',{class:'rules'},(g.rules_ar||[]).map(t=>h('li',{text:t}))),
  (g.examples||[]).length?h('div',{class:'examples'},g.examples.map(x=>h('div',{class:'exm'},h('div',{},deM('div',x.de),h('div',{class:'why',style:'margin:0',text:x.ar})),D.sayBtn(unmark(x.de))))):null);
function courseView(area,L,{level,title='',onDone,back}={}){
  let n=0;const done={};const key='course_'+L.id;
  const sec=(k,t,body,open)=>h('details',{class:'lsec','data-k':k,open:open?'':null},h('summary',{},h('span',{},h('span',{text:num(++n)}),h('span',{text:t}))),body);
  D.activityStart&&D.activityStart('path','درس: '+L.title_ar);D.trk('lesson_start',{id:L.id});

  /* text: listen first, then read */
  const clips=D.lessonClips(L),sayP=t=>D.sayBtn(t,undefined,clips.phrases.find(p=>p.lines[0].de===t));
  const lines=L.text||[];let stop=false,playing=false;
  const latin=LANG.latin&&isStart(L)?lat:null;
  const textLines=()=>latin?h('div',{class:'text course-text lat-text',hidden:true},lines.map(l=>h('div',{},h('p',{class:'de',lang:'de',dir:'ltr'},l.s?h('b',{text:l.s+': '}):null,l.de),latin(l.de))))
    :h('div',{class:'text de course-text',dir:'ltr',lang:'de',hidden:true},lines.map(l=>h('p',{},l.s?h('b',{text:l.s+': '}):null,l.de)));
  const textBox=textLines();
  const play=h('button',{class:'btn spk',type:'button',text:'استمعي إلى النص',onclick:async()=>{
    if(playing){stop=true;D.stopSpeak();return}
    const here=D.stillHere();playing=true;stop=false;play.textContent='إيقاف';
    const urls=D.courseAudio?await Promise.all(clips.text.map(c=>D.courseAudio(c.id,c.lines).catch(()=>null))):[];
    try{if(!here())return;if(urls.length&&urls.every(Boolean)){let ok=true;for(let i=0;i<urls.length&&!stop&&here();i++){ok=await D.playClip(urls[i]);if(!ok&&!i)break;if(!stop)await new Promise(r=>setTimeout(r,300))}if(ok||stop||!here())return}
      await D.playDialogue(lines.map(l=>({speaker:l.s||'-',gender:l.g||'',de:l.de})),{stop:()=>stop})}finally{playing=false;play.textContent='استمعي مرة أخرى'}}});
  const show=h('button',{class:'btn ghost',type:'button',text:'أظهري النص',onclick:()=>{textBox.hidden=!textBox.hidden;show.textContent=textBox.hidden?'أظهري النص':'أخفي النص'}});

  const chunks=(L.chunks||[]).filter(x=>x&&x.de);
  const g=L.grammar_box||{},sayCol=isStart(L)?(g.firstAr?1:0):-1;
  const table=g.head?h('div',{class:'gtable-wrap'},h('table',{class:'gtable',dir:D.RTL&&!D.ARS&&D.lang()==='ar'?'rtl':'ltr'},
    h('thead',{},h('tr',{},g.head.map(c=>h('th',{text:c})))),
    h('tbody',{},(g.rows||[]).map(r=>h('tr',{},r.map((c,j)=>j===0&&g.firstAr&&!(LANG.two&&D.isTL(c))?h('td',{class:'ar',dir:D.lang()==='ar'?'rtl':'ltr',text:c}):h('td',{},j===sayCol?h('span',{class:'saycell'},deM('span',c),sayP(unmark(c))):deM('span',c)))))))):null;

  D.rest.at({k:'course:'+L.id,kind:'course',title:L.title_ar||title,d:{id:L.id,unit:D.CTX&&D.CTX.step==='lesson'&&D.CTX.unit||null}});
  const result=(sc,cb)=>h('div',{class:'result'},h('div',{class:'big de',text:sc+'%'}),h('p',{text:sc>=80?'ممتاز!':sc>=60?'جيد!':'راجعي الدرس وحاولي مرة أخرى.'}),cb||null);
  const testBox=h('div');
  /* a unit that the Grammar Learning Engine teaches (js/gle-app.js): its lesson and its test stand in for the cards «grammar», «exercises» and «test» */
  const gle=D.gle&&D.gle.forCourse(L.id);
  const finished=(sc,rev)=>{D.rest.done('course:'+L.id);if(!rev)D.trk('lesson_done',{id:L.id,score:sc});
    cardDone(area,'test');D.activityDone&&D.activityDone('path');D.addScore('grammar',sc,{grammar:L.grammar,course:L.id});D.gainXP&&D.gainXP(Math.round(sc/20));onDone&&onDone(sc)};
  const test=gle?null:D.exercisesBlock(clone(L.test),(sc,_ok,_n,rev)=>{
    testBox.replaceChildren(result(sc,h('div',{class:'acts'},back?h('button',{class:'btn',type:'button',text:back.text,onclick:()=>{area.replaceChildren();back.fn()}}):null)));
    finished(sc,rev);
  },{level,shipped:true,rule:(g.rules_ar||[])[0]||'',set:L.id+'.test'});

  /* each expression has its own «+» to add it to her words (Ammar, 2026-12-21); already saved → ✓ */
  const known=x=>D.S.words.has('w'+D.hid(D.norm(x.de)));
  const addOne=x=>{const b=h('button',{class:'mini addone',type:'button'});
    const done=()=>{b.textContent='✓';b.disabled=true;b.setAttribute('aria-label','في كلماتي');b.title='في كلماتي'};
    if(known(x))done();else{b.textContent='+';b.setAttribute('aria-label','أضيفي إلى كلماتي: '+x.de);b.title='أضيفي إلى كلماتي';
      b.onclick=()=>{D.addWord({de:x.de,ar:x.ar},x.de.includes(' ')?'p':undefined);done()}}
    return b};
  /* the questions card can always show the text again (Ammar, 2026-12-21) */
  const qBox=textLines();
  const qShow=h('button',{class:'btn ghost',type:'button',text:'أظهري النص','aria-expanded':'false',onclick:()=>{qBox.hidden=!qBox.hidden;qShow.textContent=qBox.hidden?'أظهري النص':'أخفي النص';qShow.setAttribute('aria-expanded',String(!qBox.hidden))}});
  const qText=lines.length?h('div',{class:'qtext'},h('div',{class:'acts'},qShow),qBox):null;
  /* started when its card is opened, so that the test is made from what she knows by then */
  function gleBox(part,o){const b=h('div',{class:'gle-box'});b._start=()=>{b._start=null;D.gle.mount(b,L.id+'.'+part,{lesson:gle.lesson_id,part},o)};return b}
  if(gle)area.addEventListener('toggle',e=>{const b=e.target.open&&e.target.querySelector&&e.target.querySelector('.gle-box');if(b&&b._start)b._start()},true);
  area.replaceChildren(...[
    h('div',{class:'lvlhero'},h('div',{style:'flex:1;min-width:200px'},h('p',{class:'why',style:'margin:0',text:title}),h('p',{style:'font-weight:700;font-size:20px',text:L.title_ar}),de('p',L.title_de,''),
      h('p',{style:'opacity:.85;margin-top:6px',text:L.context_ar||''})),
      h('div',{style:'flex-basis:100%;display:flex;gap:6px'},h('span',{class:'badge',text:level}),h('span',{class:'badge',text:`${gle&&gle.minutes||L.minutes||15} دقيقة`}))),
    sec('goals','ماذا ستتعلّمين',gle?h('div',{},h('ul',{class:'goals'},(L.goals_ar||[]).map(t=>h('li',{text:t}))),D.gle.panel(gle.lesson_id)):h('ul',{class:'goals'},(L.goals_ar||[]).map(t=>h('li',{text:t}))),true),
    gle?sec('grammar','القاعدة خطوة خطوة',gleBox('lesson',{})):null,
    sec('text','النص',h('div',{},h('p',{class:'hint',text:'استمعي أولاً دون أن تقرئي، ثم أجيبي عن الأسئلة، ثم اقرئي النص.'}),h('div',{class:'acts'},play,show),textBox,
      latin&&LANG.LATIN_NOTE?h('p',{class:'hint',text:LANG.LATIN_NOTE}):null,h('p',{class:'hint',text:'اضغطي على أي كلمة لترين معناها في معجمكِ.'})),true),
    sec('questions','أسئلة الفهم',h('div',{},qText,D.questionsBlock(clone(L.questions),(sc)=>{done.questions=sc;textBox.hidden=false;show.textContent='أخفي النص';cardDone(area,'questions')},{text:lines.map(l=>l.de).join(' '),level,shipped:true,set:L.id+'.questions'}))),
    sec('chunks','التعابير والمفردات',h('div',{},h('div',{class:'examples'},chunks.map(x=>h('div',{class:'exm'},h('div',{},de('b',x.de),latin&&latin(x.de),h('div',{class:'why',style:'margin:0',text:x.ar})),h('div',{class:'exm-acts'},sayP(x.de),addOne(x))))),
      chunks.length>1?h('p',{class:'lh-more'},h('button',{class:'linkbtn',type:'button',text:'أضيفي كلها',onclick:e=>{for(const b of e.currentTarget.closest('details').querySelectorAll('.addone:not([disabled])'))b.click();e.currentTarget.disabled=true}})):null)),
    gle?null:sec('grammar','القواعد من النص',h('div',{},g.intro_ar?h('p',{text:g.intro_ar}):null,table,
      h('ul',{class:'rules'},(g.rules_ar||[]).map(t=>h('li',{text:t}))),
      (g.examples||[]).length?h('div',{class:'examples'},g.examples.map(x=>h('div',{class:'exm'},h('div',{},deM('div',x.de),latin&&latin(x.de),h('div',{class:'why',style:'margin:0',text:x.ar})),sayP(unmark(x.de))))):null)),
    gle?null:sec('exercises','تمارين',D.exercisesBlock(clone(L.exercises),()=>cardDone(area,'exercises'),{level,shipped:true,rule:(g.rules_ar||[])[0]||'',set:L.id+'.exercises'})),
    L.list?sec('list',L.list.title_ar,h('div',{},L.list.hint_ar?h('p',{class:'hint',text:L.list.hint_ar}):null,L.list.groups.map(x=>h('div',{class:'formlist'},h('h4',{text:x.title_ar}),D.grammarBox({head:L.list.head,rows:x.rows}))))):null,
    L.write?sec('write','اكتبي',h('div',{},h('p',{text:L.write.situation_ar}),de('p',L.write.situation_de,'why'),h('ul',{},(L.write.points_de||[]).map(p=>de('li',p))),
      D.writeBlock({...L.write,kind:'lesson'},level))):h('span'),
    L.talk?sec('talk','تحدّثي',h('div',{},h('p',{text:L.talk.task_ar}),D.talkBox({id:key,labels:{chat:'محادثة مكتوبة',live:'مكالمة صوتية'},topic:()=>[('درس: '+L.title_ar).slice(0,60),LANG.P.courseTalk({L})]}))):h('span'),
    gle?sec('test','اختبار قصير',h('div',{},h('p',{class:'hint',text:'أسئلة جديدة في مواقف جديدة. تحتاجين 60% لإكمال الدرس.'}),gleBox('assess',{onReport:s=>finished(s.score)}))):
    sec('test','اختبار قصير',h('div',{},h('p',{class:'hint',text:'تحتاجين 60% لإكمال الدرس.'}),test,testBox))].filter(Boolean));
  if(D.focusOn)D.focusOn(area,{kicker:title,title:L.title_ar,close:back?back.fn:null,cards:key,share:{course:L,title:L.title_ar,level}});else area.scrollIntoView({block:'start'});
}
const cardDone=(area,k)=>{const d=area.querySelector(`details.lsec[data-k=${k}]`);if(d)d.dispatchEvent(new CustomEvent('card-done',{bubbles:true}))};
D.courseView=courseView;
})();
