#!/usr/bin/env bash
# Same checks as .github/workflows/check.yml, on your own machine so Actions minutes are only the final check.
set -euo pipefail
cd "$(dirname "$0")/.."
npx tsc --noEmit
node scripts/check-rules.mjs --self-test
node scripts/check-rules.mjs
node scripts/check-blocks.mjs
node scripts/check-colours.mjs
python3 scripts/merge-gate.test.py
python3 scripts/guard-cad.test.py
python3 scripts/voorcheck-gate.test.py
python3 print-quality/apply_finish.test.py
# node --test finds *.test.{js,mjs,ts} itself; no test files yet is not a failure.
npm test
echo "check:ci: all green"
