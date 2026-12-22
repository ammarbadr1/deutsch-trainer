# Usage tracking

How the apps are used, where lessons stop and what blocks people. Plan (Arabic, approved by Ammar 2026-12-22): https://claude.ai/artifact/LpFz7mKti9ghJ31ajYVxZo
Status: stage 1 (this file, `js/track.js`). **Inert**: `BUILTIN` in `js/track.js` is `null`, so nobody is asked and nothing is stored.

## Rules that must hold
- Nothing is recorded, stored or sent before «أوافق». «لا، شكراً» looks the same and is final; the question is not repeated. The switch in the settings takes effect at once.
- The identifier is a random number made after the yes. Never the Firebase uid (public in the community library), never linked to an account. `dt_trk_v1` and `dt_trk_q_v1` stay on the device (`js/merge.js` LOCAL) and out of backups.
- Only names from `EV` leave the device, with numbers, yes/no and short tokens. No text, no search words, no key, no recordings. An unknown event or field is refused with a console warning.
- A mistake in the tracker never reaches the app: the functions the app calls are wrapped, and without the file `DT.trk` does nothing. Call other functions with `DT.track?.`.
- When the text of the question changes in substance, raise `CONSENT` in `js/track.js`: everybody is asked again.
- Test data is marked `env: "test"` (localhost, automated browser, `?dev`). Every report must leave it out.

## Who is asked
Once, on «اليوم», after the first finished lesson. With `?tester` in the address: before anything else, so that the first steps are recorded too. For everybody else the start of the app is **not** recorded, so journey 1 describes testers only.

## Storage
Own Firebase project (own free quota, EU), `docs/analytics.rules`. Batches `u/{identifier}/b/{session}_{number}` of up to 60 events; `events` is a JSON string. A batch gets its name before it is sent and may only be created, so a repeated one is refused by the database. Offline up to 600 events wait on the device; the oldest go first.
Event: `n` name, `t` time, `q` number within the session, `s` screen, `p` fields. Batch: `sid` session, `day`, `n`, `v` version of the events, `app`, `ver`, `env`, `plat`, `dev`, `lang`, `level`, `created`.
A session ends after 30 minutes without events. The rules cannot check what is inside `events`, and nobody signs in: a stranger could send invented batches. Reports must check names and values against `EV` and ignore the rest.

## Events
The names and fields are the table `EV` in `js/track.js`. What needs an explanation:
- `screen_leave.ms`, `app_hide.ms`: time in use, not on the clock. A pause of more than a minute counts as one minute. `app_hide` is the time so far on the screen, `screen_leave` the whole: do not add them up.
- `exercise_start` comes with the first **answer**, not when the questions appear.
- `answer.ms`: since the question was shown. `answer.i` counts from 0, `lesson_card.i` from 1.
- `lesson_leave`: closed with ✕ or replaced. Somebody who closes the app leaves no such event: take the last `lesson_card` without `lesson_done`.
- `lesson_start.id` is `ai` for a lesson written by Gemini.
- `blocked.shown` 1: the key card came with the screen; 0: something was tapped that needs a key.
- `ai_ok`: Gemini answered, at most once per visit of a screen. Live calls are not covered.
- `rage_click`: 3 taps on one element within a second; listening, speed, next/previous and keyboard buttons are left out (`REPEAT`). `dead_click`: nothing changed within a second. Both are hints to look, not proof.

## Journeys
1. Start (testers): `session_start` → `onb_step` 0 → `onb_step` 3 → `onb_done` → `lesson_start` → `lesson_done`
2. Lesson: `lesson_start` → first `exercise_start` → last `exercise_done` → `lesson_done` → next `step_start`
3. Gemini key: `blocked` → `key_open` → `key_saved` → `ai_ok`

## Adding an event
Add it to `EV`, call `D.trk('name',{…})` where it happens, test it in `tests/analytics.test.mjs`, explain it here if its name does not. A changed meaning needs a higher `SCHEMA`.

## Tests
`tests/analytics.sh`: rules and real journeys in Chrome against a local emulator (`localStorage.trk_emu='1'` on localhost).

## Before it is switched on
1. Create the project, publish `docs/analytics.rules` there, put its web config into `BUILTIN`.
2. Deletion after 90 days must run (nightly job, stage 2): the question promises it.
3. `privacy.html` says today that there is no tracking. Replace those three lines and add the section below (not reviewed by a lawyer).
4. Ammar's OK for the text of the question and for publishing.

Draft for `privacy.html`:
- ar: لا إعلانات. ونسجّل طريقة استخدام التطبيق فقط إذا وافقت، ويمكنك إيقاف ذلك وحذفه من الإعدادات.
- en: No advertising. We record how the app is used only if you agree; you can stop and delete this in the settings.
- de: Es gibt keine Werbung. Wie du die App benutzt, zeichnen wir nur auf, wenn du zustimmst.
- de, own section: **Nutzungsaufzeichnung (nur mit Einwilligung).** Wenn du zustimmst, speichern wir unter einer Zufallsnummer, welche Bildschirme und Schaltflächen du benutzt, wo du in Lektionen aufhörst, Übungsergebnisse und Antwortzeiten, technische Fehler sowie App-Version, Geräteart (Telefon, Tablet, Computer), Oberflächensprache und Lernstand. Nicht gespeichert werden Name, E-Mail-Adresse, eingegebene Texte, Gespräche und Tonaufnahmen; mit deinem Konto wird nichts verknüpft. Zweck: Fehler und unverständliche Stellen finden. Rechtsgrundlage: Einwilligung (Art. 6 Abs. 1 lit. a DSGVO, § 25 Abs. 1 TDDDG). Speicherort: Google Firebase (Firestore), Region in der EU; Google verarbeitet dabei technisch bedingt deine IP-Adresse. Löschung: nach 90 Tagen; danach bleiben nur Tagessummen ohne Nummer, höchstens 24 Monate. Widerruf und Löschung jederzeit in den Einstellungen unter „Hilfe beim Verbessern der App“.
