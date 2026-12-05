// n7: figures for tarnet..., balls-into-bins, EBM, recommender metrics, decision tree, kNN, bagging.
// Data read off the original pictures (pixel centres mapped back through the axes); the underlying data in the
// articles is simulated/toy data, so this reproduces its shape rather than inventing new numbers.
import { rng } from '../../lib/diagrams-render.mjs';

// ---------- decision tree article: 100 toy points, class 1 where x2 < 0 and x1 > 0 ----------
const DT0 = [[0.98,2.25],[-1.71,1.96],[-1.18,1.95],[-0.5,1.94],[-0.87,1.92],[1.49,1.9],[-0.44,1.86],[0.01,1.79],[-0.07,1.72],[-0.74,1.55],[1.92,1.49],[1.53,1.48],[0.14,1.46],[2.16,1.35],[0.29,1.33],[-0.41,1.23],[1.23,1.21],[-0.92,1.13],[-1.08,1.06],[0.2,0.99],[-1.27,0.98],[2.38,0.95],[0.61,0.93],[-1.17,0.91],[1.87,0.91],[-1.23,0.85],[0.77,0.83],[-0.27,0.81],[-1.26,0.79],[0.35,0.72],[-1.04,0.69],[-0.64,0.69],[-2.56,0.66],[0.16,0.64],[-0.77,0.55],[-1.64,0.47],[-1.5,0.45],[-0.03,0.44],[-0.11,0.42],[0.67,0.42],[0.12,0.41],[0.15,0.39],[1.76,0.41],[-0.9,0.4],[0.44,0.34],[0.92,0.33],[1.19,0.33],[0.06,0.31],[-1.3,0.28],[-0.35,0.17],[0.73,0.14],[0.76,0.13],[0.95,0.1],[-0.32,0.07],[-1.11,0.06],[-0.91,0.06],[-0.68,0.04],[-0.46,0.03],[-0.7,-0.14],[-1.62,-0.2],[-0.39,-0.29],[-0.68,-0.35],[-0.64,-0.35],[-1.15,-0.43],[-0.51,-0.43],[-1.32,-0.45],[-0.88,-0.57],[-0.1,-0.65],[-0.81,-0.68],[-0.42,-0.74],[-0.75,-0.82],[-0.04,-1.16],[-0.51,-1.17],[-0.36,-1.36],[-1.05,-1.41],[-1,-1.53],[-0.82,-1.72],[-0.89,-1.97],[-2.93,-2.01],[-0.65,-2.21]];
const DT1 = [[0.95,-0.14],[0.52,-0.16],[0.04,-0.18],[1.18,-0.17],[0.57,-0.2],[1.49,-0.19],[0.17,-0.39],[0.85,-0.64],[0.4,-0.68],[0.86,-0.73],[0.31,-0.84],[1.87,-0.97],[1.13,-1.07],[0.37,-1.09],[0.4,-1.08],[1.14,-1.22],[1.88,-1.34],[2.27,-1.44],[0.46,-1.53],[0.62,-1.59]];
const dtPoints = [{ kind: 'scatter', pts: DT0, color: 'solid', r: 3.5 }, { kind: 'scatter', pts: DT1, color: 'c1', r: 3.5 }];
const XL = [-2.8, 2.65], YL = [-2.4, 2.5];
const dtPlot = (label, layers = []) => ({ type: 'plot', w: 640, h: 420, label, xlim: XL, ylim: YL, xticks: [-2, -1, 0, 1, 2], yticks: [-2, -1, 0, 1, 2], xlabel: '*x*_1', ylabel: '*x*_2', legend: false, layers: [...layers, ...dtPoints] });
const splitH = { kind: 'line', pts: [[XL[0], 0], [XL[1], 0]], dash: true, bold: true, color: 'ink' };
const splitV = { kind: 'line', pts: [[0, YL[0]], [0, 0]], dash: true, bold: true, color: 'ink' };
const word = (x, y, text, c) => ({ kind: 'text', x, y, text, cls: 'dg-caption dg-tc' + c });
const DTDESC = 'Scatter plot of 100 points in the plane of x1 and x2. Most are class 0; the 20 class 1 points all lie below zero in x2 and to the right of zero in x1.';

// ---------- kNN article ----------
const MALE = [[199.54,104.62],[202.74,103.33],[187.76,102.8],[192.32,102.04],[181.6,100.22],[188.67,99.99],[198.71,99.15],[194.75,97.63],[183.8,96.42],[194.6,95.43],[195.36,96.12],[176.5,95.66],[202.43,95.28],[192.02,95.13],[189.51,95.05],[197.64,94.37],[184.03,93.91],[184.49,93.08],[186.54,93.91],[176.96,93.76],[189.81,92.32],[175.59,91.33],[177.86,91.17],[178.49,90.69],[183.35,89.66],[184.11,90.27],[187.6,89.74],[194.98,89.28],[174.9,89.21],[165.78,88.98],[171.1,87.92],[181.44,87.38],[170.14,87.3],[183.12,87],[178.09,86.17],[179.02,86.32],[171.48,86.02],[180.46,85.87],[181.6,84.95],[169.73,82.79],[176.12,82.68],[163.32,82.64],[181.22,81.99],[154.45,80.85],[172.55,80.09],[165.48,79.34],[160.15,72.43]];
const FEMALE = [[170.42,92.93],[179.32,91.71],[171.71,89.13],[168.67,89.05],[176.27,87.81],[176.51,88.63],[169.81,88.3],[166.74,86.82],[167.28,87.36],[157.11,87.23],[170.57,86.55],[162.19,86.51],[162.52,85.75],[176.28,85.27],[176.35,86.05],[158.4,85.41],[156.88,85.33],[173.92,85.18],[167.45,83.82],[167.6,84.88],[164.11,84.8],[170.65,84.65],[172.93,83.89],[159.54,82.83],[159.85,83.75],[176.58,83.66],[161.14,83.06],[166.01,82.83],[169.05,82.68],[163.73,82.07],[170.64,81.29],[170.81,82.11],[167.38,80.7],[158.4,80.47],[168.63,79.75],[160.38,78.8],[160.91,77.89],[168.21,78.65],[169.05,78.12],[157.95,78.58],[162.36,77.97],[163.42,76.83],[160.48,75.84],[160.89,76.37],[164.03,75.84],[157.34,75.69],[165.17,73.72],[156.05,72.88]];
const personPlot = (extra = [], label) => ({ type: 'plot', w: 640, h: 450, label, xlim: [152.5, 205], ylim: [71, 106.5], xticks: [160, 170, 180, 190, 200], yticks: [75, 80, 85, 90, 95, 100, 105], xlabel: 'Height', ylabel: 'Weight', legend: 'tl',
  layers: [{ kind: 'scatter', pts: MALE, r: 6, label: 'Male', color: 'solid' }, { kind: 'scatter', pts: FEMALE, r: 6, label: 'Female', color: 'c1' }, ...extra] });
const K = [[[1,6],[0.97,2.24],[0.14,1.44],[-0.12,0.41],[1.76,0.39],[0.75,0.13],[0.94,-0.16],[1.86,-0.98]],[[2.44,5.67],[5.45,5.33],[5.05,4.82],[6.49,4.8],[5.87,4.26],[5.32,4.15],[-1.01,4],[7.27,3.56]],[[-3.48,6.47],[-3.77,6.21],[-4.86,5.38],[-5.36,5.16],[-5.39,4.7],[2,4],[-5.9,3.03]]];
const KCOL = ['solid', 'c1', 'c4'];
const kPts = K.flatMap((pts, c) => [{ kind: 'scatter', pts, r: 6, color: KCOL[c], label: 'Class ' + c }]);
const knnClass = (x, y, k, tr = K) => {
  const all = tr.flatMap((pts, c) => pts.map(([a, b]) => [(a - x) ** 2 + (b - y) ** 2, c])).sort((p, q) => p[0] - q[0]).slice(0, k);
  const votes = [0, 0, 0]; all.forEach(([, c]) => votes[c]++);
  return votes.indexOf(Math.max(...votes));
};
// decision regions of a kNN classifier: row runs merged vertically into rectangles, one mask layer per class
const knnRegions = (k, x0 = -6.9, x1 = 8.3, y0 = -2, y1 = 7.5, step = 0.1) => {
  const nx = Math.round((x1 - x0) / step), rects = [[], [], []], open = new Map();
  const flush = (y) => { for (const [key, r] of open) if (r.y1 < y - 1e-9) { rects[r.c].push([r.x0 - 0.01, r.x1 + 0.01, r.y0 - 0.01, r.y1 + 0.01]); open.delete(key); } };
  for (let y = y0; y < y1 - 1e-9; y += step) {
    let start = 0, cur = knnClass(x0 + step / 2, y + step / 2, k);
    for (let i = 1; i <= nx; i++) {
      const c = i < nx ? knnClass(x0 + (i + 0.5) * step, y + step / 2, k) : -1;
      if (c !== cur) {
        const key = start + ':' + i + ':' + cur, r = open.get(key);
        if (r && Math.abs(r.y1 - y) < 1e-9) r.y1 = y + step; else open.set(key, { x0: x0 + start * step, x1: x0 + i * step, y0: y, y1: y + step, c: cur });
        start = i; cur = c;
      }
    }
    flush(y + step);
  }
  flush(Infinity);
  return rects.map((rs, c) => ({ kind: 'mask', rects: rs, color: KCOL[c], opacity: 0.22 }));
};
const knnPlot = (label, k, extra = []) => ({ type: 'plot', w: 640, h: 330, label, xlim: [-6.9, 8.3], ylim: [-2, 7.5], xticks: [-6, -4, -2, 0, 2, 4, 6, 8], yticks: [0, 2, 4, 6], xlabel: '*x*_1', ylabel: '*x*_2', legend: false,
  layers: [...knnRegions(k), ...K.map((pts, c) => ({ kind: 'scatter', pts, r: 6, color: KCOL[c] })), ...extra] });

// ---------- bagging article ----------
const truth = (x) => 3 * Math.sin(x) + x;
const TRAIN = [[0,-0.75],[0.1,2.4],[0.63,3],[3.38,5.18],[3.76,2.62],[4.34,3.8],[4.72,1.87],[4.82,2.95],[6.87,7.92],[8.36,9.52]]; // the ten training points of the model-outputs figure (also panel 3 of the three-sets figure)
const SET1 = [[9.44,9.74],[9.34,8.78],[9.72,8.68],[6.48,6.43],[5.25,4.42],[0.98,4.01],[3.07,1.94],[0.34,1.01],[5.31,0.75]];
const SET2 = [[8.39,12.65],[8.44,11.67],[8.78,11.35],[6.83,7.7],[2.56,5.08],[5.39,4.39],[2.33,4.27],[2.94,3.82],[5.56,2.09],[4.5,0.87]];
// vertical noise segments from the truth to each training point, one short dotted line per point
const noiseLayers = (pts, first = true) => pts.map(([x, y], i) => ({ kind: 'line', pts: [[x, truth(x)], [x, y]], color: 'c2', thin: true, dash: true, ...(first && i === 0 ? { label: 'Noise' } : {}) }));
const ols = (pts) => { const n = pts.length, mx = pts.reduce((a, p) => a + p[0], 0) / n, my = pts.reduce((a, p) => a + p[1], 0) / n; const b = pts.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0) / pts.reduce((a, p) => a + (p[0] - mx) ** 2, 0); return [my - b * mx, b]; };
const treeSteps = (pts) => { const s = pts.slice().sort((a, b) => a[0] - b[0]); const out = [[0, s[0][1]]]; for (let i = 1; i < s.length; i++) out.push([(s[i - 1][0] + s[i][0]) / 2, s[i][1]]); out.push([10, s.at(-1)[1]]); return out; };
const [ic, sl] = ols(TRAIN);

// random training set coloured by y (opacity encodes y)
const RT = [[7.08,10.02,-5],[6.61,9.85,-5.1],[9.16,9.36,-0.2],[6.43,9.26,-1.8],[3,9.2,-7.1],[0.93,9.14,-11.2],[7.7,9.09,-4.6],[7.05,8.87,-1.9],[2.32,8.8,-9.8],[9.03,8.67,-1.5],[3.33,8.52,-6.5],[6.15,8.44,-0.9],[3.62,8.07,-7.7],[5.28,7.47,-1.5],[6.43,7.41,2.4],[6.51,7.26,1.6],[0.03,7.31,-3.3],[6.84,6.65,3.5],[2.94,6.52,-4.4],[1.78,6.26,-2],[8.87,6.22,3.4],[8.11,6.05,4.4],[2.53,5.98,-3.1],[2.76,5.94,-1.3],[6.7,5.87,-0.4],[1.87,5.39,0],[6.64,4.81,0.7],[8.34,4.12,4.5],[9.33,3.87,6.8],[5.91,3.75,0.4],[4.1,3.56,2.9],[7.06,3.45,2],[7.78,3.46,2.5],[0.91,3.35,-5],[4.49,3.03,4.7],[9.88,3.04,10.4],[3.33,2.91,-0.3],[4.36,2.77,5.1],[0.89,2.59,-2.5],[1.79,2.35,-1.9],[3.52,2.33,1.2],[8.72,2.01,3.7],[8.08,1.8,6.9],[0.23,1.26,2.9],[6.68,1.26,8.8],[8.28,0.71,8.8],[7.18,0.63,9.2],[2.89,0.58,1.1],[9.65,0.43,7.9],[1.45,0.2,5.8]];
const rtOp = (v) => Math.round((0.18 + 0.82 * (v + 11.2) / 21.6) * 1000) / 1000;

// outlier demo: a small cloud near the origin plus a single point at (50, 50); the cloud is toy data, so it is drawn from a seeded generator
const cloud = (() => { const r = rng(7); return Array.from({ length: 20 }, () => [Math.max(-2.7, Math.min(2.3, r.normal(0.3, 1.1))), Math.max(-2, Math.min(2.2, r.normal(0, 0.9)))]); })();

export const specs = [
  { old: [1412], spec: { type: 'scene', w: 640, h: 126, label: 'Six balls thrown into five bins: the first bin holds three balls, the second none, the third one, the fourth two and the fifth none.',
    polys: [0, 1, 2, 3, 4].map((i) => { const x = 8 + i * 126; return { pts: [[x, 4], [x + 108, 4], [x + 108, 38], [x + 88, 68], [x + 20, 68], [x, 38]], kind: 'plain' }; }),
    dots: [[3, 0], [0, 1], [1, 2], [2, 3]].flatMap(([n, i]) => { const cx = 62 + i * 126, ps = n === 3 ? [[cx, 30], [cx - 17, 53], [cx + 17, 53]] : n === 2 ? [[cx - 17, 53], [cx + 17, 53]] : [[cx, 53]]; return ps.map(([x, y]) => ({ x, y, r: 15, kind: 'soft' })); }),
    notes: [{ x: 320, y: 104, text: '$m = 6$ balls into $n = 5$ bins', cls: 'dg-t' }] } },
  { old: [1421], spec: { type: 'scene', w: 640, h: 140, label: 'A recommender takes a user as input, optionally more inputs, and returns items sorted from most relevant to least relevant.',
    boxes: [{ x: 300, y: 70, w: 170, h: 92, label: 'Recommender', kind: 'solid' }],
    curves: [{ pts: [[145, 38], [208, 54]], arrow: true }, { pts: [[148, 102], [208, 90]], arrow: true, kind: 'muted' }, { pts: [[395, 70], [492, 70]], arrow: true }],
    notes: [{ x: 96, y: 32, text: 'User', cls: 'dg-t' }, { x: 78, y: 108, text: 'more inputs' }, { x: 548, y: 66, text: 'Items', cls: 'dg-t' }, { x: 560, y: 100, text: ['sorted from most', 'relevant to least relevant'], cls: 'dg-note' }] } },
  { old: [1426], spec: dtPlot(DTDESC + ' A dashed horizontal split at x2 equals 0: above it is clean (only class 0), below it is messy (both classes).', [
    { kind: 'region', x: XL, y: [0, YL[1]], color: 'c3', opacity: 0.16 }, { kind: 'region', x: XL, y: [YL[0], 0], color: 'c1', opacity: 0.13 },
    splitH, word(2.38, 0.17, 'split', 'c1'), word(0, 1.25, 'clean', 3), word(0, -1.3, 'messy', 1)]) },
  { old: [1427], spec: dtPlot(DTDESC + ' The lower half is split again by a dashed vertical line at x1 equals 0, so all three resulting regions are clean.', [
    { kind: 'region', x: XL, y: [0, YL[1]], color: 'c3', opacity: 0.16 }, { kind: 'region', x: [XL[0], 0], y: [YL[0], 0], color: 'c3', opacity: 0.16 }, { kind: 'region', x: [0, XL[1]], y: [YL[0], 0], color: 'c3', opacity: 0.16 },
    splitH, splitV, word(2.38, 0.17, 'split', 'c1'), word(0.1, -2.17, 'split', 'c1'), word(0, 1.25, 'clean', 3), word(-1.4, -1.3, 'clean', 3), word(1.4, -1.3, 'clean', 3)]) },
  { old: [1428], spec: dtPlot(DTDESC + ' A dashed horizontal line at x2 equals 0 marks the first split.', [splitH]) },
  { old: [1429], spec: dtPlot(DTDESC) },
  { old: [1431], spec: dtPlot(DTDESC + ' The plane is cut into three tinted regions by splits at x2 equals 0 and, below that, x1 equals 0. The two regions with class 0 are tinted like the class 0 points, the lower right region like class 1.', [
    { kind: 'region', x: XL, y: [0, YL[1]], color: 'solid', opacity: 0.16 }, { kind: 'region', x: [XL[0], 0], y: [YL[0], 0], color: 'solid', opacity: 0.16 }, { kind: 'region', x: [0, XL[1]], y: [YL[0], 0], color: 'c1', opacity: 0.2 },
    splitH, splitV]) },
  { old: [1432], spec: personPlot([], 'Scatter plot of height against weight for men and women. Men are generally taller and heavier, but the two groups overlap in the middle.') },
  { old: [1438], spec: personPlot([{ kind: 'line', pts: Array.from({ length: 73 }, (_, i) => [182.5 + 5 * Math.cos(i * Math.PI / 36), 92.6 + 5 * Math.sin(i * Math.PI / 36)]), thin: true, dash: true, color: 'ink' }, { kind: 'scatter', pts: [[182.5, 92.6]], r: 6, color: 'ink' }, { kind: 'text', x: 182.5, y: 98.7, text: 'New person', anchor: 'middle' }], 'The same height and weight scatter plot with a new person marked as a black dot near the middle of the male cloud. A dotted circle around the dot encloses its nearest neighbours.') },
  { old: [1433], spec: knnPlot('Decision regions of a three nearest neighbours classifier for three classes of points: class 0 at the bottom, class 1 on the right, class 2 on the left. Three black dots mark new points to classify. The class 1 region has a small pocket reaching up into the class 0 region.', 3, [{ kind: 'scatter', pts: [[0, 5], [0, 1], [3, 4]], r: 6, color: 'ink' }]) },
  { old: [1434], spec: { type: 'plot', w: 640, h: 330, label: 'Scatter plot of 23 points in three classes: class 0 clusters at the bottom middle with one point at the top, class 1 on the right with one point on the left, class 2 on the left with one point in the middle.', xticks: [-6, -4, -2, 0, 2, 4, 6], xlim: [-6.5, 7.9], ylim: [-1.3, 6.8], xlabel: '*x*_1', ylabel: '*x*_2', legend: 'bl', layers: kPts } },
  { old: [1436], spec: { type: 'plot', w: 640, h: 330, label: 'Scatter plot where a cloud of points sits near the origin and one outlier at 50, 50 stretches both axes so that the cloud is squashed into the corner.', xlim: [-5, 53], ylim: [-5, 53], xticks: [0, 10, 20, 30, 40, 50], yticks: [0, 10, 20, 30, 40, 50], layers: [{ kind: 'scatter', pts: [...cloud, [50, 50]], r: 6, color: 'solid' }] } },
  { old: [1437], spec: knnPlot('Decision regions of a one nearest neighbour classifier for the same three classes of points. Each point owns a polygon around itself, so the regions are jagged.', 1, [{ kind: 'text', x: -6.5, y: 7.05, text: '*k* = 1', anchor: 'start' }]) },
  { old: [1439], spec: { type: 'plot', w: 520, h: 330, label: 'Four labelled points and a new black point at x equals 1, y equals 4. Class 0 sits at 1, 2 and 3, 4; class 1 at 0, 2 and 1, 3. The new point is directly above the class 1 point at 1, 3.', xlim: [-0.15, 3.15], ylim: [1.85, 4.15], xticks: [0, 0.5, 1, 1.5, 2, 2.5, 3], yticks: [2, 2.5, 3, 3.5, 4], legend: 'br',
    layers: [{ kind: 'scatter', pts: [[1, 2], [3, 4]], r: 6, color: 'solid', label: '0' }, { kind: 'scatter', pts: [[0, 2], [1, 3]], r: 6, color: 'c1', label: '1' }, { kind: 'scatter', pts: [[1, 4]], r: 6, color: 'ink' }, { kind: 'text', x: 1.1, y: 3.85, text: 'New', anchor: 'start' }] } },
  { old: [1440], spec: { type: 'plot', w: 640, h: 440, label: 'A wiggly sine-like truth curve, ten noisy training points scattered around it, a decision tree drawn as a staircase that passes exactly through every training point, and a straight linear regression line that follows only the overall upward trend.', xlim: [-0.5, 10.4], ylim: [-1.4, 11.8], xticks: [0, 2, 4, 6, 8, 10], yticks: [0, 2, 4, 6, 8, 10], xlabel: 'Feature *x*', ylabel: 'Label *y*', legend: 'tl',
    layers: [{ kind: 'line', fn: truth, from: 0, to: 10, dash: true, color: 'c3', label: 'Truth' }, { kind: 'step', pts: treeSteps(TRAIN), color: 'c1', bold: true, label: 'Decision tree' }, { kind: 'line', pts: [[0, ic], [10, ic + 10 * sl]], color: 'muted', bold: true, label: 'Linear regression' }, ...noiseLayers(TRAIN), { kind: 'scatter', pts: TRAIN, r: 5, color: 'solid', label: 'Training data' }] } },
  { old: [1443], spec: { type: 'plot', w: 640, h: 340, label: 'Two bell curves centred at zero. The standard normal curve with variance 1 is wide and peaks at 0.4; the one with variance 0.01 is a very narrow spike that rises far above 0.4 and is cut off at the top of the chart. The middle 99 percent under each curve is shaded.', xlim: [-3.6, 3.6], ylim: [0, 0.5], xticks: [-3, -2, -1, 0, 1, 2, 3], yticks: [0, 0.1, 0.2, 0.3, 0.4, 0.5], legend: 'tr',
    layers: [{ kind: 'band', lo: () => 0, hi: (x) => Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI), from: -2.576, to: 2.576, color: 'solid', opacity: 0.2 }, { kind: 'band', lo: () => 0, hi: (x) => Math.exp(-x * x / 0.02) / Math.sqrt(2 * Math.PI * 0.01), from: -0.2576, to: 0.2576, n: 200, color: 'c1', opacity: 0.25 },
      { kind: 'line', fn: (x) => Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI), from: -3.5, to: 3.5, color: 'solid', label: 'Variance 1' }, { kind: 'line', fn: (x) => Math.exp(-x * x / 0.02) / Math.sqrt(2 * Math.PI * 0.01), from: -3.5, to: 3.5, n: 600, color: 'c1', label: 'Variance 0.01' }] } },
  { old: [1445], spec: { type: 'plot', w: 640, h: 400, label: 'Fifty random training points in the plane of x and x prime, each shaded by its label y from about minus 11 to 10. Labels are low in the top left and high in the bottom right.', xlim: [-0.47, 10.39], ylim: [-0.31, 10.5], xticks: [0, 2, 4, 6, 8, 10], yticks: [0, 2, 4, 6, 8, 10], xlabel: '*x*', ylabel: "*x*′", margin: { r: 96 },
    colorbar: { lo: -11.2, hi: 10.4, label: '*y*', ticks: [-10, -7.5, -5, -2.5, 0, 2.5, 5, 7.5, 10], color: 'solid' },
    layers: [{ kind: 'scatter', pts: RT.map(([x, y, v]) => [x, y, 'solid', rtOp(v)]), r: 5.5, color: 'solid' }] } },
  { old: [1446], spec: { type: 'plot', w: 640, h: 340, label: 'The curve 3 sin(x) plus x for x from 0 to 10: it rises to about 4.7 near x equals 2, falls to about 1.5 near 4.4, rises to a peak of about 11 near 8.2 and falls a little towards 10.', xlim: [-0.5, 10.5], ylim: [-0.5, 11.5], xticks: [0, 2, 4, 6, 8, 10], yticks: [0, 2, 4, 6, 8, 10], xlabel: '*x*', ylabel: '3 sin(*x*) + *x*', layers: [{ kind: 'line', fn: truth, from: 0, to: 10, color: 'solid' }] } },
  { old: [1449], spec: { type: 'plotgrid', w: 640, h: 300, gap: 0, label: 'The same truth curve three times, each with ten freshly sampled noisy training points (dotted lines show the noise): the three samples differ noticeably, so a model fitted to each would differ too.',
    legend: [{ label: 'Truth', color: 'c3', kind: 'dash' }, { label: 'Noise', color: 'c2', kind: 'dash' }, { label: 'Training data', color: 'solid', kind: 'point' }],
    panels: [[SET1, [-0.7, 10.6], [-0.6, 11.4]], [SET2, [-0.7, 10.6], [-0.6, 13.6]], [TRAIN, [-0.7, 10.6], [-1.6, 11.8]]].map(([pts, xl, yl], i) => ({ type: 'plot', xlim: xl, ylim: yl, xticks: [0, 5, 10], yticks: i === 1 ? [0, 4, 8, 12] : [0, 2, 4, 6, 8, 10], xlabel: i === 0 ? 'Feature *x*' : '', ylabel: i === 0 ? 'Label *y*' : '', legend: false, margin: { l: i === 0 ? 50 : 36, r: 8, t: 10, b: 48 },
      layers: [{ kind: 'line', fn: truth, from: 0, to: 10, dash: true, color: 'c3' }, ...noiseLayers(pts, false), { kind: 'scatter', pts, r: 4.5, color: 'solid' }] })) } },
];

export const skipped = [];
