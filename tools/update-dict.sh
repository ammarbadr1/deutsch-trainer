#!/usr/bin/env bash
# Refresh dict/ from the DE-DE-AR-woerterbuch repository (needs access to that repo).
set -euo pipefail
cd "$(dirname "$0")/.."
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
git clone --depth 1 https://github.com/ammarbadr1/DE-DE-AR-woerterbuch.git "$TMP/dict-src"
rev=$(git -C "$TMP/dict-src" rev-parse --short HEAD)
find dict -mindepth 1 ! -name README.md -delete
cp -r "$TMP/dict-src/data/web/." dict/
cp "$TMP/dict-src/LICENSE" dict/LICENSE
sed -i -E "s/الإصدار \`[0-9a-f]+\`/الإصدار \`$rev\`/" dict/README.md
node tools/dict-fix.mjs
node tools/genus-nouns.mjs
echo "dict/ updated to $rev — commit and push to publish."
