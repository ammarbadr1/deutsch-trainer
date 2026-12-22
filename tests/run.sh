#!/bin/sh
# All account tests: merging (no server), database rules and the app in a browser (against local emulators; needs Java 21 and Chrome).
set -e
cd "$(dirname "$0")"
(cd .. && node --test tests/merge.test.mjs)
[ -d node_modules ] || npm install --no-audit --no-fund
cp ../docs/firestore.rules .rules.tmp # the emulator reads only files inside its folder
npx firebase emulators:exec --project demo-accounts --only auth,firestore "node --test --test-concurrency=1 rules.test.mjs app.test.mjs"
