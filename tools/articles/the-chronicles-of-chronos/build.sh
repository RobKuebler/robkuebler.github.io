#!/bin/sh
# Rebuild the article page: run the code, draw the diagrams, render the figures, write the HTML, recount the reading time.
set -e
cd "$(dirname "$0")"
[ -x .venv/bin/python ] || { uv venv -p 3.12 .venv && uv pip install --python .venv/bin/python -r requirements.txt --torch-backend cpu; }
[ "$1" = "--no-run" ] || .venv/bin/python run_cells.py > /dev/null   # cells.json + figdata.json (downloads the models once)
node figures.mjs > figures.json
(cd ../../plots && .venv/bin/python build.py the-chronicles-of-chronos)  # -> tools/plots/out/<slug>/
node build.mjs
rm -rf ../../plots/out/the-chronicles-of-chronos && rmdir ../../plots/out 2>/dev/null || true
python3 -I ../../recount_minutes.py
