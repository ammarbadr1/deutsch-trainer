#!/bin/sh
# Tests of the usage tracking (docs/analytics.md): rules of the analytics project and real journeys in a browser, against a local emulator (Java 21, Chrome).
set -e
cd "$(dirname "$0")"
[ -d node_modules ] || npm install --no-audit --no-fund
cp ../docs/analytics.rules .analytics.rules.tmp
npx firebase emulators:exec --config analytics.firebase.json --project demo-analytics --only firestore "node --test --test-concurrency=1 analytics-rules.test.mjs analytics.test.mjs"
