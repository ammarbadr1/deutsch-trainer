# Accounts, privacy and following: design

Full document (Arabic, with the audit): https://claude.ai/artifact/FHgPk5DN8huKRFUKCCZKaN . Approved by Ammar 2026-12-22, on the free Firebase plan.

**Why.** Learners keep their progress across devices and, if they want, learn alongside others. Learning stays the purpose of the app.

**Goals.** Optional account; progress sync per app; each part of a profile with its own visibility; following, blocking, reporting; achievements shared by choice; in-app notifications.
**Not now.** Likes, comments, messages, push, Apple sign-in, public leaderboard.
**Must never happen.** Learning blocked by a missing account; progress lost silently; private numbers readable through the API; anything published without a tap.

## Principles (Ammar, 2026-12-22)
1. **Guest mode.** Never ask for an account when the app opens. The learner learns first; an account is offered later, to keep and sync the progress. Offer: after the first finished unit or three days of practice, once, with «later» (asked again after 14 days at the earliest).
2. **Progress migration.** Progress on the device moves into the account only after the learner agrees, without loss and without duplicates.
3. **No social pressure.** Following, likes and competition are never a condition for learning. The app stays excellent for somebody who wants none of it.
4. **Privacy by design.** The database refuses unauthorised access; hiding something on the screen is never enough.

## Order (Ammar, 2026-12-22)
1. Accounts, identity, saving data, basic privacy.
2. Learning profile, following, blocking and reporting, follow requests, with the visibility settings of every profile part.
3. Shared achievements, feed, notifications.
4. Friend suggestions, study groups, group challenges: only if they prove useful, decided by Ammar first.

## Approaches
1. **Firebase rules only, REST, free plan (chosen).** No card, no new dependency. No trustworthy audit log, no push.
2. Firebase with Cloud Functions. Trusted server code, but needs a card. The data layout below allows adding it later.
3. Another backend. Rejected: a second database for the same app.

## Decisions
- An account gets a **new** Firebase uid. The anonymous uid of the community library is readable in every shared lesson and must never be turned into an account.
- One login for all apps (same web origin, key `acct_v1` without the app's prefix); progress is kept per app.
- Rules decide per document, so every part of a profile is its own document with its own `vis`: `me`, `followers`, `everyone` (= signed in with a verified address).
- «Sign out everywhere» = `accounts/{uid}.validAfter`; the rules refuse tokens whose `auth_time` is older.
- Progress sync is a three-way merge (base = what was last synced). Counters add up, items merge by id, a deletion wins only over an item the other side did not touch.
- Secrets (Gemini key, GitHub token, transcript key) are never uploaded. Texts and audio in IndexedDB stay on the device.
- Hidden behind `?dev` until the owner opens it.

## Collections
See `docs/accounts.md`, which is kept in step with `docs/firestore.rules`.
