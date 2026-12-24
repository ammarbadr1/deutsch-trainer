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
