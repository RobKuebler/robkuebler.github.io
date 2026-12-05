// Batch n8: where-machine-learning-meets-cryptography, museum cameras (LP), yay-or-nay (Hoeffding), zero-inflated regression.
import { rng } from '../../lib/diagrams-render.mjs';
const round = (v, k = 1) => Math.round(v * k) / k;

// ---- shared salary toy data (zero-inflated regression); seeded so the output is deterministic ----
const zeroAges = [1, 2, 3, 4, 5, 6, 7, 10, 11, 12, 13, 14, 15, 16, 17, ...Array.from({ length: 20 }, (_, i) => 70 + i), 92, 94, 95, 96, 97, 99];
const salaryPts = (() => {
  const u = rng(7), pts = [];
  for (let i = 0; i < 105; i++) {
    const age = Math.round(18 + u() * 51);
    pts.push([age, Math.max(15000, round(1500 * age + 3000 + u.normal(0, 9500), 100))]);
  }
  return pts;
})();
const salaryAll = [...zeroAges.map((a) => [a, 0]), ...salaryPts];
const ols = (P) => { const n = P.length, mx = P.reduce((s, p) => s + p[0], 0) / n, my = P.reduce((s, p) => s + p[1], 0) / n;
  const b = P.reduce((s, p) => s + (p[0] - mx) * (p[1] - my), 0) / P.reduce((s, p) => s + (p[0] - mx) ** 2, 0); return [my - b * mx, b]; };
const [a1, b1] = ols(salaryPts), [a0, b0] = ols(salaryAll);
const salaryPlot = (layers, label) => ({ type: 'plot', w: 620, h: 340, xlabel: 'Age', ylabel: 'Salary', margin: { l: 80 }, xlim: [-3, 102], ylim: [-5000, 150000], xticks: [0, 20, 40, 60, 80, 100], yticks: [0, 20000, 40000, 60000, 80000, 100000, 120000],
  yfmt: (v) => v.toLocaleString('en-US'), legend: 'tl', label,
  layers: [{ kind: 'scatter', pts: salaryAll, r: 2.8, label: 'Data' }, ...layers] });
const descr = 'Scatter plot of salary against age. People younger than 18 and older than 69 earn zero, everyone in between earns a salary that grows roughly linearly with age, from about 30,000 to over 100,000.';

// ---- toy data "Some data" (input vs output) ----
const someData = (() => { const u = rng(3), pts = []; for (let i = 0; i < 85; i++) { const x = round(-100 + u() * 200, 1); pts.push([x, round(3 * x + u.normal(0, 55), 1)]); } return pts; })();
const [a2, b2] = ols(someData);
const somePlot = (withFit) => ({ type: 'plot', w: 620, h: 340, xlabel: 'Input', ylabel: 'Output', xlim: [-105, 105], ylim: [-340, 410], xticks: [-100, -75, -50, -25, 0, 25, 50, 75, 100], legend: false,
  label: 'Scatter plot of output against input: the points rise roughly along a straight line with some noise' + (withFit ? ', and a straight regression line runs through them.' : '.'),
  layers: [{ kind: 'scatter', pts: someData, r: 3.2 }, ...(withFit ? [{ kind: 'line', fn: (x) => a2 + b2 * x, from: -100, to: 100, n: 2 }] : [])] });

// ---- graph for the independent set / vertex cover figures ----
const GP = { 7: [87, 585], 18: [157, 627], 9: [241, 642], 10: [359, 621], 11: [454, 644], 4: [118, 660], 15: [79, 700], 6: [245, 687], 19: [449, 695], 13: [175, 727], 2: [271, 741], 14: [368, 746], 8: [190, 774], 1: [294, 781], 17: [462, 820], 5: [533, 889], 0: [629, 903], 16: [548, 956], 12: [510, 998], 3: [610, 994] };
const GE = [[7, 18], [18, 6], [4, 9], [9, 10], [10, 11], [11, 19], [4, 15], [15, 13], [13, 6], [13, 2], [13, 8], [6, 14], [2, 14], [8, 1], [1, 14], [14, 19], [14, 17], [17, 5], [5, 0], [5, 16], [16, 12], [16, 3]];
const bigGraph = (green, label) => ({ type: 'graph', w: 600, h: 450, label,
  nodes: Object.entries(GP).map(([id, [x, y]]) => ({ id, x: round((x - 40) * 0.92), y: round((y - 545) * 0.92), r: 19, label: id, kind: green.includes(+id) ? 'solid' : 'soft' })),
  edges: GE.map(([a, b]) => ({ from: String(a), to: String(b), arrow: false })) });
const GREEN = [18, 9, 11, 15, 13, 8, 14, 5, 16];

// ---- Hoeffding minimum sample sizes: n = ln(2/delta) / (2 eps^2) ----
const deltas = [0.01, 0.05, 0.1, 0.15, 0.2], epss = [0.01, 0.02, 0.03, 0.04, 0.05];
const nMin = epss.map((e) => deltas.map((d) => Math.ceil(Math.log(2 / d) / (2 * e * e))));

export const specs = [
  { old: [585], spec: { type: 'points', w: 540, h: 300, label: 'A Venn diagram with two overlapping circles, cryptography on the left and machine learning on the right. The small overlap in the middle is marked as the spot where this article lives.',
    shapes: [{ type: 'ellipse', cx: 160, cy: 140, rx: 130, ry: 130, kind: 'c4', bold: true }, { type: 'ellipse', cx: 380, cy: 140, rx: 130, ry: 130, kind: 'c2', bold: true },
      { type: 'text', x: 100, y: 140, text: 'Cryptography', cls: 'dg-nl' }, { type: 'text', x: 437, y: 140, text: 'Machine learning', cls: 'dg-nl' }],
    points: [{ x: 270, y: 140, r: 7, kind: 'hi' }], notes: [{ x: 270, y: 285, text: 'You are here', cls: 'dg-free', from: [270, 272], to: [270, 152] }] } },
  { old: [1457], spec: bigGraph([], 'An undirected graph with 20 nodes, numbered 0 to 19, connected by 22 edges in an irregular layout.') },
  { old: [598], spec: { type: 'graph', w: 560, h: 340, label: 'A small undirected graph with five nodes: nodes 0, 1, 2 and 3 form a square (0-1, 1-3, 3-2, 2-0), and node 4 hangs off node 3.',
    nodes: [{ id: '1', x: 200, y: 40, label: '1' }, { id: '0', x: 60, y: 170, label: '0' }, { id: '3', x: 340, y: 170, label: '3' }, { id: '4', x: 520, y: 170, label: '4' }, { id: '2', x: 200, y: 300, label: '2' }].map((n) => ({ ...n, r: 22 })),
    edges: [['0', '1'], ['1', '3'], ['0', '2'], ['2', '3'], ['3', '4']].map(([from, to]) => ({ from, to, arrow: false })) } },
  { old: [1459], spec: bigGraph(GREEN, 'The same 20-node graph as before, with the nine nodes 5, 8, 9, 11, 13, 14, 15, 16 and 18 highlighted in green as the solution.') },
  { old: [1461], spec: { type: 'plot', w: 620, h: 340, xlabel: 'Mean (%)', ylabel: 'Frequency', xlim: [51.5, 68.5], ylim: [0, 1800], xticks: [52.5, 55, 57.5, 60, 62.5, 65, 67.5], yticks: [0, 200, 400, 600, 800, 1000, 1200, 1400, 1600], xfmt: (v) => v + '%', legend: false,
    label: 'Histogram of simulated sample means in percent: a bell-shaped distribution centred at about 60 percent, ranging from about 52 to 67 percent, with the tallest bar near 1700.',
    layers: [{ kind: 'bars', xs: Array.from({ length: 17 }, (_, i) => round(53.25 + i * 0.828, 100)), ys: [20, 50, 95, 210, 440, 690, 965, 1690, 1460, 1390, 1160, 830, 510, 275, 150, 65, 15], width: 0.828, gap: 0 }] } },
  { old: [1463], spec: { type: 'plot', w: 560, h: 340, xlabel: '*δ*', ylabel: '*ε*', xcat: deltas.map((d) => Math.round(d * 100) + '%'), ycat: epss.map((e) => Math.round(e * 100) + '%'), legend: false,
    label: 'Heat map of the minimum sample sizes from the Hoeffding bound. Rows are the error ε from 1 to 5 percent, columns are the failure probability δ from 1 to 20 percent. The sample size is largest, 26,492, for ε = 1% and δ = 1%, and smallest, 461, for ε = 5% and δ = 20%.',
    layers: [{ kind: 'heat', z: nMin.map((r) => r.map(Math.log)), labels: true, fmt: (v) => String(Math.round(Math.exp(v))) }] } },
  { old: [1466], spec: salaryPlot([], descr) },
  { old: [1467], spec: salaryPlot([{ kind: 'line', pts: [[0, 0], [17, 0], [17.6, 31000], [69, 107000], [69.6, 0], [99, 0]], bold: true, label: 'Zero-inflated regressor fit (SVM / linear regression)' }], descr + ' A zero-inflated regressor fit follows the zeros outside ages 18 to 69 and a rising line inside.') },
  { old: [1468], spec: somePlot(true) },
  { old: [1469], spec: salaryPlot([{ kind: 'line', pts: [[0, 0], [17, 0], [17.6, 36500], [70, 98000], [70.6, 0], [99, 0]], bold: true, label: 'Zero-inflated regressor fit (SVM / linear regression)' }], descr + ' A second zero-inflated regressor fit follows the zeros outside ages 18 to 70 and a rising line inside.') },
  { old: [1470], spec: salaryPlot([{ kind: 'step', pts: [[0, 0], [17.5, 32500], [22, 42000], [29, 53000], [37, 67500], [48.5, 85000], [61, 104500], [69.5, 0], [99, 0]], bold: true, label: 'Decision tree fit (max_​depth=4)' }], descr + ' A decision tree fit with depth 4 follows the data as a staircase of constant pieces, zero outside ages 18 to 69.') },
  { old: [1471], spec: salaryPlot([{ kind: 'line', fn: (x) => a1 + b1 * x, from: 18, to: 69, n: 2, bold: true, label: 'Linear regression fit' }], descr + ' A linear regression line fitted only to the people with a salary rises with age.') },
  { old: [1472], spec: somePlot(false) },
  { old: [1473], spec: salaryPlot([{ kind: 'line', fn: (x) => a0 + b0 * x, from: 0, to: 99, n: 2, bold: true, label: 'Linear regression fit' }], descr + ' A linear regression line fitted to all points, zeros included, is almost flat at about 38,000 and fits nothing well.') },
  { old: [1474], spec: { type: 'graph', w: 640, h: 300, label: 'Prediction time. The input x goes into a classifier C that asks whether the output should be zero. If C(x) = 1 (yes), the output is 0. If C(x) = 0 (no), x goes on to a regressor R, and the output is R(x).',
    nodes: [{ id: 'x', x: 40, y: 80, r: 24, label: '*x*' }, { id: 'C', x: 250, y: 80, shape: 'box', w: 230, h: 66, label: ['Classifier $C$', 'Should the output be zero?'], kind: 'soft' },
      { id: 'R', x: 560, y: 80, shape: 'box', w: 150, h: 50, label: 'Regressor $R$', kind: 'soft' },
      { id: 'z', x: 250, y: 245, r: 24, label: '0' }, { id: 'o', x: 560, y: 245, r: 28, label: '$R(x)$' }],
    edges: [{ from: 'x', to: 'C' }, { from: 'C', to: 'R', label: '$C(x)=0$ (no)', labelAt: [425, 56] }, { from: 'C', to: 'z', label: '$C(x)=1$ (yes)', labelAt: [335, 168] }, { from: 'R', to: 'o' }] } },
];
export const skipped = [];
