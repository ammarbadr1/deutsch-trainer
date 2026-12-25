/* The map of «مهارات» (js/skillmap.js, docs/engine.md): the districts of the town, in the order the bus reaches them.
   stages: {id, de: name on the town sign, ar, topics: LANG.TOPICS ids whose bank texts lie there}. Ids are kept with the learner's progress: never change them.
   Every topic of the bank belongs to exactly one stage (tests/skillmap.test.mjs).
   houses: for each topic the buildings beside its stops, [shape, sign, colour]; shapes are drawn in js/skillmap.js. */
LANG.MAP={
 stages:[
  {id:'health',de:'Gesundheit',ar:'الصحة والمواعيد',topics:['arzt','apotheke','termin']},
  {id:'town',de:'Stadtmitte',ar:'في المدينة',topics:['einkaufen','verkehr','freizeit']},
  {id:'home',de:'Wohnviertel',ar:'البيت والجيران',topics:['alltag','wohnung','nachbarn']},
  {id:'office',de:'Rathausplatz',ar:'الدوائر والرسائل',topics:['amt','brief','anerkennung']},
  {id:'school',de:'Schulviertel',ar:'الروضة والمدرسة والجامعة',topics:['kita','elternabend','uni']},
  {id:'work',de:'Gewerbepark',ar:'العمل والمهنة',topics:['bewerbung','arbeit','beruf']},
  {id:'forum',de:'Marktplatz',ar:'الرأي والنقاش',topics:['praesentation','meinung','frei']}],
 houses:{
  arzt:[['gable','ARZTPRAXIS','#1f8fff'],['block','KLINIK','#e2231a']],apotheke:[['shop','APOTHEKE','#e2231a'],['shop','DROGERIE','#14a873']],termin:[['gable','ZAHNARZT','#14a873'],['block','AUGENARZT','#3c86b8']],
  einkaufen:[['awning','MARKT','#14a873'],['shop','BÄCKEREI','#b9722d']],verkehr:[['hall','BAHNHOF','#1457a8'],['shop','FAHRSCHULE','#1f8fff']],freizeit:[['block','HALLENBAD','#1f8fff'],['awning','CAFÉ','#d9553f']],
  alltag:[['shop','FRISEUR','#c2417c'],['shop','WASCHSALON','#1f8fff']],wohnung:[['timber','','#7a4a2c'],['block','WOHNUNGEN','#3c86b8']],nachbarn:[['timber','','#8c2f28'],['gable','NR. 12','#7a4a2c']],
  amt:[['tower','RATHAUS','#8c2f28'],['block','BÜRGERAMT','#1457a8']],brief:[['post','POST','#ffcc00'],['shop','KOPIERLADEN','#5b6472']],anerkennung:[['columns','BERATUNG','#1457a8'],['tower','KAMMER','#3c86b8']],
  kita:[['gable','KITA','#ff6a3d'],['awning','SPIELZEUG','#ff6a3d']],elternabend:[['block','SCHULE','#d9553f'],['hall','TURNHALLE','#14a873']],uni:[['columns','UNIVERSITÄT','#8c2f28'],['block','BIBLIOTHEK','#7a4a2c']],
  bewerbung:[['office','JOBCENTER','#e2231a'],['office','PERSONAL','#14a873']],arbeit:[['office','BÜRO','#1457a8'],['factory','WERKSTATT','#d9553f']],beruf:[['factory','FABRIK','#3c86b8'],['awning','GÄRTNEREI','#14a873']],
  praesentation:[['columns','MUSEUM','#b9722d'],['hall','KONGRESS','#1457a8']],meinung:[['office','ZEITUNG','#151515'],['hall','THEATER','#8c2f28']],frei:[['awning','CAFÉ','#d9553f']]}
};

/* «تكلّم» as a map (js/talkmap.js): one person for every topic of LANG.TOPICS, in front of the topic's first house.
   {name, ar: short label, say: the person's first words, do: what the learner has to do there, sex, c: colour of the stop, look}
   The person must fit the role that LANG.TOPICS gives the trainer. look: s skin a–d, h hair (short bald bun bob long curly afro), hc its colour, top clothes, x extra, m moustache.
   exam: the last stop on the map of the calls, with the parts of LANG.EXAM. */
LANG.MAP.people={
 arzt:{name:'Dr. Weber',ar:'عند الطبيب',say:'Guten Tag! Was fehlt Ihnen?',do:'أنتِ عند الطبيبة. صفي لها ما يؤلمكِ ومنذ متى.',sex:'f',c:'#1f8fff',look:{s:'a',h:'bun',hc:'#6b3d22',top:'#fff',x:'steth'}},
 apotheke:{name:'Frau Yılmaz',ar:'في الصيدلية',say:'Haben Sie ein Rezept?',do:'أنتِ في الصيدلية. اطلبي دواءً واسألي كيف تأخذينه.',sex:'f',c:'#e2231a',look:{s:'b',h:'long',hc:'#2a1c18',top:'#fff',x:'cross'}},
 termin:{name:'Frau Lang',ar:'حجز موعد',say:'Wann passt es Ihnen?',do:'تتصلين بعيادة. احجزي موعداً أو غيّري موعدكِ.',sex:'f',c:'#14a873',look:{s:'a',h:'bob',hc:'#d9a441',top:'#1457a8',x:'headset'}},
 einkaufen:{name:'Herr Rossi',ar:'التسوّق',say:'Was darf es sein?',do:'أنتِ في السوق. اشتري ما تحتاجينه واسألي عن السعر.',sex:'m',c:'#d98a1c',look:{s:'b',h:'short',hc:'#3b2a20',top:'#14a873',x:'cap',m:1}},
 verkehr:{name:'Frau Schulz',ar:'المواصلات',say:'Wohin möchten Sie?',do:'أنتِ عند شبّاك التذاكر. اشتري تذكرة واسألي عن موعد القطار.',sex:'f',c:'#1457a8',look:{s:'a',h:'bob',hc:'#8a3b1e',top:'#3c86b8',x:'tie'}},
 freizeit:{name:'Tarik',ar:'الهوايات',say:'Was machst du am Wochenende?',do:'تتعرّفين إلى شخص جديد. احكي عن هواياتكِ وعن عطلة نهاية الأسبوع.',sex:'m',c:'#d9553f',look:{s:'c',h:'curly',hc:'#1d1512',top:'#1f8fff'}},
 alltag:{name:'Mia',ar:'الحياة اليومية',say:'Na, wie war dein Tag?',do:'تلتقين صديقة. احكي لها عن يومكِ وعن عائلتكِ.',sex:'f',c:'#c2417c',look:{s:'d',h:'afro',hc:'#17100d',top:'#ffcc00'}},
 wohnung:{name:'Herr Krüger',ar:'السكن والمؤجّر',say:'Worum geht es bei der Wohnung?',do:'تتحدّثين مع المؤجّر. اسألي عن شقة أو أبلغيه عن عطل.',sex:'m',c:'#7d5bd6',look:{s:'a',h:'bald',hc:'#9aa1a8',top:'#5b6472',x:'glasses',m:1}},
 nachbarn:{name:'Frau Hoffmann',ar:'مع الجيران',say:'Hallo! Alles gut bei Ihnen?',do:'تلتقين جارتكِ عند الدرج. تبادلي معها حديثاً قصيراً.',sex:'f',c:'#b9722d',look:{s:'a',h:'bun',hc:'#c9ccd1',top:'#c2417c',x:'glasses'}},
 amt:{name:'Frau Neumann',ar:'في الدائرة',say:'Haben Sie einen Termin?',do:'أنتِ في دائرة حكومية. قولي ماذا تحتاجين واسألي عن الأوراق المطلوبة.',sex:'f',c:'#8c2f28',look:{s:'a',h:'bob',hc:'#2a1c18',top:'#d9a441',x:'glasses'}},
 brief:{name:'Jonas',ar:'رسالة رسمية',say:'Was steht in dem Brief?',do:'وصلتكِ رسالة رسمية. تحدّثي عنها وقولي ماذا عليكِ أن تفعلي.',sex:'m',c:'#e0a800',look:{s:'a',h:'short',hc:'#b9722d',top:'#1457a8',x:'letter'}},
 anerkennung:{name:'Frau Aziz',ar:'الاعتراف بالشهادات',say:'Welchen Abschluss haben Sie?',do:'أنتِ في مكتب استشارة. اسألي كيف تعترف ألمانيا بشهادتكِ.',sex:'f',c:'#1457a8',look:{s:'b',h:'long',hc:'#3b2a20',top:'#14a873',x:'glasses'}},
 kita:{name:'Frau Lehmann',ar:'الروضة',say:'Wie geht es Ihrem Kind heute?',do:'أنتِ في الروضة. تحدّثي مع المربّية عن يوم الطفل.',sex:'f',c:'#ff6a3d',look:{s:'a',h:'curly',hc:'#a8481f',top:'#ffcc00'}},
 elternabend:{name:'Frau Becker',ar:'معلّمة الطفل',say:'Schön, dass Sie da sind!',do:'أنتِ في المدرسة. اسألي المعلّمة عن مستوى الطفل في الصف.',sex:'f',c:'#0f9a68',look:{s:'a',h:'long',hc:'#d9a441',top:'#8c2f28',x:'glasses'}},
 uni:{name:'Frau Okafor',ar:'الدراسة والتدريب',say:'Was möchten Sie studieren?',do:'أنتِ عند مستشارة الدراسة. اسألي عن الجامعة أو التدريب المهني.',sex:'f',c:'#8c2f28',look:{s:'d',h:'bun',hc:'#17100d',top:'#3c86b8'}},
 bewerbung:{name:'Frau Brandt',ar:'مقابلة عمل',say:'Erzählen Sie etwas über sich!',do:'أنتِ في مقابلة عمل. قدّمي نفسكِ وتحدّثي عن خبرتكِ.',sex:'f',c:'#e2231a',look:{s:'a',h:'bob',hc:'#6b3d22',top:'#2c4262',x:'collar'}},
 arbeit:{name:'Herr Nguyen',ar:'زملاء العمل',say:'Hast du kurz Zeit?',do:'أنتِ في العمل. تحدّثي مع زميل عن مهمّة أو عن موعد الدوام.',sex:'m',c:'#1457a8',look:{s:'b',h:'short',hc:'#17100d',top:'#d9553f'}},
 beruf:{name:'Herr Vogt',ar:'مهنتي',say:'Was genau machen Sie beruflich?',do:'تتحدّثين مع شخص من مهنتكِ. اشرحي عملكِ واستخدمي كلمات تخصّصكِ.',sex:'m',c:'#3c86b8',look:{s:'a',h:'bald',hc:'#6b3d22',top:'#ff6a3d',x:'helmet'}},
 praesentation:{name:'Frau Santos',ar:'عرض موضوع',say:'Welches Thema haben Sie gewählt?',do:'قدّمي موضوعاً من الحياة اليومية، ثم أجيبي عن الأسئلة.',sex:'f',c:'#b9722d',look:{s:'c',h:'long',hc:'#1d1512',top:'#7d5bd6'}},
 meinung:{name:'Lukas',ar:'الرأي والنقاش',say:'Was denkst du darüber?',do:'ناقشي موضوعاً يومياً. قولي رأيكِ واذكري السبب.',sex:'m',c:'#7d5bd6',look:{s:'a',h:'curly',hc:'#d9a441',top:'#14a873',x:'glasses'}},
 frei:{name:'Nora',ar:'حديث حرّ',say:'Worüber möchtest du reden?',do:'أنتِ في المقهى. تحدّثي عن أي موضوع يهمّكِ.',sex:'f',c:'#d9553f',look:{s:'b',h:'bun',hc:'#2a1c18',top:'#ffcc00'}}
};
LANG.MAP.exam={de:'Prüfungszentrum',ar:'الامتحان الشفهي',house:['columns','PRÜFUNG','#1457a8']};
