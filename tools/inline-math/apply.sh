#!/bin/sh
# Inline math in the Writing articles: plain-text variables/formulas (<em>n</em>, O(n log n), x², …) -> pre-rendered KaTeX,
# half-converted formulas merged into one, a few hand fixes (patches.json). Idempotent; re-run after tools/medium_import.py.
cd "$(dirname "$0")" || exit 1
node norm.cjs
node retex.cjs
for i in 1 2 3 4 5 6; do out=$(node run.cjs --apply); echo "$out"; case "$out" in *"candidates 0 "*) break;; esac; done
node runmanual.cjs
node balance.cjs --apply
