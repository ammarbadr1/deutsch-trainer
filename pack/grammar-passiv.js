/* grammar-passiv.js — the pilot lesson of the Grammar Learning Engine: Passiv im Präsens (Vorgangspassiv), unit b1-4.
   Content only; how it is taught, judged and repeated is decided by js/gle-*.js. Written and checked without AI at run time.
   Situations of the lesson: bicycle workshop, post, kitchen, shop, building site, house, office, doctor. The test uses others
   (library, airport, hospital, hotel, town festival), so that it shows transfer; tools/check-grammar.mjs watches over that. */
(()=>{
'use strict';
const T=(ar,de)=>({ar,de}),P='passiv.',F=P+'present.formation',W=P+'werden.conjugation',Z=P+'partizip_ii.formation',S=P+'subject.transformation',O=P+'word_order',V=P+'agent.von',Uz=P+'communicative.usage',C=P+'vorgang_vs_zustand';
const WF='werden.present.forms',P2='partizip2.formation',AK='kasus.akkusativ.object',SU='satz.subject',KL='wortstellung.klammer',PR='praesens.endings',DA='kasus.dativ.forms';

const skills=[
 {skill_id:Uz,name:T('متى نستعمل Passiv','Wann man Passiv benutzt'),dims:['com','spo'],card:'c-usage',rule:T('نستعمل Passiv عندما يهمّنا ما يحدث للشيء، لا من يفعله.','Passiv steht, wenn wichtig ist, was mit der Sache passiert, nicht wer es tut.')},
 {skill_id:F,name:T('تكوين جملة Passiv','Einen Passivsatz bilden'),dims:['rec','con','spo'],needs:[WF,P2],card:'c-form',rule:T('Passiv = werden + التصريف الثالث (Partizip II).','Passiv = werden + Partizip II.')},
 {skill_id:W,name:T('werden حسب الفاعل','werden passt zum Subjekt'),dims:['rec','con'],needs:[WF,SU],card:'c-agree',rule:T('werden يتبع الفاعل الجديد: مفرد wird، وجمع werden.','werden richtet sich nach dem neuen Subjekt: Singular wird, Plural werden.')},
 {skill_id:Z,name:T('التصريف الثالث في Passiv','Partizip II im Passiv'),dims:['con'],needs:[P2],card:'c-partizip',rule:T('التصريف الثالث لا يتغيّر في Passiv، سواء كان الفاعل مفرداً أم جمعاً.','Das Partizip II bleibt im Passiv immer gleich.')},
 {skill_id:S,name:T('المفعول به يصبح فاعلاً','Aus dem Objekt wird das Subjekt'),dims:['con'],needs:[AK,SU],card:'c-transform',rule:T('المفعول به (Akkusativ) يصبح فاعلاً (Nominativ): den Brief ← der Brief.','Das Akkusativobjekt wird zum Subjekt im Nominativ: den Brief → der Brief.')},
 {skill_id:O,name:T('ترتيب جملة Passiv','Wortstellung im Passiv'),dims:['con'],needs:[KL],card:'c-order',rule:T('werden في المكان الثاني، والتصريف الثالث في آخر الجملة.','werden steht auf Position 2, das Partizip II am Ende.')},
 {skill_id:V,name:T('ذكر من يقوم بالفعل: von + Dativ','Die Person nennen: von + Dativ'),dims:['com','con'],needs:[DA],card:'c-von',rule:T('نذكر من يقوم بالفعل بـ von + Dativ، وفقط إذا كان مهماً.','Die Person steht mit von + Dativ, aber nur, wenn sie wichtig ist.')},
 {skill_id:C,name:T('حدث أم حالة: wird أم ist','Vorgang oder Zustand: wird oder ist'),dims:['com','con'],needs:[F],card:'c-contrast',rule:T('wird + Partizip II: الفعل يحدث. ist + Partizip II: الفعل انتهى وهذه نتيجته.','wird + Partizip II: Es passiert. ist + Partizip II: Es ist fertig.')}
];

/* ---------- cards: small pieces, never the whole rule at once ----------
   blocks: p text · pair two sentences side by side · table · ex examples */
const cards={
 'c-need':{title:T('لماذا نحتاج هذه القاعدة؟','Wozu brauchst du das?'),blocks:[{p:T('درّاجتكِ في ورشة التصليح، وتتّصلين لتسألي عنها. ما يهمّكِ هو الدرّاجة، لا اسم من يصلّحها. في الألمانية جملة خاصة لهذا الموقف، وستجدينها أيضاً في رسائل الدوائر واللافتات والتعليمات.','Dein Fahrrad ist in der Werkstatt, und du rufst an. Dich interessiert das Fahrrad, nicht der Name des Mechanikers. Für diese Situation hat Deutsch einen eigenen Satz. Du findest ihn auch in Briefen vom Amt, auf Schildern und in Anleitungen.')}]},
 'c-context':{title:T('موقف واحد، جملتان','Eine Situation, zwei Sätze'),blocks:[
   {pair:[{title:T('من يفعل؟','Wer macht etwas?'),icon:'🧑‍🔧',de:'[[Der Mechaniker]] repariert das Fahrrad.',tr:'الميكانيكي يصلّح الدرّاجة.'},{title:T('ماذا يحدث للشيء؟','Was passiert mit der Sache?'),icon:'🚲',de:'[[Das Fahrrad]] wird repariert.',tr:'الدرّاجة تُصلَّح.'}]},
   {p:T('انظري إلى بداية كل جملة. عمّ تتكلّم؟','Sieh dir den Anfang der Sätze an. Worüber spricht jeder Satz?')}]},
 'c-usage':{title:T('متى نستعمل Passiv؟','Wann benutzt man Passiv?'),blocks:[{p:T('عندما يكون المهم ما يحدث للشيء. من يفعله غير معروف، أو معروف للجميع، أو غير مهم.','Wenn wichtig ist, was mit einer Sache passiert. Die Person ist unbekannt, klar oder nicht wichtig.')},
   {ex:[{de:'Das Fahrrad [[wird]] gerade [[repariert]].',tr:'الدرّاجة قيد التصليح الآن.'},{de:'Hier [[wird]] Deutsch [[gesprochen]].',tr:'هنا يُتكلَّم بالألمانية.'}]},{p:T('وإذا كان السؤال «ماذا يفعل الشخص؟» فالجملة العادية (Aktiv) أفضل.','Fragt jemand «Was macht die Person?», ist ein Aktivsatz besser.')}]},
 'c-form':{title:T('كيف نكوّن الجملة؟','So bildest du den Satz'),blocks:[{p:T('جزآن فقط: werden في المكان الثاني، والتصريف الثالث (Partizip II) في الآخر.','Nur zwei Teile: werden auf Position 2 und das Partizip II am Ende.')},
   {table:{head:[T('الشيء','Sache'),'werden','…','Partizip II'],rows:[['Das Fahrrad','[[wird]]','heute','[[repariert]].'],['Der Brief','[[wird]]','morgen','[[verschickt]].']]}}],
   short:T('werden + التصريف الثالث في الآخر: Das Fahrrad wird repariert.','werden + Partizip II am Ende: Das Fahrrad wird repariert.')},
 'c-agree':{title:T('werden يتبع الفاعل','werden passt zum Subjekt'),blocks:[{p:T('الشيء الذي تتكلّم عنه الجملة هو الفاعل، وwerden يتبعه.','Die Sache ist jetzt das Subjekt, und werden richtet sich nach ihr.')},
   {table:{head:[T('الفاعل','Subjekt'),'werden',T('مثال','Beispiel')],rows:[['ich','[[werde]]','Ich werde abgeholt.'],['du','[[wirst]]','Du wirst abgeholt.'],['er / sie / es','[[wird]]','Der Brief wird verschickt.'],['wir','[[werden]]','Wir werden abgeholt.'],['ihr','[[werdet]]','Ihr werdet abgeholt.'],['sie / Sie','[[werden]]','Die Briefe werden verschickt.']]}},
   {p:T('انتبهي: wird تعني أن شيئاً يحدث فعلاً، أما würde فللتخيّل أو للطلب المهذّب، ولا نستعملها هنا.','Achtung: wird heißt, dass etwas wirklich passiert. würde ist für Fantasie oder höfliche Bitten und passt hier nicht.')}],
   short:T('مفرد wird، وجمع werden: Der Brief wird … / Die Briefe werden …','Singular wird, Plural werden: Der Brief wird … / Die Briefe werden …')},
 'c-transform':{title:T('المفعول به يصبح فاعلاً','Aus dem Objekt wird das Subjekt'),blocks:[{pair:[{title:'Aktiv',de:'Der Postbote bringt [[den Brief]].',tr:'ساعي البريد يُحضر الرسالة.',note:T('den Brief = مفعول به (Akkusativ)','den Brief = Objekt (Akkusativ)')},{title:'Passiv',de:'[[Der Brief]] wird gebracht.',tr:'الرسالة تُحضَر.',note:T('der Brief = فاعل (Nominativ)','der Brief = Subjekt (Nominativ)')}]},
   {p:T('التغيير يظهر في المذكّر المفرد: den يصبح der. أما das وdie فتبقيان كما هما.','Den Unterschied siehst du nur bei maskulin: den wird zu der. das und die bleiben gleich.')}],
   short:T('den Brief ← der Brief. das وdie لا تتغيّران.','den Brief → der Brief. das und die bleiben gleich.')},
 'c-order':{title:T('ترتيب الكلمات','Die Wortstellung'),blocks:[{p:T('werden في المكان الثاني دائماً، والتصريف الثالث في آخر الجملة، وكل ما تبقّى بينهما.','werden steht immer auf Position 2, das Partizip am Ende, alles andere dazwischen.')},
   {ex:[{de:'Der Laden [[wird]] um 20 Uhr [[geschlossen]].',tr:'يُغلَق المتجر الساعة 20.'},{de:'Um 20 Uhr [[wird]] der Laden [[geschlossen]].',tr:'الساعة 20 يُغلَق المتجر.'}]}],
   short:T('werden ثانياً، والتصريف الثالث أخيراً.','werden auf Position 2, Partizip am Ende.')},
 'c-von':{title:T('وإذا أردنا ذكر من يفعل؟','Und wenn die Person wichtig ist?'),blocks:[{p:T('نستعمل von + Dativ. ومعنى von + dem = vom.','Dann steht von + Dativ. von + dem = vom.')},{ex:[{de:'Das Fahrrad wird [[von dem]] Mechaniker repariert.',tr:'الدرّاجة يصلّحها الميكانيكي.'},{de:'Die Suppe wird [[von der]] Köchin gekocht.',tr:'الحساء تطبخه الطاهية.'}]},{p:T('في أغلب الجمل لا نذكره.','In den meisten Sätzen lässt man das weg.')}],
   short:T('von + Dativ، وفقط إذا كان مهماً: von der Köchin.','von + Dativ, nur wenn es wichtig ist: von der Köchin.')},
 'c-contrast':{title:T('يحدث الآن أم انتهى؟','Passiert es, oder ist es fertig?'),blocks:[{pair:[{title:T('يحدث (Vorgang)','Vorgang'),icon:'🔧',de:'Das Fahrrad [[wird]] repariert.',tr:'الدرّاجة تُصلَّح (العمل جارٍ).'},{title:T('انتهى (Zustand)','Zustand'),icon:'✅',de:'Das Fahrrad [[ist]] repariert.',tr:'الدرّاجة مُصلَّحة (جاهزة).'}]},
   {p:T('اسألي نفسكِ: هل يعمل أحد الآن، أم أرى النتيجة فقط؟','Frag dich: Arbeitet gerade jemand daran, oder sehe ich nur das Ergebnis?')}]},
 /* the comparison with Arabic: shown only in the Arabic interface */
 'c-bridge':{langs:['ar'],title:T('مقارنة بالعربية',''),blocks:[{p:T('في العربية نغيّر حركات الفعل نفسه: يُصلِّح ← يُصلَّح. أما الألمانية فتستعمل فعلاً مساعداً: wird … repariert. وهذا قريب من قولنا «يتمّ تصليح الدرّاجة».','')},{p:T('فلا تبحثي عن شكل جديد للفعل: werden هو علامة المبني للمجهول، والتصريف الثالث يحمل المعنى.','')}]},
 /* prerequisites, short */
 'c-werden':{title:T('تذكير: تصريف werden','Zur Erinnerung: werden'),blocks:[{table:{head:['',''],rows:[['ich','[[werde]]'],['du','[[wirst]]'],['er / sie / es','[[wird]]'],['wir','[[werden]]'],['ihr','[[werdet]]'],['sie / Sie','[[werden]]']]}},{p:T('du وer يغيّران حرف العلّة: wirst وwird.','Bei du und er ändert sich der Vokal: wirst, wird.')}]},
 'c-partizip':{title:T('تذكير: التصريف الثالث','Zur Erinnerung: Partizip II'),blocks:[{table:{head:[T('النوع','Typ'),T('المصدر','Infinitiv'),'Partizip II'],rows:[[T('منتظم','regelmäßig'),'kochen','[[ge]]koch[[t]]'],[T('شاذ','unregelmäßig'),'schreiben','[[ge]]schrieb[[en]]'],[T('منفصل','trennbar'),'aufmachen','auf[[ge]]mach[[t]]'],['-ieren','reparieren','reparier[[t]]'],['be-, ver-, …','verkaufen','verkauf[[t]]']]}}]},
 'c-akk':{title:T('تذكير: المفعول به','Zur Erinnerung: das Objekt'),blocks:[{p:T('من يفعل؟ هذا هو الفاعل. ماذا يقع عليه الفعل؟ هذا هو المفعول به.','Wer macht etwas? Das ist das Subjekt. Wen oder was? Das ist das Objekt.')},{ex:[{de:'Der Koch wäscht [[den Salat]].',tr:'الطبّاخ يغسل السلطة.'},{de:'[[Den Salat]] wäscht der Koch.',tr:'السلطة يغسلها الطبّاخ.'}]},{p:T('den Salat يبقى مفعولاً به حتى في بداية الجملة.','den Salat bleibt Objekt, auch am Satzanfang.')}]},
 'c-subject':{title:T('تذكير: الفاعل','Zur Erinnerung: das Subjekt'),blocks:[{p:T('الفعل يتبع الفاعل: مفرد مع مفرد، وجمع مع جمع. والفاعل ليس دائماً أول كلمة في الجملة.','Das Verb passt zum Subjekt: Singular zu Singular, Plural zu Plural. Das Subjekt ist nicht immer das erste Wort.')},{ex:[{de:'Heute [[kommen]] [[die Pakete]].',tr:'اليوم تصل الطرود.'},{de:'Heute [[kommt]] [[das Paket]].',tr:'اليوم يصل الطرد.'}]}]},
 'c-klammer':{title:T('تذكير: مكان جزأي الفعل','Zur Erinnerung: die Satzklammer'),blocks:[{ex:[{de:'Ich [[habe]] heute Brot [[gekauft]].',tr:'اشتريتُ اليوم خبزاً.'},{de:'Morgen [[muss]] Tom früh [[aufstehen]].',tr:'غداً يجب أن يستيقظ توم باكراً.'}]},{p:T('جزء في المكان الثاني، وجزء في الآخر.','Ein Teil auf Position 2, ein Teil am Ende.')}]},
 'c-praesens':{title:T('تذكير: نهايات الفعل','Zur Erinnerung: Verbendungen'),blocks:[{table:{head:['','lernen'],rows:[['ich','lern[[e]]'],['du','lern[[st]]'],['er / sie / es','lern[[t]]'],['wir / sie / Sie','lern[[en]]'],['ihr','lern[[t]]']]}}]},
 'c-dativ':{title:T('تذكير: Dativ بعد von','Zur Erinnerung: Dativ nach von'),blocks:[{table:{head:['Nominativ','Dativ'],rows:[['der Arzt','von [[dem]] Arzt (vom Arzt)'],['das Kind','von [[dem]] Kind (vom Kind)'],['die Ärztin','von [[der]] Ärztin'],['die Kinder','von [[den]] Kindern']]}}]}
};

/* ---------- known errors ----------
   observed: only what can be seen in the answer. causes: what may be behind it; each one has a question that checks it */
const wrongNumber=[{skill:WF,misconception:'werden_forms_unknown',text:T('ربما لم تثبت أشكال werden بعد.','Vielleicht sitzen die Formen von werden noch nicht.'),probe:'pb-werden'},
  {skill:SU,misconception:'subject_not_seen',text:T('ربما لم يتّضح أن الشيء صار هو الفاعل، فلم يتبعه الفعل.','Vielleicht war nicht klar, dass die Sache jetzt das Subjekt ist und das Verb zu ihr passt.'),probe:'pb-subject'}];
const errors={
 wird_for_plural:{observed:T('الفاعل جمع، لكن wird للمفرد.','Das Subjekt ist Plural, aber wird ist Singular.'),right:T('اخترتِ الفعل werden، وهو الصحيح في Passiv.','Das Verb werden ist richtig.'),rule:T('مع الجمع نستعمل werden.','Im Plural steht werden.'),why:T('wird لشيء واحد فقط: der Brief wird …','wird passt nur zu einer Sache: der Brief wird …'),example:{de:'Die Briefe [[werden]] verschickt.',tr:'تُرسَل الرسائل.'},causes:wrongNumber},
 werden_for_singular:{observed:T('الفاعل مفرد، لكن werden هنا للجمع.','Das Subjekt ist Singular, aber werden ist hier Plural.'),right:T('اخترتِ الفعل werden، وهو الصحيح في Passiv.','Das Verb werden ist richtig.'),rule:T('مع شيء واحد نستعمل wird.','Bei einer Sache steht wird.'),why:T('werden لعدّة أشياء: die Briefe werden …','werden passt zu mehreren Sachen: die Briefe werden …'),example:{de:'Der Brief [[wird]] verschickt.',tr:'تُرسَل الرسالة.'},causes:wrongNumber},
 wuerde:{observed:T('كتبتِ würde بدل wird.','Du hast würde statt wird geschrieben.'),right:T('الفعل werden صحيح، والشكل فقط مختلف.','Das Verb ist richtig, nur die Form nicht.'),rule:T('للحاضر نستعمل wird أو werden.','Im Präsens steht wird oder werden.'),why:T('würde للتخيّل أو للطلب المهذّب: Ich würde gern …','würde ist für Fantasie oder höfliche Bitten: Ich würde gern …'),example:{de:'Das Fahrrad [[wird]] heute repariert.',tr:'تُصلَّح الدرّاجة اليوم.'},causes:[{skill:WF,misconception:'wird_wuerde_mixed',text:T('ربما تختلط عليكِ wird وwürde.','Vielleicht verwechselst du wird und würde.'),probe:'pb-werden'}]},
 wurde:{observed:T('wurde للماضي.','wurde ist Vergangenheit.'),right:T('بنيتِ جملة Passiv صحيحة، لكن في الماضي.','Der Satz ist Passiv, aber in der Vergangenheit.'),rule:T('للحاضر نستعمل wird أو werden.','Im Präsens steht wird oder werden.'),why:T('السؤال عمّا يحدث الآن أو عادةً.','Hier geht es um jetzt oder um etwas Regelmäßiges.'),example:{de:'Das Fahrrad [[wird]] jetzt repariert.',tr:'تُصلَّح الدرّاجة الآن.'},causes:[{skill:WF,misconception:'wird_wurde_mixed',text:T('ربما تختلط عليكِ wird وwurde.','Vielleicht verwechselst du wird und wurde.')}]},
 other_person:{observed:T('هذا الشكل من werden لضمير آخر.','Diese Form von werden gehört zu einer anderen Person.'),right:T('الفعل werden صحيح.','Das Verb werden ist richtig.'),why:T('werden يتغيّر مع الضمير: ich werde، du wirst، er wird، ihr werdet.','werden ändert sich mit der Person: ich werde, du wirst, er wird, ihr werdet.'),example:{de:'Ich [[werde]] angerufen. Du [[wirst]] angerufen.',tr:'يُتَّصل بي. يُتَّصل بكِ.'},causes:[{skill:WF,misconception:'werden_forms_unknown',text:T('ربما لم تثبت أشكال werden بعد.','Vielleicht sitzen die Formen von werden noch nicht.'),probe:'pb-werden'}]},
 sein_for_werden:{observed:T('استعملتِ sein (ist / sind) بدل werden.','Du hast sein (ist / sind) statt werden benutzt.'),right:T('ist + التصريف الثالث جملة موجودة، لكن معناها مختلف.','ist + Partizip gibt es auch, aber es bedeutet etwas anderes.'),rule:T('wird: الفعل يحدث. ist: الفعل انتهى.','wird: Es passiert. ist: Es ist fertig.'),why:T('ist repariert تعني أن الدرّاجة جاهزة، والحديث هنا عن الحدث نفسه.','ist repariert heißt: Es ist schon fertig. Hier geht es um das, was passiert.'),example:{de:'Das Fahrrad [[wird]] gerade repariert.',tr:'الدرّاجة قيد التصليح الآن.'},causes:[{skill:C,misconception:'state_for_process',text:T('ربما لم يتّضح الفرق بين الحدث ونتيجته.','Vielleicht ist der Unterschied zwischen Vorgang und Ergebnis noch nicht klar.'),probe:'pb-state'},{skill:F,misconception:'passive_with_sein',text:T('ربما تكوّنين Passiv بـ sein.','Vielleicht bildest du das Passiv mit sein.'),probe:'pb-form'}]},
 werden_for_state:{observed:T('wird تقول إن العمل ما زال جارياً.','wird sagt, dass noch gearbeitet wird.'),right:T('التصريف الثالث صحيح.','Das Partizip ist richtig.'),rule:T('إذا كان الفعل قد انتهى نستعمل ist أو sind.','Ist etwas fertig, steht ist oder sind.'),why:T('الجملة تصف نتيجة موجودة الآن، لا عملاً يحدث.','Der Satz beschreibt ein Ergebnis, keinen Vorgang.'),example:{de:'Der Tisch [[ist]] schon gedeckt.',tr:'المائدة جاهزة.'},causes:[{skill:C,misconception:'process_for_state',text:T('ربما لم يتّضح الفرق بين الحدث ونتيجته.','Vielleicht ist der Unterschied zwischen Vorgang und Ergebnis noch nicht klar.')}]},
 haben_for_werden:{observed:T('استعملتِ haben بدل werden.','Du hast haben statt werden benutzt.'),right:T('وضعتِ التصريف الثالث في الآخر، وهذا صحيح.','Das Partizip am Ende ist richtig.'),rule:T('haben + التصريف الثالث = الماضي (Perfekt). وwerden + التصريف الثالث = Passiv.','haben + Partizip II = Perfekt. werden + Partizip II = Passiv.'),why:T('مع haben يصبح الشيء هو من يفعل.','Mit haben würde die Sache selbst etwas tun.'),example:{de:'Die Suppe [[wird]] gekocht.',tr:'يُطبَخ الحساء.'},causes:[{skill:F,misconception:'passive_like_perfekt',text:T('ربما تختلط عليكِ صيغتا Passiv وPerfekt.','Vielleicht verwechselst du Passiv und Perfekt.'),probe:'pb-form'}]},
 infinitive:{observed:T('في آخر الجملة مصدر، لا تصريف ثالث.','Am Ende steht ein Infinitiv, kein Partizip II.'),right:T('werden في مكانه الصحيح.','werden steht richtig.'),rule:T('Passiv = werden + التصريف الثالث.','Passiv = werden + Partizip II.'),why:T('werden + المصدر يعني المستقبل، لا Passiv.','werden + Infinitiv ist Futur, nicht Passiv.'),example:{de:'Das Auto wird [[repariert]].',tr:'تُصلَّح السيارة.'},
   causes:[{skill:F,misconception:'passive_with_infinitive',text:T('ربما تكوّنين Passiv بالمصدر.','Vielleicht bildest du das Passiv mit dem Infinitiv.'),probe:'pb-form'},{skill:P2,misconception:'participle_unknown',text:T('ربما لا تعرفين التصريف الثالث لهذا الفعل.','Vielleicht kennst du das Partizip dieses Verbs nicht.'),probe:'pb-part'}]},
 participle_form:{observed:T('التصريف الثالث لهذا الفعل له شكل آخر.','Das Partizip II dieses Verbs sieht anders aus.'),right:T('عرفتِ أن المكان يحتاج إلى التصريف الثالث.','Du hast erkannt, dass hier ein Partizip steht.'),rule:T('منتظم: ge…t. شاذ: كثيراً ge…en. مع -ieren بلا ge.','Regelmäßig: ge…t. Unregelmäßig oft: ge…en. Bei -ieren ohne ge.'),why:T('شكل الفعل يتبع نوعه، ولا بدّ من حفظ الأفعال الشاذة.','Die Form hängt vom Verbtyp ab. Unregelmäßige Verben muss man lernen.'),example:{de:'kochen → gekocht · schließen → geschlossen · reparieren → repariert',tr:''},causes:[{skill:P2,misconception:'participle_rule',text:T('ربما تحتاجين إلى مراجعة تكوين التصريف الثالث.','Vielleicht hilft dir eine kurze Wiederholung zum Partizip II.'),probe:'pb-part'}]},
 object_kept:{observed:T('بقي الشيء في Akkusativ (den).','Die Sache steht noch im Akkusativ (den).'),right:T('بدأتِ بالشيء، وهذا صحيح.','Du beginnst mit der Sache, das ist richtig.'),rule:T('في Passiv يصبح المفعول به فاعلاً: den ← der.','Im Passiv wird das Objekt zum Subjekt: den → der.'),why:T('لم يعد في الجملة من يفعل، فالشيء نفسه صار الفاعل.','Im Satz gibt es keine handelnde Person mehr, also ist die Sache das Subjekt.'),example:{de:'Ich schreibe [[den]] Brief. → [[Der]] Brief wird geschrieben.',tr:'أكتب الرسالة. ← تُكتَب الرسالة.'},
   causes:[{skill:S,misconception:'object_stays_object',text:T('ربما ما زال الشيء مفعولاً به في ذهنكِ.','Vielleicht ist die Sache für dich noch das Objekt.'),probe:'pb-subject'},{skill:AK,misconception:'der_den_mixed',text:T('ربما تختلط عليكِ der وden.','Vielleicht verwechselst du der und den.'),probe:'pb-akk'}]},
 participle_early:{observed:T('التصريف الثالث ليس في آخر الجملة.','Das Partizip steht nicht am Ende.'),right:T('كل الكلمات وأشكالها صحيحة.','Alle Wörter und Formen sind richtig.'),rule:T('التصريف الثالث آخر كلمة في الجملة.','Das Partizip II ist das letzte Wort.'),why:T('الزمان والمكان يقفان بين werden والتصريف الثالث.','Zeit und Ort stehen zwischen werden und dem Partizip.'),example:{de:'Der Kuchen [[wird]] heute [[gebacken]].',tr:'تُخبَز الكعكة اليوم.'},causes:[{skill:O,misconception:'participle_not_last',text:T('ربما لم يثبت مكان التصريف الثالث بعد.','Vielleicht sitzt die Position des Partizips noch nicht.')}]},
 agent_case:{observed:T('بعد von يأتي Dativ، وهذه الأداة ليست Dativ.','Nach von steht Dativ, dieser Artikel ist kein Dativ.'),right:T('فهمتِ أن من يقوم بالفعل يأتي بعد von.','Die Person steht richtig nach von.'),rule:T('von + dem / der / den.','von + dem / der / den.'),why:T('von من حروف الجر التي تأخذ Dativ دائماً.','von hat immer den Dativ.'),example:{de:'von [[der]] Ärztin, von [[dem]] Arzt',tr:'من قِبل الطبيبة، من قِبل الطبيب'},causes:[{skill:DA,misconception:'dative_articles',text:T('ربما لم تثبت أدوات Dativ بعد.','Vielleicht sitzen die Dativartikel noch nicht.'),probe:'pb-dativ'}]},
 agent_word:{observed:T('هذا ليس الحرف الذي يذكر من يقوم بالفعل.','Mit diesem Wort nennt man die handelnde Person nicht.'),rule:T('من يقوم بالفعل: von + Dativ.','Die Person steht mit von + Dativ.'),why:T('mit للأداة أو للرفقة: mit dem Hammer.','mit steht für ein Werkzeug oder für Begleitung: mit dem Hammer.'),example:{de:'Das Rad wird [[von]] dem Mechaniker repariert.',tr:'الدرّاجة يصلّحها الميكانيكي.'},causes:[{skill:V,misconception:'agent_preposition',text:T('ربما تختارين حرف الجر من ترجمة العربية.','Vielleicht übersetzt du die Präposition aus deiner Sprache.')}]},
 active_chosen:{observed:T('اخترتِ جملة تبدأ بمن يفعل.','Du hast einen Satz gewählt, der mit der Person beginnt.'),right:T('الجملة صحيحة نحوياً.','Der Satz ist grammatisch richtig.'),rule:T('إذا كان من يفعل غير مهم، فـ Passiv أنسب.','Ist die Person nicht wichtig, passt Passiv besser.'),why:T('الموقف يهتمّ بما يحدث للشيء، لا بالشخص.','In dieser Situation zählt, was passiert, nicht die Person.'),example:{de:'Die Tür [[wird]] um 20 Uhr [[geschlossen]].',tr:'يُغلَق الباب الساعة 20.'},causes:[{skill:Uz,misconception:'focus_on_person',text:T('ربما لم يتّضح بعد متى يكون Passiv أنسب.','Vielleicht ist noch nicht klar, wann Passiv besser passt.')}]},
 passive_overused:{observed:T('السؤال عن الشخص، لكن هذه الجملة لا تذكره.','Die Frage ist nach der Person, aber dieser Satz nennt sie nicht.'),right:T('الجملة صحيحة نحوياً.','Der Satz ist grammatisch richtig.'),rule:T('إذا سألنا عن الشخص، فالجملة العادية (Aktiv) أنسب.','Fragt man nach der Person, passt Aktiv besser.'),why:T('Passiv يُخفي من يفعل، وهو هنا المطلوب.','Passiv lässt die Person weg. Genau sie ist hier gefragt.'),example:{de:'Tom [[repariert]] das Rad.',tr:'توم يصلّح الدرّاجة.'},causes:[{skill:Uz,misconception:'passive_everywhere',text:T('ربما تستعملين Passiv حيث لا نحتاج إليه.','Vielleicht benutzt du Passiv, wo es nicht nötig ist.')}]}
};
const W_=(...x)=>x.map(([re,error])=>({re,error}));
const both=W_(['\\bw(ü|ue)rden?\\b','wuerde'],['\\bwurden?\\b','wurde'],['\\bha(t|ben)\\b','haben_for_werden'],['^den ','object_kept']);
const error_sets={
 /* one gap, only the verb */
 sg:W_(['^werden$','werden_for_singular'],['^w(ü|ue)rden?$','wuerde'],['^wurden?$','wurde'],['^(ist|sind)$','sein_for_werden'],['^ha(t|ben)$','haben_for_werden'],['^(werde|wirst|werdet)$','other_person']),
 pl:W_(['^wird$','wird_for_plural'],['^w(ü|ue)rden?$','wuerde'],['^wurden?$','wurde'],['^(ist|sind)$','sein_for_werden'],['^ha(t|ben)$','haben_for_werden'],['^(werde|wirst|werdet)$','other_person']),
 person:W_(['^w(ü|ue)rde(st|t)?$','wuerde'],['^(werde|wirst|wird|werden|werdet)$','other_person']),
 /* a whole sentence with one thing or several things */
 sentence_sg:[...both,...W_(['\\bwerden\\b','werden_for_singular'],['\\b(ist|sind)\\b','sein_for_werden'])],
 sentence_pl:[...both,...W_(['\\bwird\\b','wird_for_plural'],['\\b(ist|sind)\\b','sein_for_werden'])]
};

/* ---------- questions ---------- */
const activities=[];
const Q={gap:T('أكملي الجملة.','Ergänze den Satz.'),werden:T('أكملي بالشكل المناسب من werden.','Ergänze die passende Form von werden.'),part:T('أكملي بالتصريف الثالث.','Ergänze das Partizip II.'),art:T('أكملي بالأداة المناسبة.','Ergänze den passenden Artikel.'),order:T('رتّبي الكلمات في جملة.','Bilde einen Satz.'),
 pass:T('قولي الجملة نفسها في Passiv.','Sag dasselbe im Passiv.'),fix:T('في الجملة خطأ واحد. اكتبيها صحيحة.','Im Satz ist ein Fehler. Schreib ihn richtig.'),which:T('أي جملة تناسب الموقف؟','Welcher Satz passt zur Situation?'),subj:T('ما الفاعل في هذه الجملة؟','Was ist das Subjekt?')};
const add=(activity_id,activity_type,target_skills,dim,difficulty,context,use,question,rest,explanation)=>activities.push({activity_id,activity_type,target_skills:[].concat(target_skills),dim,difficulty,context,use:use.split(' '),question,...rest,explanation});
const gap=(id,sk,d,cx,use,q,prompt,ans,expl,x={})=>add(id,'fill_blank',sk,'con',d,cx,use,q,{prompt,correct_answer:ans,...x},expl);
const pick=(id,type,sk,dim,d,cx,use,q,options,ans,expl,x={})=>add(id,type,sk,dim,d,cx,use,q,{options,correct_answer:ans,...x},expl);
const order=(id,sk,d,cx,use,ans,expl,x={})=>{const tk=ans.replace(/[.?!]/g,'').split(' ');add(id,'sentence_ordering',sk,'con',d,cx,use,Q.order,{tokens:x.tokens||tk.slice().sort((a,b)=>a.toLowerCase()<b.toLowerCase()?-1:1),correct_answer:ans,...x},expl)};
const change=(id,sk,d,cx,use,source,ans,expl,x={})=>add(id,'sentence_transformation',sk,'con',d,cx,use,x.q||Q.pass,{source,correct_answer:ans,...x},expl);
const fix=(id,sk,d,cx,use,source,ans,expl,x={})=>add(id,'error_correction',sk,'con',d,cx,use,Q.fix,{source,correct_answer:ans,...x},expl);
const set=s=>({common_errors:[{set:s}]}),oops=(...x)=>({common_errors:x.map(([k,error])=>typeof k==='number'?{option:k,error}:{answer:k,error})});
const part=(inf,...bad)=>({cue:inf,common_errors:[{answer:inf,error:'infinitive'},...bad.map(answer=>({answer,error:'participle_form'}))]});

/* prerequisites: two questions to find out, two to refresh */
gap('dg-werden-1',WF,1,'wetter','diagnose',Q.werden,'Es ___ heute kalt.','wird',T('es ← wird.','es → wird.'),set('sg'));
gap('dg-werden-2',WF,1,'wetter','diagnose',Q.werden,'Die Tage ___ jetzt länger.','werden',T('die Tage جمع ← werden.','die Tage ist Plural → werden.'),set('pl'));
gap('br-werden-1',WF,1,'arzt','bridge review',Q.werden,'Du ___ bald wieder gesund.','wirst',T('du ← wirst.','du → wirst.'),set('person'));
gap('br-werden-2',WF,1,'arzt','bridge review',Q.werden,'Ihr ___ sicher müde.','werdet',T('ihr ← werdet.','ihr → werdet.'),set('person'));
gap('dg-part-1',P2,1,'buero','diagnose',Q.part,'Ich habe den Brief ___.','geschrieben',T('schreiben فعل شاذ: geschrieben.','schreiben ist unregelmäßig: geschrieben.'),{cue:'schreiben',common_errors:[{answer:'geschreibt',error:'participle_form'}]});
gap('dg-part-2',P2,1,'fahrrad','diagnose',Q.part,'Wir haben das Auto ___.','repariert',T('أفعال -ieren بلا ge: repariert.','Verben auf -ieren ohne ge: repariert.'),{cue:'reparieren',common_errors:[{answer:'gerepariert',error:'participle_form'}]});
gap('br-part-1',P2,1,'haus','bridge review',Q.part,'Er hat die Tür ___.','aufgemacht',T('في الأفعال المنفصلة تأتي ge في الوسط: auf-ge-macht.','Bei trennbaren Verben steht ge in der Mitte: auf-ge-macht.'),{cue:'aufmachen'});
gap('br-part-2',P2,1,'kueche','bridge review',Q.part,'Sie hat die Suppe ___.','gekocht',T('kochen فعل منتظم: ge-koch-t.','kochen ist regelmäßig: ge-koch-t.'),{cue:'kochen'});
pick('dg-akk-1','multiple_choice',AK,'com',1,'kueche','diagnose',T('ما المفعول به في هذه الجملة؟','Was ist das Objekt?'),['den Kuchen','mein Bruder'],0,T('أخي يأكل، والكعكة تُؤكَل: den Kuchen.','Der Bruder isst, der Kuchen wird gegessen: den Kuchen.'),{prompt:'Den Kuchen isst mein Bruder.'});
gap('dg-akk-2',AK,1,'buero','diagnose',Q.art,'Ich lese ___ Brief.','den',T('مفعول به مذكّر: den.','Maskulines Objekt: den.'),{cue:'der'});
gap('br-akk-1',AK,1,'haus','bridge review',Q.art,'Siehst du ___ Hund?','den',T('مفعول به مذكّر: den.','Maskulines Objekt: den.'),{cue:'der'});
pick('br-akk-2','multiple_choice',AK,'com',1,'haus','bridge review',T('من يُطعِم من؟','Wer füttert wen?'),[T('الطفل يُطعِم الكلب.','Das Kind füttert den Hund.'),T('الكلب يُطعِم الطفل.','Der Hund füttert das Kind.')],0,T('den Hund في Akkusativ، فهو المفعول به.','den Hund ist Akkusativ, also das Objekt.'),{prompt:'Den Hund füttert das Kind.'});
pick('dg-subj-1','multiple_choice',SU,'com',1,'kueche','diagnose',Q.subj,['meine Schwester','die Suppe','heute'],0,T('من يطبخ؟ meine Schwester.','Wer kocht? meine Schwester.'),{prompt:'Heute kocht meine Schwester die Suppe.'});
pick('dg-subj-2','multiple_choice',SU,'com',1,'buero','diagnose',Q.subj,['der Chef','den Brief'],0,T('من يكتب؟ der Chef. أما den Brief فمفعول به.','Wer schreibt? der Chef. den Brief ist das Objekt.'),{prompt:'Den Brief schreibt der Chef.'});
pick('br-subj-1','multiple_choice',SU,'com',1,'kueche','bridge review',Q.subj,['meine Eltern','Reis','am Abend'],0,T('kochen جمع، والفاعل meine Eltern جمع.','kochen ist Plural, und meine Eltern ist Plural.'),{prompt:'Am Abend kochen meine Eltern Reis.'});
gap('br-subj-2',SU,1,'post','bridge review',Q.gap,'Heute ___ die Pakete.','kommen',T('الفاعل die Pakete جمع ← kommen.','Das Subjekt die Pakete ist Plural → kommen.'),{cue:'kommen'});
order('dg-ord-1',KL,1,'laden','diagnose','Ich habe heute Brot gekauft.',T('habe ثانياً، وgekauft في الآخر.','habe auf Position 2, gekauft am Ende.'),{accepted_answers:['Heute habe ich Brot gekauft.','Brot habe ich heute gekauft.']});
order('dg-ord-2',KL,1,'haus','diagnose','Morgen muss Tom früh aufstehen.',T('muss ثانياً، وaufstehen في الآخر.','muss auf Position 2, aufstehen am Ende.'),{accepted_answers:['Tom muss morgen früh aufstehen.']});
order('br-ord-1',KL,1,'kino','bridge review','Wir haben gestern einen Film gesehen.',T('haben ثانياً، وgesehen في الآخر.','haben auf Position 2, gesehen am Ende.'),{accepted_answers:['Gestern haben wir einen Film gesehen.','Einen Film haben wir gestern gesehen.']});
order('br-ord-2',KL,1,'haus','bridge review','Am Montag will Lina das Buch lesen.',T('will ثانياً، وlesen في الآخر.','will auf Position 2, lesen am Ende.'),{accepted_answers:['Lina will am Montag das Buch lesen.','Lina will das Buch am Montag lesen.','Das Buch will Lina am Montag lesen.']});
gap('dg-pr-1',PR,1,'kueche','diagnose',Q.gap,'Der Koch ___ den Salat.','macht',T('er ← نهاية -t.','er → Endung -t.'),{cue:'machen'});
gap('dg-pr-2',PR,1,'schule','diagnose',Q.gap,'Du ___ jeden Tag Deutsch.','lernst',T('du ← نهاية -st.','du → Endung -st.'),{cue:'lernen'});
gap('br-pr-1',PR,1,'schule','bridge review',Q.gap,'Wir ___ heute Fußball.','spielen',T('wir ← نهاية -en.','wir → Endung -en.'),{cue:'spielen'});
gap('dg-dat-1',DA,1,'reise','diagnose',Q.art,'Ich fahre mit ___ Bus.','dem',T('بعد mit يأتي Dativ: der ← dem.','Nach mit steht Dativ: der → dem.'),{cue:'der'});
gap('dg-dat-2',DA,1,'haus','diagnose',Q.art,'Das Geschenk ist von ___ Nachbarin.','der',T('بعد von يأتي Dativ: die ← der.','Nach von steht Dativ: die → der.'),{cue:'die'});
gap('br-dat-1',DA,1,'arzt','bridge review',Q.art,'Ich spreche mit ___ Ärztin.','der',T('بعد mit يأتي Dativ: die ← der.','Nach mit steht Dativ: die → der.'),{cue:'die'});

/* noticing and discovery: meaning first, the learner finds the rule */
pick('n-focus','context_selection',Uz,'com',1,'fahrrad','notice',T('عمّ تتكلّم الجملة الثانية أولاً؟','Worüber spricht der zweite Satz?'),[T('عن الدرّاجة وما يحدث لها','über das Fahrrad und was damit passiert'),T('عن الميكانيكي وما يفعله','über den Mechaniker und seine Arbeit')],0,T('انتقل التركيز من الشخص إلى الشيء. هذا هو معنى Passiv.','Im Mittelpunkt steht nicht mehr die Person, sondern die Sache. Genau das ist Passiv.'),{situation:T('الجملتان عن الموقف نفسه.','Beide Sätze beschreiben dieselbe Situation.'),prompt:'1. Der Mechaniker repariert das Fahrrad.\n2. Das Fahrrad wird repariert.'});
pick('d-agree','multiple_choice',W,'rec',1,'fahrrad','discover',T('ما الذي تغيّر، ولماذا؟','Was ist anders und warum?'),[T('wird صار werden، لأن الدرّاجات جمع','wird ist jetzt werden, weil es mehrere Fahrräder sind'),T('repariert تغيّر، لأن الدرّاجات جمع','repariert ist anders, weil es mehrere Fahrräder sind'),T('لم يتغيّر شيء في الفعل','Am Verb ist nichts anders')],0,T('werden يتبع الشيء، وrepariert يبقى كما هو.','werden passt sich an, repariert bleibt gleich.'),{prompt:'Das Fahrrad wird repariert.\nDie Fahrräder werden repariert.'});

/* practice */
pick('p-form-1','multiple_choice',F,'rec',1,'fahrrad','practice',T('أي جملة في Passiv؟','Welcher Satz ist Passiv?'),['Das Rad wird geputzt.','Das Rad ist neu.','Tom putzt das Rad.'],0,T('wird + geputzt: ما يحدث للدرّاجة.','wird + geputzt: Das passiert mit dem Rad.'));
order('p-form-2',[F,O],1,'post','practice','Der Brief wird heute verschickt.',T('wird ثانياً، وverschickt في الآخر.','wird auf Position 2, verschickt am Ende.'),{accepted_answers:['Heute wird der Brief verschickt.'],common_errors:[{re:'verschickt heute$',error:'participle_early'}]});
change('p-form-3',[F,S],2,'kueche','practice','Man kocht die Suppe.','Die Suppe wird gekocht.',T('die Suppe مفرد ← wird، وkochen ← gekocht.','die Suppe ist Singular → wird, kochen → gekocht.'),{common_errors:[{re:'kochen$',error:'infinitive'},{set:'sentence_sg'}],hint:T('ابدئي بـ Die Suppe.','Beginne mit: Die Suppe')});
fix('p-form-4',F,3,'fahrrad','practice','Das Auto wird reparieren.','Das Auto wird repariert.',T('بعد werden يأتي في Passiv التصريف الثالث.','Im Passiv steht nach werden das Partizip II.'),{common_errors:[{re:'gerepariert$',error:'participle_form'},{re:'reparieren$',error:'infinitive'},{set:'sentence_sg'}]});
gap('p-wer-1',W,1,'fahrrad','practice',Q.werden,'Die Räder ___ heute geprüft.','werden',T('die Räder جمع ← werden.','die Räder ist Plural → werden.'),set('pl'));
gap('p-wer-2',W,1,'post','practice',Q.werden,'Das Paket ___ nach Berlin geschickt.','wird',T('das Paket مفرد ← wird.','das Paket ist Singular → wird.'),set('sg'));
fix('p-wer-3',W,2,'post','practice','Die Briefe wird verschickt.','Die Briefe werden verschickt.',T('die Briefe جمع ← werden.','die Briefe ist Plural → werden.'),{common_errors:[{set:'sentence_pl'}]});
gap('p-wer-4',W,2,'arzt','practice',Q.werden,'Du ___ gleich untersucht.','wirst',T('du ← wirst.','du → wirst.'),set('person'));
gap('p-wer-5',W,3,'reise','practice',Q.werden,'Ihr ___ morgen vom Bahnhof abgeholt.','werdet',T('ihr ← werdet.','ihr → werdet.'),set('person'));
gap('p-part-1',Z,1,'baustelle','practice',Q.part,'Hier wird ein Haus ___.','gebaut',T('bauen فعل منتظم: gebaut.','bauen ist regelmäßig: gebaut.'),part('bauen','gebauen','gebautet'));
gap('p-part-2',Z,2,'laden','practice',Q.part,'Die Tür wird um acht Uhr ___.','geschlossen',T('schließen فعل شاذ: geschlossen.','schließen ist unregelmäßig: geschlossen.'),part('schließen','geschließt','geschließen','geschlosst'));
gap('p-part-3',Z,2,'haus','practice',Q.part,'Das Licht wird ___.','ausgemacht',T('فعل منفصل: aus-ge-macht.','Trennbar: aus-ge-macht.'),part('ausmachen','geausmacht','ausmacht','ausgemachen'));
gap('p-part-4',Z,1,'laden','practice',Q.part,'Hier wird Obst ___.','verkauft',T('الأفعال بـ ver- بلا ge: verkauft.','Verben mit ver- ohne ge: verkauft.'),part('verkaufen','geverkauft','vergekauft'));
gap('p-tra-1',S,1,'kueche','practice',T('أكملي الجملة الثانية بالأداة المناسبة.','Ergänze den Artikel im zweiten Satz.'),'Der Koch wäscht den Salat. → ___ Salat wird gewaschen.','der',T('den Salat صار فاعلاً: der Salat.','den Salat ist jetzt Subjekt: der Salat.'),oops(['den','object_kept']));
change('p-tra-2',[S,F],2,'post','practice','Der Postbote bringt den Brief.','Der Brief wird gebracht.',T('den Brief ← der Brief، وbringen ← gebracht.','den Brief → der Brief, bringen → gebracht.'),{accepted_answers:['Der Brief wird vom Postboten gebracht.','Der Brief wird von dem Postboten gebracht.'],common_errors:[{re:'gebringt$',error:'participle_form'},{re:'bringen$',error:'infinitive'},{set:'sentence_sg'}]});
change('p-tra-3',[S,W],2,'baustelle','practice','Die Firma baut die Häuser.','Die Häuser werden gebaut.',T('die Häuser جمع ← werden.','die Häuser ist Plural → werden.'),{accepted_answers:['Die Häuser werden von der Firma gebaut.'],common_errors:[{re:'bauen$',error:'infinitive'},{set:'sentence_pl'}]});
fix('p-tra-4',S,3,'kueche','practice','Den Tisch wird gedeckt.','Der Tisch wird gedeckt.',T('der Tisch هو الفاعل الآن، فيكون في Nominativ.','der Tisch ist jetzt das Subjekt, also Nominativ.'),{common_errors:[{set:'sentence_sg'}]});
order('p-ord-1',O,1,'laden','practice','Der Laden wird um acht Uhr geschlossen.',T('wird ثانياً، وgeschlossen في الآخر.','wird auf Position 2, geschlossen am Ende.'),{accepted_answers:['Um acht Uhr wird der Laden geschlossen.'],common_errors:[{re:'geschlossen um acht uhr$',error:'participle_early'}]});
fix('p-ord-2',O,2,'kueche','practice','Der Kuchen wird gebacken heute.','Der Kuchen wird heute gebacken.',T('التصريف الثالث آخر كلمة.','Das Partizip ist das letzte Wort.'),{accepted_answers:['Heute wird der Kuchen gebacken.'],common_errors:[{re:'gebacken heute$',error:'participle_early'}]});
gap('p-von-1',V,1,'fahrrad','practice',Q.gap,'Das Rad wird ___ dem Mechaniker repariert.','von',T('من يقوم بالفعل: von + Dativ.','Die Person: von + Dativ.'),oops(['mit','agent_word'],['durch','agent_word'],['bei','agent_word'],['für','agent_word'],['aus','agent_word']));
gap('p-von-2',V,2,'kueche','practice',Q.art,'Die Suppe wird von ___ Köchin gekocht.','der',T('von + Dativ: die Köchin ← der Köchin.','von + Dativ: die Köchin → der Köchin.'),{cue:'die',...oops(['die','agent_case'],['den','agent_case'],['dem','agent_case'])});
pick('p-von-3','context_selection',V,'com',2,'haus','practice independent',Q.which,['Das Dach wird von meinem Bruder repariert.','Das Dach wird repariert.'],0,T('السؤال عن الشخص، فلا بدّ من ذكره.','Gefragt ist die Person, also muss sie im Satz stehen.'),{situation:T('جارتكِ تسأل: من يصلّح السقف؟','Deine Nachbarin fragt: Von wem wird das Dach repariert?')});
pick('p-zus-1','context_selection',C,'com',1,'fahrrad','practice',Q.which,['Das Fahrrad wird repariert.','Das Fahrrad ist repariert.'],0,T('ما زال العمل جارياً ← wird.','Es wird noch gearbeitet → wird.'),{situation:T('تتّصلين بالورشة. يقول الميكانيكي: «ما زلتُ أعمل على الدرّاجة».','Du rufst in der Werkstatt an. Der Mechaniker arbeitet noch an deinem Rad.'),...oops([1,'sein_for_werden'])});
pick('p-zus-2','context_selection',C,'com',1,'fahrrad','practice',Q.which,['Das Fahrrad ist repariert.','Das Fahrrad wird repariert.'],0,T('انتهى العمل، وهذه النتيجة ← ist.','Die Arbeit ist fertig, das ist das Ergebnis → ist.'),{situation:T('تصل رسالة من الورشة: «يمكنكِ استلام درّاجتكِ الآن».','Die Werkstatt schreibt: Sie können Ihr Fahrrad jetzt abholen.'),...oops([1,'werden_for_state'])});
gap('p-zus-3',C,2,'laden','practice',T('wird أم ist؟','wird oder ist?'),'Schnell! Die Tür ___ gerade geschlossen.','wird',T('gerade: الفعل يحدث الآن ← wird.','gerade: Es passiert jetzt → wird.'),oops(['ist','sein_for_werden']));
gap('p-zus-4',C,2,'kueche','practice',T('wird أم ist؟','wird oder ist?'),'Wir können essen. Der Tisch ___ schon gedeckt.','ist',T('schon: انتهى ← ist.','schon: Es ist fertig → ist.'),oops(['wird','werden_for_state']));

add('p-zus-5','matching',C,'com',2,'haus','practice review',T('ما معنى كل جملة؟','Was bedeuten die Sätze?'),{pairs:[['Das Fenster wird geöffnet.',T('أحدهم يفتحها الآن','Jemand öffnet es gerade')],['Das Fenster ist geöffnet.',T('هي مفتوحة','Es ist offen')],['Der Müll wird abgeholt.',T('الشاحنة أمام البيت الآن','Der Müllwagen ist gerade da')],['Der Müll ist abgeholt.',T('الحاويات فارغة','Die Tonnen sind leer')]]},T('wird: يحدث الآن. ist: هذه هي النتيجة.','wird: Es passiert gerade. ist: Das ist das Ergebnis.'));

/* independent practice: mixed, whole sentences */
pick('i-use-1','context_selection',Uz,'com',1,'laden','independent',T('أي جملة تكتبينها على اللافتة؟','Welcher Satz passt auf das Schild?'),['Die Tür wird um 20 Uhr geschlossen.','Herr Koch schließt um 20 Uhr die Tür.'],0,T('من يُغلق الباب لا يهمّ الزبائن.','Wer die Tür schließt, ist für die Kunden nicht wichtig.'),{situation:T('تكتبين لافتة لباب المتجر. المهم للزبائن هو وقت الإغلاق.','Du schreibst ein Schild für die Ladentür. Für die Kunden zählt nur die Uhrzeit.'),...oops([1,'active_chosen'])});
pick('i-use-2','context_selection',Uz,'com',2,'fahrrad','independent',Q.which,['Er repariert sein Rad.','Sein Rad wird repariert.'],0,T('السؤال عمّا يفعله توم، فالجملة العادية أنسب.','Gefragt ist, was Tom macht. Aktiv passt besser.'),{situation:T('صديقتكِ تسأل: «أين توم؟ ماذا يفعل الآن؟»','Eine Freundin fragt: Wo ist Tom? Was macht er gerade?'),...oops([1,'passive_overused'])});
change('i-1',[F,S],2,'baustelle','independent','Man repariert die Straße.','Die Straße wird repariert.',T('die Straße مفرد ← wird، وrepariert بلا ge.','die Straße ist Singular → wird, repariert ohne ge.'),{common_errors:[{re:'gerepariert$',error:'participle_form'},{re:'reparieren$',error:'infinitive'},{set:'sentence_sg'}]});
change('i-2',[W,F],2,'buero','independent','Man prüft die Unterlagen.','Die Unterlagen werden geprüft.',T('die Unterlagen جمع ← werden.','die Unterlagen ist Plural → werden.'),{common_errors:[{re:'prüfen$',error:'infinitive'},{set:'sentence_pl'}]});
change('i-3',[V,S],3,'arzt','independent','Die Ärztin untersucht den Patienten.','Der Patient wird von der Ärztin untersucht.',T('den Patienten ← der Patient، وdie Ärztin ← von der Ärztin.','den Patienten → der Patient, die Ärztin → von der Ärztin.'),{q:T('قولي الجملة في Passiv واذكري من يقوم بالفعل.','Sag dasselbe im Passiv und nenne die Person.'),common_errors:[{re:'von (die|den|dem) ärztin',error:'agent_case'},{re:'\\b(mit|durch|bei) ',error:'agent_word'},{set:'sentence_sg'}]});
fix('i-4',W,3,'schule','independent review','In Österreich werden Deutsch gesprochen.','In Österreich wird Deutsch gesprochen.',T('Deutsch مفرد ← wird.','Deutsch ist Singular → wird.'),{common_errors:[{set:'sentence_sg'}]});
add('i-5','guided_production',[Z,O],'con',2,'kueche','independent',T('كوّني جملة Passiv من هذه الكلمات.','Bilde einen Passivsatz mit diesen Wörtern.'),{prompt:'die Pizza – im Ofen – backen',correct_answer:'Die Pizza wird im Ofen gebacken.',accepted_answers:['Im Ofen wird die Pizza gebacken.'],common_errors:[{re:'(gebackt|gebacket)$',error:'participle_form'},{re:' backen$',error:'infinitive'},{re:'gebacken im ofen$',error:'participle_early'},{set:'sentence_sg'}]},T('backen فعل شاذ: gebacken، ومكانه في الآخر.','backen ist unregelmäßig: gebacken, am Ende.'));
gap('i-6',C,2,'haus','independent review',T('wird أم ist؟','wird oder ist?'),'Du kannst jetzt duschen. Das Bad ___ schon geputzt.','ist',T('schon: انتهى التنظيف ← ist.','schon: Es ist fertig → ist.'),oops(['wird','werden_for_state']));

/* a text of her own */
/* only nouns whose singular and plural differ: «die Zimmer werden» is right */
const nouns={sg:['fahrrad','rad','bremse','kette','licht','rechnung','suppe','tisch','essen','salat','brot','fleisch','gemüse'],pl:['fahrräder','räder','bremsen','lampen','rechnungen','kunden','tische','gäste','getränke','pizzen','bestellungen']};
add('w-1','free_production',[F,Uz],'spo',2,'werkstatt','produce',T('ماذا يحدث كل يوم في ورشة درّاجات أو في مطعم؟ اكتبي جملتين أو ثلاثاً في Passiv.','Was passiert jeden Tag in einer Fahrradwerkstatt oder in einem Restaurant? Schreib zwei oder drei Sätze im Passiv.'),{require:{feature:'passiv',min:2},nouns,model:'Jeden Morgen wird die Werkstatt geöffnet. Dann werden die Fahrräder repariert. Am Abend werden die Rechnungen geschrieben.',words:['öffnen','reparieren','putzen','kochen','bringen','bezahlen']},T('المهم هنا ما يحدث، لا من يفعله.','Wichtig ist hier, was passiert, nicht wer es tut.'));

/* questions that only look for a cause */
gap('pb-werden',WF,1,'wetter','probe',Q.werden,'Die Leute ___ langsam müde.','werden',T('die Leute جمع ← werden.','die Leute ist Plural → werden.'));
pick('pb-subject','multiple_choice',SU,'com',1,'post','probe',Q.subj,[T('die Pakete','die Pakete'),T('ساعي البريد','der Postbote'),T('لا فاعل فيها','Es gibt kein Subjekt.')],0,T('في Passiv يصبح الشيء هو الفاعل.','Im Passiv ist die Sache das Subjekt.'),{prompt:'Die Pakete werden gebracht.'});
gap('pb-akk',AK,1,'kueche','probe',Q.art,'Der Koch braucht ___ Topf.','den',T('مفعول به مذكّر: den.','Maskulines Objekt: den.'),{cue:'der'});
pick('pb-form','multiple_choice',F,'rec',1,'schule','probe',T('ممّ يتكوّن Passiv؟','Woraus besteht das Passiv?'),['werden + Partizip II','werden + Infinitiv','haben + Partizip II','sein + Infinitiv'],0,T('werden + التصريف الثالث.','werden + Partizip II.'));
gap('pb-part',P2,1,'laden','probe',Q.part,'Ich habe die Rechnung ___.','bezahlt',T('الأفعال بـ be- بلا ge: bezahlt.','Verben mit be- ohne ge: bezahlt.'),{cue:'bezahlen'});
gap('pb-dativ',DA,1,'reise','probe',Q.art,'Ich komme von ___ Arbeit.','der',T('بعد von يأتي Dativ: die ← der.','Nach von steht Dativ: die → der.'),{cue:'die'});
pick('pb-state','context_selection',C,'com',1,'kueche','probe',T('ماذا تعني الجملة؟','Was bedeutet der Satz?'),[T('الطعام جاهز.','Das Essen ist fertig.'),T('أحدهم يطبخ الآن.','Jemand kocht gerade.')],0,T('ist gekocht: النتيجة موجودة.','ist gekocht: Das Ergebnis ist da.'),{situation:T('تقرئين هذه الرسالة.','Du liest diese Nachricht.'),prompt:'Das Essen ist gekocht.'});

/* what a later rule asks about this one (b2-1, b2-4) */
change('dg-form-1',F,1,'post','diagnose','Man druckt die Briefe.','Die Briefe werden gedruckt.',T('die Briefe جمع ← werden، وdrucken ← gedruckt.','die Briefe ist Plural → werden, drucken → gedruckt.'),{common_errors:[{re:'drucken$',error:'infinitive'},{set:'sentence_pl'}]});
gap('dg-form-2',F,1,'strasse','diagnose',Q.part,'Hier wird eine Brücke ___.','gebaut',T('werden + التصريف الثالث: gebaut.','werden + Partizip II: gebaut.'),part('bauen','gebauen'));
pick('dg-use-1','context_selection',Uz,'com',1,'haus','diagnose',T('أي جملة تكتبينها على الباب؟','Welcher Satz passt auf ein Schild an der Tür?'),['Die Bibliothek wird um 18 Uhr geschlossen.','Frau Vogel schließt um 18 Uhr die Bibliothek.'],0,T('من يُغلق الباب لا يهمّ الزوّار.','Wer die Tür schließt, ist für die Besucher egal.'),{situation:T('لافتة لزوّار المكتبة.','Ein Schild für die Besucher der Bibliothek.')});
pick('dg-use-2','multiple_choice',Uz,'com',1,'post','diagnose',T('عمّ تتكلّم الجملة؟','Worüber spricht der Satz?'),[T('عمّا يحدث للطرد','was mit dem Paket passiert'),T('عمّن يفتح الطرد','wer das Paket öffnet')],0,T('الشخص غير مذكور، والاهتمام بالطرد.','Die Person fehlt, es geht um das Paket.'),{prompt:'Das Paket wird geöffnet.'});

/* only for later reviews */
gap('r-1',[W,F],1,'kueche','review',Q.werden,'Das Brot ___ jeden Morgen frisch gebacken.','wird',T('das Brot مفرد ← wird.','das Brot ist Singular → wird.'),set('sg'));
gap('r-2',Z,2,'post','review',Q.part,'Das Paket wird morgen ___.','abgeholt',T('فعل منفصل: ab-ge-holt.','Trennbar: ab-ge-holt.'),part('abholen','geabholt','abholt'));
change('r-3',[S,F],2,'haus','review','Man renoviert den Balkon.','Der Balkon wird renoviert.',T('den Balkon ← der Balkon.','den Balkon → der Balkon.'),{common_errors:[{re:'gerenoviert$',error:'participle_form'},{re:'renovieren$',error:'infinitive'},{set:'sentence_sg'}]});
order('r-4',O,2,'buero','review','Die Rechnung wird nächste Woche bezahlt.',T('wird ثانياً، وbezahlt في الآخر.','wird auf Position 2, bezahlt am Ende.'),{accepted_answers:['Nächste Woche wird die Rechnung bezahlt.'],common_errors:[{re:'bezahlt nächste woche$',error:'participle_early'}]});
gap('r-5',V,2,'schule','review',Q.art,'Der Kurs wird von ___ Lehrerin geleitet.','der',T('von + Dativ: der Lehrerin.','von + Dativ: der Lehrerin.'),{cue:'die',...oops(['die','agent_case'],['den','agent_case'],['dem','agent_case'])});
add('r-6','free_production',[F,Uz],'spo',2,'kueche','review',T('كيف يُحضَّر طبق تحبّينه؟ اكتبي جملتين في Passiv.','Wie wird ein Gericht gemacht, das du magst? Schreib zwei Sätze im Passiv.'),{require:{feature:'passiv',min:2},nouns,model:'Zuerst wird das Gemüse gewaschen. Dann wird die Suppe gekocht.',words:['waschen','schneiden','kochen','braten','backen']},T('في الوصفات يهمّنا الطبق، لا الطبّاخ.','Bei Rezepten zählt das Gericht, nicht die Person.'));

/* ---------- the test: other questions, other situations, never used above ---------- */
const test=(kind,x={})=>({kind,...x});
gap('t-b1',W,1,'bibliothek','assess',Q.werden,'Die Bücher ___ hier ausgeliehen.','werden',T('die Bücher جمع ← werden.','die Bücher ist Plural → werden.'),test('basic',set('pl')));
gap('t-b2',Z,1,'flughafen','assess',Q.part,'Das Gepäck wird ___.','kontrolliert',T('أفعال -ieren بلا ge: kontrolliert.','Verben auf -ieren ohne ge: kontrolliert.'),test('basic',part('kontrollieren','gekontrolliert')));
order('t-b3',O,1,'hotel','assess','Das Zimmer wird jeden Tag geputzt.',T('wird ثانياً، وgeputzt في الآخر.','wird auf Position 2, geputzt am Ende.'),test('basic',{accepted_answers:['Jeden Tag wird das Zimmer geputzt.'],common_errors:[{re:'geputzt jeden tag$',error:'participle_early'}]}));
gap('t-b4',V,1,'krankenhaus','assess',Q.gap,'Der Patient wird ___ einer Ärztin behandelt.','von',T('من يقوم بالفعل: von + Dativ.','Die Person: von + Dativ.'),test('basic',oops(['mit','agent_word'],['durch','agent_word'],['bei','agent_word'])));
gap('t-b5',W,1,'hotel','assess',Q.werden,'Das Frühstück ___ um sieben Uhr serviert.','wird',T('das Frühstück مفرد ← wird.','das Frühstück ist Singular → wird.'),test('basic',set('sg')));
gap('t-b6',Z,2,'bibliothek','assess',Q.part,'Das Buch wird morgen ___.','zurückgebracht',T('فعل منفصل وشاذ: zurück-ge-bracht.','Trennbar und unregelmäßig: zurück-ge-bracht.'),test('basic',part('zurückbringen','zurückgebringt','gezurückbracht')));
change('t-a1',S,2,'krankenhaus','assess','Die Pflegerin misst den Blutdruck.','Der Blutdruck wird gemessen.',T('den Blutdruck ← der Blutdruck.','den Blutdruck → der Blutdruck.'),test('apply',{accepted_answers:['Der Blutdruck wird von der Pflegerin gemessen.'],cue:'messen → gemessen',common_errors:[{re:'messen$',error:'infinitive'},{set:'sentence_sg'}]}));
change('t-a2',[F,W],2,'bibliothek','assess','Man öffnet die Türen um neun Uhr.','Die Türen werden um neun Uhr geöffnet.',T('die Türen جمع ← werden.','die Türen ist Plural → werden.'),test('apply',{accepted_answers:['Um neun Uhr werden die Türen geöffnet.'],common_errors:[{re:' öffnen$',error:'infinitive'},{re:'geöffnet um neun uhr$',error:'participle_early'},{set:'sentence_pl'}]}));
fix('t-a3',S,2,'flughafen','assess','Den Koffer wird gewogen.','Der Koffer wird gewogen.',T('der Koffer هو الفاعل.','der Koffer ist das Subjekt.'),test('apply',{common_errors:[{set:'sentence_sg'}]}));
pick('t-a4','context_selection',C,'com',2,'hotel','assess',Q.which,['Ihr Zimmer wird noch geputzt.','Ihr Zimmer ist geputzt.'],0,T('ما زال التنظيف جارياً ← wird.','Es wird noch gearbeitet → wird.'),test('apply',{situation:T('تصلين إلى الفندق باكراً. الموظف يقول إن عليكِ الانتظار قليلاً.','Du kommst zu früh ins Hotel. Du musst noch kurz warten.'),...oops([1,'sein_for_werden'])}));
pick('t-t1','context_selection',Uz,'com',2,'stadtfest','assess',T('أي جملة تناسب البرنامج؟','Welcher Satz passt ins Programm?'),['Um 22 Uhr wird die Musik ausgemacht.','Ich mache um 22 Uhr die Musik aus.'],0,T('الجيران يهمّهم الوقت، لا الشخص.','Für die Nachbarn zählt die Uhrzeit, nicht die Person.'),test('transfer',{situation:T('تكتبين للجيران برنامج مهرجان المدينة.','Du schreibst für die Nachbarn das Programm vom Stadtfest.'),...oops([1,'active_chosen'])}));
gap('t-t2',C,3,'flughafen','assess',T('werden أم sind؟','werden oder sind?'),'Der Flug ist voll. Alle Plätze ___ besetzt.','sind',T('الحديث عن حالة موجودة: لا مكان خالياً ← sind.','Es geht um den Zustand: Kein Platz ist frei → sind.'),test('transfer',oops(['werden','werden_for_state'])));
add('t-t3','guided_production',[F,Uz],'con',2,'stadtfest','assess',T('كوّني جملة للافتة من هذه الكلمات.','Schreib mit diesen Wörtern einen Satz für ein Schild.'),{kind:'transfer',prompt:'die Straße – am Samstag – sperren',correct_answer:'Die Straße wird am Samstag gesperrt.',accepted_answers:['Am Samstag wird die Straße gesperrt.'],common_errors:[{re:' sperren$',error:'infinitive'},{re:'gesperrt am samstag$',error:'participle_early'},{set:'sentence_sg'}]},T('sperren فعل منتظم: gesperrt.','sperren ist regelmäßig: gesperrt.'));
change('t-t4',[Z,S],3,'stadtfest','assess','Eine Firma baut die Bühne auf.','Die Bühne wird aufgebaut.',T('aufbauen فعل منفصل: aufgebaut.','aufbauen ist trennbar: aufgebaut.'),test('transfer',{accepted_answers:['Die Bühne wird von einer Firma aufgebaut.'],common_errors:[{re:'(geaufbaut|aufbaut)$',error:'participle_form'},{re:'aufbauen$',error:'infinitive'},{set:'sentence_sg'}]}));
add('t-p1','free_production',[F,Uz],'spo',2,'hotel','assess',T('ماذا يحدث كل صباح في الفندق؟ اكتبي جملتين في Passiv.','Was passiert jeden Morgen in einem Hotel? Schreib zwei Sätze im Passiv.'),{kind:'production',require:{feature:'passiv',min:2},nouns:{sg:['frühstück','bad','bett','gepäck'],pl:['betten','gäste','handtücher']},model:'Die Betten werden gemacht. Das Frühstück wird serviert.',words:['putzen','machen','servieren','wechseln']},T('المهم ما يحدث في الفندق، لا من يفعله.','Wichtig ist, was im Hotel passiert.'));
add('t-p2','free_production',[F,Uz],'spo',2,'bibliothek','assess',T('ماذا يحدث كل يوم في المكتبة؟ اكتبي جملتين في Passiv.','Was passiert jeden Tag in einer Bibliothek? Schreib zwei Sätze im Passiv.'),{kind:'production',require:{feature:'passiv',min:2},nouns:{sg:['buch','raum'],pl:['bücher','räume','kunden']},model:'Bücher werden ausgeliehen. Am Abend werden die Computer ausgemacht.',words:['ausleihen','zurückbringen','sortieren','öffnen']},T('المهم ما يحدث، لا من يفعله.','Wichtig ist, was passiert.'));

/* what the sentences mean: id=Arabic|English; «late»: shown only after the answer, because it would give it away */
const MEAN=`
dg-werden-1=الجو يبرد اليوم.|It is getting cold today.
dg-werden-2=الأيام تطول الآن.|The days are getting longer now.
br-werden-1=ستتعافى قريباً.|You will be well again soon.
br-werden-2=لا بدّ أنكم تتعبون.|You are surely getting tired.
dg-part-1=كتبتُ الرسالة.|I have written the letter.
dg-part-2=صلّحنا السيارة.|We have repaired the car.
br-part-1=فتح الباب.|He opened the door.
br-part-2=طبخت الحساء.|She cooked the soup.
dg-akk-1=الكعكة يأكلها أخي.|My brother is eating the cake.|late
dg-akk-2=أقرأ الرسالة.|I am reading the letter.
br-akk-1=هل ترى الكلب؟|Do you see the dog?
br-akk-2=الكلب يُطعِمه الطفل.|The child is feeding the dog.|late
dg-subj-1=اليوم تطبخ أختي الحساء.|Today my sister is cooking the soup.|late
dg-subj-2=الرسالة يكتبها المدير.|The boss is writing the letter.|late
br-subj-1=في المساء يطبخ والداي الأرز.|In the evening my parents cook rice.|late
br-subj-2=اليوم تصل الطرود.|The parcels are coming today.
dg-ord-1=اشتريتُ اليوم خبزاً.|I bought bread today.
dg-ord-2=غداً يجب أن ينهض توم باكراً.|Tom has to get up early tomorrow.
br-ord-1=شاهدنا أمس فيلماً.|We saw a film yesterday.
br-ord-2=لينا تريد أن تقرأ الكتاب يوم الاثنين.|Lina wants to read the book on Monday.
dg-pr-1=الطبّاخ يحضّر السلطة.|The cook is making the salad.
dg-pr-2=تتعلّم الألمانية كل يوم.|You learn German every day.
br-pr-1=نلعب اليوم كرة القدم.|We are playing football today.
dg-dat-1=أذهب بالباص.|I go by bus.
dg-dat-2=الهدية من الجارة.|The present is from the neighbour.
br-dat-1=أتكلّم مع الطبيبة.|I am talking to the doctor.
n-focus=1. الميكانيكي يصلّح الدرّاجة. 2. الدرّاجة تُصلَّح.|1. The mechanic repairs the bicycle. 2. The bicycle is being repaired.|late
d-agree=الدرّاجة تُصلَّح. الدرّاجات تُصلَّح.|The bicycle is being repaired. The bicycles are being repaired.
p-form-1=الدرّاجة تُنظَّف.|The bike is being cleaned.
p-form-2=الرسالة تُرسَل اليوم.|The letter is being sent today.
p-form-3=الحساء يُطبَخ.|The soup is being cooked.
p-form-4=السيارة تُصلَّح.|The car is being repaired.
p-wer-1=الدرّاجات تُفحَص اليوم.|The bikes are being checked today.
p-wer-2=الطرد يُرسَل إلى برلين.|The parcel is being sent to Berlin.
p-wer-3=الرسائل تُرسَل.|The letters are being sent.
p-wer-4=ستُفحَص حالاً.|You will be examined in a moment.
p-wer-5=ستُستقبَلون غداً في المحطة.|You will be picked up from the station tomorrow.
p-part-1=هنا يُبنى بيت.|A house is being built here.
p-part-2=الباب يُغلَق الساعة الثامنة.|The door is closed at eight o’clock.
p-part-3=الضوء يُطفَأ.|The light is being switched off.
p-part-4=هنا تُباع الفواكه.|Fruit is sold here.
p-tra-1=الطبّاخ يغسل السلطة. السلطة تُغسَل.|The cook washes the salad. The salad is being washed.
p-tra-2=الرسالة تُحضَر.|The letter is being brought.
p-tra-3=البيوت تُبنى.|The houses are being built.
p-tra-4=المائدة تُجهَّز.|The table is being laid.
p-ord-1=المتجر يُغلَق الساعة الثامنة.|The shop is closed at eight o’clock.
p-ord-2=الكعكة تُخبَز اليوم.|The cake is being baked today.
p-von-1=الدرّاجة يصلّحها الميكانيكي.|The bike is being repaired by the mechanic.
p-von-2=الحساء تطبخه الطاهية.|The soup is cooked by the cook.
p-von-3=السقف يصلّحه أخي.|The roof is being repaired by my brother.
p-zus-1=الدرّاجة قيد التصليح.|The bicycle is being repaired.
p-zus-2=الدرّاجة مُصلَّحة وجاهزة.|The bicycle is repaired.
p-zus-3=بسرعة! الباب يُغلَق الآن.|Quick! The door is just being closed.
p-zus-4=يمكننا أن نأكل. المائدة جاهزة.|We can eat. The table is already laid.
i-use-1=الباب يُغلَق الساعة 20.|The door is closed at 8 pm.
i-use-2=هو يصلّح درّاجته.|He is repairing his bike.
i-1=الشارع يُصلَّح.|The street is being repaired.
i-2=الأوراق تُفحَص.|The documents are being checked.
i-3=المريض تفحصه الطبيبة.|The patient is being examined by the doctor.
i-4=في النمسا يُتكلَّم بالألمانية.|German is spoken in Austria.
i-5=البيتزا تُخبَز في الفرن.|The pizza is baked in the oven.
i-6=يمكنك الآن أن تستحمّ. الحمّام نظيف.|You can shower now. The bathroom has been cleaned.
pb-werden=الناس يتعبون شيئاً فشيئاً.|People are slowly getting tired.
pb-subject=الطرود تُحضَر.|The parcels are being brought.
pb-akk=الطبّاخ يحتاج إلى القِدر.|The cook needs the pot.
pb-part=دفعتُ الفاتورة.|I have paid the bill.
pb-dativ=أنا قادم من العمل.|I am coming from work.
r-1=الخبز يُخبَز طازجاً كل صباح.|The bread is baked fresh every morning.
r-2=الطرد سيُستلَم غداً.|The parcel will be collected tomorrow.
r-3=الشرفة تُجدَّد.|The balcony is being renovated.
r-4=الفاتورة تُدفَع الأسبوع القادم.|The bill will be paid next week.
r-5=الدورة تديرها المعلّمة.|The course is led by the teacher.
t-b1=هنا تُعار الكتب.|Books are lent here.
t-b2=الأمتعة تُفتَّش.|The luggage is being checked.
t-b3=الغرفة تُنظَّف كل يوم.|The room is cleaned every day.
t-b4=المريض تعالجه طبيبة.|The patient is treated by a doctor.
t-b5=الفطور يُقدَّم الساعة السابعة.|Breakfast is served at seven o’clock.
t-b6=الكتاب سيُعاد غداً.|The book will be returned tomorrow.
t-a1=ضغط الدم يُقاس.|The blood pressure is being measured.
t-a2=الأبواب تُفتَح الساعة التاسعة.|The doors are opened at nine o’clock.
t-a3=الحقيبة تُوزَن.|The suitcase is being weighed.
t-a4=غرفتك ما زالت تُنظَّف.|Your room is still being cleaned.
t-t1=الساعة 22 تُطفَأ الموسيقى.|The music is switched off at 10 pm.
t-t2=الرحلة ممتلئة. كل المقاعد محجوزة.|The flight is full. All the seats are taken.
t-t3=الشارع يُغلَق يوم السبت.|The street is closed on Saturday.
t-t4=المنصّة تُركَّب.|The stage is being set up.
dg-form-1=الرسائل تُطبَع.|The letters are being printed.
dg-form-2=هنا يُبنى جسر.|A bridge is being built here.
dg-use-1=المكتبة تُغلَق الساعة 18.|The library is closed at 6 pm.
dg-use-2=الطرد يُفتَح.|The parcel is being opened.|late`;
for(const l of MEAN.trim().split('\n')){const i=l.indexOf('='),[ar,en,late]=l.slice(i+1).split('|'),a=activities.find(x=>x.activity_id===l.slice(0,i));Object.assign(a,{tr:{ar,en}},late?{late:true}:{})}

/* ---------- finds passive sentences in a free text; says only what it can see ----------
   counted: a present form of werden with a participle in the same clause. Futur, würde, wurde and ist + participle are not errors,
   they are only not what was asked for (notes). The number is judged only for nouns the task knows */
const STRONG=new Set('geliehen getroffen gestrichen gebunden geboten gehoben geladen gehangen geschoben geschrieben geschlossen gesprochen gebacken gegessen getrunken gebrochen gegeben genommen gelesen gesehen gewaschen geschnitten gebraten gebracht gegossen gerufen gefunden getragen gestohlen geworfen gewogen gemessen gefahren gehalten gelassen gezogen gesungen verloren vergessen vergeben verschrieben verbunden verboten versprochen beschrieben besprochen begonnen bekommen beraten empfohlen empfangen entschieden entlassen erhoben unterschrieben unterhalten übernommen zerschnitten zerbrochen'.split(' '));
const PRE='(?:ab|an|auf|aus|bei|ein|fest|her|hin|los|mit|nach|um|vor|weg|weiter|zu|zurück|zusammen)',NOT=new Set('gehen geben genießen gewinnen gefallen gehören geschehen geht gibt gehört gefällt genau gerecht'.split(' '));
const isPart=w=>!NOT.has(w)&&(STRONG.has(w)||new RegExp('^'+PRE+'?ge[a-zäöüß]{2,}t$').test(w)||/[a-zäöüß]{2,}iert$/.test(w)||/^(be|ver|er|ent|zer|über|unter|wieder)[a-zäöüß]{2,}t$/.test(w)||[...STRONG].some(s=>w.length>s.length&&w.endsWith(s)&&new RegExp('^'+PRE+'$').test(w.slice(0,-s.length))));
const detect={passiv:(text,a)=>{
  const hits=[],notes=[],N=a.nouns||{sg:[],pl:[]};
  let list=false; // «das Brot und der Salat werden …»: a part without a verb belongs to the subject of the next one
  for(const cl of text.split(/([.!?;:\n]+)|,|\b(?:und|aber|oder)\b/i)){if(cl==null)continue;if(/^[.!?;:\n]+$/.test(cl)){list=false;continue}
    const ws=cl.toLowerCase().replace(/[^a-zäöüß\s]/g,' ').split(/\s+/).filter(Boolean),p=ws.find(isPart),t=cl.trim();if(!ws.length)continue;
    const v=ws.find(w=>/^(werde|wirst|wird|werden|werdet)$/.test(w)),joined=list;list=!v&&!p;
    if(!v){if(p&&ws.some(w=>/^(würde[n]?|wuerden?)$/.test(w)))notes.push({text:t,note:T('würde للتخيّل. للحاضر: wird أو werden.','würde ist Fantasie. Im Präsens: wird oder werden.')});
      else if(p&&ws.some(w=>/^wurden?$/.test(w)))notes.push({text:t,note:T('هذه جملة Passiv في الماضي. المطلوب هنا الحاضر.','Das ist Passiv in der Vergangenheit. Gesucht ist das Präsens.')});
      else if(p&&ws.some(w=>/^(ist|sind)$/.test(w)))notes.push({text:t,note:T('ist أو sind تصف النتيجة. لما يحدث: wird أو werden.','ist und sind beschreiben das Ergebnis. Für den Vorgang: wird oder werden.')});continue}
    if(!p){if(/en$/.test(ws[ws.length-1]||'')&&ws[ws.length-1]!==v)notes.push({text:t,note:T('werden + المصدر يعني المستقبل. في Passiv يأتي التصريف الثالث.','werden + Infinitiv ist Futur. Im Passiv steht das Partizip II.')});continue}
    const known=l=>ws.filter((w,i)=>l.includes(w)&&(i===0||/^(der|die|das|alle|viele|ein|eine)$/.test(ws[i-1])&&!/^(an|auf|für|in|durch|ohne|um|gegen|über|vor|neben)$/.test(ws[i-2]||''))),one=known(N.sg.filter(w=>!N.pl.includes(w))),many=known(N.pl.filter(w=>!N.sg.includes(w))),modal=ws.some(w=>/^(kann|können|muss|müssen|darf|dürfen|soll|sollen)$/.test(w));
    if(!modal&&ws[0]==='den'&&N.sg.includes(ws[1])&&v==='wird')hits.push({ok:false,text:t,error:'object_kept',skills:[S]});
    else if(!modal&&v==='wird'&&many.length&&!one.length)hits.push({ok:false,text:t,error:'wird_for_plural',skills:[W]});
    else if(!modal&&!joined&&v==='werden'&&one.length&&!many.length)hits.push({ok:false,text:t,error:'werden_for_singular',skills:[W]});
    else hits.push({ok:true,text:t,skills:[F,Uz]})}
  return{hits,notes}}};

LANG.GRAM.add({skills,cards,errors,error_sets,activities,detect,
 lessons:[{lesson_id:'passiv-praesens-1',grammar_id:'passiv-praesens',version:2,focus:'function',minutes:35,
   title:T('المبني للمجهول في الحاضر','Passiv im Präsens'),
   skills:[Uz,F,W,Z,S,O,V,C],
   need:'c-need',context:'c-context',noticing:['n-focus'],discovery:['d-agree'],
   segments:[{skills:[F],card:'c-form',bridge:'c-bridge'},{skills:[W],card:'c-agree'},{skills:[Z],card:'c-partizip'},{skills:[S],card:'c-transform'},{skills:[O],card:'c-order',n:1},{skills:[V],card:'c-von',n:1}],
   contrast:{card:'c-contrast',skills:[C]},independent:5,production:['w-1'],
   assess:{basic:3,apply:2,transfer:2,production:1}}],
 /* unit of the course → lesson of the engine */
 course:{'b1-4':'passiv-praesens-1'},
 /* the older exercises of the unit stay in the unit test; this says which skill each one is about */
 course_skills:{
  'Ihr Antrag ___ gerade bearbeitet.':[W],'Die Unterlagen ___ jetzt geprüft.':[W],'Der Brief wird morgen ___.':[Z],'In der Apotheke ___ viele Medikamente verkauft.':[W],'Hier wird Deutsch ___.':[Z],'Das Formular ___ online ausgefüllt.':[W],'Übersetzungen werden nur ___, wenn sie offiziell sind.':[Z],
  'Der Bescheid ___ per Post geschickt.':[W],'Die Dokumente werden ___.':[Z],'Hier ___ keine Kreditkarten akzeptiert.':[W],'Die Pakete ___ am Montag gebracht.':[W],'Die Tür wird um 20 Uhr ___.':[Z]}
});
})();
