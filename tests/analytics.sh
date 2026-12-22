#!/bin/sh
# Tests of the usage tracking (docs/analytics.md): totals, rules, nightly job, the owner's page of the analytics project and real journeys in a browser, against a local emulator (Java 21, Chrome).
set -e
cd "$(dirname "$0")"
node --test analytics-totals.test.mjs
[ -d node_modules ] || npm install --no-audit --no-fund
cp ../docs/analytics.rules .analytics.rules.tmp
npx firebase emulators:exec --config analytics.firebase.json --project demo-analytics --only auth,firestore "node --test --test-concurrency=1 analytics-rules.test.mjs analytics.test.mjs analytics-nightly.test.mjs"
