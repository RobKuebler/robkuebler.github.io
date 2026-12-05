// Batch b2: figures for ids 127..254 (see tools/diagrams/manifest.json). Uses the shared kit plus the generic "shapes" layer.
const S = (n, k = 1) => Math.round(n * k * 10) / 10;

// ---- scatter plots for the closest-pair article ----
const P248 = [[538, 18], [376, 53], [428, 77], [541, 107], [297, 133], [363, 158], [305, 179], [400, 186], [417, 191], [322, 208], [352, 241], [120, 258], [35, 292], [448, 277], [363, 290], [354, 316], [507, 319], [291, 371]];
const PAIR248 = [[339, 126], [343, 139]];
const P249 = [[579, 75], [417, 110], [469, 134], [582, 165], [338, 190], [380, 183], [384, 196], [404, 215], [441, 243], [363, 265], [393, 298], [161, 315], [76, 349], [489, 334], [404, 348], [395, 373], [548, 377], [333, 428]];
const scatter = (pts, pair, extra = {}) => ({ type: 'points', w: 576, h: 392, ...extra,
  points: [...pts.map(([x, y]) => ({ x, y, r: 6, kind: 'solid' })), ...pair.map(([x, y]) => ({ x, y, r: 6, kind: 'hi' }))] });
const P249s = P249.map(([x, y]) => [S(x, 0.9), S(y - 55, 0.9)]);
const PAIR249 = [[S(346, 0.9), S(237 - 55, 0.9)], [S(458, 0.9), S(248 - 55, 0.9)]];

// exhaustive search: every pair is compared, the best pair so far is green (id 249)
function exhaustive() {
  const pts = [...P249s, ...PAIR249], D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), frames = [];
  let best = null, bd = Infinity;
  const mk = (cur, hi, last) => ({ curves: cur ? [{ pts: [pts[cur[0]], pts[cur[1]]], bold: last }] : [], dots: pts.map(([x, y], i) => ({ x, y, r: 6, kind: hi && hi.includes(i) ? 'hi' : 'solid' })) });
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) { if (D(pts[i], pts[j]) < bd) { bd = D(pts[i], pts[j]); best = [i, j]; } frames.push(mk([i, j], best)); }
  for (let k = 0; k < 12; k++) frames.push(mk(best, best, true));
  return { type: 'sceneframes', auto: true, w: 576, h: 336, step: 0.1, frames, label: 'Exhaustive search: every pair of points is compared in turn, drawn as a line. The closest pair found so far is highlighted, and at the end the closest pair of all stays highlighted and joined by a line.' };
}

// ---- tube / strip figures ----
const K = 0.8;
const T = (n) => S(n, K);
const TP = [[36, 243], [368, 190], [565, 288], [762, 440], [223, 463], [83, 557], [547, 608]];
function tube({ band, note, label, hiPoint }) {
  const shapes = [];
  if (band) shapes.push({ type: 'rect', x: T(421), y: T(190), w: T(259), h: T(225), kind: 'soft', sharp: true });
  shapes.push({ type: 'line', x1: T(154), y1: T(100), x2: T(154), y2: T(660), dash: true, bold: true },
    { type: 'line', x1: T(421), y1: T(112), x2: T(421), y2: T(662), dash: true, bold: true, kind: 'muted' },
    { type: 'line', x1: T(680), y1: T(100), x2: T(680), y2: T(655), dash: true, bold: true },
    { type: 'line', x1: T(425), y1: T(45), x2: T(676), y2: T(45), both: true, kind: 'muted' },
    { type: 'text', x: T(548), y: T(45), text: '*d*', cls: 'dg-math dg-halo' });
  if (note || band) {
    shapes.push({ type: 'line', x1: T(154), y1: T(190), x2: T(680), y2: T(190), dash: true, bold: true }, { type: 'line', x1: T(154), y1: T(415), x2: T(680), y2: T(415), dash: true, bold: true },
      { type: 'line', x1: T(712), y1: T(193), x2: T(712), y2: T(412), both: true, kind: 'muted' }, { type: 'text', x: T(712), y: T(303), text: '*d*', cls: 'dg-math dg-halo' });
  }
  return { type: 'points', w: 640, h: 540, label, shapes,
    points: TP.map(([x, y], i) => ({ x: T(x), y: T(y), r: 12, kind: hiPoint && i === 2 ? 'hi' : 'solid' })),
    notes: note ? [{ x: T(370), y: T(362), text: 'only interesting point', from: [T(450), T(345)], to: [T(533), T(308)] }] : [] };
}

// ---- 2x2 outcome matrix (probabilistic matrix product check) ----
function matrix(boosted) {
  const k = 1, q = (n) => S(n, k), cell = (x, y, label) => ({ type: 'rect', x: q(x), y: q(y), w: q(120), h: q(120), kind: 'plain', sharp: true, label });
  const sh = [
    { type: 'text', x: q(222), y: q(85), text: '*A* · *B* = *C*?', cls: 'dg-math' },
    { type: 'rect', x: q(161), y: q(178), w: q(240), h: q(79), kind: 'c4', sharp: true, label: 'Algorithm says' },
    { type: 'rect', x: q(161), y: q(257), w: q(120), h: q(80), kind: 'c3', sharp: true, label: 'True' },
    { type: 'rect', x: q(281), y: q(257), w: q(120), h: q(80), kind: 'c1', sharp: true, label: 'False' },
    { type: 'rect', x: q(1), y: q(337), w: q(80), h: q(240), kind: 'c4', sharp: true, label: 'Real answer', rot: -90 },
    { type: 'rect', x: q(81), y: q(337), w: q(80), h: q(120), kind: 'c3', sharp: true, label: 'True', rot: -90 },
    { type: 'rect', x: q(81), y: q(457), w: q(80), h: q(120), kind: 'c1', sharp: true, label: 'False', rot: -90 },
    cell(161, 337, '1'), cell(281, 337, '0'), cell(161, 457, boosted ? '≤ 0.5^k' : '≤ 0.5'), cell(281, 457, boosted ? '≥ 1−0.5^k' : '≥ 0.5'),
  ];
  if (boosted) sh.push({ type: 'circle', cx: q(81), cy: q(257), r: q(79), kind: 'c2', label: 'Boosted', heavy: true });
  return { type: 'graph', w: q(404), h: q(578), nodes: [], edges: [], shapes: sh };
}

// ---- table pieces for the causal-inference article ----
const tbl = (x, y, w, h, cols, headH) => ({ type: 'table', x, y, w, h, headH, cols });
const lab = (x, y, text, anchor = 'start') => ({ x, y, text, anchor, cls: 'dg-nl' });

// ---- time-series windows ----
function windows() {
  const xs = (i) => 28 + 44 * i, nodes = [], rows = [];
  for (let i = 0; i < 7; i++) nodes.push({ id: 's' + i, x: xs(i), y: 125, r: 19, cls: 'dg-sm', label: 'y(' + (i + 1) + ')', kind: 'c4' });
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) nodes.push({ id: 'r' + r + c, x: [440, 484, 528, 590][c], y: 62 + 42 * r, r: 19, cls: 'dg-sm', label: 'y(' + (r + c + 1) + ')', kind: 'hidden' });
  nodes.push({ id: 'win', x: 0, y: 125, shape: 'box', w: 176, h: 54, label: '', kind: 'dash' });
  const frames = [0, 1, 2, 3].map((i) => {
    const o = { win: { x: xs(i) + 66 } };
    for (let r = 0; r <= i; r++) for (let c = 0; c < 4; c++) o['r' + r + c] = { kind: c === 3 ? 'c1' : 'c4' };
    return { nodes: o, caption: 'y(' + (i + 1) + '), y(' + (i + 2) + '), y(' + (i + 3) + ') → label y(' + (i + 4) + ')' };
  });
  return { nodes, frames };
}

export const skipped = [
  { id: 129, reason: 'decision tree with embedded data tables, diamond decision nodes and elbow connectors; too bespoke to rebuild faithfully' },
  { id: 130, reason: 'same image file as id 129 (the eTree with tables); skipped for the same reason' },
  { id: 131, reason: 'deeper variant of the table-in-tree decision diagram; too bespoke' },
  { id: 193, reason: 'FrozenLake game screenshot (pixel art), not a conceptual figure' },
];

const circ = (id, x, y, label, kind, r = 28) => ({ id, x, y, r, label, kind });
const labelFor = (t) => t;

export const specs = [
  // ── Uninformed random decisions: x, z, y on a line ──
  { old: [127], spec: { type: 'points', w: 640, h: 100, label: 'A number line with three marked points: x, then z, then y further to the right.',
    lines: [{ x1: 8, y1: 30, x2: 630, y2: 30, arrow: true, bold: true }, ...[186, 295, 493].map((x) => ({ x1: x, y1: 10, x2: x, y2: 50, bold: true, arrow: false }))],
    notes: [{ x: 186, y: 76, text: '*x*', cls: 'dg-math' }, { x: 295, y: 76, text: '*z*', cls: 'dg-math' }, { x: 493, y: 76, text: '*y*', cls: 'dg-math' }] } },

  // ── eForest: three trees, bold path to the leaf each sample lands in ──
  { old: [132], spec: (() => {
    const nodes = [{ id: 'x', x: 320, y: 22, shape: 'box', w: 44, h: 34, label: '*x*', kind: 'solid' }], edges = [];
    const trees = [
      { root: '*X*_1 ≤ 4?', l: '*X*_2 ≥ 3?', r: '*X*_4 = B?', hiLeaf: 1 },
      { root: '*X*_1 ≥ 2?', l: '*X*_3 = 0?', r: '*X*_4 = A?', hiLeaf: 0 },
      { root: '*X*_4 = C?', l: '*X*_2 > 1?', r: '*X*_3 = 0?', hiLeaf: 0 },
    ];
    trees.forEach((t, ti) => {
      const lx = (j) => 34 + (ti * 4 + j) * 52 + 26 - 26 + 0;
      const x = (j) => 34 + (ti * 4 + j) * 52;
      const ml = (x(0) + x(1)) / 2, mr = (x(2) + x(3)) / 2, rx = (ml + mr) / 2;
      nodes.push({ id: 'r' + ti, x: rx, y: 100, shape: 'box', w: 80, h: 34, label: t.root }, { id: 'a' + ti, x: ml, y: 190, shape: 'box', w: 80, h: 34, label: t.l }, { id: 'b' + ti, x: mr, y: 190, shape: 'box', w: 80, h: 34, label: t.r });
      edges.push({ from: 'x', to: 'r' + ti, arrow: false, hi: true }, { from: 'r' + ti, to: 'a' + ti, arrow: false, hi: true }, { from: 'r' + ti, to: 'b' + ti, arrow: false });
      for (let j = 0; j < 4; j++) {
        const id = 'l' + ti + j, par = j < 2 ? 'a' + ti : 'b' + ti;
        nodes.push({ id, x: x(j), y: 275, shape: 'box', w: 34, h: 30, label: String(j + 1), kind: j === t.hiLeaf ? 'c2' : 'plain' });
        edges.push({ from: par, to: id, arrow: false, hi: j === t.hiLeaf && par === 'a' + ti });
      }
    });
    return { type: 'graph', w: 640, h: 300, nodes, edges, label: 'An eForest of three decision trees. A sample x enters each tree, answers the questions along the bold path and lands in one numbered leaf: leaf 2 in the first tree, leaf 1 in the second and leaf 1 in the third.' };
  })() },

  // ── travelling salesman: original, some tour, better tour ──
  { old: [160], spec: (() => {
    const base = { A: [40, 33], B: [177, 73], D: [83, 100], C: [124, 125] };
    const offs = [13, 270 - 337 * 0.8 + 337 * 0.8 - 270 + 0, 0];
    const panels = [{ dx: 13 }, { dx: -4 }, { dx: -19 }];
    const baseX = [0, 337, 630].map((v) => v * 0.8 - 40 * 0.8);
    const pts = [], lines = [], notes = [];
    const lab = { A: [-14, -10], B: [16, -2], D: [-16, -2], C: [12, 16] };
    const tours = [null, ['A', 'B', 'D', 'C'], ['A', 'D', 'C', 'B']];
    const names = ['Original problem', 'Some tour', 'Better tour'];
    const cx = [100, 320, 540];
    tours.forEach((tour, pi) => {
      const ox = cx[pi] - 107 + 0, P = {};
      for (const k in base) { P[k] = [S(ox + base[k][0] * 0.8 + 14), S(base[k][1] * 0.8 + 10)]; }
      if (tour) for (let i = 0; i < 3; i++) lines.push({ x1: P[tour[i]][0], y1: P[tour[i]][1], x2: P[tour[i + 1]][0], y2: P[tour[i + 1]][1], bold: true, kind: 'c4', arrow: false });
      for (const k in base) pts.push({ x: P[k][0], y: P[k][1], label: k, labelAt: lab[k], r: 6, kind: 'c4' });
      notes.push({ x: cx[pi], y: 156, text: names[pi], cls: 'dg-big' });
      if (tour) notes.push({ x: cx[pi], y: 184, text: tour.join(' → ') });
    });
    return { type: 'points', w: 640, h: 200, lines, points: pts, notes, label: 'Four points A, B, C and D. Left: the original problem. Middle: some tour, A to B to D to C. Right: a better tour, A to D to C to B.' };
  })() },

  // ── convex hull: rubber band, release, snap ──
  { old: [166], spec: { type: 'points', w: 640, h: 292, label: 'Pins on a board with a rubber band stretched loosely around them. Released, the band snaps tight into the convex hull: a polygon through the outermost pins, with two pins left inside.',
    shapes: [{ type: 'ellipse', cx: 163, cy: 118, rx: 147, ry: 102, kind: 'c1', bold: true },
      { type: 'poly', pts: [[469, 78], [552, 44], [610, 96], [568, 178], [458, 146]], kind: 'c1', bold: true },
      { type: 'line', x1: 112, y1: 250, x2: 112, y2: 218, arrow: true, kind: 'c1' },
      { type: 'line', x1: 338, y1: 124, x2: 422, y2: 124, arrow: true, bold: true }],
    points: [[86, 80], [166, 48], [124, 110], [166, 122], [226, 100], [74, 144], [181, 182], [469, 78], [552, 44], [610, 96], [568, 178], [458, 146], [510, 106], [551, 118]].map(([x, y]) => ({ x, y, pin: true, kind: 'c1' })),
    notes: [{ x: 380, y: 100, text: 'release' }, { x: 112, y: 270, text: 'rubber band', cls: 'dg-cap' }, { x: 495, y: 20, text: '*snap*', cls: 'dg-cap' }] } },

  // ── forecasting: past, present, future ──
  { old: [207], spec: { type: 'points', w: 640, h: 480, label: 'A time series line that rises and falls up to the present, marked by a dashed vertical line. To the right three possible futures branch out with question marks: up, slightly up and down. The past is used for training, the future is to be predicted.',
    shapes: [{ type: 'path', d: 'M10 56 L10 392 L636 392', bold: true },
      { type: 'path', d: 'M10 304 L80 254 L138 310 L230 100 L362 156 L432 118', bold: true, kind: 'c4' },
      { type: 'line', x1: 432, y1: 46, x2: 432, y2: 392, dash: true, bold: true },
      { type: 'line', x1: 432, y1: 118, x2: 574, y2: 20, kind: 'c3', bold: true },
      { type: 'line', x1: 432, y1: 118, x2: 574, y2: 97, kind: 'hi', bold: true },
      { type: 'line', x1: 432, y1: 118, x2: 574, y2: 226, kind: 'c1', bold: true }],
    notes: [{ x: 590, y: 18, text: '?', cls: 'dg-cap' }, { x: 590, y: 95, text: '?', cls: 'dg-cap' }, { x: 590, y: 226, text: '?', cls: 'dg-cap' },
      { x: 212, y: 424, text: 'Past', cls: 'dg-cap' }, { x: 212, y: 456, text: 'used for training' }, { x: 432, y: 411, text: 'Present' },
      { x: 560, y: 424, text: 'Future', cls: 'dg-cap' }, { x: 560, y: 456, text: 'to be predicted' }] } },

  // ── known past vs unknown future ──
  { old: [208], spec: { type: 'graph', w: 640, h: 180, label: 'A divider splits seven observations: the known past y(1) to y(4), used for training, and the unknown future y(5) to y(7), to be predicted.',
    nodes: [circ('a1', 36, 118, 'y(1)', 'c4'), circ('a2', 116, 118, 'y(2)', 'c4'), circ('a3', 196, 118, 'y(3)', 'c4'), circ('a4', 276, 118, 'y(4)', 'c4'), circ('b1', 416, 118, 'y(5)', 'c1'), circ('b2', 506, 118, 'y(6)', 'c1'), circ('b3', 596, 118, 'y(7)', 'c1')],
    edges: [], shapes: [{ type: 'line', x1: 356, y1: 20, x2: 356, y2: 176, bold: true }],
    labels: [{ x: 164, y: 18, text: 'Known past', cls: 'dg-cap', anchor: 'middle' }, { x: 164, y: 44, text: 'used for training' }, { x: 510, y: 18, text: 'Unknown future', cls: 'dg-cap' }, { x: 510, y: 44, text: 'to be predicted' }].map((l) => ({ cls: 'dg-free', ...l })) } },

  // ── sliding window -> feature/label table, animated ──
  { old: [209], animated: true, spec: { type: 'graph', w: 640, h: 250, step: 2.4, label: 'A window of four values slides over the time series y(1) to y(7). Each position adds one row: the first three values are the features and the fourth is the label, giving rows y(1) y(2) y(3) to y(4), then y(2) y(3) y(4) to y(5), and so on.',
    ...windows(), edges: [], shapes: [{ type: 'line', x1: 336, y1: 125, x2: 404, y2: 125, arrow: true, bold: true }],
    labels: [{ x: 148, y: 18, text: 'Time series', cls: 'dg-cap' }, { x: 484, y: 18, text: 'Features', cls: 'dg-cap' }, { x: 590, y: 18, text: 'Labels', cls: 'dg-cap' }] } },

  // ── window of features predicts the next value ──
  { old: [212], spec: { type: 'graph', w: 520, h: 196, label: 'Five values in a row. The first three, inside a dashed window, are used to predict the fourth.',
    nodes: [0, 1, 2, 3, 4].map((i) => ({ id: 'c' + i, x: 52 + 104 * i, y: 128, r: 44, kind: i < 3 ? 'c4' : 'c1', label: '' })),
    edges: [], shapes: [{ type: 'rect', x: 6, y: 74, w: 306, h: 108, dash: true, bold: true, r: 22 }, { type: 'path', d: 'M156 74 L156 36 Q156 18 174 18 L346 18 Q364 18 364 36 L364 80', arrow: true, bold: true }] } },
  { old: [213], spec: { type: 'graph', w: 520, h: 196, label: 'The window moves one step: the second and third values and the fourth, inside a dashed window, are used to predict the fifth.',
    nodes: [0, 1, 2, 3, 4].map((i) => ({ id: 'c' + i, x: 52 + 104 * i, y: 128, r: 44, kind: i < 3 ? 'c4' : 'c1', label: '' })),
    edges: [], shapes: [{ type: 'rect', x: 106, y: 74, w: 310, h: 108, dash: true, bold: true, r: 22 }, { type: 'path', d: 'M260 74 L260 36 Q260 18 278 18 L450 18 Q468 18 468 36 L468 80', arrow: true, bold: true }] } },

  // ── 2-opt untangle ──
  { old: [221], spec: (() => {
    const L = [[64, 20], [242, 42], [94, 127], [227, 171]], R = [[430, 22], [607, 44], [459, 128], [592, 172]];
    const stubL = [[[4, 8], L[0]], [[242, 42], [270, 4]], [[24, 136], L[2]], [[227, 171], [239, 206]]];
    const stubR = [[[374, 8], R[0]], [[607, 44], [628, 4]], [[390, 138], R[2]], [[592, 172], [604, 208]]];
    const ln = (a, b, kind) => ({ x1: a[0], y1: a[1], x2: b[0], y2: b[1], bold: !!kind, kind, arrow: false });
    return { type: 'points', w: 640, h: 214, label: 'Four points with edges that stick out of them. On the left, two edges cross. After untangling, on the right, the same four points are connected by two edges that no longer cross.',
      lines: [...stubL, ...stubR].map(([a, b]) => ln(a, b)).concat([ln(L[0], L[3], 'c1'), ln(L[1], L[2], 'c1'), ln(R[0], R[1], 'c3'), ln(R[2], R[3], 'c3'), { x1: 286, y1: 92, x2: 358, y2: 92, arrow: true, bold: true }]),
      points: [...L, ...R].map(([x, y]) => ({ x, y, r: 8, kind: 'c4' })), notes: [{ x: 316, y: 68, text: 'untangle' }] };
  })() },

  // ── causal inference: x -> ? -> y ──
  { old: [224], spec: { type: 'graph', w: 400, h: 120, label: 'A circle x, an arrow labelled with a question mark, and a circle y: how does x influence y?',
    nodes: [{ id: 'x', x: 44, y: 70, r: 40, label: '', kind: 'c4' }, { id: 'y', x: 356, y: 70, r: 40, label: '', kind: 'c3' }],
    edges: [{ from: 'x', to: 'y' }], labels: [{ x: 44, y: 70, text: '*x*', cls: 'dg-math' }, { x: 356, y: 70, text: '*y*', cls: 'dg-math' }, { x: 200, y: 44, text: '?', cls: 'dg-math' }] } },

  // ── T-learner: tables -> model ──
  { old: [227], spec: { type: 'graph', w: 640, h: 296, label: 'A table with columns X, T and Y, where T holds the treatment values 1, 0, 1, 1, 0, is used for training a model.',
    nodes: [{ id: 'm', x: 538, y: 149, shape: 'box', w: 184, h: 78, label: 'Model' }], edges: [],
    shapes: [tbl(12, 6, 214, 282, [{ w: 108, head: '*X*', mid: '…' }, { w: 58, head: '*T*', rows: ['1', '0', '1', '1', '0'] }, { w: 48, head: '*Y*', mid: '…' }], 58), { type: 'line', x1: 264, y1: 152, x2: 412, y2: 152, arrow: true, bold: true }],
    labels: [{ x: 338, y: 128, text: 'training' }] } },
  { old: [228], spec: { type: 'graph', w: 540, h: 204, label: 'Treatment effects equal the model applied to a table with T set to 1 for every row, minus the model applied to the same table with T set to 0 for every row.',
    nodes: [], edges: [],
    shapes: [tbl(204, 6, 110, 190, [{ w: 70, head: '*X*', mid: '…' }, { w: 40, head: '*T*', rows: ['1', '1', '1', '1', '1'] }], 44), tbl(408, 6, 110, 190, [{ w: 70, head: '*X*', mid: '…' }, { w: 40, head: '*T*', rows: ['0', '0', '0', '0', '0'] }], 44)],
    labels: [{ x: 62, y: 101, text: ['Treatment', 'Effects'], anchor: 'middle', cls: 'dg-nl' }, lab(130, 101, '=', 'middle'), lab(148, 101, 'Model('), lab(322, 101, ')', 'middle'), lab(338, 101, '− Model('), lab(526, 101, ')', 'middle')] } },
  { old: [229], spec: { type: 'graph', w: 640, h: 432, label: 'Two tables, each with columns X, T and Y. One holds only rows with T equal to 1 and is used to train Model 1; the other holds only rows with T equal to 0 and is used to train Model 0.',
    nodes: [{ id: 'm1', x: 537, y: 110, shape: 'box', w: 182, h: 72, label: 'Model 1' }, { id: 'm0', x: 537, y: 353, shape: 'box', w: 182, h: 72, label: 'Model 0' }], edges: [],
    shapes: [tbl(12, 12, 234, 192, [{ w: 108, head: '*X*', mid: '…' }, { w: 60, head: '*T*', rows: ['1', '1', '1'] }, { w: 66, head: '*Y*', mid: '…' }], 58), tbl(12, 274, 234, 152, [{ w: 108, head: '*X*', mid: '…' }, { w: 60, head: '*T*', rows: ['0', '0'] }, { w: 66, head: '*Y*', mid: '…' }], 58),
      { type: 'line', x1: 272, y1: 110, x2: 416, y2: 110, arrow: true, bold: true }, { type: 'line', x1: 276, y1: 350, x2: 420, y2: 350, arrow: true, bold: true }],
    labels: [{ x: 344, y: 90, text: 'train' }, { x: 348, y: 330, text: 'train' }] } },
  { old: [230], spec: { type: 'graph', w: 500, h: 218, label: 'Treatment effects equal Model 1 applied to a table of the X columns, minus Model 0 applied to the same X columns.',
    nodes: [], edges: [],
    shapes: [tbl(212, 6, 78, 206, [{ w: 78, head: '*X*', mid: '…' }], 48), tbl(398, 6, 78, 206, [{ w: 78, head: '*X*', mid: '…' }], 48)],
    labels: [{ x: 62, y: 109, text: ['Treatment', 'Effects'], anchor: 'middle', cls: 'dg-nl' }, lab(130, 109, '=', 'middle'), lab(148, 109, 'Model_1('), lab(298, 109, ')', 'middle'), lab(314, 109, '− Model_0('), lab(484, 109, ')', 'middle')] } },

  // ── randomised matrix check ──
  { old: [235], spec: { ...matrix(false), label: 'Checking whether A times B equals C with a randomised algorithm. If the real answer is True the algorithm says True with probability 1 and False with 0. If the real answer is False it says True with probability at most 0.5 and False with probability at least 0.5.' } },
  { old: [236], spec: { ...matrix(true), label: 'The same table for the boosted algorithm that repeats the check k times. If the real answer is True it still says True with probability 1. If the real answer is False it says True with probability at most 0.5 to the power k and False with probability at least 1 minus 0.5 to the power k.' } },

  // ── closest pair ──
  { old: [248], spec: scatter(P248, PAIR248, { label: 'A cloud of eighteen points; the closest pair, two points near the middle, is highlighted.' }) },
  { old: [249], animated: true, spec: exhaustive() },
  { old: [250], spec: scatter(P248, PAIR248, { label: 'The same points split by a dashed vertical line into a left and right half. Both points of the closest pair lie in the left half.', shapes: [{ type: 'line', x1: 363, y1: 18, x2: 363, y2: 363, dash: true }] }) },
  { old: [251], spec: tube({ label: 'Seven points with a dashed vertical dividing line in the middle. A band of width d on each side of it is marked by two outer dashed lines.' }) },
  { old: [252], spec: tube({ note: true, hiPoint: true, label: 'The same strip, now with two horizontal dashed lines a distance d apart. Within the right half, only one point lies inside this window and is interesting.' }) },
  { old: [253], spec: tube({ band: true, hiPoint: true, label: 'The same strip with a d by d square marked on the right side of the dividing line. It contains just one point.' }) },
  { old: [254], spec: { type: 'points', w: 313, h: 322, label: 'A square of side d with a point in each of its four corners: at most four points fit into such a square.',
    shapes: [{ type: 'rect', x: 19, y: 58, w: 249, h: 247, kind: 'soft', sharp: true },
      { type: 'line', x1: 21, y1: 28, x2: 270, y2: 28, both: true, kind: 'c4' }, { type: 'line', x1: 294, y1: 60, x2: 294, y2: 304, both: true, kind: 'c4' },
      { type: 'text', x: 145, y: 28, text: '*d*', cls: 'dg-math dg-halo' }, { type: 'text', x: 294, y: 181, text: '*d*', cls: 'dg-math dg-halo' }],
    points: [[19, 58], [268, 58], [19, 304], [268, 304]].map(([x, y]) => ({ x, y, r: 9, kind: 'solid' })) } },
];
