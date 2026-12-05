// Batch n2: tours, point sets, plots, tables for the articles on decision-tree auto-encoders, LAD regression, convex hulls, PyMC3, VRP heuristics, sktime and the TSP.
import { rng } from '../../lib/diagrams-render.mjs';

// ---- shared point sets (read off the original figures, normalised to 0..1 inside their bounding box) ----
const VRP = [[0.9032,0],[0,0.0028],[0.7292,0.0254],[0.5711,0.1158],[0.3636,0.1243],[0.1364,0.1356],[0.9229,0.1585],[0.5257,0.2684],[0.749,0.3023],[0.2095,0.3333],[0.8458,0.4407],[0.5415,0.4548],[0.0573,0.5],[0.332,0.5113],[0.3322,0.5653],[0.3557,0.5734],[0.6225,0.6328],[0.3557,0.6356],[0.5812,0.6387],[0.6245,0.7119],[0.8281,0.8023],[0.7194,0.8136],[0.9387,0.8249],[0.4348,0.8842],[1,0.8983],[0.4684,0.904],[0.0336,0.9068],[0.6502,0.9237],[0.9939,0.9605],[0.3994,0.9664],[0.253,1]]; // 31 customers + depot (index 11)
const TSP = [[0.9051,0],[0,0.0028],[0.7314,0.0252],[0.5731,0.1134],[0.3658,0.1222],[0.1381,0.1358],[0.9247,0.1584],[0.5255,0.269],[0.7512,0.3036],[0.2115,0.3345],[0.8476,0.4391],[0.0593,0.5017],[0.334,0.5102],[0.3338,0.5666],[0.3577,0.5726],[0.6245,0.6349],[0.3577,0.6378],[0.5832,0.638],[0.6245,0.7115],[0.83,0.805],[0.7213,0.8169],[0.9405,0.8274],[0.4366,0.8846],[1,0.9014],[0.0358,0.9073],[0.4704,0.907],[0.6522,0.9269],[0.996,0.9609],[0.4014,0.9691],[0.2549,1]]; // 30 points of the TSP instance
const PT19 = [[0.334,0],[0.583,0.2295],[0.1482,0.3116],[0.2866,0.3513],[0.834,0.4391],[0.1966,0.4717],[0.2589,0.4703],[0.002,0.4731],[0.3123,0.4788],[0.2984,0.5099],[1,0.5666],[0.168,0.5977],[0.5237,0.6912],[0.4249,0.7054],[0.1601,0.7167],[0.4051,0.7309],[0.1462,0.7734],[0.0494,0.9858],[0,1]]; // 19 points of the convex hull examples
const RATIO = 1.4294; // width / height of the point clouds

// place normalised points in a box: width W, left/top margins
const place = (pts, { W = 592, x0 = 24, y0 = 24, ratio = RATIO } = {}) => pts.map(([x, y]) => [Math.round((x0 + x * W) * 10) / 10, Math.round((y0 + y * W / ratio) * 10) / 10]);
const H_OF = (top, W = 592, ratio = RATIO) => Math.round(top + W / ratio + 24);
const dots = (P, extra = {}) => P.map(([x, y], i) => ({ x, y, r: 6.5, kind: extra.kinds?.[i] || 'solid' }));
const route = (P, idx, kind, extra = {}) => idx.slice(0, -1).map((a, i) => ({ bold: kind !== 'muted', x1: P[a][0], y1: P[a][1], x2: P[idx[i + 1]][0], y2: P[idx[i + 1]][1], kind, ...extra }));
const note = (x, y, text, extra = {}) => ({ x, y, text, cls: 'dg-cap', ...extra });

// ---- vehicle routing: tours of the original figures, as lists of point indices ----
const VP = (top) => place(VRP, { y0: top });
const DEPOT = 11;
const RED = [11, 7, 3, 2, 0, 6, 8, 10, 11];
const TOURS_A = { c1: RED, c4: [11, 4, 1, 5, 9, 12, 26, 30, 29, 25, 23, 17, 15, 14, 13, 11], c2: [11, 18, 16, 19, 21, 20, 22, 24, 28, 27, 11] };
const TOURS_B = { c1: RED, c4: [11, 4, 1, 5, 9, 12, 13, 14, 15, 16, 11], c2: [11, 17, 23, 26, 30, 29, 25, 27, 21, 28, 24, 22, 20, 19, 18, 11] };
const vrp = ({ label, title, tours, top = title ? 56 : 24 }) => {
  const P = VP(top);
  return { type: 'points', w: 640, h: H_OF(top), label,
    lines: tours ? Object.entries(tours).flatMap(([k, idx]) => route(P, idx, k)) : [],
    points: dots(P, { kinds: { [DEPOT]: tours ? 'hi' : undefined } }).map((p, i) => (i === DEPOT && tours ? { ...p, kind: 'hi', r: 8 } : p)),
    notes: title ? [note(320, 24, title, { cls: 'dg-free' })] : [] };
};

// ---- TSP ----
const TP = (top) => place(TSP, { y0: top });
const OPT = [1, 5, 9, 11, 12, 13, 14, 16, 24, 29, 28, 22, 25, 26, 27, 23, 21, 19, 20, 18, 17, 15, 10, 8, 6, 0, 2, 3, 7, 4, 1];
const TOUR2 = [1, 5, 4, 7, 3, 2, 0, 6, 8, 10, 15, 17, 18, 19, 21, 23, 27, 20, 26, 25, 22, 28, 29, 24, 11, 13, 16, 14, 12, 9, 1];
const HULL = [1, 0, 6, 23, 27, 29, 24, 1];

// ---- statistics ----
const u1 = rng(3);
const normal2000 = Array.from({ length: 2000 }, () => u1.normal());
const histBars = (xs, lo, hi, w) => { const n = Math.round((hi - lo) / w), c = Array(n).fill(0); xs.forEach((v) => { const k = Math.floor((v - lo) / w); if (k >= 0 && k < n) c[k]++; }); return { xs: c.map((_, i) => +(lo + (i + 0.5) * w).toFixed(3)), ys: c, width: w }; };
const kde = (xs, bw) => (x) => xs.reduce((s, v) => s + Math.exp(-0.5 * ((x - v) / bw) ** 2), 0) / (xs.length * bw * Math.sqrt(2 * Math.PI));
const bwS = 1.06 * 2000 ** -0.2;
const u2 = rng(11);
const side = Array.from({ length: 100 }, () => { const x = u2(), y = u2(); return [+x.toFixed(3), +y.toFixed(3), y > x ? 'c4' : 'c2']; });
const u3 = rng(5);
const sixHist = [['solid'], ['c1'], ['hi'], ['c3'], ['muted'], ['c2']].map(([col], k) => { const h = histBars(Array.from({ length: 500 }, () => u3.normal()), -2.4, 2.4, 0.15); const bw = h.width / 6.4; return { kind: 'bars', color: col, xs: h.xs.map((x) => +(x + (k - 2.5) * bw).toFixed(3)), ys: h.ys, width: bw, gap: 0 }; });

// ---- sktime expanding window ----
const MONTHS = 144, ROWS = 9;
const mlab = (m) => { const t = 1949 * 12 + Math.round(m); return Math.floor(t / 12) + '-' + String(t % 12 + 1).padStart(2, '0'); };
const winLayers = [
  ...Array.from({ length: ROWS }, (_, w) => ({ kind: 'line', color: 'muted', thin: true, opacity: 0.35, pts: [[0, 8.5 - w], [MONTHS - 1, 8.5 - w]] })),
  ...Array.from({ length: ROWS }, (_, w) => ({ kind: 'line', color: 'solid', bold: true, ...(w === 0 ? { label: 'Window' } : {}), pts: [[0, 8.5 - w], [36 + 12 * w - 1, 8.5 - w]] })),
  ...Array.from({ length: ROWS }, (_, w) => ({ kind: 'line', color: 'hi', bold: true, ...(w === 0 ? { label: 'Forecasting horizon' } : {}), pts: [[36 + 12 * w, 8.5 - w], [48 + 12 * w - 1, 8.5 - w]] })),
];

// ---- decision tree with data tables (toy eTree) ----
const tbl = (cx, top, rows, nrows) => ({ type: 'table', x: cx - 70, y: top, w: 140, h: 24 + nrows * (rows ? 22 : 26), headH: 24,
  cols: ['*X*_1', '*X*_2', '*X*_3', '*X*_4'].map((head, c) => ({ w: 35, head, rows: rows.map((r) => r[c]) })) });
const dec = (cx, cy, label) => ({ type: 'rect', x: cx - 50, y: cy - 22, w: 100, h: 44, kind: 'soft', label });
const arr = (d) => ({ type: 'path', d, arrow: true });
const lab = (x, y, text) => ({ type: 'text', x, y, text, cls: 'dg-cap' });
const stem = (cx, cy, tx, ty) => arr('M' + cx + ' ' + (cy + 22) + ' V' + (cy + 40) + ' H' + tx + ' V' + ty);
const treeShapes = [
  tbl(330, 4, [['1.7', '4.3', '0', 'A'], ['2.2', '3.6', '1', 'B'], ['3.5', '2.6', '0', 'C'], ['4.1', '1.9', '1', 'A']], 4), arr('M330 116 V137'),
  dec(330, 160, '*X*_1 ≤ 4?'), stem(330, 160, 195, 213), lab(262, 192, 'Yes'), stem(330, 160, 490, 213), lab(410, 192, 'No'),
  dec(195, 235, '*X*_2 ≥ 3?'), stem(195, 235, 120, 288), lab(157, 265, 'Yes'), stem(195, 235, 265, 290), lab(230, 265, 'No'),
  dec(490, 235, '*X*_4 = B?'), stem(490, 235, 413, 290), lab(451, 265, 'Yes'), stem(490, 235, 566, 290), lab(528, 265, 'No'),
  dec(120, 310, '*X*_1 ≥ 2?'), stem(120, 310, 70, 400), lab(95, 340, 'Yes'), stem(120, 310, 215, 400), lab(167, 340, 'No'),
  tbl(70, 400, [['2.2', '3.6', '1', 'B']], 1), lab(70, 468, 'Bin 1'),
  tbl(215, 400, [['1.7', '4.3', '0', 'A']], 1), lab(215, 468, 'Bin 2'),
  tbl(265, 290, [['3.5', '2.6', '0', 'C']], 1), lab(265, 358, 'Bin 3'),
  tbl(413, 290, [['', '', '', '']], 1), lab(413, 358, 'Bin 4 (empty)'),
  tbl(566, 290, [['4.1', '1.9', '1', 'A']], 1), lab(566, 358, 'Bin 5'),
];

export const skipped = [
  { id: 1103, reason: 'Grid of real MNIST digit reconstructions (images of handwritten digits), not redrawable.' },
  { id: 1104, reason: 'Hand-made illustration by the author\'s wife (copyright credit in the caption), not a chart.' },
  ...[1105, 1108, 1109, 1110, 1111, 1115, 1117, 1118, 1119, 1121].map((id) => ({ id, reason: 'Heatmap of a real 8x8 digit and its eForest reconstruction (model output, 64 measured pixel values each); cannot be redrawn without inventing results.' })),
  { id: 1107, reason: 'Grid of real omniglot character reconstructions (images), not redrawable.' },
  { id: 1113, reason: 'Grid of real MNIST reconstructions by models trained on CIFAR (images), not redrawable.' },
  { id: 1116, reason: 'Grid of real CIFAR-10 photographs and their reconstructions, not redrawable.' },
  { id: 1122, reason: 'Photograph (Unsplash).' }, { id: 1134, reason: 'Photograph (Unsplash).' }, { id: 1144, reason: 'Photograph (Unsplash).' },
  { id: 1172, reason: 'Photograph (Unsplash).' }, { id: 1178, reason: 'Photograph (Unsplash).' },
  { id: 1138, reason: 'Illustration from Wikimedia Commons (CC BY-SA, credited in the caption) showing a real scatter of data.' },
  { id: 1142, reason: 'Real PyMC3/ArviZ posterior output (sampled density with exact mean and HPD); the article does not give the data, so it cannot be redrawn faithfully.' },
  { id: 1173, reason: 'Real forecast plot of the airline data (measured series and model forecasts).' },
  { id: 1174, reason: 'Real sktime output plot (measured data and model forecasts).' },
  { id: 1175, reason: 'Real sktime output plot (measured data and model forecasts).' },
  { id: 1176, reason: 'Real bar chart of measured evaluation errors from running the models.' },
];


const hull = (pts) => { const P = pts.map((p, i) => [...p, i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); const build = (arr) => { const h = []; for (const p of arr) { while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); } h.pop(); return h; }; return [...build(P), ...build(P.slice().reverse())].map((p) => [p[0], p[1]]); };
const HP = place(PT19, { W: 560, x0: 8, y0: 8 });
const hullFig = ({ label, lines = [], poly = false }) => ({ type: 'points', w: 576, h: 392, label, shapes: poly ? [{ type: 'poly', pts: hull(HP), kind: 'c4' }] : [], lines, points: dots(HP) });
const tsp = ({ label, title, lines = [], notes = [], shapes = [], top = title ? 56 : 24 }) => { const P = TP(top); return { type: 'points', w: 640, h: H_OF(top) + (notes.legend ? 0 : 0), label, shapes, lines: lines.map((f) => f(P)).flat(), points: dots(P), notes: [...(title ? [note(320, 24, title, { cls: 'dg-free' })] : []), ...notes] }; };
const hist2000 = histBars(normal2000, -4, 3, 0.2);
const dp = VP(24)[DEPOT];

export const specs = [
  { old: [131], spec: { type: 'points', w: 640, h: 485, label: 'A toy encoding tree. Four data rows with columns X1 to X4 enter at the top. The first split asks whether X1 is at most 4. If yes, X2 at least 3 is asked: if no, the row (3.5, 2.6, 0, C) lands in bin 3, if yes X1 at least 2 is asked, sending (2.2, 3.6, 1, B) to bin 1 and (1.7, 4.3, 0, A) to bin 2. If no, X4 equals B is asked: yes leads to bin 4, which is empty, no leads to bin 5 with the row (4.1, 1.9, 1, A).', shapes: treeShapes } },
  { old: [1123], spec: { type: 'plot', w: 640, h: 340, xlabel: '*X*', ylabel: '*y*', xlim: [-1.4, 3.2], ylim: [-16, 106], xticks: [-1, 0, 1, 2, 3], yticks: [0, 20, 40, 60, 80, 100], legend: 'tr',
    label: 'Scatter plot of twenty points that lie close to a flat band, with three outliers at y = 100. The least absolute deviation line stays almost flat, while the ordinary linear regression line is pulled upwards by the outliers and rises steeply.',
    layers: [{ kind: 'line', color: 'c1', label: 'LADRegression', pts: [[-1.2, 0.7], [3, 8.2]] }, { kind: 'line', color: 'c3', label: 'LinearRegression', pts: [[-1.2, -3], [3, 41]] },
      { kind: 'scatter', color: 'solid', label: 'Data', r: 4.5, pts: [[-0.8, -6.6], [-0.63, 1.5], [-0.46, -6.6], [-0.21, 4.3], [-0.1, -1.1], [0, 4.5], [0.1, 6], [0.57, 100], [0.58, 15.6], [0.72, 9.6], [0.78, 8.1], [0.72, -2.3], [0.8, -3], [0.96, 100], [1.1, -2.8], [1.12, 1.7], [1.27, 5.8], [1.72, 100], [1.9, -6.2], [1.94, -13]] }] } },
  { old: [1135], spec: hullFig({ poly: true, label: 'Nineteen points in the plane. A polygon through the outermost points, the convex hull, encloses all the others.' }) },
  { old: [1136], spec: { type: 'plot', w: 560, h: 400, xlim: [-0.05, 1.05], ylim: [-0.05, 1.05], xticks: [0, 0.2, 0.4, 0.6, 0.8, 1], yticks: [0, 0.2, 0.4, 0.6, 0.8, 1],
    label: 'A hundred random points in the unit square and the diagonal line from (0, 0) to (1, 1). Points above the line, to its left, are one colour; points below it, to its right, another.',
    layers: [{ kind: 'scatter', pts: side, r: 4 }, { kind: 'line', color: 'c1', pts: [[0, 0], [1, 1]] }] } },
  { old: [1137], spec: hullFig({ label: 'Nineteen points scattered in the plane.' }) },
  { old: [1139], spec: hullFig({ label: 'The same nineteen points with a red line between two of them. There are points on both sides of the line, so it is not part of the convex hull.', lines: [{ x1: HP[4][0], y1: HP[4][1], x2: HP[6][0], y2: HP[6][1], kind: 'c1' }] }) },
  { old: [1140], spec: { type: 'plot', w: 640, h: 330, xlim: [-4.2, 3.2], xticks: [-4, -3, -2, -1, 0, 1, 2, 3], yticks: [], label: 'Histogram of 2000 samples from a standard normal distribution: a bell-shaped pile of bars centred at zero.',
    layers: [{ kind: 'bars', color: 'solid', ...hist2000, gap: 0.5 }] } },
  { old: [1141], spec: { type: 'plot', w: 640, h: 330, xlim: [-3.5, 3.5], ylim: [0, 0.45], xticks: [-3, -2, -1, 0, 1, 2, 3], yticks: [], label: 'Estimated density of 2000 samples from a standard normal distribution: a smooth bell curve centred at zero.',
    layers: [{ kind: 'line', color: 'solid', fn: kde(normal2000, bwS), from: -3.5, to: 3.5, n: 140 }] } },
  { old: [1143], spec: { type: 'plot', w: 640, h: 260, xlim: [-2.6, 2.6], xticks: [], yticks: [], grid: false, legend: false, label: 'Six overlapping histograms of samples from Gaussian distributions, drawn side by side in six colours; together they form a wide bell shape.', layers: sixHist } },
  { old: [1145], spec: { ...vrp({ label: 'Thirty-one points in the plane: the depot, marked and labelled, and thirty customers scattered around it.' }), points: dots(VP(24)).map((p, i) => (i === DEPOT ? { ...p, kind: 'hi', r: 8 } : p)), notes: [{ x: dp[0] + 70, y: dp[1] + 26, text: 'depot', cls: 'dg-free', from: [dp[0] + 48, dp[1] + 20], to: [dp[0] + 12, dp[1] + 5] }] } },
  { old: [1146], spec: vrp({ title: 'Length = 5.53', tours: TOURS_A, label: 'A solution of the vehicle routing problem: three tours that all start and end at the central depot, drawn in blue, red and green. Total length 5.53.' }) },
  { old: [1147], spec: vrp({ title: 'Nearest city heuristic', label: 'The thirty-one points of the routing example, with no tours yet.' }) },
  { old: [1148], spec: vrp({ tours: TOURS_A, label: 'Three tours, blue, red and green, that all start and end at the depot, which is the central location where the tours meet.' }) },
  { old: [1149], spec: vrp({ title: 'Length = 5.88', tours: TOURS_B, label: 'A second solution of the routing problem with three tours from the depot, blue, red and green. The blue and green tours cross each other; total length 5.88.' }) },
  { old: [1150], spec: vrp({ title: 'Greedy insertion heuristic', label: 'The thirty-one points of the routing example, with no tours yet.' }) },
  { old: [1177], spec: { type: 'plot', w: 640, h: 300, xlim: [-2, 200], ylim: [0, ROWS], xticks: [0, 36, 72, 108, 144], xfmt: mlab, ycat: Array.from({ length: ROWS }, (_, i) => String(i)), xlabel: 'Time', ylabel: 'Window number', legend: 'tr',
    label: 'Nine rows, one per train-test split of an expanding window. Each row starts with the same first month; the blue training part grows by twelve months per row, and the twelve months after it, in orange, are the forecasting horizon.',
    layers: winLayers } },
  { old: [1179], spec: tsp({ title: 'Meta algorithm step 1', label: 'The thirty points of the travelling salesman example, no tour yet.' }) },
  { old: [1180], spec: (() => { const s = tsp({ lines: [(P) => route(P, OPT, 'solid'), (P) => route(P, HULL, 'muted', { dash: true, thin: true })], label: 'The optimal tour through thirty points as a solid line, and the convex hull as a dashed polygon whose seven corners are numbered 1 to 7 in the order they are visited by the tour.' });
    const P = TP(24); const off = { 1: [-14, -4], 0: [10, -4], 6: [14, 0], 23: [14, 4], 27: [12, 10], 29: [0, 16], 24: [-14, 4] };
    const nm = { 1: 1, 0: 2, 6: 3, 23: 4, 27: 5, 29: 6, 24: 7 };
    s.notes = Object.entries(nm).map(([k, n]) => note(P[k][0] + off[k][0], P[k][1] + off[k][1], String(n), { cls: 'dg-free' }));
    s.h += 36;
    s.shapes = [{ type: 'line', x1: 200, y1: s.h - 20, x2: 228, y2: s.h - 20, kind: 'solid' }, { type: 'text', x: 236, y: s.h - 20, text: 'Optimal tour', cls: 'dg-free', anchor: 'start' }, { type: 'line', x1: 360, y1: s.h - 20, x2: 388, y2: s.h - 20, kind: 'muted', dash: true }, { type: 'text', x: 396, y: s.h - 20, text: 'Convex hull', cls: 'dg-free', anchor: 'start' }];
    return s; })() },
  { old: [1181], spec: tsp({ title: 'Length = 4.72', lines: [(P) => route(P, TOUR2, 'solid')], label: 'A tour through the thirty points as one closed line. Total length 4.72.' }) },
];
