# Correct translations + grammar with all pronouns — design (approved 2026-12-13)

Reported: grammar-lesson example "Gestern habe ich einen Kaffee getrunken." → «البسة شربتُ قهوة.» («البسة» is not a word).
Cause: lessons were written by the lightest model, minimal thinking, temperature 0.7, no translation rule; the exercise
review checked the German only; lessons are cached, so a wrong translation stays.

- Translation rule (D.TRANS_RULE, also inside D.textRules): faithful MSA, same tense/person/negation, real words only,
  natural word order, pronouns only when stressed, re-read each translation. Used in grammar lessons, mistake
  explanations, review cloze sentences, and all generated texts.
- Grammar lessons and mistake explanations: medium thinking, temperature 0.5.
- The existing exercise review also checks the lesson's table + example translations in the SAME request (no extra
  request). Already-checked exercises (shared lessons) → a translations-only review, which does not block answering.
  Wrong translations are replaced with a note «صُحّحت الترجمة». Corrections are remembered per sentence
  (dt_trfix_v1) and applied wherever the sentence is shown; a button correction is never overwritten by the review.
- «خطأ في الترجمة؟» next to every translated line (lesson table/examples, mistake explanations, cloze cards):
  re-translates with medium thinking, replaces and remembers, or says the translation is correct.
- User request in the same session: rules that change with the person (conjugation, Perfekt, Präteritum, modal,
  separable/reflexive verbs, possessives, pronouns) show a table with ich, du, er/sie/es, wir, ihr, sie/Sie and
  6 examples, each with a different person. Other rules unchanged.
