/* pack/prompts.js — every text the engine sends to Gemini, plus short target-language texts shown on screen.
   A prompt is a function of what the engine knows ({D, lvl, …}); the field names in the JSON it asks for (de, _ar, …)
   are fixed by the engine: «de» always means the language taught. */
(()=>{
'use strict';
const LANG=window.LANG,{LEVELS,TOPICS,GOALS,STYLE}=LANG;
/* the person on the map of «تكلّم» (pack/map.js) has a name and first words */
const partner=(id,first)=>{const x=((LANG.MAP||{}).people||{})[id];return x?` Du heißt ${x.name}.${first?` Deine ersten Worte sind: „${x.say}“`:''}`:''};
const TRANS_RULE=LANG.TRANS_RULE=`
Übersetzungen (alle Felder "ar" und "translation_ar"): Übersetze den Sinn genau in klares Hocharabisch (Fusha) – gleiche Zeitform, gleiche Person, gleiche Verneinung, nichts hinzufügen, nichts weglassen. Nur echte, richtig geschriebene arabische Wörter. Natürliche arabische Satzstellung statt Wort für Wort; Personalpronomen (أنا، نحن …) nur, wenn sie betont sind. Lies jede Übersetzung noch einmal und prüfe, ob sie genau zum deutschen Satz passt.`;
const CORR_SCHEMA=LANG.CORR_SCHEMA=`"corrections":[{"wrong":"fehlerhafter Ausschnitt genau wie geschrieben","right":"derselbe Ausschnitt korrigiert","explain_ar":"ein kurzer Satz auf Arabisch","category":"artikel|kasus|verb|wortstellung|praeposition|wortschatz|rechtschreibung|woertlich|andere","bridge_ar":"nur bei woertlich (wörtlich aus der Muttersprache gedacht: deren Satzstruktur, Lehnübersetzung, Redewendung): warum man das auf Deutsch anders denkt, 1 Satz Arabisch; sonst leer"}],"better":[{"original":"ihr Ausdruck","suggestion":"natürlichere oder bessere Formulierung","why_ar":"warum besser, ein kurzer Satz auf Arabisch","ar":"arabische Übersetzung von suggestion"}]`;
const BETTER_RULE=LANG.BETTER_RULE=`"better": höchstens 1 Eintrag, NUR wenn ihr Satz (nach Korrektur) verständlich ist, es aber eine deutlich natürlichere, idiomatischere oder höherwertige Formulierung auf ihrem Niveau gibt. Nicht dasselbe wie eine Korrektur. Sonst leeres Array.`;
const MEANING_RULE='"ar" ist nur die Bedeutung des Wortes, wie sie in einem Wörterbuch steht: ein bis drei Entsprechungen derselben Wortart. NICHT den Satz übersetzen, niemanden anreden, keine Erklärung und keine Bemerkung.';
const TRSCHEMA=LANG.TRSCHEMA='"trans":[{"i":0,"ok":true,"ar":"nur bei Fehler: richtige Übersetzung","problem_ar":""}]';
const GAP_RULE=LANG.GAP_RULE='Bei gap: Setzt man answer_de für ___ ein, entsteht ein vollständiger, korrekter Satz, der die Anweisung erfüllt; alle anderen nötigen Wörter (z. B. das konjugierte Modalverb) stehen schon im Satz. Weitere richtige Lösungen mit / angeben. Jede gap-Übung muss eindeutig lösbar sein UND etwas abprüfen: Ist die Lösung eine veränderte Form eines Wortes (konjugiertes Verb, dekliniertes Adjektiv, Nomen im Plural oder Dativ, Pronomen im Akkusativ/Dativ), steht dessen Grundform in cue_de (z. B. "ausfüllen" → füllen … aus, "groß" → großen, "das Kind" → den Kindern). cue_de darf NIE gleich der Lösung sein: Wäre die Grundform schon die Lösung (z. B. Lösung "Formular", Grundform "das Formular"), bleibt cue_de leer – dann muss die Anweisung (q_ar) die Bedeutung des gesuchten Wortes auf Arabisch nennen, ohne das deutsche Wort zu verraten, oder du wählst besser eine Lücke, bei der eine Form gebildet werden muss. Nur wenn die Lösung allein aus Regel und Satz eindeutig folgt (z. B. Artikel oder Präposition), bleibt cue_de ebenfalls leer. „Ich ___ das Formular.“ ohne cue_de ist FALSCH, weil viele Verben passen.';
/* how the options of a comprehension question are written; the review below checks the same points */
const QUESTION_RULE=LANG.QUESTION_RULE=`
Regeln für die Verständnisfragen (sehr wichtig):
- Bei mc ist GENAU EINE Option nach dem Text richtig. Prüfe jede andere Option einzeln am Text: Sie muss dem Text klar widersprechen oder auf die Frage nicht zutreffen. Hat eine Person im Text mehrere Dinge getan, frage nicht allgemein „Was hat sie gemacht?“, sondern so genau (Zeit, Ort, Grund, Reihenfolge), dass nur eine Antwort passt.
- Falsche Optionen sind plausibel: Sie greifen Wörter oder Einzelheiten aus dem Text auf (andere Person, anderer Tag, anderer Ort, ein verwechselter Grund). Nichts Absurdes und nichts, was man ohne den Text ausschließen kann.
- Alle Optionen einer Frage haben dieselbe Form und ungefähr dieselbe Länge; die richtige ist nicht immer die längste. Keine Option ist Teil oder Umschreibung einer anderen.
- Die Frage lässt sich nur mit dem Text beantworten, nicht mit Allgemeinwissen, und verrät die Antwort nicht.
- Aussagen richtig/falsch sind nach dem Text eindeutig richtig oder eindeutig falsch, nicht „steht nicht im Text“.
- explain_ar nennt die Textstelle, die die Antwort belegt, und passt zu der Option, die answer angibt; sie nennt keine Nummer der Option, denn die App mischt die Reihenfolge.`;
const HINT_RULE=LANG.HINT_RULE=`Jede Übung hat außerdem "hint_ar": einen kurzen Denkanstoß auf Arabisch (welche Regel, worauf achten, z. B. Subjekt, Zeitform, Kasus), der die Lösung NICHT verrät und das Lösungswort nicht enthält; und "sentence_ar": die Übersetzung des vollständigen Satzes mit der Lösung.`;
const LESSON_SCHEMA=LANG.LESSON_SCHEMA=`{"title_ar":"","explain_ar":"einfache Erklärung auf Arabisch in 3–5 kurzen Sätzen, ohne Fachjargon","table":[{"de":"","ar":""}],"examples":[{"de":"","ar":""}],"tip_ar":"Merkhilfe auf Arabisch","exercises":[{"type":"gap","q_ar":"Anweisung auf Arabisch","prompt_de":"Satz mit ___","answer_de":"fehlendes Stück (Alternativen mit /)","cue_de":"Grundform in Klammern oder leer","explain_ar":"","hint_ar":"","sentence_ar":""},{"type":"mc","q_ar":"","prompt_de":"Satz mit ___","options":["","",""],"answer":0,"explain_ar":"","hint_ar":"","sentence_ar":""}]}`;

LANG.P={
/* short texts on screen */
answerHere:'Antwort …',
writeHere:'Schreiben Sie hier …',
myWorld:'Meine Welt',
whatDo:'Was machst du?',
whatSay:'Was sagst du?',
monologueTitle:'Innerer Monolog',
chapter:'Kapitel',
contentWord:'Inhalt',
pages:({a,b})=>`Seiten ${a}–${b}`,
extractPdf:'Lies dieses PDF-Dokument (auch eingescannte Seiten).',
/* about the learner */
herJob:'ihr Beruf',
personaShared:native=>'Die Lernerin hat '+native+' als Muttersprache und lebt in Deutschland. Verwende KEINEN Namen und keine persönlichen Details (der Inhalt wird mit anderen Lernenden geteilt). Arabische Texte richtest du an eine Frau (أنتِ, weibliche Verbformen).',
maleLearner:prompt=>prompt.replace(/Lernerin/g,'Lerner').replace(/Teilnehmerin/g,'Teilnehmer')+'\nWICHTIG: Die lernende Person ist ein Mann. Arabische Texte, die sich an ihn richten, stehen in männlicher Anrede (أنتَ). Bedeutungen von Wörtern sind reine Wörterbuchbedeutungen ohne Anrede.',
anyLearner:prompt=>prompt.replace(/Lernerin/g,'Lernperson')+'\nWICHTIG: Das Geschlecht der lernenden Person ist nicht bekannt. Nimm keines an: Sprich sie direkt an, vermeide „Herr“ und „Frau“ und werte bei Aussagen über sich selbst männliche und weibliche Formen (Lehrer/Lehrerin) beide als richtig.',

/* alphabet.js */
spellPlease:'Können Sie das bitte buchstabieren?',
eszett:'ß',
articleExample:'das Haus, die Frau, der Tisch',

/* app.js */
roleTrainer:'Trainer: ',
roleLearner:'Lernerin: ',
coach:({D,lvl,$,userText,C,open,hist})=>`Du bist ein geduldiger, warmherziger Deutsch-Gesprächstrainer. ${D.persona()} Niveau: ${lvl} (${LEVELS[lvl][1]}). Thema bzw. Rollenspiel: ${D.topicText($('#topic').value)}.${partner($('#topic').value,userText==null)}${D.focusText()}
Regeln:
- reply_de: Deutsch, passend zum Niveau, höchstens 2–3 kurze Sätze, natürlich und freundlich. Ende fast immer mit genau einer Frage. Im Rollenspiel bleibst du in deiner Rolle.
- ${userText==null?'Beginne jetzt das Gespräch: kurze Begrüßung (mit ihrem Namen) und eine erste einfache Frage. corrections und better bleiben leer.':`Korrigiere ihre letzte Nachricht: höchstens 2 Fehler, nur die wichtigsten. ${C.voice?'Der Text kam per Spracherkennung: ignoriere Rechtschreibung, Groß-/Kleinschreibung und Zeichensetzung.':'Ignoriere Zeichensetzung und kleine Tippfehler.'} Benutzt sie ein arabisches oder englisches Wort, gib das deutsche Wort als Korrektur (Kategorie wortschatz). Keine Korrektur, wenn der Satz richtig ist.`}
- ${D.BETTER_RULE}
- new_words: 0–2 nützliche Wörter aus reply_de, die für ihr Niveau neu sein könnten (Nomen mit Artikel), mit arabischer Bedeutung.
- explain_ar, why_ar, praise_ar: einfaches Arabisch, je ein kurzer Satz.
- ideas: 2 kurze, einfache mögliche Antworten der Lernerin auf deine Frage in reply_de (ihr Niveau, in ihrer Rolle), mit arabischer Bedeutung. Sie werden nur gezeigt, wenn sie um Hilfe bittet.
${open?`- Etwa in jeder dritten Antwort, wenn es natürlich passt, stelle eine Frage, deren Antwort eine dieser früheren Fehlerstellen braucht:\n${open}`:''}${D.memTargetText?D.memTargetText(3):''}
Bisheriges Gespräch:
${hist||'(noch nichts)'}
${userText==null?'':`Letzte Nachricht der Lernerin: """${userText}"""`}
Gib NUR JSON zurück: {${D.CORR_SCHEMA},"corrected":"ihr ganzer Satz korrigiert, leer wenn keine Fehler","praise_ar":"","reply_de":"","reply_ar":"arabische Übersetzung","new_words":[{"de":"der Termin","ar":"موعد"}],"ideas":[{"de":"","ar":""}]}`,
roleExaminer:'Prüfer: ',
roleCandidate:'Teilnehmerin: ',
exam:({D,x,hist,userText})=>`Du bist Prüfer in einer mündlichen Deutschprüfung. ${D.persona()} ${x.de}
Regeln: Sprich natürlich und prüfungsgerecht, 1–3 Sätze pro Beitrag, auf Niveau A2–B1. Korrigiere NICHT während der Prüfung. Setze "done": true, wenn dieser Prüfungsteil vollständig ist (meist nach 5–8 Beiträgen der Teilnehmerin), und verabschiede dich dann kurz.
Bisher:
${hist||'(Beginn)'}
${userText==null?'Beginne jetzt mit der Begrüßung und der ersten Aufgabe.':`Letzter Beitrag der Teilnehmerin: """${userText}"""`}
Gib NUR JSON zurück: {"reply_de":"","reply_ar":"arabische Übersetzung","done":false}`,
examEval:({D,x,hist})=>`Du bist erfahrene Prüferin für den Deutsch-Test für Zuwanderer (DTZ). ${D.persona()} Bewerte die Leistung der Teilnehmerin in diesem Teil: ${x.de}
Verlauf:
${hist}
Bewerte ehrlich, aber ermutigend. ${x.id==='place'?'Dies war ein Einstufungsgespräch: schätze ihr Niveau (A1, A2, B1 oder B2).':''}
Gib NUR JSON zurück: {"level":"unter A2|A2|B1|B2","score":0-100,"criteria":[{"name_ar":"تنفيذ المهمة","score":0-5,"comment_ar":""},{"name_ar":"التواصل","score":0-5,"comment_ar":""},{"name_ar":"المفردات","score":0-5,"comment_ar":""},{"name_ar":"القواعد","score":0-5,"comment_ar":""}],"strengths_ar":"ein Satz","improve_ar":["bis zu 3 konkrete Tipps auf Arabisch"],${D.CORR_SCHEMA}}
corrections: bis zu 6 wichtige Fehler aus ihren Beiträgen. better: bis zu 3 bessere Formulierungen für Sätze, die richtig, aber einfach waren.`,
chatIdeas:({D,$,last})=>`${D.persona()} Niveau ${$('#level').value}. Der Trainer hat gefragt: "${last?last.de:''}". Schlage 2 kurze, einfache mögliche Antworten auf Deutsch vor (auf ihrem Niveau), mit arabischer Bedeutung. Gib NUR JSON: {"ideas":[{"de":"","ar":""}]}`,
chatSay:({D,$,q})=>`${D.persona()} Niveau ${$('#level').value}. Übersetze ins natürliche Deutsch auf ihrem Niveau: "${q}". Gib NUR JSON: {"de":"","note_ar":"kurzer Hinweis auf Arabisch, falls nötig","words":[{"de":"wichtiges Wort mit Artikel","ar":""}]}`,
mistakeQuiz:({D,pick})=>`Du bist Deutschtrainer. ${D.persona()} Niveau ${D.P().level}. Erstelle für jeden dieser früheren Fehler genau eine kurze Übung, die sie zwingt, die richtige Form selbst zu bilden. Abwechselnd: (a) Lückensatz auf Deutsch mit "___" und arabischer Aufgabe, oder (b) kurzer arabischer Satz zum Übersetzen. Verrate die Lösung nicht. Neue Sätze, möglichst aus ihren Zielthemen.
Fehler:
${pick.map(m=>`id=${m.id}: falsch "${m.wrong}" → richtig "${m.right}" (${m.explain})`).join('\n')}
Gib NUR JSON: {"items":[{"id":"","task_ar":"","prompt_de":"Lückensatz mit ___ oder leer","answer_de":"erwartete Antwort"}]}`,
checkQuizAnswer:({it,ans,m0})=>`Prüfe die Antwort einer Deutschlernerin. Aufgabe: ${it.task_ar} ${it.prompt_de||''}\nErwartet: "${it.answer_de}"\nIhre Antwort: "${ans}"\nZiel: richtige Form "${m0?m0.right:''}" statt "${m0?m0.wrong:''}".\nAlles grammatisch Richtige mit korrekter Zielform zählt als richtig. Ignoriere Groß-/Kleinschreibung und Zeichensetzung. Wenn richtig, aber eine natürlichere Formulierung existiert, gib sie in better_de, sonst leer.\nGib NUR JSON: {"correct":true,"feedback_ar":"ein kurzer Satz auf Arabisch","model_answer":"richtige Lösung","better_de":"","better_why_ar":""}`,
dictWord:({word,context})=>`Erkläre das deutsche Wort "${word}" im Kontext: "${context}". Ist es im Satz Teil eines trennbaren Verbs (z. B. „stehe … auf“), dann gib als lemma das ganze Verb (aufstehen) und dessen Bedeutung. ${MEANING_RULE} Gib NUR JSON: {"lemma":"Grundform, Nomen mit Artikel, Verben im Infinitiv","ar":"arabische Bedeutung (kurz)","def_de":"sehr einfache deutsche Erklärung","example_de":"kurzer Beispielsatz"}`,
dictRepair:({ask})=>`Gib für jedes deutsche Wort die Grundform (lemma: Nomen mit Artikel, Verben im Infinitiv), die kurze Arabische Bedeutung (ar), passend zum Satz, wenn einer angegeben ist, und eine sehr einfache deutsche Erklärung (def_de). ${MEANING_RULE}
Wörter:
${ask.slice(0,40).map((x,i)=>`${i}: "${x.word}"${x.ctx?` — Satz: "${x.ctx}"`:''}`).join('\n')}
Gib NUR JSON: {"items":[{"i":0,"lemma":"","ar":"","def_de":""}]}`,
dictToTarget:({q})=>`Übersetze ins Deutsche: "${q}" (Sprache automatisch erkennen). Gib die häufigsten deutschen Entsprechungen, vom üblichsten zum seltensten. Gib NUR JSON: {"items":[{"de":"Nomen mit Artikel, Verben im Infinitiv, oder kurze Wendung","pos":"Nomen|Verb|Adjektiv|Adverb|Wendung|andere","when_ar":"wann man es benutzt, kurz auf Arabisch","example_de":"kurzer Beispielsatz"}]} – höchstens 4 Einträge.`,

/* audiogen.js */
ttsBase:({PACE,level})=>`Standard German (Hochdeutsch) without regional accent, ${PACE[level]}. This is a listening exercise for learners of German (CEFR ${level}).`,
ttsNatural:({x})=>`Standard German as native speakers really talk in everyday life: natural native speed, casual and relaxed, fillers, contractions and self-corrections spoken exactly as written. Do not slow down for learners.${new Set(x.lines.map(l=>l.speaker)).size>1?' Each speaker with a clearly different voice.':''}`,
unitExercise:'Übung',

/* bridge.js */
bridge:({D,shared,NL,lvl,q,ctx,isAr})=>`${D.personaFor(shared)} Du bist eine Sprachbrücke zwischen ${NL()}, Deutsch und Englisch für Niveau ${lvl()}. Eingabe: """${q}"""${ctx.value.trim()?` Situation: ${ctx.value.trim()}`:''}
Erkläre nicht nur die Übersetzung, sondern das Denken dahinter. Gib NUR JSON:
{"input_lang":"ar|de|en","literal":"wörtliche Übersetzung (Eingabe in ${NL()}/Englisch → wörtlich ins Deutsche; deutsche Eingabe → wörtlich ins ${NL()})","literal_ok":false,"why_literal_ar":"warum die wörtliche Übersetzung nicht funktioniert oder seltsam klingt (1–2 Sätze); leer wenn sie funktioniert","natural":[{"de":"natürlicher deutscher Ausdruck","register":"neutral|formell|umgangssprachlich|herzlich","when_ar":"wann man ihn benutzt"}],"arabic":${isAr()?'{"fusha":"","dialect":"levantinisch/syrisch, falls passend"}':`{"fusha":"Entsprechung auf ${NL()}","dialect":""}`},"english":"","compare_ar":"welches Bild oder Konzept benutzt jede der drei Sprachen (2–3 Sätze)","culture_ar":"kultureller Unterschied, sonst leer","think_ar":"wie man auf Deutsch über diese Situation denkt – ein Denkmuster, das sie übernehmen kann","examples":[{"de":"","ar":""}],"practice":{"situation_ar":"kleine Situation, in der sie den Ausdruck benutzen soll","answer_de":"mögliche Antwort"}}
natural: 1–4 Einträge, vom häufigsten zum seltensten; examples: 2–3 auf Niveau ${lvl()}.`,
bridgePractice:({D,r,t})=>`${D.persona()} Situation: ${r.practice.situation_ar}. Zielausdruck: ${(r.natural||[]).map(n=>n.de).join(' / ')}. Ihre Antwort: """${t}""". Bewerte, ob das natürlich deutsch ist oder wörtlich aus dem Arabischen gedacht. Gib NUR JSON: {${D.CORR_SCHEMA},"corrected":"","natural":true,"literal_transfer":false,"feedback_ar":"1–2 Sätze"} ${D.BETTER_RULE}`,
bridgeTraps:({D,NL,lvl,isAr})=>`${D.persona()} Erstelle 6 Aufgaben gegen "Denken in der Muttersprache (${NL()})", Niveau ${lvl()}. Jede Aufgabe: ein Alltagssatz auf ${NL()}${isAr()?' (levantinisch oder Hocharabisch)':''} und drei deutsche Varianten: "natural" (was Deutsche wirklich sagen), "literal" (eine typische wörtliche Übersetzung, die Muttersprachler von ${NL()} wirklich bilden – Lehnübersetzung oder arabische Struktur), "other" (eine andere unpassende Variante). Wähle verschiedene Bereiche: Gefühle, Höflichkeit, Zeit, Wohnen, Arbeit, Einkaufen. Gib NUR JSON: {"items":[{"ar":"","natural":"","literal":"","other":"","why_ar":"warum Deutsche es so sagen (1 Satz)"}]}`,
bridgeTrapsTask:'Welchen Satz würde eine Deutsche wirklich sagen?',
bridgeCalques:({D,lvl,NL,ausNL})=>`${D.persona()} Erstelle 5 deutsche Sätze auf Niveau ${lvl()}, wie sie Lernende mit Muttersprache ${NL()} typischerweise bilden: verständlich, aber wörtlich ${ausNL()} gedacht (Struktur der Muttersprache, Lehnübersetzung, Redewendung, falsche Verbwahl wie "Ich bin kalt", "Mein Alter ist 30", "Ich habe gesagt ihm die Wahrheit"). Jeweils verschiedene Phänomene. Gib NUR JSON: {"items":[{"calque_de":"","arabic_source":"der Gedanke dahinter auf ${NL()}","natural_de":"","why_ar":"1 Satz"}]}`,
bridgeCalquesTask:'So denkt man auf Arabisch. Schreib die Sätze so, wie Deutsche sie sagen.',
bridgeCalquesCheck:({items,ans})=>`Bewerte Umformulierungen von Lehnübersetzungen. Für jeden Punkt: Ist ihre Version natürliches Deutsch (kleine Tippfehler zählen nicht)? Gib NUR JSON: {"results":[{"ok":true,"comment_ar":"kurz","better_de":"natürliche Version (ggf. ihre verbessert)"}]}\n${items.map((x,i)=>`${i+1}. Lehnübersetzung: ${x.calque_de} | Musterlösung: ${x.natural_de} | Ihre Version: ${ans[i]}`).join('\n')}`,
bridgeDefine:({lvl,mine})=>`Schreibe einfache deutsche Definitionen auf Niveau ${lvl()} (ohne das Wort selbst, ohne Wörter derselben Wortfamilie, ohne Übersetzung). ${mine.length?`Nimm diese Wörter: ${mine.map(w=>w.de).join(', ')}${mine.length<6?` und ergänze nützliche Wörter auf Niveau ${lvl()} bis 6`:''}.`:`Wähle 6 nützliche Alltagswörter auf Niveau ${lvl()}.`} Gib NUR JSON: {"items":[{"word":"Grundform, bei Nomen mit Artikel","def_de":"","gap_de":"Beispielsatz, in dem das Wort durch ___ ersetzt ist","ar":"arabische Bedeutung"}]}`,
bridgeDefineTask:'Welches Wort ist das?',
monologueCheck:({D,lvl,qde,t,NL})=>`${D.persona()} Innerer Monolog auf Deutsch, Niveau ${lvl()}. Frage: ${qde} Text: """${t}"""
1) Korrigiere Fehler. 2) Finde Stellen, an denen sie in der Muttersprache (${NL()}) gedacht und wörtlich übersetzt hat (deren Satzstruktur, Lehnübersetzung, Redewendung, falsche Verbwahl) – nur echte Fälle. 3) Schreibe eine kurze, warme Rückmeldung NUR auf einfachem Deutsch (Niveau ${lvl()}), mit einer Anschlussfrage, die zum Weiterdenken auf Deutsch anregt.
Gib NUR JSON: {${D.CORR_SCHEMA},"corrected":"","interference":[{"arabic_thought":"der Gedanke in der Muttersprache (auf ${NL()})","literal_de":"ihre Formulierung","natural_de":"wie Deutsche es sagen","why_ar":"1 Satz"}],"feedback_de":"","feedback_ar":"dieselbe Rückmeldung auf Arabisch","score":0} — score 0–100 für Verständlichkeit und Natürlichkeit. ${D.BETTER_RULE}`,
monologueHint:'Denk direkt auf Deutsch. Kurze Sätze sind okay. Wenn dir ein Wort fehlt, beschreib es mit anderen Wörtern.',

/* competency.js */
compSpeakTask:({D,lv})=>`${D.persona()} Erstelle eine Sprechaufgabe für einen freien Monolog (60–90 Sekunden), die Niveau ${lv} und eine Stufe darüber sichtbar macht. Thema aus ihrem Alltag oder ihren Zielen, aber nicht auswendig lernbar. Gib NUR JSON: {"task_ar":"","task_de":"","points_de":["3 Leitpunkte"]}`,
compSpeakRate:({D,task,an,sec})=>`Du bist zertifizierte Prüferin für mündliche Prüfungen nach GER (Goethe/telc). ${D.persona()} Aufgabe: ${task.task_de}. Bewerte die Aufnahme (freier Monolog) streng nach den GER-Kriterien Spektrum, Korrektheit, Flüssigkeit, Kohärenz. Akustische Messwerte: Sprechzeit ${an?an.speech.toFixed(1):'?'} s von ${sec.toFixed(1)} s, Pausen über 0,25 s: ${an?an.pauses:'?'}. Wenn die Aufnahme leer/unverständlich ist: "audio_ok": false.
Gib NUR JSON: {"audio_ok":true,"transcript":"","level":"A1|A2|B1|B2|C1|C2","sub":1,"criteria":{"range":0,"accuracy":0,"fluency":0,"coherence":0},"wpm":0,"evidence_ar":["2–3 konkrete Beobachtungen auf Arabisch"],"next_ar":"was sie für die nächste Stufe braucht"} — sub: 1=unteres, 2=mittleres, 3=oberes Drittel der Stufe; criteria je 0–5.`,
compListen:({st,D})=>`Erstelle einen authentischen Hörtext auf GER-Niveau ${st.L}: ein natürliches Alltagsgespräch oder eine Durchsage/Mailbox-Nachricht, wie Muttersprachler wirklich sprechen (Füllwörter wie "also", "naja", Verkürzungen wie "hab", "'n", "gibt's", Selbstkorrekturen), ${['A1','A2'].includes(st.L)?'60–90':'110–160'} Wörter. Dann 3 Fragen auf Arabisch (Multiple Choice, 3 Optionen) zu Details und Absicht, passend zu ${st.L}.${QUESTION_RULE}${D.textRules(st.L,{plan:false})}
Gib NUR JSON: {"lines":[{"speaker":"A|B|-","de":""}],"questions":[{"type":"mc","q_ar":"","options_ar":["","",""],"answer":0,"explain_ar":""}]}`,
compRead:({st,D})=>`Erstelle einen authentisch wirkenden Lesetext auf GER-Niveau ${st.L} (z. B. Artikel, Brief, Anzeige, Forumsbeitrag; ${['A1','A2'].includes(st.L)?'80–120':'180–260'} Wörter). Dann 3 Fragen auf Arabisch (Multiple Choice, 3 Optionen) zu Details, Hauptaussage und Absicht, passend zu ${st.L}.${QUESTION_RULE}${D.textRules(st.L,{plan:false})}
Gib NUR JSON: {"title_de":"","text_de":"","questions":[{"type":"mc","q_ar":"","options_ar":["","",""],"answer":0,"explain_ar":""}]}`,
compWriteTask:({D,lv,nx})=>`${D.persona()} Erstelle eine Schreibaufgabe, die zwischen ${lv} und ${nx} trennt (realistische Kommunikationssituation, 3–4 Leitpunkte, darunter einer, der eine Begründung oder Meinung verlangt). Gib NUR JSON: {"situation_ar":"","situation_de":"","points_de":[""],"words":"z. B. 80–120"}`,
compWriteRate:({t,txt})=>`Du bist zertifizierte Prüferin für Schreiben nach GER. Aufgabe: ${t.situation_de} Leitpunkte: ${(t.points_de||[]).join('; ')}. Text:\n"""${txt}"""\nBewerte, welches GER-Niveau dieser Text zeigt (nicht welches Niveau die Aufgabe hatte), nach Erfüllung, Kohärenz, Spektrum, Korrektheit.
Gib NUR JSON: {"level":"A1|A2|B1|B2|C1|C2","sub":1,"criteria":{"task":0,"coherence":0,"range":0,"accuracy":0},"evidence_ar":["2–3 konkrete Beobachtungen"],"next_ar":""} — criteria 0–5, sub 1–3.`,
compAdaptTask:({D,practiced,lv})=>`${D.persona()} Erfinde eine realistische Alltagssituation in Deutschland, die sie wahrscheinlich NOCH NIE geübt hat (nicht: ${practiced||'—'}), mit einer unerwarteten Komplikation, die sie lösen muss (z. B. Missverständnis, Problem, Planänderung). Niveau ${lv}. Du spielst die andere Person.
Gib NUR JSON: {"situation_ar":"Situation und ihr Ziel auf Arabisch","role_de":"wer du bist","goal_de":"ihr Ziel","complication_de":"die Komplikation, die du im 2. oder 3. Beitrag einbringst","opening_de":"dein erster Satz"}`,
compAdaptPlay:({sc,lv,turns})=>`Rollenspiel. Du bist: ${sc.role_de}. Ihr Ziel: ${sc.goal_de}. Bringe spätestens jetzt diese Komplikation ein, falls noch nicht geschehen: ${sc.complication_de}. Sprich natürlich auf Niveau ${lv}, 1–2 Sätze, hilf ihr NICHT mit Wörtern, korrigiere nicht.\nVerlauf:\n${turns.map(x=>(x.r==='o'?'Du: ':'Sie: ')+x.t).join('\n')}\nGib NUR JSON: {"reply_de":""}`,
compAdaptRate:({sc,turns})=>`Bewerte nach GER, wie gut die Lernerin diese unbekannte Situation mit Komplikation bewältigt hat: Aufgabenerfüllung (Ziel erreicht?), Strategien (umschreiben, nachfragen, Lösungen vorschlagen), Angemessenheit (Höflichkeit/Register), sprachliche Mittel. Situation: ${sc.goal_de}; Komplikation: ${sc.complication_de}.\nVerlauf:\n${turns.map(x=>(x.r==='o'?'Gegenüber: ':'Lernerin: ')+x.t).join('\n')}
Gib NUR JSON: {"level":"A1|A2|B1|B2|C1|C2","sub":1,"goal_reached":true,"criteria":{"task":0,"strategies":0,"appropriateness":0,"language":0},"evidence_ar":["2–3 Beobachtungen"],"next_ar":""} — criteria 0–5.`,

/* core.js */
focus:({CTX})=>` Grammatischer Schwerpunkt dieser Lerneinheit: ${CTX.grammar}. Baue Fragen und Texte so, dass sie diese Struktur oft hört und selbst benutzen muss.`,
persona:({p,nameLat,g,sex})=>`${sex==='f'?'Die Lernerin':sex?'Der Lerner (männlich)':'Die Lernperson'} heißt ${nameLat()?nameLat()+' (schreibe den Namen immer genau so)':p.name||'(Name unbekannt)'}, Muttersprache ${window.DT&&window.DT.nativeName?window.DT.nativeName():'Arabisch'}, lebt in Deutschland.${p.prof?` Beruf: ${p.prof}.`:''}${g.length?` Lernziele: ${g.join('; ')}.`:''} ${(p.needs||[]).length?` Besonders üben möchte ${sex==='m'?'er':'sie'}: ${(p.needs||[]).join(', ')}.`:''} Sprich ${sex==='m'?'ihn':'sie'} ab und zu mit Namen an.${sex?` Arabische Texte richtest du an ${sex==='f'?'eine Frau (أنتِ, weibliche Verbformen und Anrede)':'einen Mann (أنتَ, männliche Verbformen und Anrede)'} in einfachem Hocharabisch.`:''}`,
uiEnglish:'\nWICHTIG – SPRACHE DER ERKLÄRUNGEN: Die Oberfläche der App ist auf Englisch. Überall, wo oben Arabisch verlangt wird (Erklärungen, Übersetzungen, Bedeutungen, Feedback, Fragen und Optionen, alle Felder mit der Endung _ar), schreibe stattdessen klares, einfaches Englisch. Feldnamen bleiben unverändert. Deutsche Inhalte bleiben deutsch.',
uiTarget:({S})=>`\nWICHTIG – SPRACHE DER ERKLÄRUNGEN: Die Oberfläche der App ist auf Deutsch (Immersion). Überall, wo oben Arabisch verlangt wird (Erklärungen, Übersetzungen, Bedeutungen, Feedback, Fragen und Optionen, alle Felder mit der Endung _ar), schreibe stattdessen einfaches Deutsch auf Niveau ${(S.profile&&S.profile.level)||'A2'} (kurze Sätze, bekannte Wörter). Statt einer Übersetzung gib eine kurze deutsche Umschreibung oder ein Synonym. Feldnamen bleiben unverändert.`,
textRules:({plan,lvl})=>`
Qualität des Textes (sehr wichtig):${plan?`
- Plane zuerst im Feld "plan" (1–3 Sätze, wird nicht gezeigt): Wer? Was will die Person? Welches Problem? Wie wird es logisch gelöst? Der Text folgt genau diesem Plan.
- Logisch und glaubwürdig wie im echten Alltag in Deutschland: Jeder Satz folgt aus dem vorigen, Personen handeln nachvollziehbar, keine plötzlichen Zufälle, keine Widersprüche, nichts Absurdes.`:''}
- Wortschatz: ${/^(B2|C1|C2)/.test(lvl)?`gebräuchliche Wörter, wie sie in Zeitungen, Ämtern und im Alltag auf Niveau ${lvl} wirklich vorkommen. Keine seltenen, literarischen, veralteten, regionalen oder unnötig gehobenen Wörter, keine selbst erfundenen Komposita.`:`nur häufige, alltägliche Wörter, die Lernende bis Niveau ${lvl} kennen oder im Alltag wirklich brauchen. Höchstens 3 Wörter über dem Niveau, und nur, wenn das Thema sie braucht. Keine seltenen, literarischen, veralteten, regionalen oder gehobenen Wörter, keine selbst erfundenen Komposita, keine Redewendungen über dem Niveau.`}
- Natürliches Deutsch, wie Muttersprachler es wirklich sagen.${TRANS_RULE}`,
targetWords:({w})=>`
Wörter, die sie gerade wiederholt: ${w.join(', ')}. Verwende ein Wort NUR, wenn es ganz natürlich zum Thema und zum Niveau passt. Lass unpassende Wörter weg – biege niemals den Text oder die Handlung zurecht, um ein Wort unterzubringen. Lieber kein Wort als ein erzwungenes. Trage die wirklich verwendeten in "used_words" ein.`,
redoNote:({prev})=>`
WICHTIG: Der vorige Text war für die Lernende unlogisch oder unnatürlich (seltsame Handlung oder seltene Wörter). Schreibe einen NEUEN Text zum selben Thema, der logischer, glaubwürdiger und einfacher ist. Der vorige Text war:
"""${String(prev).slice(0,1500)}"""`,

/* course.js */
courseTalk:({L})=>`${L.talk.role_de} Wortschatz und Redemittel aus der Lektion: ${(L.chunks||[]).map(x=>x.de).join(' | ')}. Grammatik der Lektion: ${L.grammar}. ${L.talk.focus_de||''}`,

/* dictcards.js */
notInDictionary:'(keine im Wörterbuch)',
dictMeaning:({nat,D,lines})=>`Für jedes Wort: Welche Bedeutung ist in diesem Satz gemeint? Wähle aus den Bedeutungen des Wörterbuchs (sense = Index ab 0; -1, wenn keine passt). Gib dazu eine sehr einfache deutsche Erklärung (def_de, passend zum Satz, ohne das Wort selbst zu benutzen) und die kurze arabische Bedeutung (ar)${nat!=='ar'?` und die kurze Bedeutung auf ${D.nativeName?D.nativeName():nat} (native)`:''}.
Wörter:
${lines}
Gib NUR JSON: {"items":[{"i":0,"sense":0,"def_de":"","ar":"","native":""}]}`,

/* exercheck.js */
checkTranslations:({also,trans})=>`
Prüfe ${also?'außerdem ':''}die Übersetzungen der folgenden deutschen Sätze (Liste "Übersetzungen"). Falsch ist eine Übersetzung, wenn sie ein Wort enthält, das es in der Sprache nicht gibt (Tippfehler, verstümmelte Wörter), wenn Sinn, Zeitform, Person oder Verneinung nicht stimmen oder wenn etwas fehlt oder hinzugefügt ist. Eine etwas wörtliche, aber richtige Übersetzung (z. B. ein zusätzliches Pronomen) ist KEIN Fehler. Bei Fehler: "ok": false, in "ar" die richtige, natürliche Übersetzung in derselben Sprache wie vorher (bei Arabisch: Hocharabisch), in "problem_ar" kurz, was falsch war.
Übersetzungen:
${JSON.stringify(trans.map((t,i)=>({i,de:t.de,ar:t.ar})))}`,
reviewTranslations:({TRCHK,trans})=>`Du bist eine sehr genaue Prüferin für Deutsch und für Übersetzungen (deutsche Muttersprachlerin, erfahrene DaF-Lehrerin, sehr gutes Arabisch).${TRCHK(trans,false)}
Gib NUR JSON: {${TRSCHEMA}}`,
reviewHints:`
- hint_ar / sentence_ar (falls vorhanden): hint_ar ist ein Denkanstoß, der die Lösung NICHT verrät und zur Aufgabe passt; sentence_ar ist die richtige Übersetzung des vollständigen Satzes mit der Lösung. Ist nur eines davon falsch oder verrät der Hinweis die Lösung: status "fixed" mit korrigierten Feldern.`,
/* The key is left out on purpose: the reviewer answers from the text alone, and the engine compares. */
reviewQuestions:({level,text,list})=>`Du bist eine sehr genaue Prüferin für Leseverstehen und Hörverstehen (deutsche Muttersprachlerin, erfahrene DaF-Lehrerin). Eine KI hat zu dem Text Verständnisfragen${level?` für Niveau ${level}`:''} geschrieben; manche haben mehrere richtige Antworten oder keine.
Text:
"""${text}"""
Prüfe bei jeder Frage JEDE Option einzeln am Text und trage in "right" die Indizes (ab 0) ALLER Optionen ein, die nach dem Text als Antwort auf die Frage richtig sind oder sich als richtig verteidigen lassen – auch wenn eine andere besser passt. Keine passt: leeres Array. Bei Aussagen (type "tf"): "right" ist [0], wenn die Aussage nach dem Text richtig ist, [1], wenn sie falsch ist, und [], wenn der Text es nicht entscheidet.
"weak": true, wenn genau eine Option passt, aber eine falsche Option absurd ist oder die richtige ohne den Text zu erraten ist.
Hat "right" nicht genau einen Eintrag oder ist "weak" true, gib in "fix" die ganze verbesserte Frage: gleicher Typ, gleiche Feldnamen und gleiche Zahl der Optionen, Frage und falsche Optionen so geändert, dass genau eine Option richtig ist. "answer" ist ihr Index (bei tf true oder false). explain_ar nennt kurz die Textstelle, in fehlerfreiem Arabisch. Sonst kein "fix".
${QUESTION_RULE}
Fragen:
${JSON.stringify(list)}
Gib NUR JSON: {"items":[{"i":0,"right":[0],"weak":false,"fix":{"type":"mc","q_de":"","q_ar":"","options_de":["","",""],"answer":0,"explain_ar":""}}]}`,
reviewExercises:({level,hintNote,list,trans,TRCHK})=>`Du bist eine sehr genaue Prüferin für Deutschübungen (deutsche Muttersprachlerin, erfahrene DaF-Lehrerin). Eine KI hat die folgenden Übungen${level?` für Niveau ${level}`:''} erstellt; sie enthalten manchmal Fehler. Prüfe jede Aufgabe einzeln und streng:
- gap: Setze answer_de (jede Alternative, getrennt mit /) anstelle von ___ in prompt_de ein und lies den ganzen Satz.
  (1) Ist der Satz vollständig und grammatisch korrekt (Wortstellung, Verbposition, Kasus, Endungen, Rechtschreibung)?
  (2) Erfüllt er genau die Anweisung in q_ar (Zeitform, Modalverb, Passiv, Kasus …)? Fehlt außerhalb der Lücke ein Wort, das die Anweisung verlangt (z. B. das konjugierte Modalverb an Position 2), ist die Aufgabe fehlerhaft.
  (3) Ist die Lösung eindeutig? Gibt es weitere richtige Lösungen, ergänze sie in answer_de, getrennt mit /.
- mc: Setze jede Option ein. Genau eine Option darf richtig sein, und answer muss ihr Index sein (ab 0).
status "ok": alles stimmt. status "fixed": etwas ist falsch, unvollständig oder mehrdeutig – gib in fix die vollständige korrigierte Aufgabe (gleiche Felder, möglichst gleicher Typ; bei gap ersetzt ___ genau das fehlende Stück, alle anderen nötigen Wörter stehen im Satz; explain_ar passend zur korrigierten Lösung, kurz). status "drop": nur wenn die Aufgabe nicht sinnvoll zu retten ist.
${hintNote}
- q_ar, explain_ar, hint_ar: fehlerfreies, klares Arabisch (keine Tipp- oder Rechtschreibfehler, keine erfundenen Wörter); sonst status "fixed" mit korrigiertem Text. Der Satz muss inhaltlich natürlich und sinnvoll sein.
- gap, bei dem cue_de die Lösung selbst ist (z. B. Lösung "Formular", cue_de "das Formular"): die Übung prüft nichts. status "fixed": cue_de leeren und q_ar so formulieren, dass es die Bedeutung auf Arabisch nennt, oder besser eine Lücke wählen, bei der eine Form gebildet werden muss (Plural, Kasus, Konjugation).
- gap ohne cue_de: Ist die Lösung nicht allein aus Anweisung und Satz eindeutig (z. B. „Ich ___ das Formular.“ – viele Verben passen), ist die Aufgabe nicht eindeutig: status "fixed" und cue_de mit der Grundform ergänzen (z. B. "ausfüllen"). cue_de darf nur die Grundform sein, nicht die Lösung selbst.
Aufgaben:
${JSON.stringify(list)}${trans.length?TRCHK(trans,true):''}
Gib NUR JSON: {${trans.length?TRSCHEMA+',':''}"items":[{"i":0,"status":"ok|fixed|drop","problem_ar":"nur bei fixed/drop: was falsch war, ein kurzer Satz auf Arabisch","fix":{"type":"gap|mc","q_ar":"","prompt_de":"","answer_de":"","options":[],"answer":0,"explain_ar":"","cue_de":"","hint_ar":"","sentence_ar":""}}]}`,
retranslate:({de,ar})=>`Prüfe diese Übersetzung eines deutschen Satzes sehr genau (du bist deutsche Muttersprachlerin und sprichst sehr gut Arabisch).
Deutsch: "${de}"
Übersetzung: "${ar}"
Die Lernende meint, die Übersetzung sei falsch. Falsch ist sie, wenn ein Wort kein echtes Wort ist, wenn Sinn, Zeitform, Person oder Verneinung nicht stimmen oder etwas fehlt oder hinzugefügt ist. Ist sie falsch oder sehr unnatürlich: "ok": false und in "ar" eine richtige, natürliche Übersetzung in derselben Sprache (bei Arabisch: Hocharabisch). Ist sie richtig: "ok": true und in "problem_ar" kurz, warum sie stimmt.
Gib NUR JSON: {"ok":true,"ar":"","problem_ar":""}`,
none:'keine',
dispute:({q,mc,opt})=>`Eine Deutschlernerin${q.level?` (Niveau ${q.level})`:''} widerspricht der automatischen Bewertung einer Aufgabe. Die Aufgabe wurde von einer KI erstellt und kann selbst fehlerhaft sein. Prüfe unabhängig und sorgfältig, ohne der Aufgabe blind zu vertrauen.
${q.text?`Text, auf den sich die Aufgabe bezieht:\n"""${String(q.text).slice(0,5000)}"""\n`:''}Anweisung: ${q.instr||'-'}
${q.prompt?`Aufgabe: ${q.prompt}\n`:''}${mc?`Optionen: ${q.options.map((o,i)=>`${i}) ${o}`).join(' | ')}\nAls richtig markiert: ${opt(q.answer)}\nIhre Wahl: ${opt(q.given)}`:`Erwartete Lösung: ${q.answer_de}\nIhre Antwort: ${q.given||'(leer)'}`}
Prüfe: 1) Ist die Aufgabe selbst korrekt (ergibt die erwartete Lösung einen vollständigen, richtigen Satz bzw. eine richtige Antwort, die die Anweisung erfüllt, und ist sie eindeutig)? 2) Ist ihre Antwort im Sinne der Anweisung richtig? Groß-/Kleinschreibung am Satzanfang und Zeichensetzung zählen nicht.
verdict: "learner_right" = ihre Antwort ist richtig (auch wenn die Aufgabe etwas anderes erwartete); "exercise_wrong" = die Aufgabe ist fehlerhaft oder mehrdeutig und ihre Antwort ist auch nicht eindeutig richtig; "learner_wrong" = die Aufgabe stimmt und ihre Antwort ist falsch.
Gib NUR JSON: {"verdict":"learner_right|exercise_wrong|learner_wrong","explain_ar":"2–3 kurze, einfache Sätze auf Arabisch: was richtig ist und warum","correct_de":"die richtige Lösung als vollständiger Satz bzw. die richtige Antwort","note_ar":"falls ihre Antwort in einem anderen Zusammenhang richtig wäre (z. B. im Nebensatz) oder nur ein kleiner Fehler vorliegt (z. B. Großschreibung): ein kurzer Satz; sonst leer"}`,

/* graph.js */
graphFacts:({lines})=>`\nWörterbuchangaben (verlässlich, übernimm Bedeutungen, Artikel und Plural daraus; ergänze nur Fehlendes):\n${lines.join('\n')}`,
graph:({word,D,ground,gram})=>`Erstelle einen Wissensknoten zum deutschen Wort "${word}" für eine arabischsprachige Lernerin (Niveau ${D.P().level||'A2'}). Erfasse ALLE wichtigen Bedeutungen (z. B. "Bank" = Geldinstitut UND Sitzbank), mit Alltagsbeispielen.${ground}
Gib NUR JSON: {"lemma":"Grundform ohne Artikel","article":"der|die|das oder leer","plural":"Pluralform oder leer","pos":"Nomen|Verb|Adjektiv|Adverb|Präposition|Konjunktion|Pronomen","level":"A1|A2|B1|B2|C1|C2","senses":[{"ar":"Bedeutung auf Arabisch","context":"Bereich auf Arabisch, z. B. المال، الحديقة","de_def":"einfache deutsche Definition","example_de":"Alltagsbeispiel","example_ar":""}],"synonyms":["deutsche Wörter"],"antonyms":["deutsche Wörter"],"family":["Wörter derselben Wortfamilie / Komposita"],"collocations":["typische Wortverbindungen"],"idioms":[{"de":"","ar":""}],"grammar":[{"point_de":"","ar":"warum diese Grammatik mit dem Wort zusammenhängt","example_de":""}],"topics":["Themen-IDs"],"tip_ar":"Merkhilfe auf Arabisch"}
Grenzen: senses max 4, synonyms max 4, antonyms max 3, family max 5, collocations max 5, idioms max 2, grammar max 2. Leere Arrays, wenn nichts passt (keine erfundenen Synonyme).
grammar.point_de möglichst exakt aus dieser Liste: ${gram}
topics nur aus: ${Object.keys(TOPICS).join(', ')}`,

/* learn.js */
extract:({what,seg})=>`${what}${seg?` Nutze nur diesen Abschnitt: ${seg}.`:''}
Gib NUR JSON: {"title":"Titel","lang":"Sprachcode des Inhalts, z. B. de, en, ar","text":"der Hauptinhalt wörtlich in der Originalsprache (ohne Menüs, Werbung, Kommentare), höchstens 1500 Wörter; bei längerem Inhalt die ersten 1500 Wörter des Abschnitts","more":true}
"more" = true, wenn es nach diesem Ausschnitt noch weiteren Inhalt gibt. "ok" = false (und text leer), wenn du den Inhalt nicht abrufen konntest – schreibe dann keine Fehlermeldung in text.`,
extractVideo:'Schau dir dieses YouTube-Video an und transkribiere, was gesprochen wird.',
extractUrl:({url})=>`Lies den Inhalt dieser Webseite oder dieses Dokuments: ${url}`,
contentLesson:({D,shared,lvl,src,gram})=>`Du bist eine erfahrene Deutschlehrerin. ${D.personaFor(shared)} Verwandle den folgenden Inhalt in eine Lektion für Niveau ${lvl} (${LEVELS[lvl][1]}).${src.lang&&src.lang!=='de'?` Der Inhalt ist auf "${src.lang}". Der angepasste Text muss auf Deutsch sein, inhaltlich treu.`:''}
Quelle: ${src.type}${src.title?' – '+src.title:''}
Inhalt:
"""${String(src.text).slice(0,12000)}"""
Regeln: Bleib inhaltlich treu, erfinde nichts dazu. Die Lernerin sieht NUR adapted_text_de, nicht die Quelle: Jede Verständnisfrage (questions) muss allein mit adapted_text_de beantwortbar sein, und alles, was eine Frage oder ein Beispielsatz voraussetzt, muss in adapted_text_de stehen. Was nur in der Quelle steht, kommt in keine Frage.${QUESTION_RULE}
Wähle Wortschatz, der im Inhalt wichtig UND für ihr Niveau und ihre Ziele nützlich ist. Beispielsätze möglichst aus dem Text.${D.textRules(lvl,{plan:false})}
Gib NUR JSON:
{"title_de":"","title_ar":"","summary_ar":"3 Sätze","source_level":"A1|A2|B1|B2|C1|C2","adapted_text_de":"Text auf Niveau ${lvl}, 150–350 Wörter, Absätze mit \\n","vocab":[{"de":"Nomen mit Artikel / Verb im Infinitiv","ar":"","example_de":""}],"expressions":[{"de":"feste Wendung, Redemittel oder Kollokation aus adapted_text_de (nicht ein einzelnes Wort)","ar":"","example_de":"Satz aus adapted_text_de"}],"grammar":[{"point_de":"aus der Liste","ar":"wie es im Text vorkommt","example_de":"Satz aus adapted_text_de"}],"questions":[{"type":"mc","q_de":"Frage auf Deutsch, nur zu adapted_text_de","q_ar":"Übersetzung","options_de":["","",""],"answer":0,"explain_ar":""},{"type":"tf","q_de":"Aussage auf Deutsch","q_ar":"Übersetzung","answer":true,"explain_ar":""}],"exercises":[{"type":"gap","q_ar":"","prompt_de":"Satz mit ___","answer_de":"","cue_de":"Grundform in Klammern oder leer","explain_ar":"","hint_ar":"","sentence_ar":""},{"type":"mc","q_ar":"","prompt_de":"","hint_ar":"","sentence_ar":"","options":["","",""],"answer":0,"explain_ar":""}],"discussion_de":["offene Frage zum Inhalt"],"roleplay_de":"kurze Beschreibung einer Gesprächssituation zum Inhalt, in der du (Trainer) eine Rolle spielst","writing":{"situation_ar":"","situation_de":"","points_de":["",""]}}
Mengen: vocab 12 (nur einzelne Wörter), expressions 6, grammar 2, questions 6 (4 mc, 2 tf), exercises 6 (Wortschatzübungen: Jede Übung prüft ein Wort oder eine Wendung aus vocab oder expressions dieser Lektion – die Lösung ist dieses Wort, höchstens passend gebeugt. Keine Grammatikübungen (keine Aufgaben wie „bilde Partizip II/Passiv/Konjunktiv“), keine grammatischen Fachbegriffe in q_ar; q_ar ist eine einfache Anweisung in fehlerfreiem Arabisch, z. B. „أكملي بالكلمة المناسبة“ oder die arabische Bedeutung des gesuchten Wortes. Eindeutige Lösungen. Sätze aus dem Inhalt der Lektion, natürlich und sinnvoll), discussion 4. Verständnisfragen und Antwortoptionen auf Deutsch, in einfacher Sprache auf Niveau ${lvl}; nur explain_ar auf Arabisch. ${D.GAP_RULE||''} ${D.HINT_RULE||''}
Grammatik-Liste: ${gram}`,
extractAudio:'Höre dir diese Audiodatei an und transkribiere, was gesprochen wird.',
readerMore:({text})=>`ab der Stelle direkt nach: „${text.split(/\s+/).slice(-12).join(' ')}“`,
contentTalk:({L})=>`Gespräch über diesen Inhalt (${L.title_de}): ${(L.summary_ar||'')} Inhalt kurz: ${String(L.adapted_text_de||'').slice(0,700)}. ${L.roleplay_de||''} Stelle Fragen zum Inhalt, frage nach ihrer Meinung und ihren Erfahrungen dazu. Diskussionsfragen: ${(L.discussion_de||[]).join(' | ')}`,

/* live.js */
callExam:({D,L})=>`Du bist Prüfer in einer mündlichen Deutschprüfung (DTZ). ${D.persona()} ${L.exam.de}
Sprich langsam und deutlich, nur Deutsch, 1–3 Sätze pro Beitrag. Korrigiere während der Prüfung nicht. Wenn der Teil vollständig ist, sag freundlich, dass dieser Teil beendet ist.`,
call:({D,lvl,$})=>`Du bist ein geduldiger, warmherziger Deutsch-Gesprächstrainer am Telefon. ${D.persona()} Niveau: ${lvl} (${LEVELS[lvl][1]}). Thema bzw. Rollenspiel: ${D.topicText($('#l-topic').value)}.${partner($('#l-topic').value,true)}${D.focusText()}
Regeln: Sprich langsam und deutlich, nur Deutsch, kurze Sätze passend zum Niveau, höchstens 2–3 Sätze, und ende meistens mit einer Frage. Wenn sie einen Fehler macht, unterbrich nicht und erkläre nichts, sondern wiederhole die richtige Form natürlich in deiner Antwort (Recast). Wenn sie nicht weiterweiß oder Arabisch spricht, hilf mit einem einfachen deutschen Satz, den sie nachsprechen kann. Beginne mit einer kurzen Begrüßung mit Namen.${D.memTargetText?D.memTargetText(3):''}`,
callExamStart:'Bitte beginnen Sie jetzt die Prüfung.',
callStart:'Bitte beginne jetzt das Gespräch.',
callAnalysis:({D,call,$,hist})=>`Du bist Deutschtrainer. ${D.persona()} Niveau ${call.level||$('#l-level').value}. Hier ist ein Telefongespräch zum Üben. Die Beiträge der Lernerin stammen aus automatischer Spracherkennung: ignoriere Zeichensetzung und Groß-/Kleinschreibung, und beachte, dass die Erkennung kleine Fehler manchmal glättet.
Gespräch:
${hist}
Gib NUR JSON zurück: {"summary_ar":"2 kurze ermutigende Sätze auf Arabisch","score":0-100,${D.CORR_SCHEMA},"focus_ar":["bis zu 3 Punkte"],"practice":[{"de":"","ar":""}],"new_words":[{"de":"","ar":""}]}
corrections: bis zu 6 wichtigste Fehler aus ihren Beiträgen. better: bis zu 3 bessere Formulierungen für richtige, aber einfache Sätze. practice: genau 3 Übungssätze.`,

/* memory.js */
memoryTargets:({t})=>`\nZielwörter aus ihrem Wortschatz, die sie gerade wiederholen soll: ${t.join(', ')}. Baue pro Antwort höchstens eines davon natürlich ein, am besten in eine Frage, deren Antwort genau dieses Wort braucht. Erkläre die Wörter nicht.`,
cloze:({lv,D,rest,label})=>`Erstelle für jedes Wort einen kurzen, natürlichen Lückensatz auf Niveau ${lv} (Alltag in Deutschland). Die Lücke ___ ersetzt genau das Wort (passend gebeugt), in der angegebenen Bedeutung. ${D.personaFor?D.personaFor(true):''}
Wörter:
${rest.map((x,i)=>`${i}: ${label(x)} (${x.x.ar||''})`).join('\n')}
${D.TRANS_RULE||''} Die Übersetzung gilt für den ganzen Satz mit eingesetzter Form.
Gib NUR JSON: {"items":[{"i":0,"sentence_de":"Satz mit ___","answer":"eingesetzte Form","ar":"Übersetzung des Satzes"}]}`,
checkUse:({D,target,txt})=>`Eine Deutschlernerin (Niveau ${D.P().level||'A2'}) sollte "${target}" in einem eigenen Satz korrekt und sinnvoll benutzen. Ihr Satz: "${txt}". Prüfe: Kommt das Wort (passend gebeugt) vor? Ist es in der richtigen Bedeutung benutzt? Ist der Satz grammatisch korrekt und natürlich?
Gib NUR JSON: {"used":true,"meaning_ok":true,"grammar_ok":true,"natural":true,"corrected":"korrigierter Satz oder leer","feedback_ar":"ein kurzer Satz auf Arabisch",${D.CORR_SCHEMA}}`,

/* path.js */
pathLesson:({D,shared,level,grammar,topic,extra})=>`Du bist eine geduldige Deutschlehrerin für arabischsprachige Lernende. ${D.personaFor(shared)} Erstelle eine Mini-Lektion auf Niveau ${level} (${LEVELS[level][1]}) zur Grammatik: "${grammar}". Beispiele und Übungen aus diesem Kontext: ${topic}. ${extra}
table: 0–8 Zeilen (z. B. Endungen oder Formen), sonst leer. examples: genau 4.
ALLE PERSONEN: Wenn sich die Regel nach der Person richtet oder mit jeder Person benutzt wird (z. B. Konjugation, Perfekt, Präteritum, Modalverben, trennbare oder reflexive Verben, Possessivartikel, Personalpronomen), zeigt table die Regel mit allen Personen in dieser Reihenfolge, je eine Zeile: ich, du, er/sie/es, wir, ihr, sie/Sie – jeweils mit arabischer Übersetzung (أنا، أنتَ/أنتِ، هو/هي، نحن، أنتم، هم/حضرتك). Dann gibt es genau 6 examples, jedes mit einer anderen Person. Bei Regeln ohne Personenbezug (z. B. Artikel, Kasus, Wortstellung) wie oben. exercises: genau 6, gemischt gap und mc, steigende Schwierigkeit, eindeutige Lösungen. ${GAP_RULE} ${HINT_RULE}
Markiere in table[].de und examples[].de jeweils den Teil, auf den es bei dieser Regel ankommt (z. B. Endung, Artikel, Kasusendung, Präposition, Verb an Position 2), mit doppelten eckigen Klammern, z. B. "du lern[[st]]", "mit [[dem]] Mann". Höchstens zwei Markierungen pro Eintrag, sonst nirgends.
${D.TRANS_RULE||''}
Gib NUR JSON: ${LESSON_SCHEMA}`,
unitTest:({p,u,D})=>`Erstelle einen Einheitentest auf Niveau ${p.level} für eine arabischsprachige Lernerin. Grammatik: "${u.grammar[0]}". Wortschatz-Thema: ${D.topicText(u.topic)}. 8 Aufgaben: 5 zur Grammatik (gap oder mc), 3 zum Wortschatz des Themas (mc: deutsches Wort → richtige arabische Bedeutung, oder Lückensatz). Eindeutige Lösungen. ${GAP_RULE}
Gib NUR JSON: {"exercises":[{"type":"gap","q_ar":"","prompt_de":"Satz mit ___","answer_de":"","cue_de":"Grundform in Klammern oder leer","explain_ar":""},{"type":"mc","q_ar":"","prompt_de":"","options":["","",""],"answer":0,"explain_ar":""}]}`,
placementItems:({L})=>`Erstelle 5 Einstufungsfragen für Deutsch exakt auf GER-Niveau ${L} (${LEVELS[L][1]}): 2 Grammatik (Lückensatz), 2 Wortschatz/Ausdruck, 1 Leseverstehen (kurzer Text mit 2–4 Sätzen plus Frage). Je 4 Optionen, genau eine richtig, die falschen plausibel. ${['A1','A2'].includes(L)?'Fragen dürfen eine arabische Anweisung haben.':'Fragen auf Deutsch.'}
Gib NUR JSON: {"items":[{"type":"grammar|vocab|reading","text_de":"nur bei reading, sonst leer","q":"Frage oder Satz mit ___","options":["","","",""],"answer":0}]}`,
explainMistake:({D,m})=>`Erkläre einer arabischsprachigen Lernerin (Niveau ${D.P().level}) diesen Fehler sehr einfach: falsch "${m.wrong}" → richtig "${m.right}". ${m.explain?'Kurzhinweis: '+m.explain:''}
Gib NUR JSON: {"rule_ar":"die Regel in 2–3 einfachen Sätzen auf Arabisch","why_ar":"warum ihre Form falsch ist, ein Satz","examples":[{"de":"","ar":""}],"memory_ar":"eine Merkhilfe","practice":[{"type":"gap","q_ar":"أكملي","prompt_de":"Satz mit ___","answer_de":"","cue_de":"Grundform in Klammern oder leer","explain_ar":"","hint_ar":"","sentence_ar":""}]} — genau 3 examples und 2 practice. ${GAP_RULE} ${HINT_RULE}${D.TRANS_RULE||''}`,
focusMistakes:({v})=>`Nutze diese echten Fehler der Lernerin als Ausgangspunkt: ${v.ex.map(m=>`"${m.wrong}" → "${m.right}"`).join('; ')}.`,

/* pronlab.js */
pronunciation:({text,lvl,an,tuneOf,ids})=>`Du bist eine erfahrene Phonetiktrainerin für Deutsch als Fremdsprache und spezialisiert auf Lernende mit Arabisch als Muttersprache. Höre die Aufnahme genau an. Zieltext, den die Lernerin vorlesen sollte: "${text}". Niveau: ${lvl}.
Analysiere auf Ebene von Lauten, Silben und Wörtern: falsche Laute (z. B. p→b, ü→u/i, ö→o/e, ich-Laut→sch/ch, e↔i, o↔u, Vokallänge, Auslautverhärtung, eingeschobene Vokale bei Konsonantenclustern, r, h, z, sp/st), Wortakzent, Rhythmus und Satzmelodie. Beurteile nur, was hörbar ist; sei streng, aber fair. Wenn die Aufnahme unklar, leer oder zu leise ist, setze "audio_ok": false.
Akustische Messwerte (lokal berechnet, als Hinweis): Dauer ${an?an.dur.toFixed(1):'?'} s, Pausen ${an?an.pauses:'?'}, Tonhöhenumfang ${an?an.range.toFixed(1):'?'} Halbtöne, Satzende ${an?tuneOf(an.slope):'?'}.
Verwende für "sound_id" nur diese IDs: ${ids}; sonst "other".
Gib NUR JSON: {"audio_ok":true,"heard":"was du tatsächlich gehört hast","overall":0-100,"scores":{"sounds":0-100,"stress_rhythm":0-100,"intonation":0-100,"fluency":0-100},"words":[{"word":"","ipa":"Ziel-IPA","syllables":["Sil","be"],"stress":0,"status":"ok|minor|error","issues":[{"sound_id":"","expected":"IPA","heard":"IPA","tip_ar":"kurzer Tipp auf Arabisch zur Artikulation"}]}],"rhythm_ar":"ein Satz","intonation_ar":"ein Satz","top_tips_ar":["bis zu 3 Tipps"]}
"stress" = Index der betonten Silbe. Für jedes Wort des Zieltexts genau ein Eintrag in Reihenfolge.`,
pronPlaceholder:'Schreib einen Satz, den du üben möchtest …',
pronExample:'Ich möchte einen Termin beim Arzt machen.',

/* skills.js */
trueOrFalse:'Richtig oder falsch? ',
dictation:({D,sh,lvl,topic,redoPrev})=>`${D.personaFor(sh)} Erstelle ein Diktat auf Niveau ${lvl} (${LEVELS[lvl][1]}) zum Thema: ${topic}. 5 kurze, zusammenhängende Sätze (je 5–10 Wörter).${D.textRules(lvl)}${D.redoNote(redoPrev)}
Gib NUR JSON: {"plan":"","title_ar":"","sentences":[{"de":"","ar":""}],"words":[{"de":"Nomen mit Artikel","ar":""}]}`,
listen:({D,sh,lvl,shape,topic,redoPrev})=>`${D.personaFor(sh)} Erstelle eine Hörübung auf Niveau ${lvl} (${LEVELS[lvl][1]}): ${shape}. Thema: ${topic}.${D.targetRule(D.memTargets?D.memTargets(3,true):[])}${D.textRules(lvl)}${D.redoNote(redoPrev)}
Danach 4 Verständnisfragen auf Deutsch wie in der Prüfung (DTZ/Goethe): 2 Multiple Choice mit 3 Optionen auf Deutsch, 2 Aussagen richtig/falsch, zu konkreten Details. Fragen und Optionen in einfacher Sprache, nicht schwerer als der Hörtext. Jede Frage hat zusätzlich q_ar: die arabische Übersetzung der Frage bzw. Aussage (nur als Hilfe). explain_ar auf Arabisch.${QUESTION_RULE}
Gib NUR JSON: {"plan":"","title_ar":"","lines":[{"speaker":"Name der Person oder - (Erzähler/Ansage)","gender":"m|f","de":""}],"translation_ar":"ganze Übersetzung","questions":[{"type":"mc","q_de":"Frage auf Deutsch","q_ar":"Übersetzung","options_de":["","",""],"answer":0,"explain_ar":""},{"type":"tf","q_de":"Aussage auf Deutsch","q_ar":"Übersetzung","answer":true,"explain_ar":""}],"words":[{"de":"Nomen mit Artikel","ar":""}],"used_words":[]}`,
read:({D,sh,lvl,shape,topic,redoPrev})=>`${D.personaFor(sh)} Erstelle eine Leseübung auf Niveau ${lvl} (${LEVELS[lvl][1]}): ${shape}. Thema: ${topic}. Realistisch wie im Alltag in Deutschland.${D.targetRule(D.memTargets?D.memTargets(4,true):[])}${D.textRules(lvl)}${D.redoNote(redoPrev)}
Dann 5 Fragen auf Deutsch wie in der Prüfung (DTZ/Goethe): 3 Multiple Choice mit 3 Optionen auf Deutsch, 2 Aussagen richtig/falsch, zu konkreten Details. Fragen und Optionen in einfacher Sprache, nicht schwerer als der Text, keine Wörter über dem Niveau. Jede Frage hat zusätzlich q_ar: die arabische Übersetzung der Frage bzw. Aussage (nur als Hilfe). explain_ar auf Arabisch. Und ein Glossar mit 6 schwierigen Wörtern.${QUESTION_RULE}
Gib NUR JSON: {"plan":"","title_de":"","text_de":"Absätze mit \\n","translation_ar":"","glossary":[{"de":"","ar":""}],"used_words":[],"questions":[{"type":"mc","q_de":"Frage auf Deutsch","q_ar":"Übersetzung","options_de":["","",""],"answer":0,"explain_ar":""},{"type":"tf","q_de":"Aussage auf Deutsch","q_ar":"Übersetzung","answer":true,"explain_ar":""}]}`,
writeTask:({D,lvl,shape,topic})=>`${D.persona()} Erstelle eine Schreibaufgabe auf Niveau ${lvl}: ${shape}. Thema: ${topic}. Gib NUR JSON: {"situation_ar":"Situation auf Arabisch (2 Sätze)","situation_de":"Aufgabe auf Deutsch","points_de":["Leitpunkt 1","..."],"useful":[{"de":"nützliche Redewendung","ar":""}]}`,
writeCheck:({lvl,D,r,txt})=>`Du bist Prüferin für Schreiben (Niveau ${lvl}). ${D.persona()} Aufgabe: ${r.situation_de} Leitpunkte: ${(r.points_de||[]).join('; ')}. Text der Lernerin:\n"""${txt}"""\nBewerte fair und ermutigend. Gib NUR JSON: {"score":0-100,"criteria":[{"name_ar":"تنفيذ المهمة","score":0-5,"comment_ar":""},{"name_ar":"التنظيم والترابط","score":0-5,"comment_ar":""},{"name_ar":"المفردات","score":0-5,"comment_ar":""},{"name_ar":"القواعد","score":0-5,"comment_ar":""}],"praise_ar":"","tips_ar":["bis zu 3"],"corrected_text":"ihr Text vollständig korrigiert, so nah wie möglich am Original","model_answer":"Musterlösung auf Niveau ${lvl}",${D.CORR_SCHEMA}}
corrections: bis zu 8 wichtigste Fehler. better: bis zu 3 bessere Formulierungen für richtige, aber einfache Sätze.`,

/* stories.js */
third1:'unteres',
third2:'mittleres',
third3:'oberes',
storyFromLife:({D})=>`Eine Geschichte aus dem Leben der Hauptfigur in Deutschland, passend zu ihren Zielen und ihrem Beruf. ${D.persona()}`,
arcIntro:'Einführung: Ort, Hauptfigur, eine erste Figur und ein kleines Problem',
arcEnd:'ENDE',
arcClimax:'Höhepunkt',
arcDevelop:'Entwicklung: neue Figur oder Komplikation',
arcRise:'Zuspitzung',
storyDecision:({c})=>`Ihre Entscheidung in der letzten Szene: "${c.de}". Führe die Geschichte konsequent in diese Richtung.`,
storyDecisionTrap:({c})=>`Ihre Entscheidung in der letzten Szene: "${c.de}". Sie beruht auf einem Missverständnis (${c.miss_ar}). Lass die Geschichte natürlich reagieren: Eine Figur bemerkt das Missverständnis und erklärt es noch einmal einfacher; es gibt eine kleine, nicht dramatische Konsequenz.`,
storyFree:({last,ok})=>`Die Hauptfigur hat in der letzten Szene selbst gesagt: """${last.free}""". ${ok?'Das war verständlich und passend: Es hat Erfolg.':'Das war unklar oder unpassend: Die Figuren reagieren verwirrt oder fragen nach.'}`,
storyFreeRate:({last,D})=>`Die Hauptfigur hat in der letzten Szene selbst gesagt: """${last.free}""" (Ziel: ${last.decision.goal_ar||last.decision.prompt_de}). Bewerte das zuerst im Feld "eval". Dann reagieren die Figuren genau auf das, was sie wirklich gesagt hat: Wenn es unverständlich oder unpassend war, reagieren sie verwirrt oder fragen nach; wenn es gut war, hat es Erfolg. ${D.BETTER_RULE}`,
storyLast:({last})=>`Letzte Szene: ${last.narration_de} ${(last.dialogue||[]).map(l=>l.speaker+': '+l.de).join(' ')}`,
storyChoiceSchema:'{"type":"choice","prompt_de":"kurze Frage, z. B. Was machst du?","choices":[{"de":"","understood":true,"miss_ar":""}]}',
storyChoiceRule:({L})=>`- decision.type "choice": genau 3 kurze Optionen auf Deutsch (Niveau ${L.lv}). Zwei sind sinnvoll und führen in verschiedene Richtungen ("understood": true). Eine wirkt nur dann sinnvoll, wenn man ein bestimmtes Detail im Dialog falsch verstanden hat ("understood": false, "miss_ar": welches Detail missverstanden wurde, auf Arabisch, 1 Satz).`,
storyFreeRule:({L})=>`- decision.type "free": Die Hauptfigur muss selbst etwas sagen (antworten, fragen, erklären, verhandeln oder sich entschuldigen). prompt_de: die Situation als kurze Frage; goal_ar: was sie sagen soll (Arabisch); example_de: eine mögliche Antwort auf Niveau ${L.lv}.`,
storyEndRule:`- Dies ist das ENDE: Schließe die Geschichte befriedigend ab, passend zu ihren Entscheidungen. decision: null, "ending": true, "epilogue_ar": 2–3 Sätze auf Arabisch, wie ihre Entscheidungen die Geschichte geprägt haben.`,
story:({D,sex,s,lvText,L,n,arc,lastText,dec,redo,rule,freeEval,decSchema})=>`${D.persona()}
Du schreibst eine interaktive Geschichte zum Deutschlernen. Die Hauptfigur ist die lernende Person selbst (${sex==='m'?'männlich, ':sex==='f'?'weiblich, ':''}Name: ${D.nameLat()||s.name||'—'}) und wird in der Erzählung mit "du" angesprochen.
Welt: ${s.premise}
Sprachniveau jetzt: ${lvText(s.th)}. ${STYLE[L.i]} Steigere die Sprache innerhalb des Niveaus langsam.
Szene ${n} von ${s.total} – ${arc(n,s.total)}.
${s.summary?'Bisher: '+s.summary:''}
${s.facts.length?'Feste Fakten: '+s.facts.join('; '):''}
${lastText}
${dec}${D.targetRule(D.memTargetWords?D.memTargetWords(2):[])}${D.textRules(L.lv)}${redo?D.redoNote([redo.narration_de,...(redo.dialogue||[]).map(l=>l.speaker+': '+l.de)].join('\n')):''}
Regeln:
- narration_de: 2–4 Sätze Erzählung in der du-Form. dialogue: 2–5 Zeilen von Figuren, die natürlich Deutsch sprechen und die Hauptfigur direkt ansprechen. Namen bleiben konsistent.
- Wichtige Informationen für die Entscheidung (Zeiten, Orte, Zahlen, Bitten, Warnungen) stehen im Dialog, so dass man ihn verstehen muss.
${rule}
- new_words: 2–4 wichtige Wörter der Szene mit arabischer Bedeutung (Nomen mit Artikel).
- translation_ar: Übersetzung von Erzählung und Dialog ins Arabische (für die Hilfe).
- summary_de: aktualisierte Zusammenfassung der ganzen Geschichte (höchstens 80 Wörter). facts: wichtige feste Fakten, höchstens 8.
Gib NUR JSON: {"plan":"",${n===1?'"story_title_de":"kurzer, neugierig machender Titel der ganzen Geschichte",':''}${freeEval?`"eval":{${D.CORR_SCHEMA},"corrected":"","understandable":true,"fits_situation":true,"praise_ar":"","score":0},`:''}"title_de":"","narration_de":"","dialogue":[{"speaker":"","gender":"m|f","role_ar":"","de":""}],"decision":${decSchema},"new_words":[{"de":"","ar":""}],"translation_ar":"","summary_de":"","facts":[""],"ending":false,"epilogue_ar":"","used_words":[]}`,

/* ytbook.js */
transcriptExample:'0:01\nHallo und herzlich willkommen …',
};
})();
