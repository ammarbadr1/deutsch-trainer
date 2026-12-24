/* skills.js — Hören, Lesen, Schreiben with scoring and tracking */
(()=>{
'use strict';
const D=window.DT,{$,h,de,store,norm,toast,LEVELS,TOPICS,S}=D;
const KINDS={
  listen:[['dialog','حوار بين شخصين'],['announce','إعلان أو رسالة صوتية'],['story','قصة قصيرة'],['diktat','إملاء']],
  read:[['email','رسالة أو إيميل'],['ads','إعلانات قصيرة'],['info','نص معلومات'],['story','قصة قصيرة']],
  write:[['email','رسالة رسمية أو نصف رسمية (مثل DTZ)'],['sms','رسالة قصيرة لصديقة أو جارة'],['describe','وصف يومي أو تجربة'],['opinion','رأيي في موضوع (B1+)']]
};
let cur='listen',busy=false,ex=null,job=0;
/* back.js: from an exercise (or the wait for one) to the choice of exercises */
D.inner.skills=()=>{const a=$('#s-area');return a.firstChild&&!a.querySelector(':scope > .sk-intro')?{fn:()=>{D.skillsStop();D.activityDone&&D.activityDone('skills')}}:null};
/* ends the open exercise and shows the choice again; also when a step of the path gives the place back (js/over.js) */
D.skillsStop=()=>{job++;if(ex)ex.stop=true;busy=false;redoPrev='';$('#s-go').disabled=false;ex=null;stat();intro()};
const inStep=()=>!!D.stepView&&D.stepView()==='skills';
/* the map (js/skillmap.js) stands in place of the menus; it shows whenever #s-area is empty (css) */
const mapOn=()=>!!D.mapOn&&D.mapOn(),onMap=()=>mapOn()&&!inStep();
D.skillKinds=()=>KINDS;

/* the level is the one of her path at first (Ammar, 2026-12-24); the line above the menu says when her results fit another (ux.js) */
function fill(){D.fillLevel($('#s-level'));D.fillTopics($('#s-topic'));const k=$('#s-kind');k.replaceChildren(...KINDS[cur].map(([v,t])=>h('option',{value:v,text:t})));const last=S.prefs['skind_'+cur];if(last&&KINDS[cur].some(x=>x[0]===last))k.value=last}
function stat(){
  const xs=S.scores.filter(s=>s.skill===cur);const avg=D.skillAvg(cur);const best=xs.length?Math.max(...xs.map(s=>s.score)):null;const t=xs.filter(s=>s.date===D.today()).length;
  $('#s-stat').replaceChildren(h('span',{},'تمارين: ',h('b',{text:xs.length})),h('span',{},'متوسط آخر 5: ',h('b',{text:avg==null?'—':avg+'%'})),h('span',{},'أفضل نتيجة: ',h('b',{text:best==null?'—':best+'%'})),h('span',{},'اليوم: ',h('b',{text:t})));
}
D.skillsShow=(sk,opt)=>{if(sk&&KINDS[sk])cur=sk;if(opt&&opt.task&&sk==='write'){$('#v-skills').classList.toggle('mapmode',mapOn());for(const b of document.querySelectorAll('[data-s]'))b.setAttribute('aria-pressed',b.dataset.s===cur);fill();if(opt.level&&$('#s-level').querySelector(`option[value="${opt.level}"]`))$('#s-level').value=opt.level;stat();renderWrite(opt.task,$('#s-level').value);return}for(const b of document.querySelectorAll('[data-s]'))b.setAttribute('aria-pressed',b.dataset.s===cur);fill();
  if(opt&&opt.topic&&$('#s-topic').querySelector(`option[value="${opt.topic}"]`))$('#s-topic').value=opt.topic;
  if(opt&&opt.kind&&$('#s-kind').querySelector(`option[value="${opt.kind}"]`))$('#s-kind').value=opt.kind;
  if(opt&&opt.level&&$('#s-level').querySelector(`option[value="${opt.level}"]`))$('#s-level').value=opt.level;
  stat();if(opt&&(opt.go||opt.quiet)&&mapOn()){$('#v-skills').classList.add('mapmode');$('#s-area').replaceChildren()}else if(!ex||ex.skill!==cur||opt)intro(sk&&KINDS[sk]?sk:'',true);if(opt&&opt.go)gen()};
for(const b of document.querySelectorAll('[data-s]'))b.addEventListener('click',()=>{if(busy)return;D.speak&&D.stopSpeak();cur=b.dataset.s;ex=null;D.skillsShow()});
$('#s-kind').addEventListener('change',()=>D.savePrefs({['skind_'+cur]:$('#s-kind').value}));
D.on(()=>{if(!$('#v-skills').hidden)stat()});

function intro(kind,reset){
  const a=$('#s-area');a.replaceChildren();$('#v-skills').classList.toggle('mapmode',mapOn());
  if(mapOn()){if(inStep())return;D.mapHeadOff();if(document.body.dataset.view==='skills'){D.mapShow({kind,reset});history($('#s-map'))}return}
  const t={listen:['تمرين استماع','تسمعين نصاً بصوت ألماني دون أن تريه، ثم تجيبين عن أسئلة. بعدها يظهر النص مع الترجمة، وتُحفظ الكلمات الجديدة.'],
    read:['تمرين قراءة','نص قصير بمستواكِ من مواقف حقيقية (رسائل، إعلانات، معلومات). اضغطي على أي كلمة لترجمتها، ثم أجيبي عن الأسئلة.'],
    write:['تمرين كتابة','مهمة كتابة بنقاط محدّدة مثل الامتحان. تكتبين، ثم تحصلين على تصحيح مفصّل وتقييم ونموذج إجابة.']}[cur];
  const o=D.pathOpenFor&&D.pathOpenFor(cur);
  a.append(h('div',{class:'note sk-intro'},h('h3',{text:t[0]}),h('p',{text:t[1],style:'margin:0'}),
    o?h('p',{class:'sk-path',text:cur==='write'&&D.fixed?`يُحسب لمساركِ: نص بمستوى ${o.level} وبالطول المطلوب يكمل ${o.label}.`:`يُحسب لمساركِ: تمرين بمستوى ${o.level} ونتيجة 60% أو أكثر يكمل ${o.label}.`}):null));
  history(a);
}
const spin=t=>{const a=$('#s-area');a.replaceChildren(h('div',{class:'typing',text:t}))};
async function gen(){
  if(busy)return;busy=true;const my=++job;$('#s-go').disabled=true;D.stopSpeak();
  if(D.CTX.step!==cur){D.CTX.unit=null;D.CTX.step=null;D.CTX.grammar=''}
  const lvl=$('#s-level').value,topic=D.topicText($('#s-topic').value)+D.focusText(),kind=$('#s-kind').value;
  spin(redoPrev?'أكتب نصاً جديداً أوضح…':'يجهّز تمريناً جديداً…');
  try{
    if(cur==='listen')await genListen(lvl,topic,kind);
    if(cur==='read')await genRead(lvl,topic,kind);
    if(cur==='write')await genWrite(lvl,topic,kind);
  }catch(e){if(my===job)$('#s-area').replaceChildren(h('div',{class:'empty',text:D.failMsg(e)}))}
  if(my!==job)return;
  busy=false;$('#s-go').disabled=false;redoPrev='';
}
$('#s-go').addEventListener('click',gen);
/* «the text makes no sense»: a new exercise with the same settings, told what was wrong */
let redoPrev='';
const redoBtn=prev=>onMap()?document.createTextNode(''):h('button',{class:'mini',type:'button',text:'النص غير منطقي',title:'اكتب نصاً جديداً أوضح وأكثر منطقية',onclick:()=>{
  const sid=ex&&ex.r&&ex.r._shared&&ex.r._shared.id;if(sid&&D.shared&&D.shared.enabled())D.shared.report(sid,'النص غير منطقي: '+String(prev).slice(0,200)).catch(()=>{});
  redoPrev=prev;gen()}});
const TEXT_OPT={deep:true,temp:.6};
/* «مكتبة المجتمع»: an unseen exercise of the same type, level and topic is reused (no request); what is generated is
   kept on the device and shared without personal details. Practice aimed at her own weak points stays private. */
/* the text of an exercise as the questions refer to it */
const plain=r=>r.text_de||(r.lines||[]).map(l=>(l.speaker&&l.speaker!=='-'?l.speaker+': ':'')+l.de).join('\n');
async function obtain(kind,lvl,sub,gen){
  const pool=`${sub}|${$('#s-topic').value}`,personal=!!(D.focusText&&D.focusText().trim());
  const b=fromBank(kind,lvl,sub);if(b)return b;
  if(D.fixed)throw{code:'none',message:'no shipped exercise'};
  if(!redoPrev&&!personal&&D.shared){const hit=await D.shared.pick(kind,lvl,pool);if(hit)return hit}
  const sh=!personal&&!!(D.shared&&D.shared.enabled());
  const my=job,r=await gen(sh);let ok=true;
  if(kind!=='diktat'){if(my===job)spin('أراجع الأسئلة…');const c=await D.checkQuestions(plain(r),r.questions,{level:lvl,neutral:sh});r.questions=c.questions;ok=c.reviewed||!LANG.P.reviewQuestions}
  return D.shared?D.shared.keep(kind,lvl,pool,r,{title:r.title_de||r.title_ar||'',personal:!sh||!ok}):r; // questions nobody reviewed stay on this device
}
/* reviewed practice texts shipped with the app (js/bank-<level>.js): an unseen one of this level, type and topic is used
   without a request; without a key any unseen one of the type (then any). Practice aimed at her weak points and
   «النص غير منطقي» still go to Gemini, and so does a topic the bank lacks. With LANG.SHIPPED (D.fixed) nothing goes to Gemini: see shippedPick. */
const BANK_SEEN='dt_bank_seen_v1';
const shuf=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
/* a copy with the options of every choice question in random order (the bank writes the right one first) */
D.bankSeen=id=>store.set(BANK_SEEN,[...store.get(BANK_SEEN,[]).filter(x=>x!==id),id].slice(-600));
/* the recording of a reading text of the bank (Ammar, 2026-12-25: «نصوص القراءة» in the audio studio, a section of its own):
   one narrator, a line per paragraph; the same shape in the studio (js/audiogen.js) and here, so the manifest's text key matches */
D.readClip=x=>x&&x.id&&x.text_de?{id:x.id,lines:String(x.text_de).split(/\n+/).map(t=>t.trim()).filter(Boolean).map(de=>({speaker:'Erzähler',gender:'f',de}))}:null;
D.bankPrep=x=>{const r=JSON.parse(JSON.stringify(x));const key=['options_de','options_ar','options'];
  r.questions=(r.questions||[]).map(q=>{const k=key.find(k=>Array.isArray(q[k]));if(!k||q.type==='tf')return q;
    const o=shuf(q[k].map((t,i)=>[t,i===+q.answer]));return{...q,[k]:o.map(x=>x[0]),answer:o.findIndex(x=>x[1])}});
  r._id=r._id||x.id;return r};
/* shipped content only (LANG.SHIPPED): nothing is written by Gemini. An unseen one of the topic and type, then of the topic,
   then of the type, then any; when all were seen, the one seen longest ago, the topic first. */
function shippedPick(cat,lvl,kind,topic){
  const all=(D.BANK&&D.BANK[lvl]&&D.BANK[lvl][cat])||[];if(!all.length)return null;
  const seen=store.get(BANK_SEEN,[]),rep=LANG.REPEATS||[],last=seen[seen.length-1],at=x=>seen.indexOf(x.id);
  const apart=a=>{const b=rep.includes(last)?a.filter(x=>!rep.includes(x.id)):a;return b.length?b:a};
  const T=x=>!topic||x.topic===topic,K=x=>!kind||!x.kind||x.kind===kind,fresh=apart(all.filter(x=>at(x)<0));
  let x=null;for(const f of[x=>T(x)&&K(x),...(topic?[T]:[]),K,()=>true]){const c=fresh.filter(f);if(c.length){x=c[Math.floor(Math.random()*c.length)];break}}
  if(!x){const old=all.filter(x=>all.length<2||x.id!==last).sort((a,b)=>at(a)-at(b));x=old.filter(T)[0]||old[0]}
  store.set(BANK_SEEN,[...seen.filter(id=>id!==x.id),x.id].slice(-600));
  const r=D.bankPrep(x);if(!T(x)||!K(x))r._other=true;return r}
D.bankPick=(cat,lvl,kind,topic,{redo,personal}={})=>{
  if(D.fixed)return shippedPick(cat,lvl,kind,topic);
  if(redo||personal)return null;
  const xs=((D.BANK&&D.BANK[lvl]&&D.BANK[lvl][cat])||[]).filter(x=>!kind||!x.kind||x.kind===kind);if(!xs.length)return null;
  const seen=store.get(BANK_SEEN,[]),rep=LANG.REPEATS||[],
    /* an exercise whose situation returns from a lower level (LANG.REPEATS) never follows another one, while there is a choice (Ammar, 2026-12-23) */
    apart=a=>{const b=rep.includes(seen[seen.length-1])?a.filter(x=>!rep.includes(x.id)):a;return b.length?b:a},fresh=apart(xs.filter(x=>!seen.includes(x.id))),one=a=>a.length?a[Math.floor(Math.random()*a.length)]:null;
  const x=one(fresh.filter(x=>!topic||x.topic===topic))||(!S.key?one(fresh)||one(apart(xs)):null);
  if(!x)return null;
  store.set(BANK_SEEN,[...seen.filter(id=>id!==x.id),x.id].slice(-600)); // the last one shown is the last in the list
  return D.bankPrep(x);
};
const fromBank=(kind,lvl,sub)=>D.bankPick(kind,lvl,kind==='diktat'?'':sub,$('#s-topic').value==='frei'?'':$('#s-topic').value,{redo:!!redoPrev,personal:!!(D.focusText&&D.focusText().trim())});
/* the chosen topic or type has nothing new left: say so instead of quietly showing something else */
const otherNote=r=>r&&r._other?h('p',{class:'hint',text:'لا جديد في الموضوع والنوع اللذين اخترتِهما، فهذا تمرين جاهز آخر بمستواكِ.'}):null;
/* shipped with the app, not written by Gemini */
const own=r=>!!(r&&r._id&&!r._shared);
const badge=r=>D.sharedBadge&&r&&r._shared?D.sharedBadge(r):null;
/* «شاركي»: a link to this exercise, e.g. on WhatsApp (js/share.js) */
const shareEx=(kind,lvl,r,title)=>D.shareBtn?h('div',{class:'acts share-row'},D.shareBtn(()=>({kind,level:lvl,title,data:r}))):null;
/* open an exercise from «مكتبة المجتمع» */
D.skillsOpenShared=async x=>{const sk=x.kind==='read'?'read':'listen';cur=sk;ex=null;if(!inStep())D.show('skills');D.skillsShow(sk,{level:x.level,quiet:true});busy=true;spin('يجهّز تمريناً جديداً…');
  const sub=String(x.key||x.src||'').split('|')[0];try{if(sk==='read')await genRead(x.level,'',sub,x.data);else await genListen(x.level,'',x.kind==='diktat'?'diktat':sub,x.data)}catch(e){toast(D.failMsg(e))}busy=false;if(!inStep()&&x.data&&mapOn())D.mapHead(x.data._id)};
/* «تماريني السابقة»: every exercise she did, to repeat without a request */
async function history(a){
  if(!D.shared||!D.shared.history||!onMap()&&!['read','listen'].includes(cur))return;
  const xs=(await D.shared.history(onMap()?['read','listen','diktat']:cur==='read'?['read']:['listen','diktat'])).slice(0,20);if(!xs.length||busy||ex)return;for(const e of a.querySelectorAll('.hist'))e.remove();
  a.append(h('div',{class:'hist task-card'},h('h3',{text:'تماريني السابقة'}),...xs.map(d=>h('div',{class:'hist-item'},
    h('span',{},h('b',{text:d.title||'—'}),h('span',{class:'why',text:` · ${d.level} · ${new Date(d.t).toLocaleDateString(D.locale?D.locale():'ar')}`})),
    h('button',{class:'mini',type:'button',text:'افتحي',onclick:async()=>{if(busy)return;busy=true;const sub=String(d.key||'').split('|')[0];
      try{if(d.kind==='read')await genRead(d.level,'',sub,d.data);else await genListen(d.level,'',d.kind==='diktat'?'diktat':sub,d.data)}catch(e){toast(D.failMsg(e))}busy=false}})))));
}

/* ---------- shared: questions ---------- */
/* opts: {text, level, sharedId}. onDone(score,ok,{n}) — called again with {n,prev} after a successful dispute */
/* comprehension questions, one at a time (Ammar, 2026-12-21): the answer is judged at once, with a sound.
   Right: on to the next question by itself. Wrong: the explanation shows and she taps the right option to go on.
   At the end every question shows again, for a look back. */
function questions(qs,onDone,opts={}){
  const wrap=h('div',{class:'s-area qflow'});const sel=qs.map(()=>null);let cur=0;
  const pos=h('p',{class:'why qpos','aria-live':'polite'}),trk=D.track?.set(opts.set,qs.length),where=D.rest.here(),rest=D.rest.row({pos,where,n:()=>cur+1,of:qs.length}),
    place=D.rest.place(qs.map(q=>JSON.stringify([q.q_de,q.q_ar,q.options_de||q.options_ar||q.options,opts.set]))),keepPlace=()=>place.set({a:qs.map((q,i)=>q._st?{s:q._st,v:sel[i]}:0)});
  const ansOf=q=>q.type==='tf'?(q.answer===true||q.answer===LANG.tf[0]||q.answer===0?0:1):+q.answer;
  let res=null;
  const tally=()=>{let ok=0,n=0;qs.forEach(q=>{if(q._st==='void')return;n++;if(q._st==='right')ok++});return{sc:n?Math.round(ok/n*100):100,ok,n}};
  const dispute=(q,i)=>D.disputeBtn(()=>q.type==='tf'?{instr:LANG.P.trueOrFalse+(q.q_de||q.q_ar||q.q||''),options:LANG.tf,answer:ansOf(q),given:sel[i],text:opts.text,level:opts.level}
    :{instr:q.q_de||q.q_ar||q.q||'',options:q.options_de||q.options_ar||q.options||[],answer:ansOf(q),given:sel[i],text:opts.text,level:opts.level},v=>{
    if(v.verdict==='learner_wrong')return;
    const prev=res;
    if(v.verdict==='learner_right'){q._st='right';q._box.classList.add('right');const c=q._ob.children[sel[i]];c&&c.classList.replace('wrong','right')}
    else{q._st='void';q._box.classList.add('void')}
    if(wrap.dataset.done){res=tally();onDone(res.sc,res.ok,{n:res.n,prev})}
  },{sharedId:opts.sharedId,shipped:opts.shipped});
  const nav=D.prevNav({boxes:()=>qs.map(q=>q._box),cur:()=>cur,done:k=>!!qs[k]._st,ended:()=>!!wrap.dataset.done,
    setPos:(k,pk)=>{pos.textContent=`السؤال ${k+1} من ${qs.length}`}});
  const showQ=()=>{trk?.shown();nav.render()};
  const end=()=>{if(wrap.dataset.done)return;wrap.dataset.done='1';rest.remove();place.drop();where&&D.rest.done(where.k);
    qs.forEach((q,i)=>{q._box.hidden=false;if(q._st)return;q._st='wrong';const ans=ansOf(q);[...q._ob.children].forEach((c,k)=>{c.disabled=true;if(k===ans)c.classList.add('right')});
      if(q.explain_ar)q._box.append(h('p',{class:'ex',text:q.explain_ar}))});
    nav.render();res=tally();trk?.done(res.sc);onDone(res.sc,res.ok,{n:res.n})};
  const next=()=>{if(wrap.dataset.done)return;const nx=qs.findIndex((q,k)=>k>cur&&!q._st);if(nx>0){cur=nx;showQ();const f=qs[cur]._ob.querySelector('.opt');f&&f.focus({preventScroll:true})}else end()};
  const answer=(q,i,j)=>{if(wrap.dataset.done||q._st)return;sel[i]=j;const ans=ansOf(q),right=j===ans;q._st=right?'right':'wrong';trk?.answer(i,q.type==='tf'?'tf':'mc',right);keepPlace();nav.render();
    const kids=[...q._ob.children];kids.forEach((c,k)=>{c.classList.toggle('sel',k===j);if(k===j)c.classList.add(right?'right':'wrong')});
    const ex=q.explain_ar?h('p',{class:'ex',text:q.explain_ar}):null;
    if(right){kids.forEach(c=>c.disabled=true);if(ex)q._box.append(ex);D.autoNext(q._box,next,{delay:ex?2200:900,label:i+1<qs.length?'التالي':'النتيجة'});return}
    if(ex)q._box.append(ex);q._box.append(dispute(q,i));
    D.fixChoice(q._ob,kids[ans],()=>{kids.forEach(c=>c.disabled=true);D.autoNext(q._box,next,{delay:700,label:i+1<qs.length?'التالي':'النتيجة'})})};
  qs.forEach((q,i)=>{
    const deQ=!!q.q_de,deO=deQ&&(q.type==='tf'||!!q.options_de),opts=q.type==='tf'?(deQ?LANG.tf:['صحيح','خطأ']):q.options_de||q.options_ar||q.options||[];
    const tr=deQ&&q.q_ar?h('p',{class:'qtr why',hidden:true,text:q.q_ar}):null;
    const box=h('div',{class:'q'},deQ?h('p',{class:'qt',dir:'ltr',lang:'de'},`${i+1}. `,de('span',q.q_de)):h('p',{class:'qt',text:`${i+1}. ${q.q_ar||q.q||''}`}),
      tr?h('button',{type:'button',class:'trbtn qtrbtn',text:'ترجمة السؤال',onclick:()=>{tr.hidden=!tr.hidden}}):null,tr);
    const ob=h('div',{class:'opts2'});
    opts.forEach((o,j)=>ob.append(h('button',{type:'button',class:'opt',text:o,...(deO?{dir:'ltr',lang:'de'}:{}),onclick:()=>answer(q,i,j)})));
    box.append(ob);wrap.append(box);q._ob=ob;q._box=box;q._st=null;
  });
  {const s=place.get();if(s&&Array.isArray(s.a)&&s.a.length===qs.length&&!s.a.every(Boolean)){qs.forEach((q,i)=>{const a=s.a[i];if(!a)return;q._st=a.s;sel[i]=a.v;const ans=ansOf(q);
      [...q._ob.children].forEach((c,k)=>{c.disabled=true;if(k===ans)c.classList.add('right');else if(k===a.v)c.classList.add('wrong')});if(q.explain_ar)q._box.append(h('p',{class:'ex',text:q.explain_ar}))});cur=qs.findIndex(q=>!q._st)}}
  wrap.prepend(rest,nav.el);if(qs.length)showQ();else wrap.dataset.done='1';
  wrap.finish=()=>end();wrap.unanswered=()=>qs.filter(q=>!q._st).length;
  return wrap;
}
/* opened as a step of the path: going on later still counts for the unit */
const stepOf=k=>D.CTX&&D.CTX.step===k&&D.CTX.unit?{unit:D.CTX.unit,step:k}:{};
D.rest.kind('skill',d=>{if(d.unit)D.stepResume(d.unit,d.step);D.skillsOpenShared(d)});
D.questionsBlock=(qs,onDone,opts)=>questions(qs,onDone,opts);
function result(score,label,extra,again=true){
  const fun=score>=100?'علامة كاملة! 🌟':score>=80?'ممتاز!':score>=60?'جيد، استمرّي!':'لا بأس، التمرين يصنع الفرق.';
  const id=ex&&ex.r&&(ex.r._id||ex.r.id);
  return h('div',{class:'result'},h('div',{class:'big de',text:score+'%'}),h('p',{style:'font-weight:700;margin:4px 0',text:fun}),label?h('p',{class:'why',text:label}):null,extra||null,
    again&&onMap()?h('div',{class:'acts'},score<60&&ex.skill!=='write'&&D.mapHas(id)?h('button',{class:'btn',type:'button',text:'أعيدي التمرين',onclick:()=>D.mapRetry(id)}):null,
      h('button',{class:score<60&&ex.skill!=='write'?'btn ghost':'btn',type:'button',text:'إلى الخريطة',onclick:()=>{if(!D.back())intro()}}),
      score>=100?autoBack():null):
    again&&h('div',{class:'acts'},h('button',{class:inStep()?'btn ghost':'btn',type:'button',text:inStep()?'تمرين إضافي في هذه المهارة':'تمرين جديد',onclick:gen})));
}
/* a full score on the map: back to the map by itself after a countdown of 3 s, unless she taps «ابقي هنا» (Ammar, 2026-12-25) */
function autoBack(){let n=3,t=0;const txt=h('span',{}),stay=h('button',{class:'mini',type:'button',text:'ابقي هنا',onclick:()=>{clearInterval(t);box.remove()}});
  const box=h('div',{class:'why autoback',role:'status'},txt,' ',stay),say=()=>{txt.textContent=`العودة إلى الخريطة خلال ${n}…`};say();
  const here=D.stillHere?D.stillHere():()=>true;
  t=setInterval(()=>{if(!box.isConnected||!here()){clearInterval(t);return}if(--n>0){say();return}clearInterval(t);box.remove();if(!D.back())intro()},1000);
  return box}
function finish(skill,score,meta){if(!meta.inside&&D.activityDone)D.activityDone('skills');if(skill!=='write'&&ex&&own(ex.r)&&D.mapDone)D.mapDone(ex.r._id,score);D.addScore(skill,score,{lvl:$('#s-level').value,...meta});D.act(skill);toast(`+${5+Math.round(score/10)} نقطة`)}
function wordsChips(ws){const ok=(ws||[]).filter(w=>w&&w.de&&w.ar);if(!ok.length)return null;for(const w of ok)D.addWord(w);
  return h('div',{},h('p',{class:'why',text:'كلمات جديدة أُضيفت إلى بطاقاتكِ:',style:'margin:8px 0 4px'}),h('div',{class:'words'},ok.map(w=>h('span',{class:'chip',text:`${w.de} — ${w.ar}`}))))}

/* ---------- listening ---------- */
const readLines=(lines,rate)=>D.playDialogue(lines,{rate,gap:120,stop:()=>!!(ex&&ex.stop)});
/* listening speed: slow / normal / fast, normal by default, remembered */
const SPEEDS=[['بطيء',.8],['عادي',1],['سريع',1.2]];
function speedBar(get,set){const bar=h('div',{class:'speed',role:'group'});
  const draw=()=>bar.replaceChildren(...SPEEDS.map(([t,v])=>h('button',{class:'mini',type:'button','aria-pressed':String(SPEEDS.reduce((a,b)=>Math.abs(b[1]-get())<Math.abs(a[1]-get())?b:a)[1]===v),text:t,onclick:()=>{set(v);draw()}})));draw();return bar}
async function genListen(lvl,topic,kind,preset){const my=job;
  if(kind==='diktat'){
    const r=preset||await obtain('diktat',lvl,kind,sh=>D.ask(LANG.P.dictation({D,sh,lvl,topic,redoPrev}),{...TEXT_OPT,neutral:sh}));if(my!==job)return;
    return renderDiktat(r,lvl);
  }
  const shape=LANG.LISTEN_SHAPE[kind];
  const r=preset||await obtain('listen',lvl,kind,sh=>D.ask(LANG.P.listen({D,sh,lvl,shape,topic,redoPrev}),{...TEXT_OPT,neutral:sh}));
  const clipUrl=r._id&&D.courseAudio?await D.courseAudio(r._id,r.lines):null;if(my!==job)return;
  const playAll=rate=>clipUrl?D.playClip(clipUrl,{rate}).then(ok=>ok||readLines(r.lines,rate)):readLines(r.lines,rate);
  D.rest.at({k:'ex:'+(r._id||D.hid(JSON.stringify(r.questions||[]))),kind:'skill',title:r.title_ar||'تمرين استماع',d:{kind:'listen',level:lvl,key:kind+'|',data:r,...stepOf('listen')}});
  ex={skill:'listen',r,plays:0};D.activityStart&&D.activityStart('skills','تمرين استماع');
  const a=$('#s-area');a.replaceChildren(...[otherNote(r),badge(r),shareEx('listen',lvl,r,r.title_ar||'')].filter(Boolean));
  let rate=D.speakRate();
  const playBtn=h('button',{class:'btn spk',type:'button',text:'استمعي',onclick:async()=>{ex.stop=false;ex.plays++;playBtn.disabled=true;playBtn.textContent='يُقرأ…';await playAll(rate);playBtn.disabled=false;playBtn.textContent='استمعي مرة أخرى';plays.textContent=`استمعتِ ${D.n(ex.plays,'marra')}`}});
  const plays=h('span',{text:'',style:'font-size:14px;opacity:.8'});
  a.append(h('h3',{text:r.title_ar||'استمعي',style:'margin:0'}),
    h('div',{class:'player'},playBtn,speedBar(()=>rate,v=>{rate=v;D.clipRate&&D.clipRate(v);D.savePrefs({rate:v});D.syncRate&&D.syncRate()}),h('button',{class:'mini',type:'button',text:'إيقاف',onclick:()=>{ex.stop=true;D.stopSpeak()}}),plays),
    h('p',{class:'why',text:'النص مخفي. استمعي مرة أو مرتين، ثم أجيبي.'}));
  const reveal=h('button',{class:'mini',type:'button',text:'أظهري النص',onclick:()=>{const u=qb.unanswered();
    if(!confirm(u?`إظهار النص الآن ينهي التمرين، وتُحسب الأسئلة التي لم تُجيبي عنها (${u}) خاطئة. هل تريدين المتابعة؟`:'إظهار النص الآن ينهي التمرين وتُصحَّح إجاباتكِ كما هي. هل تريدين المتابعة؟'))return;
    reveal.remove();qb.finish()}});
  a.lastChild.append(' ',reveal,' ',redoBtn((r.lines||[]).map(l=>l.de).join('\n')));
  let res=null;
  const qb=questions(r.questions||[],(score,ok,{n,prev}={})=>{
    const box=result(score,`${ok} من ${n} صحيحة · استمعتِ ${D.n(ex.plays,'marra')}`);
    if(prev&&res){res.replaceWith(box);res=box;D.reviseScore('listen',prev.sc,score);return}
    reveal.remove();D.stopSpeak();ex.stop=true;res=box;
    const txt=h('div',{class:'text de'},(r.lines||[]).map(l=>h('span',{class:'line'},l.speaker&&l.speaker!=='-'?h('span',{class:'spk',text:l.speaker+': '}):null,l.de)));
    a.append(box,h('h3',{text:'النص',style:'margin:0'}),txt,h('details',{},h('summary',{text:'الترجمة العربية'}),h('p',{text:r.translation_ar||''})),wordsChips(r.words));
    finish('listen',score,{kind,...(own(r)?{}:{ai:true})});
  },{text:plain(r),shipped:own(r),level:$('#s-level').value});
  a.append(qb);
}
function renderDiktat(r,lvl){
  const where={k:'ex:'+(r._id||D.hid(JSON.stringify(r.sentences||[]))),kind:'skill',title:r.title_ar||'إملاء',d:{kind:'diktat',level:lvl,key:'diktat|',data:r}},pl=D.rest.place((r.sentences||[]).map(s=>s.de));D.rest.at(where);
  ex={skill:'listen',r};D.activityStart&&D.activityStart('skills','إملاء');const a=$('#s-area');a.replaceChildren(...[badge(r),shareEx('diktat',lvl,r,r.title_ar||'إملاء')].filter(Boolean),h('h3',{text:(r.title_ar||'إملاء'),style:'margin:0'}),h('p',{class:'why',text:'استمعي لكل جملة واكتبيها كما تسمعينها. يمكنكِ الإعادة.'}),h('div',{class:'acts'},redoBtn((r.sentences||[]).map(s=>s.de).join(' '))));
  const inputs=(r.sentences||[]).map((s,i)=>{const inp=h('input',{class:'de',dir:'ltr',lang:'de',type:'text',spellcheck:'false',autocomplete:'off',autocorrect:'off','aria-label':'الجملة '+(i+1)});
    a.append(h('div',{class:'q'},h('div',{class:'acts',style:'margin:0 0 8px'},h('b',{text:`${i+1} / ${r.sentences.length}`}),h('button',{class:'mini spk',type:'button',text:'استمعي',onclick:()=>D.speak(s.de,{rate:.75})})),inp));return inp});
  const btn=h('button',{class:'btn',type:'button',text:'صحّحي إملائي',onclick:()=>{
    btn.hidden=true;brk.remove();pl.drop();D.rest.done(where.k);let tot=0,ok=0;
    (r.sentences||[]).forEach((s,i)=>{const tw=s.de.replace(/[.,!?;:„“"]/g,'').split(/\s+/).filter(Boolean),hw=inputs[i].value.replace(/[.,!?;:„“"]/g,'').split(/\s+/).filter(Boolean);
      const marks=tw.map((w,k)=>{tot++;const good=hw[k]===w;if(good)ok++;return h('span',{class:'w '+(good?'ok':'no'),text:w})});
      inputs[i].disabled=true;inputs[i].parentNode.append(h('div',{class:'target de',style:'font-size:18px'},marks.flatMap((m,k)=>[k?' ':'',m])),h('p',{class:'ex',text:s.ar}))});
    const score=tot?Math.round(ok/tot*100):0;
    a.append(result(score,`${ok} من ${tot} كلمة كُتبت تماماً (مع الحروف الكبيرة في الأسماء)`),wordsChips(r.words));finish('listen',score,{kind:'diktat',...(own(r)?{}:{ai:true})});
  }});
  /* what is typed stays while she rests */
  const typed=()=>inputs.filter(i=>i.value.trim()).length,v0=pl.get();inputs.forEach((i,k)=>{if(v0&&v0[k])i.value=v0[k];i.addEventListener('input',()=>pl.set(inputs.map(x=>x.value)))});
  const brk=D.rest.btn({where,n:typed,of:inputs.length});a.append(h('div',{class:'acts'},btn,brk));
}

/* ---------- reading ---------- */
async function genRead(lvl,topic,kind,preset){const my=job;
  const shape=LANG.READ_SHAPE[kind];
  const r=preset||await obtain('read',lvl,kind,sh=>D.ask(LANG.P.read({D,sh,lvl,shape,topic,redoPrev}),{...TEXT_OPT,neutral:sh}));if(my!==job)return;
  D.rest.at({k:'ex:'+(r._id||D.hid(JSON.stringify(r.questions||[]))),kind:'skill',title:r.title_de||'تمرين قراءة',d:{kind:'read',level:lvl,key:kind+'|',data:r,...stepOf('read')}});
  ex={skill:'read',r};D.activityStart&&D.activityStart('skills','تمرين قراءة');const a=$('#s-area');a.replaceChildren(...[otherNote(r),badge(r),shareEx('read',lvl,r,r.title_de||'')].filter(Boolean));
  const gl=h('div',{class:'gloss',hidden:true},(r.glossary||[]).map(w=>h('span',{class:'chip',text:`${w.de} — ${w.ar}`})));
  const rTxt=h('div',{class:'text de'},r.text_de||'');
  a.append(de('h3',r.title_de||'',''),D.readAloud?D.readAloud(rTxt,{clip:D.readClip({...r,id:r._id})}):null,rTxt,
    h('div',{class:'acts'},h('button',{class:'mini',type:'button',text:'مساعدة الكلمات',onclick:()=>gl.hidden=!gl.hidden}),redoBtn(r.text_de||'')),gl,
    h('p',{class:'hint',text:'اضغطي على أي كلمة في النص لترين ترجمتها وتضيفيها إلى كلماتكِ.'}));
  let res=null;
  a.append(questions(r.questions||[],(score,ok,{n,prev}={})=>{
    const box=result(score,`${ok} من ${n} صحيحة`);
    if(prev&&res){res.replaceWith(box);res=box;D.reviseScore('read',prev.sc,score);return}
    res=box;a.append(box,h('details',{},h('summary',{text:'الترجمة العربية'}),h('p',{text:r.translation_ar||''})),wordsChips(r.glossary));
    finish('read',score,{kind,...(own(r)?{}:{ai:true})});
  },{text:r.text_de,shipped:own(r),level:lvl}));
}

/* ---------- writing ---------- */
async function genWrite(lvl,topic,kind){const my=job;
  const shape=LANG.WRITE_SHAPE[kind];
  const len={A1:[20,40],A2:[30,60],B1:[60,100],B2:[100,150],C1:[150,220],C2:[200,280]}[lvl];
  const r=fromBank('write',lvl,kind)||(D.fixed?null:await D.ask(LANG.P.writeTask({D,lvl,shape,topic})));if(my!==job)return;if(!r)throw{code:'none',message:'no shipped exercise'};
  renderWrite(r,lvl);
}
/* the writing task of a lesson, inside the lesson (Ammar, 2026-12-23): the lesson shows the task, this is the place to write and the correction */
D.writeBlock=(r,lvl,onDone)=>{const box=h('div',{class:'s-area writein'});renderWrite(r,lvl,box,onDone);return box};
function renderWrite(r,lvl,inside,onDone){
  const len={A1:[20,40],A2:[30,60],B1:[60,100],B2:[100,150],C1:[150,220],C2:[200,280]}[lvl]||[40,80];const kind=r.kind||'custom';
  const a=inside||$('#s-area');
  const where=inside?D.rest.here():{k:'ex:w'+D.hid(r.situation_de||''),kind:'write',title:r.situation_ar||'تمرين كتابة',d:{r,lvl,...stepOf('write')}};
  if(!inside){D.rest.at(where);ex={skill:'write',r,lvl,len};D.activityStart&&D.activityStart('skills','تمرين كتابة');a.replaceChildren()}
  const key='dt_draft_'+D.hid(r.situation_de||'');
  const ta=h('textarea',{class:'de',dir:'ltr',lang:'de',spellcheck:'false',autocomplete:'off',autocorrect:'off',placeholder:LANG.P.writeHere,'aria-label':'نصّكِ'});
  ta.value=store.get(key,'');
  const wc=h('div',{class:'wc'});const upd=e=>{const n=ta.value.trim()?ta.value.trim().split(/\s+/).length:0;wc.textContent=`${n} كلمة · المطلوب تقريباً ${len[0]}–${len[1]}`;if(e)store.set(key,ta.value)};ta.addEventListener('input',upd);upd();
  a.append(...[inside?null:h('div',{class:'task-card'},h('h3',{text:'المهمة'}),h('p',{text:r.situation_ar||'',style:'margin:0 0 6px'}),de('p',r.situation_de||'','why'),h('ul',{},(r.points_de||[]).map(p=>de('li',p)))),
    (r.useful||[]).length?h('details',{},h('summary',{text:'عبارات مفيدة'}),h('div',{class:'gloss'},r.useful.map(w=>h('span',{class:'chip',text:`${w.de} — ${w.ar}`})))):null,
    h('div',{class:'writer'},ta,wc)].filter(Boolean));
  let counted=false;
  const btn=h('button',{class:'btn',type:'button',text:'صحّحي نصّي',onclick:async()=>{
    const txt=ta.value.trim();if(txt.split(/\s+/).length<Math.min(10,len[0])){toast('اكتبي أكثر قليلاً أولاً');return}
    if(D.fixed&&!inside&&D.CTX.unit&&D.CTX.step==='write'&&txt.split(/\s+/).length<len[0]){toast(`لتكتمل خطوة الكتابة اكتبي ${len[0]} كلمة على الأقل.`);return}
    if(inside){if(!S.key){D.needKey(a);return}if(D.CTX.step==='write'){D.CTX.unit=null;D.CTX.step=null}} // not the step she came from earlier
    btn.disabled=true;btn.textContent='يصحّح…';
    const wrote=()=>{if(!counted&&D.fixed&&txt.split(/\s+/).length>=len[0]){counted=true;D.pathWrote&&D.pathWrote(lvl);if(!inside&&D.mapDone)D.mapDone(r._id||r.id,0)}};
    try{
      const c=await D.ask(LANG.P.writeCheck({lvl,D,r,txt}));
      btn.hidden=true;ta.disabled=true;
      const crit=h('div',{class:'crit'},(c.criteria||[]).map(x=>h('div',{class:'crow'},h('b',{text:x.name_ar}),h('div',{class:'bar'},h('i',{style:`width:${(x.score||0)/5*100}%`})),h('span',{text:`${x.score}/5`}),x.comment_ar?h('p',{text:x.comment_ar}):null)));
      const{card,cs}=D.fixCard({corrections:c.corrections,better:c.better,praise_ar:c.praise_ar});
      for(const m of cs)D.addMistake(m);if(D.memUsage)D.memUsage(txt,cs);
      a.append(result(Math.round(c.score||0),c.praise_ar,crit,!inside),(c.tips_ar||[]).length?h('ul',{},c.tips_ar.map(t=>h('li',{text:t}))):null,card,
        h('h3',{text:'نصّكِ بعد التصحيح',style:'margin:0'}),h('div',{class:'text de'},c.corrected_text||''),
        h('details',{},h('summary',{text:'نموذج إجابة'}),h('div',{class:'text de'},c.model_answer||''),D.sayBtn(c.model_answer||'','استمعي للنموذج')));
      for(const w of r.useful||[])D.addWord(w,'p');
      brk.remove();if(!inside)D.rest.done(where.k);finish('write',Math.round(c.score||0),inside?{kind,lvl,inside:true}:{kind});store.set(key,'');wrote();if(onDone)onDone();
    }catch(e){wrote();btn.disabled=false;btn.textContent='صحّحي نصّي';toast(D.failMsg(e))}
  }});
  const brk=D.rest.btn({where,n:0,of:0});a.append(h('div',{class:'acts'},btn,brk));
}
D.rest.kind('write',d=>{setTimeout(()=>{if(!inStep()&&mapOn())D.mapHead(d.r._id)},0);if(!(d.unit&&D.stepResume(d.unit,d.step)))D.show('skills');D.skillsShow('write',{task:d.r,level:d.lvl})});
})();
