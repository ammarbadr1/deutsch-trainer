# Recordings made by themselves

Asked for by Ammar, 2026-12-25. «استوديو الأصوات» › «الإعدادات» › «التوليد التلقائي» holds the plan: where (GitHub, the app, or both), how often, at what time, and which kinds in which order. **Nothing is published by itself**: he listens and uploads.

| Part | File | What it does |
|---|---|---|
| Rules | `js/autogen.js` | When it is time (time zone and summer time of the owner), what need not be made again, what need not wait any more. Used by both sides. |
| Job | `.github/workflows/audio-auto.yml`, `tools/audio-auto.mjs` | Four times an hour (GitHub skips many of these: on 2026-12-25 an hourly schedule ran once in eight hours) it looks whether the time has come. Then the job opens the studio itself in Chrome and lets it work until the daily limit (70 minutes at most), so voices, cutting, models and the choice of keys are the same as by hand. |
| Studio | `js/audiogen.js` | Writes the plan, fetches the recordings («للتدقيق»), goes on in the app after the limit renews. |

The branch **`audio-pending`** joins them. It has no history (one commit, replaced each time):
- `auto.json` (the plan) and `device-….json` (`have`: texts a device holds and has not uploaded; `gone`: recordings thrown away) are written by the studio only;
- `index.json`, `state.json` (how the last run ended), `clips/`, `raw/` (recordings with an uncertain cut) are written by the job only.

Never twice the same text: the job skips what waits on the branch and what a device holds (a device not seen for 14 days no longer counts); the app waits for the job, up to two hours after its time, before it uses what is left of the limit. A recording thrown away in the studio is made again by the next run.

The key is the repository secret `GEMINI_API_KEY` (one key a line). The log of the job is public: ids and counts only.

Tests: `tests/autogen.test.mjs`, `tests/audio-auto.test.mjs`, `tests/studio.test.mjs`.
