# Dictionary Flashcards Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every word the learner looks up becomes a flashcard (German word → 3 self-ratings → hint ladder → confirm) inside the existing forgetting-curve review, introduced at a daily dose.

**Architecture:** Lookups (`dt_lookups_v1`) gain the sentence/source they were tapped in. A new `js/dictcards.js` promotes up to the daily dose of lookups per day into «كلماتي» (`S.words`, marked `from:'dict'`) and enriches them from the DE-DE-AR dictionary (+ one Gemini batch to pick the sense). `js/memory.js` gets a `flash` mode used for new/weak dict words. Entry points: dictionary sheet, «دفتري», «اليوم».

**Tech Stack:** static PWA, classic scripts on `window.DT`, localStorage via `D.store`, Gemini via `D.ask`; tests: Playwright (Python) with mocked Gemini, run against `python3 -m http.server`.

**Spec:** `docs/superpowers/specs/2026-12-13-dictionary-flashcards-design.md`

## Global Constraints

- UI strings are written in Arabic addressing a woman; every new string gets `[en, de]` in `i18n/extra.json` (rebuild with `python3 tools/i18n-build.py`); every new feminine form needs a pair in `js/gender.js` PAIRS.
- Daily dose: default **10**, choices **5 / 10 / 15 / 20**, stored in `S.prefs.dose`.
- Grades (memory.js `grade(m,g)`): no hint + confirmed → **4** (first review ≈ 7 days); confirmed after sentence or German-meaning hint → **2** (≈ 1 day); Arabic/native meaning shown, or «لا، أخطأت» → **1** (today).
- Candidate order: lookup count `n` desc, then `last` desc. Lookups are never uploaded to the shared library.
- Service worker cache bumps to `dt-v19`; mobile branch gets the merge with emoji stripped.
- Out of scope: frequency lists, vocabulary range, quick sort, level lists/import.

## Review Focus

- A lookup with no Arabic meaning (not found, Gemini failed) is never promoted and nothing crashes → test in Task 2.
- A word already in «كلماتي» (with or without article) is not duplicated → test in Task 2.
- A lookup with no sentence (searched from the sheet, or older than this change) never shows an empty hint: hint 1 falls back to the dictionary example, else the ladder starts at the German meaning → test in Task 3.
- No Gemini key / Gemini error: promotion still works, card uses the lookup's Arabic; enrichment retried next promotion → test in Task 2.
- Dose lowered below today's count, or day rollover: no negative counts, promotion resumes next day → test in Task 2.

---

### Task 1: Remember where each looked-up word was tapped

**Files:**
- Modify: `js/app.js` (`dictOpen`, `D.wordSource` pruning), `js/core.js` (`addWord`)
- Test: `/home/claude/test19.py` (section `t1`)

**Interfaces:**
- Produces: `dt_lookups_v1[normKey].from = {h,title,ctx,view,t}` (same shape as `D.wordSource()` result), set only when `dictOpen` follows a tap on `.de` text within 5 s; `addWord({…, src:null})` stores no source (explicit `null` no longer falls back to `D.wordSource`).

- [ ] **Step 1: Write failing test `t1`** — open reading skill with mocked text «Der Zug hat 20 Minuten Verspätung. Wir warten.», tap «Verspätung»; assert `lookups['verspätung'].from.ctx == 'Der Zug hat 20 Minuten Verspätung.'` and `localStorage dt_srctexts_v1` has `from.h`; then add another word via `DT.addWord` and assert the snapshot `from.h` still exists; `DT.addWord({de:'x',ar:'y',src:null}).src` is undefined.
- [ ] **Step 2: Run** `cd /home/claude && python3 test19.py t1` — Expected: FAIL (`from` missing).
- [ ] **Step 3: Implement** in `dictOpen`: capture `const from=tapRecent()?D.wordSource(w):null` before the lookup; after `lookup()` resolves write `from` into the cache entry for `norm(w)`. In `D.wordSource` pruning add every `lookups[*].from.h` to `used`. In `addWord` use `'src' in w ? w.src : D.wordSource(...)`.
- [ ] **Step 4: Run** `python3 test19.py t1` — Expected: PASS.
- [ ] **Step 5: Commit** `git commit -am "Lookups remember the sentence and text they were tapped in"`

### Task 2: Daily promotion and enrichment (`js/dictcards.js`)

**Files:**
- Create: `js/dictcards.js` (script tag after `js/memory.js`; add to `sw.js` SHELL)
- Modify: `js/app.js` export `D.dictHead(entry,part)` (= `headOf`)
- Test: `/home/claude/test19.py` (section `t2`)

**Interfaces:**
- Consumes: `dt_lookups_v1` entries `{de,ar,n,last,def?,ex?,from?}`, `D.dictLookup(w)`, `D.dictHead`, `D.addWord`, `D.updateWord`, `D.ask`, `D.native()`.
- Produces: `D.dictCards = { dose():number, setDose(n:5|10|15|20), promote():number /* sync, returns words added; starts enrich() */, enrich(words):Promise<void>, skip(wordId):void, isDict(x):boolean, today():{intro:number, done:number, dose:number} }`. State key `dt_dictcards_v1 = {day, n, skip:[normKeyWithoutArticle]}`. Promoted words: `S.words` entries with `from:'dict', lk, def, ex, pl?, nat?, enriched?`.

- [ ] **Step 1: Write failing test `t2`** — seed 12 lookups (`n` 1..12, one without `ar`, one equal to an existing word «die Bank» while lookup is «Bank»); with mocked Gemini batch: assert `promote()===10`, the 10 have the highest `n`, the no-`ar` lookup and «Bank» are not added, second `promote()===0`; `setDose(5)` then `today().intro===10` and `promote()===0`; fake next day (`dt_dictcards_v1.day='2000-01-01'`) → `promote()` adds the remaining eligible; after `enrich` resolves the word with a sentence has `def` and `ar` from the mock and Gemini was called once per batch; with `DT.S.key=''` promotion adds words and no Gemini request is made; `skip(id)` removes the word and it is never promoted again.
- [ ] **Step 2: Run** `python3 test19.py t2` — Expected: FAIL (`DT.dictCards` undefined).
- [ ] **Step 3: Implement** `promote()` (reset `n` on new day; eligible = has `ar`, key not in `S.words` by `norm(de without der/die/das)`, not skipped; take `max(0,dose-n)`; `addWord({de, ar, src: from||null})` then `updateWord({...w, from:'dict', lk, def, ex})`); `enrich(words)`: dictionary senses via `D.dictLookup`; if `S.key` and any word has `src.ctx`, one `D.ask` (temp 0) returning `{"items":[{"i":0,"sense":0,"def_de":"","ar":"","native":""}]}` (`native` only when `D.native()!=='ar'`); else first sense with `ar`; set `enriched:1` only on success or when no Gemini is needed.
- [ ] **Step 4: Run** `python3 test19.py t2` — Expected: PASS.
- [ ] **Step 5: Commit** `git commit -am "Promote looked-up words into memory at a daily dose, pick the meaning from the sentence"`

### Task 3: Flashcard mode in the review session (`js/memory.js`)

**Files:**
- Modify: `js/memory.js` (`modeOf`, `renderQ`, `done`, exports)
- Test: `/home/claude/test19.py` (section `t3`)

**Interfaces:**
- Consumes: `D.dictCards.isDict`, `D.dictCards.skip`, word fields from Task 2.
- Produces: mode `'flash'` for dict words with `!m.reps || m.s<1.5`; `D.memStart(list)`; `D.memStartDict():boolean` (starts with due dict items, else weak dict items; false if none).

- [ ] **Step 1: Write failing test `t3`** — four promoted dict words; run `D.memStartDict()` and assert: card front is the word without article and shows buttons «أعرفها تماماً» «أعرفها لكن لستُ متأكدة» «لا أعرف» «لا أريد تعلّمها»; word1: «أعرفها تماماً» → answer (article, plural, `def`, `ar`) + «نعم، هذا ما قصدته» → `mem.s≈7`; word2: «لستُ متأكدة» → hint 1 is the `src.ctx` sentence with the word in `<mark>` → «عرفتها» → «نعم» → `mem.s≈1`; word3 (no `src`, has `ex`): «لا أعرف» → hint 1 = `ex`, «تلميح آخر» → `def`, «تلميح آخر» → Arabic → only «التالي» → `mem.s≈0.3`; word4 (no `src`, no `ex`): «لا أعرف» → first hint is `def`; «لا أريد تعلّمها» on a card removes it and moves to the next.
- [ ] **Step 2: Run** `python3 test19.py t3` — Expected: FAIL.
- [ ] **Step 3: Implement** the flash card: hints `[ctx||ex, def, nat||ar]` filtered to non-empty; «عرفتها»/«أعرفها تماماً» reveal answer + confirm; grade per Global Constraints; reuse `done(ok,g,extra,{noAdj:true})` (no «كانت سهلة/صعبة» row for flash).
- [ ] **Step 4: Run** `python3 test19.py t3` — Expected: PASS; also `python3 test7.py` (existing review) — Expected: `ERRORS: []`.
- [ ] **Step 5: Commit** `git commit -am "Flashcard review for dictionary words: self-rating, hint ladder, confirmation"`

### Task 4: Entry points, dose choice, today's progress

**Files:**
- Modify: `js/app.js` (`dictSearch`, `renderWords`, `renderToday`), `js/memory.js` (`D.memShow` calls `promote()` first), `css/app.css`
- Test: `/home/claude/test19.py` (section `t4`)

**Interfaces:**
- Consumes: `D.dictCards.*`, `D.memStartDict`.

- [ ] **Step 1: Write failing test `t4`** — with lookups seeded: opening the dictionary sheet shows button «بطاقاتي (N)» (N = due dict cards after promotion) which switches to review and shows a flash card; «دفتري» → words shows card «مفرداتي» with «كلمات اليوم: 0 من 10», dose chips 5/10/15/20 (choosing 15 sets `S.prefs.dose===15`); after reviewing one card «اليوم» shows «كلمات اليوم: 1 من 10».
- [ ] **Step 2: Run** `python3 test19.py t4` — Expected: FAIL.
- [ ] **Step 3: Implement** the three entry points; `today().done` = dict words promoted today with `mem.reps>0`; Today line only when `intro>0`.
- [ ] **Step 4: Run** `python3 test19.py t4` — Expected: PASS.
- [ ] **Step 5: Commit** `git commit -am "Dictionary cards entry points, daily dose choice, today's progress"`

### Task 5: Languages, gender, release

**Files:**
- Modify: `i18n/extra.json`, `js/i18n-data.js` (generated), `js/gender.js`, `index.html`, `sw.js`
- Test: `/home/claude/test19.py` (section `t5`), existing `test17.py en|de`, `test4/7/11/12/14/15/16/18`

- [ ] **Step 1: Write failing test `t5`** — UI `en`: flash buttons read «I know it well», «I think so, not sure», «I don't know», «Another hint», «I knew it», «Yes, that's what I meant», «No, I was wrong», «Don't learn this word»; male profile (ar): «لستُ متأكداً».
- [ ] **Step 2: Run** `python3 test19.py t5` — Expected: FAIL.
- [ ] **Step 3: Implement** translations for every new string, gender pair `متأكدة متأكداً`, bump `sw.js` to `dt-v19`.
- [ ] **Step 4: Run** `python3 test19.py all`, `python3 test17.py en`, `python3 test17.py de` (untranslated: 0), and the regression tests — Expected: all `ERRORS: []`.
- [ ] **Step 5: Commit, push main, merge into `mobile` (strip emoji in conflicts), push, wait for the APK build** — Expected: Actions run `success` with artifact `deutsch-trainer-apk`.
