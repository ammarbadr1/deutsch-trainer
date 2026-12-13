# Gender Colors Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Nouns shown in der-blue / die-red / das-green in the dictionary, as a review hint, and in «كلماتي».
**Architecture:** `D.genderOf(text, genus?)` in core.js → `'m'|'f'|'n'|null`; CSS classes `g-m/g-f/g-n`; applied in app.js (dictionary, search results, words list + legend) and memory.js (flash card: front gets its class at the first hint, answer always).
**Tech Stack:** static PWA; Playwright tests.
**Spec:** `docs/superpowers/specs/2026-12-13-gender-colors-design.md`

## Global Constraints
- der → `g-m` blue, die → `g-f` red, das → `g-n` green; light and dark variants; article text always visible.
- Legend «der مذكّر · die مؤنّث · das محايد» translated en/de; cache `dt-v22`.

## Review Focus
- Plural-only nouns stored as «die Leute» get the die colour (accepted; dictionary genus wins when known).
- Verbs/adjectives never coloured → tested in Task 1.

### Task 1: colours in dictionary, review hint, words list
**Files:** Modify `js/core.js`, `js/app.js`, `js/memory.js`, `css/app.css`, `i18n/extra.json`, `sw.js`; Test `/home/claude/test22.py`
- [ ] Failing test: popup head for «Wohnung» has `g-f`, «Bahnhof» `g-m`, a verb none; flash card front uncoloured, gets `g-f` after the first hint for «die Miete», answer coloured, «kündigen» never; «كلماتي» row «die Verspätung» `g-f`, legend present; English legend translated.
- [ ] Run → FAIL; implement; run → PASS; regression; commit; merge main + mobile; push.
