# Accounts

The account is optional. A guest keeps every feature, and without a signed-in user the app sends no request to the account service.
Status: built, open to everybody (`OPEN` in `js/accountui.js`). Design and order of the stages: `docs/superpowers/specs/2026-12-22-accounts-design.md`.

## Files

| File | What |
|---|---|
| `js/merge.js` | How two devices' progress becomes one. Pure functions. **A new `dt_` key must be added to `PARTS` or `LOCAL`**; a test fails otherwise. |
| `js/account.js` | Sign-in and database over REST (`D.acct`). |
| `js/sync.js` | Moves progress between the device and the account (`D.sync`). |
| `js/accountui.js` | The card in the settings, the sheet, the offer on «اليوم». |
| `js/social.js` | Profile, following, blocking, reports (`D.social`), shown in «تقدّمي ← أصدقائي». |
| `docs/firestore.rules` | Who may read and write what. The only real protection: whatever the screens hide, the rules must refuse. |

## Data

| Path | Fields | Read by |
|---|---|---|
| `accounts/{uid}` | `created`, `validAfter`, `status`, `consent` | owner |
| `accounts/{uid}/state/{app}_{part}` | `data` (gzip of `{v,keys}`), `commits` (last 20 upload ids), `updated` | owner |
| `accounts/{uid}/devices/{id}` | `name`, `last` | owner |
| `usernames/{name}` | `uid`, `created` | signed in with a confirmed address, by exact name |
| `accounts/{uid}/limits/social` | `start`, `n`, `last`, `at`: follows, requests and reports sent in 24 hours (40 at most) | owner |
| `profiles/{uid}` | `username`, `name`, `created`, `find`, `open` | owner; followers; those the owner follows or asked; every member if `find` |
| `profiles/{uid}/sections/{part}` | `vis` (`followers`, `everyone`) and one field per app; `bio`: `text` | by `vis` |
| `follows/{from}_{to}`, `requests/{from}_{to}` | `from`, `to`, `created` | the two people |
| `blocks/{from}_{to}` | the same | the one who blocked |
| `user_reports/{id}` | `from`, `about`, `username`, `reason`, `text`, `created` | nobody through the app; the owner of the project in the console |

`{app}` is `LANG.app.store`. One account serves all apps; every app asks before its progress moves in.
Never uploaded: Gemini key, GitHub token, transcript key, the community library's sign-in, and texts or audio kept in IndexedDB.

## Profile and following

- Everything starts hidden: `find` and `open` are false, and no part exists. **«Only me» = no document**, so private numbers never leave the account's own progress.
- The numbers come from the learning engine. `publish()` copies them after a sync, and only into parts that exist, so a part hidden on another device does not come back.
- «Member» = signed in, address confirmed, not paused or stopped. Guests see nothing; otherwise a blocked person would only have to sign out.
- Hidden, paused, stopped, blocked and missing profiles are refused in the same way, and the app shows one text for all. Someone who knows the exact username can still learn through the API that the name is taken.
- A follow without `open` can only be created by the followed person, out of an existing request. Blocking removes follows and requests in both directions in one commit.
- Every follow, request and report raises the counter in the same commit; the rules refuse one without the other.
- **A new app** needs its `LANG.app.store` in `apps()` and the checks beside it in the rules, and its name in `APPS` in `js/social.js`.
- Stopping a person: Firebase console, `accounts/{uid}`, `status` = `suspended`; back: `active`. They keep learning and syncing.

## Achievements, news and notifications

`js/achievements.js` (sharing, public links, picture, news of people followed) and `js/notify.js` (notifications).

| Path | Fields | Read by |
|---|---|---|
| `posts/{uid}_{app}_{type}` | `by`, `app`, `type`, `vis` (`followers`, `everyone`), `m` (month, 202612), `created` | owner; by `vis`, as for profile parts |
| `accounts/{uid}/shares/{token}` | the owner's own list of public links | owner |
| `shares/{token}` | `app`, `type`, `created`, `name` only if ticked | anyone who has the link; cannot be listed |
| `accounts/{uid}/inbox/main` | `seen`, `cleared`, `read`, `gone`, `off`, `hid`, `mute` (lists up to 300) | owner |

- Nothing is shared without a tap in the sheet that shows the preview. «Only me» = no post. A post holds the type of the achievement and no other number.
- A public link holds a random token, never a user id. It stays open while the account is paused and whoever has it can open it; stopping the link, taking the achievement back or deleting the account ends it.
- The news are read by month, newest first, for up to 4 people per query (the rules may look up only 10 documents per query). The queries compare for equality only, so no composite index is needed.
- Notifications are not stored. They are derived from requests, follows, devices and posts, so a blocked person's disappear by themselves and none can be doubled. `inbox/main` keeps only what was read, deleted, hidden or switched off. News of achievements are off until switched on. There is no push.
- A new type of achievement needs its place in `achievement()` in the rules.

## Google

- A full-page visit, no script from Google. `goGoogle()` asks Firebase for the address (`createAuthUri`, code flow, scope `openid email`), Google sends the person to `auth.html` of the German site, `js/authback.js` returns to the app that asked, and `backFromGoogle()` hands the answer to Firebase (`signInWithIdp`). All apps under the address use that one page. The session id kept in the tab ties the answer to the question.
- A new person agrees first (`agree()`); «no» deletes the Firebase user again (`refuse()`). No account document exists before the yes.
- A Google account has no password here. Before deleting or signing out all devices, Google confirms the person again (`mustAsk()`), valid for 4 minutes and only in that page.
- «Sign out all» sets `validAfter` to the time of that confirmation, because a second one would mean a second visit to Google.
- Not offered inside the Android app: Google refuses sign-in in an embedded browser. It needs a native plugin there.
- Needs: Firebase console, Authentication, Sign-in method, Google on; Authentication, Settings, Authorized domains: `ammarbadr1.github.io`; Google Cloud console, Clients, «Web client (auto created by Google Service)», Authorized redirect URIs: `https://ammarbadr1.github.io/deutsch-trainer/auth.html`.
- Apple is not built: it needs a paid Apple Developer membership, and Apple sends its answer as a POST, which a static site cannot receive.
- To check on the real project: somebody registers a foreign address without confirming it, then its owner comes with Google. Firebase should drop the unconfirmed password.

## Behaviour that is easy to break

- An account is always a new Firebase user. The anonymous user's id is public in shared lessons; never link it.
- Before joining, a copy of the device's progress is kept (last three, «نسخ هذا الجهاز»).
- An upload names the version it was merged with. Its id is saved before sending, so a lost answer never counts minutes twice.
- «Sign out all other devices» sets `validAfter`; the rules refuse older sign-ins at once. Removing one device from the list only asks that device to sign out at its next connection.
- Deleting removes all documents first and the sign-in last. Anything new stored under an account must be added to `remove()` in `js/account.js` and to `exportAccount()` in `js/sync.js`.

## Tests

`tests/run.sh` (Node 22, Java 21, Chrome) runs merging, rules and the app in a browser against local emulators. It never touches the real project.

## Before opening it to learners

1. Firebase console, Authentication, Sign-in method: enable **Email/Password** (not the email link).
2. Authentication, Settings: turn on **email enumeration protection**; password policy: require, at least 10 characters.
3. Authentication, Templates: sender name and texts in the app's languages.
4. Firestore, Rules: nothing to do by hand. `.github/workflows/rules.yml` publishes `docs/firestore.rules` from `main` with the repository secret `FIREBASE_RULES_KEY` (service account with the role Firebase Rules Admin only).
5. Google Cloud, Credentials: the web key restricted to the sites' addresses and to Identity Toolkit, Token Service and Firestore.
6. Privacy policy and publisher details on the site, linked from the registration screen. Legal review: age limit (16 is set), data processing terms with Google, storage region, retention.
7. Fonts served from the site instead of Google Fonts.
8. Then `OPEN=true` in `js/accountui.js` (done 2026-12-22, dt-v162; `false` hides everything again from whoever is not signed in), bump `C` in `sw.js`, publish.

`privacy.html` is the one privacy page for all apps, linked from the settings and from both ways to register. A new outside service or a new stored field must be added there; when the text changes in substance, also change `CONSENT` in `js/account.js`. It carries no postal address (the owner's decision) and has not been reviewed by a lawyer.

## Known limits of the free plan

- No server code: no tamper-proof security log, no server-side session list. Brute force is limited by Firebase itself.
- Registering with a taken address is answered differently from a new one; Firebase offers no way around it without an email-first flow.
- The numbers in a profile are calculated in the browser, so their owner can falsify them. Fine for encouragement, not for prizes.
- After an account is deleted, a block or a report somebody else made still holds its id.
- Shared daily quota: 50,000 reads and 20,000 writes. Opening a profile costs about 25 reads, because the rules look things up too. A sync reads 6 documents and writes only what changed.
