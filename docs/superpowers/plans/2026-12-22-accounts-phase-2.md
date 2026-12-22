# Accounts phase 2 (account + sync) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** A learner can create an account, sign in on a second device and find the same progress there, without losing anything.
**Architecture:** `js/merge.js` holds pure merge functions; `js/account.js` talks to Firebase Auth and Firestore over REST; `js/sync.js` moves progress parts between localStorage and `accounts/{uid}/state/{app}_{part}`; `js/accountui.js` draws the screens. Rules enforce ownership.
**Tech Stack:** plain JS, Firebase REST, Node test runner, Firebase emulators (tests only, in `tests/`).
**Spec:** docs/superpowers/specs/2026-12-22-accounts-design.md

## Global Constraints
- No build step and no runtime dependency. Test packages live in `tests/package.json`.
- Guests keep every feature; with nobody signed in no new request is made.
- Arabic source strings in the feminine, `i18n/extra.json` gets `[English, German]`.
- No German in `js/`; `node tools/check-engine.mjs . tools/mini-pack` passes.
- Bump `C` in `sw.js`. Nothing is pushed to `main`.
- Never uploaded: `dt_key`, `dt_gh_v1`, `dt_txkey_v1`, `dt_fb_auth_v1`.

## Review Focus
- Upload arrives but the answer is lost: the next sync must not count minutes twice.
- Second device was filled from a backup file of the first: joining must not double days or XP.
- A different person signs in on the same device: the first person's progress must not flow into their account.
- The learner practises while a sync is running: that practice survives.
- A new `dt_` key added by later work: a test fails until it is classified as synced or local.

### Task 1: merge.js
**Files:** Create `js/merge.js`, `tests/merge.test.mjs`
**Produces:** `DTMerge.PARTS` `{part:[keys]}`, `DTMerge.LOCAL` (RegExp of keys that stay), `DTMerge.mergePart(part, base|null, local, remote) -> merged` (inputs `{key: value}`, never mutated)
- [ ] Tests: counters add (`base 10, local 15, remote 12 -> 17`); join sums different histories and takes the maximum of a shared one; word deleted here and untouched there stays deleted, touched there comes back; mistakes by latest `last`; path units keep `done` from both sides; every `dt_` key used in `js/` is in PARTS or LOCAL; merging twice changes nothing
- [ ] Implement, run `node --test tests/merge.test.mjs`, commit

### Task 2: rules
**Files:** Modify `docs/firestore.rules`; create `tests/rules.test.mjs`, `tests/package.json`, `tests/run.sh`, `docs/accounts.md`
**Produces:** `accounts/{uid}` `{created,validAfter,status,consent}`, `/state/{id}` `{data:bytes,commits:list,dev,updated}`, `/devices/{id}` `{name,created,last}`, `usernames/{name}` `{uid,created}`, `profiles/{uid}` `{username,name,private,created}`
- [ ] Tests: other user, guest, anonymous and signed-out all refused; old session refused after `validAfter`; duplicate, malformed and foreign username refused; unverified address cannot take a username; oversized state refused; the existing collections behave as before
- [ ] Implement, run, commit

### Task 3: account.js
**Produces:** `D.acct` `{user(), on(fn), signUp(email,pw), signIn(email,pw), signOut(), token(), sendVerify(), refreshUser(), resetPw(email), changePw(old,nw), signOutAll(pw), remove(pw), commit(writes), get(path), list(path)}`; errors are `{code}` with `code` in `login|weak|exists|many|network|expired|unverified|conflict|taken`
- [ ] Emulator tests: register, duplicate address, wrong password, reset, expired session, change password, delete leaves no document
- [ ] Implement, commit

### Task 4: sync.js
**Produces:** `D.sync` `{state(), join(mode), now(), leave({wipe}), on(fn)}`, `mode` in `merge|account`
- [ ] Browser tests with two contexts for all five Review Focus lines
- [ ] Implement (safety copy first, `currentDocument.updateTime` precondition, retry on conflict), commit

### Task 5: accountui.js
**Files:** Create `js/accountui.js`; modify `index.html`, `sw.js`, `css/app.css`, `i18n/extra.json`, `js/gender.js`
- [ ] Screens in Settings «حسابي»: register, sign in, forgot, verify, username, status of the sync, devices, password, export, delete; loading, error and empty states
- [ ] Browser test walks through them in Arabic, English and German; screenshots; commit

### Task 6: whole app
- [ ] Every view opens with no console error as guest and signed in; engine, course and all new tests pass; CSP in `index.html`; `docs/accounts.md` has setup and deployment steps; push the branch
