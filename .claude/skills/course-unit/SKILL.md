---
name: course-unit
description: Write or review course units (lesson + listening) for a CEFR level of the learning path, following docs/course-guide.md. Use when asked to create, extend or fix course lessons, e.g. "make the A1 units" or "add listening to B1".
---

# Writing course units

1. Read `docs/course-guide.md` completely. It is the source of truth for structure, pedagogy and language rules.
2. Read `GRAMMAR` in `pack/lang.js` for the level. There is one lesson per unit, in the same order, with `grammar` equal to `GRAMMAR[level][i][0]`.
3. Read `pack/course-a2.js` as the reference example: helpers (`G`, `M`, `Q`, `TF`, `L`, `rot`), tone, length and the listening block.
4. Create or extend `pack/course-<level>.js` (lowercase level). For a new file, add it to `index.html` after `js/course.js`, and to the `SHELL` list in `sw.js`.
5. Plan the units first: one real-life situation per unit that fits the grammar and continues the story of the fixed characters. Alternate listening between `dialog` and `announce`.
6. Write the lessons. German at the level; Arabic in the feminine source form; correct option always first in `M`, `Q` (the helper moves it).
7. Run `node tools/check-course.mjs <level>` and fix every error and warning.
8. Second review: do the checklist in the guide's «Second review» section item by item, as if someone else wrote the content. Fix what fails and run the validator again.
9. Open the app with a fresh profile at that level and go through «مساري» → unit 1 → «الدرس» and «استماع».
10. Bump `C` in `sw.js`, commit, and report which units were added and what the review changed.
