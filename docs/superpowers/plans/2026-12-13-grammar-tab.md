# Grammar Tab Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A «القواعد» tab that lists all 48 grammar topics by level (status, search, no locks), the learner's weak areas with focused lessons, and a Today link to them.

**Architecture:** New `js/grammar.js` renders `#v-grammar`; it reuses `D.lessonView` and data exported from `js/path.js` (`D.GRAMMAR`, `D.CATDE`, `D.loadPath`, `D.completeStep`, `D.weakCats`). `weakView` in path.js uses the same `weakCats()`.

**Tech Stack:** static PWA, `window.DT`; Playwright tests with mocked Gemini.

**Spec:** `docs/superpowers/specs/2026-12-13-grammar-tab-design.md`

## Global Constraints
- Tab label «القواعد»; statuses «أكملتِه» / «في مساركِ» / «جديد»; weak block title «قواعد تحتاجينها الآن»; button «درس مركّز».
- Done = path unit `done.lesson` or a `grammar` score ≥ 60 for that topic; path credit when lesson score ≥ 60.
- New strings in `i18n/extra.json`, feminine forms in `js/gender.js`; cache `dt-v21`; mobile: `HUBS.learn` starts with `grammar`, no emoji.

## Review Focus
- Profile without a path yet (no placement): list still shows all topics as «جديد» → test in Task 1.
- Search with Arabic diacritics or mixed case («dativ», «المَجهول») → test in Task 1.
- No mistakes at all: weak block shows a short hint, not an empty box → test in Task 2.

### Task 1: Grammar tab with levels, statuses, search, lesson + path credit
**Files:** Create `js/grammar.js`; Modify `js/path.js` (exports), `js/app.js` (VIEWS, show), `index.html` (tab, section, script), `css/app.css`; Test `/home/claude/test21.py t1`
- [ ] Write failing `t1`: tab «القواعد» opens `#v-grammar`; 6 level groups, current (A2) open, 8 topics; statuses after `completeStep(A2-0,'lesson')` and a B1 score; search «dativ» / «المَجهول»; opening A2 topic 1 shows the lesson in `#gr-area`, passing it marks `A2-1` lesson done; profile without path → all «جديد».
- [ ] Run, expect FAIL; implement; run, expect PASS; commit.

### Task 2: Weak areas block + Today link
**Files:** Modify `js/grammar.js`, `js/path.js` (`weakCats`), `js/app.js` (`renderToday`); Test `t2`
- [ ] Write failing `t2`: with 3 open `kasus` mistakes the block lists the category with «درس مركّز» that opens a lesson whose prompt contains the mistakes; Today shows the recurring-mistake line whose button opens the tab; no mistakes → hint text.
- [ ] Run, expect FAIL; implement; run, expect PASS; commit.

### Task 3: Languages, gender, release
**Files:** `i18n/extra.json`, `js/i18n-data.js`, `js/gender.js`, `sw.js`; Test `t3`, `test17.py en|de`, regression
- [ ] Write failing `t3`: English tab «Grammar», statuses «Done» / «In your path» / «New»; male «افتح الدرس».
- [ ] Run, expect FAIL; implement; run all; merge main, push, merge mobile (HUBS), push, APK.
