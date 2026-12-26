/* pack/lang.js — everything about the language taught in this app that is not a lesson: its name, voice codes, app
   identity, grammar syllabus, topics, goals, exam, sounds, spelling patterns. Loaded before the engine (js/).
   The engine reads it as LANG.…; another app (docs/engine.md) ships its own pack/ with the same names. */
window.LANG={};(()=>{
'use strict';
const pick=a=>a[Math.floor(Math.random()*a.length)];
const LANG=Object.assign(window.LANG,{
  code:'de',            /* short code; also marks backups */
  bcp:'de-DE',          /* speech out and speech in */
  voiceRe:/^de/i,       /* device voices of this language */
  name:'Deutsch',       /* its own name for itself */
  greeting:'Guten Tag! Wie geht es Ihnen heute?', /* «try the speed» in settings */
  /* identity of the app. store = prefix of everything saved on the device (never change it for a published app),
     col = prefix of the Firestore collections */
  app:{id:'deutsch-trainer',title:'مدرّبتك للألمانية',tagline:'Deutsch lernen',store:'dt',col:'',shareFile:'deutsch-lektion.jpg',repo:'ammarbadr1/deutsch-trainer',site:'https://ammarbadr1.github.io/deutsch-trainer/'},
  /* parts of the engine this language uses; false hides the part */
  has:{exam:true,bridge:true,alphabet:true,pronlab:true,stories:true,dictionary:true},
  tf:['richtig','falsch'], /* true / false on answer buttons */
  uiLangs:['ar','en','de'], /* interface languages offered; the taught language itself = immersion */
  dictCdn:'https://cdn.jsdelivr.net/gh/ammarbadr1/DE-DE-AR-woerterbuch@main/data/web/', /* dictionary data when ./dict/ is missing */
  /* corrects the language's name in the interface; null = the source text already fits. (text, uiLang) => text */
  uiText:null,
  i18n:{}, /* translations of this pack's own Arabic texts, {Arabic:[English,German]}; the German app has them in i18n/extra.json */
  /* the learner's own language, as the prompts name it */
  nativeNames:{ar:'Arabisch',en:'Englisch',de:'Deutsch',other:'eine andere Sprache'},
  fromNative:{Arabisch:'aus dem Arabischen',Englisch:'aus dem Englischen',other:'aus der Muttersprache'},
  /* grammatical gender: article → m/f/n, and the colour legend in «كلماتي» (null = no genders) */
  genders:{der:'m',die:'f',das:'n'},
  legend:[['m','der','مذكّر'],['f','die','مؤنّث'],['n','das','محايد']],
  /* learning needs (onboarding) that move a path step up */
  needOf:{chat:'Sprechen',listen:'Hören',read:'Lesen',write:'Schreiben'},
  /* base forms a regular verb form can belong to: warte → warten */
  isVerb:w=>/^[a-zäöüß]+(en|ern|eln)$/.test(w), /* looks like an infinitive: options of the same kind in the review (js/gloss.js) */
  infinitiveGuesses:w=>[w+'n',w.replace(/(est|st|et|t|e|en|n)$/,'')+'en']
});

/* ---------- highlight.js ---------- */
LANG.heur=function(lemma,noun){
  const l=lemma.toLowerCase(),f=new Set([l]);
  if(noun){for(const s of['s','es','e','en','n','er','ern','nen','innen'])f.add(l+s)}
  else if(/(en|eln|ern)$/.test(l)&&l.length>3){
    const st=l.endsWith('en')?l.slice(0,-2):l.slice(0,-1);
    for(const s of['e','st','t','en','et','est','te','test','ten','tet','end'])f.add(st+s);f.add('ge'+st+'t');
    const p=SEP.find(p=>l.startsWith(p)&&l.length-p.length>3);
    if(p){const r=l.slice(p.length),rs=r.endsWith('en')?r.slice(0,-2):r.slice(0,-1);for(const s of['e','st','t','en','et','te','ten'])f.add(rs+s);f.add(p+'ge'+rs+'t');f.add(p+'zu'+r)}
  }else for(const s of['e','er','es','en','em','ere','eren','ste','sten','ster'])f.add(l+s);
  return f;
};
LANG.ART=/^(der|die|das|ein|eine|einen)\s+/i;
const SEP=['zurück','heraus','herein','hinaus','weiter','fest','los','nach','vor','weg','mit','auf','aus','ein','ab','an','zu','um','her','hin','dar','bei'];

/* ---------- alphabet.js ---------- */
LANG.IPA={A:'aː',B:'beː',C:'tseː',D:'deː',E:'eː',F:'ɛf',G:'ɡeː',H:'haː',I:'iː',J:'jɔt',K:'kaː',L:'ɛl',M:'ɛm',N:'ɛn',O:'oː',P:'peː',Q:'kuː',R:'ɛʁ',S:'ɛs',T:'teː',U:'uː',V:'faʊ̯',W:'veː',X:'ɪks',Y:'ˈʏpsilɔn',Z:'tsɛt','Ä':'ɛː','Ö':'øː','Ü':'yː','ß':'ɛsˈtsɛt'};
LANG.CODE={'Ä':'AE','Ö':'OE','Ü':'UE','ß':'SZ'};
LANG.SAY={A:'Ah',B:'Beh',C:'Zeh',D:'Deh',E:'Eh',F:'Eff',G:'Geh',H:'Hah',I:'Ih',J:'Jott',K:'Kah',L:'Ell',M:'Emm',N:'Enn',O:'Oh',P:'Peh',Q:'Kuh',R:'Err',S:'Ess',T:'Teh',U:'Uh',V:'Fau',W:'Weh',X:'Icks',Y:'Üpsilon',Z:'Zett','Ä':'Äh','Ö':'Öh','Ü':'Üh','ß':'Ess-Zett'};
LANG.CONFUSE=[['B','P'],['E','I','Ä'],['V','F','W'],['G','J','K','Q'],['O','U','Ö','Ü'],['C','Z','S','ß'],['M','N'],['D','T'],['A','R','H'],['L','X','Y']];
LANG.ABBR=[['ICE','قطار سريع','high-speed train'],['DB','السكك الحديدية الألمانية','German railways'],['LKW','شاحنة','lorry'],['PKW','سيارة','car'],['WLAN','واي فاي','Wi-Fi'],['VW','فولكسفاغن','Volkswagen'],['EU','الاتحاد الأوروبي','EU'],['BMW','بي إم دبليو','BMW'],['USA','الولايات المتحدة','USA'],['ZDF','قناة تلفزيون ألمانية','German TV channel'],['ARD','قناة تلفزيون ألمانية','German TV channel'],['AOK','تأمين صحي','health insurance'],['DHL','شركة شحن','parcel service'],['VHS','مركز تعليم الكبار','adult education centre'],['KFZ','مركبة','motor vehicle'],['SMS','رسالة نصية','text message'],['PC','حاسوب','PC'],['CD','قرص مدمج','CD'],['AGB','الشروط والأحكام','terms and conditions'],['BRD','جمهورية ألمانيا الاتحادية','Federal Republic of Germany']];
LANG.SURNAMES=['Müller','Weiß','Schulz','Krüger','Fischer','Becker','Wagner','Hoffmann','Schäfer','Köhler','Jäger','Vogel','Meyer','Koch','Groß','Schwarz','Hartmann','Böhm','Quandt','Pfeiffer'];
/* texts of the alphabet page: at the top, and before the capital-letter example (LANG.P.articleExample) */
LANG.ABC_INTRO='اضغطي على أي حرف لتسمعي اسمه. الأبجدية 26 حرفاً، ومعها Ä وÖ وÜ وß.';
LANG.ABC_CAPS='في الألمانية تبدأ كل الأسماء بحرف كبير: ';
LANG.ABC_ROWS=[
['A','A','A','آ','Apfel','تفاحة','apple',''],
['B','Be','Be','بيه','Brot','خبز','bread',''],
['C','Ce','Zeh','تسيه','Computer','حاسوب','computer','نادر وحده؛ يأتي غالباً في ch وck وsch.'],
['D','De','De','ديه','danke','شكراً','thanks','في آخر الكلمة يُلفظ «ت»: Hund = هونت.'],
['E','E','E','إيه','Essen','طعام','food','في آخر الكلمة خفيفة جداً: Name = نامِه.'],
['F','Ef','Eff','إف','Frau','امرأة','woman',''],
['G','Ge','Geh','گيه','Geld','مال','money','دائماً مثل الجيم المصرية، لا مثل الجيم العربية.'],
['H','Ha','Ha','ها','Haus','بيت','house','بعد حرف علّة لا تُلفظ بل تُطيله: Uhr = أوور.'],
['I','I','I','إي','Insel','جزيرة','island',''],
['J','Jot','Jott','يوت','Jahr','سنة','year','تُلفظ «ي»: Jahr = يار.'],
['K','Ka','Ka','كا','Kind','طفل','child',''],
['L','El','Ell','إل','Lampe','مصباح','lamp',''],
['M','Em','Emm','إم','Milch','حليب','milk',''],
['N','En','Enn','إن','Nacht','ليل','night',''],
['O','O','O','أوه','Obst','فواكه','fruit',''],
['P','Pe','Pe','پيه','Post','بريد','post office','ليست «ب»: أطلقي نفخة هواء.'],
['Q','Qu','Kuh','كو','Quittung','إيصال','receipt','تأتي دائماً qu وتُلفظ «كڤ»: Quittung = كڤيتونگ.'],
['R','Er','Err','إر','Reis','أرز','rice','من الحلق، قريبة من «غ» خفيفة.'],
['S','Es','Ess','إس','Salz','ملح','salt','قبل حرف علّة تُلفظ «ز»: Salz = زالتس.'],
['T','Te','Te','تيه','Tee','شاي','tea',''],
['U','U','U','أوو','Uhr','ساعة','clock',''],
['V','Vau','Fau','فاو','Vogel','طائر','bird','غالباً «ف»: Vogel = فوگل.'],
['W','We','Weh','ڤيه','Wasser','ماء','water','«ڤ» مثل v الإنجليزية: Wasser = ڤاسر.'],
['X','Ix','Icks','إكس','Taxi','تاكسي','taxi',''],
['Y','Ypsilon','Üpsilon','إپسيلون','Yoga','يوغا','yoga','نادر.'],
['Z','Zet','Zett','تسِت','Zug','قطار','train','دائماً «تس»: Zug = تسوگ.'],
['Ä','Ä','Ä','إيه مفتوحة','Bär','دبّ','bear','مثل e المفتوحة.'],
['Ö','Ö','Ö','إيه بشفاه مدوّرة','Öl','زيت','oil','قولي «إيه» ودوّري شفتيكِ.'],
['Ü','Ü','Ü','إي بشفاه مدوّرة','Tür','باب','door','قولي «إي» ودوّري شفتيكِ.'],
['ß','Eszett','Eszett','إس-تسِت','Straße','شارع','street','«س» قوية، ولا تأتي في أول كلمة.'],
];
LANG.COMBO_ROWS=[
['sch','ش','sch','Schhh','ʃ','st sp ch','Schule|مدرسة|school,Tisch|طاولة|table,Fisch|سمك|fish,Flasche|زجاجة|bottle,Tasche|حقيبة|bag,schön|جميل|beautiful,Dusche|دُش|shower,Schuh|حذاء|shoe'],
['ch','خ بعد a/o/u','ch-x','ach','ax','sch ck ng','Buch|كتاب|book,acht|ثمانية|eight,Nacht|ليل|night,Woche|أسبوع|week,Kuchen|كعكة|cake,kochen|يطبخ|to cook,Tochter|ابنة|daughter,machen|يفعل|to do'],
['ch','«ي» مهموسة بعد e/i','ch-c','ich','ɪç','sch ck ng','Milch|حليب|milk,ich|أنا|I,nicht|ليس|not,Licht|ضوء|light,Mädchen|فتاة|girl,möchte|يودّ|would like,Küche|مطبخ|kitchen,Kirche|كنيسة|church'],
['ei','آي','ei','Ei','aɪ̯','ie eu au','drei|ثلاثة|three,eins|واحد|one,klein|صغير|small,Reise|رحلة|trip,Zeit|وقت|time,Wein|نبيذ|wine,heißen|يُدعى|to be called,Arbeit|عمل|work'],
['ie','إي طويلة','ie','Ih','iː','ei eu au','sieben|سبعة|seven,Liebe|حبّ|love,Brief|رسالة|letter,viel|كثير|much,Tier|حيوان|animal,Bier|بيرة|beer,hier|هنا|here,fliegen|يطير|to fly'],
['eu','أوي','eu','Eu','ɔʏ̯','au ei ie','neu|جديد|new,heute|اليوم|today,Freund|صديق|friend,neun|تسعة|nine,Leute|ناس|people,Euro|يورو|euro,teuer|غالٍ|expensive,Deutsch|الألمانية|German'],
['äu','أوي، مثل eu','aeu','Äu','ɔʏ̯','au ei ie','Häuser|بيوت|houses,Bäume|أشجار|trees,Mäuse|فئران|mice,Träume|أحلام|dreams,Räume|غرف|rooms,Verkäufer|بائع|salesman,läuft|يركض|runs,Gebäude|مبنى|building'],
['au','آو','au','Au','aʊ̯','eu ei ie','Auto|سيارة|car,Haus|بيت|house,Frau|امرأة|woman,kaufen|يشتري|to buy,blau|أزرق|blue,Baum|شجرة|tree,laufen|يركض|to run,Pause|استراحة|break'],
['sp','شپ في أول الكلمة','sp','Schp','ʃp','st sch pf','Sport|رياضة|sport,Spiel|لعبة|game,sprechen|يتكلّم|to speak,spät|متأخر|late,Sprache|لغة|language,Spaß|مرح|fun,sparen|يوفّر|to save,Spiegel|مرآة|mirror'],
['st','شت في أول الكلمة','st','Scht','ʃt','sp sch tz','Stadt|مدينة|city,Stuhl|كرسي|chair,Straße|شارع|street,Student|طالب|student,Stunde|ساعة|hour,stehen|يقف|to stand,Stein|حجر|stone,Stift|قلم|pen'],
['ck','ك','ck','ack','ak','ch tz ng','Zucker|سكّر|sugar,Jacke|سترة|jacket,Rücken|ظهر|back,Decke|بطانية|blanket,backen|يخبز|to bake,Frühstück|فطور|breakfast,Brücke|جسر|bridge,dick|سميك|thick'],
['tz','تس','tz','atz','ats','ck sch pf','Katze|قطة|cat,Platz|مكان|place,sitzen|يجلس|to sit,jetzt|الآن|now,Satz|جملة|sentence,putzen|ينظّف|to clean,Mütze|قبعة|cap,Netz|شبكة|net'],
['pf','پف','pf','apf','apf','sp ck tz','Apfel|تفاحة|apple,Kopf|رأس|head,Pferd|حصان|horse,Pfanne|مقلاة|pan,Topf|قدر|pot,Pflaster|لاصق جروح|plaster,Pfeffer|فلفل|pepper,Pflanze|نبتة|plant'],
['ng','نغ أنفية، بلا غ واضحة','ng','ang','aŋ','ck ch tz','lang|طويل|long,singen|يغنّي|to sing,Zeitung|جريدة|newspaper,Finger|إصبع|finger,Wohnung|شقة|flat,jung|شاب|young,Übung|تمرين|exercise,Junge|ولد|boy'],
];

/* ---------- app.js: dictionary, onboarding, chat, mistakes ---------- */
LANG.NEEDS=[['Sprechen','التحدّث بثقة'],['Hören','فهم ما أسمعه'],['Lesen','قراءة الرسائل والنصوص'],['Schreiben','كتابة الرسائل'],['Grammatik','القواعد'],['Wortschatz','المفردات'],['Aussprache','النطق']];
LANG.SEP_PARTS=new Set('ab an auf aus bei dabei dagegen dazu durch ein empor entgegen fern fest fort frei her herab heran herauf heraus herbei herein herüber herum herunter hervor hin hinab hinauf hinaus hinein hinüber hinunter hinweg hinzu kennen los mit nach nieder statt teil um vor voran voraus vorbei weg weiter wieder zu zurecht zurück zusammen übrig'.split(' '));
LANG.IRREGULAR={"sein": "bin bist ist sind seid war warst waren wart gewesen sei", "haben": "habe hast hat habt hatte hattest hatten hattet gehabt", "werden": "werde wirst wird werdet wurde wurdest wurden wurdet geworden", "können": "kann kannst könnt konnte konntest konnten gekonnt", "müssen": "muss musst müsst musste musstest mussten", "dürfen": "darf darfst dürft durfte durften", "wollen": "will willst wollt wollte wollten", "sollen": "soll sollst sollt sollte sollten", "mögen": "mag magst mögt mochte mochten möchte möchtest möchten", "wissen": "weiß weißt wisst wusste wussten gewusst", "gehen": "ging gingen gegangen", "kommen": "kam kamen gekommen", "sehen": "sieht siehst sah sahen gesehen", "geben": "gibt gibst gab gaben gegeben", "nehmen": "nimmt nimmst nahm nahmen genommen", "essen": "isst aß aßen gegessen", "fahren": "fährt fährst fuhr fuhren gefahren", "lesen": "liest las lasen gelesen", "sprechen": "spricht sprichst sprach sprachen gesprochen", "helfen": "hilft hilfst half halfen geholfen", "schlafen": "schläft schläfst schlief schliefen", "laufen": "läuft läufst lief liefen gelaufen", "tun": "tue tust tut tat taten getan", "bringen": "brachte brachten gebracht", "denken": "dachte dachten gedacht", "finden": "fand fanden gefunden", "bleiben": "blieb blieben geblieben", "schreiben": "schrieb schrieben geschrieben", "trinken": "trank tranken getrunken", "stehen": "stand standen gestanden", "sitzen": "saß saßen gesessen", "liegen": "lag lagen gelegen"};

/* ---------- audiogen.js ---------- */
LANG.ABC_STYLE={
  letters:'Clear, calm standard German teacher. Slow and distinct: names of single letters, as when spelling a word. Same pitch, volume and falling tone for each one.',
  sounds:'Clear, calm standard German teacher. Slow and distinct: single German speech sounds and tiny syllables, never spelled out letter by letter. Same volume for each one.',
  words:'Clear, calm standard German teacher reading a word list to beginners: slow and distinct, same volume and falling tone for each word.',
  phrases:'Clear, friendly standard German teacher reading single example sentences to beginners: a little slow, natural intonation, no long pause inside a sentence.'};

/* ---------- bridge.js ---------- */
LANG.BRIDGE_CHIPS=['على راسي','خلّيها علينا','الله يرحم والديك','Ich habe keinen Bock','Feierabend','I miss you'];
LANG.MONO=[
  ['A1','Was siehst du gerade? Nenne drei Dinge um dich herum.','ماذا ترين الآن؟ اذكري ثلاثة أشياء حولكِ.'],
  ['A1','Was hast du heute gegessen und getrunken?','ماذا أكلتِ وشربتِ اليوم؟'],
  ['A1','Beschreibe dein Zimmer.','صفي غرفتكِ.'],
  ['A2','Was machst du heute noch? Erzähl deinen Plan.','ماذا ستفعلين بقية اليوم؟ احكي خطّتكِ.'],
  ['A2','Was hast du am Wochenende gemacht?','ماذا فعلتِ في عطلة نهاية الأسبوع؟'],
  ['A2','Wer ist ein wichtiger Mensch in deinem Leben? Warum?','من شخص مهم في حياتكِ؟ ولماذا؟'],
  ['B1','Was war heute schwierig, und wie hast du es gelöst?','ما الصعب اليوم، وكيف حللتِه؟'],
  ['B1','Was vermisst du aus deiner Heimat, und was gefällt dir in Deutschland?','ماذا تفتقدين من بلدكِ، وماذا يعجبكِ في ألمانيا؟'],
  ['B1','Wie würde dein perfekter Tag aussehen?','كيف سيكون يومكِ المثالي؟'],
  ['B2','Beschreib ein Missverständnis, das du wegen der Sprache erlebt hast.','صفي سوء فهم حدث لكِ بسبب اللغة.'],
  ['B2','Worüber hast du dich in letzter Zeit geärgert? Erklär die Situation.','ما الذي أزعجكِ مؤخراً؟ اشرحي الموقف.'],
  ['C1','Welche Gewohnheit möchtest du ändern, und was hindert dich daran?','ما العادة التي تريدين تغييرها، وما الذي يمنعكِ؟']
];

/* ---------- core.js: levels, topics, goals, exam, mistake categories, speech ---------- */
LANG.LEVELS={A1:['A1 — مبتدئة','sehr einfache, kurze Sätze, nur Präsens, häufige Alltagswörter'],A2:['A2 — أساسي','einfache Sätze, Präsens und Perfekt, Alltagswortschatz'],B1:['B1 — متوسط','normale Alltagssprache, auch Nebensätze mit weil/dass/wenn'],B2:['B2 — فوق المتوسط','natürliche Sprache mit Nebensätzen und Redewendungen'],C1:['C1 — متقدّم','komplexe, präzise Sprache, Nominalstil, idiomatische Wendungen, anspruchsvolle Themen'],C2:['C2 — متمكّن','muttersprachnahe, nuancierte Sprache mit feinen Stil- und Registerunterschieden']};
/* bank exercises whose situation the learner already met at a lower level: js/skills.js never shows two of them in a row */
LANG.REPEATS=['sb-a2-l2','sb-a2-l3','sb-a2-r3','sb-a2-w2','sb-a2-w8','sb-b1-l1','sb-b1-l3','sb-b1-r3','sb-b1-w7','sb-b2-w3','sb-b2-w4','sb-c1-l2','sb-c1-w3','sb-c1-w5','sb-c2-w4'];
LANG.TOPICS={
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
LANG.GOALS=[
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
/* mistake kinds that are not grammar: «القواعد» does not offer a focused lesson on them (js/path.js weakCats) */
LANG.NOT_GRAMMAR=['wortschatz','rechtschreibung','woertlich','andere'];
LANG.CATS={artikel:'الأدوات der / die / das',kasus:'الحالات Akkusativ / Dativ',verb:'الأفعال والأزمنة',wortstellung:'ترتيب الكلمات',praeposition:'حروف الجر',wortschatz:'المفردات',rechtschreibung:'الإملاء',woertlich:'ترجمة حرفية من العربية',andere:'أخطاء أخرى'};
LANG.EXAM=[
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
LANG.NO_DE_VOICE='جهازكِ لا يملك صوتاً ألمانياً، لذلك يقرأ الألمانية بصوت لغة أخرى. ثبّتي الألمانية من إعدادات الجهاز: الإعدادات ← النظام ← اللغة ← تحويل النص إلى كلام ← محرّك Google ← تثبيت بيانات الصوت ← Deutsch، ثم أعيدي فتح التطبيق.';
LANG.MALE_V=/markus|yannick|stefan|hans|conrad|\bmale|mann|männ|daniel|florian|killian|ralf|jonas|bernd|christoph|kasper/i;
LANG.FEMALE_V=/anna|petra|helena|marlene|katja|vicki|hedda|female|frau|amala|louisa|seraphina|katharina|elke|ingrid|gisela|sabine|google deutsch$/i;

/* ---------- learn.js ---------- */
LANG.FAIL_RE=/(kein(en)?\s+Zugriff|nicht\s+(zu)?gegriffen|nicht\s+(ab)?(ge)?rufen|konnte\s+(den\s+Inhalt\s+)?nicht|nicht\s+(verfügbar|zugänglich|möglich)|cannot\s+access|could\s+not\s+(access|retrieve|load)|unable\s+to\s+(access|retrieve)|access\s+denied)/i;

/* ---------- path.js: grammar syllabus and lesson rules ---------- */
LANG.GRAMMAR={
 A1:[['Verbkonjugation im Präsens','تصريف الأفعال في المضارع'],['Artikel der, die, das und ein, eine','أدوات التعريف والتنكير'],['Akkusativ (den, einen)','حالة المفعول به Akkusativ'],['W-Fragen und Ja/Nein-Fragen','صياغة الأسئلة'],['Modalverben (können, müssen, wollen)','الأفعال المساعدة (können, müssen…)'],['Trennbare Verben','الأفعال المنفصلة'],['Possessivartikel (mein, dein, sein, ihr)','ضمائر الملكية'],['Negation mit nicht und kein','النفي بـ nicht و kein']],
 A2:[['Perfekt mit haben und sein','الماضي التام Perfekt'],['Dativ (dem, der, einem)','حالة Dativ'],['Wechselpräpositionen (in, auf, an …)','حروف الجر المتغيّرة'],['Nebensätze mit weil und dass','الجمل التابعة مع weil و dass'],['Nebensätze mit wenn','الجمل الشرطية مع wenn'],['Komparativ und Superlativ','المقارنة والتفضيل'],['Reflexive Verben','الأفعال الانعكاسية'],['Präteritum von sein, haben und Modalverben','الماضي البسيط لـ sein و haben']],
 B1:[['Präteritum regelmäßiger und unregelmäßiger Verben','الماضي البسيط Präteritum'],['Relativsätze','جمل الصلة (الذي، التي)'],['Konjunktiv II (würde, hätte, wäre, könnte)','صيغة التمنّي والتهذيب Konjunktiv II'],['Passiv im Präsens','المبني للمجهول'],['Infinitiv mit zu','المصدر مع zu'],['Adjektivdeklination','تصريف الصفات'],['Nebensätze mit obwohl, als, damit','الجمل التابعة مع obwohl و als و damit'],['Genitiv und Präpositionen mit Genitiv','حالة Genitiv']],
 B2:[['Passiv mit Modalverben und im Perfekt','المجهول مع الأفعال المساعدة'],['Indirekte Rede mit Konjunktiv I','الكلام المنقول Konjunktiv I'],['Partizipien als Adjektive','اسم الفاعل والمفعول كصفة'],['Nominalisierung','تحويل الأفعال إلى أسماء'],['Zweiteilige Konnektoren (je … desto, sowohl … als auch)','أدوات الربط الثنائية'],['Futur I und II für Vermutungen','المستقبل للتعبير عن الاحتمال'],['Verben mit festen Präpositionen','أفعال مع حروف جر ثابتة'],['Konzessive und adversative Sätze','جمل التنازل والمقابلة']],
 C1:[['Nominalstil und Verbalstil','الأسلوب الاسمي والفعلي'],['Erweiterte Partizipialattribute','الصفات الموسّعة باسم المفعول'],['Funktionsverbgefüge','التراكيب الفعلية الثابتة'],['Modalpartikeln (ja, doch, eben, halt)','أدوات التلوين في الكلام'],['Konjunktiv II der Vergangenheit','Konjunktiv II في الماضي'],['Textkohärenz und komplexe Konnektoren','ترابط النص وأدوات الربط المعقّدة'],['Subjektive Bedeutung der Modalverben','المعنى الذاتي للأفعال المساعدة'],['Register: formell und informell','المستوى الرسمي وغير الرسمي']],
 C2:[['Stilistische Feinheiten und Register','دقائق الأسلوب'],['Idiomatische Wendungen','التعابير الاصطلاحية'],['Wortbildung und Komposita','بناء الكلمات المركّبة'],['Rhetorische Mittel in der Argumentation','الأدوات البلاغية في الحِجاج'],['Fachsprachliche Strukturen','تراكيب اللغة المتخصّصة'],['Ironie und Implikatur','السخرية والمعنى الضمني'],['Komplexe Satzgefüge','الجمل المركّبة المعقّدة'],['Textsortenmerkmale','خصائص أنواع النصوص']]
};
/* Ammar, 2026-12-23: Gemini has no say in the learning path. Lessons, exercises, tests and tasks come only from pack/;
   a mark by Gemini never moves a level or a step. See docs/engine.md. */
LANG.SHIPPED=true;
/* the course lessons that train a kind of mistake (js/drill.js) */
LANG.CAT_LESSONS={artikel:['a1-2','a1-7','a1-8','b1-6'],kasus:['a1-3','a2-2','a2-3','b1-8'],verb:['a1-1','a1-5','a2-1','a2-8','b1-1','b1-3','b1-4','b2-1','c1-5'],wortstellung:['a1-4','a1-6','a2-4','a2-5','b1-2','b1-7','b2-5','b2-8','c1-6','c2-7'],praeposition:['a2-3','b1-8','b2-7']};
LANG.CATDE={artikel:'Artikel (der, die, das) und Genus',kasus:'Akkusativ und Dativ',verb:'Verbkonjugation und Zeitformen',wortstellung:'Wortstellung (Verb an Position 2, Verb am Ende im Nebensatz)',praeposition:'Präpositionen und ihre Kasus',wortschatz:'passende Wörter und Wendungen',rechtschreibung:'Rechtschreibung und Großschreibung',woertlich:'Denken auf Deutsch statt wörtlich aus dem Arabischen übersetzen (typische Lehnübersetzungen und ihre natürlichen deutschen Entsprechungen)',andere:'häufige Fehler'};
LANG.PRON=/^(ich|du|er|sie|es|man|wir|ihr)\s+(\p{L}+)(.*)$/iu;

/* ---------- pronlab.js ---------- */
LANG.SOUNDS=[
 {id:'p_b',t:'P و B',ipa:'p / b',tip:'العربية لا تفرّق بينهما. مع P: أغلقي الشفتين ثم أطلقي نفخة هواء قوية دون صوت من الحنجرة (ضعي ورقة أمام فمكِ: يجب أن تتحرّك). مع B: الحنجرة تهتزّ ولا نفخة.',ex:['Paar','Post','Papier','Bus','Brot'],pairs:[['Paar','Bar'],['packen','backen'],['Pein','Bein'],['Pass','Bass']],s:'Peter packt das Paket, Bernd backt Brot.'},
 {id:'ue',t:'Ü',ipa:'yː / ʏ',tip:'قولي «إي» طويلة (i) وأبقي اللسان مكانه، ثم دوّري شفتيكِ كأنكِ تقولين «أو». ليست «يو» ولا «أو».',ex:['müde','für','Tür','Bücher','Glück'],pairs:[['Kiste','Küste'],['vier','für'],['liegen','lügen'],['Mutter','Mütter']],s:'Die müden Kühe stehen früh vor der Tür.'},
 {id:'oe',t:'Ö',ipa:'øː / œ',tip:'قولي «إي» كما في e، ثم دوّري شفتيكِ دون تحريك اللسان. ليست «أو».',ex:['schön','hören','möchte','Öl','können'],pairs:[['lesen','lösen'],['kennen','können'],['schon','schön'],['Hefe','Höfe']],s:'Ich möchte zwei schöne Brötchen und etwas Öl.'},
 {id:'ich',t:'ch بعد e/i (ich-Laut)',ipa:'ç',tip:'ليست «ش» وليست «خ». ضعي اللسان كما في «ي»، ثم أخرجي هواءً بلا صوت. كأنكِ تهمسين «ي» بقوة.',ex:['ich','nicht','Milch','sprechen','Bücher'],pairs:[['Kirche','Kirsche'],['mich','misch'],['Löcher','Löscher']],s:'Ich spreche manchmal nicht mit euch, sondern mit mir.'},
 {id:'ach',t:'ch بعد a/o/u (ach-Laut)',ipa:'x',tip:'قريبة من «خ» العربية لكن أخفّ وأقلّ احتكاكاً. لا تستخدميها بعد e أو i.',ex:['Bach','Buch','noch','auch','kochen'],pairs:[['Dach','dich'],['Buch','Bücher'],['Nacht','nicht']],s:'Am Sonntag lache ich und koche Kuchen.'},
 {id:'r',t:'R الألمانية',ipa:'ʁ / ɐ',tip:'في أول الكلمة: من الحلق، قريبة جداً من «غ» خفيفة دون اهتزاز اللسان. في آخر الكلمة بعد حرف علة تتحوّل إلى «ا» قصيرة: Wasser ≈ فاسا، Lehrer ≈ ليهرا.',ex:['rot','Rad','drei','Uhr','Wasser'],pairs:[['Rand','Land'],['rot','Lot'],['Reis','leis']],s:'Rita fährt drei Runden mit dem roten Rad.'},
 {id:'len',t:'الحروف الطويلة والقصيرة',ipa:'aː / a',tip:'الطول يغيّر المعنى. قاعدة تقريبية: قبل حرف ساكن واحد (أو مع h أو حرف مضاعف مثل aa) الحرف طويل، وقبل حرفين ساكنين (tt, ss, ck…) قصير.',ex:['Staat','Stadt','Miete','Mitte','Ofen'],pairs:[['Staat','Stadt'],['Miete','Mitte'],['Ofen','offen'],['bieten','bitten'],['Saat','satt']],s:'Im Staat gibt es eine Stadt, und der Ofen ist offen.'},
 {id:'ei_e',t:'E و I',ipa:'eː / iː',tip:'العربية تخلط بينهما أحياناً. e الطويلة: الفم أقلّ انغلاقاً (مثل «إي» مع فتح خفيف). i: الشفاه ممدودة كابتسامة واللسان أعلى.',ex:['Meer','mir','leben','lieben','Weg'],pairs:[['Meer','mir'],['leben','lieben'],['Fehl','viel']],s:'Wir leben und lieben das Meer.'},
 {id:'o_u',t:'O و U',ipa:'oː / uː',tip:'o: الشفاه مدوّرة والفم أكثر انفتاحاً. u: الشفاه مدوّرة ومضمومة أكثر كأنكِ تصفّرين.',ex:['Ton','tun','Mond','Mund','Sohn'],pairs:[['Ton','tun'],['Mond','Mund'],['Sohle','Suhle']],s:'Der Mond scheint, und mein Sohn tut nichts.'},
 {id:'final',t:'تصلّب الحرف الأخير',ipa:'-b→p, -d→t, -g→k',tip:'b و d و g في آخر الكلمة أو المقطع تُنطق p و t و k: Tag = تاك، Hund = هونت، gelb = غيلب.',ex:['Tag','Hund','gelb','Kind','Weg'],pairs:[['Rad','Rat'],['Bund','bunt']],s:'Am Tag geht das Kind mit dem Hund in den Wald.'},
 {id:'cluster',t:'تجمّع الحروف الساكنة',ipa:'ʃtʁ, ʃpʁ, mpf',tip:'لا تضيفي حرف علة قبل الكلمة أو بين الحروف: Straße وليس «إستراسه»، Schmerz وليس «شِمِرتس». ابدئي مباشرة بالصوت الأول.',ex:['Straße','Sprache','Herbst','Strumpf','Schmerz'],pairs:[],s:'Die Straße zum Strand ist sehr schmal.'},
 {id:'z',t:'Z = تس',ipa:'ts',tip:'Z تُنطق دائماً «تس»: Zeit = تسايت، Zug = تسوك. ولا تُنطق «ز».',ex:['Zeit','Zug','zehn','Platz','Zimmer'],pairs:[['Zoo','so'],['zehn','sehen']],s:'Zehn Zimmer sind jetzt zu teuer.'},
 {id:'spst',t:'sp و st في أول الكلمة',ipa:'ʃp / ʃt',tip:'في أول الكلمة أو المقطع: sp = «شب»، st = «شت». Sport = شبورت، Stadt = شتات. في وسط الكلمة تبقى s عادية (Fenster).',ex:['Sport','Stadt','spielen','Stunde','verstehen'],pairs:[],s:'Am Sonntag spielen wir Sport in der Stadt.'},
 {id:'ei_ie',t:'ei و ie',ipa:'aɪ / iː',tip:'ei = «آي» (Wein = فاين)، ie = «إي» طويلة (Wien = فين). القاعدة: يُنطق الحرف الثاني.',ex:['Wein','Wien','mein','Liebe','drei'],pairs:[['Wein','Wien'],['Leid','Lied'],['reisen','Riesen']],s:'Wir fahren nach Wien und trinken dort Wein.'},
 {id:'eu',t:'eu و äu و au',ipa:'ɔʏ / aʊ',tip:'eu و äu = «أوي» (heute = هويته)، au = «آو» (Haus = هاوس).',ex:['heute','neun','Häuser','Haus','Frau'],pairs:[['Haus','Häuser'],['Baum','Bäume']],s:'Heute gehen neun Leute nach Hause.'},
 {id:'ng',t:'ng',ipa:'ŋ',tip:'ng صوت واحد يخرج من الأنف دون نطق g في النهاية: Ring وليس «رينغ». مثل نون خفيفة من مؤخرة الفم.',ex:['lang','Ring','singen','Zeitung','jung'],pairs:[],s:'Die Zeitung liegt schon lange auf dem Tisch.'},
 {id:'h',t:'H المنطوقة والصامتة',ipa:'h / ː',tip:'H في أول المقطع تُنطق «هـ» خفيفة (Haus). بعد حرف علة تكون صامتة وتطيل الحرف فقط (gehen = غيئن، Uhr = أور).',ex:['Haus','heute','gehen','Uhr','Kuh'],pairs:[],s:'Hanna geht heute mit ihrem Hund nach Hause.'},
 {id:'w_v',t:'W و V',ipa:'v / f',tip:'W تُنطق مثل V الإنجليزية (الأسنان العليا على الشفة السفلى مع صوت). V في كلمات ألمانية كثيرة تُنطق F: Vater = فاتا.',ex:['Wasser','wir','Wohnung','Vater','vier'],pairs:[['Wein','fein'],['wir','vier']],s:'Wir wohnen mit vier Freunden in einer warmen Wohnung.'},
 {id:'schwa',t:'e الخفيفة و ‑er في الآخر',ipa:'ə / ɐ',tip:'e غير المنبورة في آخر الكلمة خفيفة جداً (bitte = بِتّه، لا «بِتّي»). ‑er في الآخر ≈ «ا» قصيرة (Lehrer = ليهرا).',ex:['bitte','Tasche','Lehrer','Mutter','gehen'],pairs:[],s:'Bitte gib dem Lehrer die Tasche.'}
];
LANG.WQ=/^(wer|was|wo|wann|wie|warum|wieso|weshalb|welche[rsnm]?|woher|wohin|wem|wen|wessen|womit|wofür|worüber)\b/i;

/* ---------- skills.js ---------- */
LANG.LISTEN_SHAPE={dialog:'einen natürlichen Dialog zwischen zwei Personen mit Namen (z. B. Frau Schmidt, Herr Yilmaz, Lena), möglichst eine Frau und ein Mann, 8–12 kurze Beiträge; für jede Person gender m oder f',announce:'eine Ansage am Telefon oder eine Lautsprecherdurchsage bzw. Mailbox-Nachricht wie im DTZ Hören Teil 1/2, 4–7 Sätze, mit konkreten Informationen (Uhrzeit, Ort, Nummer)',story:'eine kurze Erzählung in 6–9 Sätzen'};
LANG.READ_SHAPE={email:'eine E-Mail oder einen Brief (z. B. von Vermieter, Kita, Arbeitgeber, Behörde oder Freundin), 80–150 Wörter',ads:'3–4 kurze Anzeigen oder Aushänge (z. B. Kurse, Wohnungen, Jobs, Angebote) mit konkreten Details',info:'einen kurzen Informationstext oder Broschürenausschnitt, 100–160 Wörter',story:'eine kurze Geschichte, 100–150 Wörter'};
LANG.WRITE_SHAPE={email:'eine halbformelle oder formelle Mitteilung wie im DTZ Schreiben (z. B. an Vermieter, Lehrerin, Arztpraxis, Kollegin) mit 4 Leitpunkten',sms:'eine kurze private Nachricht (SMS/WhatsApp) an eine Freundin oder Nachbarin mit 3 Leitpunkten',describe:'einen kurzen Text über einen Tag oder eine Erfahrung mit 3–4 Leitfragen',opinion:'einen Meinungstext zu einer Frage mit 3 Leitpunkten (Meinung, Gründe, Beispiel)'};

/* ---------- stories.js ---------- */
LANG.WORLDS=[
 {id:'berlin',t:'أسبوعي الأول في برلين',de:'Neu in Berlin',d:'وصلتِ للتو إلى برلين: شقة جديدة، وجيران غرباء، ومفتاح ضائع.',c:['#ffcc00','#151515'],p:'Die Hauptfigur ist gerade nach Berlin gezogen. Erste Woche: Schlüssel verloren, neue Nachbarn im Haus, Termin beim Bürgeramt, erste Freundschaften. Alltagsabenteuer mit Humor und Wärme.'},
 {id:'krimi',t:'لغز في المقهى',de:'Krimi im Café',d:'يختفي خاتم ثمين من مقهى صغير في ميونخ، وأنتِ الشاهدة الوحيدة.',c:['#2b2d42','#f2c14e'],p:'In einem kleinen Café in München verschwindet ein wertvoller Ring. Die Hauptfigur war dort und hilft Kommissarin Brandt, den Fall zu lösen. Zeugen sagen Widersprüchliches – wer genau zuhört, findet die Wahrheit. Spannend, aber nicht brutal.'},
 {id:'job',t:'الوظيفة المنتظرة',de:'Der Traumjob',d:'إعلان وظيفة، ثم مقابلة، ثم أول يوم عمل. قراراتكِ تصنع مسيرتكِ.',c:['#1f7a4d','#ffffff'],p:'Die Hauptfigur findet eine Stellenanzeige, die zu ihrem Beruf und ihren Zielen passt, bewirbt sich, hat ein Vorstellungsgespräch und erlebt die ersten Arbeitstage mit Kolleginnen und Kollegen, einer strengen Chefin und einem hilfsbereiten Kollegen.'},
 {id:'reise',t:'رحلة إلى بحر الشمال',de:'Reise an die Nordsee',d:'قطار يتأخّر، وفندق محجوز بالخطأ، ورفيق سفر غريب الأطوار.',c:['#1d5fa8','#e8f1fb'],p:'Eine Bahnreise an die Nordsee: Zugausfall, Umsteigen, ein Missverständnis bei der Hotelbuchung, eine Wattwanderung mit Gezeiten, ein schrulliger, liebenswerter Reisebegleiter namens Herr Petersen.'},
 {id:'maerchen',t:'حكاية من الغابة السوداء',de:'Märchen im Schwarzwald',d:'غابة سحرية، وحيوانات تتكلّم، وساعة وقواق مسحورة.',c:['#3d5a3a','#f4e9d8'],p:'Ein Märchen im Schwarzwald: sprechende Tiere (ein kluger Fuchs, eine ängstliche Eule), eine alte Uhrmacherin und eine verzauberte Kuckucksuhr, die die Zeit im Dorf angehalten hat. Märchenhafter Ton, aber klare Sprache.'},
 {id:'wg',t:'شقّة مشتركة',de:'Das WG-Leben',d:'خمسة أشخاص ومطبخ واحد وجدول تنظيف لا يحترمه أحد.',c:['#c8102e','#fff4f0'],p:'Die Hauptfigur zieht in eine WG in Leipzig mit sehr unterschiedlichen Mitbewohnern (ein chaotischer Musiker, eine ordentliche Medizinstudentin, ein stiller Informatiker). Putzplan-Streit, WG-Party, Missverständnisse und Freundschaft. Komödie.'},
 {id:'zeit',t:'برلين 1989',de:'Berlin 1989',d:'تستيقظين في برلين الشرقية ليلة سقوط الجدار.',c:['#5b5b5b','#f0f0f0'],p:'Zeitreise: Die Hauptfigur wacht am 9. November 1989 in Ost-Berlin auf, erlebt die Nacht des Mauerfalls, trifft Menschen aus Ost und West und sucht einen Weg zurück in ihre Zeit. Historisch korrekt, respektvoll.'},
 {id:'goal',t:'قصة من حياتي',de:'Meine Geschichte',d:'قصة مبنية على أهدافكِ ومهنتكِ ومواقف حياتكِ اليومية في ألمانيا.',c:['#5b6bd6','#ffffff'],p:''}
];
LANG.STYLE=['A1: nur Präsens, sehr kurze Hauptsätze (höchstens 8 Wörter), Grundwortschatz, sehr klare Dialoge.','A2: Präsens und Perfekt, kurze Sätze, einfache Nebensätze mit weil/dass/wenn, Alltagswortschatz.','B1: Erzählung auch im Präteritum, Nebensätze, natürliche Alltagsdialoge mit einzelnen Redewendungen.','B2: komplexere Sätze, Konjunktiv II, Passiv, idiomatische Wendungen, Umgangssprache in Dialogen.','C1: nuancierter, literarischer Stil, indirekte Rede, Andeutungen, die man erschließen muss.','C2: anspruchsvoller literarischer Stil, Ironie, regionale Färbung, feine Andeutungen.'];

/* ---------- patterns ---------- */
LANG.re={
  article:/^(der|die|das)$/,
  articleSp:/^(der|die|das) /,
  clause:/[.!?;:,„“"»«()\n]|\s(?:und|oder|aber|denn|sondern|doch)\s/gi,
  articleI:/^(der|die|das)\s+/i,
  articleReflI:/^(der|die|das|sich)\s+/i,
  articleReflZu:/^(der|die|das|sich|zu) /,
  articleOneI:/^(der|die|das)\s/i,
  articleSpI:/^(der|die|das) /i,
  determiners:/\b(der|die|das|den|dem|des|ein|eine|einen|einem|einer|eines)\b/g,
  vowelGroups:/(äu|eu|ei|ie|au|aa|ee|oo|[aeiouäöüy])+/g
};
})();
