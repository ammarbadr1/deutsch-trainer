# Usage tracking

How the apps are used, where lessons stop and what blocks people. Plan (Arabic, approved by Ammar 2026-12-22): https://claude.ai/artifact/LpFz7mKti9ghJ31ajYVxZo
Status: stages 1 (recording) and 2 (deletion, totals, owner's page) released 2026-12-22 (`dt-v167`). Own project `app-usage-6fea9`; `.github/workflows/analytics-rules.yml` publishes its rules (secret `ANALYTICS_KEY`).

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
- `key_later`: «لاحقاً» on the key card. For 7 days a screen then shows a one-line reminder instead of the card (`dt_key_snooze`); tapping something that needs the key still shows the whole card.
- `blocked.mini` 1: only the one-line reminder was shown, because «لاحقاً» was tapped in the last 7 days.
- `session_done`: «جلسة اليوم» ended, once per day. `steps` = parts done (review, path step), `mins` = time in use since it started, not clock time.
- `empty_seen` / `empty_go`: an empty list with its one next step (`D.emptyBox`); seen once per visit of the screen, not per redraw. `where` names the list.
- `tour`: sent once when a tour ends by a tap. `auto` 1 = it started by itself (one per visit, see `js/tour.js`), `done` 1 = every step seen, 0 = «تخطّي» or Escape. A tour that vanished because its screen was redrawn sends nothing.
- `help`: what was picked in the header «؟» menu.
- `path_credit`: practice outside the path filled the open step of the current unit (listening, reading or writing at the path level with 60% or more; 8 sentences of free conversation). The step's own `step_done` follows it.
- `map_stop`: a shipped text finished on the skills map or anywhere else (`level`, `kind`, `score`; writing is sent with 0). The end of a stage has the kind `star`. A finished conversation has the kind `chat` or `live` (score 0).
- `unit_genus`: the optional exercise «جنس الكلمة» on the unit's 20 most important nouns, from the path. Sent when it opens (`done` false) and when the round ends (`done` true, `score`). It is no step of the unit: it never sends `step_done`.
- Grammar engine (docs/grammar-engine.md), names of skills and questions only, never an answer: `prerequisite_checked` (`asked` 0 = known from before), `prerequisite_skipped`, `activity_answered` (`part` = part of the lesson, `help` 1 = hint or rule was open), `hint_requested`, `feedback_viewed` («لماذا؟» opened), `cause_checked` (`ok` 1 = the suspected cause was confirmed), `skill_mastery_updated` (`to` = rec, com, con or spo; empty = none), `review_scheduled`, `review_completed`, `grammar_lesson_done`, `assessment_done` (followed by `lesson_done` of the unit). Where learners stop: the last `activity_answered` without `grammar_lesson_done`. Whether help helps: the next answer in the same skill.
- `ai_ok`: Gemini answered, at most once per visit of a screen. Live calls are not covered.
- `rage_click`: 3 taps on one element within a second; listening, speed, next/previous and keyboard buttons are left out (`REPEAT`). `dead_click`: nothing changed within a second. Both are hints to look, not proof.

## Journeys
1. Start (testers): `session_start` → `onb_step` 0 → `onb_step` 3 → `onb_done` → `lesson_start` → `lesson_done`
2. Lesson: `lesson_start` → first `exercise_start` → last `exercise_done` → `lesson_done` → next `step_start`
3. Gemini key: `blocked` → `key_open` → `key_saved` → `ai_ok`

## Adding an event
Add it to `EV`, call `D.trk('name',{…})` where it happens, test it in `tests/analytics.test.mjs`, explain it here if its name does not. A changed meaning needs a higher `SCHEMA`.

## Tests
`tests/analytics.sh`: totals against numbers worked out by hand, rules, real journeys, the nightly job and the owner's page in Chrome against a local emulator (`localStorage.trk_emu='1'` on localhost).

## Every night
`tools/analytics/nightly.mjs` (`.github/workflows/analytics-nightly.yml`, 02:40 UTC, schedule only from `main`):
1. deletes batches received more than 90 days ago; totals older than 24 months; and after 90 days the totals of a version, platform or level that fewer than 5 people used that day;
2. works out the last 3 days again (and any missed night, up to 30 days back), so late batches count. What arrives later than that is not in the totals;
3. writes `totals/{env}_{part}_{day}`, `…_back` (who came back after exactly 1, 7, 30 days) and `{env}_index` (versions). Part: `all`, `dt`, `dt.ver.…`, `dt.plat.…`, `dt.level.…`.
`u/{identifier}` holds what the job remembers about one identifier: first day, active days, versions. It is deleted with the learner's data and when nothing of the 90 days is left. Totals hold no identifiers.
The log is public: print how much was handled, never a number about learners. A failed run sends the owner GitHub's e-mail. GitHub switches schedules off after 60 days without a push.

All numbers are worked out in `tools/analytics/totals.mjs`:
- Days are UTC. A session belongs to the day it began; platform, version and level are those of its first batch.
- An attempt at a journey belongs to the day it began, and every stage must be reached within 24 hours. A skipped stage counts as passed, without a time. The same lesson opened again within the 24 hours is the same attempt.
- Times are stored as counts per class (`EDGES`), because medians cannot be added up. The page writes them with ≈.
- `sig` is [times, people]; over several days the people are people per day. One learner has one identifier per app and device.

## The owner's page
`stats/` (Arabic, not part of the other apps' builds). Sign-in with the one account of the analytics project; its uid stands in `owner()` in `docs/analytics.rules`. Percentages appear only from 30 attempts and 20 people on, a part of an app with fewer than 5 people is not shown, and test data carry a banner. For a platform or level the number of people is not known over several days; the day with the most is used, which is the least it can be.

## Before it is switched on
1. The owner's account: create it, put its uid into `owner()`.
2. `privacy.html`: written on the branch (sections 1 and 15, summaries), not reviewed by a lawyer. It goes live together with the tracking, not before.
3. Ammar's OK for the text of the question and for publishing. After the release, run the nightly job once by hand and check that the schedule runs.
