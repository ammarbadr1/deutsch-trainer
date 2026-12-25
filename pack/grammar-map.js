/* grammar-map.js — the knowledge graph of German grammar for the Grammar Learning Engine (js/gle-*.js, docs/grammar-engine.md).
   Every unit of the course is a concept here; `ready:true` means that its skills, questions and lesson are written as well. The others are
   an outline: they carry the relations, so that a finished rule can already say what it builds on and where it leads.
   Names of units are not repeated: they come from LANG.GRAMMAR. Relations read «from needs to». Check: node tools/check-grammar.mjs */
(()=>{
'use strict';
const T=(ar,de)=>({ar,de}),concepts=[],relations=[];
/* grammar_id, unit, what it needs (! = cannot do without it), related, leads to */
const U=(id,level,i,needs='',related='',leads='',x={})=>{const[de,ar]=LANG.GRAMMAR[level][i];concepts.push({grammar_id:id,name:T(ar,de),level,units:[[level,i]],...x});rel(id,needs,related,leads)};
const X=(id,level,ar,de,needs='',related='',leads='',x={})=>{concepts.push({grammar_id:id,name:T(ar,de),level,units:[],...x});rel(id,needs,related,leads)};
function rel(from,needs,related,leads){for(const n of needs.split(' ').filter(Boolean)){const hard=n.startsWith('!'),[to,sk]=n.replace('!','').split(':');relations.push({from,to,type:hard?'hard_prerequisite':'soft_prerequisite',...(sk?{skills:sk.split(',')}:{})})}
  for(const to of related.split(' ').filter(Boolean))relations.push({from,to,type:'related_concept'});for(const to of leads.split(' ').filter(Boolean))relations.push({from,to,type:'advanced_extension'})}

/* ---------- A1 ---------- */
X('personalpronomen','A1','الضمائر الشخصية','Personalpronomen','','','possessivartikel',{units:[['A1','0']]}); // the lesson before the first unit (D.COURSE_START)
U('praesens','A1',0,'personalpronomen','','praeteritum',{skills:['praesens.endings']});
X('werden-praesens','A1','الفعل werden في الحاضر','Das Verb werden im Präsens','!praesens','','passiv-praesens futur',{skills:['werden.present.forms']});
U('artikel','A1',1,'','','adjektivdeklination');
U('akkusativ','A1',2,'!artikel !praesens','','dativ',{skills:['kasus.akkusativ.object','satz.subject']});
U('fragen','A1',3,'!praesens','satzklammer');
U('modalverben','A1',4,'!praesens','satzklammer','modalverben-subjektiv');
X('satzklammer','A1','ترتيب الجملة: الفعل ثانياً والجزء الثاني في الآخر','Wortstellung: Verb auf Position 2, zweiter Teil am Ende','!praesens','modalverben trennbare-verben','satzgefuege',{skills:['wortstellung.klammer']});
U('trennbare-verben','A1',5,'!praesens','satzklammer');
U('possessivartikel','A1',6,'!artikel','','genitiv');
U('negation','A1',7,'!artikel','akkusativ');
/* ---------- A2 ---------- */
X('partizip-ii','A2','التصريف الثالث (Partizip II)','Partizip II','!praesens trennbare-verben','','partizipien-adjektiv',{skills:['partizip2.formation']});
U('perfekt','A2',0,'!praesens satzklammer','praeteritum-sein-haben partizip-ii','praeteritum');
U('dativ','A2',1,'!artikel !akkusativ','','genitiv',{skills:['kasus.dativ.forms']});
U('wechselpraepositionen','A2',2,'!akkusativ !dativ','','verben-praepositionen');
U('weil-dass','A2',3,'!praesens satzklammer','wenn','obwohl-als-damit satzgefuege');
U('wenn','A2',4,'!weil-dass','','konjunktiv-ii');
U('komparativ','A2',5,'praesens','','zweiteilige-konnektoren');
U('reflexiv','A2',6,'!akkusativ dativ','','verben-praepositionen');
U('praeteritum-sein-haben','A2',7,'!modalverben','perfekt','praeteritum');
concepts.push({grammar_id:'verbtypen',name:T('الأفعال النظامية والشاذة والمنفصلة','Regelmäßige, unregelmäßige und trennbare Verben'),level:'A2',units:[['A2','x4']]});rel('verbtypen','!praesens !trennbare-verben perfekt','partizip-ii','praeteritum passiv-praesens'); // the unit a2-x4 (D.COURSE_EXTRA)
/* ---------- B1 ---------- */
U('praeteritum','B1',0,'!praesens praeteritum-sein-haben perfekt','','passiv-perfekt-modal');
U('relativsaetze','B1',1,'!akkusativ !dativ weil-dass','','partizipialattribute');
U('konjunktiv-ii','B1',2,'!modalverben praeteritum-sein-haben','wenn werden-praesens','konjunktiv-ii-vergangenheit');
U('passiv-praesens','B1',3,'!werden-praesens !partizip-ii !akkusativ:kasus.akkusativ.object,satz.subject !satzklammer praesens dativ','perfekt zustandspassiv','passiv-perfekt-modal nominalisierung',{ready:true,
  about:T('المبني للمجهول في الحاضر: نتكلّم عمّا يحدث للشيء، لا عن الشخص الذي يفعله.','Vorgangspassiv im Präsens: Im Mittelpunkt steht, was mit einer Sache passiert, nicht wer es tut.'),
  goals:[T('أن تقولي ما يحدث لشيء دون ذكر من يفعله.','Du sagst, was mit einer Sache passiert, ohne die Person zu nennen.'),T('أن تكوّني الجملة بـ werden والتصريف الثالث.','Du bildest den Satz mit werden und Partizip II.'),T('أن تفرّقي بين «يُصلَّح الآن» و«صار مُصلَّحاً».','Du unterscheidest «wird repariert» und «ist repariert».')],
  core:['passiv.present.formation','passiv.communicative.usage'],
  skills:['passiv.communicative.usage','passiv.present.formation','passiv.werden.conjugation','passiv.partizip_ii.formation','passiv.subject.transformation','passiv.word_order','passiv.agent.von','passiv.vorgang_vs_zustand'],
  review_with:['werden-praesens','partizip-ii','akkusativ']});
X('zustandspassiv','B1','حالة بعد انتهاء الفعل (Zustandspassiv)','Zustandspassiv','!partizip-ii','passiv-praesens','partizipien-adjektiv');
U('infinitiv-zu','B1',4,'!satzklammer weil-dass trennbare-verben','','nominalisierung');
U('adjektivdeklination','B1',5,'!artikel !akkusativ !dativ','','partizipien-adjektiv');
U('obwohl-als-damit','B1',6,'!weil-dass wenn praeteritum','','konzessiv');
U('genitiv','B1',7,'!dativ possessivartikel','','nominalisierung');
/* ---------- B2 ---------- */
U('passiv-perfekt-modal','B2',0,'!passiv-praesens !modalverben !perfekt','zustandspassiv','fachsprache');
U('indirekte-rede','B2',1,'!konjunktiv-ii weil-dass','','register');
U('partizipien-adjektiv','B2',2,'!partizip-ii !adjektivdeklination','','partizipialattribute');
U('nominalisierung','B2',3,'!genitiv passiv-praesens infinitiv-zu','','nominalstil');
U('zweiteilige-konnektoren','B2',4,'!weil-dass komparativ','','textkohaerenz');
U('futur','B2',5,'!werden-praesens !satzklammer perfekt','passiv-praesens','modalverben-subjektiv');
U('verben-praepositionen','B2',6,'!akkusativ !dativ','','funktionsverbgefuege');
U('konzessiv','B2',7,'!obwohl-als-damit','','textkohaerenz');
/* ---------- C1 ---------- */
U('nominalstil','C1',0,'!nominalisierung !genitiv','','fachsprache');
U('partizipialattribute','C1',1,'!partizipien-adjektiv !relativsaetze','','satzgefuege');
U('funktionsverbgefuege','C1',2,'verben-praepositionen nominalisierung','','fachsprache');
U('modalpartikeln','C1',3,'','ironie');
U('konjunktiv-ii-vergangenheit','C1',4,'!konjunktiv-ii !partizip-ii');
U('textkohaerenz','C1',5,'zweiteilige-konnektoren konzessiv','','satzgefuege');
U('modalverben-subjektiv','C1',6,'!modalverben futur');
U('register','C1',7,'konjunktiv-ii','','stil');
/* ---------- C2 ---------- */
U('stil','C2',0,'register');U('wendungen','C2',1,'verben-praepositionen');U('wortbildung','C2',2,'nominalisierung');U('rhetorik','C2',3,'textkohaerenz');
U('fachsprache','C2',4,'!nominalstil passiv-perfekt-modal');U('ironie','C2',5,'modalpartikeln');U('satzgefuege','C2',6,'!relativsaetze textkohaerenz');U('textsorten','C2',7,'register textkohaerenz');

/* ---------- micro skills used by more than one rule ----------
   needs: the skills it is built on; dims: which kinds of knowledge can be shown for it (js/gle-learner.js); card: its short explanation */
const skills=[
 {skill_id:'praesens.endings',name:T('نهايات الفعل في الحاضر','Verbendungen im Präsens'),dims:['rec','con'],card:'c-praesens',rule:T('نهاية الفعل تتبع الفاعل: ich -e، du -st، er -t، wir -en.','Die Endung folgt dem Subjekt: ich -e, du -st, er -t, wir -en.')},
 {skill_id:'werden.present.forms',name:T('تصريف werden','Formen von werden'),dims:['con'],needs:['praesens.endings'],card:'c-werden',rule:T('werden فعل شاذ: ich werde، du wirst، er wird، wir werden، ihr werdet، sie werden.','werden ist unregelmäßig: ich werde, du wirst, er wird, wir werden, ihr werdet, sie werden.')},
 {skill_id:'satz.subject',name:T('إيجاد الفاعل في الجملة','Das Subjekt finden'),dims:['com','con'],card:'c-subject',rule:T('الفاعل في Nominativ، والفعل يتبعه في العدد.','Das Subjekt steht im Nominativ, und das Verb richtet sich nach ihm.')},
 {skill_id:'kasus.akkusativ.object',name:T('المفعول به (Akkusativ)','Das Akkusativobjekt'),dims:['com','con'],needs:['satz.subject'],card:'c-akk',rule:T('المفعول به في Akkusativ، والمذكّر وحده يتغيّر: der ← den.','Das Objekt steht im Akkusativ. Nur maskulin ändert sich: der → den.')},
 {skill_id:'partizip2.formation',name:T('تكوين التصريف الثالث','Partizip II bilden'),dims:['rec','con'],card:'c-partizip',rule:T('الأفعال المنتظمة: ge…t، وكثير من الشاذة: ge…en، والأفعال المنتهية بـ -ieren بلا ge.','Regelmäßig: ge…t. Unregelmäßig oft: ge…en. Verben auf -ieren: ohne ge.')},
 {skill_id:'wortstellung.klammer',name:T('مكان جزأي الفعل','Die Satzklammer'),dims:['con'],card:'c-klammer',rule:T('الفعل المصرَّف في المكان الثاني، والجزء الثاني في آخر الجملة.','Das konjugierte Verb steht auf Position 2, der zweite Teil am Ende.')},
 {skill_id:'kasus.dativ.forms',name:T('أدوات Dativ','Artikel im Dativ'),dims:['con'],card:'c-dativ',rule:T('في Dativ: der وdas ← dem، die ← der، الجمع ← den.','Im Dativ: der und das → dem, die → der, Plural → den.')}
];

/* German names of grammar terms → the learner's language; js/gle-ui.js puts it beside the term, once in a text */
const terms={Passiv:'المبني للمجهول|passive voice',Aktiv:'المبني للمعلوم|active voice','Partizip II':'التصريف الثالث|past participle','Partizip I':'اسم الفاعل|present participle',Akkusativ:'حالة المفعول به|accusative',Nominativ:'حالة الفاعل|nominative',Dativ:'حالة المفعول غير المباشر|dative',Genitiv:'حالة الإضافة|genitive',Perfekt:'الماضي التام|present perfect',Präteritum:'الماضي البسيط|simple past',Präsens:'الحاضر|present tense',Infinitiv:'المصدر|infinitive','Konjunktiv II':'صيغة التخيّل والتهذيب|subjunctive II','Konjunktiv I':'صيغة نقل الكلام|subjunctive I','Futur I':'المستقبل|future tense',Umlaut:'تغيّر حرف العلّة|umlaut',Komparativ:'صيغة المقارنة|comparative',Superlativ:'صيغة التفضيل العليا|superlative',Nebensatz:'الجملة التابعة|subordinate clause',Hauptsatz:'الجملة الرئيسية|main clause',Relativsatz:'جملة الوصل|relative clause',Nominalisierung:'تحويل الفعل إلى اسم|nominalisation',Nominalstil:'الأسلوب الاسمي|nominal style',Verbalstil:'الأسلوب الفعلي|verbal style',Funktionsverbgefüge:'تركيب فعل واسم|light-verb construction',Fuge:'حرف الوصل|linking letter',Metapher:'الاستعارة|metaphor',Antithese:'المقابلة|antithesis',Anapher:'تكرار البداية|anaphora',Klimax:'التصاعد|climax',Redewendung:'العبارة الاصطلاحية|idiom',Modalpartikeln:'أدوات تلوين الكلام|modal particles',Modalverben:'الأفعال المساعدة|modal verbs'};
for(const k in terms){const[ar,en]=terms[k].split('|');terms[k]={ar,en}}

/* lists of concepts, skills and questions are filled by the lesson files (pack/grammar-….js) */
LANG.GRAM={concepts,relations,skills,terms,lessons:[],cards:{},activities:[],errors:{},error_sets:{},aliases:{},detect:{},course:{},course_skills:{}};
LANG.GRAM.add=x=>{const G=LANG.GRAM;for(const k of['concepts','relations','skills','lessons','activities'])G[k].push(...(x[k]||[]));for(const k of['cards','errors','error_sets','aliases','detect','course','course_skills'])Object.assign(G[k],x[k]||{})};
})();
