#!/bin/sh
# Runs the pure game-logic tests with Node 22+ (no install needed).
set -e
node tests/build-config.test.mjs
D=$(mktemp -d)
cp -r src "$D/src" && cp tests/engine.test.mjs "$D/"
for f in "$D"/src/data.ts "$D"/src/game/engine.ts; do
  sed -i -E "s#from '(\.\.?/[a-z/]*)'#from '\1.ts'#" "$f"
done
node "$D/engine.test.mjs"
