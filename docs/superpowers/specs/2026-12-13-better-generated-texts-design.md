# Better generated texts — design (approved: option «أ», 2026-12-13)

## Why
Generated texts (interactive stories, reading/listening exercises, lesson texts) sometimes make no sense,
use very rare words, and have an unconvincing plot.

## Causes found
1. Up to 2 (story scene) / 3 (listening) / 4 (reading) words from «كلماتي» are pushed into every text. Since dictionary
   cards, that list holds words from real articles (abstract/rare), so the model bends the plot around them.
2. All texts use the lightest model with minimal thinking: no planning before writing.
3. No frequency limit on vocabulary above A1, no "logical plot" rule.

## Approaches
- **A (chosen):** fix inside the same request — plan first, medium thinking, everyday-vocabulary rule, target words only
  when they fit, lower temperature, plus a «النص غير منطقي» button that rewrites a text on demand. No extra requests.
- B: A + automatic review request per text (better, but doubles requests on a 500-RPD free model).
- C: local frequency list (postponed with the other lists).

## Design
- Shared prompt pieces in core.js: `D.textRules(lvl)` (plan field, logic/plausibility, everyday words, ≤3 words above
  level, no rare/literary/archaic/regional words, no invented compounds), `D.targetRule(words)` (use a word only if it
  fits naturally; never bend the text; list the used ones), `D.redoNote(prev)` (previous text was illogical/unnatural:
  write a new, simpler, more logical one).
- Texts: reading (genRead), listening (genListen incl. dictation), story scenes, lesson adapted text (vocabulary rule
  only: content stays true to the source), competency reading text. These requests use `deep` (medium thinking) and
  temperature 0.6 (lessons keep 0.4).
- «النص غير منطقي» button: reading, listening, dictation → new exercise with the same settings + redo note.
  Stories: on the current scene while undecided → the scene is rewritten (scene count unchanged, summary/facts restored,
  the learner's previous free answer is not graded twice).
- Not changed: live conversation, exercises (already checked), bridge examples.
