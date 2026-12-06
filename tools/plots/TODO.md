# Plot palette follow-ups

Context: Writing plots and diagrams moved to `--chart-1..5` (evergreen-900, lake-500, plum-800, terracotta-500, sage-600) with 3.5px plot lines and 4px diagram lines (see DESIGN.md §7). A review of all 237 plots and the series-colour diagrams found the issues below. Nothing here is fixed yet; the owner decides what to do.

## Regressions from the new palette
- [ ] **Ink and chart-1 are nearly the same colour** (ΔE 16, was 26 with evergreen-800). Hits: marketing-mix "sales" vs "channel contribution", "observed sales" vs prediction, dark-green lines with ink dots (regression, zero-inflated), grey "observed" vs dark-green "predicted" where they overlap. Options: series 1 back to evergreen-800, or make ink a clearly neutral dark grey.
- [ ] **Feasible region in the linear-programming plots** (4 figures, `figs/introduction-to-linear-programming.py`) is a heavy olive-grey block; "some solution candidate" is hard to read on it and the legend swatch (solid) no longer matches the fill (translucent). Other translucent bands (bagging, regression; `band()` alpha 0.18 in `charts.py`) are darker and heavier too.
- [ ] **White specks on thick lines**: markers (ms 4.5, white edge) are now narrower than the line, so lines with markers look perforated, legend keys too. Seen in Train/Test/Prediction (sktime, time series), periodic-functions "data", last forecast plot's dash-dot lines. Fix in `charts.py` (marker size/edge vs line width).
- [ ] **Dense plots too heavy at 3.5px**: random TSP tours, marketing-mix time series, data-stream plots, rolling-regression traces. Use weight="thin" per chart instead of one global width.
- [ ] **Series colours used as text**: "clean"/"messy" tags in `figs/understanding-by-implementing-decision-tree.py` ("messy" in terracotta-500 is pale over the dots). DESIGN.md says series colours are never text; also check lint for `tag(...)`-style helpers.
- [ ] **Two warm series blur together**: ETS (terracotta) and Ensemble (marigold), both dash-dot, in the last forecast plot. Marigold is meant to be the single highlight, not a series.

## Probably older issues (not checked against the previous version)
- [ ] Number labels collide in small posterior panels ("8068 11636", "2968 23370").
- [ ] Annotation touches the line in a zero-inflated plot ("SVM predicts a salary for age 70").
- [ ] Diagram graph G → H in the-probabilistic-method is clipped at its right edge.
- [ ] "17 components" stacked area (marketing-mix intro) is an unreadable pastel mess; assumed deliberate.

## Not covered by the review
- Plots were viewed on contact sheets at ~500px wide, not full size; no greyscale or colour-blind simulation run.
- Diagram node outlines still use the darker category colours (lake-500 outline on a pale tint is too faint), so outlines and lines differ within a diagram.
- ~388 old raster chart images in /writing still have the old colours (see memory note on raster charts).
