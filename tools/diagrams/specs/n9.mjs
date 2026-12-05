import { specs as b5 } from './b5.mjs';
// Batch n9: genetic-algorithm function plots, TSP city plots, feature-effect curves, network diagrams, K_n graphs, entropy curve, Gini decision tree.
export const skipped = [
  { id: 1482, reason: 'Real program output (fitness of the best individual per epoch of one 50-epoch run); measured values cannot be reproduced faithfully' },
  { id: 1490, reason: 'Screenshot of an interactive EBM (interpret library) feature-effect plot with real measured scores and density bins' },
];

// ---------- evolutionary algorithm on f(x) = -x(x-1)(x-2)(x-3)(x-4) on [0, 4] ----------
const f = (x) => -x * (x - 1) * (x - 2) * (x - 3) * (x - 4);
const FLAB = '−x · (x − 1) · (x − 2) · (x − 3) · (x − 4)';
// dots in the article: 0.596 ... 3.785 (values quoted in the text); offspring 1.488, 2.405, 2.608; mutated offspring read off the original
const POP = [0.596, 1.067, 1.184, 1.431, 1.641, 1.792, 2.068, 2.495, 3.169, 3.785];
const OFF = [1.488, 2.405, 2.608];
const MUT = [1.68, 2.121, 2.81];
const NEW = [1.067, 1.184, 1.431, 1.641, 1.68, 1.792, 2.068, 2.81, 3.169, 3.785];
const dots = (xs, label, color) => ({ kind: 'scatter', pts: xs.map((x) => [x, 0]), r: 4, label, color });
const drops = (xs) => xs.map((x, i) => ({ kind: 'line', pts: [[x, 0], [x, f(x)]], color: 'c3', label: i ? undefined : 'Fitness' }));
const evo = ({ label, layers, title, fn = true, legend = 'tl' }) => ({
  type: 'plot', w: 640, h: 420, label, title, xlim: [-0.2, 4.2], ylim: [-4.1, 4.0], xticks: [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4], yticks: [-3, -2, -1, 0, 1, 2, 3], grid: true, legend,
  layers: [{ kind: 'line', fn: f, from: 0, to: 4, n: 200, color: 'solid', label: fn ? FLAB : undefined }, ...layers],
});
const epoch1 = (xs, label) => evo({ title: 'Epoch 1', legend: false, fn: false, label, layers: [{ ...dots(xs, undefined, 'c1'), r: 3.5 }] });

// ---------- TSP: ten cities, read off the original (x, y in the same units as its axes) ----------
const CITY = [[35, 50], [113, 213], [82, 280], [322, 339], [256, 351], [159, 24], [322, 144], [12, 348], [282, 20], [240, 8]];
const cityPlot = (title, label, tour) => ({
  type: 'plot', w: 560, h: 420, label, title, xlim: [-15, 345], ylim: [-15, 370], xticks: [0, 50, 100, 150, 200, 250, 300], yticks: [0, 50, 100, 150, 200, 250, 300, 350], legend: false, margin: { b: 30 },
  layers: [...(tour ? [{ kind: 'line', pts: [...tour, tour[0]].map((i) => CITY[i]), color: 'ink' }] : []), { kind: 'scatter', pts: CITY, r: 13, color: 'solid', labels: CITY.map((_, i) => String(i)) }],
});

// ---------- feature-effect curves of the interpretable network (read off the originals) ----------
const feat = (title, label, pts, ylim, yticks) => ({ type: 'plot', w: 480, h: 330, label, title, xlabel: 'Feature value', ylabel: 'Score (impact on the ŷ)', xlim: [-5.4, 5.4], ylim, xticks: [-4, -2, 0, 2, 4], yticks, grid: true, legend: false, layers: [{ kind: 'line', pts, color: 'solid', bold: true }] });

// ---------- fully connected network diagrams ----------
const circ = (id, x, y, label, r) => ({ id, x, y, r, label, kind: 'soft' });
const small = () => {
  const nodes = [], edges = [], col = [28, 150, 270, 390, 510, 616], r = 17;
  const rows = [78, 165, 252];
  const hy = (row, k) => rows[row] + (k ? 22 : -22) * 1.0;
  rows.forEach((y, i) => {
    nodes.push(circ('x' + i, col[0], y, '*x*_' + (i + 1), r), circ('o' + i, col[4], y, '*ŷ*_' + (i + 1), r));
    for (let l = 0; l < 3; l++) for (let k = 0; k < 2; k++) nodes.push(circ('h' + l + i + k, col[l + 1] - (l === 2 ? 0 : 0), hy(i, k), '', r));
    for (let k = 0; k < 2; k++) edges.push({ from: 'x' + i, to: 'h0' + i + k });
    for (let l = 0; l < 2; l++) for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) edges.push({ from: 'h' + l + i + a, to: 'h' + (l + 1) + i + b });
    for (let k = 0; k < 2; k++) edges.push({ from: 'h2' + i + k, to: 'o' + i });
    edges.push({ from: 'o' + i, to: 'out' });
  });
  nodes.push(circ('out', col[5], 165, '*ŷ*', r));
  return { type: 'graph', w: 640, h: 330, nodes, edges, label: 'A network with three separate branches. Input x1 feeds two hidden neurons, which feed two more and then another two, ending in the output ŷ1; the same for x2 with ŷ2 and for x3 with ŷ3. Within each branch the layers are fully connected. The three outputs ŷ1, ŷ2 and ŷ3 all feed the final output ŷ.' };
};
const dense = () => {
  const nodes = [], edges = [], col = [28, 170, 310, 450, 612], r = 20;
  [105, 215, 325].forEach((y, i) => nodes.push(circ('x' + i, col[0], y, '*x*_' + (i + 1), 22)));
  for (let l = 0; l < 3; l++) for (let k = 0; k < 6; k++) nodes.push(circ('h' + l + k, col[l + 1], 40 + k * 60, '', r));
  nodes.push(circ('out', col[4], 215, '*ŷ*', 22));
  for (let i = 0; i < 3; i++) for (let k = 0; k < 6; k++) edges.push({ from: 'x' + i, to: 'h0' + k });
  for (let l = 0; l < 2; l++) for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) edges.push({ from: 'h' + l + a, to: 'h' + (l + 1) + b });
  for (let k = 0; k < 6; k++) edges.push({ from: 'h2' + k, to: 'out' });
  return { type: 'graph', w: 640, h: 430, nodes, edges, label: 'A fully connected network: three inputs x1, x2, x3, three hidden layers of six neurons each, and one output ŷ. Every neuron is connected to every neuron of the next layer.' };
};

// ---------- K_n graphs ----------
const ngon = (n, cx, cy, R, r) => Array.from({ length: n }, (_, i) => { const a = -Math.PI / 2 + 2 * Math.PI * i / n; return { id: 'v' + i, x: Math.round((cx + R * Math.cos(a)) * 10) / 10, y: Math.round((cy + R * Math.sin(a)) * 10) / 10, r, kind: 'soft' }; });
const allEdges = (n, fn = () => ({})) => { const e = []; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) e.push({ from: 'v' + i, to: 'v' + j, arrow: false, ...fn(i, j) }); return e; };
const k5 = (colored) => ({
  type: 'graph', w: 340, h: colored ? 300 : 340, nodes: ngon(5, 170, 150, 115, 28),
  edges: allEdges(5, colored ? (i, j) => ((j - i) % 5 === 1 || (j - i) % 5 === 4 ? { kind: 'c4', bold: true } : { kind: 'hi', bold: true }) : () => ({})),
  labels: colored ? [] : [{ x: 170, y: 322, text: '*K*_5', cls: 'dg-nl' }],
  label: colored ? 'The complete graph K5 with its ten edges coloured in two colours. The five edges of the outer pentagon are blue, the five edges of the inner star are gold. Any four nodes see edges of both colours.' : 'The complete graph K5: five nodes arranged as a pentagon, every pair connected by an edge, ten edges in total.',
});
const K4SQ = [[60, 50], [270, 50], [60, 250], [270, 250]];
const k4a = () => ({
  type: 'graph', w: 330, h: 340, nodes: K4SQ.map(([x, y], i) => ({ id: 'v' + i, x, y, r: 28, kind: 'soft' })), edges: allEdges(4),
  labels: [{ x: 165, y: 322, text: '*K*_4', cls: 'dg-nl' }],
  label: 'The complete graph K4 drawn as a square with both diagonals: four nodes, six edges. The two diagonals cross in the middle, which is one edge crossing.',
});
const k4b = () => ({
  type: 'graph', w: 340, h: 360, nodes: [{ id: 'v0', x: 170, y: 40, r: 28, kind: 'soft' }, { id: 'v1', x: 170, y: 158, r: 28, kind: 'soft' }, { id: 'v2', x: 45, y: 262, r: 28, kind: 'soft' }, { id: 'v3', x: 295, y: 262, r: 28, kind: 'soft' }], edges: allEdges(4),
  labels: [{ x: 170, y: 322, text: '*K*_4', cls: 'dg-nl' }, { x: 170, y: 346, text: '(another plane drawing)', cls: 'dg-free' }],
  label: 'The same complete graph K4 drawn with one node inside a triangle formed by the other three, all six edges connected, and no edge crossings.',
});

// ---------- graph transformation G -> H (induced subgraph of the nodes with coin 1) ----------
const GN = { A: [17, 24], B: [162, 20], C: [74, 47], D: [136, 81], E: [15, 112], F: [71, 106] };
const GE = [['A', 'B'], ['A', 'C'], ['A', 'E'], ['C', 'F'], ['C', 'D'], ['B', 'D'], ['F', 'D']];
const ONE = new Set(['A', 'B', 'C', 'F']);
const group = (ox, oy, tag, sel, only) => {
  const nodes = Object.entries(GN).filter(([k]) => !only || ONE.has(k)).map(([k, [x, y]]) => ({ id: tag + k, x: ox + x, y: oy + y, r: 12, kind: sel && ONE.has(k) ? 'solid' : 'soft' }));
  const edges = GE.filter(([a, b]) => !only || (ONE.has(a) && ONE.has(b))).map(([a, b]) => ({ from: tag + a, to: tag + b, arrow: false, ...(sel && ONE.has(a) && ONE.has(b) ? { kind: 'solid', bold: true } : {}) }));
  return { nodes, edges };
};
const trans = () => {
  const g1 = group(14, 22, 'g', false), g2 = group(244, 22, 'm', true), g3 = group(474, 22, 'h', false, true);
  const lab = (ox, oy, t, dx, dy, k) => ({ x: ox + GN[k][0] + dx, y: oy + GN[k][1] + dy, text: t });
  return {
    type: 'graph', w: 640, h: 190, nodes: [...g1.nodes, ...g2.nodes, ...g3.nodes], edges: [...g1.edges, ...g2.edges, ...g3.edges],
    shapes: [{ type: 'line', x1: 200, y1: 80, x2: 232, y2: 80, arrow: true, bold: true }, { type: 'line', x1: 430, y1: 80, x2: 462, y2: 80, arrow: true, bold: true }],
    labels: [{ x: 14 + 90, y: 160, text: '*G*', cls: 'dg-note' }, { x: 474 + 90, y: 160, text: '*H*', cls: 'dg-note' },
      lab(244, 22, '1', 16, -14, 'A'), lab(244, 22, '1', 18, -14, 'B'), lab(244, 22, '1', 16, -13, 'C'), lab(244, 22, '1', 15, -14, 'F'), lab(244, 22, '0', 14, -14, 'E'), lab(244, 22, '0', 18, -6, 'D')].map((l) => ({ cls: 'dg-note', ...l })),
    label: 'A graph G with six nodes and seven edges. In the middle every node is marked with a coin flip, 1 (kept) for four nodes and 0 for two. On the right the graph H keeps only the nodes marked 1 and the edges between them, which are three edges.',
  };
};

// ---------- accuracy versus interpretability ----------
const sketch = () => {
  const pill = (x, y, w, label, kind) => ({ type: 'rect', x: x - w / 2, y: y - 19, w, h: 38, r: 19, label, kind, cls: 'dg-note' });
  return {
    type: 'points', w: 500, h: 340, label: 'Sketch of models on two axes, accuracy upward and interpretability to the right. Neural network: highest accuracy, lowest interpretability. Gradient boosting and random forest: slightly lower accuracy, somewhat more interpretable. Decision tree and linear regression: most interpretable, least accurate. The explainable boosting machine sits high on both axes.',
    shapes: [
      { type: 'line', x1: 40, y1: 300, x2: 40, y2: 12, arrow: true }, { type: 'line', x1: 40, y1: 300, x2: 490, y2: 300, arrow: true },
      pill(112, 44, 126, 'Neural network', 'c1'), pill(178, 92, 132, 'Gradient boosting', 'soft'), pill(244, 146, 116, 'Random forest', 'soft'),
      pill(374, 202, 118, 'Decision tree', 'soft'), pill(412, 258, 134, 'Linear regression', 'soft'),
      { type: 'circle', cx: 410, cy: 88, r: 60, kind: 'c3' },
      { type: 'text', x: 410, y: 70, text: 'Explainable', cls: 'dg-note' }, { type: 'text', x: 410, y: 88, text: 'boosting', cls: 'dg-note' }, { type: 'text', x: 410, y: 106, text: 'machine', cls: 'dg-note' },
      { type: 'text', x: 14, y: 156, text: 'Accuracy', rot: -90 }, { type: 'text', x: 265, y: 322, text: 'Interpretability' },
    ],
  };
};

// ---------- binary Shannon entropy ----------
const H2 = (p) => -(p * Math.log2(p) + (1 - p) * Math.log2(1 - p));

// ---------- the Gini-style split example (idx 254): five samples, split on "Feature 3 > 4?" ----------
const HEAD = ['Feature 1', 'Feature 2', 'Feature 3', 'Label'];
const WS = [76, 76, 76, 54];
const tbl = (x, y, rows) => ({ x, y, head: HEAD, colWs: WS, rowH: 24, rows, kind: 'plain' });
const fbox = (x, y, w, t) => ({ x, y, w, h: 38, label: t, kind: 'plain', tcls: 'dg-free' });
const gini = () => ({
  type: 'stage', w: 640, h: 640, label: 'Five samples with three features and a label are split by the question "Feature 3 > 4?". The full table has rows (4, 3, 6, 0), (2, 2, 2, 1), (1, 1, 3, 1), (6, 6, 1, 1), (3, 1, 3, 0); with p1 = 3/5 and I1 = 3/5 log2(5/3) + 2/5 log2(5/2) ≈ 0.971. Yes: one row (4, 3, 6, 0) with p = 0 and I = 0. No: four rows (2, 2, 2, 1), (1, 1, 3, 1), (6, 6, 1, 1), (3, 1, 3, 0) with p = 3/4 and I ≈ 0.811. Weighted impurity I2 = 1/5 · 0 + 4/5 · I ≈ 0.649, so the gain is G = I1 − I2 ≈ 0.322.',
  tables: [
    tbl(150, 92, [[4, 3, 6, 0], [2, 2, 2, 1], [1, 1, 3, 1], [6, 6, 1, 1], [3, 1, 3, 0]]),
    tbl(160, 362, [[4, 3, 6, 0], ['', '', '', ''], ['', '', '', ''], ['', '', '', ''], ['', '', '', '']]),
    tbl(480, 362, [['', '', '', ''], [2, 2, 2, 1], [1, 1, 3, 1], [6, 6, 1, 1], [3, 1, 3, 0]]),
  ],
  paths: [
    { d: 'M320 186 L412 226 L320 266 L228 226 Z' },
    { d: 'M250 262 L170 280', arrow: true, bold: true }, { d: 'M390 262 L470 280', arrow: true, bold: true },
    { d: 'M150 480 L196 503', arrow: true }, { d: 'M490 480 L444 503', arrow: true }, { d: 'M320 548 L320 578', arrow: true },
  ],
  boxes: [
    fbox(470, 54, 120, '$p_1 = \\frac{3}{5}$'), fbox(470, 108, 292, '$I_1 = \\frac{3}{5}\\log_2\\frac{5}{3} + \\frac{2}{5}\\log_2\\frac{5}{2} \\approx 0.971$'),
    fbox(70, 456, 104, '$p_2^1 = 0$'), fbox(180, 456, 100, '$I_2^1 = 0$'), fbox(415, 456, 112, '$I_2^2 \\approx 0.811$'), fbox(545, 456, 100, '$p_2^2 = \\frac{3}{4}$'),
    fbox(320, 524, 300, '$I_2 = \\frac{1}{5}\\cdot I_2^1 + \\frac{4}{5}\\cdot I_2^2 \\approx 0.649$'), fbox(320, 596, 190, '$G = I_1 - I_2 \\approx 0.322$'),
  ],
  notes: [{ x: 320, y: 226, text: 'Feature 3 > 4?', cls: 'dg-free' }, { x: 175, y: 252, text: 'Yes', cls: 'dg-caption' }, { x: 470, y: 252, text: 'No', cls: 'dg-caption' }],
});

export const specs = [
  { old: [1481], spec: evo({ label: 'Plot of f(x) = −x(x−1)(x−2)(x−3)(x−4) on the interval 0 to 4. It dips to about −3.6 near 0.35, has a local maximum of about 1.4 near 1.45, a local minimum of about −1.4 near 2.55 and its global maximum of about 3.6 near 3.65.', layers: [] }) },
  { old: [1483], spec: evo({ label: 'The same function with ten individuals as dots on the x axis at about 0.596, 1.067, 1.184, 1.431, 1.641, 1.792, 2.068, 2.495, 3.169 and 3.785.', layers: [dots(POP, 'Individuals', 'c1')] }) },
  { old: [1484], spec: evo({ label: 'The ten individuals with a vertical line from each to the function curve; the line length is its fitness. The right-most individual, 3.785, has the highest fitness of about 3.1; three individuals have negative fitness.', layers: [...drops(POP), dots(POP, 'Individuals', 'c1')] }) },
  { old: [1479], spec: evo({ label: 'The ten individuals with fitness lines and three new offspring marked at 1.488, 2.405 and 2.608, the means of pairs of the six fittest individuals.', layers: [...drops(POP), dots(POP, 'Individuals', 'c1'), dots(OFF, 'Offsprings', 'hi')] }) },
  { old: [1476], spec: evo({ label: 'The ten individuals with fitness lines and the three offspring after mutation, shifted a little to about 1.68, 2.12 and 2.81.', layers: [...drops(POP), dots(POP, 'Individuals', 'c1'), dots(MUT, 'Mutated offsprings', 'hi')] }) },
  { old: [1480], spec: evo({ label: 'The new population of ten individuals after the three with the worst fitness (0.596, 2.495 and 2.121) died: 1.067, 1.184, 1.431, 1.641, 1.68, 1.792, 2.068, 2.81, 3.169 and 3.785.', layers: [dots(NEW, 'New individuals', 'c1')] }) },
  { old: [1478], spec: epoch1([0.31, 0.34, 0.77, 1.45, 1.59, 1.83, 2.22, 2.72, 2.78, 3.92], 'The function f on 0 to 4 at epoch 1 of the run that succeeded: ten individuals spread over the whole interval, from about 0.3 to 3.9.') },
  { old: [1475], spec: epoch1([1.03, 1.07, 1.41, 1.5, 1.6, 1.71, 1.82], 'The function f on 0 to 4 at epoch 1 of the failed run: seven visible individuals all clustered around the local maximum at x = 1.4.') },
  { old: [1485], spec: cityPlot('10 cities', 'Ten numbered cities as points in the plane, 0 to 9. City 7 is at the top left, 3 and 4 at the top right, 6 at the right, 0 at the lower left and 5, 9 and 8 along the bottom.', null) },
  { old: [1477], spec: cityPlot('Length: 1242.43', 'The shortest round trip through the ten cities, with length 1242.43: 0, 1, 2, 7, 4, 3, 6, 8, 9, 5 and back to 0.', [0, 1, 2, 7, 4, 3, 6, 8, 9, 5]) },
  { old: [1486], spec: feat('Feature 3', 'Curve of the score against feature 3 from −5 to 5: rises from about −52 to about 61 with a flat stretch near 0 and a steeper rise after 2.', [[-5, -52], [-4, -38], [-3.3, -27], [-2.5, -11], [-1.7, -1], [-0.9, 3.5], [-0.4, 3.5], [0.5, 4], [1.5, 7.5], [2, 13], [3, 30], [4, 45], [5, 61]], [-55, 65], [-40, -20, 0, 20, 40, 60]) },
  { old: [1488], spec: feat('Feature 2', 'Curve of the score against feature 2 from −5 to 5: a U shape with a minimum of about −2 at 0 and values of about 33 and 34 at the ends.', [[-5, 33], [-4, 25], [-3, 18], [-2.2, 8], [-1.5, 3.5], [-1, 1], [-0.6, -0.5], [-0.4, -1.7], [0, -2], [0.5, -1.5], [1, 0.5], [1.5, 3], [2, 6], [3, 16], [4, 26], [5, 34]], [-4, 36], [0, 5, 10, 15, 20, 25, 30, 35]) },
  { old: [1489], spec: feat('Feature 1', 'Curve of the score against feature 1 from −5 to 5: almost a straight line rising from about −16.5 to about 12.5.', [[-5, -16.5], [-2, -7.5], [-0.5, -3.5], [0, -2], [0.4, 0], [1, 1.5], [2, 4.5], [3, 7.5], [5, 12.5]], [-18, 14], [-15, -10, -5, 0, 5, 10]) },
  { old: [1491], spec: b5.find((s) => s.old[0] === 538).spec }, // same chart as in the explainable boosting machine article
  { old: [1487], spec: small() },
  { old: [1492], spec: dense() },
  { old: [1493], spec: {
    type: 'plot', w: 640, h: 340, label: 'Scatter plot of two features x1 and x2 with three classes. Class c1 (7 points) around x1 = 1, x2 = 0.5; class c2 (7 points) at the upper right, x1 from 2.5 to 7.3 and x2 from 3.5 to 5.7; class c3 (6 points) at the upper left, x1 from −5.9 to −3.5 and x2 from 3 to 6.5.',
    xlabel: '*x*_1', ylabel: '*x*_2', xlim: [-6.6, 7.8], ylim: [-1.3, 6.9], xticks: [-6, -4, -2, 0, 2, 4, 6], yticks: [-1, 0, 1, 2, 3, 4, 5, 6], grid: true, legend: 'br',
    layers: [
      { kind: 'scatter', r: 5, color: 'solid', label: 'Class *c*_1', pts: [[0.98, 2.23], [0.15, 1.44], [-0.11, 0.39], [0.77, 0.11], [0.95, -0.17], [1.77, 0.38], [1.88, -0.99]] },
      { kind: 'scatter', r: 5, color: 'c1', label: 'Class *c*_2', pts: [[2.46, 5.68], [5.48, 5.34], [5.06, 4.84], [6.51, 4.82], [5.89, 4.28], [5.34, 4.16], [7.29, 3.56]] },
      { kind: 'scatter', r: 5, color: 'hi', label: 'Class *c*_3', pts: [[-3.48, 6.49], [-3.77, 6.23], [-4.86, 5.4], [-5.37, 5.18], [-5.4, 4.71], [-5.91, 3.04]] },
    ] } },
  { old: [1497], spec: k4a() },
  { old: [1494], spec: k5(false) },
  { old: [1495], spec: k5(true) },
  { old: [1498], spec: k4b() },
  { old: [1496], spec: trans() },
  { old: [1250], spec: { type: 'plot', w: 480, h: 340, label: 'Binary Shannon entropy I(p) against p from 0 to 1: a symmetric arch that is 0 at both ends and reaches its maximum of 1 at p = 0.5.', title: 'Binary Shannon entropy', xlabel: '*p*', ylabel: '*I*(*p*)', xlim: [-0.05, 1.05], ylim: [0, 1.05], xticks: [0, 0.2, 0.4, 0.6, 0.8, 1], yticks: [0, 0.2, 0.4, 0.6, 0.8, 1], xfmt: (v) => v.toFixed(1), yfmt: (v) => v.toFixed(1), legend: false, layers: [{ kind: 'line', fn: H2, from: 0.001, to: 0.999, n: 200, color: 'solid', bold: true }] } },
  { old: [1254], spec: gini() },
];
