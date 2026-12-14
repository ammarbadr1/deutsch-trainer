/* stories.js — Interactive stories: the learner is the protagonist, characters speak German,
   decisions need understanding (one option in each choice reveals a misunderstanding), some decisions are
   free speech/writing that characters react to, and the story's language level adapts as the story goes on. */
(()=>{
'use strict';
const D=window.DT,{$,h,de,store,toast,LV,S,shuffle}=D;
const KEY='dt_stories_v1';
const all=()=>store.get(KEY,[]);
const upd=s=>{s.upd=Date.now();const a=all().filter(x=>x.id!==s.id);a.unshift(s);store.set(KEY,a.slice(0,8))};
const del=id=>store.set(KEY,all().filter(x=>x.id!==id));

const WORLDS=[
 {id:'berlin',t:'أسبوعي الأول في برلين',de:'Neu in Berlin',d:'وصلتِ للتو إلى برلين: شقة جديدة، وجيران غرباء، ومفتاح ضائع.',c:['#ffcc00','#151515'],p:'Die Hauptfigur ist gerade nach Berlin gezogen. Erste Woche: Schlüssel verloren, neue Nachbarn im Haus, Termin beim Bürgeramt, erste Freundschaften. Alltagsabenteuer mit Humor und Wärme.'},
 {id:'krimi',t:'لغز في المقهى',de:'Krimi im Café',d:'يختفي خاتم ثمين من مقهى صغير في ميونخ، وأنتِ الشاهدة الوحيدة.',c:['#2b2d42','#f2c14e'],p:'In einem kleinen Café in München verschwindet ein wertvoller Ring. Die Hauptfigur war dort und hilft Kommissarin Brandt, den Fall zu lösen. Zeugen sagen Widersprüchliches – wer genau zuhört, findet die Wahrheit. Spannend, aber nicht brutal.'},
 {id:'job',t:'الوظيفة المنتظرة',de:'Der Traumjob',d:'إعلان وظيفة، ثم مقابلة، ثم أول يوم عمل. قراراتكِ تصنع مسيرتكِ.',c:['#1f7a4d','#ffffff'],p:'Die Hauptfigur findet eine Stellenanzeige, die zu ihrem Beruf und ihren Zielen passt, bewirbt sich, hat ein Vorstellungsgespräch und erlebt die ersten Arbeitstage mit Kolleginnen und Kollegen, einer strengen Chefin und einem hilfsbereiten Kollegen.'},
 {id:'reise',t:'رحلة إلى بحر الشمال',de:'Reise an die Nordsee',d:'قطار يتأخّر، وفندق محجوز بالخطأ، ورفيق سفر غريب الأطوار.',c:['#1d5fa8','#e8f1fb'],p:'Eine Bahnreise an die Nordsee: Zugausfall, Umsteigen, ein Missverständnis bei der Hotelbuchung, eine Wattwanderung mit Gezeiten, ein schrulliger, liebenswerter Reisebegleiter namens Herr Petersen.'},
 {id:'maerchen',t:'حكاية من الغابة السوداء',de:'Märchen im Schwarzwald',d:'غابة سحرية، وحيوانات تتكلّم، وساعة وقواق مسحورة.',c:['#3d5a3a','#f4e9d8'],p:'Ein Märchen im Schwarzwald: sprechende Tiere (ein kluger Fuchs, eine ängstliche Eule), eine alte Uhrmacherin und eine verzauberte Kuckucksuhr, die die Zeit im Dorf angehalten hat. Märchenhafter Ton, aber klare Sprache.'},
 {id:'wg',t:'شقّة مشتركة',de:'Das WG-Leben',d:'خمسة أشخاص ومطبخ واحد وجدول تنظيف لا يحترمه أحد.',c:['#c8102e','#fff4f0'],p:'Die Hauptfigur zieht in eine WG in Leipzig mit sehr unterschiedlichen Mitbewohnern (ein chaotischer Musiker, eine ordentliche Medizinstudentin, ein stiller Informatiker). Putzplan-Streit, WG-Party, Missverständnisse und Freundschaft. Komödie.'},
 {id:'zeit',t:'برلين 1989',de:'Berlin 1989',d:'تستيقظين في برلين الشرقية ليلة سقوط الجدار.',c:['#5b5b5b','#f0f0f0'],p:'Zeitreise: Die Hauptfigur wacht am 9. November 1989 in Ost-Berlin auf, erlebt die Nacht des Mauerfalls, trifft Menschen aus Ost und West und sucht einen Weg zurück in ihre Zeit. Historisch korrekt, respektvoll.'},
 {id:'goal',t:'قصة من حياتي',de:'Meine Geschichte',d:'قصة مبنية على أهدافكِ ومهنتكِ ومواقف حياتكِ اليومية في ألمانيا.',c:['#5b6bd6','#ffffff'],p:''}
];
const STYLE=['A1: nur Präsens, sehr kurze Hauptsätze (höchstens 8 Wörter), Grundwortschatz, sehr klare Dialoge.','A2: Präsens und Perfekt, kurze Sätze, einfache Nebensätze mit weil/dass/wenn, Alltagswortschatz.','B1: Erzählung auch im Präteritum, Nebensätze, natürliche Alltagsdialoge mit einzelnen Redewendungen.','B2: komplexere Sätze, Konjunktiv II, Passiv, idiomatische Wendungen, Umgangssprache in Dialogen.','C1: nuancierter, literarischer Stil, indirekte Rede, Andeutungen, die man erschließen muss.','C2: anspruchsvoller literarischer Stil, Ironie, regionale Färbung, feine Andeutungen.'];
const lvOf=th=>{const i=Math.max(0,Math.min(5,Math.floor(th)));const f=Math.max(0,Math.min(.999,th-i));return{i,lv:LV[i],sub:f<1/3?1:f<2/3?2:3}};
const fmt=th=>{const x=lvOf(th);return`${x.lv}.${x.sub}`};
const lvText=th=>{const x=lvOf(th);return`${x.lv} (${['unteres','mittleres','oberes'][x.sub-1]} Drittel)`};
function startTheta(){if(D.compSummary){const c=D.compSummary();const r=c.find(x=>x.id==='read'),l=c.find(x=>x.id==='listen');if(r&&l)return Math.max(0,(r.theta+l.theta)/2-.15)}return Math.max(0,LV.indexOf(D.P().level||'A2'))+.3}
const isMale=()=>D.isMale?D.isMale():D.P().gender==='m';

/* ---------- voices ---------- */
const FEM=/anna|petra|helena|marlene|katja|vicki|hedda|female|frau|amala|louisa|seraphina|katharina|elke|ingrid|gisela|google deutsch$/i,MAL=/markus|yannick|stefan|hans|conrad|male|mann|daniel|reed|eddy|rocko|grandpa|florian|killian|ralf|jonas/i;
const vmap=new Map();let playing=false;
function voiceFor(name,g){if(vmap.has(name))return vmap.get(name);const vs=(speechSynthesis.getVoices()||[]).filter(v=>/^de/i.test(v.lang));const used=[...vmap.values()];const pref=vs.filter(v=>(g==='m'?MAL:FEM).test(v.name));const v=pref.find(v=>!used.includes(v.name))||pref[0]||vs.find(v=>!used.includes(v.name))||vs[0];vmap.set(name,v?v.name:'');return v?v.name:''}
async function playScene(sc,th,btn){
  if(playing){playing=false;D.stopSpeak();btn&&(btn.textContent='استمعي للمشهد');return}
  playing=true;btn&&(btn.textContent='إيقاف');const rate=[.8,.85,.95,1,1,1][lvOf(th).i];
  if(sc.narration_de&&playing)await D.speak(sc.narration_de,{rate});
  for(const l of sc.dialogue||[]){if(!playing)break;await D.speak(l.de,{rate,voice:voiceFor(l.speaker,l.gender)})}
  playing=false;btn&&(btn.textContent='استمعي للمشهد');
}

/* =================== home =================== */
let area=null;
let curStory=null;
D.storiesShow=()=>{area=$('#st-area');home()};
D.srcRef&&(D.srcRef.stories=()=>{const s=curStory&&all().find(x=>x.id===curStory);return s?{title:'قصة: '+(s.title_de||s.worldDe),ref:{t:'story',id:s.id}}:null});
D.storyOpen=id=>{D.show('stories');openStory(id)};
function home(){
  curStory=null;D.activityDone&&D.activityDone('stories');playing=false;D.stopSpeak&&D.stopSpeak();
  const mine=all();
  area.replaceChildren(
    h('div',{class:'task-card'},h('h3',{text:'قصص تفاعلية'}),h('p',{style:'margin:0',text:'أنتِ بطلة القصة. الشخصيات تتكلّم الألمانية، وقراراتكِ تغيّر الأحداث. لكي تختاري جيداً يجب أن تفهمي الحوار، ولغة القصة ترتقي معكِ كلما تقدّمتِ.'})),
    mine.length?h('div',{},h('h3',{text:'قصصي',style:'margin:14px 0 6px'}),h('div',{class:'weak'},mine.map(s=>h('div',{class:'wk'},h('div',{class:'acts',style:'margin:0;justify-content:space-between;align-items:baseline'},de('b',s.title_de||s.worldDe),h('span',{class:'badge de',text:fmt(s.th)})),
      h('p',{class:'why',style:'margin:4px 0'},`${s.worldT} · ${s.done?'انتهت':`المشهد ${s.scenes.length} من ${s.total}`}`),h('div',{class:'bar'},h('i',{style:`width:${Math.min(100,s.scenes.length/s.total*100)}%`})),
      h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:s.done?'النهاية والنتائج':'تابعي',onclick:()=>openStory(s.id)}),h('button',{class:'mini',type:'button',text:'حذف',onclick:()=>{if(confirm('حذف هذه القصة؟')){del(s.id);home()}}})))))):null,
    h('h3',{text:'اختاري عالماً',style:'margin:16px 0 6px'}),
    h('div',{class:'worlds'},WORLDS.map(w=>h('button',{type:'button',class:'world',style:`--w1:${w.c[0]};--w2:${w.c[1]}`,onclick:()=>setup(w)},h('span',{class:'cover de',text:w.de}),h('b',{text:w.t}),h('span',{class:'why',style:'margin:0',text:w.d}))),
      h('button',{type:'button',class:'world',style:'--w1:#e6e1d6;--w2:#151515',onclick:()=>setup(null)},h('span',{class:'cover',text:'✎'}),h('b',{text:'عالم من خيالكِ'}),h('span',{class:'why',style:'margin:0',text:'اكتبي فكرة القصة بالعربية أو الألمانية.'}))));
}
function setup(w){
  const th0=startTheta();
  const lvSel=h('select',{'aria-label':'مستوى البداية'},h('option',{value:'auto',text:`تلقائي حسب كفاءتكِ (${fmt(th0)})`}),...LV.map(l=>h('option',{value:l,text:l})));
  const len=h('select',{'aria-label':'طول القصة'},[[6,'قصيرة (6 مشاهد)'],[10,'متوسطة (10 مشاهد)'],[15,'طويلة (15 مشهداً)']].map(([v,t])=>h('option',{value:v,text:t})));len.value='10';
  const mode=h('div',{class:'goals'},[['read','قراءة واستماع','النص ظاهر، ويمكنكِ الاستماع.'],['listen','استماع فقط','النص مخفي: افهمي من السمع (أصعب).']].map(([v,t,d],k)=>h('button',{type:'button',class:'gopt','aria-pressed':String(k===0),'data-m':v,onclick:ev=>{[...mode.children].forEach(c=>c.setAttribute('aria-pressed',String(c===ev.currentTarget)))}},h('b',{text:t}),h('span',{text:d}))));
  const prem=w?null:h('textarea',{rows:'3',dir:'auto','aria-label':'فكرة القصة',placeholder:'مثلاً: أنا طبيبة في مستشفى صغير في القرية، وحدث شيء غريب في ليلة عاصفة…'});
  const go=h('button',{class:'btn',type:'button',text:'ابدئي القصة',onclick:async()=>{
    if(!S.key){toast(D.failMsg({code:'no_key'}));return}
    if(prem&&prem.value.trim().length<10){toast('اكتبي فكرة القصة');prem.focus();return}
    const p=D.P();const premise=w?(w.id==='goal'?`Eine Geschichte aus dem Leben der Hauptfigur in Deutschland, passend zu ihren Zielen und ihrem Beruf. ${D.persona()}`:w.p):prem.value.trim();
    const th=lvSel.value==='auto'?th0:LV.indexOf(lvSel.value)+.3;
    const s={id:'s'+Date.now().toString(36),world:w?w.id:'custom',worldT:w?w.t:'عالم من خيالي',worldDe:w?w.de:'Meine Welt',premise,created:Date.now(),th0:th,th,total:+len.value,mode:mode.querySelector('[aria-pressed=true]').dataset.m,scenes:[],summary:'',facts:[],stats:{choices:0,traps:0,help:0,free:0,freeOK:0},done:false,name:D.nameLat()||p.name||''};
    upd(s);vmap.clear();await nextScene(s);
  }});
  area.replaceChildren(h('button',{class:'mini',type:'button',text:'← القصص',onclick:home}),
    w?h('div',{class:'world big',style:`--w1:${w.c[0]};--w2:${w.c[1]}`},h('span',{class:'cover de',text:w.de}),h('b',{text:w.t}),h('span',{class:'why',style:'margin:0',text:w.d})):h('h3',{text:'عالم من خيالكِ'}),
    prem,h('label',{class:'fld'},h('span',{text:'طول القصة'}),len),h('label',{class:'fld'},h('span',{text:'مستوى اللغة في البداية'}),lvSel),h('p',{class:'why',text:'طريقة القصة'}),mode,h('div',{class:'acts'},go));
}

/* =================== engine =================== */
function arc(n,t){if(n===1)return'Einführung: Ort, Hauptfigur, eine erste Figur und ein kleines Problem';if(n===t)return'ENDE';if(n===t-1)return'Höhepunkt';if(n<=Math.ceil(t*.45))return'Entwicklung: neue Figur oder Komplikation';return'Zuspitzung'}
const typeOf=(n,t)=>n===t?'end':n%3===0?'free':'choice';
async function nextScene(s,opt={}){
  const redo=opt.redo;
  if(redo&&s.scenes[s.scenes.length-1]===redo){s.scenes.pop();if(redo.before){s.summary=redo.before.summary;s.facts=redo.before.facts}} // rewrite the current scene
  const n=s.scenes.length+1;const type=typeOf(n,s.total);const last=s.scenes[s.scenes.length-1];const L=lvOf(s.th);
  showLoading(s,n);
  let dec='';
  if(last&&last.type==='choice'&&last.picked!=null){const c=last.decision.choices[last.picked];dec=c.understood!==false?`Ihre Entscheidung in der letzten Szene: "${c.de}". Führe die Geschichte konsequent in diese Richtung.`:`Ihre Entscheidung in der letzten Szene: "${c.de}". Sie beruht auf einem Missverständnis (${c.miss_ar}). Lass die Geschichte natürlich reagieren: Eine Figur bemerkt das Missverständnis und erklärt es noch einmal einfacher; es gibt eine kleine, nicht dramatische Konsequenz.`}
  const freeEval=last&&last.type==='free'&&last.free&&!last.eval; // already graded (scene rewritten): never grade twice
  if(last&&last.type==='free'&&last.free&&last.eval){const ok=last.eval.understandable!==false&&last.eval.fits_situation!==false;
    dec=`Die Hauptfigur hat in der letzten Szene selbst gesagt: """${last.free}""". ${ok?'Das war verständlich und passend: Es hat Erfolg.':'Das war unklar oder unpassend: Die Figuren reagieren verwirrt oder fragen nach.'}`}
  if(freeEval)dec=`Die Hauptfigur hat in der letzten Szene selbst gesagt: """${last.free}""" (Ziel: ${last.decision.goal_ar||last.decision.prompt_de}). Bewerte das zuerst im Feld "eval". Dann reagieren die Figuren genau auf das, was sie wirklich gesagt hat: Wenn es unverständlich oder unpassend war, reagieren sie verwirrt oder fragen nach; wenn es gut war, hat es Erfolg. ${D.BETTER_RULE}`;
  const lastText=last?`Letzte Szene: ${last.narration_de} ${(last.dialogue||[]).map(l=>l.speaker+': '+l.de).join(' ')}`:'';
  const decSchema=type==='choice'?'{"type":"choice","prompt_de":"kurze Frage, z. B. Was machst du?","choices":[{"de":"","understood":true,"miss_ar":""}]}':type==='free'?'{"type":"free","prompt_de":"","goal_ar":"","example_de":""}':'null';
  const rule=type==='choice'?`- decision.type "choice": genau 3 kurze Optionen auf Deutsch (Niveau ${L.lv}). Zwei sind sinnvoll und führen in verschiedene Richtungen ("understood": true). Eine wirkt nur dann sinnvoll, wenn man ein bestimmtes Detail im Dialog falsch verstanden hat ("understood": false, "miss_ar": welches Detail missverstanden wurde, auf Arabisch, 1 Satz).`
    :type==='free'?`- decision.type "free": Die Hauptfigur muss selbst etwas sagen (antworten, fragen, erklären, verhandeln oder sich entschuldigen). prompt_de: die Situation als kurze Frage; goal_ar: was sie sagen soll (Arabisch); example_de: eine mögliche Antwort auf Niveau ${L.lv}.`
    :`- Dies ist das ENDE: Schließe die Geschichte befriedigend ab, passend zu ihren Entscheidungen. decision: null, "ending": true, "epilogue_ar": 2–3 Sätze auf Arabisch, wie ihre Entscheidungen die Geschichte geprägt haben.`;
  try{
    const r=await D.ask(`${D.persona()}
Du schreibst eine interaktive Geschichte zum Deutschlernen. Die Hauptfigur ist die lernende Person selbst (${isMale()?'männlich':'weiblich'}, Name: ${D.nameLat()||s.name||'—'}) und wird in der Erzählung mit "du" angesprochen.
Welt: ${s.premise}
Sprachniveau jetzt: ${lvText(s.th)}. ${STYLE[L.i]} Steigere die Sprache innerhalb des Niveaus langsam.
Szene ${n} von ${s.total} – ${arc(n,s.total)}.
${s.summary?'Bisher: '+s.summary:''}
${s.facts.length?'Feste Fakten: '+s.facts.join('; '):''}
${lastText}
${dec}${D.targetRule(D.memTargetWords?D.memTargetWords(2):[])}${D.textRules(L.lv)}${redo?D.redoNote([redo.narration_de,...(redo.dialogue||[]).map(l=>l.speaker+': '+l.de)].join('\n')):''}
Regeln:
- narration_de: 2–4 Sätze Erzählung in der du-Form. dialogue: 2–5 Zeilen von Figuren, die natürlich Deutsch sprechen und die Hauptfigur direkt ansprechen. Namen bleiben konsistent.
- Wichtige Informationen für die Entscheidung (Zeiten, Orte, Zahlen, Bitten, Warnungen) stehen im Dialog, so dass man ihn verstehen muss.
${rule}
- new_words: 2–4 wichtige Wörter der Szene mit arabischer Bedeutung (Nomen mit Artikel).
- translation_ar: Übersetzung von Erzählung und Dialog ins Arabische (für die Hilfe).
- summary_de: aktualisierte Zusammenfassung der ganzen Geschichte (höchstens 80 Wörter). facts: wichtige feste Fakten, höchstens 8.
Gib NUR JSON: {"plan":"",${n===1?'"story_title_de":"kurzer, neugierig machender Titel der ganzen Geschichte",':''}${freeEval?`"eval":{${D.CORR_SCHEMA},"corrected":"","understandable":true,"fits_situation":true,"praise_ar":"","score":0},`:''}"title_de":"","narration_de":"","dialogue":[{"speaker":"","gender":"m|f","role_ar":"","de":""}],"decision":${decSchema},"new_words":[{"de":"","ar":""}],"translation_ar":"","summary_de":"","facts":[""],"ending":false,"epilogue_ar":"","used_words":[]}`,{temp:.6,deep:true});
    if(!r.narration_de&&!(r.dialogue||[]).length)throw new Error('empty');
    if(freeEval&&r.eval){const ev=r.eval;last.eval=ev;const cs=(ev.corrections||[]).filter(c=>c&&c.wrong&&c.right);cs.forEach(c=>D.addMistake(c));const sc=Math.max(0,Math.min(100,+ev.score||0));
      const good=ev.understandable!==false&&ev.fits_situation!==false;s.stats.freeOK+=good?1:0;
      s.th=clampTh(s,s.th+(good&&cs.length===0?.1:good&&cs.length<=2?.04:-.06));
      D.addScore&&D.addScore(last.usedMic?'speak':'write',sc,{lvl:L.lv,story:true});D.memUsage&&D.memUsage(last.free,cs);D.thinkLog&&D.thinkLog(good,last.help,'story')}
    const dc=r.decision&&type!=='end'?r.decision:null;
    if(dc&&dc.type==='choice'){dc.choices=shuffle((dc.choices||[]).filter(c=>c&&c.de)).slice(0,3)}
    const sc={before:{summary:s.summary||'',facts:s.facts||[]},n,type:dc?dc.type:'end',title_de:r.title_de||'',narration_de:r.narration_de||'',dialogue:(r.dialogue||[]).filter(l=>l&&l.de).slice(0,6),decision:dc,new_words:(r.new_words||[]).slice(0,4),translation_ar:r.translation_ar||'',epilogue_ar:r.epilogue_ar||'',picked:null,free:null,help:false,lvl:fmt(s.th)};
    s.summary=r.summary_de||s.summary;s.facts=(r.facts||s.facts).slice(0,8);if(n===1)s.title_de=r.story_title_de||r.title_de||s.worldDe;
    s.scenes.push(sc);if(sc.type==='end')s.done=true;upd(s);render(s,true);
  }catch(e){showError(s,e,()=>nextScene(s,opt))}
}
const clampTh=(s,t)=>Math.max(Math.max(0,s.th0-.7),Math.min(6,Math.min(s.th0+2,t)));
function showLoading(s,n){area.replaceChildren(storyHead(s),h('div',{class:'typing',text:n===1?'أكتب بداية قصتكِ…':'تتابع القصة…'}))}
function showError(s,e,retry){area.replaceChildren(storyHead(s),h('div',{class:'empty',text:D.failMsg(e)}),h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:'حاولي مرة أخرى',onclick:retry||(()=>nextScene(s))}),h('button',{class:'mini',type:'button',text:'← القصص',onclick:home})))}
function openStory(id){const s=all().find(x=>x.id===id);if(!s)return home();vmap.clear();if(!s.scenes.length)return nextScene(s);render(s,false)}

function storyHead(s){
  const d=s.th-s.th0;const trend=Math.abs(d)<.05?'':d>0?' ↑':' ↓';
  return h('div',{class:'sthead'},h('button',{class:'mini',type:'button',text:'← القصص',onclick:home}),
    h('div',{class:'acts',style:'margin:6px 0 0;justify-content:space-between;align-items:baseline'},de('b',s.title_de||s.worldDe),h('span',{class:'badge',title:'مستوى لغة القصة الآن'},h('span',{text:'مستوى القصة '}),h('span',{class:'de',text:fmt(s.th)+trend}))),
    h('div',{class:'bar',style:'margin-top:6px'},h('i',{style:`width:${Math.min(100,s.scenes.length/s.total*100)}%`})));
}
function render(s,fresh){
  curStory=s.id;playing=false;D.stopSpeak&&D.stopSpeak();
  const sc=s.scenes[s.scenes.length-1];
  if(sc.type==='end')D.activityDone&&D.activityDone('stories');else D.activityStart&&D.activityStart('stories','قصة: '+(s.title_de||s.worldDe),()=>{if(!area.querySelector('.scene'))openStory(s.id)});const prev=s.scenes[s.scenes.length-2];
  const listen=s.mode==='listen';
  const text=h('div',{class:'stext'+(listen&&!sc.revealed?' veil':'')},
    sc.title_de?de('h3',sc.title_de,'sttitle'):null,
    sc.narration_de?de('p',sc.narration_de,'narr'):null,
    h('div',{class:'dlg'},(sc.dialogue||[]).map(l=>h('div',{class:'line '+(l.gender==='m'?'m':'f')},h('span',{class:'who'},h('b',{class:'de',text:l.speaker}),l.role_ar?h('small',{text:' · '+l.role_ar}):null),de('div',l.de,'said')))));
  const playBtn=h('button',{class:'btn ghost',type:'button',text:'استمعي للمشهد',onclick:()=>playScene(sc,s.th,playBtn)});
  const tr=h('div');
  const open=sc===s.scenes[s.scenes.length-1]&&((sc.type==='choice'&&sc.picked==null)||(sc.type==='free'&&sc.free==null));
  const redoBtn=open?h('button',{class:'mini',type:'button',text:'النص غير منطقي',title:'اكتب هذا المشهد من جديد بشكل أوضح وأكثر منطقية',onclick:()=>{D.stopSpeak&&D.stopSpeak();nextScene(s,{redo:sc})}}):null;
  const helpBtn=h('button',{class:'mini',type:'button',text:'الترجمة',onclick:()=>{if(!sc.help){sc.help=true;s.stats.help++;upd(s)}tr.replaceChildren(h('div',{class:'bnote',text:sc.translation_ar||'—'}));helpBtn.remove()}});
  const reveal=listen&&!sc.revealed?h('button',{class:'mini',type:'button',text:'أظهري النص',onclick:ev=>{sc.revealed=true;sc.help=true;s.stats.help++;upd(s);text.classList.remove('veil');ev.currentTarget.remove()}}):null;
  const words=(sc.new_words||[]).length?h('div',{class:'chips'},h('span',{class:'why',style:'margin:0',text:'كلمات المشهد:'}),sc.new_words.map(w=>{const saved=S.words.has('w'+D.hid(D.norm(w.de)));return h('button',{class:'chip',type:'button','aria-pressed':String(saved),title:w.ar,onclick:ev=>{if(D.addWord({de:w.de,ar:w.ar})){ev.currentTarget.setAttribute('aria-pressed','true');toast('أُضيفت إلى كلماتي: '+w.de)}}},h('span',{class:'de',text:w.de}),' ',h('small',{text:w.ar}))})):null;
  area.replaceChildren(storyHead(s),
    prev&&prev.eval?evalCard(prev):null,
    h('div',{class:'scene'},text,h('div',{class:'acts'},playBtn,reveal,sc.translation_ar&&!sc.help?helpBtn:null,redoBtn),sc.help&&!listen?h('div',{class:'bnote',text:sc.translation_ar}):null,tr,words),
    decisionArea(s,sc));
  if(fresh&&listen&&!sc.revealed)setTimeout(()=>playScene(sc,s.th,playBtn),300);
  if(fresh)window.scrollTo({top:0});
}
function evalCard(prev){
  const ev=prev.eval;const{card}=D.fixCard(ev,{pron:false});
  return h('details',{class:'evalc',open:''},h('summary',{text:'ردّكِ في المشهد السابق'}),de('p','„'+prev.free+'“','why'),ev.understandable===false?h('p',{class:'ex',text:'لم تفهم الشخصيات ما قصدتِه، لذلك تسأل من جديد.'}):null,card);
}
function decisionArea(s,sc){
  if(sc.type==='end')return endView(s,sc);
  const d=sc.decision;const box=h('div',{class:'decide'});
  if(sc.type==='choice'){
    if(sc.picked!=null)return box;
    const name='ch'+sc.n;
    box.append(de('p',d.prompt_de||'Was machst du?','qt'),
      h('div',{class:'chlist'},d.choices.map((c,k)=>h('label',{class:'choice'},h('input',{type:'radio',name,value:String(k)}),de('span',c.de)))));
    const ok=h('button',{class:'btn',type:'button',text:'هذا قراري',onclick:()=>{
      const sel=box.querySelector('input:checked');if(!sel){toast('اختاري قراراً');return}
      const k=+sel.value,c=d.choices[k];sc.picked=k;s.stats.choices++;const L=lvOf(s.th);
      const understood=c.understood!==false;
      if(!understood)s.stats.traps++;
      s.th=clampTh(s,s.th+(understood?(sc.help?.02:.08):-.12));
      D.addScore&&D.addScore(s.mode==='listen'?'listen':'read',understood?(sc.help?70:100):30,{lvl:L.lv,story:true});D.thinkLog&&D.thinkLog(understood,sc.help,'story');D.act&&D.act(s.mode==='listen'?'listen':'read');
      upd(s);
      if(understood){nextScene(s);return}
      box.replaceChildren(h('div',{class:'fix'},h('h3',{text:'لحظة… يبدو أن شيئاً فاتكِ'}),h('p',{text:c.miss_ar||'اقرئي الحوار مرة أخرى.'}),h('p',{class:'why',text:'لا بأس: القصة ستتابع، وستلاحظ الشخصيات سوء الفهم.'}),
        h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:'تابعي القصة',onclick:()=>nextScene(s)}),sc.translation_ar?h('button',{class:'mini',type:'button',text:'الترجمة',onclick:ev=>ev.currentTarget.replaceWith(h('div',{class:'bnote',text:sc.translation_ar}))}):null)));
    }});
    box.append(h('div',{class:'acts'},ok));
  }else{
    if(sc.free)return box;
    const inp=D.deInput({rows:3,label:'ما تقولينه في القصة'});
    const goal=h('button',{class:'mini',type:'button',text:'ما المطلوب؟',onclick:ev=>{sc.help=true;ev.currentTarget.replaceWith(h('span',{class:'why',style:'margin:0',text:d.goal_ar||''}))}});
    const exB=h('button',{class:'mini',type:'button',text:'مثال',onclick:ev=>{sc.help=true;ev.currentTarget.replaceWith(de('span',d.example_de||'','why'))}});
    const send=h('button',{class:'btn',type:'button',text:'قوليها',onclick:()=>{const t=inp.ta.value.trim();if(t.length<3){toast('اكتبي أو قولي ما تريدين قوله');return}inp.stop&&inp.stop();
      sc.free=t;sc.usedMic=!!inp.usedMic;s.stats.free++;upd(s);D.act&&D.act('write');nextScene(s)}});
    box.append(h('p',{class:'why',style:'margin:0',text:'دوركِ: تكلّمي بنفسكِ'}),de('p',d.prompt_de||'Was sagst du?','qt'),h('div',{class:'acts',style:'margin:0'},goal,exB),inp,h('div',{class:'acts'},send));
  }
  return box;
}
function endView(s,sc){
  const st=s.stats;const und=st.choices?Math.round((st.choices-st.traps)/st.choices*100):null;
  D.gainXP&&!sc.xp&&(D.gainXP(30),sc.xp=true,upd(s));
  return h('div',{class:'decide'},sc.epilogue_ar?h('div',{class:'task-card'},h('h3',{text:'النهاية'}),h('p',{style:'margin:0',text:sc.epilogue_ar})):h('h3',{text:'النهاية'}),
    h('div',{class:'kpis pl-kpis'},
      h('div',{class:'kpi'},h('b',{class:'de',text:`${fmt(s.th0)} → ${fmt(s.th)}`}),h('span',{text:'مستوى لغة القصة'})),
      h('div',{class:'kpi'},h('b',{text:und==null?'—':und+'%'}),h('span',{text:'قرارات بفهم صحيح'})),
      h('div',{class:'kpi'},h('b',{text:st.help}),h('span',{text:'مرات طلب الترجمة'})),
      h('div',{class:'kpi'},h('b',{text:`${st.freeOK}/${st.free}`}),h('span',{text:'ردود فهمتها الشخصيات'}))),
    h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:'جزء جديد من القصة نفسها',onclick:()=>{s.done=false;s.total+=6;upd(s);nextScene(s)}}),h('button',{class:'btn ghost',type:'button',text:'قصة جديدة',onclick:home})));
}
D.storyNew=id=>{D.show('stories');const w=WORLDS.find(x=>x.id===id);if(w)setup(w)};
})();
