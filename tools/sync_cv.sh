#!/usr/bin/env bash
# Copy the public (no phone number) CV PDFs from the cv repo into /resume/ and re-render the page previews.
# Only the two *_Web_* PDFs are listed on purpose: the other PDFs in cv/output contain a phone number.
set -euo pipefail
src="${CV_REPO:-$HOME/Projects/cv}/output"
dst="$(cd "$(dirname "$0")/.." && pwd)/resume"
mkdir -p "$dst"
cp "$src/Robert_Kuebler_Resume_Web_eng.pdf" "$dst/Robert_Kuebler_Resume_Web_eng.pdf"
cp "$src/Robert_Kuebler_Resume_Web_de.pdf" "$dst/Robert_Kuebler_Resume_Web_de.pdf"
for l in eng de; do
  pdftoppm -r 100 -jpeg -jpegopt quality=82 "$dst/Robert_Kuebler_Resume_Web_$l.pdf" "$dst/preview-$l"
done
for l in eng de; do
  if pdftotext "$dst/Robert_Kuebler_Resume_Web_$l.pdf" - | grep -qiE '\+49|telefon|phone|tel\.'; then
    echo "ERROR: a phone number appears in the published $l PDF" >&2; exit 1
  fi
done
ls -l "$dst"
