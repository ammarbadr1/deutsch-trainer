/* skills.js — Hören, Lesen, Schreiben with scoring and tracking */
(()=>{
'use strict';
const D=window.DT,{$,h,de,store,norm,toast,LEVELS,TOPICS,S}=D;
const KINDS={
  listen:[['dialog','حوار بين شخصين'],['announce','إعلان أو رسالة صوتية'],['story','قصة قصيرة'],['diktat','إملاء']],
  read:[['email','رسالة أو إيميل'],['ads','إعلانات قصيرة'],['info','نص معلومات'],['story','قصة قصيرة']],
  write:[['email','رسالة رسمية أو نصف رسمية (مثل DTZ)'],['sms','رسالة قصيرة لصديقة أو جارة'],['describe','وصف يومي أو تجربة'],['opinion','رأيي في موضوع (B1+)']]
};
let cur='listen',busy=false,ex=null;

function fill(){D.fillLevel($('#s-level'),cur);D.fillTopics($('#s-topic'));const k=$('#s-kind');k.replaceChildren(...KINDS[cur].map(([v,t])=>h('option',{value:v,text:t})));const last=S.prefs['skind_'+cur];if(last&&KINDS[cur].some(x=>x[0]===last))k.value=last}
function stat(){
  const xs=S.scores.filter(s=>s.skill===cur);const avg=D.skillAvg(cur);const best=xs.length?Math.max(...xs.map(s=>s.score)):null;const t=xs.filter(s=>s.date===D.today()).length;
  $('#s-stat').replaceChildren(h('span',{},'تمارين: ',h('b',{text:xs.length})),h('span',{},'متوسط آخر 5: ',h('b',{text:avg==null?'—':avg+'%'})),h('span',{},'أفضل نتيجة: ',h('b',{text:best==null?'—':best+'%'})),h('span',{},'اليوم: ',h('b',{text:t})));
}
D.skillsShow=(sk,opt)=>{if(sk&&KINDS[sk])cur=sk;if(opt&&opt.task&&sk==='write'){for(const b of document.querySelectorAll('[data-s]'))b.setAttribute('aria-pressed',b.dataset.s===cur);fill();if(opt.level&&$('#s-level').querySelector(`option[value="${opt.level}"]`))$('#s-level').value=opt.level;stat();renderWrite(opt.task,$('#s-level').value);return}for(const b of document.querySelectorAll('[data-s]'))b.setAttribute('aria-pressed',b.dataset.s===cur);fill();
  if(opt&&opt.topic&&$('#s-topic').querySelector(`option[value="${opt.topic}"]`))$('#s-topic').value=opt.topic;
  if(opt&&opt.kind&&$('#s-kind').querySelector(`option[value="${opt.kind}"]`))$('#s-kind').value=opt.kind;
  if(opt&&opt.level&&$('#s-level').querySelector(`option[value="${opt.level}"]`))$('#s-level').value=opt.level;
  stat();if(!ex||ex.skill!==cur||opt)intro();if(opt&&opt.go)gen()};
for(const b of document.querySelectorAll('[data-s]'))b.addEventListener('click',()=>{if(busy)return;D.speak&&D.stopSpeak();cur=b.dataset.s;ex=null;D.skillsShow()});
$('#s-kind').addEventListener('change',()=>D.savePrefs({['skind_'+cur]:$('#s-kind').value}));
D.on(()=>{if(!$('#v-skills').hidden)stat()});

function intro(){
  const a=$('#s-area');a.replaceChildren();
  const t={listen:['تمرين استماع','تسمعين نصاً بصوت ألماني دون أن تريه، ثم تجيبين عن أسئلة. بعدها يظهر النص مع الترجمة، وتُحفظ الكلمات الجديدة.'],
    read:['تمرين قراءة','نص قصير بمستواكِ من مواقف حقيقية (رسائل، إعلانات، معلومات). اضغطي على أي كلمة لترجمتها، ثم أجيبي عن الأسئلة.'],
    write:['تمرين كتابة','مهمة كتابة بنقاط محدّدة مثل الامتحان. تكتبين، ثم تحصلين على تصحيح مفصّل وتقييم ونموذج إجابة.']}[cur];
  a.append(h('div',{class:'note'},h('h3',{text:t[0]}),h('p',{text:t[1],style:'margin:0'})));
  history(a);
}
const spin=t=>{const a=$('#s-area');a.replaceChildren(h('div',{class:'typing',text:t}))};
async function gen(){
  if(busy)return;busy=true;$('#s-go').disabled=true;D.stopSpeak();
  if(D.CTX.step!==cur){D.CTX.unit=null;D.CTX.step=null;D.CTX.grammar=''}
  const lvl=$('#s-level').value,topic=D.topicText($('#s-topic').value)+D.focusText(),kind=$('#s-kind').value;
  spin(redoPrev?'أكتب نصاً جديداً أوضح…':'يجهّز تمريناً جديداً…');
  try{
    if(cur==='listen')await genListen(lvl,topic,kind);
    if(cur==='read')await genRead(lvl,topic,kind);
    if(cur==='write')await genWrite(lvl,topic,kind);
  }catch(e){$('#s-area').replaceChildren(h('div',{class:'empty',text:D.failMsg(e)}))}
  busy=false;$('#s-go').disabled=false;redoPrev='';
}
$('#s-go').addEventListener('click',gen);
/* «the text makes no sense»: a new exercise with the same settings, told what was wrong */
let redoPrev='';
const redoBtn=prev=>h('button',{class:'mini',type:'button',text:'النص غير منطقي',title:'اكتب نصاً جديداً أوضح وأكثر منطقية',onclick:()=>{
  const sid=ex&&ex.r&&ex.r._shared&&ex.r._shared.id;if(sid&&D.shared&&D.shared.enabled())D.shared.report(sid,'النص غير منطقي: '+String(prev).slice(0,200)).catch(()=>{});
  redoPrev=prev;gen()}});
const TEXT_OPT={deep:true,temp:.6};
/* «مكتبة المجتمع»: an unseen exercise of the same type, level and topic is reused (no request); what is generated is
   kept on the device and shared without personal details. Practice aimed at her own weak points stays private. */
async function obtain(kind,lvl,sub,gen){
  const pool=`${sub}|${$('#s-topic').value}`,personal=!!(D.focusText&&D.focusText().trim());
  const b=fromBank(kind,lvl,sub);if(b)return b;
  if(!redoPrev&&!personal&&D.shared){const hit=await D.shared.pick(kind,lvl,pool);if(hit)return hit}
  const sh=!personal&&!!(D.shared&&D.shared.enabled());
  const r=await gen(sh);
  return D.shared?D.shared.keep(kind,lvl,pool,r,{title:r.title_de||r.title_ar||'',personal:!sh}):r;
}
/* reviewed practice texts shipped with the app (js/bank-<level>.js): an unseen one of this level, type and topic is used
   without a request; without a key any unseen one of the type (then any). Practice aimed at her weak points and
   «النص غير منطقي» still go to Gemini, and so does a topic the bank lacks. */
const BANK_SEEN='dt_bank_seen_v1';
const shuf=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
/* a copy with the options of every choice question in random order (the bank writes the right one first) */
D.bankPrep=x=>{const r=JSON.parse(JSON.stringify(x));const key=['options_de','options_ar','options'];
  r.questions=(r.questions||[]).map(q=>{const k=key.find(k=>Array.isArray(q[k]));if(!k||q.type==='tf')return q;
    const o=shuf(q[k].map((t,i)=>[t,i===+q.answer]));return{...q,[k]:o.map(x=>x[0]),answer:o.findIndex(x=>x[1])}});
  r._id=r._id||x.id;return r};
D.bankPick=(cat,lvl,kind,topic,{redo,personal}={})=>{
  if(redo||personal)return null;
  const xs=((D.BANK&&D.BANK[lvl]&&D.BANK[lvl][cat])||[]).filter(x=>!kind||!x.kind||x.kind===kind);if(!xs.length)return null;
  const seen=store.get(BANK_SEEN,[]),fresh=xs.filter(x=>!seen.includes(x.id)),one=a=>a.length?a[Math.floor(Math.random()*a.length)]:null;
  const x=one(fresh.filter(x=>!topic||x.topic===topic))||(!S.key?one(fresh)||one(xs):null);
  if(!x)return null;
  if(!seen.includes(x.id)){seen.push(x.id);store.set(BANK_SEEN,seen.slice(-600))}
  return D.bankPrep(x);
};
const fromBank=(kind,lvl,sub)=>D.bankPick(kind,lvl,kind==='diktat'?'':sub,$('#s-topic').value==='frei'?'':$('#s-topic').value,{redo:!!redoPrev,personal:!!(D.focusText&&D.focusText().trim())});
const badge=r=>D.sharedBadge&&r&&r._shared?D.sharedBadge(r):null;
/* «شاركي»: a link to this exercise, e.g. on WhatsApp (js/share.js) */
const shareEx=(kind,lvl,r,title)=>D.shareBtn?h('div',{class:'acts share-row'},D.shareBtn(()=>({kind,level:lvl,title,data:r}))):null;
/* open an exercise from «مكتبة المجتمع» */
D.skillsOpenShared=async x=>{const sk=x.kind==='read'?'read':'listen';cur=sk;ex=null;D.show('skills');D.skillsShow(sk);busy=true;
  const sub=String(x.key||x.src||'').split('|')[0];try{if(sk==='read')await genRead(x.level,'',sub,x.data);else await genListen(x.level,'',x.kind==='diktat'?'diktat':sub,x.data)}catch(e){toast(D.failMsg(e))}busy=false};
/* «تماريني السابقة»: every exercise she did, to repeat without a request */
async function history(a){
  if(!D.shared||!D.shared.history||!['read','listen'].includes(cur))return;
  const xs=(await D.shared.history(cur==='read'?['read']:['listen','diktat'])).slice(0,20);if(!xs.length||busy||ex)return;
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
  const pos=h('p',{class:'why qpos','aria-live':'polite'});
  const ansOf=q=>q.type==='tf'?(q.answer===true||q.answer==='richtig'||q.answer===0?0:1):+q.answer;
  let res=null;
  const tally=()=>{let ok=0,n=0;qs.forEach(q=>{if(q._st==='void')return;n++;if(q._st==='right')ok++});return{sc:n?Math.round(ok/n*100):100,ok,n}};
  const dispute=(q,i)=>D.disputeBtn(()=>q.type==='tf'?{instr:'Richtig oder falsch? '+(q.q_de||q.q_ar||q.q||''),options:['richtig','falsch'],answer:ansOf(q),given:sel[i],text:opts.text,level:opts.level}
    :{instr:q.q_de||q.q_ar||q.q||'',options:q.options_de||q.options_ar||q.options||[],answer:ansOf(q),given:sel[i],text:opts.text,level:opts.level},v=>{
    if(v.verdict==='learner_wrong')return;
    const prev=res;
    if(v.verdict==='learner_right'){q._st='right';q._box.classList.add('right');const c=q._ob.children[sel[i]];c&&c.classList.replace('wrong','right')}
    else{q._st='void';q._box.classList.add('void')}
    if(wrap.dataset.done){res=tally();onDone(res.sc,res.ok,{n:res.n,prev})}
  },{sharedId:opts.sharedId});
  const showQ=()=>{qs.forEach((q,k)=>q._box.hidden=k!==cur);pos.textContent=`السؤال ${cur+1} من ${qs.length}`};
  const end=()=>{if(wrap.dataset.done)return;wrap.dataset.done='1';pos.remove();
    qs.forEach((q,i)=>{q._box.hidden=false;if(q._st)return;q._st='wrong';const ans=ansOf(q);[...q._ob.children].forEach((c,k)=>{c.disabled=true;if(k===ans)c.classList.add('right')});
      if(q.explain_ar)q._box.append(h('p',{class:'ex',text:q.explain_ar}))});
    res=tally();onDone(res.sc,res.ok,{n:res.n})};
  const next=()=>{if(wrap.dataset.done)return;if(cur<qs.length-1){cur++;showQ();const f=qs[cur]._ob.querySelector('.opt');f&&f.focus({preventScroll:true})}else end()};
  const answer=(q,i,j)=>{if(wrap.dataset.done||q._st)return;sel[i]=j;const ans=ansOf(q),right=j===ans;q._st=right?'right':'wrong';
    const kids=[...q._ob.children];kids.forEach((c,k)=>{c.classList.toggle('sel',k===j);if(k===j)c.classList.add(right?'right':'wrong')});
    const ex=q.explain_ar?h('p',{class:'ex',text:q.explain_ar}):null;
    if(right){kids.forEach(c=>c.disabled=true);if(ex)q._box.append(ex);D.autoNext(q._box,next,{delay:ex?2200:900,label:i+1<qs.length?'التالي':'النتيجة'});return}
    if(ex)q._box.append(ex);q._box.append(dispute(q,i));
    D.fixChoice(q._ob,kids[ans],()=>{kids.forEach(c=>c.disabled=true);D.autoNext(q._box,next,{delay:700,label:i+1<qs.length?'التالي':'النتيجة'})})};
  qs.forEach((q,i)=>{
    const deQ=!!q.q_de,deO=deQ&&(q.type==='tf'||!!q.options_de),opts=q.type==='tf'?(deQ?['richtig','falsch']:['صحيح','خطأ']):q.options_de||q.options_ar||q.options||[];
    const tr=deQ&&q.q_ar?h('p',{class:'qtr why',hidden:true,text:q.q_ar}):null;
    const box=h('div',{class:'q'},deQ?h('p',{class:'qt',dir:'ltr',lang:'de'},`${i+1}. `,de('span',q.q_de)):h('p',{class:'qt',text:`${i+1}. ${q.q_ar||q.q||''}`}),
      tr?h('button',{type:'button',class:'trbtn qtrbtn',text:'ترجمة السؤال',onclick:()=>{tr.hidden=!tr.hidden}}):null,tr);
    const ob=h('div',{class:'opts2'});
    opts.forEach((o,j)=>ob.append(h('button',{type:'button',class:'opt',text:o,...(deO?{dir:'ltr',lang:'de'}:{}),onclick:()=>answer(q,i,j)})));
    box.append(ob);wrap.append(box);q._ob=ob;q._box=box;q._st=null;
  });
  wrap.prepend(pos);if(qs.length)showQ();else wrap.dataset.done='1';
  wrap.finish=()=>end();wrap.unanswered=()=>qs.filter(q=>!q._st).length;
  return wrap;
}
D.questionsBlock=(qs,onDone,opts)=>questions(qs,onDone,opts);
function result(score,label,extra){
  const fun=score>=100?'علامة كاملة! 🌟':score>=80?'ممتاز!':score>=60?'جيد، استمرّي!':'لا بأس، التمرين يصنع الفرق.';
  return h('div',{class:'result'},h('div',{class:'big de',text:score+'%'}),h('p',{style:'font-weight:700;margin:4px 0',text:fun}),label?h('p',{class:'why',text:label}):null,extra||null,
    h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:'تمرين جديد',onclick:gen})));
}
function finish(skill,score,meta){D.activityDone&&D.activityDone('skills');D.addScore(skill,score,{...meta,lvl:$('#s-level').value});D.act(skill);toast(`+${5+Math.round(score/10)} نقطة`)}
function wordsChips(ws){const ok=(ws||[]).filter(w=>w&&w.de&&w.ar);if(!ok.length)return null;for(const w of ok)D.addWord(w);
  return h('div',{},h('p',{class:'why',text:'كلمات جديدة أُضيفت إلى بطاقاتكِ:',style:'margin:8px 0 4px'}),h('div',{class:'words'},ok.map(w=>h('span',{class:'chip',text:`${w.de} — ${w.ar}`}))))}

/* ---------- listening ---------- */
const readLines=(lines,rate)=>D.playDialogue(lines,{rate,gap:120,stop:()=>!!(ex&&ex.stop)});
/* listening speed: slow / normal / fast, normal by default, remembered */
const SPEEDS=[['بطيء',.8],['عادي',1],['سريع',1.2]];
function speedBar(get,set){const bar=h('div',{class:'speed',role:'group'});
  const draw=()=>bar.replaceChildren(...SPEEDS.map(([t,v])=>h('button',{class:'mini',type:'button','aria-pressed':String(SPEEDS.reduce((a,b)=>Math.abs(b[1]-get())<Math.abs(a[1]-get())?b:a)[1]===v),text:t,onclick:()=>{set(v);draw()}})));draw();return bar}
async function genListen(lvl,topic,kind,preset){
  if(kind==='diktat'){
    const r=preset||await obtain('diktat',lvl,kind,sh=>D.ask(`${D.personaFor(sh)} Erstelle ein Diktat auf Niveau ${lvl} (${LEVELS[lvl][1]}) zum Thema: ${topic}. 5 kurze, zusammenhängende Sätze (je 5–10 Wörter).${D.textRules(lvl)}${D.redoNote(redoPrev)}
Gib NUR JSON: {"plan":"","title_ar":"","sentences":[{"de":"","ar":""}],"words":[{"de":"Nomen mit Artikel","ar":""}]}`,{...TEXT_OPT,neutral:sh}));
    return renderDiktat(r,lvl);
  }
  const shape={dialog:'einen natürlichen Dialog zwischen zwei Personen mit Namen (z. B. Frau Schmidt, Herr Yilmaz, Lena), möglichst eine Frau und ein Mann, 8–12 kurze Beiträge; für jede Person gender m oder f',announce:'eine Ansage am Telefon oder eine Lautsprecherdurchsage bzw. Mailbox-Nachricht wie im DTZ Hören Teil 1/2, 4–7 Sätze, mit konkreten Informationen (Uhrzeit, Ort, Nummer)',story:'eine kurze Erzählung in 6–9 Sätzen'}[kind];
  const r=preset||await obtain('listen',lvl,kind,sh=>D.ask(`${D.personaFor(sh)} Erstelle eine Hörübung auf Niveau ${lvl} (${LEVELS[lvl][1]}): ${shape}. Thema: ${topic}.${D.targetRule(D.memTargets?D.memTargets(3,true):[])}${D.textRules(lvl)}${D.redoNote(redoPrev)}
Danach 4 Verständnisfragen auf Deutsch wie in der Prüfung (DTZ/Goethe): 2 Multiple Choice mit 3 Optionen auf Deutsch, 2 Aussagen richtig/falsch, zu konkreten Details. Fragen und Optionen in einfacher Sprache, nicht schwerer als der Hörtext. Jede Frage hat zusätzlich q_ar: die arabische Übersetzung der Frage bzw. Aussage (nur als Hilfe). explain_ar auf Arabisch.
Gib NUR JSON: {"plan":"","title_ar":"","lines":[{"speaker":"Name der Person oder - (Erzähler/Ansage)","gender":"m|f","de":""}],"translation_ar":"ganze Übersetzung","questions":[{"type":"mc","q_de":"Frage auf Deutsch","q_ar":"Übersetzung","options_de":["","",""],"answer":0,"explain_ar":""},{"type":"tf","q_de":"Aussage auf Deutsch","q_ar":"Übersetzung","answer":true,"explain_ar":""}],"words":[{"de":"Nomen mit Artikel","ar":""}],"used_words":[]}`,{...TEXT_OPT,neutral:sh}));
  const clipUrl=r._id&&D.courseAudio?await D.courseAudio(r._id,r.lines):null;
  const playAll=rate=>clipUrl?D.playClip(clipUrl,{rate}).then(ok=>ok||readLines(r.lines,rate)):readLines(r.lines,rate);
  ex={skill:'listen',r,plays:0};D.activityStart&&D.activityStart('skills','تمرين استماع');
  const a=$('#s-area');a.replaceChildren(...[badge(r),shareEx('listen',lvl,r,r.title_ar||'')].filter(Boolean));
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
    finish('listen',score,{kind});
  },{text:(r.lines||[]).map(l=>(l.speaker&&l.speaker!=='-'?l.speaker+': ':'')+l.de).join('\n'),level:$('#s-level').value});
  a.append(qb);
}
function renderDiktat(r,lvl){
  ex={skill:'listen',r};D.activityStart&&D.activityStart('skills','إملاء');const a=$('#s-area');a.replaceChildren(...[badge(r),shareEx('diktat',lvl,r,r.title_ar||'إملاء')].filter(Boolean),h('h3',{text:(r.title_ar||'إملاء'),style:'margin:0'}),h('p',{class:'why',text:'استمعي لكل جملة واكتبيها كما تسمعينها. يمكنكِ الإعادة.'}),h('div',{class:'acts'},redoBtn((r.sentences||[]).map(s=>s.de).join(' '))));
  const inputs=(r.sentences||[]).map((s,i)=>{const inp=h('input',{class:'de',dir:'ltr',lang:'de',type:'text',spellcheck:'false',autocomplete:'off',autocorrect:'off','aria-label':'الجملة '+(i+1)});
    a.append(h('div',{class:'q'},h('div',{class:'acts',style:'margin:0 0 8px'},h('b',{text:`${i+1}.`}),h('button',{class:'mini spk',type:'button',text:'استمعي',onclick:()=>D.speak(s.de,{rate:.75})})),inp));return inp});
  const btn=h('button',{class:'btn',type:'button',text:'صحّحي إملائي',onclick:()=>{
    btn.hidden=true;let tot=0,ok=0;
    (r.sentences||[]).forEach((s,i)=>{const tw=s.de.replace(/[.,!?;:„“"]/g,'').split(/\s+/).filter(Boolean),hw=inputs[i].value.replace(/[.,!?;:„“"]/g,'').split(/\s+/).filter(Boolean);
      const marks=tw.map((w,k)=>{tot++;const good=hw[k]===w;if(good)ok++;return h('span',{class:'w '+(good?'ok':'no'),text:w})});
      inputs[i].disabled=true;inputs[i].parentNode.append(h('div',{class:'target de',style:'font-size:18px'},marks.flatMap((m,k)=>[k?' ':'',m])),h('p',{class:'ex',text:s.ar}))});
    const score=tot?Math.round(ok/tot*100):0;
    a.append(result(score,`${ok} من ${tot} كلمة كُتبت تماماً (مع الحروف الكبيرة في الأسماء)`),wordsChips(r.words));finish('listen',score,{kind:'diktat'});
  }});
  a.append(btn);
}

/* ---------- reading ---------- */
async function genRead(lvl,topic,kind,preset){
  const shape={email:'eine E-Mail oder einen Brief (z. B. von Vermieter, Kita, Arbeitgeber, Behörde oder Freundin), 80–150 Wörter',ads:'3–4 kurze Anzeigen oder Aushänge (z. B. Kurse, Wohnungen, Jobs, Angebote) mit konkreten Details',info:'einen kurzen Informationstext oder Broschürenausschnitt, 100–160 Wörter',story:'eine kurze Geschichte, 100–150 Wörter'}[kind];
  const r=preset||await obtain('read',lvl,kind,sh=>D.ask(`${D.personaFor(sh)} Erstelle eine Leseübung auf Niveau ${lvl} (${LEVELS[lvl][1]}): ${shape}. Thema: ${topic}. Realistisch wie im Alltag in Deutschland.${D.targetRule(D.memTargets?D.memTargets(4,true):[])}${D.textRules(lvl)}${D.redoNote(redoPrev)}
Dann 5 Fragen auf Deutsch wie in der Prüfung (DTZ/Goethe): 3 Multiple Choice mit 3 Optionen auf Deutsch, 2 Aussagen richtig/falsch, zu konkreten Details. Fragen und Optionen in einfacher Sprache, nicht schwerer als der Text, keine Wörter über dem Niveau. Jede Frage hat zusätzlich q_ar: die arabische Übersetzung der Frage bzw. Aussage (nur als Hilfe). explain_ar auf Arabisch. Und ein Glossar mit 6 schwierigen Wörtern.
Gib NUR JSON: {"plan":"","title_de":"","text_de":"Absätze mit \\n","translation_ar":"","glossary":[{"de":"","ar":""}],"used_words":[],"questions":[{"type":"mc","q_de":"Frage auf Deutsch","q_ar":"Übersetzung","options_de":["","",""],"answer":0,"explain_ar":""},{"type":"tf","q_de":"Aussage auf Deutsch","q_ar":"Übersetzung","answer":true,"explain_ar":""}]}`,{...TEXT_OPT,neutral:sh}));
  ex={skill:'read',r};D.activityStart&&D.activityStart('skills','تمرين قراءة');const a=$('#s-area');a.replaceChildren(...[badge(r),shareEx('read',lvl,r,r.title_de||'')].filter(Boolean));
  const gl=h('div',{class:'gloss',hidden:true},(r.glossary||[]).map(w=>h('span',{class:'chip',text:`${w.de} — ${w.ar}`})));
  const rTxt=h('div',{class:'text de'},r.text_de||'');
  a.append(de('h3',r.title_de||'',''),D.readAloud?D.readAloud(rTxt):null,rTxt,
    h('div',{class:'acts'},h('button',{class:'mini',type:'button',text:'مساعدة الكلمات',onclick:()=>gl.hidden=!gl.hidden}),redoBtn(r.text_de||'')),gl,
    h('p',{class:'hint',text:'اضغطي على أي كلمة في النص لترين ترجمتها وتضيفيها إلى كلماتكِ.'}));
  let res=null;
  a.append(questions(r.questions||[],(score,ok,{n,prev}={})=>{
    const box=result(score,`${ok} من ${n} صحيحة`);
    if(prev&&res){res.replaceWith(box);res=box;D.reviseScore('read',prev.sc,score);return}
    res=box;a.append(box,h('details',{},h('summary',{text:'الترجمة العربية'}),h('p',{text:r.translation_ar||''})),wordsChips(r.glossary));
    finish('read',score,{kind});
  },{text:r.text_de,level:lvl}));
}

/* ---------- writing ---------- */
async function genWrite(lvl,topic,kind){
  const shape={email:'eine halbformelle oder formelle Mitteilung wie im DTZ Schreiben (z. B. an Vermieter, Lehrerin, Arztpraxis, Kollegin) mit 4 Leitpunkten',sms:'eine kurze private Nachricht (SMS/WhatsApp) an eine Freundin oder Nachbarin mit 3 Leitpunkten',describe:'einen kurzen Text über einen Tag oder eine Erfahrung mit 3–4 Leitfragen',opinion:'einen Meinungstext zu einer Frage mit 3 Leitpunkten (Meinung, Gründe, Beispiel)'}[kind];
  const len={A1:[20,40],A2:[30,60],B1:[60,100],B2:[100,150],C1:[150,220],C2:[200,280]}[lvl];
  const r=fromBank('write',lvl,kind)||await D.ask(`${D.persona()} Erstelle eine Schreibaufgabe auf Niveau ${lvl}: ${shape}. Thema: ${topic}. Gib NUR JSON: {"situation_ar":"Situation auf Arabisch (2 Sätze)","situation_de":"Aufgabe auf Deutsch","points_de":["Leitpunkt 1","..."],"useful":[{"de":"nützliche Redewendung","ar":""}]}`);
  renderWrite(r,lvl);
}
function renderWrite(r,lvl){
  const len={A1:[20,40],A2:[30,60],B1:[60,100],B2:[100,150],C1:[150,220],C2:[200,280]}[lvl]||[40,80];const kind=r.kind||'custom';
  ex={skill:'write',r,lvl,len};D.activityStart&&D.activityStart('skills','تمرين كتابة');const a=$('#s-area');a.replaceChildren();
  const key='dt_draft_'+D.hid(r.situation_de||'');
  const ta=h('textarea',{class:'de',dir:'ltr',lang:'de',spellcheck:'false',autocomplete:'off',autocorrect:'off',placeholder:'Schreiben Sie hier …','aria-label':'نصّكِ'});
  ta.value=store.get(key,'');
  const wc=h('div',{class:'wc'});const upd=()=>{const n=ta.value.trim()?ta.value.trim().split(/\s+/).length:0;wc.textContent=`${n} كلمة · المطلوب تقريباً ${len[0]}–${len[1]}`;store.set(key,ta.value)};ta.addEventListener('input',upd);upd();
  a.append(h('div',{class:'task-card'},h('h3',{text:'المهمة'}),h('p',{text:r.situation_ar||'',style:'margin:0 0 6px'}),de('p',r.situation_de||'','why'),h('ul',{},(r.points_de||[]).map(p=>de('li',p)))),
    (r.useful||[]).length?h('details',{},h('summary',{text:'عبارات مفيدة'}),h('div',{class:'gloss'},r.useful.map(w=>h('span',{class:'chip',text:`${w.de} — ${w.ar}`})))):null,
    h('div',{class:'writer'},ta,wc));
  const btn=h('button',{class:'btn',type:'button',text:'صحّحي نصّي',onclick:async()=>{
    const txt=ta.value.trim();if(txt.split(/\s+/).length<Math.min(10,len[0])){toast('اكتبي أكثر قليلاً أولاً');return}
    btn.disabled=true;btn.textContent='يصحّح…';
    try{
      const c=await D.ask(`Du bist Prüferin für Schreiben (Niveau ${lvl}). ${D.persona()} Aufgabe: ${r.situation_de} Leitpunkte: ${(r.points_de||[]).join('; ')}. Text der Lernerin:\n"""${txt}"""\nBewerte fair und ermutigend. Gib NUR JSON: {"score":0-100,"criteria":[{"name_ar":"تنفيذ المهمة","score":0-5,"comment_ar":""},{"name_ar":"التنظيم والترابط","score":0-5,"comment_ar":""},{"name_ar":"المفردات","score":0-5,"comment_ar":""},{"name_ar":"القواعد","score":0-5,"comment_ar":""}],"praise_ar":"","tips_ar":["bis zu 3"],"corrected_text":"ihr Text vollständig korrigiert, so nah wie möglich am Original","model_answer":"Musterlösung auf Niveau ${lvl}",${D.CORR_SCHEMA}}
corrections: bis zu 8 wichtigste Fehler. better: bis zu 3 bessere Formulierungen für richtige, aber einfache Sätze.`);
      btn.hidden=true;ta.disabled=true;
      const crit=h('div',{class:'crit'},(c.criteria||[]).map(x=>h('div',{class:'crow'},h('b',{text:x.name_ar}),h('div',{class:'bar'},h('i',{style:`width:${(x.score||0)/5*100}%`})),h('span',{text:`${x.score}/5`}),x.comment_ar?h('p',{text:x.comment_ar}):null)));
      const{card,cs}=D.fixCard({corrections:c.corrections,better:c.better,praise_ar:c.praise_ar});
      for(const m of cs)D.addMistake(m);if(D.memUsage)D.memUsage(txt,cs);
      a.append(result(Math.round(c.score||0),c.praise_ar,crit),(c.tips_ar||[]).length?h('ul',{},c.tips_ar.map(t=>h('li',{text:t}))):null,card,
        h('h3',{text:'نصّكِ بعد التصحيح',style:'margin:0'}),h('div',{class:'text de'},c.corrected_text||''),
        h('details',{},h('summary',{text:'نموذج إجابة'}),h('div',{class:'text de'},c.model_answer||''),D.sayBtn(c.model_answer||'','استمعي للنموذج')));
      for(const w of r.useful||[])D.addWord(w,'p');
      finish('write',Math.round(c.score||0),{kind});store.set(key,'');
    }catch(e){btn.disabled=false;btn.textContent='صحّحي نصّي';toast(D.failMsg(e))}
  }});
  a.append(btn);
}
})();
