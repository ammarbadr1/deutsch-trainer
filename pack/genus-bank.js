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
LANG.GENUS={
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
