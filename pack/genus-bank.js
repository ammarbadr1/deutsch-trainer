/* genus-bank.js — der, die or das? Words for the exercise «جنس الكلمة» (js/genus.js, docs/engine.md). Nouns with two genders are left out
   on purpose. «+» marks where a compound is put together: its last part decides the gender.
   Each word becomes [word, gender, meaning, why]. */
(()=>{
'use strict';
const LANG=window.LANG;
/* endings that tell the gender: shown after the answer when they fit the word */
const ENDINGS=[
  [/(ung|heit|keit|schaft|ion|tät)$/,'f',e=>`الكلمات المنتهية بـ ‎-${e}‎ مؤنّثة دائماً تقريباً.`],
  [/(chen|lein)$/,'n',e=>`الكلمات المنتهية بـ ‎-${e}‎ (للتصغير) محايدة دائماً.`],
  [/(ment|um)$/,'n',e=>`الكلمات المنتهية بـ ‎-${e}‎ محايدة غالباً.`],
  [/(ismus|ling|or)$/,'m',e=>`الكلمات المنتهية بـ ‎-${e}‎ مذكّرة.`],
  [/(ei|ik|ie|ur|enz|anz)$/,'f',e=>`الكلمات المنتهية بـ ‎-${e}‎ مؤنّثة غالباً.`],
  [/[a-z](in)$/,'f',()=>'المهن والأشخاص بالنهاية ‎-in‎ مؤنّثة.'],
  [/[a-zß](e)$/,'f',()=>'معظم الكلمات المنتهية بـ ‎-e‎ مؤنّثة.'],
  [/(er)$/,'m',()=>'كثير من الكلمات المنتهية بـ ‎-er‎ مذكّرة.']];
const ART={m:'der',f:'die',n:'das'};
const why=(raw,g)=>{
  if(raw.includes('+')){const p=raw.split('+').pop();return`في الكلمة المركّبة يحدّد الجزء الأخير الجنس: ‎${ART[g]} ${p[0].toUpperCase()+p.slice(1)}‎.`}
  for(const[re,x,t]of ENDINGS){const m=raw.match(re);if(m&&x===g)return t(m[1])}
  if(/^Ge(?!ld)/.test(raw)&&g==='n')return'كثير من الكلمات التي تبدأ بـ ‎Ge-‎ محايدة.';
  if(/[^e]e$/.test(raw))return'استثناء: معظم الكلمات المنتهية بـ ‎-e‎ مؤنّثة، أما هذه فلا.';
  return''};
/* 'Wort=المعنى;…' for each gender */
const W=(m,f,n)=>[[m,'m'],[f,'f'],[n,'n']].flatMap(([s,g])=>s.split(';').map(x=>{const[w,ar]=x.trim().split('=');return[w.replace('+',''),g,ar,why(w,g)]}));
/* ---------- the learner's own words ---------- */
const GEN={der:'m',die:'f',das:'n'},FEM=/(ung|heit|keit|schaft|ion|tät|ei|ik|ie|ur|enz|anz|in)$/;
/* all nouns of the dictionary with their genders, in one file of our own (tools/genus-nouns.mjs), fetched once when the exercise opens */
let nouns=null,loading=null;
const ready=()=>loading||(loading=fetch('pack/genus-nouns.txt').then(r=>{if(!r.ok)throw new Error('genus-nouns '+r.status);return r.text()}).then(t=>{
  const map=new Map();
  for(const l of t.split('\n')){const m=l.match(/^([mfn]+) (.*)$/);if(!m)continue;let p='';for(const x of m[2].matchAll(/(\d)(\D+)/g)){p=p.slice(0,+x[1])+x[2];map.set(p,m[1])}}
  if(!map.size)throw new Error('genus-nouns empty');nouns=map}).catch(e=>{loading=null;throw e}));
/* is it the plural of a noun of the list? (Preise, Flüge, Häuser, Autos) */
const plural=w=>{for(const e of['e','en','n','er','s','se','nen','']){if(e&&!w.endsWith(e))continue;const b=w.slice(0,w.length-e.length);if(b.length<2)continue;
  if(b!==w&&nouns.has(b))return true;
  const i=Math.max(b.lastIndexOf('ä'),b.lastIndexOf('ö'),b.lastIndexOf('ü'));if(i>0&&nouns.has(b.slice(0,i)+{ä:'a',ö:'o',ü:'u'}[b[i]]+b.slice(i+1)))return true}
  return false};
/* a saved word → [noun, gender, meaning's why], or null when it is no single noun in the singular or the gender is not certain.
   The list decides; a compound it lacks is decided by its last part. While the list is missing, only what the article shows for certain counts */
const of=de=>{
  const m=String(de||'').trim().match(/^(?:(der|die|das)\s+)?([A-ZÄÖÜ][A-Za-zÄÖÜäöüß-]+)$/);if(!m)return null;
  const[,art,w]=m,g=GEN[art],gs=nouns&&nouns.get(w);
  if(gs){const x=g||(gs.length===1?gs:'');return x&&gs.includes(x)?[w,x,why(w,x)]:null}
  if(!g)return null;
  if(nouns&&g==='f'&&plural(w))return null;
  if(nouns)for(let i=2;i<=w.length-3;i++){const p=w[i].toUpperCase()+w.slice(i+1),has=nouns.get(p);if(g==='f'&&!has&&p.length>3&&plural(p))return null;
    if((has||'').includes(g))return[w,g,why(w.slice(0,i)+'+'+w.slice(i),g)]}
  return g==='f'&&!FEM.test(w)?null:[w,g,why(w,g)]}; // «die» may be a plural
LANG.GENUS={of,ready,
  tip:'احفظ كل اسم مع أداته ولونه: لا تقل Tisch بل der Tisch. وجنس الكلمة في الألمانية لا علاقة له بجنسها في العربية: الشمس die Sonne لكن القمر der Mond.',
  none:'لا توجد قاعدة تكشف جنس هذه الكلمة: احفظها مع أداتها.',
  rules:[
    ['f','النهايات ‎-ung, -heit, -keit, -schaft, -ion, -tät‎ مؤنّثة دائماً تقريباً.',[['-ung','die Wohnung','die Rechnung'],['-heit','die Freiheit','die Krankheit'],['-keit','die Möglichkeit','die Süßigkeit'],['-schaft','die Freundschaft','die Mannschaft'],['-ion','die Information','die Station'],['-tät','die Universität','die Qualität']]],
    ['f','المهن والأشخاص بالنهاية ‎-in‎ مؤنّثة.',['die Lehrerin','die Ärztin']],
    ['f','معظم الكلمات المنتهية بـ ‎-e‎ مؤنّثة.',['die Lampe','die Schule','die Straße']],
    ['f','النهايات ‎-ei, -ik, -ie, -ur, -enz, -anz‎ مؤنّثة غالباً.',[['-ei','die Bäckerei','die Polizei'],['-ik','die Musik','die Technik'],['-ie','die Energie','die Biologie'],['-ur','die Natur','die Kultur'],['-enz','die Konferenz','die Intelligenz'],['-anz','die Toleranz','die Distanz']]],
    ['m','الأيام والشهور والفصول ومعظم كلمات الطقس مذكّرة.',[['الأيام','der Montag','der Sonntag'],['الشهور','der Mai','der Juli'],['الفصول','der Sommer','der Winter'],['الطقس','der Regen','der Schnee']]],
    ['m','النهايات ‎-ling, -ismus, -or‎ مذكّرة، وكذلك كثير من الكلمات المنتهية بـ ‎-er‎.',[['-ling','der Lehrling','der Frühling'],['-ismus','der Tourismus','der Optimismus'],['-or','der Motor','der Doktor'],['-er','der Koffer','der Computer']]],
    ['n','النهايتان ‎-chen‎ و‎-lein‎ (للتصغير) محايدتان دائماً.',[['-chen','das Mädchen','das Brötchen'],['-lein','das Büchlein','das Tischlein']]],
    ['n','النهايتان ‎-ment‎ و‎-um‎ محايدتان غالباً، وكذلك كثير من الكلمات التي تبدأ بـ ‎Ge-‎.',[['-ment','das Medikament','das Dokument'],['-um','das Museum','das Zentrum'],['Ge-','das Gemüse','das Geschenk']]],
    ['n','الأفعال المستعملة كأسماء محايدة دائماً.',['das Essen','das Schwimmen']],
    ['','في الكلمة المركّبة يحدّد الجزء الأخير الجنس.',['das Haus','die Haustür','der Hausschlüssel']]],
  cats:[{g:'m',de:'der',ar:'مذكّر'},{g:'f',de:'die',ar:'مؤنّث'},{g:'n',de:'das',ar:'محايد'}],
  show:(w,g)=>ART[g]+' '+w,
  words:{
A1:W('Tisch=الطاولة;Stuhl=الكرسي;Schlüssel=المفتاح;Apfel=التفاحة;Käse=الجبن;Kaffee=القهوة;Tee=الشاي;Mann=الرجل;Bruder=الأخ;Zug=القطار;Bus=الحافلة;Tag=اليوم;Löffel=الملعقة;Hund=الكلب;Schrank=الخزانة;Name=الاسم',
 'Lampe=المصباح;Tür=الباب;Tasche=الحقيبة;Milch=الحليب;Frau=المرأة;Schwester=الأخت;Straße=الشارع;Stadt=المدينة;Uhr=الساعة;Schule=المدرسة;Sonne=الشمس;Katze=القطة;Gabel=الشوكة;Woche=الأسبوع;Hand=اليد;Wohnung=الشقة',
 'Haus=البيت;Buch=الكتاب;Kind=الطفل;Brot=الخبز;Wasser=الماء;Auto=السيارة;Bett=السرير;Fenster=النافذة;Zimmer=الغرفة;Bild=الصورة;Mädchen=الفتاة;Ei=البيضة;Messer=السكين;Jahr=السنة;Geld=المال;Hemd=القميص'),
A2:W('Kühl+schrank=الثلاجة;Bahn+hof=محطة القطار;Arzt=الطبيب;Urlaub=الإجازة;Regen=المطر;Schnee=الثلج;Berg=الجبل;Koffer=حقيبة السفر;Brief=الرسالة;Geburts+tag=عيد الميلاد;Führer+schein=رخصة القيادة;Platz=المكان / الساحة;Fuß=القدم;Bauch=البطن;Rock=التنورة;Preis=السعر',
 'Apotheke=الصيدلية;Fahr+karte=تذكرة السفر;Rechnung=الفاتورة;Küche=المطبخ;Treppe=الدرج;Prüfung=الامتحان;Reise=الرحلة;Krankheit=المرض;Brücke=الجسر;Wolke=الغيمة;Nase=الأنف;Bäckerei=المخبز;Hose=البنطال;Post=البريد;Information=المعلومة;Insel=الجزيرة',
 'Kranken+haus=المستشفى;Fahr+rad=الدراجة;Flug+zeug=الطائرة;Rezept=الوصفة;Geschenk=الهدية;Gemüse=الخضار;Restaurant=المطعم;Wetter=الطقس;Büro=المكتب;Hotel=الفندق;Kleid=الفستان;Ohr=الأذن;Museum=المتحف;Medikament=الدواء;Schiff=السفينة;Licht=الضوء'),
B1:W('Vertrag=العقد;Antrag=الطلب;Arbeits+platz=مكان العمل;Kollege=الزميل;Nachbar=الجار;Erfolg=النجاح;Unfall=الحادث;Vorschlag=الاقتراح;Eindruck=الانطباع;Bildschirm=الشاشة;Motor=المحرّك;Lehrling=المتدرّب',
 'Bewerbung=طلب التوظيف;Erfahrung=الخبرة;Gesundheit=الصحة;Freundschaft=الصداقة;Verspätung=التأخير;Umwelt=البيئة;Miete=الإيجار;Versicherung=التأمين;Möglichkeit=الإمكانية;Meinung=الرأي;Angst=الخوف;Kranken+kasse=صندوق التأمين الصحي',
 'Gespräch=المحادثة;Ergebnis=النتيجة;Angebot=العرض;Zeugnis=الشهادة;Einkommen=الدخل;Gepäck=الأمتعة;Dorf=القرية;Mitglied=العضو;Konto=الحساب;Ziel=الهدف;Problem=المشكلة;Formular=الاستمارة'),
B2:W('Fortschritt=التقدّم;Nachteil=العيب;Zweifel=الشك;Mangel=النقص;Verbraucher=المستهلك;Klima+wandel=التغيّر المناخي;Beitrag=المساهمة;Einfluss=التأثير;Wider+spruch=التناقض / الاعتراض;Tourismus=السياحة',
 'Verantwortung=المسؤولية;Wirtschaft=الاقتصاد;Gesellschaft=المجتمع;Ursache=السبب;Folge=النتيجة;Fähigkeit=القدرة;Forschung=البحث العلمي;Technik=التقنية;Konferenz=المؤتمر;Mehrheit=الأغلبية',
 'Verfahren=الإجراء;Gesetz=القانون;Bedürfnis=الحاجة;Verhalten=السلوك;Unternehmen=الشركة;Vertrauen=الثقة;Argument=الحجّة;Eigentum=الملكية;Risiko=المخاطرة;Merkmal=السمة'),
C1:W('Aufwand=الجهد / التكلفة;Anspruch=الحق / المطلب;Wohlstand=الرخاء;Zusammenhang=السياق / الترابط;Verzicht=التخلّي;Umgang=التعامل;Entwurf=المسودّة;Optimismus=التفاؤل',
 'Nachhaltigkeit=الاستدامة;Auseinandersetzung=الجدال / المواجهة;Abhängigkeit=التبعية;Kompetenz=الكفاءة;Hürde=العقبة;Maßnahme=الإجراء;Identität=الهوية;Bereitschaft=الاستعداد',
 'Bewusstsein=الوعي;Ausmaß=المدى / الحجم;Gleichgewicht=التوازن;Phänomen=الظاهرة;Wachstum=النمو;Engagement=الالتزام / النشاط;Vorurteil=الحكم المسبق;Gutachten=تقرير الخبير'),
C2:W('Vorbehalt=التحفّظ;Scharfsinn=الفطنة;Reichtum=الثروة;Irrtum=الخطأ / الوهم;Hochmut=التكبّر;Zwiespalt=التمزّق الداخلي;Inbegriff=التجسيد الكامل;Abgrund=الهاوية',
 'Willkür=التعسّف;Zuversicht=الثقة بالمستقبل;Demut=التواضع;Muße=وقت الفراغ الهادئ;Ambivalenz=ازدواج المشاعر;Einsicht=الإدراك;Ehrfurcht=الإجلال;Gunst=الحظوة',
 'Unbehagen=عدم الارتياح;Dilemma=المعضلة;Gewissen=الضمير;Pathos=الخطاب الحماسي;Ansehen=المكانة / السمعة;Wagnis=المجازفة;Trugbild=الوهم / الصورة الخادعة;Gemüt=الطبع / الوجدان')}
};
})();
