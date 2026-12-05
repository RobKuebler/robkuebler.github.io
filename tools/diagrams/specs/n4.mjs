// Batch n4: plots, tables and formulas for the Hoeffding trees, autoencoders, linear programming, MMM, recursion, streaming, Gaussian NB, embeddings and periodic-function articles.
import { rng } from '../../lib/diagrams-render.mjs';
export const skipped = [
  { id: 1309, reason: 'Output of a real trained model (After training: irregular fit and extrapolation of the trend plus seasonality data); it cannot be redrawn without inventing the measured curve.' },
  { id: 1311, reason: 'Output of a real trained network (sine activation, 100 hidden nodes) with an irregular extrapolation; cannot be redrawn faithfully.' },
  { id: 1312, reason: 'Output of a real trained network (snake activation, 5 hidden nodes) with a chaotic extrapolation; cannot be redrawn faithfully.' },
];

// ---- 251: binomial distribution of the number of heads in 1000 fair flips (exact pmf) ----
const lg = (n) => { let s = 0; for (let i = 2; i <= n; i++) s += Math.log(i); return s; };
const binom = (k, n = 1000, p = 0.5) => Math.exp(lg(n) - lg(k) - lg(n - k) + k * Math.log(p) + (n - k) * Math.log(1 - p));
const ks = Array.from({ length: 141 }, (_, i) => 430 + i);
const heads = { type: 'plot', w: 620, h: 340, xlabel: 'Number of heads', ylabel: 'Probability', margin: { l: 78 }, xlim: [280, 720], ylim: [0, 0.0265], xticks: [300, 350, 400, 450, 500, 550, 600, 650, 700], yticks: [0, 0.005, 0.01, 0.015, 0.02, 0.025], grid: false, legend: false,
  label: 'Histogram of the number of heads in 1000 fair coin flips: a narrow bell curve centred at 500 with almost no probability below 450 or above 550. The highest bar is about 0.025.',
  layers: [{ kind: 'bars', xs: ks, ys: ks.map((k) => binom(k)), width: 1, gap: 0, color: 'c4' }] };

// ---- 257, 260, 263: random noise images, 28 by 28 ----
const noise = (seed, label) => { const u = rng(seed); const z = Array.from({ length: 28 }, () => Array.from({ length: 28 }, () => u())); const cat = Array.from({ length: 28 }, (_, i) => (i % 5 === 0 ? String(i) : ''));
  return { type: 'plot', w: 360, h: 340, xcat: cat, ycat: cat, margin: { l: 40, r: 40, t: 12, b: 34 }, label, layers: [{ kind: 'heat', z }] }; };
const noiseLabel = 'A 28 by 28 grid of random grey values: pure noise that does not look like a digit.';

// ---- linear programming: vitamin C and calories constraints ----
const vit = (S) => 65.2 - 12.78 * S, cal = (S) => 38.5 - 0.64 * S;
const lp = (o, label) => ({ type: 'plot', w: 620, h: 400, xlim: [-0.25, 5], ylim: [-2.5, 80], xticks: [0, 1, 2, 3, 4, 5], yticks: [0, 10, 20, 30, 40, 50, 60, 70, 80], xlabel: '*S*', ylabel: '*A*', legend: 'bl', label,
  layers: [
    { kind: 'band', lo: vit, hi: () => 80, from: 0, to: 5, n: 20, color: 'c1', opacity: 0.2 },
    ...(o.cal ? [{ kind: 'band', lo: cal, hi: () => 80, from: 0, to: 5, n: 20, color: 'c4', opacity: 0.2 }] : []),
    { kind: 'line', fn: vit, from: 0, to: 5, n: 20, color: 'c1', bold: true, label: 'Vitamin C' },
    ...(o.cal ? [{ kind: 'line', fn: cal, from: 0, to: 5, n: 20, color: 'c4', bold: true, label: 'Calories' }] : []),
    ...(o.layers || []),
  ] });
const cross = (x, y) => ({ kind: 'scatter', marker: 'x', pts: [[x, y]], color: 'ink', r: 9 });
const note = (x, y, t, anchor = 'start') => ({ kind: 'text', x, y, text: t, anchor });
const lpVit = lp({ layers: [cross(2.15, 70.5), note(2.78, 70.5, 'enough vitamin C'), { kind: 'arrow', from: [2.76, 70.5], to: [2.3, 70.5] }, cross(1.15, 24.5), note(1.9, 24.5, 'not enough vitamin C'), { kind: 'arrow', from: [1.88, 24.5], to: [1.35, 24.5] }] }, 'Plot of the vitamin C constraint in apples (S, strawberries on the x axis, A, apples on the y axis): the orange line marks exactly enough vitamin C, everything above it is enough. A cross above the line is labelled enough vitamin C, a cross below it not enough vitamin C.');
const lpBoth = lp({ cal: true, layers: [] }, 'Plot of two constraints in strawberries (S) and apples (A): the vitamin C line falls steeply from 65 at S = 0 to about 1 at S = 5, the calories line is almost flat at about 38 down to 35. Both constraints are met above both lines, the overlap is shaded.');
const lpCand = lp({ cal: true, layers: [cross(3, 60), note(3.4, 60, 'some solution candidate'), { kind: 'arrow', from: [3.38, 60], to: [3.14, 60] }] }, 'The same two constraints with one cross at S = 3, A = 60 inside the shaded feasible area, labelled some solution candidate.');
const lpBetter = lp({ cal: true, layers: [cross(3, 60), note(3.4, 60, 'some solution candidate'), { kind: 'arrow', from: [3.38, 60], to: [3.14, 60] }, cross(2.2, 37.2), note(2.2, 22, 'a better solution?', 'middle'), { kind: 'arrow', from: [2.2, 25.5], to: [2.2, 33] }] }, 'The same two constraints with two crosses: the candidate at S = 3, A = 60, and a point where the two lines meet, near S = 2.2 and A = 37, labelled a better solution?');

// ---- 276: marketing mix contributions ----
const mmmPie = { type: 'pie', w: 420, h: 300, slices: [{ label: 'Base', value: 41, color: 'c4' }, { label: 'Web banners', value: 19, color: 'c1' }, { label: 'Radio', value: 14, color: 'c3' }, { label: 'TV', value: 26, color: 'c2' }],
  label: 'Pie chart of the sales contributions: base 41 percent, TV 26 percent, web banners 19 percent, radio 14 percent.' };

// ---- 280, 281, 283: merge sort arrays ----
const arrs = (a, b, label) => ({ type: 'cells', joined: true, cells: [...a, ...b], gap: 0, cw: 56, sep: [a.length - 1], label });

// ---- 287: sampled element frequencies ----
const freq = [0.0500, 0.0499, 0.0501, 0.0500, 0.0500, 0.0499, 0.0497, 0.0496, 0.0499, 0.0500, 0.0501, 0.0499, 0.0496, 0.0502, 0.0499, 0.0502, 0.0501, 0.0500, 0.0499, 0.0500];
const uniform = { type: 'plot', w: 620, h: 340, xlabel: 'Sampled element', ylabel: 'Frequency', xlim: [0, 20], ylim: [0, 0.0535], xcat: freq.map((_, i) => String(i)), yticks: [0, 0.01, 0.02, 0.03, 0.04, 0.05], grid: false, legend: false,
  label: 'Bar chart of how often each of the 20 elements 0 to 19 was sampled: all bars are almost equally high, close to 0.05.',
  layers: [{ kind: 'bars', xs: freq.map((_, i) => i + 0.5), ys: freq, width: 0.8, gap: 0, color: 'c4' }] };

// ---- Gaussian naive Bayes: three classes in the plane ----
const cls = [
  { k: 'c4', name: '1', pts: [[-0.1, 0.4], [0.15, 1.45], [0.97, 2.23], [0.75, 0.12], [0.93, -0.17], [1.77, 0.38], [1.87, -0.98]] },
  { k: 'c1', name: '2', pts: [[2.45, 5.66], [5.05, 4.82], [5.45, 5.33], [5.32, 4.15], [5.87, 4.26], [6.5, 4.8], [7.25, 3.55]] },
  { k: 'c3', name: '3', pts: [[-5.88, 3.02], [-5.38, 4.69], [-5.35, 5.15], [-4.85, 5.38], [-3.77, 6.2], [-3.48, 6.47]] },
];
const fit = cls.map((c) => { const n = c.pts.length, m = [0, 1].map((j) => c.pts.reduce((a, p) => a + p[j], 0) / n), v = [0, 1].map((j) => c.pts.reduce((a, p) => a + (p[j] - m[j]) ** 2, 0) / n); return { k: c.k, m, v, pr: Math.log(n / 20) }; });
const gnb = (x, y) => { let best = null, bs = -Infinity; for (const c of fit) { const s = c.pr + [x, y].reduce((a, t, j) => a - 0.5 * Math.log(2 * Math.PI * c.v[j]) - (t - c.m[j]) ** 2 / (2 * c.v[j]), 0); if (s > bs) { bs = s; best = c.k; } } return best; };
const gnbBase = { type: 'plot', w: 620, h: 340, xlabel: '*x*_1', ylabel: '*x*_2', xlim: [-6.9, 8.3], ylim: [-2, 7.5], xticks: [-6, -4, -2, 0, 2, 4, 6, 8], yticks: [-1, 0, 1, 2, 3, 4, 5, 6, 7], legend: 'br' };
const dots = cls.map((c) => ({ kind: 'scatter', pts: c.pts, color: c.k, r: 6, label: 'Class *c*_' + c.name }));
const gnbPts = { ...gnbBase, label: 'Scatter plot of three classes in the plane: class c1 (lower middle, around x1 = 1, x2 = 1), class c2 (upper right, around x1 = 5.5, x2 = 4.5) and class c3 (upper left, around x1 = -5, x2 = 5). A black point x* sits at (-2, 5) between class c3 and the others.',
  layers: [...dots, { kind: 'scatter', pts: [[-2, 5]], color: 'ink', r: 6 }, { kind: 'text', x: -1.8, y: 4.65, text: '*x**', anchor: 'start' }] };
const gnbReg = { ...gnbBase, legend: false, label: 'The decision regions of the Gaussian naive Bayes classifier: the upper left is class c3, the upper right class c2 and the lower middle class c1, separated by curved boundaries. The training points lie in their regions and three new black points are at (-2, 5), (0, 0) and (6, -0.3).',
  layers: [{ kind: 'field', fn: gnb, nx: 200, ny: 120, opacity: 0.3 }, ...dots.map((d) => ({ ...d, label: undefined })), { kind: 'scatter', pts: [[-2, 5], [0, 0], [6, -0.28]], color: 'ink', r: 6 }] };

// ---- neural networks for periodic functions (plots in the pixel frame of the originals: x right, y up = 458 - y_px) ----
const PW = 617, PH = 458, Y = (py) => PH - py;
const bare = { type: 'plot', w: PW, h: PH, axes: false, grid: false, margin: { l: 4, r: 4, t: 4, b: 4 }, xlim: [0, PW], ylim: [0, PH], legend: 'tr' };
const noisy = (seed, fn, x0, x1, n, sd) => { const u = rng(seed); return Array.from({ length: n }, () => { const x = x0 + (x1 - x0) * u(); return [x, fn(x) + u.normal(0, sd)]; }); };
const sineAt = (mid, amp, per, peak) => (x) => Y(mid - amp * Math.cos(2 * Math.PI * (x - peak) / per));
const noisyData = (seed, fn, x0, x1, n, sd, color = 'c4') => ({ kind: 'scatter', dense: true, pts: noisy(seed, fn, x0, x1, n, sd), color, r: 1.1, opacity: 0.7 });
const sig = (x, lo, hi, c, s) => Y(lo - (lo - hi) / (1 + Math.exp(-(x - c) / s)));

const dataFn = sineAt(235, 140, 280, 100);
const sineData = { ...bare, legend: false, label: 'Noisy data from a sine curve: two full waves with scattered points around the curve.', layers: [noisyData(11, dataFn, 37, 580, 3200, 15)] };
const knots = [[37, 187], [72, 124], [108, 94], [205, 345], [228, 372], [245, 374], [262, 355], [345, 112], [366, 88], [384, 86], [403, 100], [505, 372], [520, 376], [545, 365], [580, 288]];
const fitFig = { ...bare, label: 'The noisy sine data with the fit of a ReLU network, a line made of a few straight segments that follows the two waves of the data roughly.', layers: [noisyData(11, dataFn, 37, 580, 3500, 15), { kind: 'line', pts: knots.map(([x, y]) => [x, Y(y)]), color: 'c1', bold: true, label: 'Model' }] };
const sineExt = (title, f2, label, seed = 12, sd = 13) => ({ ...bare, legend: false, label, layers: [noisyData(seed, f2, 207, 410, 900, sd), { kind: 'line', fn: f2, from: 37, to: 580, n: 540, color: 'c1', thin: true }] });
const oneNode = sineExt('', sineAt(239, 134, 106.25, 123), 'The sine data in the middle with the extrapolation of a network with one sine hidden node: a regular wave of constant height continues to the left and right of the data.');
const stepFn = (amp, c, s) => (x) => (x < 297 ? sig(x + 12, 430, 60, c, s) : x > 321 ? sig(x - 12, 430, 60, c, s) : Y(245 - amp * Math.sin(2 * Math.PI * (x - 297) / 12)));
const stepFig = (amp, s, label, seed) => { const fn = stepFn(amp, 309, s); return { ...bare, legend: false, label, layers: [noisyData(seed, fn, 297, 321, 700, 3), { kind: 'line', fn, from: 37, to: 580, n: 580, color: 'c1', thin: true }] }; };
const sigmoidExt = stepFig(22, 14, 'Extrapolation of a network with sigmoid activation: a short wave where the data lies, then a smooth step that flattens to a constant on both sides.', 13);
const tanhExt = stepFig(13, 14, 'Extrapolation of a network with tanh activation: a short wave where the data lies, then a smooth step that flattens to a constant on both sides.', 14);
const reluFn = (x) => (x < 207 ? Y(430 - (x - 37) * 180 / 170) : x < 410 ? Y(252 - 34 * Math.sin(2 * Math.PI * (x - 209) / 101)) : Y(262 - (x - 410) * 202 / 170));
const reluExt = { ...bare, legend: false, label: 'Extrapolation of a ReLU network: two waves of data in the middle, and to both sides the model continues as a straight rising line.', layers: [noisyData(15, (x) => Y(252 - 34 * Math.sin(2 * Math.PI * (x - 209) / 101)), 207, 410, 2200, 9), { kind: 'line', fn: reluFn, from: 37, to: 580, n: 540, color: 'c1', thin: true }] };

// ---- trend plus seasonality toy data (50 points) ----
const tsd = [0, 5.1, 3.6, 2.4, 4.3, 0.3, 5.2, 9.8, 11.5, 7.9, 11.2, 7.0, 9.7, 14.8, 18.4, 14.2, 16.9, 14.5, 14.3, 19.5, 24.6, 21.5, 22, 22.4, 19.4, 24.5, 29.7, 29.4, 27.0, 30.1, 25.4, 29.3, 34.5, 37, 32.7, 36.3, 32.6, 34, 39.5, 43.6, 39.8, 41.8, 40.5, 38.8, 44, 49.3, 47.4, 46.7, 48, 44.5];
const tsPts = tsd.map((v, i) => [i, v]);
const ts = { type: 'plot', w: 620, h: 340, xlim: [-5, 105], ylim: [-5, 103], xticks: [0, 20, 40, 60, 80, 100], yticks: [0, 20, 40, 60, 80, 100], legend: 'tl',
  label: 'Trend and seasonality decomposition: the toy data (50 points) rises almost linearly from 0 to about 45. The model trend is a straight line rising to about 97 at x = 99, and the model seasonality is a small wave around 0 with a period of about 6.',
  layers: [{ kind: 'line', fn: (x) => 2.4 * Math.sin(2 * Math.PI * x / 6.4), from: 0, to: 99, n: 400, color: 'c4', thin: true, label: 'Model (seasonality)' }, { kind: 'line', fn: (x) => 0.98 * x, from: 0, to: 99, n: 2, color: 'c1', thin: true, label: 'Model (trend)' }, { kind: 'line', pts: tsPts, color: 'c2', thin: true, label: 'Data' }] };
const tsData = { type: 'plot', w: 620, h: 340, xlim: [-2, 51], ylim: [-2, 52], xticks: [0, 10, 20, 30, 40, 50], yticks: [0, 10, 20, 30, 40, 50], legend: false,
  label: 'Toy time series of 50 points: it rises roughly linearly from 0 to about 45 with small up and down wiggles.', layers: [{ kind: 'line', pts: tsPts, color: 'c4', thin: true }] };

export const specs = [
  { old: [1251], spec: heads },
  { old: [1257], spec: noise(21, noiseLabel) },
  { old: [1260], spec: noise(22, noiseLabel) },
  { old: [1263], spec: noise(23, noiseLabel) },
  { old: [1269], spec: lpVit },
  { old: [1270], spec: lpBetter },
  { old: [1272], spec: lpCand },
  { old: [1273], spec: lpBoth },
  { old: [1276], spec: mmmPie },
  { old: [1280], spec: arrs([8, 4, 7, 2], [3, 6, 5, 1], 'The array 8, 4, 7, 2, 3, 6, 5, 1 split into two halves: 8, 4, 7, 2 and 3, 6, 5, 1.') },
  { old: [1281], spec: arrs([2, 4, 7, 8], [1, 3, 5, 6], 'Both halves sorted: 2, 4, 7, 8 and 1, 3, 5, 6.') },
  { old: [1283], spec: { type: 'cells', joined: true, cells: [8, 4, 7, 2, 3, 6, 5, 1], label: 'The initial array: 8, 4, 7, 2, 3, 6, 5, 1.' } },
  { old: [1287], spec: uniform },
  { old: [1289], spec: gnbPts },
  { old: [1291], spec: gnbReg },
  { old: [1299], spec: fitFig },
  { old: [1300], spec: oneNode },
  { old: [1302], spec: sigmoidExt },
  { old: [1303], spec: ts },
  { old: [1305], spec: reluExt },
  { old: [1307], spec: tsData },
  { old: [1308], spec: tanhExt },
  { old: [1310], spec: sineData },
];
