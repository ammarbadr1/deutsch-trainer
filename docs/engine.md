# One engine, several languages

The app is split in two:

| Part | Where | What |
|---|---|---|
| Engine | `js/`, `css/`, `index.html`, `sw.js` | Every screen and everything it does. Knows no language. |
| Language pack | `pack/` | What is taught: `lang.js` (settings and data), `prompts.js` (texts for Gemini and short target-language texts), lessons and exercise banks. |
| Media and data | `audio/`, `dict/`, `yt/`, `icons/`, `manifest.webmanifest` | Belong to the language too. `yt/songs.json` lists the shared songs by LRCLIB number and times; never put lyrics there. |

This repository is the German app **and** the home of the engine. Another language has its own repository with only a `pack/` (plus its own media); it never holds a copy of the engine.

## Rules

- A fix or feature for a screen goes into the engine, here, whichever app the problem was seen in. A mistake in a lesson is fixed in that language's pack.
- No text of the taught language in `js/`. Read it from `LANG.…` or `LANG.P.…`. `de` in class names, `lang="de"` and field names (`text_de`, `answer_de`) means «the language taught», not German; keep these names, saved data uses them.
- A new setting or prompt is added to every pack, `tools/mini-pack` included.
- `LANG.app.store` (prefix of everything saved on the device) and `LANG.app.col` (prefix of the database collections) must never change once an app is published. Write storage keys as `dt_…` in the code; `D.SK()` turns them into the app's own.
- A shipped recording is played with `D.playClip` only: it shows «تسجيل سيئ؟» (`js/feedback.js`), with which the learner reports a bad recording.
- Interface text stays written for German. `LANG.uiText` puts another language's name in at display time.

## The way back

`js/back.js` owns «رجوع»: the button at the top of every screen and the phone's back button do the same. Do not add back buttons inside a screen. A module whose screen opens something inside itself (an exercise, a story) registers how to leave it: `D.inner.<view> = () => null | {fn, n}`. Sheets need nothing. Anything prepared with a wait must check that she has not gone back before it draws. Use `history.replaceState(history.state, …)`, never `null`.

## The learner stays inside the lesson

Rule (Ammar, 2026-12-23): every exercise shows how many questions there are and where she is, and has «خذي استراحة». Use `D.rest.row({n,of,where,save})` (`js/rest.js`, explained at its top) and register how it opens again with `D.rest.kind`. Questions that are drawn at random go into `d`, so that she finds the same ones; `D.rest.done(k)` when finished. Paused exercises stand on «اليوم» for 30 days, on this device only (`dt_pause_v1`, `dt_place_v1`). Test: `tests/rest.test.mjs`.

Rule (Ammar, 2026-12-23): nothing in a lesson moves her to another section. Never call `D.show()` from a lesson or from anything it opens. An activity of the lesson runs in its card (`D.talkBox`, `D.writeBlock`); a side trip (word map, pronunciation, another grammar lesson) opens over it with `D.over(view, title)` or `D.overLesson(opts)` (`js/over.js`), and closes to the same place. What makes no sense there (her review cards, the source of a word) is left out when `D.inLesson()`. `tests/stay.test.mjs` checks it.

## The steps of a unit stay on «مساري»

Rule (Ammar, 2026-12-24): every step of a path unit opens on the path, under the header of a lesson, not on «مهارات», «تكلّم» or «جنس الكلمة». Those screens hold the only place for exercises, the only chat and the only gender cards; `D.stepIn(view,{kicker,title})` (`js/over.js`) moves their parts into `#p-area`, `D.stepHome()` puts them back when the path is drawn again or their own screen opens. So look the parts up by id, never by `#v-skills …`. A new kind of step gets an entry in `STEP` with a function that stops it. An activity started there belongs to `path` (`D.activityStart` sees to that). «مهارات» itself starts at the level of the path, not at `D.skillLevel`. Test: `tests/path-inside.test.mjs`.

## Chat and call inside a lesson

A lesson never sends her to «تكلّم»: `D.talkBox({id, topic, labels, prep})` (`js/talk.js`) gives the two buttons, and the chat or the call opens below them. There is one chat and one call in the app; their elements are moved into the lesson and back, so look them up by id and never by `#v-chat …` or `#v-live …`. «رجوع» closes the talk first, then the lesson. Another card of the lesson ends a call; a written chat waits.

## Sound ends with its screen

`D.quiet()` runs whenever she leaves a screen (`show()`, «رجوع», the end of a lesson): it stops `D.speak` and `D.playClip`. A module with a player of its own listens to the window event `dt:quiet` and pauses it. A sequence of several sounds takes `const here=D.stillHere()` before the first and plays no further one once `here()` is false. Sound that starts by itself after a wait first checks that its screen is still shown.

## Recordings without internet

`js/offline.js` (Ammar, 2026-12-25): Settings › «اللغة والصوت» downloads the recordings of one level, several or all (levels = the folders of `audio/`, sizes estimated from `seconds` in the manifest). They stand in the cache `<store>-recordings`, which an app update does not delete (`sw.js` removes only `<store>-v…`). `D.playClip` plays a kept copy first; one that was recorded again is replaced when it is next played online, or from the card. An app without recordings does not show the card. Test: `tests/offline.test.mjs`.

## Before a release

```
node tools/check-engine.mjs . tools/mini-pack ../english-trainer ../arabic-trainer ../hebrew-trainer
node tools/check-course.mjs
```

The first fails when German returns to the engine, when a pack lacks something the engine uses, or when `index.html` and `sw.js` list different files. `tools/mini-pack` is a tiny English pack for trying the engine without German:

```
node tools/build-app.mjs tools/mini-pack /tmp/mini && cd /tmp/mini && python3 -m http.server
```

`build-app.mjs` puts any second app together the same way (engine from here, pack from its repository). The German app needs no build.

The English app is in `ammarbadr1/english-trainer` (private). Its GitHub workflow builds it from `main` of this repository every 3 hours, after the same two checks: `node tools/check-engine.mjs ../english-trainer` and `node tools/check-course.mjs ../english-trainer`. A new `LANG.*` key used by the engine must be added there too, or its site stays on the last good version.

## Nothing on the learning path depends on Gemini (`LANG.SHIPPED`)

Ammar, 2026-12-23: Gemini must have no way to interfere with the course of the app. With `LANG.SHIPPED` (`D.fixed` in the code) these rules hold:

- Lessons, practice, tests, focus lessons, mistake quizzes, gap sentences and competency tasks come from `pack/`. `js/drill.js` builds focus lessons from the learner's own mistakes and the exercises of the matching course lessons (`LANG.CAT_LESSONS`).
- A mark given by Gemini is feedback only. `D.aiMark(skill, extra)` recognises it; it changes no level, opens no unit and completes no step. The writing step is complete when the text has the required length, the conversation step after the required number of sentences, also when Gemini fails or there is no key.
- Gemini cannot overrule a shipped question. The button under it sends a report instead (`shipped:true`).
- Gemini stays for conversation, correcting the learner's own writing and speech, lessons from the learner's own content, and words the dictionary lacks.

A new feature must follow them; `tests/shipped.test.mjs` checks them with a played Gemini. A pack without the switch behaves as before.

## Translation under a paragraph

`js/paratr.js` (Ammar, 2026-12-24): in texts of the learner's own content (YouTube book, songs, reader, lessons from content) the button at the end of a paragraph translates that one, «ترجمة الكل» every paragraph of this text (off by default, kept per text as `tron_<text>`). Rule (Ammar, 2026-12-24): never spend Gemini twice on the same task. The text is cut into fixed blocks; «ترجمة الكل» translates the block at her place first, then the whole text, several blocks (up to 4500 characters) in one request, with the percentage on its button; switched off it stops; before Gemini is asked for a block, the device (IndexedDB `tr_<language>_<text>`, deleted with the text) and «مكتبة المجتمع» (kind `trans`, found by a hash of the block, holding only the translations) are searched. When a whole text is translated, a card under it asks whether to share the translation; nothing is put there before her «نعم» (a lesson she has shared herself brings its translation along). Songs: kept on the device only, under a hash of each line, never the words, and never published. The translation stands inside the text's element: read such an element with `D.plainText(el)` and `D.textWalk(el)`, never `textContent`. No button when the interface is in the taught language. Test: `tests/paratr.test.mjs`.

`js/clearcap.js` (Ammar, 2026-12-24, a trial, card only with `?dev`): a whole video's translation in one request from ClearCaption on Apify, with the token of whoever uses it (`dt_apify_v1`, local, never in the code). With a token «ترجمة الكل» asks it once after the device and the library, and Gemini fills only what is missing; the video's subtitles come from it too when there is no Supadata key. Its pieces are put under the app's sentences by their words (`align`); below 60 % found, nothing is used. Test: `tests/clearcap.test.mjs`.

## Comprehension questions written by Gemini

Every request that writes a text with questions passes them through `D.checkQuestions(text, questions, {level, neutral})` (`js/exercheck.js`) before they are shown or shared. The reviewer sees the text and the options but not the key and names every option that fits; a question with none, two or another right option is replaced or dropped, then the options are mixed. Without an answer from the reviewer the exercise is still shown, but it stays on the device. The pack supplies `LANG.P.reviewQuestions` (optional: without it nothing is reviewed) and the rule for writing options (`QUESTION_RULE` in the German pack).

## Meanings of saved words

`js/gloss.js` decides whether a saved text is a meaning at all, finds the right one and picks the wrong options of «ما معناها؟». Never build options from `S.words` directly; use `D.glossOptions`. Requests to Gemini that return the meaning of a word are sent with `neutral:true`: the note on how to address the learner made it write sentences to her instead. A wrong Arabic meaning in the dictionary goes into `tools/dict-fixes.json`, then run `node tools/dict-fix.mjs`; it also writes `dict/fixed.json`, by which cards saved with the wrong meaning are recognised.

## A language written from right to left (Arabic)

The Arabic app is in `ammarbadr1/arabic-trainer`. Everything it needs beyond the usual settings is optional, so other packs leave these out:

| Setting | What it does |
|---|---|
| `LANG.rtl` | Text of the taught language runs from right to left; explanations from left to right. |
| `LANG.letters` | The letters of a word, as the inside of a regex class. Default: Latin letters. |
| `LANG.norm(text)` | How typed answers are compared (Arabic ignores vowel signs). |
| `LANG.keyboard` | An on-screen keyboard shown under answer fields (`js/keyboard.js`): `ask` is the question put once at the first field («do you have such a keyboard?»), `rows` the keys, `signs` optional vowel signs. |
| `LANG.ABC_FORMS` | The alphabet cards show the letter at the start, in the middle and at the end of a word. |
| `LANG.spoken(text)` | The text as the voice gets it. Arabic ends a single word, and the word before every pause in a sentence, on a consonant (pausal form), without the last vowel sign or tanwin. It may change words but not their number. |
| `LANG.latin(text)` | The sound of a text in Latin letters, shown on the alphabet page and in the pronoun lesson. |
| `LANG.ABC_SIGNS` | A section on the alphabet page that explains the signs above and below the letters, with words to hear. |
| `LANG.COMBO_GAP` | Milliseconds between the parts when a card of «letters read together» plays (sound, sound, word). With it the device voice also says the whole sequence when there is no recording. |
| `LANG.FORMS` | The lesson on letter shapes after the alphabet (`js/letterforms.js`): its texts, words and letter groups. Without it the lesson does not exist. |
| `LANG.FORMS.hand` | Another kind of that lesson, for letters that stand apart (Hebrew): end forms and handwriting. The value is the handwriting font. |
| `LANG.font` | The font of the taught script; its files belong in `fonts/` and `css/fonts.css` of the engine (never a font service: privacy). |
| `LANG.GENUS` | The exercise «جنس الكلمة» (`js/genus.js`), in its own file `pack/genus-bank.js`: `cats` the genders with their names, `show(word, gender)` the word with its article or «this», `words` per level as `[word, gender, meaning, why]`, `of(saved word, {genus, ar})` a saved word as `[word, gender, why]` or null when the gender is not certain (not async, no request), `ready()` (optional) loads a larger list of nouns for `of`; a round waits for it 1.2 s at most (German: `pack/genus-nouns.txt`, made from `dict/` by `tools/genus-nouns.mjs`), `rules` as `[gender, text, examples]` (examples: words, or one line for each ending or case the rule names, `[case, word, word]`: every case needs one) and `tip` for the guide under the cards, `none` what to say when no rule helps. Rounds use the learner's saved words first. Without the file there is no such exercise (English). Leave out nouns with two genders. `hint(word, gender)` (optional) gives `{t, sure}`: the rule that explains a gender and how sure it is (4 nearly certain, 3 strong, 2 limited, 1 none, 0 an exception); it is shown after an answer and with every noun in the dictionary. |
| `LANG.GENUS.units` | Optional, in `pack/course-genus.js`: the 20 most important nouns of each unit of the learning path, by course unit id, as `'gender:Word=meaning;…'`. They make the optional exercise «جنس الكلمة» at the end of a unit (`js/path.js`, `D.genusUnit`); it does not count for the unit. German: made by `tools/course-genus.mjs` from the units and `dict/`, genders and meanings checked by hand in `tools/course-genus-ar.txt`; run it after changing a course unit. |
| `LANG.GENUS.course` | Optional, in `pack/genus-lesson.js`: the second tab of that exercise, «القواعد المتقدّمة» (`js/genuslesson.js`). Short lessons `{id, lv, t, d, steps}`; a step is a rule (`k:'rule'` with `sure`, five examples or more, exceptions with their reason, `src` the source) or an exercise (`w`, `sort`, `q`, `odd`, `fix`, `gap`, described at the top of the pack file). The progress is saved by lesson `id` and step, so ids must not change. `LANG.GENUS.extra` lists the nouns asked there as single words, for the list of mistakes. Figures in the German rules come from `tools/genus-stats.mjs`. |
| `LANG.VERBS` | Optional, in `pack/verbs.js`: the exercise «الأفعال» (`js/verbs.js`), without it there is no such screen. `levels`; `sets`, the parts of the exercise, each with `id`, `t` (tab), `head`, `hint`, `keys(level, mode)` what may be asked, `verbs(level)` with what each verb needs to count as mastered, optional `modes`/`mode(level)` and `rules`; `task(key, times right)` one question as plain data (`choose`, `type` or `slot`, described in the file); `has(key)`, `row(verb, set)`, `groups(level, set)` for the lists; `medals`. No requests. Progress: `dt_verbs_v1` (synced), key → right answers in a row, 0 a mistake. `tools/check-engine.mjs` builds every question. Medals for genders and verbs: `js/medals.js`, `dt_medals_v1`. |
| `LANG.gendered` | The language speaks differently to a man and to a woman, so the app asks for the learner's gender in every interface language. |
| `LANG.isVerb(word)` | Optional: the word looks like a verb. In the review the wrong options are then meanings of verbs too (`js/gloss.js`). |
| `LANG.SHIPPED` | The bank and the course are complete enough that Gemini writes no exercises (see above). Needs `speak` and `adapt` in every bank. |
| `LANG.CAT_LESSONS` | For each mistake category the course lessons that practise it: `{kasus:['a1-3',…]}`. Used by the focus lessons (`js/drill.js`). |
| `LANG.REPEATS` | Ids of bank exercises whose situation was already used at a lower level: the skills page never shows two of them in a row. |
| `LANG.NOT_GRAMMAR` | Optional: mistake kinds (keys of `LANG.CATS`) that are not grammar, such as words and spelling. «القواعد» and Today offer no focused grammar lesson on them; they stay in «أراجع». |
| `LANG.MAP` | Optional (`pack/map.js`): the stages of the skills map, `{stages:[{id,de,ar,topics}],houses:{topic:[[shape,sign,colour]]}}`. Without it «مهارات» keeps its menus. `people` (one person per `LANG.TOPICS` id) and `exam` make the map of «تكلّم»; without `people` the chat and the call keep their menus. |
| `LANG.GRAM` | Grammar map and lessons for the Grammar Learning Engine (`docs/grammar-engine.md`). Without it the units keep their old grammar cards. |
| `D.COURSE_EXTRA` | In `pack/course-<level>.js`: units on a new subject between the grammar units (`after`), with their reading text in `D.BANK.<LEVEL>.extraRead`; see `docs/course-guide.md`. |
| `LANG.latinDir` | `'rtl'` when `LANG.latin` writes the sound in Arabic letters. Default `'ltr'`. |
| `LANG.LATIN_NOTE` | One sentence that explains the signs of that transcription. |

Its explanations come in two languages, written `'English‖Deutsch'` and split by `LANG.two()` in the pack. `tools/check-course.mjs` reports a string with only one half. The Hebrew app (`ammarbadr1/hebrew-trainer`) has three, `'English‖Deutsch‖العربية'`, named in `LANG.PARTS`.

The engine tells from `LANG.letters` whether the taught language is written in Arabic script (`D.ARS`). Only then must its words be kept apart from the Arabic source texts of the interface.

## The skills map («مهارات»)
`js/skillmap.js` draws every shipped listening, reading, writing and dictation of a level as a stop on a road through a town (`LANG.MAP`, one stage per group of topics). It needs `LANG.MAP`, `LANG.SHIPPED` and a bank; otherwise `js/skills.js` shows its menus.

- The order of the stops comes from the pack and the bank and is the same for everybody. A new bank text gets its stop by itself; its topic must belong to a stage (`tests/skillmap.test.mjs`).
- A stop is done with 60% (writing: with the required length). Everything up to the bus is open, and the next stop of each kind, so one hard text never blocks the others.
- Progress is `dt_map_v1`, by bank id: `finish()` in `js/skills.js` reports it, so a bank text practised inside a unit lights its stop too. The path stays the main journey: a stop still credits the open unit step of its kind (`D.pathOpenFor`).
- The map shows whenever `#s-area` is empty; an open exercise has the header of a lesson (`D.mapHead`).
- House shapes: `gable block shop awning hall post timber tower columns office factory`. The sign is in the language learned, up to about 11 letters.

## The map of «تكلّم»
`js/talkmap.js` shows the written chat and the voice call as a walk through the same town (`D.mapArt` of `js/skillmap.js`); every topic of `LANG.TOPICS` is a person (`LANG.MAP.people`, fields in `pack/map.js`).

- Everybody is open at every level. The map starts at the level of the path and at the last conversation of that level: unfinished, it is offered again; finished, the next new person along the way. The sign with the level changes it for this visit only, never the profile.
- `dt_talk_v1` (synced) keeps the finished conversations by way of talking, level and topic. A chat is done with 5 sentences of the learner, a call with 3 replies, also inside a lesson or a unit.
- The menus `#topic`, `#level`, `#l-topic`, `#l-level` are hidden, but still hold the choice: the prompts, `js/talk.js` and `js/path.js` read and set them.
- `.talkmode` marks the two screens, `.talking` an open conversation. `js/talk.js` and `js/over.js` move the parts of these screens into lessons, all but `.chatmode, .needkey, .tmap, .focus-head`.
- «رجوع» leaves a chat that goes on; from a call it first hangs up and stays for the correction.
- The person's name and first words are in the prompts, and `sex` picks the voice of the call.
