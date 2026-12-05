// Batch b6: figures for ids 2,3,20,36,37,38,39,42,58,61,72,73,75,76,96,97,104,106,126.
export const skipped = [
  { id: 71, reason: 'Wikipedia illustration of a spatula flipping a pancake stack; a picture, not a diagram' },
  { id: 85, reason: 'Joke drawing (a Buy button crossed out with a red "K.O."); no concept to rebuild' },
];

const hexBox = (id, x, y, label, kind) => ({ id, x, y, shape: 'box', w: 84, h: 34, label, kind });

// ---- Fibonacci call trees (ids 2, 3) ----
const fibNodes = [
  hexBox('f4', 320, 30, 'Fib(4)', 'solid'),
  hexBox('f2a', 125, 130, 'Fib(2)'), hexBox('f0a', 65, 230, 'Fib(0)'), hexBox('f1a', 190, 230, 'Fib(1)'),
  hexBox('f3', 450, 130, 'Fib(3)'), hexBox('f1b', 360, 230, 'Fib(1)'), hexBox('f2b', 525, 230, 'Fib(2)'),
];
const fibEdges = (extra = []) => [
  { from: 'f4', to: 'f2a', label: '1', labelOff: 12 }, { from: 'f2a', to: 'f0a', label: '2', labelOff: 12 }, { from: 'f2a', to: 'f1a', label: '3', labelOff: -12 },
  { from: 'f4', to: 'f3', label: '4', labelOff: -12 }, { from: 'f3', to: 'f1b', label: '5', labelOff: 12 }, { from: 'f3', to: 'f2b', label: '6', labelOff: -12 }, ...extra,
];

// ---- recommender matrices (ids 36, 37) ----
function matrix({ x0, y0, cw = 56, ch = 44, gap = 0, cols, rows, vals, unknownRow, unknownCol }) {
  const boxes = [], notes = [], px = cw + gap, py = ch + gap;
  cols.forEach((c, j) => boxes.push({ x: x0 + (j + 1) * px, y: y0, w: cw, h: ch, label: c, kind: 'soft', sharp: true }));
  rows.forEach((r, i) => {
    boxes.push({ x: x0, y: y0 + (i + 1) * py, w: cw, h: ch, label: r, kind: 'soft', sharp: true });
    cols.forEach((c, j) => {
      const unk = (unknownRow === r) || (unknownCol === c);
      const v = vals[i]?.[j];
      boxes.push({ x: x0 + (j + 1) * px, y: y0 + (i + 1) * py, w: cw, h: ch, label: v ?? '', kind: unk ? 'c1' : 'plain', sharp: true, tcls: 'dg-t' });
    });
  });
  return { boxes, notes };
}

// ---- pancake stacks (ids 72, 73, 75): circle with one bar per pancake, widest = 4 ----
function pancake(x, y, r, state, kind = 'plain', flipAt = 0) {
  const dots = [{ x, y, r, kind }], topCurves = [], step = r * 0.34;
  if (flipAt) { const dy = (flipAt - 2) * step, hw = Math.sqrt(r * r - dy * dy) - 3; topCurves.push({ pts: [[x - hw, y + dy], [x + hw, y + dy]], dash: true, thin: true, kind: 'c1' }); } // dotted line: where the spatula goes in
  state.forEach((s, i) => {
    const yy = y + (i - 1.5) * step, hw = (s / 4) * r * 0.72;
    topCurves.push({ pts: [[x - hw, yy], [x + hw, yy]], bold: true });
  });
  return { dots, topCurves };
}
function down(from, to, r1, r2, extra = {}) {
  const dx = to[0] - from[0], dy = to[1] - from[1], d = Math.hypot(dx, dy), ux = dx / d, uy = dy / d;
  return { pts: [[from[0] + ux * (r1 + 3), from[1] + uy * (r1 + 3)], [to[0] - ux * (r2 + 5), to[1] - uy * (r2 + 5)]], arrow: true, ...extra };
}
const merge = (...parts) => ({ dots: parts.flatMap((p) => p.dots || []), curves: parts.flatMap((p) => p.curves || []), topCurves: parts.flatMap((p) => p.topCurves || []), notes: parts.flatMap((p) => p.notes || []), boxes: parts.flatMap((p) => p.boxes || []) });
const flip = (st, k) => [...st.slice(0, k).reverse(), ...st.slice(k)];
const ST = [4, 2, 1, 3];

function pancakeTree(deep, lines = false) {
  const R = deep ? 34 : 40, W = 640, rx = deep ? 310 : 320, ry = deep ? 40 : 50, cy = deep ? 170 : 220, xs = deep ? [70, 230, 390, 550] : [80, 240, 400, 560];
  const parts = [pancake(rx, ry, R, ST)], lab = [];
  const pos = [[0.45, 0.45], [0.5, 0.5], [0.5, 0.5], [0.55, 0.5]];
  xs.forEach((x, k) => {
    parts.push(pancake(x, cy, R, flip(ST, k + 1), 'plain', lines ? k + 1 : 0), { curves: [down([rx, ry], [x, cy], R, R)] });
  });
  const offs = [[-48, -8], [-42, -4], [42, -4], [48, -8]], labels = ['Flip at 1', 'Flip at 2', 'Flip at 3', 'Flip at 4'];
  xs.forEach((x, k) => { // label beside its arrow on the outer side, never on the line; outer ones near the root, inner ones lower where the arrows have fanned out
    const dx = x - rx, dy = cy - ry, d = Math.hypot(dx, dy), s = x < rx ? -1 : 1, nx = s * dy / d, ny = -s * dx / d, u = k === 0 || k === 3 ? 0.36 : 0.64;
    lab.push({ x: rx + dx * u + nx * 14, y: ry + dy * u + ny * 14, text: labels[k], anchor: s < 0 ? 'end' : 'start', cls: 'dg-el dg-halo' });
  });
  return { parts, lab, xs, R, rx, ry, cy };
}
const SPEC_pt73 = (() => {
  const t = pancakeTree(false, true);
  return { type: 'scene', w: 640, h: 290, label: 'A pancake stack with sizes 4, 2, 1, 3 from top to bottom. Flipping at position 1, 2, 3 or 4 gives four new stacks: 4, 2, 1, 3; 2, 4, 1, 3; 1, 2, 4, 3; and 3, 1, 2, 4.', ...merge(...t.parts), notes: t.lab };
})();
const SPEC_pt75 = (() => {
  const t = pancakeTree(true), R = t.R, L = 40, AN = [-45, -15, 15, 45];
  const parts = [...t.parts], lab = [...t.lab];
  const dir = (deg) => [Math.sin(deg * Math.PI / 180), Math.cos(deg * Math.PI / 180)];
  // four evenly fanned child slots (flip at 1..4); the slots in "skip" are drawn as full arrows by the caller
  const fan = (x, y, skip = -1) => AN.map((a, i) => { if (i === skip) return null; const [ux, uy] = dir(a); return { pts: [[x + ux * (R + 4), y + uy * (R + 4)], [x + ux * (R + 4 + L), y + uy * (R + 4 + L)]], arrow: true }; }).filter(Boolean);
  t.xs.slice(0, 3).forEach((x) => parts.push({ curves: fan(x, t.cy) }));
  // child 4 expands: flip at 3 -> (2,1,3,4); then flip at 2 -> (1,2,3,4) = sorted
  const D = 150, step = (p, deg) => { const [ux, uy] = dir(deg); return [p[0] + ux * D, p[1] + uy * D]; };
  const c4 = [t.xs[3], t.cy], g = step(c4, 15), f = step(g, -15);
  const s1 = flip(flip(ST, 4), 3), s2 = flip(s1, 2);
  parts.push({ curves: fan(c4[0], c4[1], 2) }, pancake(g[0], g[1], R, s1), { curves: [down(c4, g, R, R)] }, { curves: fan(g[0], g[1], 1) }, pancake(f[0], f[1], R, s2, 'hi'), { curves: [down(g, f, R, R)] });
  const at = (p, q, u) => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u];
  lab.push({ x: at(c4, g, 0.68)[0] + 10, y: at(c4, g, 0.68)[1], text: 'Flip at 3', anchor: 'start', cls: 'dg-el dg-halo' }, { x: at(g, f, 0.68)[0] - 10, y: at(g, f, 0.68)[1], text: 'Flip at 2', anchor: 'end', cls: 'dg-el dg-halo' }, { x: f[0] - R - 14, y: f[1], text: 'Gotcha!', anchor: 'end', cls: 'dg-nl' });
  return { type: 'scene', w: 640, h: 505, label: 'The pancake search tree from the stack 4, 2, 1, 3. Each of the four flips gives a new stack, and each of those again has four flips. The path flip at 4, then flip at 3, then flip at 2 reaches the sorted stack 1, 2, 3, 4, marked Gotcha.', ...merge(...parts), notes: lab };
})();

// ---- plate diagrams (id 104) ----
const plate = (x, y, w, h, n, left) => [{ type: 'rect', x, y, w, h, r: 12 }, { type: 'text', x: left ? x + 10 : x + w - 10, y: y + h - 13, text: String(n), anchor: left ? 'start' : 'end', cls: 'dg-free' }];
const pn = (id, x, y, a, b, w = 104, kind = 'plain') => ({ id, x, y, shape: 'box', w, h: 52, label: [a, '~ ' + b], kind });
const SPEC_104 = {
  type: 'graph', w: 640, h: 640, label: 'Three PyMC model graphs. Pooled: slope and noise feed the observations (355 data points). Unpooled: one slope per group (8 groups) plus noise feed the observations. Hierarchical, or partially pooled: mu_slope and sigma_slope feed the per-group slopes, which together with noise feed the observations.',
  shapes: [
    ...plate(72, 158, 120, 92, 355), ...plate(330, 40, 124, 92, 8), ...plate(410, 168, 124, 92, 355),
    ...plate(130, 410, 124, 92, 8, true), ...plate(262, 520, 124, 92, 355),
    { type: 'text', x: 132, y: 16, text: 'Pooled', cls: 'dg-cap' }, { type: 'text', x: 480, y: 16, text: 'Unpooled', cls: 'dg-cap' }, { type: 'text', x: 320, y: 296, text: 'Hierarchical / partially pooled', cls: 'dg-cap' },
  ],
  nodes: [
    pn('p_s', 60, 80, 'slope', 'Normal'), pn('p_n', 200, 80, 'noise', 'Exponential', 120), pn('p_o', 132, 204, 'obs', 'Normal', 104, 'muted'),
    pn('u_s', 392, 86, 'slope', 'Normal'), pn('u_n', 540, 86, 'noise', 'Exponential', 120), pn('u_o', 472, 214, 'obs', 'Normal', 104, 'muted'),
    pn('h_m', 100, 350, 'mu_​slope', 'Normal', 120), pn('h_g', 262, 350, 'sigma_​slope', 'Exponential', 140), pn('h_s', 192, 456, 'slope', 'Normal'), pn('h_n', 470, 456, 'noise', 'Exponential', 120), pn('h_o', 324, 566, 'obs', 'Normal', 104, 'muted'),
  ],
  edges: [{ from: 'p_s', to: 'p_o' }, { from: 'p_n', to: 'p_o' }, { from: 'u_s', to: 'u_o' }, { from: 'u_n', to: 'u_o' }, { from: 'h_m', to: 'h_s' }, { from: 'h_g', to: 'h_s' }, { from: 'h_s', to: 'h_o' }, { from: 'h_n', to: 'h_o' }],
};

export const specs = [
  // ── fibonacci ──
  { old: [2], spec: { type: 'graph', w: 640, h: 390, label: 'Call tree of fibonacci(4), numbered in the order of execution: 1 to Fib(2), 2 and 3 to Fib(0) and Fib(1), 4 to Fib(3), 5 to Fib(1), 6 to the second Fib(2), 7 and 8 to its Fib(0) and Fib(1). The two Fib(2) subtrees are shaded because the same work is done twice.',
    shapes: [{ type: 'rect', x: 12, y: 98, w: 226, h: 168, kind: 'c1' }, { type: 'rect', x: 418, y: 198, w: 216, h: 168, kind: 'c1' }],
    nodes: [...fibNodes, hexBox('f0b', 465, 330, 'Fib(0)'), hexBox('f1c', 590, 330, 'Fib(1)')],
    edges: [...fibEdges(), { from: 'f2b', to: 'f0b', label: '7', labelOff: 12 }, { from: 'f2b', to: 'f1c', label: '8', labelOff: -12 }] } },
  { old: [3], spec: { type: 'graph', w: 640, h: 360, label: 'Call tree of fibonacci(4) with a cache: the second Fib(2) is not computed again; its value is read from the cache, shown as an arrow back to the first Fib(2) subtree.',
    shapes: [{ type: 'rect', x: 12, y: 98, w: 226, h: 168, kind: 'c1' }, { type: 'path', d: 'M525 252 L525 320 L125 320 L125 272', arrow: true }],
    nodes: fibNodes, edges: fibEdges() } },

  // ── Bayesian update ──
  { old: [20], spec: { type: 'graph', w: 600, h: 90, label: 'The Bayesian approach: the prior belief and the observed data are combined into the posterior belief.',
    nodes: [{ id: 'a', x: 80, y: 45, shape: 'box', w: 140, h: 50, label: 'Prior belief', kind: 'c4' }, { id: 'b', x: 300, y: 45, shape: 'box', w: 150, h: 50, label: 'Observed data', kind: 'plain' }, { id: 'c', x: 520, y: 45, shape: 'box', w: 150, h: 50, label: 'Posterior belief', kind: 'c3' }],
    edges: [{ from: 'a', to: 'b' }, { from: 'b', to: 'c' }] } },

  // ── recommender systems ──
  { old: [36], spec: { type: 'scene', cls: 'dg-uniform', w: 640, h: 320, label: 'A ratings matrix of users A to D by movies X, Y and Z. A has rated X with 5 and Z with 3; B rated Y 2 and Z 2; C rated X 5 and Y 1; D rated X 3. Many cells are empty. An arrow leads from the matrix to a collaborative recommender.',
    boxes: [...matrix({ x0: 80, y0: 50, cols: ['X', 'Y', 'Z'], rows: ['A', 'B', 'C', 'D'], vals: [[5, '', 3], ['', 2, 2], [5, 1, ''], [3, '', '']] }).boxes, { x: 500, y: 160, w: 170, h: 70, label: ['Collaborative', 'recommender'], kind: 'c1' }],
    curves: [{ pts: [[318, 160], [405, 160]], arrow: true }],
    notes: [{ x: 190, y: 14, text: 'Movies', cls: 'dg-cap' }, { x: 40, y: 160, text: 'Users', cls: 'dg-cap', rot: -90 }] } },
  { old: [37], spec: { type: 'scene', cls: 'dg-uniform', w: 640, h: 330, label: 'The same ratings matrix with a new movie W (an empty column) and a new user E (an empty row). Questions: what to recommend to the new user E, and who to show the new movie W to?',
    boxes: matrix({ x0: 80, y0: 50, cols: ['W', 'X', 'Y', 'Z'], rows: ['A', 'B', 'C', 'D', 'E'], vals: [['', 5, '', 3], ['', '', 2, 2], ['', 5, 1, ''], ['', 3, '', ''], []], unknownRow: 'E', unknownCol: 'W' }).boxes,
    notes: [{ x: 210, y: 14, text: 'Movies', cls: 'dg-cap' }, { x: 40, y: 168, text: 'Users', cls: 'dg-cap', rot: -90 },
      { x: 400, y: 120, text: ['What to recommend', 'to the new user E?'], anchor: 'start', cls: 'dg-nl' }, { x: 400, y: 220, text: ['And who to show', 'the new movie W to?'], anchor: 'start', cls: 'dg-nl' }] } },

  // ── matrix factorization / LightFM architectures ──
  { old: [38], spec: { type: 'graph', w: 580, h: 470, label: 'Matrix factorization architecture: user ID and movie ID each go through an embedding layer; the user embedding and movie embedding meet in a dot product that outputs the rating.',
    shapes: [{ type: 'line', x1: 300, y1: 122, x2: 300, y2: 52, arrow: true }, { type: 'line', x1: 110, y1: 424, x2: 110, y2: 365, arrow: true }, { type: 'line', x1: 470, y1: 424, x2: 470, y2: 365, arrow: true }],
    nodes: [{ id: 'd', x: 300, y: 160, shape: 'box', w: 160, h: 66, label: ['Dot', 'product'], kind: 'solid' }, { id: 'u', x: 110, y: 330, shape: 'box', w: 170, h: 62, label: ['Embedding', 'layer'] }, { id: 'm', x: 470, y: 330, shape: 'box', w: 170, h: 62, label: ['Embedding', 'layer'] }],
    edges: [{ from: 'u', to: 'd', label: ['User', 'embedding'], labelAt: [135, 250] }, { from: 'm', to: 'd', label: ['Movie', 'embedding'], labelAt: [455, 250] }],
    labels: [{ x: 300, y: 28, text: 'Rating', cls: 'dg-nl' }, { x: 110, y: 450, text: 'User ID', cls: 'dg-nl' }, { x: 470, y: 450, text: 'Movie ID', cls: 'dg-nl' }] } },
  { old: [39], spec: { type: 'graph', w: 640, h: 520, label: 'LightFM architecture: user features (ID, age, gender) each go through an embedding layer and are added into the user embedding; movie features (ID, genre) do the same for the movie embedding. A dot product of the two outputs the rating.',
    shapes: [{ type: 'line', x1: 349, y1: 66, x2: 349, y2: 40, arrow: true }, ...[62, 186, 310, 450, 574].map((x) => ({ type: 'line', x1: x, y1: 398, x2: x, y2: 362, arrow: true }))],
    nodes: [
      { id: 'd', x: 349, y: 98, shape: 'box', w: 130, h: 60, label: ['Dot', 'product'], kind: 'solid' },
      { id: 'au', x: 186, y: 215, shape: 'box', w: 120, h: 46, label: 'Addition', kind: 'solid' }, { id: 'am', x: 512, y: 215, shape: 'box', w: 120, h: 46, label: 'Addition', kind: 'solid' },
      ...[62, 186, 310, 450, 574].map((x, i) => ({ id: 'e' + i, x, y: 330, shape: 'box', w: 114, h: 56, label: ['Embedding', 'layer'] })),
    ],
    edges: [{ from: 'au', to: 'd', label: ['User', 'embedding'], labelAt: [200, 150] }, { from: 'am', to: 'd', label: ['Movie', 'embedding'], labelAt: [520, 150] }, { from: 'e0', to: 'au' }, { from: 'e1', to: 'au' }, { from: 'e2', to: 'au' }, { from: 'e3', to: 'am' }, { from: 'e4', to: 'am' }],
    labels: [{ x: 349, y: 18, text: 'Rating', cls: 'dg-nl' }, ...[['ID', 62], ['Age', 186], ['Gender', 310], ['ID', 450], ['Genre', 574]].map(([t, x]) => ({ x, y: 418, text: t, cls: 'dg-nl' })), { x: 186, y: 478, text: 'User features', cls: 'dg-cap' }, { x: 512, y: 478, text: 'Movie features', cls: 'dg-cap' }] } },

  // ── RL ──
  { old: [42], spec: { type: 'graph', w: 600, h: 250, label: 'The loop between agent and environment: the agent takes an action, the environment changes state, rewards the agent, and the agent observes the new state.',
    nodes: [{ id: 'a', x: 120, y: 115, shape: 'box', w: 130, h: 110, label: 'Agent' }, { id: 'e', x: 470, y: 115, r: 66, label: ['Environment', '(Game)'], kind: 'c4' }],
    edges: [{ from: 'a', to: 'e', bend: -42, label: '1. takes action' }, { from: 'e', to: 'a', bend: -42, label: '3. rewards agent' }],
    labels: [{ x: 520, y: 30, text: '2. changes state', anchor: 'middle' }, { x: 120, y: 214, text: '4. observes new state', anchor: 'middle' }] } },
  { old: [58], spec: { type: 'scene', w: 640, h: 290, label: 'Q-learning stores a table of Q-values with states as rows and actions as columns. Deep Q-learning replaces the table by a small neural network: the state goes in, and one Q-value per action (A and B) comes out.',
    boxes: [{ x: 120, y: 140, w: 150, h: 150, label: 'Q-values', kind: 'solid' }],
    dots: [{ x: 300, y: 140, r: 15, kind: 'solid' }, ...[80, 140, 200].map((y) => ({ x: 370, y, r: 15, kind: 'solid' })), ...[110, 170].map((y) => ({ x: 440, y, r: 15, kind: 'solid' }))],
    curves: [...[80, 140, 200].map((y) => ({ pts: [[315, 140], [355, y]], thin: true })), ...[80, 140, 200].flatMap((y) => [110, 170].map((y2) => ({ pts: [[385, y], [425, y2]], thin: true }))), ...[110, 170].map((y) => ({ pts: [[455, y], [478, y]], thin: true })), { pts: [[283, 140], [270, 140]], thin: true }],
    notes: [{ x: 120, y: 40, text: 'Actions' }, { x: 28, y: 140, text: 'States', rot: -90 }, { x: 258, y: 140, text: 'State', anchor: 'end' }, { x: 484, y: 110, text: 'Q-value for action A', anchor: 'start' }, { x: 484, y: 170, text: 'Q-value for action B', anchor: 'start' },
      { x: 120, y: 250, text: 'Q-learning', cls: 'dg-cap' }, { x: 380, y: 250, text: 'Deep Q-learning', cls: 'dg-cap' }] } },

  // ── MMM pipeline ──
  { old: [61], spec: { type: 'graph', w: 660, h: 310, label: 'Each channel (TV, Radio, Banners) goes through carryover and then saturation. Together they feed a linear regression that predicts sales.', ...pipeline() } },

  // ── pancakes ──
  { old: [72], spec: { type: 'scene', w: 130, h: 130, label: 'A pancake stack drawn as four bars of different widths: the state (4, 2, 1, 3) read from top to bottom.', ...merge(pancake(65, 65, 56, ST)) } },
  { old: [73], spec: SPEC_pt73 },
  { old: [75], spec: SPEC_pt75 },
  { old: [76], spec: { type: 'scene', w: 420, h: 90, label: 'The state [4, 2, 1, 3] is mapped by a hash function to the number 414.',
    curves: [{ pts: [[150, 28], [235, 28]], arrow: true, dash: true }],
    notes: [{ x: 70, y: 28, text: '[4, 2, 1, 3]', cls: 'dg-nl' }, { x: 290, y: 28, text: '414', cls: 'dg-nl' }, { x: 70, y: 66, text: '(state)' }, { x: 290, y: 66, text: '(hash of state)' }] } },

  // ── data tables / splitting ──
  { old: [96], spec: { type: 'scene', w: 380, h: 280, label: 'A data set with two columns. Height: 1.71 m, 1.63 m, 1.53 m, 1.98 m, 1.85 m, 1.73 m and more. Sex: male, female, female, male, male, female and more.',
    boxes: [{ x: 100, y: 150, w: 150, h: 220, kind: 'soft' }, { x: 275, y: 150, w: 150, h: 220, kind: 'c1' }],
    notes: [{ x: 100, y: 16, text: 'Height', cls: 'dg-cap' }, { x: 275, y: 16, text: 'Sex', cls: 'dg-cap' },
      ...['1.71 m', '1.63 m', '1.53 m', '1.98 m', '1.85 m', '1.73 m', '⋮'].map((t, i) => ({ x: 100, y: 68 + i * 28, text: t, cls: 'dg-t' })),
      ...['male', 'female', 'female', 'male', 'male', 'female', '⋮'].map((t, i) => ({ x: 275, y: 68 + i * 28, text: t, cls: 'dg-t' }))] } },
  { old: [97], spec: { type: 'scene', w: 600, h: 300, label: 'Two options. Either all the data trains one big model, or the data is split into three sub data sets that each train their own small model.',
    boxes: [{ x: 120, y: 62, w: 220, h: 112, label: 'Data', kind: 'soft', grad: [10, 230], gradFull: true }, { x: 120, y: 236, w: 220, h: 112, label: 'Big model', kind: 'c2' },
      ...[410, 480, 550].map((x, i) => ({ x, y: 62, w: 70, h: 112, label: ['Sub', 'data_' + (i + 1)], kind: 'soft', grad: [375, 585], gradFull: true, sharp: true })),
      ...[410, 480, 550].map((x, i) => ({ x, y: 236, w: 70, h: 112, label: ['Small', 'model_' + (i + 1)], kind: ['c4', 'c2', 'c1'][i] }))],
    curves: [{ pts: [[120, 128], [120, 176]], arrow: true }, { pts: [[480, 128], [480, 176]], arrow: true }],
    notes: [{ x: 300, y: 150, text: 'or', cls: 'dg-cap' }] } },

  // ── PyMC graphs ──
  { old: [104], spec: SPEC_104 },

  // ── linear vs Bayesian regression ──
  { old: [106], spec: { type: 'scene', w: 640, h: 290, label: 'Top: x goes into a linear regression and gives one y, a single point at 100 percent. Bottom: x goes into a Bayesian linear regression and gives many values y1 to yn, a whole distribution over y.',
    boxes: [{ x: 200, y: 70, w: 140, h: 54, label: ['Linear', 'regression'], kind: 'c1' }, { x: 200, y: 215, w: 150, h: 60, label: ['Bayesian', 'linear regression'], kind: 'c3' }],
    curves: [
      { pts: [[40, 70], [120, 70]], arrow: true }, { pts: [[282, 70], [335, 70]], arrow: true }, { pts: [[368, 70], [455, 70]], arrow: true },
      { pts: [[505, 120], [505, 22]], arrow: true, thin: true }, { pts: [[505, 120], [620, 120]], arrow: true, thin: true }, { pts: [[565, 120], [565, 54]], thin: true }, { pts: [[498, 54], [512, 54]], thin: true },
      { pts: [[40, 215], [112, 215]], arrow: true }, { pts: [[288, 215], [345, 215]], arrow: true },      { d: 'M505 265 L505 167', arrow: true, thin: true }, { d: 'M505 265 L620 265', arrow: true, thin: true },
      { d: 'M512 262 C530 260 545 250 552 228 C557 208 560 188 568 184 C576 188 580 208 588 238 C592 252 600 260 608 262', bold: true },
    ],
    dots: [{ x: 565, y: 54, r: 4, kind: 'solid' }],
    notes: [{ x: 20, y: 70, text: '$x$', cls: 'dg-nl' }, { x: 20, y: 215, text: '$x$', cls: 'dg-nl' }, { x: 351, y: 70, text: '$y$', cls: 'dg-nl' }, { x: 418, y: 215, text: '$y_1, y_2, \\ldots, y_n$', cls: 'dg-nl' }, { x: 490, y: 54, text: '100%', anchor: 'end' }, { x: 565, y: 140, text: '$y$' }, { x: 565, y: 283, text: '$y$' }] } },

  // ── envelopes ──
  { old: [126], spec: { type: 'points', w: 400, h: 140, label: 'Two envelopes: the left holds one coin of money, the right holds three coins.',
    shapes: [{ type: 'rect', x: 10, y: 10, w: 170, h: 120, kind: 'soft' }, { type: 'rect', x: 220, y: 10, w: 170, h: 120, kind: 'soft' },
      { type: 'circle', cx: 95, cy: 70, r: 26, kind: 'plain', label: '$' }, ...[253, 305, 357].map((cx) => ({ type: 'circle', cx, cy: 70, r: 26, kind: 'plain', label: '$' }))] } },
];

function pipeline() {
  const cols = [{ x: 230, name: 'TV', k: 'c4' }, { x: 360, name: 'Radio', k: 'c1' }, { x: 490, name: 'Banners', k: 'c2' }];
  const nodes = [], edges = [];
  for (const c of cols) {
    nodes.push({ id: c.name, x: c.x, y: 28, shape: 'box', w: 106, h: 38, label: c.name, kind: c.k }, { id: c.name + 'c', x: c.x, y: 108, shape: 'box', w: 106, h: 38, label: 'Carryover', kind: c.k }, { id: c.name + 's', x: c.x, y: 188, shape: 'box', w: 106, h: 38, label: 'Saturation', kind: c.k });
    edges.push({ from: c.name, to: c.name + 'c' }, { from: c.name + 'c', to: c.name + 's' }, { from: c.name + 's', to: 'lr', vertical: true });
  }
  nodes.push({ id: 'lr', x: 360, y: 276, shape: 'box', w: 330, h: 40, label: 'Linear regression', kind: 'plain' }, { id: 'sales', x: 610, y: 276, shape: 'box', w: 72, h: 40, label: 'Sales', kind: 'solid' });
  edges.push({ from: 'sales', to: 'lr' });
  return { nodes, edges, braces: [{ x: 150, y1: 92, y2: 204, side: 'left' }], labels: [{ x: 138, y: 148, text: ['Adstock', 'transformation'], anchor: 'end' }] };
}

// 104: the user wants the original image back (it comes from PyMC directly).
{ for (let i = specs.length - 1; i >= 0; i--) if (specs[i].old.includes(104)) specs.splice(i, 1); }
