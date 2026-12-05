// Batch b1: conceptual figures rebuilt with the shared kit (type 'stage' = free-form layers + optional frames).
const TASK = { w: 70, h: 34 };
// straight arrow between two box-like things {x,y,hw,hh}
const link = (a, b, ga = 3, gb = 4) => {
  const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), ux = dx / d, uy = dy / d;
  const t = (n, g) => Math.min(ux ? (n.hw + g) / Math.abs(ux) : Infinity, uy ? (n.hh + g) / Math.abs(uy) : Infinity);
  const p = [a.x + ux * t(a, ga), a.y + uy * t(a, ga)], q = [b.x - ux * t(b, gb), b.y - uy * t(b, gb)];
  return { pts: [p, q], arrow: true };
};

export const skipped = [
  { id: 74, reason: 'decorative hand-drawn sun illustration (no data or structure to rebuild)' },
  { id: 193, reason: 'animated game screenshot (FrozenLake environment render)' },
  { id: 413, reason: 'a formula (M_p(x) with five labelled branches); belongs in KaTeX/HTML, SVG has no math typesetting' },
];

// ---- Sequential / parallel / concurrent ----
function tasks() {
  const cx = [115, 235, 355, 475], T = (x, y) => ({ x, y, hw: 35, hh: 17 });
  const boxes = [], paths = [], notes = [], panels = [];
  const task = (x, y) => boxes.push({ x, y, ...TASK, label: 'Task' });
  const panel = (top, h, title) => { panels.push({ x: 295, y: top + h / 2, w: 586, h }); notes.push({ x: 295, y: top + 20, text: title, cls: 'dg-big' }); };
  const row = (y, prev) => { cx.forEach((x) => task(x, y)); cx.slice(0, 3).forEach((x, i) => paths.push(link(T(x, y), T(cx[i + 1], y)))); paths.push({ pts: [[cx[3] + 39, y], [cx[3] + 98, y]], arrow: true }); if (!prev) paths.push({ pts: [[14, y], [cx[0] - 39, y]], arrow: true }); };
  panel(4, 172, 'Sequential'); row(66); row(142, true); paths.push(link(T(cx[3], 66), T(cx[0], 142)));
  panel(192, 140, 'Parallel'); row(254); row(302);
  panel(348, 200, 'Concurrent');
  const yT = 434, yB = 514, P = { 1: T(cx[0], yT), 2: T(cx[0], yB), 3: T(cx[1], yT), 4: T(cx[1], yB), 5: T(cx[2], yT), 6: T(cx[2], yB), 7: T(cx[3], yB), 8: T(cx[3], yT) };
  Object.values(P).forEach((p) => task(p.x, p.y));
  paths.push({ pts: [[14, yT], [cx[0] - 39, yT]], arrow: true });
  [[1, 2], [2, 3], [3, 5], [3, 4], [5, 6], [4, 6], [6, 7], [6, 3], [7, 8]].forEach(([a, b]) => paths.push(link(P[a], P[b])));
  paths.push({ pts: [[cx[3] + 39, yT], [cx[3] + 98, yT]], arrow: true });
  return { boxes, paths, notes, panels };
}

// ---- sliding window convolution (11 steps) ----
function slidingWindow() {
  const data = [16, 0, 0, 0, 0, 4, 8, 0, 0, 0], res = [16, 8, 4, 0, 0, 4, 10, 5, 2, 0], X = (i) => 240 + 42 * i;
  const frames = Array.from({ length: 11 }, (_, f) => {
    const k = Math.max(f - 1, 0);
    return {
      boxes: [
        ...['0.25', '0.5', '1'].map((t, j) => ({ x: X(k) - 84 + 42 * j, y: 30, w: 38, h: 34, kind: 'c2', label: t, tcls: 'dg-t' })),
        ...res.map((v, i) => ({ x: X(i), y: 170, w: 38, h: 34, kind: i === f - 1 ? 'hi' : 'c3', label: i < f ? String(v) : null })),
      ],
    };
  });
  return {
    type: 'stage', w: 640, h: 205, step: 1.4, frames,
    boxes: data.map((v, i) => ({ x: X(i), y: 100, w: 38, h: 34, kind: 'c4', label: String(v) })),
    notes: [{ x: 0, y: 30, text: 'Sliding window', anchor: 'start' }, { x: 0, y: 100, text: 'Data', anchor: 'start' }, { x: 0, y: 170, text: 'Result', anchor: 'start' }],
  };
}

// ---- decision tree that splits a table into bins ----
function binTree() {
  const hd = ['*X*_1', '*X*_2', '*X*_3', '*X*_4'], cw = 33, rh = 26;
  const tbl = (x, top, rows, kind) => ({ x, y: top + ((rows.length + 1) * rh) / 2, colW: cw, rowH: rh, head: hd, rows, kind });
  const dec = (x, y, t) => ({ x, y, w: 92, h: 34, label: t, kind: 'plain' });
  const bins = [[68, [[1.7, 4.3, 0, 'A'], [2.2, 3.6, 1, 'B']]], [214, [[3.5, 2.6, 0, 'C']]], [424, []], [572, [[4.1, 1.9, 1, 'A']]]];
  const D1 = [320, 215], D2 = [141, 315], D3 = [498, 315], by = 400;
  const elbow = (x1, y1, x2, y2) => ({ d: 'M' + x1 + ' ' + y1 + ' H' + x2 + ' V' + y2, arrow: true });
  return {
    type: 'stage', w: 640, h: 515,
    tables: [tbl(320, 8, [[1.7, 4.3, 0, 'A'], [2.2, 3.6, 1, 'B'], [3.5, 2.6, 0, 'C'], [4.1, 1.9, 1, 'A']]), ...bins.map(([x, r]) => tbl(x, by, r))],
    boxes: [dec(...D1, '*X*_1 ≤ 4?'), dec(...D2, '*X*_2 ≥ 3?'), dec(...D3, '*X*_4 = B?')],
    paths: [{ pts: [[320, 141], [320, 194]], arrow: true }, elbow(274, 215, 141, 298), elbow(366, 215, 498, 298), elbow(95, 315, 68, by - 4), elbow(187, 315, 214, by - 4), elbow(452, 315, 424, by - 4), elbow(544, 315, 572, by - 4)],
    notes: [{ x: 205, y: 203, text: 'Yes', cls: 'dg-el' }, { x: 435, y: 203, text: 'No', cls: 'dg-el' },
      { x: 80, y: 303, text: 'Yes', cls: 'dg-el' }, { x: 203, y: 303, text: 'No', cls: 'dg-el' }, { x: 437, y: 303, text: 'Yes', cls: 'dg-el' }, { x: 558, y: 303, text: 'No', cls: 'dg-el' },
      { x: 424, y: by + 45, text: '(empty)' },
      ...bins.map(([x], i) => ({ x, y: 500, text: 'Bin ' + (i + 1), cls: 'dg-big' }))],
  };
}

// ---- counting sort with animated bins ----
function countingSort() {
  const vals = [5, 3, 3, 5, 4, 1], SX = (i) => 60 + 96 * i, BX = (i) => 108 + 96 * i, BY = 262;
  const counts = [[0, 0, 0, 0, 0]], hit = [-1];
  vals.forEach((v) => { const c = counts.at(-1).slice(); c[v - 1]++; counts.push(c); hit.push(v - 1); });
  const caps = ['Start with empty bins', ...vals.map((v) => 'Take ' + v + ' and drop it into bin ' + v)];
  const frames = counts.map((c, f) => ({
    caption: caps[f],
    paths: f ? [{ pts: [[SX(f - 1), 6], [SX(f - 1), 40]], arrow: true }] : [],
    dots: c.flatMap((n, b) => Array.from({ length: n }, (_, j) => ({ x: BX(b) + (j - (n - 1) / 2) * 18, y: BY - 12, r: 7, kind: b === hit[f] && j === n - 1 ? 'hi' : 'c4' }))),
  }));
  return {
    type: 'stage', w: 600, h: 335, step: 2, frames,
    boxes: vals.map((v, i) => ({ x: SX(i), y: 75, w: 60, h: 60, kind: 'c4', label: String(v), tcls: 'dg-num' })),
    paths: [0, 1, 2, 3, 4].map((b) => ({ d: 'M' + (BX(b) - 36) + ' 200 V' + BY + ' H' + (BX(b) + 36) + ' V200' })),
    notes: [0, 1, 2, 3, 4].map((b) => ({ x: BX(b), y: 292, text: String(b + 1) })),
  };
}

const card = (x, y, n, red) => ({ x, y, w: 58, h: 76, label: String(n), kind: red ? 'c1' : 'c3', tcls: 'dg-num' });
const person = (y, k) => [
  { d: 'M25 ' + (y - 8) + ' a9 9 0 1 0 18 0 a9 9 0 1 0 -18 0', kind: k, bold: true },
  { d: 'M12 ' + (y + 17) + ' Q12 ' + (y + 5) + ' 34 ' + (y + 5) + ' Q56 ' + (y + 5) + ' 56 ' + (y + 17) + ' Z', kind: k, bold: true },
  { pts: [[68, y], [118, y]], arrow: true },
];

export const specs = [
  { old: [5], spec: { type: 'stage', w: 590, h: 554, label: 'Three ways to run eight tasks. Sequential: one row of four tasks, then the second row, strictly one after another. Parallel: two rows of four tasks run side by side. Concurrent: tasks are interleaved, branching and joining in a tangled order.', ...tasks() } },

  { old: [17], spec: { type: 'stage', w: 630, h: 150, label: 'Points of view: prior knowledge is everything (stubborn), the truth is somewhere in between (Bayesian), observed data is everything (frequentist).',
    boxes: [[95, ['Prior knowledge', 'is everything'], 'c4'], [315, ['The truth is', 'somewhere in', 'between'], 'c3'], [535, ['Observed data is', 'everything'], 'c2']].map(([x, l, k]) => ({ x, y: 55, w: 190, h: 90, label: l, kind: k })),
    paths: [{ pts: [[190, 55], [220, 55]] }, { pts: [[410, 55], [440, 55]] }],
    notes: [{ x: 95, y: 130, text: 'Stubborn' }, { x: 315, y: 130, text: 'Bayesian' }, { x: 535, y: 130, text: 'Frequentist' }] } },

  { old: [29], animated: true, spec: { label: 'Sliding window of weights 0.25, 0.5, 1 moves over the data 16, 0, 0, 0, 0, 4, 8, 0, 0, 0 one cell at a time; each step fills one more cell of the result, ending with 16, 8, 4, 0, 0, 4, 10, 5, 2, 0.', ...slidingWindow() } },

  { old: [81], spec: { type: 'stage', w: 550, h: 120, label: 'Two Buy buttons facing each other, separated by VS.',
    boxes: [{ x: 65, y: 60, w: 110, h: 56, label: 'Buy', kind: 'c4' }, { x: 485, y: 60, w: 110, h: 56, label: 'Buy', kind: 'c1' }], notes: [{ x: 275, y: 62, text: 'VS', cls: 'dg-vs-sf' }] } },

  { old: [130], spec: { label: 'A table with columns X1 to X4 goes through a decision tree. If X1 is at most 4: if X2 is at least 3 it lands in bin 1 (rows 1.7, 4.3, 0, A and 2.2, 3.6, 1, B), otherwise in bin 2 (3.5, 2.6, 0, C). Otherwise: if X4 equals B it lands in bin 3 (empty), else in bin 4 (4.1, 1.9, 1, A).', ...binTree() } },

  { old: [207], spec: { type: 'stage', w: 620, h: 460, label: 'A time series with a blue line for the past, used for training. At the present, a dashed line separates it from the future, where three possible continuations (up, flat, down) are marked with question marks and are to be predicted.',
    paths: [{ pts: [[10, 55], [10, 380]], arrow: true }, { pts: [[10, 380], [612, 380]], arrow: true }, { pts: [[10, 295], [77, 246], [135, 301], [222, 97], [352, 151], [418, 114]], bold: true, kind: 'c4' },
      { pts: [[418, 114], [559, 21]], bold: true, kind: 'c3' }, { pts: [[418, 114], [559, 94]], bold: true, kind: 'c2' }, { pts: [[418, 114], [559, 218]], bold: true, kind: 'c1' }, { pts: [[418, 40], [418, 372]], dash: true, arrow: false }],
    notes: [{ x: 575, y: 21, text: '?', cls: 'dg-big' }, { x: 575, y: 94, text: '?', cls: 'dg-big' }, { x: 575, y: 218, text: '?', cls: 'dg-big' },
      { x: 418, y: 400, text: 'Present' }, { x: 215, y: 415, text: 'Past', cls: 'dg-big' }, { x: 215, y: 440, text: 'used for training' }, { x: 520, y: 415, text: 'Future', cls: 'dg-big' }, { x: 520, y: 440, text: 'to be predicted' }] } },

  { old: [208], spec: { type: 'stage', w: 570, h: 150, label: 'Known past, used for training: y(1) to y(4). Unknown future, to be predicted: y(5) to y(7). A vertical line separates them.',
    circles: [...[40, 115, 190, 265].map((x, i) => ({ x, y: 100, r: 28, label: '*y*(' + (i + 1) + ')', kind: 'c4' })), ...[375, 450, 525].map((x, i) => ({ x, y: 100, r: 28, label: '*y*(' + (i + 5) + ')', kind: 'c1' }))],
    paths: [{ pts: [[318, 50], [318, 140]], bold: true, arrow: false }],
    notes: [{ x: 152, y: 14, text: 'Known past', cls: 'dg-big' }, { x: 152, y: 38, text: 'used for training' }, { x: 450, y: 14, text: 'Unknown future', cls: 'dg-big' }, { x: 450, y: 38, text: 'to be predicted' }] } },

  { old: [213], spec: { type: 'stage', w: 500, h: 175, label: 'Five circles in a row: three known (blue) and two to predict (red). A dashed window covers the second to fourth circle, and an arrow from the window points to the fifth circle.',
    circles: [50, 150, 250].map((x) => ({ x, y: 125, r: 36, kind: 'c4' })).concat([350, 450].map((x) => ({ x, y: 125, r: 36, kind: 'c1' }))),
    paths: [{ d: 'M108 79 H392 Q404 79 404 91 V159 Q404 171 392 171 H108 Q96 171 96 159 V91 Q96 79 108 79 Z', dash: true, arrow: false }, { d: 'M250 79 V44 Q250 30 264 30 H436 Q450 30 450 44 V82', arrow: true, bold: true }] } },

  { old: [290], spec: { type: 'stage', w: 330, h: 110, label: 'Three cards drawn in order: 6 and 8 (green), then 2 (red).',
    boxes: [{ x: 48, y: 55, w: 76, h: 96, label: '6', kind: 'c3', tcls: 'dg-num' }, { x: 165, y: 55, w: 76, h: 96, label: '8', kind: 'c3', tcls: 'dg-num' }, { x: 282, y: 55, w: 76, h: 96, label: '2', kind: 'c1', tcls: 'dg-num' }] } },

  { old: [291], spec: { type: 'stage', w: 620, h: 270, label: 'All six orders of the cards 1, 2, 3: 1-2-3, 1-3-2, 2-3-1 and 2-1, 3-1, 3-2 where the game stops early. Cards drawn before the final red card are green; the last one is red.',
    boxes: [
      [36, 45, 1], [106, 45, 2], [176, 45, 3, 1], [36, 135, 1], [106, 135, 3], [176, 135, 2, 1], [36, 225, 2], [106, 225, 1, 1],
      [376, 45, 2], [446, 45, 3], [516, 45, 1, 1], [376, 135, 3], [446, 135, 1, 1], [376, 225, 3], [446, 225, 2, 1],
    ].map(([x, y, n, r]) => card(x, y, n, r)) } },

  { old: [303], spec: { type: 'stage', w: 430, h: 345, label: 'Five points: two labelled blue, one labelled red, and two unlabelled (outlined).',
    circles: [{ x: 246, y: 52, r: 32, kind: 'plain' }, { x: 386, y: 34, r: 32, kind: 'c1' }, { x: 34, y: 202, r: 32, kind: 'c4' }, { x: 326, y: 219, r: 32, kind: 'plain' }, { x: 182, y: 298, r: 32, kind: 'c4' }] } },

  { old: [316], animated: true, spec: { label: 'Counting sort of 5, 3, 3, 5, 4, 1: each number is dropped into the bin with its value. Final bins: 1 has one item, 2 none, 3 two, 4 one, 5 two.', ...countingSort() } },

  { old: [380], spec: { type: 'stage', w: 620, h: 250, label: 'A stream a1 to a6 flows past from left to right. Each element a_i sends itself into a box with probability 1/i: 1/1, 1/2, 1/3, 1/4, 1/5, 1/6.',
    boxes: [{ x: 310, y: 24, w: 76, h: 36, label: 'Box', kind: 'c4' }, ...[69, 166, 262, 359, 455, 552].map((x, i) => ({ x, y: 222, w: 42, h: 38, label: '*a*_' + (i + 1), kind: 'c2' }))],
    paths: [
      { pts: [[4, 222], [44, 222]], arrow: true }, ...[69, 166, 262, 359, 455].map((x, i) => ({ pts: [[x + 24, 222], [[166, 262, 359, 455, 552][i] - 24, 222]], arrow: true })), { pts: [[578, 222], [618, 222]], arrow: true },
      { d: 'M69 202 Q69 24 266 24', arrow: true }, { d: 'M166 202 Q166 62 288 44', arrow: true }, { d: 'M262 202 C262 150 296 130 296 46', arrow: true },
      { d: 'M359 202 C359 150 324 130 324 46', arrow: true }, { d: 'M455 202 Q455 62 332 44', arrow: true }, { d: 'M552 202 Q552 24 354 24', arrow: true }],
    notes: [[46, 120, '1/1'], [146, 130, '1/2'], [242, 160, '1/3'], [380, 160, '1/4'], [478, 130, '1/5'], [592, 110, '1/6']].map(([x, y, t]) => ({ x, y, text: t, cls: 'dg-el' })) } },

  { old: [389], spec: { type: 'stage', w: 560, h: 215, label: 'One-hot encoding: three people each point to a row of cells. The first person has a 1 in the first cell, the second in the second cell, the third in the third cell, and 0 elsewhere, continuing with dots.',
    paths: [[35, 'c4'], [105, 'c3'], [175, 'c1']].flatMap(([y, k]) => person(y, k)),
    boxes: [[35, 'c4', 0], [105, 'c3', 1], [175, 'c1', 2]].flatMap(([y, k, one]) => Array.from({ length: 9 }, (_, i) => ({ x: 148 + 44 * i, y, w: 40, h: 36, kind: k, label: i === 8 ? '…' : i === one ? '1' : '0', tcls: 'dg-t' }))) } },

  { old: [417], spec: { type: 'stage', w: 640, h: 270, label: 'A scatter plot where one outlier far above the other points pulls the linear regression line up, away from the bulk of the points.',
    paths: [{ pts: [[6, 265], [553, 137]], bold: true, kind: 'c1' }, { pts: [[400, 38], [418, 30]], thin: true, arrow: true }],
    dots: [[61, 332], [70, 321], [86, 331], [112, 313], [165, 331], [170, 307], [205, 307], [238, 321], [250, 297], [311, 294], [311, 308], [357, 305], [372, 284], [419, 284], [448, 295], [461, 273], [502, 272], [522, 280], [537, 268], [569, 274], [657, 258], [669, 247], [685, 262], [701, 246], [718, 255]].map(([x, y]) => ({ x: Math.round(x * 0.72), y: Math.round(20 + y * 0.72), r: 4 })).concat([{ x: 427, y: 25, r: 6, kind: 'hi' }]),
    notes: [{ x: 250, y: 50, text: ['pulling up your linear', 'regression line since', 'the dawn of time'], anchor: 'start' }, { x: 490, y: 112, text: 'Linear regression', cls: 'dg-big', anchor: 'start' }] } },

  { old: [525], spec: { type: 'stage', w: 640, h: 255, label: 'A table named data with columns date, X1 and X2 is split by a temporal train-test split at split_date = 2000-01-01. Rows before it, 1988-07-31 and 1994-02-25, form train; the rows 2018-03-18, 2018-03-19 and 2022-12-24 form test.',
    tables: [
      { x: 180, y: 90, colWs: [92, 44, 44], head: ['date', '*X*_1', '*X*_2'], rows: [['1988-07-31', 12, 'a'], ['2022-12-24', '−1', 'd'], ['2018-03-18', 1, 'c'], ['2018-03-19', 123, 'a'], ['1994-02-25', '−7', 'b']] },
      { x: 450, y: 45, colWs: [92, 44, 44], head: ['date', '*X*_1', '*X*_2'], rows: [['1988-07-31', 12, 'a'], ['1994-02-25', '−7', 'b']] },
      { x: 450, y: 160, colWs: [92, 44, 44], head: ['date', '*X*_1', '*X*_2'], rows: [['2018-03-18', 1, 'c'], ['2018-03-19', 123, 'a'], ['2022-12-24', '−1', 'd']] }],
    paths: [{ pts: [[288, 100], [352, 100]], arrow: true }],
    notes: [{ x: 0, y: 90, text: 'data =', anchor: 'start', cls: 'dg-big' }, { x: 548, y: 45, text: '= train', anchor: 'start', cls: 'dg-big' }, { x: 548, y: 160, text: '= test', anchor: 'start', cls: 'dg-big' },
      { x: 322, y: 62, text: ['temporal', 'train-test', 'split'] }, { x: 0, y: 235, text: 'split_\u{200B}date = 2000-01-01', anchor: 'start', cls: 'dg-big' }] } },
];

// b1 worked from list positions instead of ids; these ids were converted properly by the other batches.
{ const drop = new Set([207, 208, 213, 290, 291, 303, 316, 380, 389, 417]); for (let i = specs.length - 1; i >= 0; i--) if (specs[i].old.some((id) => drop.has(id))) specs.splice(i, 1); }
