#!/bin/sh
# Rebuild the four temporary part pages from parts/part1..4.md (see parts/README.md). Needs cells.json and figures.json (./build.sh).
# --run also re-runs the self-contained code of every part (downloads models, a few minutes on a CPU).
set -e
cd "$(dirname "$0")"
if [ "$1" = "--run" ]; then
  for i in 1 2 3 4; do .venv/bin/python run_cells.py parts/part$i.py parts/cells-part$i.json > parts/run$i.log; done
fi
(cd ../../plots && .venv/bin/python build.py the-chronicles-of-chronos)  # figure SVGs -> tools/plots/out/<slug>/
for i in 1 2 3 4; do PART=$i node build.mjs; done
rm -rf ../../plots/out/the-chronicles-of-chronos && rmdir ../../plots/out 2>/dev/null || true
python3 -I ../../recount_minutes.py
