# Course authoring guide

Rules for writing course units (lessons + listening) for the learning path.
Course content is written once with Claude, reviewed a second time, and shipped as
static files. It opens without any Gemini request.

## Where things live

| File | What |
|---|---|
| `pack/lang.js` → `GRAMMAR` | The units of each level, in order. A course lesson belongs to unit `i` of a level and must use the same grammar string (`GRAMMAR[level][i][0]`). |
| `js/course.js` | Renders a course lesson. Do not change it to add content. |
| `pack/course-<level>.js` | The content, e.g. `pack/course-a2.js`. Defines `D.COURSE.<LEVEL> = [ ...one lesson per unit... ]`. |
| `index.html`, `sw.js` | Every new `pack/course-<level>.js` must be added to both (script tag after `js/course.js`, and the `SHELL` list). |
| `pack/bank-<level>.js` | Practice bank of the level: `D.BANK.<LEVEL>` (see «Practice bank» below). |
| `pack/placement-bank.js` | Placement and level-up questions: `D.PLACEMENT.<LEVEL>`. |
| `pack/bridge-bank.js` | Exercises against literal translation from Arabic: `D.BRIDGE.TRAPS`, `D.BRIDGE.CALQUES`. |
| `tools/check-course.mjs` | Validator. Run it before every commit: `node tools/check-course.mjs`. |

## Pedagogy (from the approved master prompt)

- A unit is a **real-life situation**, not a grammar chapter. The grammar of the unit appears inside the text.
- Continuing story and fixed characters: Lina (from Syria, pharmacist), Tom (from Poland, electrician), Frau Becker (teacher), Samira (Lina's friend). New characters are fine for listening.
- One lesson takes about 15 minutes.
- Grammar comes **from the text**: the learner first meets it in the dialogue, then the table and rules explain it.
- Active production in every lesson: writing task and conversation task.
- Varied exercises; not only multiple choice. At least half of the exercises and the test are gaps (`gap`).
- Every exercise and test item tests one of the lesson's goals.
- Vocabulary is taught as usable expressions (chunks), not isolated words.

## Language rules

- Texts, comprehension questions and answer options: **German**, at the unit's level, never harder than the text.
- Explanations, hints, goals, context, instructions: **Arabic**.
- Arabic is written in the **feminine source form** (أكملي، اختاري، لكِ). `js/gender.js` turns it masculine for male users. Only use verbs and words that `gender.js` converts. Check with the validator, and avoid forms it cannot convert (for example تفرحين، تهدين، تفعلين، تشعرين). Rephrase instead.
- Translations of what a character says to a woman may stay feminine.
- No stereotypes, no real brands in a negative light, no prices that change often (for example ticket prices).

## Lesson schema

```js
{id:'a2-1', grammar:'Perfekt mit haben und sein', minutes:15,
 title_de:'', title_ar:'', context_ar:'one or two sentences',
 goals_ar:['three can-do goals, each starting with «أن …»'],
 text:[{s:'Speaker', g:'m|f', de:'one line'}],            // 6–10 lines
 questions:[Q(q_de,q_ar,options_de,answerIndex,explain_ar), TF(q_de,q_ar,true|false,explain_ar)],  // 4–5
 chunks:[{de:'', ar:''}],                                  // 8 expressions from the text
 grammar_box:{intro_ar:'points to the text', head:['col',…], rows:[['cell',…]],
   firstAr:false,                                          // true when the first column is Arabic; in the pronoun lesson (D.COURSE_START) the next column gets listen buttons
   rules_ar:['3–5 short rules'], examples:[{de:'with [[marks]]', ar:''}]},
 exercises:[G(…), M(…)],                                   // 6–7
 write:{situation_ar:'', situation_de:'', points_de:['3–4 points']},
 talk:{task_ar:'', role_de:'who the AI plays and what it asks', focus_de:'what to correct'},
 test:[G(…), M(…)],                                        // 5, at least 3 gaps
 listen:{…}}                                               // see below
```

Helpers at the top of the content file:

- `G(q_ar, prompt_de, answer_de, cue_de, hint_ar, explain_ar)` — gap. `prompt_de` contains `___` once. Filling `answer_de` in gives a complete, correct sentence. Other correct answers go after `/` (`'ins/in das'`). `cue_de` is the base form shown in brackets (empty if none). `hint_ar` never contains the answer.
- `M(q_ar, prompt_de, options, answerIndex, hint_ar, explain_ar)` — multiple choice with exactly one correct option. Write the correct option first (`answerIndex` 0); the helper moves it to a varied position.
- `Q(...)` / `TF(...)` — comprehension questions. Same rule: correct option first.
- Mark the part that matters for the rule with `[[…]]` in `grammar_box.rows` and `examples` (at most two marks per cell).

## Units on a new subject (`D.COURSE_EXTRA.<LEVEL>`)

Some subjects return (recognition of a degree, flat viewing, broken heating). A lesson on a new subject keeps two such units apart, so the learner does not meet the same subject twice in a row (Ammar, 2026-12-23). It has the lesson schema above plus:

- `id`: `<level>-x<n>`; `after`: the number of the grammar unit it follows; `topic`: a `TOPICS` id (the unit's conversation); `listen` inside the lesson.
- Optional: `own:true` for a unit with grammar of its own (a Grammar Learning Engine lesson, as `a2-x4`) instead of a repeated rule; `list:{title_ar, hint_ar, head, groups:[{title_ar, rows}]}` shows a card with a list to look things up, as the irregular verbs in `a2-x4`.
- `grammar`: the exact grammar of a unit up to `after`; the lesson practises it again with new examples, it does not introduce it.
- To the learner it is a unit like the others (Ammar, 2026-12-24): the same card, numbering, steps, test and optional gender exercise. So it also needs a reading text, `D.BANK.<LEVEL>.extraRead` with the id `<lesson id>-read` (fields like `unitRead`), and `node tools/course-genus.mjs` after a change. The number shown is its place in the path, not `after`.
- `js/path.js` (`fit`) puts it into every saved path; progress in the other units stays. A learner who has already started a later unit is not led back to it, but can open it.

`LANG.REPEATS` in `pack/lang.js` lists bank exercises whose situation was already used at a lower level; the skills page never shows two of them in a row. Add an id there when a new exercise returns to a known situation.

## Listening schema (one per unit, the path's «استماع» step)

A **new** situation (not the lesson text) that uses the unit's grammar. Alternate between `dialog` (8–10 lines, a woman and a man) and `announce` (voicemail or announcement like DTZ Hören, with concrete times, places, numbers).

```js
{kind:'dialog'|'announce', title_ar:'',
 lines:[{speaker:'Name', gender:'m|f', de:''}],
 translation_ar:'whole text',
 questions:[2 × Q, 2 × TF],                               // about concrete details
 words:[{de:'noun with article', ar:''}]}                 // 4
```

Attach them at the end of the file: `D.COURSE.<LEVEL>.forEach((x,i)=>{x.listen=LISTEN[i]})`.

## Practice bank (`pack/bank-<level>.js`)

Reviewed texts the app practises with. The German app has `LANG.SHIPPED`: outside the learner's own content every exercise and task comes from here, never from Gemini. Same language rules and second review as the lessons. In every choice question the **correct option is written first** (`answer:0`); the app shuffles.

```js
D.BANK.<LEVEL>={
 unitRead:[…],  // one per course unit, ids '<lv>-<i>-read': the path's «قراءة» step. A new text on the unit's situation using its grammar
 listen:[…],    // skills «استماع» (≥8): ids 'sb-<lv>-l<n>'
 read:[…],      // skills «قراءة» (≥8): ids 'sb-<lv>-r<n>'
 diktat:[…],    // «إملاء» (≥5): ids 'sb-<lv>-d<n>'
 write:[…],     // skills «كتابة» (≥8): ids 'sb-<lv>-w<n>'; Gemini still corrects
 comp:[…],      // competency test listening at native speed (≥3): ids 'cp-<lv>-<n>'
 compRead:[…],  // competency test reading, authentic texts (≥3): ids 'cr-<lv>-<n>'
 speak:[…],     // competency test, speaking tasks (≥3): ids 'sb-<lv>-s<n>'
 adapt:[…]}     // competency test, situations with a complication (≥3): ids 'sb-<lv>-x<n>'
```

Options of a choice question: exactly one is right by the text (test every other one against it; if someone did several things, ask about one time, place or reason). The wrong ones use details of the text and are not absurd. All have the same form and about the same length: the right one must not stand out as the longest. `check-course.mjs` warns when it does in most questions of a bank.

| Kind | Fields |
|---|---|
| read, unitRead | `{id, kind:'email'\|'ads'\|'info'\|'story', topic, title_de, text_de, translation_ar, glossary:[6×{de,ar}], questions:[3 mc {type:'mc',q_de,q_ar,options_de:[3],answer:0,explain_ar} + 2 tf {type:'tf',q_de,q_ar,answer,explain_ar}]}` |
| listen | `{id, kind:'dialog'\|'announce'\|'story', topic, title_ar, lines:[{speaker,gender,de}] (≤2 speakers), translation_ar, questions:[2 mc + 2 tf], words:[4×{de,ar}]}` |
| diktat | `{id, topic, title_ar, sentences:[5×{de,ar}], words}` |
| write | `{id, kind:'email'\|'sms'\|'describe'\|'opinion', topic, situation_ar, situation_de, points_de:[3–4], useful:[{de,ar}]}` |
| comp | `{id, lines:[{speaker,gender,de}] (≤2 speakers), questions:[3×{q_ar, options_ar:[3], answer:0, explain_ar}]}` |
| compRead | `{id, title_de, text_de, questions:[3×{q_ar, options_ar:[3], answer:0, explain_ar}]}` (main idea, detail, intent) |
| speak | `{id, task_ar, task_de, points_de:[3]}` |
| adapt | `{id, situation_ar (ends with the learner's goal), role_de, goal_de, complication_de, opening_de}` |

`topic` is one of the topic ids in `pack/lang.js` (`TOPICS`); spread them (the validator warns below 6 different topics per kind). The skills page picks an unseen item of the level: first by topic and type, then by topic, then by type, then any; once all were seen, the one seen longest ago. Without `LANG.SHIPPED` a topic the bank lacks is written by Gemini. Listening items get studio audio like the course: `node tools/tts-listening.mjs` includes `sb-*` and `cp-*`.

## Second review (required)

After writing, review every item in a **fresh session** (one that did not write it) against this list:

1. Every gap: with the answer filled in, the sentence is complete and correct German, and it fulfils the instruction.
2. Exactly one correct option per multiple-choice item; no other answer is also acceptable. If another answer is acceptable, add it with `/` or rewrite the item.
3. Comprehension answers are really in the text.
4. Vocabulary and structures fit the level (CEFR), except words explained in the lesson.
5. Arabic translations are accurate.
6. Facts are true (opening hours, emergency numbers 112 / 116 117, how institutions work).

## Checks before commit

```
node tools/check-course.mjs           # structure, answers, gender conversion
node tools/course-genus.mjs           # the unit's 20 nouns for «جنس الكلمة»; add any noun it names to tools/course-genus-ar.txt
```

Then open the lesson in the app (fresh profile in a private window, level set to the course level) and go through «مساري» → unit → «الدرس» and «استماع». Bump `C` in `sw.js` for every release.
