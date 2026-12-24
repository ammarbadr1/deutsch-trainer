# Grammar Learning Engine

Teaches a grammar rule as a set of small skills: finds out what is missing before the rule, puts the lesson together, explains errors, tests in new situations and brings skills back. Used by all grammar units of A1–C2 and by the unit a2-x4 and the pronoun lesson a1-0 before the units (C1 and C2 since 2026-12-24, dt-v202). The pilot, Passiv im Präsens (b1-4), is written out in full in `pack/grammar-passiv.js`; all others use the short notation. Everything is decided by plain rules; no AI, no network. Design and reasons (Arabic): https://claude.ai/artifact/P7CKCXJq5y6GdGvLHBTWAk

## Three layers
| Layer | Files | Must not |
|---|---|---|
| Content | `pack/grammar-map.js` (all rules and how they depend on each other), `pack/grammar-<rule>.js` (one rule) | decide anything |
| Engine | `js/gle-kit.js`, `gle-graph.js`, `gle-learner.js`, `gle-activity.js`, `gle-engine.js` | touch the page, storage or a language |
| App | `js/gle-app.js` (saving, events, which unit), `js/gle-ui.js` (screens) | decide what comes next |

A pack without `LANG.GRAM` has no `D.gle`; nothing changes for it. A unit without an entry in `LANG.GRAM.course` keeps its old cards.

## How it decides
- **Skill state** (`dt_gram_v1`, merged in `js/merge.js`): for each skill four kinds of knowledge, `rec` recognises, `com` understands, `con` forms, `spo` uses freely. Each holds evidence for and against; older answers fade. No entry means *unknown*, never weak. All numbers are in `GLE.RULES`; they are sensible starting values, not measured ones.
- **Mastered** needs every kind the skill has (`dims`), success on 2 days and in 2 situations. Chosen answers alone never reach it.
- **Before a lesson**: hard prerequisites without data get one question, a second one after a mistake. Two misses = weak → an offer to review, which can be refused. The refusal is stored in `skips`, and `GLE.skipEffect` shows later errors in those skills.
- **Order of a lesson**: `GLE.TEMPLATES[focus]` (`function`, `form`, `contrast`, `style`), minus parts without content or need. A lesson with a part its focus has no place for is an error in `check-grammar`. `segments` are small pieces: a card, then its practice. How many questions: `DOSE` by state; two right in a row end the piece.
- **Errors**: `common_errors` name a known error → what is seen, what was right, rule, why, example. Causes are only *suspected*; each may have a `probe` question. Wrong probe = *confirmed*, all right = a slip. No known error = the general explanation, no guess.
- **Test**: only questions with `use:'assess'`, unseen first, from situations no lesson question uses. Lesson finished, test score, mastery and retention are reported apart.
- **Review**: 1, 3, 7, 16, 35, 90 days. Only a review that was due moves up. An error goes two steps back.

## Add a rule
The quick way is the short notation (explained at the top of `js/gle-kit.js`): one `U('A2',3,{focus,about,skills,cards,errors,q})` in `pack/grammar-<level>.js`. A unit on a new subject is named by its string: `U('A2','x4',…)` → course unit `a2-x4`; its concept in the map has `units:[['A2','x4']]`. `core` names the skills a later rule asks for when it has this one as prerequisite. Look at `a2-x4` for a small complete lesson.

Rules from the learners' reports (2026-12-23):
- Every German sentence of a question has its meaning (`'Arabic|English'`). It shows under the sentence at once; with `late` or in a question about the meaning only after the answer, in a test after it too.
- A German grammar term in an Arabic text gets its Arabic name beside it by itself (`terms` in `pack/grammar-map.js`). Add new terms there, not in the texts.
- German lines run left to right with their own alignment, also inside an Arabic card. In a table cell with German letters write `→`, not `←`.
- One right answer. Where the tense or mood is open, the cue says it: `cue:'kommen, Präteritum'`.
- Every question shows its number and «خذي استراحة» (`js/rest.js`, docs/engine.md).

By hand, without the short notation:
1. In `pack/grammar-map.js` the unit already is a concept with relations. Add `ready:true, about, goals, skills`, and correct `needs` (`!` = hard, `concept:skill,skill` = only these skills).
2. Copy the shape of `pack/grammar-passiv.js` to `pack/grammar-<rule>.js`. Reuse skills that exist (`werden.present.forms`, `partizip2.formation` …) before writing new ones; a skill belongs to no lesson.
3. Choose `focus` by the rule: `form` for endings, `contrast` for weil/denn, `function` when the use is the difficulty, `style` for register. Leave out parts that do not help.
4. Write: 2 `diagnose` questions for each prerequisite, `bridge` questions, practice in several situations, errors with causes and probes, test questions in situations of their own.
5. `LANG.GRAM.add({... course:{'<unit id>':'<lesson id>'}})`. Load the file in `index.html`, list it in `sw.js`.
6. `node tools/check-grammar.mjs` finds missing relations, circles, questions without a right answer, test questions that repeat a situation, prerequisites without questions. Then the tests below.

Texts are `{ar,de}` (add `en` when there is one; English falls back to German). A card with `langs:['ar']` is only for that language. Never rename a `skill_id`: put `aliases:{old:'new'}` so that saved progress follows. Raise `version` of a lesson when its content changes: unfinished sittings of the old one are dropped, answers stay.

## Another language
The notation `js/gle-kit.js` belongs to the engine; it holds no language. A pack that teaches another language brings `pack/grammar-map.js` (concepts for all units, shared skills with their cards), `pack/grammar-kit.js` (`GLE.kit(LANG.GRAM,{langs,Q,own,cause,variants})`) and `pack/grammar-<level>.js`. `langs` is the order of the languages in a text (English app: `['ar','en']`). `variants(answer,question)` adds other spellings of a right answer, e.g. contractions. Units without a lesson keep their old cards, so lessons can come one by one. `spec.lends` lets a lesson hold the questions for skills of a rule that has no lesson yet. A taught language written from right to left needs no own code (`D.RTL`); its pack gives `GLE.kit` three more settings: `tr` (languages of the meaning of a sentence, default `['ar','en']`), `bridge` (interface languages of the card «bridge», default `['ar']`) and `plain` (text without vowel signs, for the detector of the own text; default none). What differs only in vowel signs is asked with `m`, never typed. First pack: english-trainer, unit b1-1. Check: `node tools/check-grammar.mjs <pack repo>`.

## Add a kind of activity
`GLE.activity('name',{proves:['con'],check:a=>[errors],judge:(a,answer,env)=>({ok,given})})` and a view `D.gle.views.name=(a,send)=>({el,fix})`. `proves` limits what it can show about a skill.

## Limits
- The free text is checked by a detector in the pack: it finds werden + participle and judges the number only for nouns the task knows. It says nothing about the rest of the text.
- `dt_gram_v1` keeps the last 12 answers of a skill and no text of the learner.

## Tests
`node --test tests/grammar-engine.test.mjs` (logic, no browser), `tests/grammar-lesson.test.mjs` (phone-sized browser), `tests/merge.test.mjs` (two devices).
