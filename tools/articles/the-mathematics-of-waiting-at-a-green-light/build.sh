#!/bin/sh
# Rebuild the article page: run the code, render the figures, write the HTML, recount the reading time.
set -e
cd "$(dirname "$0")"
PY=../../plots/.venv/bin/python   # numpy, pandas, matplotlib, statsmodels, sktime
$PY run_cells.py > /dev/null
(cd ../../plots && .venv/bin/python build.py the-mathematics-of-waiting-at-a-green-light)  # -> tools/plots/out/<slug>/
node build.mjs
rm -rf ../../plots/out/the-mathematics-of-waiting-at-a-green-light && rmdir ../../plots/out 2>/dev/null || true
rm -rf outputs ../../plots/outputs  # PySR run logs
python3 -I ../../recount_minutes.py
