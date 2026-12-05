// Batch n1: plots, tables and small diagrams for the Bayesian / MMM / search / recommender articles.
import { rng } from '../../lib/diagrams-render.mjs';

// ---------- helpers ----------
const lg = (z) => { // log-gamma (Lanczos)
  const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
  let y = z, x = z, t = x + 5.5; t -= (x + 0.5) * Math.log(t);
  let s = 1.000000000190015; for (const k of c) s += k / ++y;
  return -t + Math.log(2.5066282746310005 * s / x);
};
const betaPdf = (a, b) => { const k = lg(a + b) - lg(a) - lg(b); return (x) => (x <= 0 || x >= 1 ? 0 : Math.exp(k + (a - 1) * Math.log(x) + (b - 1) * Math.log(1 - x))); };
const normPdf = (m, s) => (x) => Math.exp(-0.5 * ((x - m) / s) ** 2) / (s * Math.sqrt(2 * Math.PI));
const pct = (v) => Math.round(v * 100) + '%';
const grid = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
const theta = '*θ*';

// the 20 data points of the linear regression article (read off the original figures)
const DATA = [[-1.65, -3.78], [-1.57, -2.24], [-1.37, -2.78], [-1.31, -0.54], [-0.32, 1.39], [-0.24, 2.3], [-0.28, 0.62], [-0.23, -0.5], [-0.22, 1.54], [0.17, 1.47], [0.35, 4.5], [0.38, 1.3], [0.53, 3.3], [0.66, 5.0], [0.93, 6.3], [1.11, 6.25], [1.15, 6.25], [1.26, 6.7], [1.54, 6.5], [1.61, 7.3]];
const regBase = { w: 620, h: 340, xlim: [-3.3, 3.3], ylim: [-13.5, 16], xticks: [-3, -2, -1, 0, 1, 2, 3], yticks: [-10, -5, 0, 5, 10, 15], xlabel: '*x*', ylabel: '*y*', legend: 'tl' };
const dataLayer = { kind: 'scatter', pts: DATA, r: 3.5, color: 'ink', label: 'Data' };

// beta-posterior curves of the coin article: 57 heads in 100 tosses; prior Beta(a,b) -> posterior Beta(a+57, b+43)
const coin = (a, b, n = 100, k = 57) => betaPdf(a + k, b + n - k);
const coinPanel = (title, fn, extra = {}) => ({ title, xlim: [-0.03, 1.03], xticks: [0, 0.2, 0.4, 0.6, 0.8, 1], xfmt: (v) => String(v), xlabel: theta, margin: { l: 36, r: 10, b: 46, t: 32 }, layers: [{ kind: 'line', fn, from: 0.0005, to: 0.9995, n: 400, color: 'solid' }], ...extra });
const PRIORS = [['"The coin is about fair"', [9, 9]], ['"The coin is biased towards 0"', [1, 10]], ['"The coin is biased towards 0 or 1"', [0.5, 0.5]], ['"I don\'t know at all"', [1, 1]]];

// ---------- sudoku (two figures) ----------
const SUDOKU = ['53..7....', '6..195...', '.98....6.', '8...6...3', '4..8.3..1', '7...2...6', '.6....28.', '...419..5', '....8..79'];
function sudoku(label, filled) {
  const c = 38, o = 12, n = 9, paths = [], notes = [], boxes = [];
  for (let i = 0; i <= n; i++) {
    const big = i % 3 === 0;
    paths.push({ pts: [[o, o + i * c], [o + n * c, o + i * c]], bold: big, thin: !big }, { pts: [[o + i * c, o], [o + i * c, o + n * c]], bold: big, thin: !big });
  }
  SUDOKU.forEach((row, r) => [...row].forEach((ch, k) => { if (ch !== '.') notes.push({ x: o + (k + 0.5) * c, y: o + (r + 0.5) * c, text: ch, cls: 'dg-nl' }); }));
  if (filled) boxes.push({ x: o + 6.5 * c, y: o + 3.5 * c, w: c - 6, h: c - 6, kind: 'hi', label: '4' });
  return { type: 'stage', w: o * 2 + n * c, h: o * 2 + n * c, label, paths, notes, boxes };
}

// ---------- to-do list (DFS stack vs BFS queue) ----------
function todo(label, bfs) {
  const N = ['Next (a)', 'Next (b)', 'Next (c)'], NN = N.map((t) => 'Next ' + t), NNN = N.map((t) => 'Next Next ' + t);
  const panels = [{ x: 150, y: 180, w: 280, h: 340, kind: 'plain' }];
  const row = (rows, caption) => ({ caption, panels, notes: rows.map(([t, done], i) => ({ x: 36, y: 74 + i * 24, text: t, anchor: 'start', cls: done ? 'dg-free dg-strike' : 'dg-nl' })) });
  const D = (a, ...b) => [a, b.length ? true : false];
  const L = (arr, done = []) => arr.map((t, i) => [t, done.includes(i)]);
  const frames = bfs ? [
    row([['Start', 0]], 'We start with the start state'),
    row([['Start', 1]], 'Take the first item'),
    row([['Start', 1], ...L(N)], 'Add its successors at the end'),
    row([['Start', 1], ...L(N, [0])], 'Take the first item again'),
    row([['Start', 1], ...L(N, [0]), ...L(NN)], 'Add its successors at the end'),
    row([['Start', 1], ...L(N, [0, 1]), ...L(NN)], 'The next item is still on level 1'),
    row([['Start', 1], ...L(N, [0, 1]), ...L(NN), ...L(NNN)], 'Add its successors at the end'),
    row([['Start', 1], ...L(N, [0, 1, 2]), ...L(NN), ...L(NNN), ['...', 0]], 'Level 1 is done before level 2 starts'),
  ] : [
    row([['Start', 0]], 'We start with the start state'),
    row([['Start', 1]], 'Take the last item'),
    row([['Start', 1], ...L(N)], 'Add its successors at the end'),
    row([['Start', 1], ...L(N, [2])], 'Take the last item again'),
    row([['Start', 1], ...L(N, [2]), ...L(NN)], 'Add its successors at the end'),
    row([['Start', 1], ...L(N, [2]), ...L(NN, [2])], 'Take the last item again'),
    row([['Start', 1], ...L(N, [2]), ...L(NN, [2]), ...L(NNN)], 'Add its successors at the end'),
    row([['Start', 1], ...L(N, [2]), ...L(NN, [2]), ...L(NNN, [2]), ['...', 0]], 'Next (a) and Next (b) keep waiting'),
  ];
  return { type: 'stage', w: 300, h: 390, step: 2, label, notes: [{ x: 150, y: 40, text: 'To-do list', cls: 'dg-big' }], frames };
}

// ---------- hierarchical models (plate diagrams) ----------
function plates() {
  const nd = (id, x, y, a, b, kind = 'soft', w = 124) => ({ id, x, y, shape: 'box', w, h: 52, kind, label: [a, '~ ' + b] });
  const nodes = [
    nd('p_s', 88, 75, 'slope', 'Normal'), nd('p_n', 232, 75, 'noise', 'Exponential'), nd('p_o', 160, 172, 'obs', 'Normal', 'solid'),
    nd('u_s', 408, 75, 'slope', 'Normal'), nd('u_n', 552, 75, 'noise', 'Exponential'), nd('u_o', 480, 172, 'obs', 'Normal', 'solid'),
    nd('h_m', 180, 322, '*μ*_{slope}', 'Normal'), nd('h_g', 324, 322, '*σ*_{slope}', 'Exponential'), nd('h_s', 252, 420, 'slope', 'Normal'), nd('h_n', 450, 420, 'noise', 'Exponential'), nd('h_o', 351, 520, 'obs', 'Normal', 'solid'),
  ];
  const e = (from, to) => ({ from, to });
  const plate = (x, y, n) => [{ type: 'rect', x: x - 70, y: y - 38, w: 140, h: 86, r: 12 }, { type: 'text', x: x + 62, y: y + 38, text: n, anchor: 'end', cls: 'dg-free' }];
  return {
    type: 'graph', w: 640, h: 590, nodes, edges: [e('p_s', 'p_o'), e('p_n', 'p_o'), e('u_s', 'u_o'), e('u_n', 'u_o'), e('h_m', 'h_s'), e('h_g', 'h_s'), e('h_s', 'h_o'), e('h_n', 'h_o')],
    label: 'Three model diagrams. Pooled: one slope and one noise term generate all 355 observations. Unpooled: each of 8 groups has its own slope, plus one shared noise term. Hierarchical (partially pooled): the 8 slopes come from a common normal distribution with mean mu and spread sigma, plus one shared noise term.',
    shapes: [...plate(160, 172, '355'), ...plate(408, 75, '8'), ...plate(480, 172, '355'), ...plate(252, 420, '8'), ...plate(351, 520, '355')],
    labels: [
      { x: 160, y: 18, text: 'Pooled', cls: 'dg-big' }, { x: 480, y: 18, text: 'Unpooled', cls: 'dg-big' }, { x: 320, y: 262, text: 'Hierarchical (partially pooled)', cls: 'dg-big' },
    ],
  };
}

export const skipped = [];
export const specs = [
  { old: [1014], spec: { type: 'plot', label: 'Line chart: the probability of being a fortune teller after n correct guesses rises from almost 0 at n = 1 along an S-curve, passes 50 percent near n = 10 and reaches nearly 100 percent at n = 19.',
    xlim: [0.4, 19.6], ylim: [-0.04, 1.03], xticks: grid(1, 19, 18), yticks: grid(0, 1, 10), yfmt: pct, xlabel: '*n*', ylabel: '*p*(fortune teller | *n* right)', margin: { l: 70, r: 12 },
    layers: [{ kind: 'line', pts: grid(1, 19, 18).map((n) => [n, 0.001 / (0.001 + 0.999 * 2 ** -n)]), color: 'solid' }] } },
  { old: [1018], spec: { type: 'plot', w: 620, h: 420, label: 'Scatter plot of twenty numbered cities placed irregularly in a rectangle about 400 by 350 units.', xlim: [-8, 418], ylim: [-12, 372], xticks: grid(0, 400, 8), yticks: grid(0, 350, 7),
    layers: [{ kind: 'scatter', r: 12, color: 'solid', pts: [[35, 50], [113, 213], [82, 281], [322, 340], [256, 351], [160, 25], [322, 145], [12, 349], [281, 21], [241, 9], [397, 153], [182, 304], [153, 257], [275, 190], [242, 75], [19, 229], [303, 351], [39, 309], [383, 79], [226, 342]], labels: Array.from({ length: 20 }, (_, i) => String(i)) }] } },
  { old: [1024], spec: { type: 'plot', label: 'Saturation curve 1 minus exp(-0.7 x): it starts at 0, rises steeply and flattens out towards 1 as the original spending grows from 0 to 10.',
    xlim: [-0.4, 10.4], ylim: [-0.04, 1.05], xticks: [0, 2, 4, 6, 8, 10], yticks: [0, 0.2, 0.4, 0.6, 0.8, 1], yfmt: (v) => v.toFixed(1), xlabel: 'Original spendings', ylabel: 'Saturated spendings', layers: [{ kind: 'line', fn: (x) => 1 - Math.exp(-0.7 * x), from: 0, to: 10, n: 100, color: 'solid' }] } },
  { old: [1025], spec: { type: 'plotgrid', w: 640, h: 250, label: 'Three bar charts of the carryover effect by lag from 0 to 5 weeks. TV: 100 percent at lag 0, then about 52, 28, 14 and 8 percent. Radio and banners: 100 percent at lag 0 and nothing afterwards.',
    panels: [['TV', [1, 0.525, 0.276, 0.145, 0.076, 0]], ['Radio', [1, 0, 0, 0, 0, 0]], ['Banners', [1, 0, 0, 0, 0, 0]]].map(([title, ys], i) => ({ title, xlim: [-0.6, 5.6], ylim: [0, 1.05], xticks: [0, 1, 2, 3, 4, 5], yticks: [0, 0.2, 0.4, 0.6, 0.8, 1], yfmt: pct, noyl: i > 0, margin: i ? { l: 12, r: 10, b: 52 } : { l: 56, r: 10, b: 52 }, xlabel: i ? undefined : 'Lag', ylabel: i ? undefined : 'Effect',
      layers: [{ kind: 'bars', xs: [0, 1, 2, 3, 4, 5], ys, width: 0.8, color: 'solid' }] })) } },
  { old: [1026], spec: { type: 'plotgrid', w: 640, h: 250, label: 'Three line charts of saturated spending against spending from 0 to 15000. TV: nearly straight line up to 0.2. Radio: curve that flattens towards 0.95. Banners: jumps almost immediately to 1.',
    panels: [['TV', 1.5e-5], ['Radio', 1.94e-4], ['Banners', 0.012]].map(([title, a], i) => ({ title, xlim: [-600, 15600], ylim: [-0.03, 1.05], xticks: [0, 5000, 10000, 15000], xfmt: (v) => (v ? v / 1000 + 'k' : '0'), yticks: [0, 0.2, 0.4, 0.6, 0.8, 1], yfmt: (v) => v.toFixed(1), noyl: i > 0, margin: i ? { l: 12, r: 10, b: 52 } : { l: 56, r: 10, b: 52 }, xlabel: i ? undefined : 'Spending', ylabel: i ? undefined : 'Saturated spending',
      layers: [{ kind: 'line', fn: (x) => 1 - Math.exp(-a * x), from: 0, to: 15000, n: 1500, color: 'solid' }] })) } },
  { old: [1063], spec: { type: 'plot', label: 'Density of a Beta distribution with a = 1 and b = 99: a very high spike at 0 that drops to almost nothing by about 0.05, so small conversion rates are favoured.',
    xlim: [-0.04, 1.04], ylim: [-3, 104], xticks: [0, 0.2, 0.4, 0.6, 0.8, 1], yticks: [0, 20, 40, 60, 80, 100], xfmt: (v) => String(v), layers: [{ kind: 'line', fn: betaPdf(1, 99), from: 0.0001, to: 0.9999, n: 600, color: 'solid' }] } },
  { old: [1064], spec: { type: 'plot', label: 'Densities of three Beta distributions: a=2, b=8 peaks near 0.12; a=4, b=1 rises towards 1; a=3, b=3 is a symmetric hump around 0.5.',
    xlim: [-0.04, 1.04], ylim: [-0.1, 6.4], xticks: [0, 0.2, 0.4, 0.6, 0.8, 1], xfmt: (v) => String(v), yticks: [0, 1, 2, 3, 4], legend: 'tr',
    layers: [[2, 8], [4, 1], [3, 3]].map(([a, b]) => ({ kind: 'line', fn: betaPdf(a, b), from: 0.0001, to: 0.9999, n: 300, label: '*a* = ' + a + ', *b* = ' + b })) } },
  { old: [1065], spec: { type: 'plot', w: 620, h: 280, label: 'Two overlapping bell curves centred at about the same value: A is tall and narrow, B is low and wide.', noaxes: true, axes: false, grid: false, xlim: [-8, 8], ylim: [0, 0.43],
    layers: [{ kind: 'band', lo: () => 0, hi: normPdf(-0.35, 1), from: -8, to: 8, n: 300, color: 'solid', opacity: 0.4 }, { kind: 'band', lo: () => 0, hi: normPdf(0.35, 2), from: -8, to: 8, n: 300, color: 'c1', opacity: 0.4 },
      { kind: 'line', fn: normPdf(-0.35, 1), from: -8, to: 8, n: 300, color: 'solid', thin: true }, { kind: 'line', fn: normPdf(0.35, 2), from: -8, to: 8, n: 300, color: 'c1', thin: true },
      { kind: 'text', x: -0.35, y: 0.33, text: 'A' }, { kind: 'text', x: 1.2, y: 0.13, text: 'B' }] } },
  { old: [104], spec: plates() },
  { old: [1084], spec: { type: 'plot', label: 'Density of the exponential distribution for lambda = 1, 2 and 8 on 0 to 1; the larger lambda, the higher the start at 0 and the faster the decay. The formula f(x) = lambda e^(-lambda x) is written in the plot.',
    xlim: [-0.05, 1.05], ylim: [-0.3, 8.4], xticks: [0, 0.2, 0.4, 0.6, 0.8, 1], xfmt: (v) => String(v), yticks: [0, 1, 2, 3, 4, 5, 6, 7, 8], xlabel: '*x*', ylabel: 'Density', legend: 'tr',
    layers: [1, 2, 8].map((l) => ({ kind: 'line', fn: (x) => l * Math.exp(-l * x), from: 0, to: 1, n: 200, label: '*λ* = ' + l })).concat([{ kind: 'text', x: 0.58, y: 4.6, text: '$f(x) = \\lambda e^{-\\lambda x}$' }]) } },
  { old: [1085], spec: { type: 'plot', ...regBase, label: 'Regression on the 20 data points: the prediction mean is a rising straight line; a light band of about four units either side marks the uncertainty interval (mean plus and minus 3 standard deviations) and contains almost all points.',
    layers: [{ kind: 'band', lo: (x) => 3.2 * x + 2.19 - 4, hi: (x) => 3.2 * x + 2.19 + 4, from: -3, to: 3, n: 60, color: 'solid', opacity: 0.25, label: 'Uncertainty interval (*μ* ± 3*σ*)' }, { kind: 'line', fn: (x) => 3.2 * x + 2.19, from: -3, to: 3, n: 60, color: 'solid', label: 'Prediction mean' }, dataLayer] } },
  { old: [1086], spec: { type: 'plot', ...regBase, label: 'The 20 data points with the least-squares line y = 3.20 x + 2.19 through them.',
    layers: [{ kind: 'line', fn: (x) => 3.2 * x + 2.19, from: -3, to: 3, n: 2, color: 'solid', label: '*y* = 3.20 · *x* + 2.19' }, dataLayer] } },
  { old: [1087], spec: { type: 'plot', ...regBase, xlim: [-3, 3], label: 'Scatter plot of 20 data points with a clear upward trend: y grows from about -4 at x = -1.6 to about 7 at x = 1.6.', layers: [dataLayer] } },
  { old: [1088], spec: { type: 'plot', w: 620, h: 280, label: 'Densities of the normal, Student t and Cauchy distributions, all centred at 0: the normal has the highest peak and the thinnest tails, the Cauchy has the lowest peak and the heaviest tails.', noaxes: true, axes: false, grid: false, xlim: [-8.6, 8.6], ylim: [-0.01, 0.43],
    layers: [{ kind: 'line', fn: normPdf(0, 1), from: -8.6, to: 8.6, n: 400, label: 'Normal' }, { kind: 'line', fn: (x) => 0.36755 * (1 + x * x / 3) ** -2, from: -8.6, to: 8.6, n: 400, label: "Student's t" }, { kind: 'line', fn: (x) => 1 / (Math.PI * (1 + x * x)), from: -8.6, to: 8.6, n: 400, label: 'Cauchy' }] } },
  { old: [1093], spec: { type: 'plot', label: 'Three bell curves over p from 0 to 1: the prior peaks at 0.5, the likelihood is narrower and peaks at 0.8, and the posterior is the narrowest and tallest, peaking between them at about 0.65.',
    xlim: [-0.04, 1.04], ylim: [-0.3, 10.8], xticks: [0, 0.2, 0.4, 0.6, 0.8, 1], xfmt: (v) => String(v), yticks: [0, 2, 4, 6, 8, 10], xlabel: '*p*', legend: 'tl',
    layers: [{ kind: 'line', fn: normPdf(0.5, 0.0798), from: 0, to: 1, n: 400, color: 'solid', label: 'Prior' }, { kind: 'line', fn: normPdf(0.8, 0.0499), from: 0, to: 1, n: 400, color: 'c1', label: 'Likelihood' }, { kind: 'line', fn: normPdf(0.65, 0.0399), from: 0, to: 1, n: 400, color: 'hi', label: 'Posterior (the Bayesian result)' }] } },
  { old: [1098], spec: { type: 'plotframes', w: 620, h: 300, step: 1.8, label: 'Posterior distribution of the coin bias theta after 100, 200, 300, 400 and 500 tosses: the curve stays centred near 0.56 but becomes narrower and taller with every batch of tosses.',
    frames: [[100, 57], [200, 112], [300, 167], [400, 221], [500, 276]].map(([n, k]) => ({ title: n + ' tosses', xlim: [-0.03, 1.03], ylim: [-0.5, 19], xticks: [0, 0.2, 0.4, 0.6, 0.8, 1], xfmt: (v) => String(v), yticks: [0, 5, 10, 15], xlabel: theta,
      layers: [{ kind: 'line', fn: betaPdf(1 + k, 1 + n - k), from: 0.0005, to: 0.9995, n: 500, color: 'solid' }] })) } },
  { old: [1099], spec: { type: 'plotgrid', w: 640, h: 230, cols: 2, label: 'Four posterior densities of theta after 100 tosses, one for each prior belief (about fair, biased towards 0, biased towards 0 or 1, no idea). All four are narrow peaks near 0.52 to 0.57, so the prior hardly matters here.',
    panels: PRIORS.map(([t, [a, b]]) => coinPanel(t, coin(a, b), { ylim: [-0.4, 10], yticks: [0, 2, 4, 6, 8] })) } },
  { old: [1100], spec: { type: 'plot', w: 620, h: 280, label: 'Posterior density of theta: a single bell curve peaking at about 0.57 with height about 8.', xlim: [-0.03, 1.03], ylim: [-0.4, 9], xticks: [0, 0.2, 0.4, 0.6, 0.8, 1], xfmt: (v) => String(v), yticks: [0, 2, 4, 6, 8], xlabel: theta,
    layers: [{ kind: 'line', fn: coin(1, 1), from: 0.0005, to: 0.9995, n: 500, color: 'solid' }] } },
  { old: [1101], spec: { type: 'plotgrid', w: 640, h: 230, cols: 2, label: 'Four prior densities of theta: "about fair" is a hump at 0.5, "biased towards 0" falls from a high value at 0, "biased towards 0 or 1" is U-shaped, and "I do not know at all" is flat.',
    panels: PRIORS.map(([t, [a, b]], i) => coinPanel(t, betaPdf(a, b), { ylim: [[-0.2, 4], [-0.5, 10.5], [-0.1, 3.1], [-0.05, 1.2]][i], yticks: [[0, 1, 2, 3], [0, 2, 4, 6, 8, 10], [0, 1, 2, 3], [0, 0.2, 0.4, 0.6, 0.8, 1]][i] })) } },
  { old: [1054], spec: todo('Step-by-step to-do list for depth-first search: the last added item is always taken first, so the list keeps growing deeper while Next (a) and Next (b) wait.', false) },
  { old: [1057], spec: todo('Step-by-step to-do list for breadth-first search: the first added item is always taken first, so all items of one level are done before the next level.', true) },
  { old: [1059], spec: sudoku('Sudoku puzzle: a 9 by 9 grid with 30 given digits and the rest of the cells empty.', false) },
  { old: [1056], spec: sudoku('The same sudoku puzzle with one extra digit, a 4, written into the first cell of the seventh column in the fourth row.', true) },
];
