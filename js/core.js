/* core.js — shared utilities, data, Gemini calls, speech, progress tracking. Exposes window.DT */
(()=>{
'use strict';
/* DOM helpers never render null/false children as text */
for(const P of [Element.prototype,DocumentFragment.prototype])for(const m of ['append','prepend','replaceChildren']){const o=P[m];P[m]=function(...a){return o.apply(this,a.filter(x=>x!=null&&x!==false))}}
const $=s=>document.querySelector(s);
/* optional settings of a pack (docs/engine.md): LANG.rtl (the taught language runs from right to left), LANG.letters (its letters,
   for a character class) and LANG.norm (what does not count when two answers are compared, e.g. vowel signs) */
const RTL=!!LANG.rtl,TL=LANG.letters||'A-Za-zÄÖÜäöüß';
if(RTL)document.documentElement.classList.add('tl-rtl');
if(LANG.font)document.documentElement.style.setProperty('--tlfont',LANG.font);
/* the taught language shares its script with the Arabic interface texts (Arabic), or it does not (Hebrew). Only the first case needs
   care to keep the two apart; isTL: this text is in the taught language, whatever the interface language */
const ARS=RTL&&/[\u0621-\u064A]/.test(TL),TL_RE=new RegExp('['+TL+']');
const isTL=s=>ARS?!/[A-Za-z]/.test(s):TL_RE.test(s)&&!/[A-Za-z\u0621-\u064A]/.test(s);
// Arabic text with embedded German: isolate each Latin run so punctuation and lists keep their order.
const AR_RE=/[\u0600-\u06FF]/,LAT_RE=/(?:[(„"\-]\s*)?[A-Za-zÄÖÜäöüßÉé](?:[A-Za-zÄÖÜäöüßÉé0-9\s,،.;:'’+\/…→←\-–()"“„!?]*[A-Za-zÄÖÜäöüßÉé0-9)…!?"“])?/g,BIDI_TAGS=/^(P|DIV|SPAN|LI|B|STRONG|EM|SMALL|H[1-6]|LABEL|SUMMARY|TD|TH|BUTTON|A|DD|DT|FIGCAPTION|BLOCKQUOTE)$/;
/* explanations in Latin letters with words of a right-to-left language in them: each such run is isolated and never translated */
const RTL_RUN=!RTL||ARS?/[\u0600-\u06FF][\u0600-\u06FF\u200c\u200d]*(?:[ \u0640،]+[\u0600-\u06FF][\u0600-\u06FF\u200c\u200d]*)*/g:new RegExp(`־?[${TL}\u2060]+(?:[ ,־\\-]+[${TL}\u2060]+)*`,'g');
const mostlyLatin=s=>{const l=(s.match(/\p{Script=Latin}/gu)||[]).length;return l>=2&&(l>=(s.match(/[\u0621-\u064A]/g)||[]).length||/^[^\p{L}]*\p{Script=Latin}{2}/u.test(s))};
const rtlRuns=(e,s)=>{e.textContent='';let i=0;for(const m of s.matchAll(RTL_RUN)){if(m.index>i)e.append(s.slice(i,m.index));const b=document.createElement('bdi');b.dir='rtl';b.lang=LANG.code;b.className='tlrun';b.dataset.tl='';b.textContent=m[0];e.append(b);i=m.index+m[0].length}if(i<s.length)e.append(s.slice(i));e._ar={s,nodes:[...e.childNodes]}}; // shown before the interface texts were loaded: i18n.js translates it as a whole
/* an ending written with a hyphen (־ָה) stays in one piece at the end of a line */
const ENDING=/(^|[\s(])(\u05BE[\u05B0-\u05BC]*)(?=[\u05D0-\u05EA])/g;
const bidiText=(e,v)=>{let s=v==null?'':String(v);if(RTL&&!ARS)s=s.replace(ENDING,'$1$2\u2060');if(ARS){if(AR_RE.test(s)&&mostlyLatin(s)&&window.DT&&window.DT.t&&!('noi18n' in e.dataset)&&!/(^|\s)de(\s|$)/.test(e.className))s=window.DT.t(s);if(BIDI_TAGS.test(e.tagName)&&AR_RE.test(s)&&(mostlyLatin(s)||'noi18n' in e.dataset&&/→|=|, /.test(s))&&!/(^|\s)de(\s|$)/.test(e.className))rtlRuns(e,s);else e.textContent=s;return}if(LANG.uiText&&AR_RE.test(s)&&(!window.DT||!window.DT.lang||window.DT.lang()==='ar')&&!/(^|\s)de(\s|$)/.test(e.className))s=LANG.uiText(s,'ar'); // before the text is cut into runs
  if(RTL&&!ARS&&BIDI_TAGS.test(e.tagName)&&!AR_RE.test(s)&&TL_RE.test(s)&&/\p{Script=Latin}/u.test(s)&&!/(^|\s)de(\s|$)/.test(e.className)){rtlRuns(e,s);return}
  if(!BIDI_TAGS.test(e.tagName)||!AR_RE.test(s)||!/[A-Za-zÄÖÜäöüß]/.test(s)||/(^|\s)de(\s|$)/.test(e.className)){e.textContent=s;return}
  e.textContent='';let i=0;for(const m of s.matchAll(LAT_RE)){let r=m[0];if(r.startsWith('(')&&!r.includes(')')){r=r.slice(1);if(!r.trim())continue}else if(r.endsWith(')')&&!r.includes('(')&&r.length>1)r=r.slice(0,-1);const at=s.indexOf(r,m.index);if(at>i)e.append(s.slice(i,at));let t=r.replace(/\s*،\s*/g,', ');const at2=at+r.length;if(t.length>26&&/^[.،؛:]/.test(s.slice(at2))){t+=s[at2]==='،'?',':s[at2];r+=s[at2]}e.append(Object.assign(document.createElement('bdi'),{dir:'ltr',className:t.length>26?'lt long':'lt',textContent:t}));i=at+r.length}if(i<s.length)e.append(s.slice(i));
  e._ar={s,nodes:[...e.childNodes]}}; // the whole sentence, for i18n.js: its runs cannot be translated one by one
const h=(tag,attrs={},...kids)=>{const e=document.createElement(tag);let tx;for(const[k,v]of Object.entries(attrs||{})){if(k==='class')e.className=v;else if(k==='text')tx=v;else if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else if(k==='lang'&&v==='de'&&LANG.code!=='de'&&!('data-noi18n' in attrs)){e.lang=LANG.code;e.dataset.tl=''}else if(RTL&&k==='dir'&&v==='ltr'&&attrs.lang==='de'&&!('data-noi18n' in attrs))e.dir='rtl';else if(v!==false&&v!=null)e.setAttribute(k,v===true?'':v)}if(tx!==undefined)bidiText(e,tx);for(const c of kids.flat()){if(c==null||c===false)continue;e.append(c.nodeType?c:document.createTextNode(String(c)))}return e};
/* text in the language taught. Everywhere in the engine «de» (class, field, lang) means that language, German or not;
   for another language h() writes its real code and marks the element data-tl */
const de=(tag,text,cls='')=>h(tag,{class:('de '+cls).trim(),lang:'de',dir:'ltr',text});
/* every saved key is written «dt_…» in the code; an app with its own store name (LANG.app.store) keeps its data apart,
   because two apps under the same address share localStorage and IndexedDB */
const SK=k=>LANG.app.store==='dt'?k:k.replace(/^dt(?![a-z])/,LANG.app.store);
const store={get:(k,d)=>{try{const v=localStorage.getItem(SK(k));return v==null?d:JSON.parse(v)}catch{return d}},set:(k,v)=>{try{localStorage.setItem(SK(k),JSON.stringify(v))}catch{}}};
const today=(d=new Date())=>d.toLocaleDateString('sv');
const addDays=(n,from=new Date())=>{const d=new Date(from);d.setDate(d.getDate()+n);return today(d)};
const norm=s=>(LANG.norm?LANG.norm(String(s||'')):String(s||'')).toLowerCase().replace(/[.,!?;:"'„“»«()\-–]/g,' ').replace(/\s+/g,' ').trim();
const hid=s=>{let x=5381;for(const c of s)x=((x<<5)+x+c.charCodeAt(0))>>>0;return x.toString(36)};
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const pick=a=>a[Math.floor(Math.random()*a.length)];
let toastT;
const NF={jumla:['جملة واحدة','جملتان','جمل','جملة'],yawm:['يوم واحد','يومان','أيام','يوماً'],tamrin:['تمرين واحد','تمرينان','تمارين','تمريناً'],kalima:['كلمة واحدة','كلمتان','كلمات','كلمة'],khata:['خطأ واحد','خطآن','أخطاء','خطأً'],daqiqa:['دقيقة واحدة','دقيقتان','دقائق','دقيقة'],bitaqa:['بطاقة واحدة','بطاقتان','بطاقات','بطاقة'],marra:['مرة واحدة','مرتان','مرات','مرة'],wahda:['وحدة واحدة','وحدتان','وحدات','وحدة'],nuqta:['نقطة واحدة','نقطتان','نقاط','نقطة'],saa:['ساعة واحدة','ساعتان','ساعات','ساعة'],shahr:['شهر واحد','شهران','أشهر','شهراً']};
const n=(x,k)=>{if(window.DT&&window.DT.n&&window.DT.n!==n)return window.DT.n(x,k);const f=NF[k];x=Math.round(x);if(x===1)return f[0];if(x===2)return f[1];const m=x%100;return x+' '+(m>=3&&m<=10?f[2]:f[3])};
const toast=t=>{const e=$('#toast');e.textContent=t;e.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>e.hidden=true,3200)};

/* ---------- content ---------- */
const LEVELS=LANG.LEVELS;
const LV=['A1','A2','B1','B2','C1','C2'];
const TOPICS=LANG.TOPICS;
const GOALS=LANG.GOALS;
const CATS=LANG.CATS;
const SKILLS={speak:'التحدّث',listen:'الاستماع',read:'القراءة',write:'الكتابة'};
const CTX={unit:null,step:null,grammar:''};
const focusText=()=>CTX.grammar?LANG.P.focus({CTX}):'';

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

/* read the saved progress again: a sync (js/sync.js) or another tab changed it. The Maps keep their identity */
const reloadState=()=>{
  S.profile=store.get('dt_profile_v1',null);S.prefs=store.get('dt_prefs_v1',{});S.days=store.get('dt_days_v1',{});S.scores=store.get('dt_scores_v1',[]);S.xp=store.get('dt_xp_v1',0);
  S.mistakes.clear();for(const m of store.get('dt_mistakes_v1',[]))if(m&&m.id)S.mistakes.set(m.id,{box:0,due:today(),...m});
  S.words.clear();for(const w of store.get('dt_words_v1',[]))if(w&&w.id)S.words.set(w.id,w);
  emit();
};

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
const genderOf=(t,genus)=>LANG.genders[String(genus||(String(t||'').match(LANG.re.articleOneI)||[])[1]||'').toLowerCase()]||null;
const gcls=(t,genus)=>{const g=genderOf(t,genus);return g?' g-'+g:''};
function addWord(w,kind='w'){
  if(!w||!w.de||!w.ar)return null;const id='w'+hid(norm(w.de));if(S.words.has(id))return null;
  const x={id,de:String(w.de).trim(),ar:(window.DT.glossClean?window.DT.glossClean(w.de,w.ar,kind):'')||String(w.ar).trim(),kind,box:0,due:today(),created:Date.now()};
  if(['m','f','n'].includes(w.genus))x.genus=w.genus; // where a dictionary answer names it (js/genus.js)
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
const activeDay=d=>d&&((d.sent||0)+(d.cards||0)+(d.pron||0)+(d.listen||0)+(d.read||0)+(d.write||0)+(d.exam||0)+(d.live||0)+(d.genus||0)+(d.verbs||0))>0;
function streak(){let n=0,i=activeDay(S.days[today()])?0:1;while(activeDay(S.days[addDays(-i)])){n++;i++}return n}
function gainXP(n,kind){
  const k=today();const d=S.days[k]||(S.days[k]={sent:0,good:0,mins:0,cards:0,pron:0});
  if(kind==='cards'){const cap=20-(d.xpCards||0);n=Math.max(0,Math.min(n,cap));d.xpCards=(d.xpCards||0)+n}
  n=Math.round(n);if(!n)return 0;S.xp=Math.max(0,S.xp+n);d.xp=(d.xp||0)+n;store.set('dt_xp_v1',S.xp);store.set('dt_days_v1',S.days);return n}
const RANKS=[[0,'مبتدئة'],[100,'متعلّمة نشيطة'],[300,'متحدّثة واثقة'],[700,'محترفة المحادثة'],[1500,'خبيرة الألمانية'],[3000,'أستاذة']];
const rank=()=>{let r=RANKS[0],next=null;for(let i=0;i<RANKS.length;i++){if(S.xp>=RANKS[i][0]){r=RANKS[i];next=RANKS[i+1]||null}}return{name:r[1],from:r[0],next}};
const scoreHooks=[];const onScore=f=>scoreHooks.push(f);
function skillLevel(skill){const p=P();return(p.skillLv&&p.skillLv[skill])||p.level||'A2'}
/* a mark Gemini gave, or one on content Gemini wrote, never moves a level or a step of the path (Ammar, 2026-12-23; LANG.SHIPPED) */
const aiMark=(skill,s)=>!!LANG.SHIPPED&&(skill==='write'||skill==='speak'||!!(s&&(s.ai||s.story||s.lesson||s.bridge)));
function adapt(skill){
  if(!S.profile||aiMark(skill))return null;const lv=skillLevel(skill);const xs=S.scores.filter(s=>s.skill===skill&&s.lvl===lv&&!s.pron&&!aiMark(skill,s)).slice(-3);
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
  if(a)setTimeout(()=>toast(a.up?`أحسنتِ! نتائجكِ في ${SKILLS[skill]} تناسب الآن ${a.to}`:`يناسبكِ الآن ${a.to} في ${SKILLS[skill]} حتى تتقدّمي بثقة`),400);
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
    if(a)setTimeout(()=>toast(a.up?`أحسنتِ! نتائجكِ في ${SKILLS[skill]} تناسب الآن ${a.to}`:`يناسبكِ الآن ${a.to} في ${SKILLS[skill]} حتى تتقدّمي بثقة`),400);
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
const topicText=id=>(TOPICS[id]||TOPICS.frei)[1].replace('{prof}',P().prof||LANG.P.herJob);
const personaGeneric=()=>LANG.P.personaShared(window.DT&&window.DT.nativeName?window.DT.nativeName():LANG.nativeNames.ar);
const personaFor=shared=>shared?personaGeneric():persona();
/* Arabic changes with the person addressed, as the interface or as the language taught; so may another one (LANG.gendered) */
const needsGender=()=>LANG.code==='ar'||!!LANG.gendered||!window.DT||!window.DT.lang||window.DT.lang()==='ar';
/* 'f', 'm', or '' when the learner was never asked: where it matters, no answer means masculine */
const learnerGender=()=>P().gender||(needsGender()?'m':'');
function persona(){
  const p=P(),g=profGoals().map(x=>x.de);if(p.other)g.push(p.other);
  return LANG.P.persona({p,nameLat,g,sex:learnerGender()});
}
function fillLevel(sel,skill){sel.replaceChildren(...Object.entries(LEVELS).map(([v,[t]])=>h('option',{value:v,text:t})));sel.value=skill?skillLevel(skill):(P().level||'A2')}
function fillTopics(sel,{exam=false}={}){
  const mine=goalTopics();sel.replaceChildren();
  if(mine.length)sel.append(h('optgroup',{label:'حسب أهدافكِ'},mine.map(id=>h('option',{value:id,text:TOPICS[id][0]}))));
  sel.append(h('optgroup',{label:'كل المواضيع'},Object.keys(TOPICS).filter(id=>!mine.includes(id)).map(id=>h('option',{value:id,text:TOPICS[id][0]}))));
  if(exam)sel.append(h('optgroup',{label:'امتحان DTZ الشفهي'},EXAM.map(x=>h('option',{value:x.id,text:x.ar}))));
}

/* ---------- DTZ exam parts ---------- */
const EXAM=LANG.EXAM;

/* ---------- Gemini ---------- */
const API='https://generativelanguage.googleapis.com/v1beta/';
/* Developer tools (?dev) only: more keys besides the learner's own. A key that answers 429 is left alone for that model until its
   limit is over, and the next one is asked. Without ?dev, or with one key, every request goes out with S.key as before. */
const keyOutAt=new Map(); // key|model → time from which it may be asked again
const keyList=()=>store.get('dt_dev_v1',0)?[...new Set([S.key,...store.get('dt_keys_v1',[])])].filter(Boolean):[S.key];
const keyOutTill=(k,model='')=>{const t=keyOutAt.get(k+'|'+model)||0;return t>Date.now()?t:0};
const keyOutAny=k=>Math.max(0,...[...keyOutAt].filter(([x,t])=>x.startsWith(k+'|')&&t>Date.now()).map(x=>x[1]));
const nextDayPT=()=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'America/Los_Angeles',hourCycle:'h23',hour:'2-digit',minute:'2-digit',second:'2-digit'}).formatToParts(new Date()).map(x=>[x.type,+x.value]));return Date.now()+(86400-p.hour*3600-p.minute*60-p.second)*1e3}; // daily limits start again at midnight Pacific time
/* time left until t in hours and minutes, as said after «بعد» (Ammar, 2026-12-25: not «midnight in California») */
const timeLeft=t=>{const m=Math.max(1,Math.ceil((t-Date.now())/6e4)),H=Math.floor(m/60),M=m%60,L=window.DT&&window.DT.lang?window.DT.lang():'ar';
  if(L!=='ar')return[H?H+' h':'',M?M+' min':''].filter(Boolean).join(' ');
  const say=(n,one,two,few,many)=>n===1?one:n===2?two:n+' '+(n<=10?few:many);
  return[H?say(H,'ساعة','ساعتين','ساعات','ساعة'):'',M?say(M,'دقيقة','دقيقتين','دقائق','دقيقة'):''].filter(Boolean).join(' و')};
const keyOut=(k,model,body='')=>{const wait=+((String(body).match(/"retryDelay":\s*"(\d+)/)||[])[1]||60);
  keyOutAt.set(k+'|'+(model||''),/per.?day|daily|limit:\s*0\b/i.test(body)?nextDayPT():Date.now()+(wait+1)*1e3);window.dispatchEvent(new CustomEvent('dt-keys'))};
/* the keys to try for a model, in their order; when all have reached their limit, the one that is free again first */
const keysFor=(model='')=>{const all=keyList(),free=all.filter(k=>!keyOutTill(k,model));return free.length?free:[...all].sort((a,b)=>keyOutTill(a,model)-keyOutTill(b,model)).slice(0,1)};
const keyFree=model=>keyList().some(k=>!keyOutTill(k,model));
let keyLast='';
const keyUsed=k=>{const all=keyList();if((keyLast||S.key)!==k&&all.length>1&&all.includes(k))toast(`المفتاح المستخدم الآن: ${all.indexOf(k)+1} من ${all.length}`);keyLast=k};
/* a file uploaded to Google can be read only with the key that uploaded it */
const fileKey=new Map();
async function gfetch(path,init,{model='',key=''}={}){
  const send=k=>fetch(API+path+(path.includes('?')?'&':'?')+'key='+encodeURIComponent(k),init);
  if(key||keyList().length<2)return send(key||S.key);
  let best=null,till=Infinity;
  for(const k of keysFor(model)){
    const res=await send(k);
    if(res.status===429){keyOut(k,model,await res.clone().text().catch(()=>''));const t=keyOutTill(k,model);if(t<till){till=t;best=res}continue}
    if(k!==S.key&&(res.status===401||res.status===403||res.status===400&&/API.?key/i.test(await res.clone().text().catch(()=>'')))){best=best||res;continue} // an extra key that no longer works
    if(res.ok)keyUsed(k);return res;
  }
  return best;
}
const THINK=[{thinkingLevel:'minimal'},{thinkingLevel:'low'},{thinkingBudget:0},null];
const THINK_DEEP=[{thinkingLevel:'medium'},{thinkingLevel:'low'},{thinkingBudget:2048},null]; // careful checks (exercise review, disputes)
const parseJSON=t=>{const s=String(t);const a=s.search(/[\[{]/),b=Math.max(s.lastIndexOf('}'),s.lastIndexOf(']'));return JSON.parse(s.slice(a,b+1))};
/* what Gemini is doing right now, for the progress indicators (progress.js): stage, attempt, video or not */
const askLive={n:0,stage:'',attempt:0,video:false,since:0};
/* «إلغاء» on a waiting screen (progress.js, report mxxxdvng): every request in flight is aborted and no retry follows */
const askCtl=new Set();let askGen=0;
const askCancel=()=>{askGen++;for(const c of askCtl){c.cancelled=true;try{c.abort()}catch{}}askCtl.clear()};
const askStage=(stage,x={})=>{Object.assign(askLive,{stage},x);try{window.dispatchEvent(new CustomEvent('dt-ask',{detail:{...askLive}}))}catch{}};
async function ask(prompt,o={}){
  askLive.n++;const video=!!(o.parts&&o.parts.some(p=>p&&p.fileData));askStage('send',{attempt:0,video,since:Date.now()});
  try{const r=await askRun(prompt,o);window.DT.trk('ai_ok');return r}finally{askLive.n=Math.max(0,askLive.n-1);if(!askLive.n)askStage('')}
}
async function askRun(prompt,{json=true,temp=.7,parts:extra=null,tools=null,model:mOverride=null,neutral=false,plain=false,deep=false}={}){ // plain: the prompt says itself which language to write in
  if(!S.key)throw{code:'no_key'};
  if(!neutral&&learnerGender()!=='f')prompt=learnerGender()==='m'?LANG.P.maleLearner(prompt):LANG.P.anyLearner(prompt);
  const UL=window.DT&&window.DT.lang?window.DT.lang():'ar';
  if(plain);else if(UL==='en')prompt+=LANG.P.uiEnglish;
  else if(UL==='de')prompt+=LANG.P.uiTarget({S});
  const model0=mOverride||S.model||'gemini-flash-lite-latest';
  /* transient failures (server busy 5xx, empty or cut-off answer, invalid JSON): retry with a pause,
     the last try on another free model; quota and key errors are reported at once */
  const ALT=/lite/.test(model0)?'gemini-flash-latest':'gemini-flash-lite-latest';
  let last;const gen=askGen;
  for(let attempt=0;attempt<3;attempt++){
    if(attempt){askStage('retry',{attempt:attempt+1});await new Promise(r=>setTimeout(r,attempt===1?1500:4000))}
    if(gen!==askGen)throw{code:'cancelled'};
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
    const tid=setTimeout(()=>ctl.abort(),lim);askStage(askLive.stage==='retry'?'retry':'wait');askCtl.add(ctl);
    try{res=await gfetch('models/'+encodeURIComponent(model)+':generateContent',{method:'POST',signal:ctl.signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({contents:[{role:'user',parts:[{text:prompt},...(extra||[])]}],generationConfig:gc,...(tools?{tools}:{})})},{model,key:(extra||[]).map(p=>p&&p.fileData&&fileKey.get(p.fileData.fileUri)).find(Boolean)||''})}
    catch(e){clearTimeout(tid);askCtl.delete(ctl);if(ctl.cancelled)throw{code:'cancelled'};if(ctl.signal.aborted)throw{code:'timeout'};throw{code:'network'}}
    askCtl.delete(ctl);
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
const TRANS_RULE=LANG.TRANS_RULE;
/* generated texts (stories, reading, listening, lessons): plan first, everyday words, target words only where they fit */
const textRules=(lvl,{plan=true}={})=>LANG.P.textRules({plan,lvl});
const targetRule=w=>w&&w.length?LANG.P.targetWords({w}):'';
const redoNote=prev=>prev?LANG.P.redoNote({prev}):'';
function failMsg(e){
  const c=e&&e.code;if(c==='cancelled')return'أُلغي الطلب.';if(c!=='no_key')window.DT.track?.fail(e);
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
  let res;try{res=await fetch(API+'models?pageSize=300&key='+encodeURIComponent(S.key))}catch{throw{code:'network'}}
  const j=await res.json().catch(()=>({}));
  if(!res.ok)throw{code:res.status===429?'rate_limited':res.status>=500?'busy':'bad_key',status:res.status,message:j.error&&j.error.message};
  const all=j.models||[];
  const text=all.filter(m=>(m.supportedGenerationMethods||[]).includes('generateContent')&&/gemini/i.test(m.name)&&!BAD.test(m.name));
  const rank=n=>(/flash/i.test(n)?0:4)+(/lite/i.test(n)?0:1)+(/preview|exp/i.test(n)?2:0)+(/latest/i.test(n)?-0.5:0);
  text.sort((a,b)=>rank(a.name)-rank(b.name));
  const live=all.filter(m=>(m.supportedGenerationMethods||[]).includes('bidiGenerateContent'));
  const lrank=n=>(/native-audio/i.test(n)?0:2)+(/flash/i.test(n)?0:1);
  live.sort((a,b)=>lrank(a.name)-lrank(b.name));
  const strip=n=>n.replace(/^models\//,'');
  return{text:text.map(m=>({id:strip(m.name),label:(m.displayName||strip(m.name))+' — '+strip(m.name)})),live:live.map(m=>({id:strip(m.name),label:(m.displayName||strip(m.name))+' — '+strip(m.name)}))};
}

/* ---------- speech out ---------- */
const speakRate=()=>{const r=+S.prefs.rate;return r>0?r:1}; // «سرعة التحدث» in settings, for every default reading
/* the best voice first: a natural one before a plain one, the small «compact» and eSpeak ones last. Voices that need the internet
   count for nothing without it. The device's own order decides between equals */
const voiceRank=v=>/compact|espeak/i.test(v.name)?0:v.localService===false&&navigator.onLine===false?0:/natural|neural|premium|enhanced|erweitert|online|network|wavenet/i.test(v.name)?3:/google|siri/i.test(v.name)?2:1;
const deVoices=()=>{try{return speechSynthesis.getVoices().filter(v=>LANG.voiceRe.test(v.lang)).map((v,i)=>[v,voiceRank(v),i]).sort((a,b)=>b[1]-a[1]||a[2]-b[2]).map(x=>x[0])}catch{return[]}};
/* true when the device lists voices but none is German: it then reads German with another voice (often Arabic) */
const noGermanVoice=()=>new Promise(res=>{try{if(!('speechSynthesis'in window))return res(false);const chk=()=>{const all=speechSynthesis.getVoices();return all.length?!all.some(v=>LANG.voiceRe.test(v.lang)):null};
  const r=chk();if(r!==null)return res(r);const t=setTimeout(()=>res(chk()===true),2000);speechSynthesis.addEventListener('voiceschanged',()=>{clearTimeout(t);res(chk()===true)},{once:true})}catch{res(false)}});
const NO_DE_VOICE=LANG.NO_DE_VOICE;
/* dialogue voices: each speaker keeps one sound; a male/female German voice when the device has one, otherwise the
   same voice a little lower (man) or higher (woman), because a strong change sounds like a machine (Ammar, 2026-12-23), a little apart for two speakers of the same gender */
const MALE_V=LANG.MALE_V,FEMALE_V=LANG.FEMALE_V;
const voiceCast=()=>{const m=new Map();return(name,g)=>{
  const k=String(name||'-');if(k==='-'||k==='')return{voice:'',pitch:1};if(m.has(k))return m.get(k);
  const used=[...m.values()];if(g!=='m'&&g!=='f')g=used.filter(u=>u.g==='f').length>used.filter(u=>u.g==='m').length?'m':'f';
  const vs=deVoices().filter(v=>(g==='m'?MALE_V:FEMALE_V).test(v.name)&&!(g==='m'&&FEMALE_V.test(v.name)));
  const v=vs.find(v=>!used.some(u=>u.voice===v.name))||vs[0]||null;const same=used.filter(u=>u.g===g).length;
  const pitch=Math.round(((v&&!used.some(u=>u.voice===v.name)?1:g==='m'?.88:1.08)+(same?(same%2?-.05:.05):0))*100)/100;
  const r={voice:v?v.name:'',pitch,g};m.set(k,r);return r}};
async function playDialogue(lines,{rate,cast=voiceCast(),gap=350,stop=()=>false}={}){
  const here=stillHere();
  for(const l of lines||[]){if(stop()||!here())return;const c=cast(l.speaker,l.gender);await speak(l.de,{rate,voice:c.voice,pitch:c.pitch});if(gap)await new Promise(r=>setTimeout(r,gap))}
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
  const ok=el=>el.isConnected&&el.getClientRects().length&&!el.closest(NO_HL)&&nz(plainText(el)).s.includes(t);
  const pick=root=>{let best=null;for(const el of root.querySelectorAll('.de,[lang=de],[data-tl]'))if((!best||el.textContent.length<best.textContent.length)&&ok(el))best=el;return best};
  const a=document.activeElement;
  for(let n=a&&a!==document.body?a.parentElement:null;n&&n!==document.body;n=n.parentElement){const b=pick(n);if(b)return b}
  return pick(document.body);
}
/* the text of an element without the translations shown inside it (js/paratr.js) */
const textWalk=el=>document.createTreeWalker(el,NodeFilter.SHOW_TEXT,n=>n.parentElement&&n.parentElement.closest('.ptr')?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT);
const plainText=el=>{const tw=textWalk(el);let n,s='';while((n=tw.nextNode()))s+=n.nodeValue;return s};
/* maps the spoken text onto the element's text nodes; returns paint(c,len) for a word, or the whole text when c is null */
function spokenMap(el,text){
  const tw=textWalk(el),nodes=[];let raw='',n;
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
/* the page follows the text being read (report my1au491): not when Settings say so (pref follow), and not once she moves the
   page herself while it is read: then it stays where she put it until she presses a listen or read button again */
let followHeld=false,followT=0;
const heldByHand=()=>{if(performance.now()-followT<1500)followHeld=true};
for(const t of['wheel','touchmove'])addEventListener(t,heldByHand,{passive:true,capture:true});
addEventListener('keydown',e=>{if(/^(PageUp|PageDown|ArrowUp|ArrowDown|Home|End| )$/.test(e.key)&&!e.target.closest('input,textarea,select'))heldByHand()},true);
addEventListener('click',e=>{if(e.target.closest&&e.target.closest('.sayico,.spk,.readbar,.rb,[data-say],.sayBtn'))followHeld=false},true);
const keepInView=r=>{followT=performance.now();if(followHeld||S.prefs.follow===false)return;try{const q=r.getBoundingClientRect();if(!q.height)return;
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
/* how the voice gets the text: a pack can change it (Arabic: a single word ends without its case vowel) */
const spoken=t=>LANG.spoken?LANG.spoken(t):t;
/* the voice reports places in the text it got; back to the place in the text on the screen (same words, other endings) */
const spokenAt=(said,text)=>{if(said===text)return c=>c;const at=s=>[...s.matchAll(/\S+/g)].map(m=>m.index),a=at(said),b=at(text);
  return c=>{let k=a.length-1;while(k>0&&a[k]>c)k--;return b[k]==null?c:b[k]+Math.max(0,c-a[k])}};
function speak(text,{rate,voice,pitch,onWord,hl=true,raw=false}={}){ // raw: exactly as written, e.g. a syllable
  return new Promise(res=>{
    if(!text||!('speechSynthesis'in window))return res();
    if(hlOwn){if(!onWord&&HL){try{CSS.highlights.delete('dt-read');CSS.highlights.delete('dt-word')}catch{}}hlOwn=0}
    let my=++hlRun,timers=[],real=false;
    const paint=!onWord&&hl?(()=>{const el=findSpoken(text);return el&&spokenMap(el,text)})():null;
    const word=onWord||paint;
    const done=()=>{timers.forEach(clearTimeout);timers=[];if(paint)hlClear(my);res()};
    try{speechSynthesis.cancel();const said=raw?text:spoken(text),at=spokenAt(said,text),u=new SpeechSynthesisUtterance(said);u.lang=LANG.bcp;u.rate=rate||speakRate();u.pitch=pitch||1;
      const vs=deVoices();const v=(voice&&vs.find(x=>x.name===voice))||vs.find(x=>x.name===S.prefs.voice)||vs[0];if(v)u.voice=v;
      if(paint){hlOwn=my;paint(null)}
      if(word){
        u.onboundary=e=>{if(e.name!=='word'||my!==hlRun)return;if(!real){real=true;timers.forEach(clearTimeout);timers=[]}word(at(e.charIndex),e.charLength||0)};
        u.onstart=()=>{if(real||my!==hlRun)return;for(const[t,c,l]of wordPlan(text,u.rate))timers.push(setTimeout(()=>{if(!real&&my===hlRun)word(c,l)},t+(t?120:0)))};
      }
      u.onend=u.onerror=done;speechSynthesis.speak(u);setTimeout(done,2500+text.length*90)}catch{done()}
  });
}
/* recorded clips (course listening, made by tools/tts-listening.mjs): played instead of the device voice when one matches the text */
let clip=null;
const stopSpeak=()=>{try{speechSynthesis.cancel()}catch{}try{if(clip){clip.pause();if(clip.drop)clip.drop()}}catch{}hlClear(hlRun)};
/* she leaves a screen: nothing it played goes on behind the next one (Ammar, 2026-12-22). Called by show() and by «رجوع».
   A player of its own listens to «dt:quiet»; a sequence takes stillHere() at its start and ends when it turns false */
let left=0;
const quiet=()=>{left++;stopSpeak();window.dispatchEvent(new Event('dt:quiet'))};
const stillHere=()=>{const n=left;return()=>n===left};
/* same fingerprint as textKey() in tools/tts-listening.mjs: audio made for an older text is never played */
const textKey=lines=>{let x=0x811c9dc5;const s=(lines||[]).map(l=>`${l.speaker}: ${l.de}`).join('\n');for(let i=0;i<s.length;i++){x^=s.charCodeAt(i);x=Math.imul(x,16777619)>>>0}return x.toString(16)};
let audioMf=null;
const courseAudio=async(id,lines)=>{
  /* without internet: the manifest kept with the downloaded recordings (js/offline.js) */
  try{audioMf=audioMf||fetch('audio/manifest.json',{cache:'no-cache'}).then(r=>r.ok?r.json():{}).then(m=>{if(DT.offSite)DT.offSite(m);return m}).catch(async()=>{const m=DT.offManifest&&await DT.offManifest();if(!m)audioMf=null;return m||{}});
    const e=(await audioMf)[id];return e&&e.file&&e.text===textKey(lines)?e.file:null}catch{return null}};
/* resolves true when the clip ended or was stopped, false when it could not play (then the caller uses the device voice) */
const playClip=(url,{rate}={})=>new Promise(res=>{
  stopSpeak();const kept=window.DT.offClip&&window.DT.offClip(url),a=kept?new Audio():new Audio(url);let own='';clip=a;a.playbackRate=rate||speakRate();let started=false;
  /* dt:clip tells feedback.js which recording is heard, for «تسجيل سيئ؟» */
  const tell=on=>dispatchEvent(new CustomEvent('dt:clip',{detail:{id:a,url,on,done:a.ended,rate:a.playbackRate}}));
  const end=ok=>{a.onended=a.onpause=a.onerror=a.onplaying=null;a.drop=null;if(clip===a)clip=null;if(own)URL.revokeObjectURL(own);if(started)tell(false);res(ok)};
  a.onplaying=()=>{if(!started){started=true;tell(true)}};a.onended=()=>end(true);a.onpause=()=>end(true);a.onerror=()=>end(started);
  const go=()=>a.play().catch(()=>end(false));if(!kept)return go();
  /* a downloaded recording: stopped while it is being fetched from the device, it must not start afterwards */
  let gone=false;a.drop=()=>{gone=true;end(true)};
  kept.then(u=>{if(gone){if(u)URL.revokeObjectURL(u);return}a.drop=null;own=u||'';const r=a.playbackRate;a.src=u||url;a.playbackRate=r;go()})});
const clipRate=v=>{if(clip)clip.playbackRate=v};
/* the speaker icon used for every «listen» button (Ammar, 2026-12-21): the icon replaces the word, the label stays for screen readers */
const SPK='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 9h3l5-4v14l-5-4H4z" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg>';
const spkIcon=()=>{const t=document.createElement('template');t.innerHTML=SPK;return t.content.firstChild};
/* clip ({id,lines}): its recording when there is one, else the device voice */
const sayBtn=(text,label='استمعي',clip)=>h('button',{class:'mini sayico',type:'button','aria-label':label,title:label,onclick:async()=>{
  const here=stillHere();
  if(clip){try{const u=await window.DT.courseAudio(clip.id,clip.lines);if(!here()||u&&await playClip(u)||!here())return}catch{}}
  speak(text)}},spkIcon());

/* ---------- speech in: stays on through pauses until stop() ---------- */
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
function makeListener({onText,onInterim,onState,onDenied,lang}){ // lang: another language than the taught one (e.g. a report in Arabic)
  let rec=null,wanted=false,listening=false,base='',endWait=null;
  const lc=t=>t.toLowerCase();
  const join=results=>{let acc='';for(let i=0;i<results.length;i++){const r=results[i];if(!r.isFinal)continue;const t=r[0].transcript.trim();if(!t)continue;if(!acc)acc=t;else if(lc(t).startsWith(lc(acc)))acc=t;else if(!lc(acc).endsWith(lc(t)))acc+=' '+t}return acc};
  const set=v=>{listening=v;onState&&onState(v)};
  function startRec(b){
    base=b;rec=new SR();rec.lang=lang||LANG.bcp;rec.interimResults=true;rec.continuous=true;rec.maxAlternatives=1;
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
      h('button',{class:'mini',type:'button',text:'أضيفيها للبطاقات',onclick:e=>{addWord({de:x.suggestion,ar:x.ar||x.why_ar||x.original},'p');e.currentTarget.disabled=true;e.currentTarget.textContent='أُضيفت ✓'}})))}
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
const CORR_SCHEMA=LANG.CORR_SCHEMA;
const BETTER_RULE=LANG.BETTER_RULE;

/* ---------- backup ---------- */
const BACKUP_SKIP=/^dt_(key|gh_v1|txkey_v1|fb_auth_v1|uid_v1|model_v2|livemodel_v1|lastcall_v1|hublast_v1|mistakes_v1|words_v1|days_v1|scores_v1|xp_v1|profile_v1|prefs_v1|backup_|trk_)/;
function exportAll(){
  /* «extra»: every other saved state (path, units, lessons from content, stories, dictionary cards …), so a new device gets the whole progress back.
     Secrets and device-only values stay out: the Gemini key, the GitHub token, the library login, chosen models, the last screen. */
  const extra={};for(let i=0;i<localStorage.length;i++){const own=SK('dt_'),k0=localStorage.key(i);if(!k0.startsWith(own))continue;const k='dt_'+k0.slice(own.length);if(!BACKUP_SKIP.test(k))extra[k]=localStorage.getItem(k0)}
  const data={v:4,app:LANG.code,profile:S.profile,prefs:S.prefs,mistakes:[...S.mistakes.values()],words:[...S.words.values()],days:S.days,scores:S.scores,xp:S.xp,extra};
  const blob=new Blob([JSON.stringify(data,null,1)],{type:'application/json'});
  const a=h('a',{href:URL.createObjectURL(blob),download:LANG.app.id+'-'+today()+'.json'});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
  store.set('dt_backup_last',Date.now());
}
function importAll(obj){
  let n=0;
  const arr=Array.isArray(obj)?{mistakes:obj}:obj;
  if((arr.app||'de')!==LANG.code)throw new Error('backup of another app: '+(arr.app||'de')); // files written before «app» existed are German
  for(const m of arr.mistakes||[])if(m&&m.id&&m.wrong&&m.right){const o=S.mistakes.get(m.id);if(!o||(m.last||0)>(o.last||0)){S.mistakes.set(m.id,{box:0,due:today(),...m});n++}}
  for(const w of arr.words||[])if(w&&w.id&&!S.words.has(w.id)){S.words.set(w.id,w);n++}
  if(arr.days)for(const[k,d]of Object.entries(arr.days)){const o=S.days[k]||{};const x={...o};for(const[f,v]of Object.entries(d))x[f]=Math.max(o[f]||0,v||0);S.days[k]=x}
  if(Array.isArray(arr.scores)){const seen=new Set(S.scores.map(s=>s.t));for(const s of arr.scores)if(!seen.has(s.t))S.scores.push(s);S.scores.sort((a,b)=>a.t-b.t)}
  if(arr.xp>S.xp)S.xp=arr.xp;
  if(arr.profile&&!S.profile)S.profile=arr.profile;
  /* other saved state: only filled in where this device has nothing yet, so an import never overwrites newer progress here */
  let restored=0;if(arr.extra&&typeof arr.extra==='object')for(const[k,v]of Object.entries(arr.extra))if(/^dt_/.test(k)&&!BACKUP_SKIP.test(k)&&typeof v==='string'&&localStorage.getItem(SK(k))==null){try{localStorage.setItem(SK(k),v);restored++}catch{}}
  importAll.restored=restored;
  store.set('dt_mistakes_v1',[...S.mistakes.values()]);store.set('dt_words_v1',[...S.words.values()]);store.set('dt_days_v1',S.days);store.set('dt_scores_v1',S.scores);store.set('dt_xp_v1',S.xp);store.set('dt_profile_v1',S.profile);
  emit();return n;
}

window.DT={fixed:!!LANG.SHIPPED,aiMark,SK,spkIcon,n,$,h,de,store,today,addDays,norm,hid,shuffle,pick,toast,LEVELS,LV,CTX,focusText,onScore,skillLevel,TOPICS,GOALS,CATS,SKILLS,EXAM,S,savePrefs,saveProfile,on,emit,reloadState,
  trk:()=>{}, // js/track.js puts the real one here; without it the app works the same
  addMistake,updateMistake,removeMistake,addWord,updateWord,removeWord,deleteWord,restoreWord,trashedWords:trashed,openMistakes,act,addMinutes,streak,gainXP,rank,addScore,reviseScore,genderOf,gcls,skillAvg,sum,BADGES,
  RTL,ARS,TL,isTL,mostlyLatin,spoken,P,profGoals,goalTopics,topicText,persona,personaFor,nameAr,nameLat,nameUI,needsGender,learnerGender,isLatinName,isArabicName,fillLevel,fillTopics,ask,textRules,targetRule,redoNote,TRANS_RULE,failMsg,askCancel,loadModels,API,gfetch,keyList,keysFor,keyFree,keyOut,keyOutAny,keyUsed,nextDayPT,timeLeft,fileKey,speak,textWalk,plainText,askLive,voiceCast,playDialogue,speakRate,stopSpeak,quiet,stillHere,keepInView,noGermanVoice,NO_DE_VOICE,courseAudio,playClip,clipRate,sayBtn,SR,makeListener,betterBox,fixCard,CORR_SCHEMA,BETTER_RULE,exportAll,importAll,
  pron:()=>{}};
})();
