# Community library live (Firebase project deutsch-trainer-61b8e) — 2026-12-16
- BUILTIN config in js/shared.js: every GitHub Pages / APK user joins automatically (anonymous auth, REST, no SDK).
- Rules: docs/firestore.rules (read all; create-only with field/size checks; no update/delete; reports create-only).
- Local library (IndexedDB dt-lib): everything generated is kept on the device; the same lesson/bridge/graph costs no
  request again, also with sharing off or offline. Personal (focused) lessons are keyed by her mistakes and stay local.
- Reading / listening / dictation: pool = "type|topic" (field src), level; an unseen exercise from the pool is reused
  before generating (equality filters only, no composite index). Generated with the generic persona (no name) and
  shared; practice aimed at her weak points stays private. «النص غير منطقي» on a library exercise files a report.
- «تماريني السابقة» in skills (her last 20 per skill, reopen without a request); library exercises open in skills.
- Library lessons are reviewed once (exercises + translations in one request) before upload (trchk), so readers spend
  no review request.
- Settings: connection test always visible; "وفّرتِ N طلباً… وأضفتِ M".
