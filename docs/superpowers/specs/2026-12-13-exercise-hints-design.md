# Exercise hints — design (approved 2026-12-13)
- Where: gap / multiple-choice exercises in grammar lessons (القواعد, المسار), «مكتبتي» vocabulary exercises, mistake
  practice. Not in the unit test or the level-up test (they measure the level): exercisesBlock(...,{hints:false}).
- «تلميح» under each exercise, one step per tap, then «تلميح آخر»:
  1. hint_ar — what to think about, never the answer (generated with the exercise; the existing review checks it;
     a hint containing the answer is replaced locally by the lesson's rule / tip);
  2. sentence_ar — meaning of the whole sentence (saved translation corrections apply);
  3. gap: first letter + one "_" per remaining letter; multiple choice: one wrong option struck out.
- Right after a hint = half a point, row marked «صحيح بتلميح». Hint buttons disappear after checking.
- No extra requests; old exercises without hint_ar use the lesson rule and the last step.
