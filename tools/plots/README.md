# Re-rendering chart images in /writing as inline SVG

Goal: every raster *plot* in an article that came out of Python code is re-run with that code and replaced by an inline SVG in the site palette (DESIGN.md). Server for assets/review: `node tools/plots/server.mjs 8002` (already running while the batch runs).

## Per article
1. Read it: `tools/plots/.venv/bin/python tools/plots/article_text.py <slug>` (code fenced, images as `[IMG src | alt | caption]`). Look at each image: convert to PNG (`tools/plots/.venv/bin/python -c "from PIL import Image; Image.open('writing/<slug>/img/x.webp').convert('RGB').save('/your/scratch/x.png')"`) and Read it.
2. Decide per image:
   - **Not a code plot** (photo, screenshot, paper figure, hand drawing, logo, diagram, table image, formula image) -> skip.
   - **Output of the article's code** -> re-run the real code (copy it into `tools/plots/figs/<slug>.py`, make data with the seeds / values shown in the article). `origin="code"`. Keep every number that is baked into the original (axis ranges, titles' values, legends, annotated values). If the original shows measured timings, re-measure or, if it would take forever, regenerate with the same asymptotics and mark `origin="approx"`.
   - **Stochastic / illustrative data where exact values do not matter** (RL reward curves, training loss curves, MCMC traces, random scatter): draw a look-alike from synthetic data with a fixed seed, same shape, labels and rough magnitudes, `origin="approx"`. Readers must not be able to tell.
   - **Cannot be reproduced quickly** (needs a proprietary / large dataset, a heavy model, photos inside the plot, maps, images): skip. Do not burn time; "if you do not know how to recreate it immediately, leave it".
3. Skipped images: list them in `tools/plots/skipped/<slug>.json`: `[{"src": "img/x.webp", "reason": "short, specific"}]` (every <img> of the article must end up either converted or listed; the review page shows them).
4. Render + apply: `cd tools/plots && .venv/bin/python build.py <slug> --apply` (writes out/<slug>/*.svg, replaces the <img> figures in writing/<slug>/index.html; idempotent, safe to re-run). Then `node tools/plots/preview.mjs <slug> /your/scratch/pv.png` and **look at it** (before | after) and fix until it reads well: no overlapping labels, nothing clipped, the same message as the original.

## Figure script (tools/plots/figs/<slug>.py)
```python
import numpy as np
from style import *            # fig_ax, C (palette), seq_cmap, div_cmap
from registry import figure

@figure("img/abc.webp", alt="Plain-words description of what the chart shows, incl. the key takeaway", origin="code")   # or origin="approx"
def runtime():
    fig, ax = fig_ax(640, 380)      # natural size in px, width <= 640 (article column is 640px); small multiples: use plt.subplots(figsize=(w/72, h/72)) yourself
    ax.plot(x, y, color=C.primary)
    return fig                      # always return the figure; do not call savefig/show
```
Rules (the figures must look like one family with the SVG diagrams):
- **Colours only from `C`**: C.primary (evergreen, first series / the thing the article is about), C.c4 (lake), C.c1 (terracotta), C.c2 (plum), C.c3 (sage) in that order for categorical series; C.hi (marigold) for at most ONE highlight per figure (a point, a marker, the winning bar); C.ink/C.muted/C.subtle for text, C.grid/C.axis for rules, C.soft/C.soft2 for fills/bands (alpha is fine). Magnitudes: `seq_cmap`, signed values: `div_cmap` (only these may produce interpolated colours; for heatmaps use `ax.pcolormesh`, never `imshow` of big arrays, which embeds a bitmap). Never any other hex, never matplotlib default colours, never seaborn palettes/themes (use seaborn only for computing; pass colour=...). No gradients, no shadows, no 3D surfaces unless unavoidable (a 3D plot may be skipped).
- Text is real text in Figtree via CSS: use plain unicode, `^5`/`_i` for sub/superscripts (converted to real tspans), no mathtext/LaTeX. Label lines directly instead of a legend when there are 2-4 series; otherwise a clean legend (no frame). Sentence case. No plot title if the article caption says it; keep a title only if it carries information the caption does not.
- Fonts sizes are set by style.py (14 text, 13.5 ticks); do not shrink below 12. Wide figure (640 px) with sensible margins; `fig.tight_layout()` is applied by bbox tight on save.
- Light grid (on by default), top/right spines off, no tick marks on y. Bars: fill C.primary (or soft fill with stroke), no hatching.
- Do not edit style.py / registry.py / build.py / review.mjs (shared by parallel agents). If you need a helper, define it in your own figs file. Report missing capabilities in your final message.
- Only touch your own articles' index.html (through build.py --apply) and your own figs/skipped files. Do not touch other HTML, do not commit, do not delete image files.
- Need a library to run the original code? `uv pip install --python tools/plots/.venv/bin/python <pkg>` (already there: numpy scipy pandas matplotlib seaborn scikit-learn statsmodels pillow bs4). Check first; avoid multi-GB installs (torch, tensorflow, pymc, jax): if the code needs those and the plot is a training curve / trace, approximate it instead.
- If a plot needs real-world data you cannot get (internet datasets are fine if tiny and stable, e.g. sklearn built-ins), skip it.
- Seeds: fixed. Runtime of each figure < 60 s.

## Final message of an agent
Short table: article -> n images, n converted (code / approx), n skipped; plus anything surprising (data that did not match the original, helper ideas). No long prose.
