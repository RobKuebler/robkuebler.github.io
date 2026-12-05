# Diagram kit

Conceptual figures in /writing are inline SVG made by `tools/lib/diagrams-render.mjs` from specs in `tools/diagrams/specs/*.mjs`.
Each batch file exports `specs` (one per old image, or a group when several old images become one animated figure) and `skipped` ([{id, reason}]).

## Spec shape
`{ old: [imageId, ...], animated?: true, spec: { type, label, ...} }`; `label` is the accessible description (say what the figure shows, in plain words).
Image ids index tools/diagrams/manifest.json (article folder + file). The caption stays in the article; do not put the caption in the figure.

## Primitives (type)
- `cells`: rows of tiles or a joined bar, separators, pointers under cells, kinds per cell.
- `graph`: nodes (circle|box) + edges (straight, bend, loop, label, vertical, dash, hi), free labels, braces; `frames: [{nodes:{id:{kind,note}}, hi:[edgeIdx], caption}]` makes an animated step-through (step controls come from writing/diagrams.js).
- `tree`: layered tree helper on top of graph.
- `points`: dots, lines, arrows, notes (coordinates in px).
- `axes`: sketch axes with a curve from a function.
Node kinds (the only colour switch): soft (default), solid, plain, hi (Marigold, at most ONE bright moment per figure), c1..c4 (terracotta, plum, sage, lake), muted.

## Rules
- Colours only through classes/tokens in writing/diagrams.css. Never a hex value, never inline colour.
- Natural width at most 640 (the article column is 42rem); text is rem via the CSS classes; figures shrink on phones, they never scroll.
- Sentence case labels, Figtree, math via `S_0` subscripts and `*x*` italics (no KaTeX inside SVG).
- Reuse before inventing: if you need a new primitive or option, add it generically to the renderer (additive, do not change existing behaviour) plus its CSS in diagrams.css, so other figures can use it. Define repeated figures once (helper function) and reuse.
- Animated sequences of the same figure become ONE `frames` figure (old: all the step images). Drop the chrome of the original (titles baked into the image, emoji stars).
- Do not redraw figures that came from a paper or are screenshots of real output; put them in `skipped` with a reason.
- Preview: `node tools/diagrams/preview.mjs specs/<batch>.mjs /abs/out.png 1600 4000 [fromIndex]`, then Read the png (crop with ImageMagick if tall). Original images: tools/diagrams/manifest.json gives article + file; convert webp to png in your scratch dir to view.
