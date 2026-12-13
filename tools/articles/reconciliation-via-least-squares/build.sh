#!/bin/sh
# Rebuild the article page: run the code, write the HTML, fill in the figures, recount the reading time.
set -e
cd "$(dirname "$0")"
PY=../../plots/.venv/bin/python   # numpy, pandas, matplotlib, statsmodels, sktime
$PY run_cells.py > /dev/null
node build.mjs
(cd ../../plots && .venv/bin/python build.py reconciliation-via-least-squares --apply)
python3 -I ../../recount_minutes.py
