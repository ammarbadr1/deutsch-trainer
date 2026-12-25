/* tools/mini-pack — a very small English pack. It is not an app: it only proves that the engine runs without German
   (node tools/check-engine.mjs . tools/mini-pack, and build-app.mjs). The real English app has its own repository. */
window.LANG={};(()=>{
'use strict';
const LV=['A1','A2','B1','B2','C1','C2'],each=f=>Object.fromEntries(LV.map((l,i)=>[l,f(l,i)]));
/* the interface text is written for German; this puts the right name in. Longest forms first */
const AR=[['الألمانيّة','الإنجليزيّة'],['الألمانية','الإنجليزية'],['ألمانية','إنجليزية'],['الألماني','الإنجليزي'],['الألمان','الإنجليز'],['ألمانيا','بريطانيا'],['ألمانياً','إنجليزياً'],['ألماني','إنجليزي'],['Deutsch','English'],['، أو تدريب على امتحان DTZ',''],['، أو امتحان DTZ',''],[' (مثل DTZ)','']].sort((a,b)=>b[0].length-a[0].length);
const EN=[[' (like DTZ)',''],['Germany','Britain'],['Germans','English speakers'],['German','English']];
Object.assign(window.LANG,{
  code:'en',bcp:'en-US',voiceRe:/^en/i,name:'English',greeting:'Hello! How are you today?',
  app:{id:'english-mini',title:'مدرّبتك للإنجليزية',tagline:'Learn English',store:'en',col:'en_',shareFile:'english-lesson.jpg',repo:'example/english-mini',site:'https://example.github.io/english-mini/',version:1,
    index:{description:'حزمة اختبار صغيرة',tag:'Speak English',writePlaceholder:'Write here in English …',graphPlaceholder:'bank, go, nice …',wordPlaceholder:'appointment',themeColor:'#1f5fa8'}},
  has:{exam:false,bridge:false,alphabet:false,pronlab:true,stories:true,dictionary:false},
  tf:['true','false'],uiLangs:['ar','en'],dictCdn:'',
  uiText:(s,ui)=>{for(const[a,b]of ui==='ar'?AR:EN)if(s.includes(a))s=s.split(a).join(b);return s},
  nativeNames:{ar:'Arabic',en:'English',de:'German',other:'another language'},
  fromNative:{Arabic:'from Arabic',English:'from English',other:'from the first language'},
  genders:{},legend:null,
  needOf:{chat:'Speaking',listen:'Listening',read:'Reading',write:'Writing'},
  infinitiveGuesses:w=>[w.replace(/(ing|ed|es|s)$/,''),w.replace(/(ing|ed)$/,'e'),w.replace(/ies$/,'y')],
  NEEDS:[['Speaking','التحدّث بثقة'],['Listening','فهم ما أسمعه'],['Reading','قراءة الرسائل والنصوص'],['Writing','كتابة الرسائل']],
  SEP_PARTS:new Set(),IRREGULAR:{be:'am is are was were been',go:'went gone goes',have:'has had'},
  MONO:[['A1','What can you see right now?','ماذا ترين الآن؟']],
  LEVELS:each((l,i)=>[l+' — '+['مبتدئة','أساسي','متوسط','فوق المتوسط','متقدّم','إتقان'][i],'CEFR '+l]),
  TOPICS:{alltag:['الحياة اليومية والعائلة','Everyday life and family'],arzt:['عند الطبيب','At the doctor'],arbeit:['في العمل مع الزملاء','At work with colleagues'],frei:['حديث حرّ','Free conversation']},
  GOALS:[{id:'daily',t:'الحياة اليومية',d:'التسوّق والجيران والمواصلات',topics:['alltag'],rel:['work'],de:'manage everyday life in English'},{id:'work',t:'إيجاد عمل',d:'مقابلات العمل',topics:['arbeit'],rel:['daily'],de:'find a job'}],
  CATS:{artikel:'أدوات التعريف a / an / the',verb:'الأفعال والأزمنة',wortstellung:'ترتيب الكلمات',praeposition:'حروف الجر',wortschatz:'المفردات',rechtschreibung:'الإملاء',woertlich:'ترجمة حرفية من العربية',andere:'أخطاء أخرى'},
  CATDE:{artikel:'articles',verb:'verbs and tenses',wortstellung:'word order',praeposition:'prepositions',wortschatz:'vocabulary',rechtschreibung:'spelling',woertlich:'literal translation',andere:'other mistakes'},
  EXAM:[{id:'place',n:0,ar:'تحديد المستوى بالمحادثة',d:'حوار قصير',mins:4,make:()=>({task_ar:'أجيبي عن أسئلة المدرّب.',points:[],de:'Placement talk: ask 6 questions of rising difficulty.'})}],
  GRAMMAR:each(l=>[[l+' present simple','الحاضر البسيط'],[l+' articles a, an, the','أدوات التعريف والتنكير']]),
  NO_DE_VOICE:'جهازكِ لا يملك صوتاً إنجليزياً.',MALE_V:/daniel|david|mark|\bmale/i,FEMALE_V:/samantha|zira|female|google us english$/i,
  ART:/^(the|an?|to)\s+/i,PRON:/^(I|you|he|she|it|we|they)$/i,WQ:/^(who|what|where|when|why|how|which)\b/i,FAIL_RE:/cannot access|unable to access/i,
  heur:(lemma)=>new Set([lemma,lemma+'s',lemma+'ed',lemma+'ing'].map(x=>x.toLowerCase())),
  SOUNDS:[{id:'th',t:'th',ipa:'θ / ð',tip:'ضعي طرف اللسان بين الأسنان.',ex:['think','three'],pairs:[['think','sink']],s:'I think it is Thursday.'}],
  WORLDS:[{id:'london',t:'أسبوعي الأول في لندن',de:'New in London',d:'شقة جديدة وجيران غرباء.',c:['#1f5fa8','#fff'],p:'The main character has just moved to London.'}],
  STYLE:LV.map(l=>l+': plain sentences for this level.'),
  LISTEN_SHAPE:{dialog:'a natural dialogue',announce:'an announcement',story:'a short story'},READ_SHAPE:{email:'an email',ads:'three short ads',info:'an information text',story:'a short story'},WRITE_SHAPE:{email:'a formal email',sms:'a short message',describe:'a short text',opinion:'an opinion text'},
  i18n:{},ABC_INTRO:'',ABC_CAPS:'',
  ABC_STYLE:{letters:'',sounds:'',words:'',phrases:''},
  re:{article:/^(a|an|the)$/,articleSp:/^(a|an|the) /,clause:/[.!?;:,"()\n]|\s(?:and|or|but|because)\s/gi,articleI:/^(an?|the)\s+/i,articleReflI:/^(an?|the|to)\s+/i,articleReflZu:/^(an?|the|to) /,articleOneI:/^(an?|the)\s/i,articleSpI:/^(an?|the) /i,determiners:/\b(the|an?)\b/g,vowelGroups:/[aeiouy]+/g}
});
})();
