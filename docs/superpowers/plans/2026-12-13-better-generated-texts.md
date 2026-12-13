# Better generated texts — plan
Spec: docs/superpowers/specs/2026-12-13-better-generated-texts-design.md

1. test29.py (Playwright, Gemini mocked, records prompt + generationConfig): reading, listening, dictation, story,
   lesson prompts contain the rules; text requests use medium thinking and temperature 0.6; «النص غير منطقي» rewrites
   reading/listening/dictation and the current story scene (scene count same, redo note with the old text, no double
   grading); en label; no page errors. Run → RED.
2. core.js: D.textRules, D.targetRule, D.redoNote. memory.js: D.memTargetWords(n) (rotates like memTargetText).
3. skills.js: genRead/genListen/diktat use the rules, deep, temp .6, redo button. stories.js: rules, deep, temp .6,
   redo scene. learn.js: vocabulary rule in makeLesson, deep. competency.js: rules for the reading text.
4. i18n strings, cache bump, regression (test4,7,9,11,12,14..28), merge main → push → mobile → APK.
