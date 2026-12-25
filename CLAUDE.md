# Deutsch-Trainer

PWA for Arabic speakers learning German. Plain JavaScript, no build step. Serve the folder (`python3 -m http.server`) and open it.

## Rules

- **UX governance**: before a new feature, screen, card, reminder or floating element, answer the questions in `UX_GOVERNANCE.md` and follow its rules (one non-essential element at a time, every «لاحقاً» kept, empty states with `D.emptyBox`, one automatic tour per visit). A new top-level destination needs Ammar's UX review first.
- **Engine and language pack**: `js/` is an engine shared with apps for other languages; everything German lives in `pack/`. Read `docs/engine.md` before changing either, and run `node tools/check-engine.mjs . tools/mini-pack` before committing.
- **Grammar engine** (`docs/grammar-engine.md`): lessons made of skills, all grammar units A1–C2, `a2-x4` and the pronoun lesson `a1-0`. Logic in `js/gle-*.js`, content in `pack/grammar-*.js`; run `node tools/check-grammar.mjs` and `node --test tests/grammar-engine.test.mjs` after a change.
- **Course units** (lessons and listening for the learning path): follow `docs/course-guide.md`, and run `node tools/check-course.mjs` before committing. The `course-unit` skill walks through it.
- **Arabic UI text** is written in the feminine source form; `js/gender.js` converts it to masculine. Masculine is the default; feminine only when the user chose it. New feminine verbs may need an entry in `gender.js`.
- **i18n**: Arabic strings are the keys. Add new UI strings to `i18n/extra.json` as `[English, German]`, then run `python3 tools/i18n-build.py`.
- **Gemini** is used only for conversation, lessons from the learner's own content, writing correction, pronunciation evaluation, and dictionary words the local dictionary lacks. Do not add new Gemini calls for content that can be written once and shipped. Gemini never writes content for the learning path, practice or tests, and its marks never change a level, unit or step (Ammar, 2026-12-23; `LANG.SHIPPED`, `docs/engine.md`). No sound is generated while a learner uses the app (Ammar, 2026-12-22): only the live call has a Gemini voice; everything else plays a shipped recording or the device voice. The audio studio (`?dev`) makes the recordings.
- **Never use Gemini twice for the same task** (Ammar, 2026-12-24): keep every result on the device and, when the content is public or its owner shared it, in «مكتبة المجتمع» (`js/shared.js`), and look in both before asking. Copyrighted song lyrics and their translations are never published.
- **Accounts** (`docs/accounts.md`): a new saved `dt_` key must be listed in `js/merge.js` as synced or local; run `node --test tests/merge.test.mjs`. Changes to accounts or `docs/firestore.rules` need `tests/run.sh`.
- **Usage tracking** (`docs/analytics.md`): only after consent, only events listed in `js/track.js`, never text. Changes need `tests/analytics.sh`. Its rules (`docs/analytics.rules`) belong to a separate Firebase project.
- **Release**: bump `C` in `sw.js` on every change to app files. Pushing to `main` publishes the website; the Android app builds from the `mobile` branch (`docs/android.md`).
- **Firestore rules**: `docs/firestore.rules` is shared by all apps and tasks. Merge `main` before editing it, add your blocks and leave the others alone. GitHub tests it on every push and publishes it from `main` (`.github/workflows/rules.yml`); it stops when the live rules are not a version from this branch's history. Do not ask Ammar to paste rules in the console: a pasted older file removes other tasks' rules.
