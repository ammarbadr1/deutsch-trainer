/* core.js — shared utilities, data, Gemini calls, speech, progress tracking. Exposes window.DT */
(()=>{
'use strict';
/* DOM helpers never render null/false children as text */
for(const P of [Element.prototype,DocumentFragment.prototype])for(const m of ['append','prepend','replaceChildren']){const o=P[m];P[m]=function(...a){return o.apply(this,a.filter(x=>x!=null&&x!==false))}}
const $=s=>document.querySelector(s);
// Arabic text with embedded German: isolate each Latin run so punctuation and lists keep their order.
const AR_RE=/[\u0600-\u06FF]/,LAT_RE=/(?:[(„"«\-]\s*)?[A-Za-zÄÖÜäöüßÉé](?:[A-Za-zÄÖÜäöüßÉé0-9\s,،.;:'’+\/…→←\-–()"“„!?]*[A-Za-zÄÖÜäöüßÉé0-9)…!?"“])?/g,BIDI_TAGS=/^(P|DIV|SPAN|LI|B|STRONG|EM|SMALL|H[1-6]|LABEL|SUMMARY|TD|TH|BUTTON|A|DD|DT|FIGCAPTION|BLOCKQUOTE)$/;
const bidiText=(e,v)=>{const s=v==null?'':String(v);if(!BIDI_TAGS.test(e.tagName)||!AR_RE.test(s)||!/[A-Za-zÄÖÜäöüß]/.test(s)||/(^|\s)de(\s|$)/.test(e.className)){e.textContent=s;return}
  e.textContent='';let i=0;for(const m of s.matchAll(LAT_RE)){let r=m[0];if(r.startsWith('(')&&!r.includes(')')){r=r.slice(1);if(!r.trim())continue}else if(r.endsWith(')')&&!r.includes('(')&&r.length>1)r=r.slice(0,-1);const at=s.indexOf(r,m.index);if(at>i)e.append(s.slice(i,at));let t=r.replace(/\s*،\s*/g,', ');const at2=at+r.length;if(t.length>26&&/^[.،؛:]/.test(s.slice(at2))){t+=s[at2]==='،'?',':s[at2];r+=s[at2]}e.append(Object.assign(document.createElement('bdi'),{dir:'ltr',className:t.length>26?'lt long':'lt',textContent:t}));i=at+r.length}if(i<s.length)e.append(s.slice(i))};
const h=(tag,attrs={},...kids)=>{const e=document.createElement(tag);let tx;for(const[k,v]of Object.entries(attrs||{})){if(k==='class')e.className=v;else if(k==='text')tx=v;else if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else if(v!==false&&v!=null)e.setAttribute(k,v===true?'':v)}if(tx!==undefined)bidiText(e,tx);for(const c of kids.flat()){if(c==null||c===false)continue;e.append(c.nodeType?c:document.createTextNode(String(c)))}return e};
const de=(tag,text,cls='')=>h(tag,{class:('de '+cls).trim(),lang:'de',dir:'ltr',text});
const store={get:(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch{return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
const today=(d=new Date())=>d.toLocaleDateString('sv');
const addDays=(n,from=new Date())=>{const d=new Date(from);d.setDate(d.getDate()+n);return today(d)};
const norm=s=>String(s||'').toLowerCase().replace(/[.,!?;:"'„“»«()\-–]/g,' ').replace(/\s+/g,' ').trim();
const hid=s=>{let x=5381;for(const c of s)x=((x<<5)+x+c.charCodeAt(0))>>>0;return x.toString(36)};
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const pick=a=>a[Math.floor(Math.random()*a.length)];
let toastT;
const NF={jumla:['جملة واحدة','جملتان','جمل','جملة'],yawm:['يوم واحد','يومان','أيام','يوماً'],tamrin:['تمرين واحد','تمرينان','تمارين','تمريناً'],kalima:['كلمة واحدة','كلمتان','كلمات','كلمة'],khata:['خطأ واحد','خطآن','أخطاء','خطأً'],daqiqa:['دقيقة واحدة','دقيقتان','دقائق','دقيقة'],bitaqa:['بطاقة واحدة','بطاقتان','بطاقات','بطاقة'],marra:['مرة واحدة','مرتان','مرات','مرة'],wahda:['وحدة واحدة','وحدتان','وحدات','وحدة'],nuqta:['نقطة واحدة','نقطتان','نقاط','نقطة'],saa:['ساعة واحدة','ساعتان','ساعات','ساعة'],shahr:['شهر واحد','شهران','أشهر','شهراً']};
const n=(x,k)=>{if(window.DT&&window.DT.n&&window.DT.n!==n)return window.DT.n(x,k);const f=NF[k];x=Math.round(x);if(x===1)return f[0];if(x===2)return f[1];const m=x%100;return x+' '+(m>=3&&m<=10?f[2]:f[3])};
const toast=t=>{const e=$('#toast');e.textContent=t;e.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>e.hidden=true,3200)};

/* ---------- content ---------- */
const LEVELS={A1:['A1 — مبتدئة','sehr einfache, kurze Sätze, nur Präsens, häufige Alltagswörter'],A2:['A2 — أساسي','einfache Sätze, Präsens und Perfekt, Alltagswortschatz'],B1:['B1 — متوسط','normale Alltagssprache, auch Nebensätze mit weil/dass/wenn'],B2:['B2 — فوق المتوسط','natürliche Sprache mit Nebensätzen und Redewendungen'],C1:['C1 — متقدّم','komplexe, präzise Sprache, Nominalstil, idiomatische Wendungen, anspruchsvolle Themen'],C2:['C2 — متمكّن','muttersprachnahe, nuancierte Sprache mit feinen Stil- und Registerunterschieden']};
const LV=['A1','A2','B1','B2','C1','C2'];
const TOPICS={
 alltag:['الحياة اليومية والعائلة','Alltag und Familie'],
 einkaufen:['التسوّق','Einkaufen im Supermarkt oder auf dem Markt (du spielst den Verkäufer)'],
 nachbarn:['مع الجيران','Small Talk mit der Nachbarin (du spielst die Nachbarin)'],
 freizeit:['الهوايات ووقت الفراغ','Gespräch über Hobbys, Wochenende und Freizeit'],
 verkehr:['المواصلات والسفر','Mit Bus und Bahn unterwegs, Fahrkarten, Verspätungen (du spielst die Mitarbeiterin am Schalter)'],
 arzt:['عند الطبيب','Beim Arzt: Beschwerden beschreiben (du spielst die Ärztin)'],
 apotheke:['في الصيدلية','In der Apotheke (du spielst die Apothekerin)'],
 termin:['حجز موعد بالهاتف','Termin am Telefon vereinbaren, verschieben oder absagen (du spielst die Praxis)'],
 amt:['في الدائرة الحكومية','Auf dem Amt, z. B. Bürgeramt oder Ausländerbehörde (du spielst die Sachbearbeiterin)'],
 brief:['فهم رسالة رسمية','Einen offiziellen Brief verstehen: beschreibe kurz einen typischen Brief (z. B. vom Jobcenter oder Vermieter) und frage sie, was sie jetzt tun muss'],
 wohnung:['السكن والمؤجّر','Wohnung suchen oder ein Problem mit dem Vermieter klären (du spielst den Vermieter)'],
 kita:['الروضة والمدرسة','Gespräch mit der Erzieherin des Kindes in der Kita (du spielst die Erzieherin)'],
 elternabend:['حديث مع معلّمة الطفل','Elterngespräch in der Schule über die Entwicklung des Kindes (du spielst die Lehrerin)'],
 bewerbung:['مقابلة عمل','Vorstellungsgespräch (du spielst die Personalerin)'],
 arbeit:['في العمل مع الزملاء','Gespräche am Arbeitsplatz mit Kolleginnen und der Chefin'],
 beruf:['حديث مهني في تخصّصي','Fachgespräch im Beruf der Lernerin ({prof}): typische Situationen und Fachwortschatz'],
 anerkennung:['الاعتراف بالشهادات','Beratungsgespräch zur Anerkennung ausländischer Berufsabschlüsse (du spielst die Beraterin)'],
 praesentation:['عرض موضوع (B1)','Sie präsentiert ein Alltagsthema (z. B. Handy im Alltag, Sport, Ernährung) wie in einer B1-Prüfung; du hörst zu und stellst danach Fragen'],
 meinung:['التعبير عن الرأي والنقاش','Diskussion: Meinungen zu einem Alltagsthema austauschen, begründen, zustimmen und widersprechen'],
 uni:['الدراسة والتدريب المهني','Gespräch in der Studienberatung oder über eine Ausbildung (du spielst die Beraterin)'],
 frei:['حديث حرّ','Freies Gespräch über ihre Interessen']
};
const GOALS=[
 {id:'dtz',t:'اجتياز امتحان DTZ',d:'امتحان دورة الاندماج (A2–B1)',topics:['amt','arzt','wohnung','kita'],rel:['citizen','office'],de:'den Deutsch-Test für Zuwanderer (DTZ, A2–B1) bestehen'},
 {id:'cert',t:'شهادة B1 أو B2',d:'Goethe أو telc',topics:['praesentation','meinung','alltag'],rel:['work','study'],de:'ein B1/B2-Zertifikat (Goethe oder telc) bestehen'},
 {id:'citizen',t:'الإقامة الدائمة أو الجنسية',d:'غالباً تحتاج إثبات مستوى لغة: تحقّقي من المطلوب لدى الجهة المختصة',topics:['amt','brief','meinung'],rel:['dtz','cert'],de:'das nötige Sprachniveau für Aufenthalt oder Einbürgerung erreichen'},
 {id:'work',t:'إيجاد عمل',d:'مقابلات العمل والتواصل مع الزملاء',topics:['bewerbung','arbeit','termin'],rel:['prof','cert'],de:'eine Arbeit finden und im Beruf kommunizieren'},
 {id:'prof',t:'العمل في تخصّصي',d:'لغة مهنتكِ والاعتراف بشهادتكِ',topics:['beruf','anerkennung','bewerbung'],rel:['work','cert'],de:'im eigenen Beruf arbeiten (Fachsprache)'},
 {id:'kids',t:'التواصل مع روضة ومدرسة الأطفال',d:'المعلّمة، الاجتماعات، الرسائل',topics:['kita','elternabend','termin'],rel:['daily','office'],de:'mit Kita und Schule der Kinder sprechen'},
 {id:'health',t:'الطبيب والصيدلية',d:'وصف الأعراض وحجز المواعيد',topics:['arzt','apotheke','termin'],rel:['daily','office'],de:'beim Arzt und in der Apotheke zurechtkommen'},
 {id:'office',t:'الدوائر والرسائل الرسمية',d:'Bürgeramt وJobcenter والمؤجّر',topics:['amt','brief','wohnung'],rel:['dtz','health'],de:'Behördengänge und offizielle Briefe verstehen'},
 {id:'daily',t:'الحياة اليومية',d:'التسوّق والجيران والمواصلات',topics:['einkaufen','nachbarn','verkehr'],rel:['social','health'],de:'den Alltag sicher auf Deutsch bewältigen'},
 {id:'social',t:'صداقات وثقة في الكلام',d:'الحديث مع الناس بلا خوف',topics:['freizeit','nachbarn','meinung'],rel:['daily','speak'],de:'Freundschaften schließen und selbstbewusst sprechen'},
 {id:'study',t:'الدراسة أو التدريب المهني',d:'الجامعة أو Ausbildung',topics:['uni','praesentation','meinung'],rel:['cert','work'],de:'studieren oder eine Ausbildung machen'},
 {id:'speak',t:'النطق والطلاقة',d:'نطق أوضح وكلام أكثر انسياباً',topics:['frei','freizeit'],rel:['social','daily'],de:'Aussprache und Sprechfluss verbessern'}
];
const CATS={artikel:'الأدوات der / die / das',kasus:'الحالات Akkusativ / Dativ',verb:'الأفعال والأزمنة',wortstellung:'ترتيب الكلمات',praeposition:'حروف الجر',wortschatz:'المفردات',rechtschreibung:'الإملاء',woertlich:'ترجمة حرفية من العربية',andere:'أخطاء أخرى'};
const SKILLS={speak:'التحدّث',listen:'الاستماع',read:'القراءة',write:'الكتابة'};
const CTX={unit:null,step:null,grammar:''};
const focusText=()=>CTX.grammar?` Grammatischer Schwerpunkt dieser Lerneinheit: ${CTX.grammar}. Baue Fragen und Texte so, dass sie diese Struktur oft hört und selbst benutzen muss.`:'';

/* ---------- state ---------- */
const S={key:store.get('dt_key',''),model:store.get('dt_model_v2',''),liveModel:store.get('dt_livemodel_v1',''),
  profile:store.get('dt_profile_v1',null),prefs:store.get('dt_prefs_v1',{}),
  mistakes:new Map(),words:new Map(),days:store.get('dt_days_v1',{}),scores:store.get('dt_scores_v1',[]),xp:store.get('dt_xp_v1',0)};
for(const m of store.get('dt_mistakes_v1',[]))if(m&&m.id)S.mistakes.set(m.id,{box:0,due:today(),...m});
for(const w of store.get('dt_words_v1',[]))if(w&&w.id)S.words.set(w.id,w);
const savePrefs=p=>{S.prefs={...S.prefs,...p};store.set('dt_prefs_v1',S.prefs)};
const saveProfile=p=>{S.profile=p;store.set('dt_profile_v1',p);emit()};

/* ---------- listeners for re-render ---------- */
const subs=[];const on=f=>subs.push(f);const emit=()=>{for(const f of subs)try{f()}catch(e){console.error(e)}};

/* ---------- mistakes / words ---------- */
const persistM=()=>{store.set('dt_mistakes_v1',[...S.mistakes.values()]);emit()};
const persistW=()=>{store.set('dt_words_v1',[...S.words.values()]);emit()};
function addMistake(c){
  if(!c||!c.wrong||!c.right||norm(c.wrong)===norm(c.right))return null;
  const id='m'+hid(norm(c.wrong)+'>'+norm(c.right)),now=Date.now(),old=S.mistakes.get(id);
  const m=old?{...old,count:(old.count||1)+1,streak:0,mastered:false,box:0,due:today(),last:now}:{id,wrong:String(c.wrong),right:String(c.right),explain:String(c.explain_ar||''),cat:CATS[c.category]?c.category:'andere',count:1,streak:0,mastered:false,box:0,due:today(),created:now,last:now};
  S.mistakes.set(id,m);persistM();return m;
}
const updateMistake=m=>{const o=S.mistakes.get(m.id);if(m.mastered&&!(o&&o.mastered))m={...m,masteredAt:Date.now()};S.mistakes.set(m.id,m);persistM()};
const removeMistake=id=>{S.mistakes.delete(id);persistM()};
/* noun gender from the dictionary's genus, else from the article the word was saved with: 'm'|'f'|'n'|null */
const genderOf=(t,genus)=>({der:'m',die:'f',das:'n'})[String(genus||(String(t||'').match(/^(der|die|das)\s/i)||[])[1]||'').toLowerCase()]||null;
const gcls=(t,genus)=>{const g=genderOf(t,genus);return g?' g-'+g:''};
function addWord(w,kind='w'){
  if(!w||!w.de||!w.ar)return null;const id='w'+hid(norm(w.de));if(S.words.has(id))return null;
  const x={id,de:String(w.de).trim(),ar:String(w.ar).trim(),kind,box:0,due:today(),created:Date.now()};
  if(Array.isArray(w.forms)){const f=[...new Set(w.forms.map(s=>String(s||'').toLowerCase().trim()).filter(s=>s.length>1&&!/\s/.test(s)))].slice(0,20);if(f.length)x.forms=f} // forms she met (sind → sein) for highlighting
  try{const src='src' in w?w.src:(window.DT&&window.DT.wordSource?window.DT.wordSource(x.de):null);if(src)x.src=src}catch(e){console.warn(e)}
  S.words.set(id,x);persistW();gainXP(1);return x;
}
const updateWord=w=>{S.words.set(w.id,w);persistW()};
const removeWord=id=>{S.words.delete(id);persistW()};
/* «حذف» from her words: no question; a notice with «تراجع», the word goes to «الكلمات المحذوفة» (restorable there),
   and a word she looked up does not come back with the daily cards */
const TRASH='dt_deleted_v1';
const trashed=()=>store.get(TRASH,[]);
const restoreWord=keep=>{S.words.set(keep.id,keep);persistW();if(window.DT.dictCards&&window.DT.dictCards.unskip)window.DT.dictCards.unskip(keep.de);
  store.set(TRASH,trashed().filter(x=>x.w.id!==keep.id));emit()};
const deleteWord=(id,after)=>{
  const w=S.words.get(id);if(!w)return false;
  const keep=JSON.parse(JSON.stringify(w));
  if(window.DT.dictCards)window.DT.dictCards.skip(id);else removeWord(id);
  store.set(TRASH,[{w:keep,at:Date.now()},...trashed().filter(x=>x.w.id!==id)].slice(0,300));
  emit();after&&after();
  const e=$('#toast');clearTimeout(toastT);
  e.replaceChildren(document.createTextNode(`🗑️ حُذفت «${w.de}» من كلماتي`),h('button',{class:'mini',type:'button',text:'تراجع',onclick:()=>{
    restoreWord(keep);e.hidden=true;after&&after()}}));
  e.hidden=false;toastT=setTimeout(()=>e.hidden=true,7000);
  return true;
};
const openMistakes=()=>[...S.mistakes.values()].filter(m=>!m.mastered).sort((a,b)=>(b.count-a.count)||(a.streak-b.streak)||(b.last-a.last));

/* ---------- activity, xp, badges ---------- */
function act(field,n=1){
  const k=today();const d=S.days[k]||(S.days[k]={sent:0,good:0,mins:0,cards:0,pron:0,listen:0,read:0,write:0,exam:0,live:0});
  d[field]=(d[field]||0)+n;
  store.set('dt_days_v1',S.days);emit();
}
/* minutes of practice (the daily goal, Ammar 2026-12-21): every 15 s the app is in sight on a learning screen and she
   touched it in the last 90 s, or a video or read-aloud is playing. Calls add their own length (live.js), and
   «اليوم», «تقدّمي» and the settings do not count. Saved quietly: «اليوم» reads it when it is drawn. */
{let lastIn=Date.now();const mark=()=>{lastIn=Date.now()};
  for(const e of['pointerdown','keydown','wheel','touchstart','scroll'])addEventListener(e,mark,{passive:true,capture:true});
  const SKIP=new Set(['v-today','v-progress','v-settings','v-live']);
  setInterval(()=>{if(document.visibilityState!=='visible'||!S.profile)return;
    const sec=document.querySelector('main section[id^="v-"]:not([hidden])');if(!sec||SKIP.has(sec.id))return;
    const busy=window.DT&&window.DT.mediaBusy||(window.speechSynthesis&&speechSynthesis.speaking);
    if(!busy&&Date.now()-lastIn>90000)return;
    const k=today();const d=S.days[k]||(S.days[k]={sent:0,good:0,mins:0,cards:0,pron:0});d.mins=(d.mins||0)+.25;store.set('dt_days_v1',S.days)},15000)}
const addMinutes=m=>{const k=today();const d=S.days[k]||(S.days[k]={sent:0,good:0,mins:0,cards:0,pron:0});d.mins=(d.mins||0)+m;store.set('dt_days_v1',S.days);emit()};
const activeDay=d=>d&&((d.sent||0)+(d.cards||0)+(d.pron||0)+(d.listen||0)+(d.read||0)+(d.write||0)+(d.exam||0)+(d.live||0))>0;
function streak(){let n=0,i=activeDay(S.days[today()])?0:1;while(activeDay(S.days[addDays(-i)])){n++;i++}return n}
function gainXP(n,kind){
  const k=today();const d=S.days[k]||(S.days[k]={sent:0,good:0,mins:0,cards:0,pron:0});
  if(kind==='cards'){const cap=20-(d.xpCards||0);n=Math.max(0,Math.min(n,cap));d.xpCards=(d.xpCards||0)+n}
  n=Math.round(n);if(!n)return 0;S.xp=Math.max(0,S.xp+n);d.xp=(d.xp||0)+n;store.set('dt_xp_v1',S.xp);store.set('dt_days_v1',S.days);return n}
const RANKS=[[0,'مبتدئة'],[100,'متعلّمة نشيطة'],[300,'متحدّثة واثقة'],[700,'محترفة المحادثة'],[1500,'خبيرة الألمانية'],[3000,'أستاذة']];
const rank=()=>{let r=RANKS[0],next=null;for(let i=0;i<RANKS.length;i++){if(S.xp>=RANKS[i][0]){r=RANKS[i];next=RANKS[i+1]||null}}return{name:r[1],from:r[0],next}};
const scoreHooks=[];const onScore=f=>scoreHooks.push(f);
function skillLevel(skill){const p=P();return(p.skillLv&&p.skillLv[skill])||p.level||'A2'}
function adapt(skill){
  if(!S.profile)return null;const lv=skillLevel(skill);const xs=S.scores.filter(s=>s.skill===skill&&s.lvl===lv&&!s.pron).slice(-3);
  if(xs.length<3)return null;const i=LV.indexOf(lv);let to=null;
  if(xs.every(s=>s.score>=85)&&i<LV.length-1)to=LV[i+1];
  else if(xs.every(s=>s.score<45)&&i>0)to=LV[i-1];
  if(!to)return null;
  const p=P();S.profile={...p,skillLv:{...(p.skillLv||{}),[skill]:to}};store.set('dt_profile_v1',S.profile);
  return{skill,from:lv,to,up:LV.indexOf(to)>i};
}
function addScore(skill,score,extra={}){
  score=Math.max(0,Math.min(100,Math.round(score)));
  S.scores.push({skill,score,date:today(),t:Date.now(),lvl:extra.lvl||skillLevel(skill),...extra});if(S.scores.length>800)S.scores=S.scores.slice(-800);store.set('dt_scores_v1',S.scores);
  gainXP(3+Math.round(score/10));
  const a=skill in SKILLS?adapt(skill):null;
  if(a)setTimeout(()=>toast(a.up?`أحسنتِ! رفعنا صعوبة ${SKILLS[skill]} إلى ${a.to}`:`خفّفنا صعوبة ${SKILLS[skill]} إلى ${a.to} حتى تتقدّمي بثقة`),400);
  for(const f of scoreHooks)try{f(skill,score,extra)}catch(e){console.error(e)}
  emit();return a;
}
/* a disputed answer turned out right (or the item itself was faulty): update the score that was just recorded */
function reviseScore(skill,prev,score){
  score=Math.max(0,Math.min(100,Math.round(score)));prev=Math.round(prev);
  for(let i=S.scores.length-1;i>=Math.max(0,S.scores.length-40);i--){const s=S.scores[i];
    if(s.skill!==skill||s.score!==prev||Date.now()-(s.t||0)>12*3600e3)continue;
    s.score=score;s.revised=true;store.set('dt_scores_v1',S.scores);gainXP(Math.round(score/10)-Math.round(prev/10));
    const a=skill in SKILLS?adapt(skill):null;
    if(a)setTimeout(()=>toast(a.up?`أحسنتِ! رفعنا صعوبة ${SKILLS[skill]} إلى ${a.to}`:`خفّفنا صعوبة ${SKILLS[skill]} إلى ${a.to} حتى تتقدّمي بثقة`),400);
    const {skill:_s,score:_sc,...ex}=s;for(const f of scoreHooks)try{f(skill,score,{...ex,revised:true})}catch(e){console.error(e)}
    emit();return true}
  return false;
}
const skillAvg=skill=>{const xs=S.scores.filter(s=>s.skill===skill&&!s.pron).slice(-5);return xs.length?Math.round(xs.reduce((a,b)=>a+b.score,0)/xs.length):null};
const sum=f=>Object.values(S.days).reduce((a,d)=>a+(d[f]||0),0);
const BADGES=[
 ['first','أول جملة',()=>sum('sent')>=1],['s100','100 جملة',()=>sum('sent')>=100],['s500','500 جملة',()=>sum('sent')>=500],
 ['st3','3 أيام متتالية',()=>streak()>=3],['st7','أسبوع كامل',()=>streak()>=7],['st30','شهر كامل',()=>streak()>=30],
 ['m10','10 أخطاء أتقنتِها',()=>[...S.mistakes.values()].filter(m=>m.mastered).length>=10],
 ['w50','50 كلمة',()=>S.words.size>=50],['live','أول مكالمة',()=>sum('live')>=1],
 ['exam','أول امتحان',()=>sum('exam')>=1],['all4','المهارات الأربع',()=>['listen','read','write'].every(k=>sum(k)>=1)&&sum('sent')>=1],
 ['perfect','علامة كاملة',()=>S.scores.some(s=>s.score>=100)],
 ['unit1','أول وحدة',()=>(store.get('dt_path_v1',{units:[]}).units||[]).some(u=>u.complete)||(store.get('dt_units_done_v1',0)>=1)],['unit5','5 وحدات',()=>store.get('dt_units_done_v1',0)>=5],['place','عرفتُ مستواي',()=>S.scores.some(s=>s.skill==='placement')],['chal7','7 تحديات يومية',()=>Object.keys(store.get('dt_claimed_v1',{})).filter(k=>k.startsWith('d:')).length>=7]
];

/* ---------- profile helpers ---------- */
const P=()=>S.profile||{name:'',goals:[],other:'',prof:'',level:'A2',goal:10,needs:[]};
/* the name in two scripts: Arabic for the Arabic interface, Latin letters for German texts and Gemini (no guessed transliteration) */
const hasArabicScript=t=>/[\u0600-\u06FF]/.test(t||'');
const isLatinName=t=>/^[\p{Script=Latin}\s'’.\-]+$/u.test(t||'')&&/\p{L}/u.test(t||'');
const isArabicName=t=>hasArabicScript(t)&&!/[A-Za-z]/.test(t||'');
const nameAr=()=>{const p=P();return hasArabicScript(p.name)?p.name:''};
const nameLat=()=>{const p=P();return p.nameLat||(p.name&&!hasArabicScript(p.name)?p.name:'')};
const nameUI=()=>{const ar=!window.DT||!window.DT.lang||window.DT.lang()==='ar';return(ar?nameAr()||nameLat():nameLat()||nameAr())||P().name||''};
const profGoals=()=>P().goals.map(id=>GOALS.find(g=>g.id===id)).filter(Boolean);
function goalTopics(){const t=[];for(const g of profGoals())for(const x of g.topics)if(!t.includes(x))t.push(x);return t}
const topicText=id=>(TOPICS[id]||TOPICS.frei)[1].replace('{prof}',P().prof||'ihr Beruf');
const personaGeneric=()=>'Die Lernerin hat '+(window.DT&&window.DT.nativeName?window.DT.nativeName():'Arabisch')+' als Muttersprache und lebt in Deutschland. Verwende KEINEN Namen und keine persönlichen Details (der Inhalt wird mit anderen Lernenden geteilt). Arabische Texte richtest du an eine Frau (أنتِ, weibliche Verbformen).';
const personaFor=shared=>shared?personaGeneric():persona();
function persona(){
  const p=P(),g=profGoals().map(x=>x.de);if(p.other)g.push(p.other);
  return `${p.gender==='f'?'Die Lernerin':'Der Lerner (männlich)'} heißt ${nameLat()?nameLat()+' (schreibe den Namen immer genau so)':p.name||'(Name unbekannt)'}, Muttersprache ${window.DT&&window.DT.nativeName?window.DT.nativeName():'Arabisch'}, lebt in Deutschland.${p.prof?` Beruf: ${p.prof}.`:''}${g.length?` Lernziele: ${g.join('; ')}.`:''} ${(p.needs||[]).length?` Besonders üben möchte ${p.gender==='f'?'sie':'er'}: ${(p.needs||[]).join(', ')}.`:''} Sprich ${p.gender==='f'?'sie':'ihn'} ab und zu mit Namen an. Arabische Texte richtest du an ${p.gender==='f'?'eine Frau (أنتِ, weibliche Verbformen und Anrede)':'einen Mann (أنتَ, männliche Verbformen und Anrede)'} in einfachem Hocharabisch.`;
}
function fillLevel(sel,skill){sel.replaceChildren(...Object.entries(LEVELS).map(([v,[t]])=>h('option',{value:v,text:t})));sel.value=skill?skillLevel(skill):(P().level||'A2')}
function fillTopics(sel,{exam=false}={}){
  const mine=goalTopics();sel.replaceChildren();
  if(mine.length)sel.append(h('optgroup',{label:'حسب أهدافكِ'},mine.map(id=>h('option',{value:id,text:TOPICS[id][0]}))));
  sel.append(h('optgroup',{label:'كل المواضيع'},Object.keys(TOPICS).filter(id=>!mine.includes(id)).map(id=>h('option',{value:id,text:TOPICS[id][0]}))));
  if(exam)sel.append(h('optgroup',{label:'امتحان DTZ الشفهي'},EXAM.map(x=>h('option',{value:x.id,text:x.ar}))));
}

/* ---------- DTZ exam parts ---------- */
const EXAM=[
 {id:'dtz1',n:1,ar:'DTZ — الجزء 1: التعريف بالنفس',d:'تتحدّثين عن نفسكِ (الاسم، البلد، السكن، العائلة، العمل، اللغات)، ثم يسألكِ الممتحِن أسئلة إضافية.',mins:3,
  make:()=>({task_ar:'عرّفي بنفسكِ: الاسم، من أين أنتِ، أين تسكنين، عائلتكِ، عملكِ أو دراستكِ، اللغات التي تتكلّمينها.',points:['Name','Herkunft','Wohnort','Familie','Arbeit / Beruf','Sprachen'],
   de:'DTZ Sprechen Teil 1. Teil 1A „Über sich sprechen“: bitte sie, sich vorzustellen (Name, Herkunft, Wohnort, Familie, Arbeit/Beruf, Sprachen). Unterbrich nicht. Teil 1B „Auf Nachfragen reagieren“: stelle danach 2–3 Nachfragen zu dem, was sie gesagt hat.'})},
 {id:'dtz2',n:2,ar:'DTZ — الجزء 2: الحديث عن تجربة',d:'تصفين صورة ثم تتحدّثين عن تجربتكِ مع الموضوع، ثم أسئلة إضافية.',mins:4,
  make:()=>{const x=pick([['عائلة تشتري الخضار والفواكه من سوق أسبوعي','Eine Familie kauft auf dem Wochenmarkt Obst und Gemüse ein','Einkaufen'],['امرأة تجلس في غرفة انتظار عند الطبيب','Eine Frau sitzt im Wartezimmer einer Arztpraxis','Arztbesuch'],['أطفال يلعبون في ملعب والأهل يجلسون على مقعد','Kinder spielen auf einem Spielplatz, die Eltern sitzen auf einer Bank','Freizeit mit Kindern'],['زملاء عمل يتناولون الغداء معاً في المطعم','Kolleginnen und Kollegen machen zusammen Mittagspause in der Kantine','Arbeit'],['امرأة تذهب إلى العمل بالدراجة','Eine Frau fährt mit dem Fahrrad zur Arbeit','Verkehrsmittel'],['أشخاص ينتظرون الحافلة تحت المطر','Leute warten bei Regen an einer Bushaltestelle','öffentliche Verkehrsmittel'],['عائلة تحتفل بعيد ميلاد في البيت','Eine Familie feiert zu Hause einen Geburtstag','Feste feiern']]);
   return{task_ar:'صورتكِ تُظهر: '+x[0]+'. صفي ما ترينه بالألمانية، ثم تحدّثي عن تجربتكِ مع هذا الموضوع.',points:['Was sehen Sie?','Wie ist das bei Ihnen?','Was machen Sie gern / nicht gern?'],
   de:`DTZ Sprechen Teil 2. Teil 2A „Über Erfahrungen sprechen“ mit Bildimpuls. Ihr Foto zeigt: ${x[1]}. Thema: ${x[2]}. Bitte sie zuerst zu sagen, was sie auf dem Foto sieht, und dann über eigene Erfahrungen mit dem Thema zu sprechen. Teil 2B: stelle danach 2–3 Nachfragen.`}}},
 {id:'dtz3',n:3,ar:'DTZ — الجزء 3: التخطيط معاً',d:'تخطّطين مع شريك لشيء مشترك وتتّفقان على التفاصيل.',mins:5,
  make:()=>{const x=pick([['حفلة وداع لزميلة في دورة اللغة','ein Abschiedsfest für eine Kursteilnehmerin'],['رحلة مع دورة اللغة','einen Ausflug mit dem Deutschkurs'],['زيارة زميلة مريضة في المستشفى','einen Besuch bei einer kranken Kollegin im Krankenhaus'],['مساعدة صديقة في الانتقال إلى بيت جديد','einer Freundin beim Umzug helfen'],['حفلة صيفية في روضة الأطفال','ein Sommerfest im Kindergarten']]);
   return{task_ar:'خطّطي مع شريككِ: '+x[0]+'. اقترحي، وتجاوبي مع اقتراحاته، واتّفقا على كل نقطة.',points:['Wann? Wo?','Essen / Getränke?','Was brauchen wir noch?','Wer bezahlt?','Wer macht was?'],
   de:`DTZ Sprechen Teil 3 „Gemeinsam etwas planen“. Du bist ihre Gesprächspartnerin (eine andere Kursteilnehmerin). Aufgabe: ihr plant zusammen ${x[1]}. Leitpunkte: Wann/Wo? Essen/Getränke? Was braucht ihr noch? Wer bezahlt? Wer macht was? Mach eigene Vorschläge, reagiere auf ihre Vorschläge, lehne auch mal freundlich ab und einigt euch.`}}},
 {id:'place',n:0,ar:'تحديد المستوى بالمحادثة',d:'حوار قصير بأسئلة متدرّجة الصعوبة يكمّل اختبار تحديد المستوى.',mins:4,
  make:()=>({task_ar:'أجيبي عن أسئلة المدرّب بقدر ما تستطيعين. الأسئلة تصبح أصعب تدريجياً.',points:[],
   de:'Einstufungsgespräch: Stelle nacheinander 6 Fragen mit steigender Schwierigkeit (A1 → B2), jeweils eine Frage pro Antwort. Passe dich nicht nach unten an.'})}
];

/* ---------- Gemini ---------- */
const API='https://generativelanguage.googleapis.com/v1beta/';
const THINK=[{thinkingLevel:'minimal'},{thinkingLevel:'low'},{thinkingBudget:0},null];
const THINK_DEEP=[{thinkingLevel:'medium'},{thinkingLevel:'low'},{thinkingBudget:2048},null]; // careful checks (exercise review, disputes)
const parseJSON=t=>{const s=String(t);const a=s.search(/[\[{]/),b=Math.max(s.lastIndexOf('}'),s.lastIndexOf(']'));return JSON.parse(s.slice(a,b+1))};
/* what Gemini is doing right now, for the progress indicators (progress.js): stage, attempt, video or not */
const askLive={n:0,stage:'',attempt:0,video:false,since:0};
const askStage=(stage,x={})=>{Object.assign(askLive,{stage},x);try{window.dispatchEvent(new CustomEvent('dt-ask',{detail:{...askLive}}))}catch{}};
async function ask(prompt,o={}){
  askLive.n++;const video=!!(o.parts&&o.parts.some(p=>p&&p.fileData));askStage('send',{attempt:0,video,since:Date.now()});
  try{return await askRun(prompt,o)}finally{askLive.n=Math.max(0,askLive.n-1);if(!askLive.n)askStage('')}
}
async function askRun(prompt,{json=true,temp=.7,parts:extra=null,tools=null,model:mOverride=null,neutral=false,deep=false}={}){
  if(!S.key)throw{code:'no_key'};
  if(!neutral&&(S.profile&&S.profile.gender)!=='f')prompt=prompt.replace(/Lernerin/g,'Lerner').replace(/Teilnehmerin/g,'Teilnehmer')+'\nWICHTIG: Die lernende Person ist ein Mann. Alle arabischen Texte in männlicher Anrede (أنتَ).';
  const UL=window.DT&&window.DT.lang?window.DT.lang():'ar';
  if(UL==='en')prompt+='\nWICHTIG – SPRACHE DER ERKLÄRUNGEN: Die Oberfläche der App ist auf Englisch. Überall, wo oben Arabisch verlangt wird (Erklärungen, Übersetzungen, Bedeutungen, Feedback, Fragen und Optionen, alle Felder mit der Endung _ar), schreibe stattdessen klares, einfaches Englisch. Feldnamen bleiben unverändert. Deutsche Inhalte bleiben deutsch.';
  else if(UL==='de')prompt+=`\nWICHTIG – SPRACHE DER ERKLÄRUNGEN: Die Oberfläche der App ist auf Deutsch (Immersion). Überall, wo oben Arabisch verlangt wird (Erklärungen, Übersetzungen, Bedeutungen, Feedback, Fragen und Optionen, alle Felder mit der Endung _ar), schreibe stattdessen einfaches Deutsch auf Niveau ${(S.profile&&S.profile.level)||'A2'} (kurze Sätze, bekannte Wörter). Statt einer Übersetzung gib eine kurze deutsche Umschreibung oder ein Synonym. Feldnamen bleiben unverändert.`;
  const model0=mOverride||S.model||'gemini-flash-lite-latest';
  /* transient failures (server busy 5xx, empty or cut-off answer, invalid JSON): retry with a pause,
     the last try on another free model; quota and key errors are reported at once */
  const ALT=/lite/.test(model0)?'gemini-flash-latest':'gemini-flash-lite-latest';
  let last;
  for(let attempt=0;attempt<3;attempt++){
    if(attempt){askStage('retry',{attempt:attempt+1});await new Promise(r=>setTimeout(r,attempt===1?1500:4000))}
    try{return await askOnce(prompt,{json,temp,extra,tools,model:attempt===2&&!mOverride?ALT:model0,deep})}
    catch(e){last=e;if(!['busy','empty','bad_json'].includes(e&&e.code))throw e;console.warn('Gemini',e.code,e.status||'',e.message||'',attempt<2?'– retrying':'')}
  }
  throw last;
}
async function askOnce(prompt,{json,temp,extra,tools,model,deep}){
  const known=store.get('dt_think_v1',{});let res,j;const TH=deep?THINK_DEEP:THINK,tk=deep?model+'|deep':model;
  for(let i=known[tk]||0;i<TH.length;i++){
    const gc={temperature:temp,maxOutputTokens:8192};if(json&&!tools)gc.responseMimeType='application/json';if(TH[i])gc.thinkingConfig=TH[i];
    /* a time limit, so a lost answer ends with a message instead of waiting forever: 90 s, 4 min with a video or file */
    const ctl=new AbortController(),lim=(window.DT&&window.DT.askTimeoutMs)||(extra&&extra.some(p=>p&&p.fileData)?240e3:90e3);
    const tid=setTimeout(()=>ctl.abort(),lim);askStage(askLive.stage==='retry'?'retry':'wait');
    try{res=await fetch(API+'models/'+encodeURIComponent(model)+':generateContent?key='+encodeURIComponent(S.key),{method:'POST',signal:ctl.signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({contents:[{role:'user',parts:[{text:prompt},...(extra||[])]}],generationConfig:gc,...(tools?{tools}:{})})})}
    catch(e){clearTimeout(tid);if(ctl.signal.aborted)throw{code:'timeout'};throw{code:'network'}}
    j=await res.json().catch(()=>({}));clearTimeout(tid);askStage('read');
    if(res.status===400&&TH[i]&&/think/i.test((j.error&&j.error.message)||''))continue;
    if(res.ok&&known[tk]!==i){known[tk]=i;store.set('dt_think_v1',known)}
    break;
  }
  if(!res.ok)throw{code:res.status===429?'rate_limited':[400,401,403,404].includes(res.status)?'bad_key':res.status>=500?'busy':'http',status:res.status,message:j.error&&j.error.message};
  const cand=(j.candidates||[])[0]||{},parts=(cand.content||{}).parts||[];
  const text=parts.filter(p=>!p.thought).map(p=>p.text||'').join('');
  if(!text)throw{code:'empty',message:cand.finishReason||(j.promptFeedback&&j.promptFeedback.blockReason)||''};
  if(!json)return text;
  try{return parseJSON(text)}catch{throw{code:'bad_json',message:cand.finishReason||''}}
}
/* translations of example/exercise sentences: faithful, natural, real words only */
const TRANS_RULE=`
Übersetzungen (alle Felder "ar" und "translation_ar"): Übersetze den Sinn genau in klares Hocharabisch (Fusha) – gleiche Zeitform, gleiche Person, gleiche Verneinung, nichts hinzufügen, nichts weglassen. Nur echte, richtig geschriebene arabische Wörter. Natürliche arabische Satzstellung statt Wort für Wort; Personalpronomen (أنا، نحن …) nur, wenn sie betont sind. Lies jede Übersetzung noch einmal und prüfe, ob sie genau zum deutschen Satz passt.`;
/* generated texts (stories, reading, listening, lessons): plan first, everyday words, target words only where they fit */
const textRules=(lvl,{plan=true}={})=>`
Qualität des Textes (sehr wichtig):${plan?`
- Plane zuerst im Feld "plan" (1–3 Sätze, wird nicht gezeigt): Wer? Was will die Person? Welches Problem? Wie wird es logisch gelöst? Der Text folgt genau diesem Plan.
- Logisch und glaubwürdig wie im echten Alltag in Deutschland: Jeder Satz folgt aus dem vorigen, Personen handeln nachvollziehbar, keine plötzlichen Zufälle, keine Widersprüche, nichts Absurdes.`:''}
- Wortschatz: ${/^(B2|C1|C2)/.test(lvl)?`gebräuchliche Wörter, wie sie in Zeitungen, Ämtern und im Alltag auf Niveau ${lvl} wirklich vorkommen. Keine seltenen, literarischen, veralteten, regionalen oder unnötig gehobenen Wörter, keine selbst erfundenen Komposita.`:`nur häufige, alltägliche Wörter, die Lernende bis Niveau ${lvl} kennen oder im Alltag wirklich brauchen. Höchstens 3 Wörter über dem Niveau, und nur, wenn das Thema sie braucht. Keine seltenen, literarischen, veralteten, regionalen oder gehobenen Wörter, keine selbst erfundenen Komposita, keine Redewendungen über dem Niveau.`}
- Natürliches Deutsch, wie Muttersprachler es wirklich sagen.${TRANS_RULE}`;
const targetRule=w=>w&&w.length?`
Wörter, die sie gerade wiederholt: ${w.join(', ')}. Verwende ein Wort NUR, wenn es ganz natürlich zum Thema und zum Niveau passt. Lass unpassende Wörter weg – biege niemals den Text oder die Handlung zurecht, um ein Wort unterzubringen. Lieber kein Wort als ein erzwungenes. Trage die wirklich verwendeten in "used_words" ein.`:'';
const redoNote=prev=>prev?`
WICHTIG: Der vorige Text war für die Lernende unlogisch oder unnatürlich (seltsame Handlung oder seltene Wörter). Schreibe einen NEUEN Text zum selben Thema, der logischer, glaubwürdiger und einfacher ist. Der vorige Text war:
"""${String(prev).slice(0,1500)}"""`:'';
function failMsg(e){
  const c=e&&e.code;
  if(c==='no_key'){if(window.DT&&window.DT.needKey)setTimeout(()=>window.DT.needKey(),0);return'هذه الميزة تحتاج مفتاح Gemini المجاني.'}
  if(c==='rate_limited')return'وصلتِ إلى حدّ الاستخدام المجاني مؤقتاً. انتظري دقيقة ثم حاولي مرة أخرى، وإن تكرّر فحدّ اليوم انتهى ويتجدّد غداً.';
  if(c==='bad_key')return'المفتاح أو النموذج غير صالح. افتحي «الإعدادات» وجرّبي حفظ المفتاح أو اختيار نموذج آخر.'+(e.message?' ('+e.message+')':'');
  if(c==='timeout')return'استغرق Gemini وقتاً أطول من المسموح دون أن يرد، فأوقفتُ الانتظار. حاولي مرة أخرى؛ الفيديوهات والنصوص الطويلة قد تحتاج محاولة ثانية.';
  if(c==='network')return'لا يوجد اتصال بالإنترنت أو تعذّر الوصول إلى Google.';
  if(c==='busy')return'خوادم Gemini مشغولة الآن، وحاولنا 3 مرات. انتظري دقيقة ثم حاولي مرة أخرى.'+(e.status?' ('+e.status+')':'');
  if(c==='empty'||c==='bad_json')return'وصل ردّ ناقص من Gemini 3 مرات. حاولي مرة أخرى، وإن تكرّر فاختاري نموذجاً آخر من «الإعدادات».'+(e.message?' ('+e.message+')':'');
  return'تعذّر الحصول على ردّ الآن. حاولي مرة أخرى.'+(e&&e.message?' ('+String(e.message).slice(0,120)+')':'');
}
const BAD=/(image|tts|audio|live|embed|robotics|computer|native|veo|imagen|learnlm|gemma|aqa)/i;
async function loadModels(){
  const res=await fetch(API+'models?pageSize=300&key='+encodeURIComponent(S.key));
  const j=await res.json().catch(()=>({}));
  if(!res.ok)throw{code:'bad_key',message:j.error&&j.error.message};
  const all=j.models||[];
  const text=all.filter(m=>(m.supportedGenerationMethods||[]).includes('generateContent')&&/gemini/i.test(m.name)&&!BAD.test(m.name));
  const rank=n=>(/flash/i.test(n)?0:4)+(/lite/i.test(n)?0:1)+(/preview|exp/i.test(n)?2:0)+(/latest/i.test(n)?-0.5:0);
  text.sort((a,b)=>rank(a.name)-rank(b.name));
  const live=all.filter(m=>(m.supportedGenerationMethods||[]).includes('bidiGenerateContent'));
  const lrank=n=>(/native-audio/i.test(n)?0:2)+(/flash/i.test(n)?0:1);
  live.sort((a,b)=>lrank(a.name)-lrank(b.name));
  const tts=all.filter(m=>/tts/i.test(m.name)&&(m.supportedGenerationMethods||[]).includes('generateContent')).sort((a,b)=>(/lite/i.test(b.name)?1:0)-(/lite/i.test(a.name)?1:0));
  const strip=n=>n.replace(/^models\//,'');
  return{text:text.map(m=>({id:strip(m.name),label:(m.displayName||strip(m.name))+' — '+strip(m.name)})),live:live.map(m=>({id:strip(m.name),label:(m.displayName||strip(m.name))+' — '+strip(m.name)})),tts:tts.map(m=>strip(m.name))};
}

/* ---------- speech out ---------- */
const speakRate=()=>{const r=+S.prefs.rate;return r>0?r:1}; // «سرعة التحدث» in settings, for every default reading
const deVoices=()=>{try{return speechSynthesis.getVoices().filter(v=>/^de/i.test(v.lang))}catch{return[]}};
/* true when the device lists voices but none is German: it then reads German with another voice (often Arabic) */
const noGermanVoice=()=>new Promise(res=>{try{if(!('speechSynthesis'in window))return res(false);const chk=()=>{const all=speechSynthesis.getVoices();return all.length?!all.some(v=>/^de/i.test(v.lang)):null};
  const r=chk();if(r!==null)return res(r);const t=setTimeout(()=>res(chk()===true),2000);speechSynthesis.addEventListener('voiceschanged',()=>{clearTimeout(t);res(chk()===true)},{once:true})}catch{res(false)}});
const NO_DE_VOICE='جهازكِ لا يملك صوتاً ألمانياً، لذلك يقرأ الألمانية بصوت لغة أخرى. ثبّتي الألمانية من إعدادات الجهاز: الإعدادات ← النظام ← اللغة ← تحويل النص إلى كلام ← محرّك Google ← تثبيت بيانات الصوت ← Deutsch، ثم أعيدي فتح التطبيق.';
/* dialogue voices: each speaker keeps one sound; a male/female German voice when the device has one, otherwise the
   same voice at a lower (man) or higher (woman) pitch, a little apart for two speakers of the same gender */
const MALE_V=/markus|yannick|stefan|hans|conrad|\bmale|mann|männ|daniel|florian|killian|ralf|jonas|bernd|christoph|kasper/i,FEMALE_V=/anna|petra|helena|marlene|katja|vicki|hedda|female|frau|amala|louisa|seraphina|katharina|elke|ingrid|gisela|sabine|google deutsch$/i;
const voiceCast=()=>{const m=new Map();return(name,g)=>{
  const k=String(name||'-');if(k==='-'||k==='')return{voice:'',pitch:1};if(m.has(k))return m.get(k);
  const used=[...m.values()];if(g!=='m'&&g!=='f')g=used.filter(u=>u.g==='f').length>used.filter(u=>u.g==='m').length?'m':'f';
  const vs=deVoices().filter(v=>(g==='m'?MALE_V:FEMALE_V).test(v.name)&&!(g==='m'&&FEMALE_V.test(v.name)));
  const v=vs.find(v=>!used.some(u=>u.voice===v.name))||vs[0]||null;const same=used.filter(u=>u.g===g).length;
  const pitch=Math.round(((v&&!used.some(u=>u.voice===v.name)?1:g==='m'?.72:1.18)+(same?(same%2?-.1:.1):0))*100)/100;
  const r={voice:v?v.name:'',pitch,g};m.set(k,r);return r}};
async function playDialogue(lines,{rate,cast=voiceCast(),gap=350,stop=()=>false}={}){
  for(const l of lines||[]){if(stop())return;const c=cast(l.speaker,l.gender);await speak(l.de,{rate,voice:c.voice,pitch:c.pitch});if(gap)await new Promise(r=>setTimeout(r,gap))}
}
/* ---------- highlight what is being read ----------
   Whenever German is read aloud and the same text is visible on screen, the line being read is highlighted and the
   word being said gets a stronger mark. The text is found on its own (nearest visible German element to the button
   that was pressed), so every «استمعي» button, dialogue and chat reply gets it without changes at the call site.
   Hidden texts (listening before «أظهري النص») and answer options (buttons, .opt) are never marked, so nothing is given away.
   Word positions come from the voice where it reports them (desktop); otherwise (Chrome on Android) they are estimated
   from the speaking rate. Uses the CSS Custom Highlight API, so the text's DOM is untouched. */
const HL=!!(window.CSS&&CSS.highlights&&window.Highlight);
const nz=raw=>{let s='',m=[],sp=true;for(let i=0;i<raw.length;i++){const c=raw[i];if(/\s/.test(c)){if(!sp){s+=' ';m.push(i);sp=true}}else{s+=c.toLowerCase();m.push(i);sp=false}}
  if(s.endsWith(' ')){s=s.slice(0,-1);m.pop()}return{s,m}};
const NO_HL='button,label,select,textarea,input,.opt,.gopt,[role=radio],[role=option],[contenteditable]';
function findSpoken(text){
  const t=nz(text).s;if(!t||!HL)return null;
  const ok=el=>el.isConnected&&el.getClientRects().length&&!el.closest(NO_HL)&&nz(el.textContent).s.includes(t);
  const pick=root=>{let best=null;for(const el of root.querySelectorAll('.de,[lang=de]'))if((!best||el.textContent.length<best.textContent.length)&&ok(el))best=el;return best};
  const a=document.activeElement;
  for(let n=a&&a!==document.body?a.parentElement:null;n&&n!==document.body;n=n.parentElement){const b=pick(n);if(b)return b}
  return pick(document.body);
}
/* maps the spoken text onto the element's text nodes; returns paint(c,len) for a word, or the whole text when c is null */
function spokenMap(el,text){
  const tw=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),nodes=[];let raw='',n;
  while((n=tw.nextNode())){nodes.push([n,raw.length]);raw+=n.nodeValue}
  const E=nz(raw),T=nz(text),k=E.s.indexOf(T.s);if(k<0)return null;
  const at=i=>{for(let j=nodes.length-1;j>=0;j--)if(nodes[j][1]<=i)return[nodes[j][0],i-nodes[j][1]]};
  const range=(a,b)=>{const r=document.createRange(),s=at(E.m[k+a]),e=at(E.m[k+b]);r.setStart(s[0],s[1]);r.setEnd(e[0],e[1]+1);return r};
  const tn=i=>{let j=0;while(j<T.m.length&&T.m[j]<i)j++;return Math.min(j,T.s.length-1)}; // text index → normalised index
  const line=range(0,T.s.length-1);
  return(c,len)=>{try{
    if(c==null){CSS.highlights.set('dt-read',new Highlight(line));CSS.highlights.delete('dt-word');keepInView(line);return}
    if(!len){const w=text.slice(c).match(/^[\p{L}\p{N}'’-]+/u);len=w?w[0].length:1}
    const a=tn(c),b=Math.max(a,tn(c+Math.max(1,len))-(c+len<text.length?1:0));
    let e=b;while(e>a&&T.s[e]===' ')e--;
    const w=range(a,e);CSS.highlights.set('dt-word',new Highlight(w));keepInView(w)}catch{}};
}
/* scrolls (the page, or the chat/sheet box holding the text) so the part being read stays in sight, above the tab bar */
const keepInView=r=>{try{const q=r.getBoundingClientRect();if(!q.height)return;
  for(let n=r.startContainer.parentElement;n&&n!==document.body&&n!==document.documentElement;n=n.parentElement){
    if(!/(auto|scroll)/.test(getComputedStyle(n).overflowY)||n.scrollHeight<=n.clientHeight+2)continue;
    const b=n.getBoundingClientRect();if(q.top<b.top+8||q.bottom>b.bottom-8){n.scrollBy({top:q.top-b.top-b.height/3,behavior:'smooth'});return}break}
  if(q.top<64||q.bottom>innerHeight-90)scrollBy({top:q.top-innerHeight/3,behavior:'smooth'})}catch{}};
let hlRun=0,hlOwn=0;
const hlClear=my=>{if(my===hlRun&&my===hlOwn&&HL){hlOwn=0;try{CSS.highlights.delete('dt-read');CSS.highlights.delete('dt-word')}catch{}}};
/* word starts and lengths, with an estimated time for each, for voices that do not report words */
function wordPlan(text,rate){
  const out=[],re=/[\p{L}\p{N}'’-]+/gu;let m,t=0;const cps=14*(rate||1);
  while((m=re.exec(text))){out.push([t,m.index,m[0].length]);t+=(m[0].length+1)/cps*1000;if(/^[^\p{L}\p{N}]*[.!?…;:]/u.test(text.slice(m.index+m[0].length)))t+=300;else if(text[m.index+m[0].length]===',')t+=150}
  return out;
}
function speak(text,{rate,voice,pitch,onWord,hl=true}={}){
  return new Promise(res=>{
    if(!text||!('speechSynthesis'in window))return res();
    if(hlOwn){if(!onWord&&HL){try{CSS.highlights.delete('dt-read');CSS.highlights.delete('dt-word')}catch{}}hlOwn=0}
    let my=++hlRun,timers=[],real=false;
    const paint=!onWord&&hl?(()=>{const el=findSpoken(text);return el&&spokenMap(el,text)})():null;
    const word=onWord||paint;
    const done=()=>{timers.forEach(clearTimeout);timers=[];if(paint)hlClear(my);res()};
    try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang='de-DE';u.rate=rate||speakRate();u.pitch=pitch||1;
      const vs=deVoices();const v=(voice&&vs.find(x=>x.name===voice))||vs.find(x=>x.name===S.prefs.voice)||vs[0];if(v)u.voice=v;
      if(paint){hlOwn=my;paint(null)}
      if(word){
        u.onboundary=e=>{if(e.name!=='word'||my!==hlRun)return;if(!real){real=true;timers.forEach(clearTimeout);timers=[]}word(e.charIndex,e.charLength||0)};
        u.onstart=()=>{if(real||my!==hlRun)return;for(const[t,c,l]of wordPlan(text,u.rate))timers.push(setTimeout(()=>{if(!real&&my===hlRun)word(c,l)},t+(t?120:0)))};
      }
      u.onend=u.onerror=done;speechSynthesis.speak(u);setTimeout(done,2500+text.length*90)}catch{done()}
  });
}
/* recorded clips (course listening, made by tools/tts-listening.mjs): played instead of the device voice when one matches the text */
let clip=null;
const stopSpeak=()=>{try{speechSynthesis.cancel()}catch{}try{if(clip)clip.pause()}catch{}hlClear(hlRun)};
/* same fingerprint as textKey() in tools/tts-listening.mjs: audio made for an older text is never played */
const textKey=lines=>{let x=0x811c9dc5;const s=(lines||[]).map(l=>`${l.speaker}: ${l.de}`).join('\n');for(let i=0;i<s.length;i++){x^=s.charCodeAt(i);x=Math.imul(x,16777619)>>>0}return x.toString(16)};
let audioMf=null;
const courseAudio=async(id,lines)=>{
  try{audioMf=audioMf||fetch('audio/manifest.json',{cache:'no-cache'}).then(r=>r.ok?r.json():{}).catch(()=>({}));
    const e=(await audioMf)[id];return e&&e.file&&e.text===textKey(lines)?e.file:null}catch{return null}};
/* resolves true when the clip ended or was stopped, false when it could not play (then the caller uses the device voice) */
const playClip=(url,{rate}={})=>new Promise(res=>{
  stopSpeak();const a=new Audio(url);clip=a;a.playbackRate=rate||speakRate();let started=false;
  const end=ok=>{a.onended=a.onpause=a.onerror=null;if(clip===a)clip=null;res(ok)};
  a.onplaying=()=>{started=true};a.onended=()=>end(true);a.onpause=()=>end(true);a.onerror=()=>end(started);
  a.play().catch(()=>end(false))});
const clipRate=v=>{if(clip)clip.playbackRate=v};
/* the speaker icon used for every «listen» button (Ammar, 2026-12-21): the icon replaces the word, the label stays for screen readers */
const SPK='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 9h3l5-4v14l-5-4H4z" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg>';
const spkIcon=()=>{const t=document.createElement('template');t.innerHTML=SPK;return t.content.firstChild};
/* clip ({id,lines}): its recording when there is one, else the device voice */
const sayBtn=(text,label='استمعي',clip)=>h('button',{class:'mini sayico',type:'button','aria-label':label,title:label,onclick:async()=>{
  if(clip){try{const u=await window.DT.courseAudio(clip.id,clip.lines);if(u&&await playClip(u))return}catch{}}
  speak(text)}},spkIcon());

/* ---------- speech in: stays on through pauses until stop() ---------- */
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
function makeListener({onText,onInterim,onState,onDenied}){
  let rec=null,wanted=false,listening=false,base='',endWait=null;
  const lc=t=>t.toLowerCase();
  const join=results=>{let acc='';for(let i=0;i<results.length;i++){const r=results[i];if(!r.isFinal)continue;const t=r[0].transcript.trim();if(!t)continue;if(!acc)acc=t;else if(lc(t).startsWith(lc(acc)))acc=t;else if(!lc(acc).endsWith(lc(t)))acc+=' '+t}return acc};
  const set=v=>{listening=v;onState&&onState(v)};
  function startRec(b){
    base=b;rec=new SR();rec.lang='de-DE';rec.interimResults=true;rec.continuous=true;rec.maxAlternatives=1;
    rec.onstart=()=>set(true);
    rec.onresult=e=>{const fin=join(e.results);let interim='';for(let i=0;i<e.results.length;i++)if(!e.results[i].isFinal)interim+=e.results[i][0].transcript;base&&fin;onText((base+' '+fin).trim(),!!fin);onInterim&&onInterim(interim)};
    rec.onerror=e=>{if(e.error==='not-allowed'||e.error==='service-not-allowed'){wanted=false;onDenied&&onDenied()}};
    rec.onend=()=>{onInterim&&onInterim('');if(wanted){setTimeout(()=>{if(wanted){try{startRec(api.current())}catch{wanted=false;set(false)}}},150);return}set(false);if(endWait){endWait();endWait=null}};
    rec.start();
  }
  const api={
    supported:!!SR,current:()=>'',
    get active(){return wanted||listening},
    start(b=''){if(!SR)return;stopSpeak();wanted=true;try{startRec(b)}catch{wanted=false;set(false)}},
    stop(){if(!rec||(!wanted&&!listening))return Promise.resolve();wanted=false;return new Promise(res=>{endWait=res;try{rec.stop()}catch{res()}setTimeout(()=>{if(endWait){endWait=null;set(false);res()}},1500)})}
  };
  return api;
}

/* ---------- shared renderers ---------- */
function betterBox(list){
  const b=(list||[]).filter(x=>x&&x.suggestion&&norm(x.suggestion)!==norm(x.original));
  if(!b.length)return null;
  const box=h('div',{class:'better'},h('h4',{text:'اقتراح أفضل'}));
  for(const x of b){box.append(de('div',x.suggestion),x.why_ar?h('p',{class:'why',text:x.why_ar,style:'margin:2px 0 4px'}):null,
    h('div',{class:'acts'},sayBtn(x.suggestion),h('button',{class:'mini',type:'button',text:'تدرّبي على نطقها',onclick:()=>DT.pron(x.suggestion)}),
      h('button',{class:'mini',type:'button',text:'أضيفيها للبطاقات',onclick:e=>{addWord({de:x.suggestion,ar:x.why_ar||x.original},'p');e.currentTarget.disabled=true;e.currentTarget.textContent='أُضيفت ✓'}})))}
  return box;
}
function fixCard(r,{pron=true}={}){
  const cs=(r.corrections||[]).filter(c=>c&&c.wrong&&c.right&&norm(c.wrong)!==norm(c.right));
  const bb=betterBox(r.better);
  let card;
  if(!cs.length){card=h('div',{class:'fix good'},h('h3',{text:bb?'جملتكِ صحيحة ✓ ويمكن قولها بشكل أجمل:':'أحسنتِ! جملتكِ صحيحة'}),r.praise_ar?h('p',{class:'why',text:r.praise_ar}):null,bb)}
  else{
    card=h('div',{class:'fix'},h('h3',{text:cs.length===1?'تصحيح واحد':`${cs.length} تصحيحات`}));
    for(const c of cs)card.append(h('div',{class:'pair'},de('del',c.wrong),h('span',{class:'arrow',text:'←'}),de('ins',c.right)),h('p',{class:'why',text:c.explain_ar||''},' ',h('button',{class:'mini',type:'button',text:'اشرحي أكثر',onclick:()=>DT.explainMistake({wrong:c.wrong,right:c.right,explain:c.explain_ar,cat:c.category})})),c.bridge_ar?h('p',{class:'bridge-note'},h('b',{text:'الفرق عن العربية: '}),c.bridge_ar,' ',DT.bridgeCompare?h('button',{class:'mini',type:'button',text:'قارني',onclick:()=>DT.bridgeCompare(c.wrong)}):null):null);
    if(r.corrected)card.append(h('div',{class:'full'},h('div',{class:'why',text:'كرّري الجملة الصحيحة بصوت عالٍ:',style:'margin:0 0 2px'}),de('div',r.corrected),h('div',{class:'acts'},sayBtn(r.corrected),pron?h('button',{class:'mini',type:'button',text:'تدرّبي على النطق',onclick:()=>DT.pron(r.corrected)}):null)));
    if(bb)card.append(bb);
    if(r.praise_ar)card.append(h('p',{class:'why',text:'ما أحسنتِ فيه: '+r.praise_ar,style:'margin:8px 0 0'}));
  }
  return{card,cs};
}
const CORR_SCHEMA=`"corrections":[{"wrong":"fehlerhafter Ausschnitt genau wie geschrieben","right":"derselbe Ausschnitt korrigiert","explain_ar":"ein kurzer Satz auf Arabisch","category":"artikel|kasus|verb|wortstellung|praeposition|wortschatz|rechtschreibung|woertlich|andere","bridge_ar":"nur bei woertlich (wörtlich aus der Muttersprache gedacht: deren Satzstruktur, Lehnübersetzung, Redewendung): warum man das auf Deutsch anders denkt, 1 Satz Arabisch; sonst leer"}],"better":[{"original":"ihr Ausdruck","suggestion":"natürlichere oder bessere Formulierung","why_ar":"warum besser, ein kurzer Satz auf Arabisch"}]`;
const BETTER_RULE=`"better": höchstens 1 Eintrag, NUR wenn ihr Satz (nach Korrektur) verständlich ist, es aber eine deutlich natürlichere, idiomatischere oder höherwertige Formulierung auf ihrem Niveau gibt. Nicht dasselbe wie eine Korrektur. Sonst leeres Array.`;

/* ---------- backup ---------- */
const BACKUP_SKIP=/^dt_(key|gh_v1|txkey_v1|fb_auth_v1|uid_v1|model_v2|livemodel_v1|lastcall_v1|hublast_v1|mistakes_v1|words_v1|days_v1|scores_v1|xp_v1|profile_v1|prefs_v1|backup_)/;
function exportAll(){
  /* «extra»: every other saved state (path, units, lessons from content, stories, dictionary cards …), so a new device gets the whole progress back.
     Secrets and device-only values stay out: the Gemini key, the GitHub token, the library login, chosen models, the last screen. */
  const extra={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(/^dt_/.test(k)&&!BACKUP_SKIP.test(k))extra[k]=localStorage.getItem(k)}
  const data={v:4,profile:S.profile,prefs:S.prefs,mistakes:[...S.mistakes.values()],words:[...S.words.values()],days:S.days,scores:S.scores,xp:S.xp,extra};
  const blob=new Blob([JSON.stringify(data,null,1)],{type:'application/json'});
  const a=h('a',{href:URL.createObjectURL(blob),download:'deutsch-trainer-'+today()+'.json'});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
  store.set('dt_backup_last',Date.now());
}
function importAll(obj){
  let n=0;
  const arr=Array.isArray(obj)?{mistakes:obj}:obj;
  for(const m of arr.mistakes||[])if(m&&m.id&&m.wrong&&m.right){const o=S.mistakes.get(m.id);if(!o||(m.last||0)>(o.last||0)){S.mistakes.set(m.id,{box:0,due:today(),...m});n++}}
  for(const w of arr.words||[])if(w&&w.id&&!S.words.has(w.id)){S.words.set(w.id,w);n++}
  if(arr.days)for(const[k,d]of Object.entries(arr.days)){const o=S.days[k]||{};const x={...o};for(const[f,v]of Object.entries(d))x[f]=Math.max(o[f]||0,v||0);S.days[k]=x}
  if(Array.isArray(arr.scores)){const seen=new Set(S.scores.map(s=>s.t));for(const s of arr.scores)if(!seen.has(s.t))S.scores.push(s);S.scores.sort((a,b)=>a.t-b.t)}
  if(arr.xp>S.xp)S.xp=arr.xp;
  if(arr.profile&&!S.profile)S.profile=arr.profile;
  /* other saved state: only filled in where this device has nothing yet, so an import never overwrites newer progress here */
  let restored=0;if(arr.extra&&typeof arr.extra==='object')for(const[k,v]of Object.entries(arr.extra))if(/^dt_/.test(k)&&!BACKUP_SKIP.test(k)&&typeof v==='string'&&localStorage.getItem(k)==null){try{localStorage.setItem(k,v);restored++}catch{}}
  importAll.restored=restored;
  store.set('dt_mistakes_v1',[...S.mistakes.values()]);store.set('dt_words_v1',[...S.words.values()]);store.set('dt_days_v1',S.days);store.set('dt_scores_v1',S.scores);store.set('dt_xp_v1',S.xp);store.set('dt_profile_v1',S.profile);
  emit();return n;
}

window.DT={spkIcon,n,$,h,de,store,today,addDays,norm,hid,shuffle,pick,toast,LEVELS,LV,CTX,focusText,onScore,skillLevel,TOPICS,GOALS,CATS,SKILLS,EXAM,S,savePrefs,saveProfile,on,emit,
  addMistake,updateMistake,removeMistake,addWord,updateWord,removeWord,deleteWord,restoreWord,trashedWords:trashed,openMistakes,act,addMinutes,streak,gainXP,rank,addScore,reviseScore,genderOf,gcls,skillAvg,sum,BADGES,
  P,profGoals,goalTopics,topicText,persona,personaFor,nameAr,nameLat,nameUI,isLatinName,isArabicName,fillLevel,fillTopics,ask,textRules,targetRule,redoNote,TRANS_RULE,failMsg,loadModels,API,speak,askLive,voiceCast,playDialogue,speakRate,stopSpeak,keepInView,noGermanVoice,NO_DE_VOICE,courseAudio,playClip,clipRate,sayBtn,SR,makeListener,betterBox,fixCard,CORR_SCHEMA,BETTER_RULE,exportAll,importAll,
  pron:()=>{}};
})();
