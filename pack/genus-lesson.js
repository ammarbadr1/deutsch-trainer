/* genus-lesson.js — «القواعد المتقدّمة» of the exercise «جنس الكلمة»: rules that go beyond the guide in genus-bank.js, in eight short lessons
   from A1 to C2 (js/genuslesson.js, docs/engine.md «LANG.GENUS.course»).
   Sources (Ammar, 2026-12-22: accuracy before quantity), named with each rule as «src»:
     grammis    IDS Mannheim, Systematische Grammatik: Semantische Regeln (2275), Genus und Sexus (2276), Genus und Leitwort (2277),
                Morphophonologische Regeln (2267); Fragen: Variierendes Genus bei Fremdwörtern (fragen/3)
     Durrell    Martin Durrell, Hammer's German Grammar and Usage, chapter 1
     Duden      Duden online (single words) and Duden, Wörterbuch der sprachlichen Zweifelsfälle (short forms)
     Namengenus Fahlbusch/Nübling 2014, on the gender of names
     VarGra     Variantengrammatik des Standarddeutschen and its studies on (E-)Mail and SMS
   «data» counts the nouns of the app's own dictionary (pack/genus-nouns.txt, compounds left out): run node tools/genus-stats.mjs.
   sure: 4 nearly certain, 3 strong, 2 limited, 1 no rule to rely on. Never call a tendency a rule. */
(()=>{
'use strict';
const G=window.LANG.GENUS,GEN={der:'m',die:'f',das:'n'};
/* German inside Arabic sentences keeps its own direction */
const L=s=>s&&s.replace(/[-(]?[A-Za-zÄÖÜäöüß](?:[A-Za-zÄÖÜäöüß0-9'’.()/+→-]| (?=[A-Za-zÄÖÜäöüß0-9(+→-]))*/g,m=>{const t=m.match(/^(.*?)([.]*)$/);const open=(t[1].match(/\(/g)||[]).length-(t[1].match(/\)/g)||[]).length;
  const body=open<0?t[1].slice(0,-1):t[1];return'\u2066'+body+'\u2069'+(open<0?')':'')+t[2]});
const pairs=s=>s.split(';').map(x=>{const i=x.indexOf('=');return[x.slice(0,i).trim(),L(x.slice(i+1).trim())]});
/* exceptions: [word with article, reason, gender]; a name in the plural (die USA) has no gender to show */
const exc=s=>pairs(s).map(([w,why])=>[w,why,w==='die USA'?'':GEN[w.slice(0,3)]]);
/* «der Wein=النبيذ;…» → [[word, gender, meaning]] */
const nouns=s=>pairs(s).map(([w,ar])=>{const[,a,n]=w.match(/^(der|die|das) (.+)$/);return[n,GEN[a],ar]});
const more=s=>{const i=s.indexOf('=');return[s.slice(0,i),L(s.slice(i+1))]};
/* a rule: gender ('' = several), how sure, title, text, examples, exceptions with their reason */
const R=(id,g,sure,t,txt,ex,no,x)=>({k:'rule',id,g,sure,t:L(t),txt:L(txt),ex:nouns(ex),no:no?exc(no):[],...x,why:L(x.why),data:L(x.data)});
/* exercises. W: der, die or das? S: put the words under their gender. Q: one question, «+» marks the right answer, each answer with its reason.
   O: the odd one out, the last of the list. F: find the wrong word ([wrong|right|other]) and correct it. G_: the gap in the sentence */
const W=(w,why,m,t)=>{const[n]=nouns(w);return{k:'w',w:n,why:L(why),more:more(m),t}};
const S=(ws,why,m,t)=>({k:'sort',ws:nouns(ws),why:L(why),more:more(m),t});
const Q=(q,ws,opts,why,m,t)=>({k:'q',q:L(q),ws,opts:opts.map(([a,r])=>({ok:a[0]==='+',t:L(a.replace(/^\+/,'')),r:L(r)})),why:L(why),more:more(m),t});
const O=(ws,why,m,q)=>({k:'odd',ws:nouns(ws),why:L(why),more:more(m),q:L(q)});
const F=(s,ar,why,m)=>({k:'fix',s,ar,why:L(why),more:more(m)});
const G_=(s,ar,opts,why,m)=>({k:'gap',s,ar,opts,why:L(why),more:more(m)});
const FIND='اكتشفي القاعدة',MEAN='معنيان لكلمة واحدة',PAIR='متشابهة في النهاية، مختلفة في الجنس',EXC='اختبار الاستثناءات';

G.course=[
{id:'a1',lv:'A1–A2',t:'كلمات نراها كل يوم',d:L('النهاية -a، الأرقام والحروف والألوان، المشروبات'),steps:[
  Q('ما الذي يجمع هذه الكلمات؟',['die Kamera','die Pizza','die Firma','die Sauna'],[
    ['+تنتهي بـ -a، وهذه النهاية مؤنّثة في الغالب','هذا هو الشيء الوحيد المشترك بين الكلمات الأربع.'],
    ['كلها كلمات أجنبية، والكلمات الأجنبية مؤنّثة','الأصل الأجنبي لا يكفي: das Hotel وder Computer أجنبيتان أيضاً.'],
    ['كلها أشياء نستعملها في البيت','Firma شركة وليست شيئاً في البيت، وفي البيت أيضاً der Tisch وdas Bett.']],
    'النهاية -a في آخر الكلمة الأجنبية تدلّ غالباً على die.','Unsere Firma hat eine Sauna.=في شركتنا ساونا.',FIND),
  R('a','f',3,'النهاية -a: خمّني die','معظم أسماء الأشياء والأماكن المنتهية بـ -a مؤنّثة. القاعدة لا تشمل الأشخاص والحيوانات وأسماء اللغات، ولا الكلمات المنتهية بـ -ma.',
    'die Kamera=الكاميرا;die Pizza=البيتزا;die Pasta=المعكرونة;die Sauna=الساونا;die Villa=الفيلا;die Aula=القاعة الكبرى في المدرسة;die Skala=المقياس المدرّج',
    'das Sofa=كلمة من أصل عربي (صُفّة) وصلت عبر لغات أخرى. لا قاعدة تكشف جنسها;das Klima=النهاية -ma اليونانية عائلة أخرى: das Klima، das Thema، das Drama;die Firma=تنتهي بـ -ma لكنها ليست من العائلة اليونانية، فهي مؤنّثة;der Opa=رجل، والجنس الطبيعي أقوى من النهاية;der Gorilla=حيوان، والقاعدة لا تشمل الحيوانات',
    {src:'Durrell',why:'كثير من هذه الكلمات جاء من الإيطالية أو اللاتينية، وهناك أيضاً -a نهاية مؤنّثة.',data:'في معجم التطبيق كله 59% فقط من الكلمات المنتهية بـ -a مؤنّثة، لأنه يعدّ أيضاً الأشخاص والحيوانات واللغات. لذلك طبّقي القاعدة على الأشياء والأماكن.'}),
  W('die Villa=الفيلا','تنتهي بـ -a وهي مكان، إذن die.','Die Villa hat einen großen Garten.=للفيلا حديقة كبيرة.'),
  O('die Pasta=المعكرونة;die Skala=المقياس;die Kamera=الكاميرا;das Sofa=الأريكة','Sofa هي الاستثناء: das Sofa. الكلمات الثلاث الأخرى تتبع القاعدة وهي مؤنّثة.','Das Sofa steht am Fenster.=الأريكة عند النافذة.','أي كلمة لا تأخذ die رغم نهايتها؟'),
  R('zahl','',4,'الأرقام die، الحروف والألوان das','حين يصبح الرقم اسماً، مثل رقم الحافلة أو علامة الامتحان، فهو مؤنّث. أما الحروف والألوان فمحايدة.',
    'die Eins=الواحد؛ وفي المدرسة أفضل علامة;die Null=الصفر;die Drei=الثلاثة;das A=حرف A;das Alphabet=الأبجدية;das Blau=اللون الأزرق;das Rot=اللون الأحمر',
    'das Hundert=هنا كمّية (مئة قطعة) لا اسم الرقم، ومثلها das Tausend وdas Dutzend;das Viertel=الكسور محايدة: das Viertel، das Drittel;die Hälfte=النصف مؤنّث، فهو ليس مركّباً مع -tel',
    {src:'grammis، Durrell',why:'في الكسور كانت -tel في الأصل كلمة Teil (جزء).'}),
  F('Mein Sohn hat [ein|eine|einen] Eins in Mathe.','حصل ابني على «واحد» في الرياضيات.','علامات المدرسة أرقام، والأرقام مؤنّثة: eine Eins. أما ein فللمحايد، وeinen للمذكّر المنصوب.','Die Drei fährt zum Bahnhof.=الخط رقم ثلاثة يذهب إلى محطة القطار.'),
  S('die Sieben=السبعة;das Grün=الأخضر;das B=حرف B;die Null=الصفر','الأرقام die، والألوان والحروف das.','Das Grün gefällt mir.=يعجبني هذا الأخضر.'),
  R('trinken','m',3,'المشروبات: خمّني der','القهوة والشاي والعصائر والمشروبات الكحولية مذكّرة في الغالب، وكذلك أسماء أنواعها.',
    'der Kaffee=القهوة;der Tee=الشاي;der Saft=العصير;der Kakao=الكاكاو;der Espresso=الإسبريسو;der Wein=النبيذ;der Sekt=النبيذ الفوّار',
    'das Bier=أشهر استثناء;das Wasser=كلمة ألمانية قديمة لا تتبع هذه المجموعة;die Milch=مؤنّثة;die Limonade=النهاية -ade مؤنّثة وهي أقوى من المعنى;die Cola=مؤنّثة في ألمانيا غالباً',
    {src:'Durrell، grammis',why:'أنواع النبيذ والمشروبات القوية تأخذ جنس الكلمة العامة: der Wein، der Schnaps. لذلك نقول der Rioja.'}),
  G_('Ich nehme ___ Espresso, bitte.','سآخذ إسبريسو من فضلك.',['+einen','eine','ein'],'der Espresso، وبعد nehmen يأتي Akkusativ: einen. أما eine فللمؤنّث وein للمحايد.','Der Kakao ist zu heiß.=الكاكاو ساخن جداً.'),
  O('der Saft=العصير;der Tee=الشاي;der Kaffee=القهوة;das Bier=البيرة','das Bier استثناء، والثلاثة الأخرى مذكّرة مثل معظم المشروبات.','Das Bier ist alkoholfrei.=هذه البيرة بلا كحول.','أي مشروب لا يأخذ der؟')]},

{id:'a2',lv:'A2',t:'العالم حولك',d:'الدول والمدن، العملات، السيارات والسفن',steps:[
  R('land','n',3,'الدول والمدن محايدة، وبلا أداة','نقول Syrien وBerlin بلا أداة. لكن الجنس يظهر حين تسبقها صفة: das schöne Syrien، das alte Berlin. ويظهر في الضمير: es.',
    'das schöne Syrien=سوريا الجميلة;das südliche Ägypten=جنوب مصر;das heutige Deutschland=ألمانيا اليوم;das alte Damaskus=دمشق القديمة;das moderne Berlin=برلين الحديثة',
    'die Schweiz=تُستعمل دائماً مع الأداة: in der Schweiz;die Türkei=النهاية -ei مؤنّثة، ومثلها die Slowakei وdie Mongolei;die Ukraine=مع الأداة دائماً;der Libanon=مع الأداة، ومثله der Sudan;der Irak=مع الأداة في الغالب، ومثله der Iran وder Jemen، وتأتي أيضاً بلا أداة;die USA=جمع، ومثلها die Niederlande وdie Emirate',
    {src:'grammis، Namengenus',why:'أسماء الدول التي لها أداة ثابتة قليلة، فتُحفظ كما هي.'}),
  Q('Ich wohne in ___ Schweiz.',null,[['+der','die Schweiz مؤنّثة، وبعد in في السكن يأتي Dativ: in der Schweiz.'],['(بلا أداة)','هذا صحيح مع معظم الدول، مثل in Syrien، لكن die Schweiz لها أداة دائماً.'],['dem','dem للمذكّر والمحايد، كما في im Libanon.']],
    'die Schweiz من الدول القليلة التي لها أداة ثابتة.','Er kommt aus der Türkei.=هو من تركيا.','أكملي الجملة'),
  S('die Türkei=تركيا;der Sudan=السودان;die Ukraine=أوكرانيا;der Libanon=لبنان','الدول التي لها أداة إما مؤنّثة أو مذكّرة أو جمع. وما تنتهي بـ -ei مؤنّث.','Im Libanon spricht man Arabisch.=في لبنان يتكلمون العربية.'),
  R('geld','m',3,'العملات: خمّني der','معظم أسماء العملات مذكّر.','der Euro=اليورو;der Dollar=الدولار;der Dinar=الدينار;der Dirham=الدرهم;der Rubel=الروبل;der Yen=الين;der Franken=الفرنك السويسري;der Cent=السنت',
    'das Pfund=في الأصل وحدة وزن: das Pfund تعني أيضاً نصف كيلو;die Lira=النهاية -a مؤنّثة;die Krone=النهاية -e مؤنّثة;die Rupie=النهاية -ie مؤنّثة;die Mark=العملة الألمانية القديمة',
    {src:'Durrell',why:'لاحظي أن معظم الاستثناءات ليست عشوائية: النهاية أقوى من المعنى.'}),
  W('die Krone=الكرونة','المعنى يقول der، لكن النهاية -e أقوى: die Krone. وكلمة Krone تعني أيضاً التاج.','Die schwedische Krone ist gefallen.=انخفضت الكرونة السويدية.',EXC),
  F('Das kostet nur [eine|einen|ein] Euro.','هذا لا يكلّف إلا يورو واحداً.','der Euro، وبعد kosten يأتي Akkusativ: einen Euro. أما eine فللمؤنّث وein للمحايد.','Ein Dollar ist weniger wert als ein Pfund.=الدولار أقل قيمة من الجنيه.'),
  Q('BMW تصنع سيارات ودراجات نارية. لماذا هذا الاختلاف؟',['der neue BMW (Auto)','die neue BMW (Motorrad)','der Audi','die Harley'],[
    ['+الاسم التجاري يأخذ جنس نوع الشيء: der Wagen أو die Maschine','السيارة كانت تسمّى der Wagen، والدراجة النارية die Maschine.'],
    ['الأداة تتبع جنس السائق','جنس الشخص لا علاقة له باسم الشيء.'],
    ['كلاهما صحيح لأي منهما','لا. الأداة هنا تكشف المقصود: der BMW سيارة، وdie BMW دراجة نارية.']],
    'الاسم التجاري يرث جنس الكلمة العامة.','Er verkauft seinen alten Audi.=يبيع سيارته الأودي القديمة.',FIND),
  R('marke','',4,'أسماء السيارات der، والدراجات النارية والسفن die','القاعدة لأسماء العلامات والسفن نفسها، لا للكلمات العامة: نقول der Opel لكن das Auto، وdie Titanic لكن das Schiff.',
    'der BMW=سيارة بي إم دبليو;der Mercedes=سيارة مرسيدس;der Toyota=سيارة تويوتا;die Harley=دراجة هارلي;die Vespa=دراجة فيسبا;die Titanic=سفينة تيتانيك;die Boeing=طائرة بوينغ',
    'der Airbus=الجزء الأخير هو der Bus، وقاعدة الكلمة المركّبة أقوى',
    {src:'Namengenus',why:'السيارة: der Wagen. الدراجة النارية: die Maschine. وانتقل تأنيث السفن إلى أسماء الطائرات.'}),
  G_('___ Titanic ist 1912 gesunken.','غرقت تيتانيك عام 1912.',['+Die','Das','Der'],'أسماء السفن مؤنّثة، مع أن das Schiff محايدة. لا تخلطي اسم السفينة بالكلمة العامة.','Die „Gorch Fock“ ist ein Segelschiff.=«غورخ فوك» سفينة شراعية.'),
  S('der Audi=سيارة أودي;das Auto=السيارة;die Harley=دراجة هارلي;das Motorrad=الدراجة النارية','الاسم التجاري يتبع der Wagen أو die Maschine، أما الكلمتان العامتان Auto وMotorrad فمحايدتان.','Das Motorrad ist eine Harley.=هذه الدراجة النارية من نوع هارلي.')]},

{id:'b1',lv:'B1',t:'الناس والحيوانات',d:L('مذكّر ينتهي بـ -e، الحيوان وصغيره، ومجالات بلا قاعدة'),steps:[
  Q('كلها تنتهي بـ -e، وهي نهاية مؤنّثة عادةً. لماذا هي مذكّرة؟',['der Kunde','der Kollege','der Franzose','der Löwe'],[
    ['+لأنها تدلّ على رجل أو حيوان مذكّر','هذه مجموعة قديمة من المذكّر المنتهي بـ -e.'],
    ['لأنها كلمات أجنبية','Kunde وLöwe ليستا أجنبيتين في إحساس المتكلم، والأجنبية المنتهية بـ -e مؤنّثة عادةً: die Adresse.'],
    ['لأنها مهن','Franzose جنسية، وLöwe حيوان.']],
    'الأشخاص والشعوب بالنهاية -e مذكّرة.','Der Kunde wartet schon.=الزبون ينتظر.',FIND),
  R('wesen','m',3,'الأشخاص والشعوب بالنهاية -e: der','اسم الرجل المنتهي بـ -e مذكّر، وصيغة المرأة بالنهاية -in: der Kunde، die Kundin. وهذه الكلمات تأخذ -n في كل الحالات ما عدا Nominativ المفرد: Ich kenne den Kunden.',
    'der Kunde=الزبون;der Kollege=الزميل;der Junge=الصبي;der Zeuge=الشاهد;der Experte=الخبير;der Franzose=الفرنسي;der Löwe=الأسد;der Affe=القرد',
    'die Waise=اليتيم، ذكراً كان أو أنثى;die Biene=معظم الحيوانات الصغيرة بالنهاية -e مؤنّثة: die Biene، die Fliege، die Schlange;die Tante=امرأة;der Name=ليس كائناً حياً، لكنه من مجموعة صغيرة مشابهة: der Name، der Gedanke، der Glaube;das Auge=محايدة، ومثلها das Ende',
    {src:'Durrell',why:'هذه الكلمات بقيت من مجموعة تصريف قديمة تسمّى اليوم n-Deklination.'}),
  F('Ich habe gestern [die|den|das] neuen Kollegen getroffen.','التقيت أمس بالزميل الجديد.','der Kollege مذكّر رغم -e، وفي Akkusativ: den neuen Kollegen. لو كانت امرأة لقلنا die neue Kollegin.','Kennst du diesen Jungen?=هل تعرف هذا الصبي؟'),
  S('der Affe=القرد;die Biene=النحلة;das Auge=العين;der Zeuge=الشاهد;das Ende=النهاية','نهاية واحدة وثلاثة أجناس: الأشخاص وبعض الحيوانات der، ومعظم الباقي die، وقليل محايد مثل das Auge وdas Ende.','Der Zeuge hat alles gesehen.=رأى الشاهد كل شيء.',PAIR),
  R('jung','n',3,'صغار الحيوانات: das','لحيوانات المزرعة أربع كلمات: اسم النوع، والذكر der، والأنثى die، والصغير das. اسم النوع نفسه بلا قاعدة: das Pferd، der Hund، die Katze.',
    'das Kalb=العجل الصغير;das Lamm=الحمل;das Fohlen=المهر;das Küken=الكتكوت;das Ferkel=الخنزير الصغير;das Junge=صغير الحيوان;das Baby=الرضيع',
    'der Welpe=جرو الكلب، من مجموعة المذكّر بالنهاية -e;der Säugling=الرضيع، والنهاية -ling مذكّرة دائماً مع الأشخاص',
    {src:'Durrell',why:'قارني: das Pferd، der Hengst، die Stute، das Fohlen. وأيضاً: das Rind، der Stier، die Kuh، das Kalb.'}),
  S('der Hahn=الديك;die Henne=الدجاجة الأنثى;das Küken=الكتكوت;die Stute=الفرس;der Hengst=الحصان الذكر;das Fohlen=المهر','الذكر der، والأنثى die، والصغير das.','Das Fohlen ist erst zwei Tage alt.=عمر المهر يومان فقط.'),
  W('der Welpe=جرو الكلب','صغير حيوان، ومع ذلك مذكّر: ينتهي بـ -e وهو من مجموعة der Affe وder Löwe. لذلك das خاطئة هنا.','Der Welpe schläft den ganzen Tag.=ينام الجرو طوال اليوم.',EXC),
  R('felder','',1,'هنا لا تبحثي عن قاعدة','في هذه المجالات لا يساعد المعنى إطلاقاً. احفظي كل كلمة مع أداتها، أو انظري إلى نهايتها.',
    'der Löffel=الملعقة;die Gabel=الشوكة;das Messer=السكين;der Zug=القطار;die Bahn=السكّة أو القطار;das Auto=السيارة;der Verein=الجمعية;die Behörde=الدائرة الحكومية;das Amt=الدائرة الرسمية;der Stoff=القماش;die Seide=الحرير;das Leder=الجلد;der Chor=الجوقة;die Gruppe=المجموعة;das Team=الفريق','',
    {src:'grammis',why:'الأدوات ووسائل النقل والمؤسسات والمواد والجماعات: في كل مجال الأجناس الثلاثة. ما يساعد هو النهاية: die Behörde بسبب -e، وdie Regierung بسبب -ung.'}),
  Q('قرأتِ كلمة جديدة: Bohrmaschine (المثقاب). ما أفضل طريقة لتخمين جنسها؟',null,[
    ['+النظر إلى الجزء الأخير: die Maschine','الكلمة المركّبة تأخذ جنس جزئها الأخير، وهذا شبه قطعي.'],
    ['هي أداة، والأدوات مذكّرة','لا قاعدة للأدوات: der Hammer، die Säge، das Messer.'],
    ['هي شيء، والأشياء محايدة','لا قاعدة كهذه: der Tisch، die Lampe، das Bett.']],
    'في مجال بلا قاعدة ابدئي بشكل الكلمة لا بمعناها.','Die Bohrmaschine ist sehr laut.=المثقاب صوته عالٍ جداً.','استنتجي')]},

{id:'b1b',lv:'B1',t:'من الفعل، ومن الإنجليزية',d:L('اسم من جذر الفعل، -ing، -ett، -o، والاختصارات'),steps:[
  Q('كيف صُنعت هذه الأسماء، وما جنسها؟',['der Kauf','der Schlaf','der Beginn','der Flug'],[
    ['+من جذر الفعل بلا نهاية، وهي مذكّرة','kaufen → Kauf، schlafen → Schlaf، beginnen → Beginn، fliegen → Flug.'],
    ['من المصدر، والمصدر محايد','المصدر يحتفظ بـ -en: das Kaufen، das Schlafen. هنا حُذفت -en.'],
    ['من الصفة، والصفات مذكّرة','لا صفة هنا. والاسم من الصفة له قاعدة أخرى.']],
    'جذر الفعل بلا نهاية يعطي اسماً مذكّراً في الغالب.','Der Flug dauert vier Stunden.=تستغرق الرحلة الجوية أربع ساعات.',FIND),
  R('stamm','m',3,'جذر الفعل بلا نهاية: der','احذفي -en من الفعل. إن بقي اسم، فهو مذكّر في الغالب، حتى حين تتغيّر حركته: springen، der Sprung.',
    'der Kauf=الشراء (kaufen);der Anfang=البداية (anfangen);der Besuch=الزيارة (besuchen);der Anruf=المكالمة (anrufen);der Schlaf=النوم (schlafen);der Sprung=القفزة (springen);der Flug=الرحلة الجوية (fliegen);der Streit=الخلاف (streiten)',
    'das Spiel=اللعبة (spielen);das Bad=الاسم أقدم، والفعل baden مشتقّ منه;das Lob=المديح (loben);das Verbot=المنع، ومثله das Angebot وdas Gebot;die Antwort=الفعل antworten مشتقّ من الاسم',
    {src:'Durrell، grammis',why:'بعض الاستثناءات ليست من الفعل أصلاً، بل الفعل جاء من الاسم.'}),
  W('der Verkauf=البيع','verkaufen بلا -en: der Verkauf. وليست das، لأن المحايد هو المصدر الكامل: das Verkaufen.','Der Verkauf beginnt um neun Uhr.=يبدأ البيع في التاسعة.'),
  O('der Besuch=الزيارة;der Anruf=المكالمة;der Streit=الخلاف;das Spiel=اللعبة','الأربعة من جذور أفعال، لكن das Spiel استثناء.','Das Spiel endet unentschieden.=تنتهي المباراة بالتعادل.','أي كلمة لا تتبع قاعدة جذر الفعل؟'),
  R('ing','n',3,'كلمات إنجليزية بالنهاية -ing: das','إذا كانت الكلمة إنجليزية وتدلّ على نشاط، فهي محايدة مثل المصدر الألماني: das Training كما في das Lernen.',
    'das Training=التدريب;das Meeting=الاجتماع;das Marketing=التسويق;das Shopping=التسوّق;das Camping=التخييم;das Jogging=الهرولة;das Recycling=إعادة التدوير',
    'der Pudding=طعام وليس نشاطاً;der Smoking=بدلة وليس نشاطاً;die Holding=اختصار die Holdinggesellschaft;der Ring=كلمة ألمانية، وليست -ing نهاية فيها;der Lehrling=النهاية هنا -ling لا -ing',
    {src:'Durrell',why:'تقابل صيغة -ing الإنجليزية المصدر الألماني، والمصدر محايد.',data:'في معجم التطبيق 123 من 148 كلمة كهذه محايدة، أي 83%، دون احتساب -ling.'}),
  S('das Training=التدريب;der Pudding=البودنغ;das Meeting=الاجتماع;die Holding=الشركة القابضة;der Feigling=الجبان','النشاط das، والأشياء تُحفظ، و-ling دائماً مع الأشخاص der.','Das Meeting fällt heute aus.=اجتماع اليوم ملغى.',PAIR),
  R('ett','n',4,'النهاية -ett: das','النهاية -ett محايدة. لا تخلطيها بـ -ette، فهي مؤنّثة: die Toilette.',
    'das Tablett=صينية التقديم;das Ballett=الباليه;das Etikett=الملصق على السلعة;das Kotelett=شريحة لحم بالعظم;das Skelett=الهيكل العظمي;das Parkett=الأرضية الخشبية;das Bett=السرير',
    'der Kadett=شخص (طالب عسكري)، والجنس الطبيعي أقوى;die Etikette=كلمة أخرى: آداب السلوك',
    {src:'Durrell',why:'معظمها من الفرنسية أو الإيطالية.',data:'في معجم التطبيق 75 من 78 كلمة محايدة، أي 96%.'}),
  S('das Etikett=الملصق;die Etikette=آداب السلوك;das Tablett=الصينية;die Tablette=حبّة الدواء','حرف واحد يغيّر الجنس والمعنى: -ett محايدة، و-ette مؤنّثة.','Nehmen Sie die Tablette nach dem Essen.=خذي حبّة الدواء بعد الأكل.',PAIR),
  R('o','n',2,'النهاية -o: das مع الأشياء اليومية','أسماء الأشياء والأماكن المنتهية بـ -o محايدة غالباً. لكن القاعدة ضعيفة خارج الكلمات اليومية.',
    'das Auto=السيارة;das Büro=المكتب;das Konto=الحساب;das Kino=السينما;das Studio=الاستوديو;das Tempo=السرعة;das Risiko=المخاطرة',
    'der Euro=من العملات;der Kakao=من المشروبات;der Zoo=اختصار der zoologische Garten;die Disko=اختصار die Diskothek;die Avocado=مؤنّثة، ومثلها die Mango',
    {src:'Durrell',why:'معظم الاستثناءات لها سبب من قاعدة أخرى: عملة أو مشروب أو اختصار.',data:'في معجم التطبيق كله 37% فقط من هذه الكلمات محايد، لأنه يعدّ أيضاً الأشخاص والرقصات والحيوانات.'}),
  R('kurz','',4,'الاختصار يأخذ جنس الكلمة الكاملة','ابحثي عن الكلمة الأخيرة في الاسم الكامل، فهي تحدّد الجنس.',
    'die EU=الاتحاد الأوروبي (die Union);der Lkw=الشاحنة (der Kraftwagen);die WG=السكن المشترك (die Gemeinschaft);die Uni=الجامعة (die Universität);der Akku=البطارية (der Akkumulator);das Abi=الثانوية العامة (das Abitur);die Kita=الحضانة (die Tagesstätte)',
    'das Foto=رغم die Fotografie، لأن الناس يفكّرون في das Bild;das Kino=رغم der Kinematograf;das Taxi=رغم der Taxameter',
    {src:'Duden، grammis',why:'حين ينسى الناس الكلمة الكاملة يستقلّ الاختصار عنها ويأخذ جنساً جديداً.'}),
  G_('Mein Handy ist aus. ___ Akku ist leer.','هاتفي مطفأ. البطارية فارغة.',['+Der','Die','Das'],'der Akku من der Akkumulator. أما die Batterie فمؤنّثة، لكنها كلمة أخرى.','Die Uni hat heute geschlossen.=الجامعة مغلقة اليوم.')]},

{id:'b2',lv:'B2',t:'الاشتقاق ينتج الجنس',d:L('الصفة حين تصبح اسماً، -t و-sel من الفعل، ومعنيان لكلمة واحدة'),steps:[
  R('adj','',4,'الصفة حين تصبح اسماً','للفكرة المجرّدة das: das Neue (الشيء الجديد). وللشخص حسب جنسه: der Deutsche، die Deutsche. وتبقى النهاية نهاية صفة: ein Deutscher، etwas Neues.',
    'das Gute=الخير، ما هو جيّد;das Wichtigste=الأهمّ;das Besondere=الشيء المميّز;der Bekannte=رجل من المعارف;die Bekannte=امرأة من المعارف;der Angestellte=الموظف;das Nein=كلمة «لا»: كل كلمة أخرى تصبح اسماً محايدة',
    'die Linke=اليد اليسرى أو اليسار السياسي: الاسم المحذوف die Hand أو die Seite;das Junge=صغير الحيوان، لكن der Junge هو الصبي',
    {src:'grammis، Durrell',why:'المحايد هو الجنس الافتراضي حين لا يوجد شخص ولا اسم محذوف. لذلك نقول أيضاً das Ich وdas Wenn und Aber.'}),
  G_('Ich habe heute etwas ___ gelernt.','تعلّمت اليوم شيئاً جديداً.',['+Neues','Neue','Neuer'],'بعد etwas صفة محايدة بنهاية -es: etwas Neues. أما Neue فبعد das: das Neue، وNeuer لرجل: ein Neuer.','Das Wichtigste kommt zum Schluss.=الأهمّ يأتي في النهاية.'),
  Q('ما الذي يجمع هذه الأسماء؟',['die Fahrt','die Schrift','die Ankunft','die Tat'],[
    ['+من فعل، مع -t في النهاية، وهي مؤنّثة','fahren → Fahrt، schreiben → Schrift، ankommen → Ankunft، tun → Tat.'],
    ['من جذر الفعل بلا نهاية، فهي كأختها der Kauf','لاحظي -t الزائدة: جذر fahren هو fahr، ثم أضيفت -t.'],
    ['كل كلمة تنتهي بـ -t مؤنّثة','غير صحيح: der Markt، das Amt، der Rest. الشرط أن تكون مشتقّة من فعل.']],
    'النهاية -t المضافة إلى الفعل تعطي اسماً مؤنّثاً في الغالب.','Die Ankunft verspätet sich.=يتأخّر الوصول.',FIND),
  R('t','f',3,'فعل مع -t: die','إذا كان الاسم من فعل وزادت فيه -t فهو مؤنّث غالباً. قارني: der Flug بلا -t، وdie Flucht مع -t.',
    'die Fahrt=الرحلة (fahren);die Sicht=الرؤية (sehen);die Schrift=الخطّ، الكتابة (schreiben);die Flucht=الهروب (fliehen);die Geburt=الولادة (gebären);die Ankunft=الوصول (ankommen);die Tat=الفعل (tun);die Last=الحِمل (laden)',
    'der Dienst=الخدمة (dienen);der Verlust=الخسارة (verlieren);der Frost=الصقيع (frieren);das Gift=السمّ (من geben): كان مؤنّثاً قديماً، وبقي ذلك في die Mitgift (المهر);das Gesicht=البادئة Ge- أقوى',
    {src:'Durrell',why:'هذه نهاية ألمانية قديمة لتكوين أسماء الأفعال، وكانت أسماؤها مؤنّثة.'}),
  S('der Flug=الرحلة الجوية;die Flucht=الهروب;der Verlust=الخسارة;die Sicht=الرؤية;das Gesicht=الوجه','جذر الفعل der، ومع -t غالباً die، ومع Ge- هنا das. وVerlust استثناء يُحفظ.','Die Sicht ist heute schlecht.=الرؤية سيئة اليوم.',PAIR),
  F('Für ihn war [die|der|das] Verlust seiner Arbeit eine Katastrophe.','كانت خسارة عمله كارثة عليه.','der Verlust مذكّر رغم أنه من verlieren مع -t. وهو هنا فاعل: der Verlust.','Der Dienst beginnt um sechs.=تبدأ الخدمة في السادسة.'),
  R('sel','n',2,'النهاية -sel: das، بشرط أن تجدي فعلاً','القاعدة تصحّ فقط حين يبقى فعل بعد حذف -sel: mitbringen، das Mitbringsel. أما الشكل وحده فلا يكفي.',
    'das Rätsel=اللغز (raten);das Mitbringsel=هدية صغيرة من السفر (mitbringen);das Überbleibsel=ما تبقّى (übrig bleiben);das Anhängsel=شيء معلّق أو تابع (anhängen);das Füllsel=الحشو (füllen);das Gerinnsel=الجلطة (gerinnen)',
    'der Schlüssel=هنا النهاية -el: من schließen;die Insel=لا فعل فيها;die Kapsel=لا فعل فيها;der Pinsel=لا فعل فيها;der Wechsel=المذكّر المقابل للفعل wechseln',
    {src:'Durrell',why:'النهاية -sel تعطي شيئاً ناتجاً عن الفعل.',data:'من كل الكلمات المنتهية بحروف sel في معجم التطبيق 15% فقط محايد. لذلك لا تكفي الحروف وحدها.'}),
  S('das Rätsel=اللغز;die Insel=الجزيرة;der Wechsel=التغيير;das Mitbringsel=هدية من السفر;die Kapsel=الكبسولة','das فقط حين تكون -sel مضافة إلى فعل: raten وmitbringen.','Das Rätsel ist schwer zu lösen.=حلّ هذا اللغز صعب.',PAIR),
  R('doppel','',1,'كلمة واحدة، جنسان، معنيان','هنا الأداة هي التي تفرّق بين المعنيين، وغالباً يختلف الجمع أيضاً. لا توجد قاعدة: احفظي كل زوج معاً.',
    'der See=البحيرة;die See=البحر;der Leiter=المدير;die Leiter=السلّم;die Steuer=الضريبة;das Steuer=المقود;das Gehalt=الراتب;der Gehalt=المحتوى، المضمون;der Kiefer=الفكّ;die Kiefer=شجرة الصنوبر;das Schild=اللافتة;der Schild=الدرع;der Verdienst=الدخل;das Verdienst=الفضل، الإنجاز;das Band=الشريط;der Band=المجلّد;die Band=الفرقة الموسيقية','',
    {src:'Duden',why:'بعضها كلمتان مختلفتا الأصل التقتا في الشكل، مثل der Kiefer وdie Kiefer. وبعضها كلمة واحدة انقسم معناها، مثل See. لاحظي الجمع: die Bänder، die Bände، die Bands.'}),
  Q('„Die Leiter steht im Keller.“ ما الذي في القبو؟',null,[['+السلّم','die Leiter هي السلّم، وجمعها die Leitern.'],['المدير','المدير مذكّر: der Leiter، وجمعه die Leiter.'],['المديرة','المديرة: die Leiterin.']],
    'الأداة die تكشف أن المقصود السلّم.','Der Leiter der Schule heißt Herr Kurz.=اسم مدير المدرسة السيد كورتس.',MEAN),
  G_('Der Fahrer verlor die Kontrolle und riss ___ Steuer herum.','فقد السائق السيطرة وأدار المقود بقوة.',['+das','die','den'],'das Steuer هو المقود. أما die Steuer فهي الضريبة، ولا تُدار باليد!','Die Steuer wird im Mai fällig.=تُستحقّ الضريبة في مايو.')]},

{id:'b2b',lv:'B2',t:'لغة العلم والجغرافيا',d:L('أجزاء يونانية، -in في الكيمياء، -at، الأنهار والأحجار'),steps:[
  R('griech','',4,'أجزاء يونانية تكشف الجنس','جزء الكلمة الأخير يوناني الأصل ويعطي الجنس دائماً تقريباً: -thek مؤنّث، و-gramm و-skop و-fon محايدة، و-log للأشياء مذكّر.',
    'die Bibliothek=المكتبة;die Diskothek=المرقص;das Programm=البرنامج;das Diagramm=الرسم البياني;das Mikroskop=المجهر;das Mikrofon=الميكروفون;der Dialog=الحوار;der Katalog=الكتالوج',
    'der Blog=ليست من هذه العائلة، بل من الإنجليزية Weblog، وتأتي أيضاً das Blog',
    {src:'Durrell',why:'هذه الأجزاء تعمل كالجزء الأخير في الكلمة المركّبة.',data:'في معجم التطبيق: -thek مؤنّثة في 21 من 21، و-gramm محايدة في 43 من 43، و-skop محايدة في 14 من 14.'}),
  S('das Teleskop=التلسكوب;die Videothek=متجر الأفلام;der Monolog=المونولوغ;das Autogramm=التوقيع التذكاري;die Hypothek=الرهن العقاري','انظري إلى الجزء الأخير فقط: -skop و-gramm محايدان، و-thek مؤنّث، و-log مذكّر.','Sie haben eine Hypothek aufgenommen.=أخذوا قرضاً برهن عقاري.'),
  Q('كلها تنتهي بـ -in، وليست نساء. ما القاعدة؟',['das Vitamin','das Insulin','das Koffein','das Benzin'],[
    ['+المواد الكيميائية بالنهاية -in محايدة','-in هنا نهاية علمية للمواد، لا نهاية المؤنّث.'],
    ['كل كلمة بالنهاية -in محايدة','لا: die Lehrerin وdie Medizin مؤنّثتان، وder Termin مذكّر.'],
    ['كل ما له علاقة بالصحة محايد','البنزين لا علاقة له بالصحة، وdie Medizin مؤنّثة.']],
    'اسألي أولاً: مادّة أم امرأة؟','Kaffee enthält Koffein.=تحتوي القهوة على الكافيين.',FIND),
  R('chem','n',3,'مادّة بالنهاية -in: das','النهاية نفسها لها وظيفتان: للنساء مؤنّثة، وللمواد محايدة. وهنا تُنطق طويلة ومشدّدة: Vitamin.',
    'das Vitamin=الفيتامين;das Protein=البروتين;das Insulin=الأنسولين;das Koffein=الكافيين;das Benzin=البنزين;das Nikotin=النيكوتين;das Adrenalin=الأدرينالين',
    'die Medizin=ليست مادّة كيميائية، بل من اللاتينية المؤنّثة medicina;die Disziplin=كذلك من اللاتينية disciplina;der Urin=مذكّر;der Rubin=حجر كريم;der Termin=ليست مادّة',
    {src:'Durrell',why:'في العلوم تُسمّى المواد بنهايات ثابتة، ومعظم هذه الأسماء محايد.'}),
  S('die Chemikerin=الكيميائية;das Protein=البروتين;der Termin=الموعد;die Medizin=الطبّ;das Nikotin=النيكوتين','امرأة: die. مادّة: das. وMedizin من اللاتينية المؤنّثة، وTermin يُحفظ.','Das Protein ist wichtig für die Muskeln.=البروتين مهمّ للعضلات.',PAIR),
  R('at','',2,'النهاية -at: شخص أم شيء؟','الأشخاص مذكّرون: der Kandidat. والأشياء محايدة في كثير من الكلمات: das Zitat. لكن الاستثناءات كثيرة.',
    'der Kandidat=المرشّح;der Soldat=الجندي;der Diplomat=الدبلوماسي;das Zitat=الاقتباس;das Resultat=النتيجة;das Referat=العرض الشفهي;das Zertifikat=الشهادة;das Plakat=الملصق',
    'der Apparat=في اللاتينية أيضاً مذكّر: apparatus;der Senat=في اللاتينية senatus مذكّر;der Salat=مذكّر;der Automat=مذكّر;die Heimat=كلمة ألمانية بنهاية قديمة، لا علاقة لها باللاتينية',
    {src:'Durrell',why:'كثير من الأشياء من اللاتينية المحايدة بالنهاية -atum، مثل citatum. أما ما كان ينتهي بـ -atus فبقي مذكّراً.',data:'في معجم التطبيق كله يتساوى المذكّر والمحايد تقريباً، فلا تعتمدي على الشكل وحده.'}),
  O('das Zitat=الاقتباس;das Resultat=النتيجة;das Plakat=الملصق;der Apparat=الجهاز','der Apparat مذكّر لأن أصله اللاتيني apparatus مذكّر، والثلاثة الأخرى أشياء محايدة.','Der Apparat funktioniert nicht mehr.=لم يعد الجهاز يعمل.','ثلاثة محايدة، وواحدة مذكّرة. أيها؟'),
  R('fluss','',3,'الأنهار: القريبة die، والبعيدة der','في ألمانيا وما حولها معظم الأنهار مؤنّث. أما الأنهار البعيدة فمذكّرة، إلا ما انتهى بـ -a أو -e.',
    'die Elbe=نهر الإلبه;die Donau=الدانوب;die Weser=نهر فيزر;die Spree=نهر شبريه في برلين;der Nil=النيل;der Euphrat=الفرات;der Tigris=دجلة;der Mississippi=الميسيسيبي',
    'der Rhein=كان مذكّراً في اللاتينية أيضاً: Rhenus;der Main=مذكّر، ومثله der Neckar وder Inn وder Lech;die Wolga=بعيد، لكن النهاية -a أقوى;die Themse=النهاية -e أقوى، ومثلها die Seine',
    {src:'Namengenus، Durrell',why:'النهر البعيد يأخذ جنس الكلمة العامة der Fluss. أما أسماء الأنهار الألمانية فأقدم من ذلك.'}),
  G_('Kairo liegt ___ Nil.','تقع القاهرة على النيل.',['+am','an der','im'],'der Nil مذكّر، فنقول am Nil (an dem). ونقول an der مع المؤنّث: Hamburg liegt an der Elbe. أما im فتعني داخل الماء.','Dresden liegt an der Elbe.=تقع دريسدن على نهر الإلبه.'),
  R('stein','m',3,'الأحجار والمعادن الكريمة: der','أسماء الصخور والأحجار الكريمة مذكّرة غالباً.',
    'der Diamant=الألماس;der Rubin=الياقوت;der Smaragd=الزمرّد;der Granit=الغرانيت;der Marmor=الرخام;der Basalt=البازلت;der Kalk=الكلس;der Bernstein=الكهرمان',
    'die Kohle=النهاية -e أقوى;die Kreide=النهاية -e أقوى;das Erz=الخام المعدني، ومنه المعادن مثل das Gold;die Lava=النهاية -a',
    {src:'grammis، Durrell',why:'الكلمة العامة der Stein (الحجر) تعطي جنسها. أما المعادن الفلزّية فمحايدة: das Gold، das Eisen.'}),
  S('der Marmor=الرخام;das Silber=الفضّة;die Kreide=الطباشير;der Smaragd=الزمرّد;das Eisen=الحديد','الحجر der، والفلزّ das، والنهاية -e تغلب المعنى: die Kreide.','Der Boden ist aus Marmor.=الأرضية من الرخام.')]},

{id:'c1',lv:'C1',t:'لماذا هذا الجنس بالذات؟',d:L('ثلاث قوى في الكلمات الأجنبية، وجنس لاتيني باقٍ، واستثناءات المركّب'),steps:[
  Q('في الفرنسية le garage وle massage مذكّران. فلماذا هما مؤنّثان في الألمانية؟',['die Garage','die Massage','die Etage','die Reportage'],[
    ['+لأن -e المنطوقة في آخرهما نهاية مؤنّثة في الألمانية','الشكل الألماني غلب الجنس الأصلي.'],
    ['لأن كل الكلمات الفرنسية تصبح مؤنّثة','لا: das Restaurant وder Balkon فرنسيتان أيضاً.'],
    ['لأن الكلمة الألمانية المقابلة مؤنّثة','لا يوجد مقابل واحد مؤنّث يفسّر الأربع معاً. ما يجمعها هو الشكل.']],
    'الكلمة الأجنبية تدخل نظام النهايات الألماني.','Die Massage hat gutgetan.=كان التدليك مفيداً.',FIND),
  R('lehn','',2,'الكلمة الأجنبية: ثلاث قوى تتنافس','1) الشكل: نهاية معروفة في الألمانية. 2) كلمة ألمانية قريبة في المعنى (Leitwort). 3) الجنس في اللغة الأصلية. لا ترتيب ثابتاً بينها، لكن ابدئي بالشكل.',
    'die Garage=الشكل: -e، رغم le garage;der Browser=الشكل: -er;die Fitness=الشكل: -ness مثل -heit;das Event=كلمة قريبة: das Ereignis;das Baby=كلمة قريبة: das Kind;der Rioja=كلمة قريبة: der Wein;das Virus=الأصل: محايد في اللاتينية',
    'das Business=رغم -ness في آخرها، فهي ليست صفة مع نهاية;der Grappa=من der Schnaps، ومن يعرف الإيطالية يقول die Grappa;das Restaurant=في الفرنسية مذكّر',
    {src:'grammis، Durrell',why:'لذلك يتردّد الناطقون أنفسهم في الكلمات الجديدة، ويستقرّ الجنس مع الوقت.'}),
  Q('ما القوّة التي تفسّر das Event؟',null,[['+كلمة قريبة في المعنى: das Ereignis','وبالطريقة نفسها جاءت das Happening.'],['نهاية الكلمة','النهاية -ent لا تكفي: der Student مذكّر، وdas Talent محايد.'],['الجنس في اللغة الأصلية','الإنجليزية لا تعرف جنساً نحوياً للأسماء.']],
    'حين لا يساعد الشكل، تفكّر اللغة بالمعنى.','Das Event war ausverkauft.=نفدت تذاكر الفعالية.','استنتجي'),
  S('die Coolness=البرود، الأناقة;das Business=الأعمال;die Fitness=اللياقة;die Etage=الطابق;das Image=الصورة لدى الناس','Coolness وFitness صفتان مع -ness. أما Business فكلمة كاملة. وEtage فرنسية بـ -e منطوقة، وImage إنجليزية بلا -e منطوقة.','Das Image der Firma hat gelitten.=تضرّرت صورة الشركة.',PAIR),
  R('latein','n',4,'مفرد بالنهاية -us وجمع بالنهاية -ra: das','معظم الكلمات بالنهاية -us مذكّرة. لكن مجموعة صغيرة كانت محايدة في اللاتينية وبقيت كذلك، ويكشفها الجمع: das Genus، die Genera.',
    'das Genus=الجنس النحوي (Genera);das Tempus=زمن الفعل (Tempora);das Korpus=مجموعة نصوص للبحث (Korpora);das Opus=العمل الفني (Opera);das Virus=الفيروس (Viren): محايد أيضاً في اللاتينية',
    'der Kasus=الحالة الإعرابية: مذكّر في اللاتينية، وجمعه die Kasus;der Bonus=جمعه Boni;der Modus=جمعه Modi;der Korpus=بمعنى جسم الأثاث أو الآلة;der Virus=شائعة في الكلام وفي الحاسوب، أما الطبّ فيفضّل das Virus',
    {src:'Duden، grammis',why:'النهاية -us في اللاتينية تخفي مجموعتين مختلفتين. والألمانية حافظت على الفرق.'}),
  S('das Tempus=زمن الفعل;der Kasus=الحالة الإعرابية;das Genus=الجنس النحوي;der Modus=الصيغة;der Numerus=العدد','مصطلحات القواعد نفسها: Tempus وGenus محايدتان لأن جمعهما Tempora وGenera، والبقية مذكّرة.','Das Deutsche hat drei Genera.=في الألمانية ثلاثة أجناس.',PAIR),
  R('mut','',1,'حين تخالف الكلمة المركّبة جزءها الأخير','قاعدة الجزء الأخير شبه قطعية، لكن ثلاث عائلات تخالفها. فلا تعمّمي: احفظي كل كلمة وحدها.',
    'die Demut=التواضع;die Anmut=الرشاقة;die Sanftmut=الوداعة;der Hochmut=التكبّر;der Übermut=الطيش;der Vorteil=الميزة;das Urteil=الحكم;das Gegenteil=العكس;die Antwort=الجواب، رغم das Wort;der Mittwoch=الأربعاء، رغم die Woche','',
    {src:'Duden، Durrell',why:'Demut كانت في الألمانية القديمة اسماً مؤنّثاً من صفة، لا مركّباً مع der Mut. وTeil نفسها لها جنسان: der Teil وdas Teil. وتبع Mittwoch بقية أيام الأسبوع.'}),
  S('der Hochmut=التكبّر;die Demut=التواضع;das Gegenteil=العكس;der Vorteil=الميزة;die Antwort=الجواب','لا الجزء الأخير ولا المعنى يكفي هنا. حتى الضدّان Hochmut وDemut يختلفان في الجنس.','Hochmut kommt vor dem Fall.=التكبّر يسبق السقوط (مثل ألماني).',EXC),
  F('Ich sehe darin nur [eine|einen|ein] Vorteil: Wir sparen Zeit.','لا أرى في ذلك إلا ميزة واحدة: نوفّر الوقت.','der Vorteil مذكّر، وفي Akkusativ: einen Vorteil. أما das Urteil وdas Gegenteil فمحايدتان: ein Urteil.','Das Urteil wird morgen verkündet.=يُعلن الحكم غداً.')]},

{id:'c2',lv:'C1–C2',t:'حين تختلف اللغة مع نفسها',d:'جنس يختلف بين البلدان، والكلمة والشخص، وما يقوله الصوت',steps:[
  R('region','',1,'ألمانيا والنمسا وسويسرا: أكثر من جواب صحيح','بعض الكلمات لها جنسان صحيحان في اللغة الفصحى، حسب البلد. استعملي ما تسمعينه حولك، ولا تصحّحي لغيرك.',
    'die E-Mail=في ألمانيا، وفي النمسا وسويسرا أيضاً das E-Mail;die SMS=في ألمانيا، وفي سويسرا غالباً das SMS;der Joghurt=في ألمانيا غالباً، وفي النمسا وسويسرا das Joghurt;die Cola=وفي الجنوب والنمسا وسويسرا أيضاً das Cola;das Radio=والجهاز في الجنوب والنمسا وسويسرا أيضاً der Radio;die Tram=وفي سويسرا das Tram','',
    {src:'VarGra، Duden، grammis',why:'كل منطقة اختارت قوّة مختلفة: die E-Mail من die Post، وdas E-Mail كأي كلمة أجنبية جديدة. الأول تفسير شائع، لا قاعدة.'}),
  Q('زميلة من زيورخ تكتب: „Ich schicke dir ein SMS.“ هل هذا خطأ؟',null,[['+لا، في سويسرا das SMS هي الصيغة الغالبة','اللغة الفصحى لها صيغ وطنية متساوية القيمة.'],['نعم، الصحيح eine SMS فقط','eine SMS هي الغالبة في ألمانيا، لكنها ليست الوحيدة الصحيحة.'],['نعم، الصحيح einen SMS','المذكّر ليس الصيغة المعتادة للرسالة في أي من البلدان الثلاثة.']],
    'اختلاف الجنس بين البلدان ليس خطأً.','In Zürich nimmt man das Tram.=في زيورخ يركبون الترام.','استنتجي'),
  R('sexus','',4,'الأداة تتبع الكلمة، لا الشخص','جنس الكلمة النحوي ثابت مهما كان الشخص: die Person قد تكون رجلاً. والأداة والصفة والضمير الموصول تتبع الكلمة دائماً. أما الضمير الشخصي البعيد فيجوز أن يتبع الشخص.',
    'das Mädchen=الفتاة: بسبب -chen;die Person=الشخص، رجلاً أو امرأة;die Geisel=الرهينة، رجلاً أو امرأة;das Opfer=الضحية;das Mitglied=العضو;der Mensch=الإنسان;der Gast=الضيف أو الضيفة',
    '',{src:'grammis',why:'Das Mädchen, das dort steht, sucht seine Mutter: كله محايد. ويجوز أيضاً ihre Mutter، لأن المتكلم يفكّر في الشخص. لكن die Mädchen للمفرد خطأ دائماً.'}),
  F('Das Mädchen, [die|das|der] nebenan wohnt, heißt Mia.','الفتاة التي تسكن بجوارنا اسمها ميا.','الضمير الموصول يتبع الكلمة لا الشخص: das Mädchen, das … . بعد ذلك يجوز أن نقول sie عن ميا.','Das Opfer, das gerettet wurde, ist ein Mann.=الضحية التي أُنقذت رجل.'),
  G_('Herr Weber ist ___ wichtigste Person im Team.','السيد فيبر أهمّ شخص في الفريق.',['+die','der','das'],'die Person مؤنّثة دائماً، حتى عن رجل. أما der فتتبع الشخص لا الكلمة، وهذا غير ممكن في الأداة.','Er war die einzige Geisel.=كان الرهينة الوحيدة.'),
  R('klang','',2,'ما يقوله الصوت: ميول لا قواعد','حين لا تساعد نهاية ولا معنى، يميل شكل الكلمة إلى جنس دون آخر: الكلمات من مقطع واحد أكثرها مذكّر، وكذلك المنتهية بـ -en (غير المصادر) وبـ -el. استعملي هذا ملاذاً أخيراً.',
    'der Knopf=الزرّ;der Knall=الدويّ;der Schwamm=الإسفنجة;der Traum=الحلم;der Trick=الحيلة;der Garten=الحديقة;der Ofen=الفرن;der Apfel=التفاحة',
    'das Knie=الركبة;die Hand=اليد;das Buch=الكتاب;die Nacht=الليل;das Kissen=الوسادة;die Gabel=الشوكة',
    {src:'Durrell',why:'درس الباحثان Köpcke وZubin هذه الميول: الناطقون يعطون كلمات مخترعة جنساً متشابهاً، أي أن الصوت يؤثّر دون أن يحسم.',data:'يذكر Durrell أن نحو 67% من كلمات المقطع الواحد مذكّر، و80% من المنتهية بـ -en، و60% من المنتهية بـ -el. أي أنك ستخطئين مرة من كل ثلاث في المقطع الواحد.'}),
  Q('كلمة لا تعرفينها: Schwall (دفقة ماء). لا نهاية ولا مجال معنى معروف. ما أفضل تخمين؟',null,[['+der، مع احتمال خطأ حقيقي','مقطع واحد، والأغلبية مذكّرة. والصحيح فعلاً der Schwall.'],['das، لأنه شيء','المعنى «شيء» لا يعطي جنساً.'],['die، لأن المؤنّث أكثر الأجناس في المعجم','صحيح أن المؤنّث كثير بفضل نهايات مثل -ung، لكن هذه الكلمة بلا نهاية.']],
    'خمّني بحسب شكل الكلمة، ثم تحقّقي في المعجم.','Ein Schwall Wasser kam aus dem Rohr.=خرجت دفقة ماء من الأنبوب.','استنتجي'),
  S('der Traum=الحلم;das Knie=الركبة;die Nacht=الليل;der Knopf=الزرّ;das Kissen=الوسادة','الميل الصوتي يصيب في Traum وKnopf، ويخطئ في Knie وNacht وKissen. لهذا لا نسمّيه قاعدة.','Mir tut das Knie weh.=تؤلمني ركبتي.',EXC)]}
];
/* the nouns of the exercises, so that a mistake here also stands in the list of mistakes and is practised there */
G.extra=G.course.flatMap(c=>c.steps.flatMap(s=>s.k==='w'?[[...s.w,s.why]]:[]));
})();
