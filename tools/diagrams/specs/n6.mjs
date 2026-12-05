// Batch n6: TSP heuristics, clustering, regret heuristics, linear-model fits, a decision tree.
// Data: cities read off the original tour pictures; blobs and fits simulated or recomputed from the articles' own setups (seeded).
import { rng } from '../../lib/diagrams-render.mjs';

export const skipped = [];

// ---------- TSP: 30 cities (unit-square-like coordinates) ----------
const C = [[0.7969,0.9107],[0,0.9082],[0.6438,0.8875],[0.5046,0.8075],[0.3221,0.7998],[0.1216,0.7869],[0.8143,0.7665],[0.4628,0.6659],[0.6612,0.6347],[0.1862,0.6066],[0.7465,0.5108],[0.0522,0.4541],[0.2941,0.4463],[0.2941,0.3947],[0.3149,0.3896],[0.5498,0.3328],[0.3148,0.3302],[0.5133,0.3302],[0.55,0.2632],[0.7308,0.178],[0.6351,0.1677],[0.8282,0.1574],[0.3845,0.1058],[0.8804,0.0903],[0.0315,0.0851],[0.4141,0.0851],[0.5742,0.0671],[0.877,0.0361],[0.3532,0.0284],[0.2245,0]];
const dist = (a, b) => Math.hypot(C[a][0] - C[b][0], C[a][1] - C[b][1]);
const len = (t, closed = true) => t.reduce((s, c, i) => (i + 1 < t.length || closed ? s + dist(c, t[(i + 1) % t.length]) : s), 0);
const TW = 620, TH = 482;
const r1 = (v) => Math.round(v * 10) / 10;
const xy = (i) => [r1(30 + C[i][0] * 632), r1(440 - C[i][1] * 421)];
const allDots = C.map((_, i) => ({ x: xy(i)[0], y: xy(i)[1], r: 6 }));
const route = (t, closed = true) => ({ pts: (closed && t.length > 2 ? [...t, t[0]] : t).map(xy) });
const lenNote = (t) => ({ x: TW / 2, y: 18, text: 'Length = ' + len(t).toFixed(2), cls: 'dg-caption' });
const tsp = (label, o = {}) => ({ type: 'stage', w: TW, h: TH, label, dots: allDots, ...o });
const cost = (t, c, i) => dist(t[i], c) + dist(c, t[(i + 1) % t.length]) - dist(t[i], t[(i + 1) % t.length]);
// cheapest ('greedy') and regret insertion from a start city; the third city of the regret run is fixed (all regrets tie at two cities)
function insertion(start, mode, third) {
  const t = [start], un = new Set(C.keys()); un.delete(start);
  const hist = [{ t: t.slice(), added: start }];
  while (un.size) {
    let best = null;
    for (const c of un) {
      if (t.length === 1) { const r = -dist(t[0], c); if (!best || r > best.r) best = { r, c, i: 0 }; continue; }
      if (t.length === 2 && mode === 'regret') { const r = c === third ? 1 : 0; if (!best || r > best.r) best = { r, c, i: 0 }; continue; }
      const cs = t.map((_, i) => cost(t, c, i)), sorted = cs.slice().sort((a, b) => a - b);
      const r = mode === 'greedy' ? -sorted[0] : sorted[1] - sorted[0];
      if (!best || r > best.r) best = { r, c, i: cs.indexOf(sorted[0]) };
    }
    t.splice(best.i + 1, 0, best.c); un.delete(best.c); hist.push({ t: t.slice(), added: best.c });
  }
  return hist;
}
const START = 24;
const halo = (i) => ({ x: xy(i)[0], y: xy(i)[1], r: 11, kind: 'hi' });
const insFrames = (hist) => hist.map(({ t, added }) => ({ paths: t.length > 1 ? [route(t)] : [], dots: [halo(added)], caption: 'Length = ' + len(t).toFixed(2) }));
const greedyH = insertion(START, 'greedy'), regretH = insertion(START, 'regret', 1);
const nnTour = (() => {
  const t = [START], un = new Set(C.keys()); un.delete(START);
  while (un.size) { const c = t.at(-1); let b = null; for (const u of un) if (b == null || dist(c, u) < dist(c, b)) b = u; t.push(b); un.delete(b); }
  return t;
})();
const nnFrames = () => {
  const fr = nnTour.map((_, k) => { const t = nnTour.slice(0, k + 1); return { paths: k ? [route(t, false)] : [], dots: [halo(t.at(-1))], caption: 'Length = ' + len(t, false).toFixed(2) }; });
  fr.push({ paths: [route(nnTour)], dots: [], caption: 'Length = ' + len(nnTour).toFixed(2) });
  return fr;
};
const START_OPT = [1, 5, 9, 11, 24, 29, 28, 22, 25, 26, 27, 23, 21, 19, 20, 18, 17, 15, 10, 8, 6, 0, 2, 3, 7, 16, 14, 13, 12, 4];
const randomTour = (seed) => { const r = rng(seed), t = [...C.keys()]; for (let i = t.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [t[i], t[j]] = [t[j], t[i]]; } return t; };
const finalTour = (t, label, shown) => tsp(label, { paths: [route(t)], notes: [shown ? { ...lenNote(t), text: 'Length = ' + shown } : lenNote(t)] }); // shown: the number printed in the original figure
const anim = (label, frames) => tsp(label, { auto: true, step: 0.3, frames });
const LBL_G = 'Greedy insertion on 30 cities: starting from one city, the tour grows as the city that adds the least length is inserted at its best position, until every city is on one closed tour.';
const LBL_R = 'Regretful insertion on 30 cities: the tour grows by repeatedly inserting the city whose best and second-best insertion costs differ the most, first spanning the outer cities and then filling in the middle.';
const LBL_N = 'Nearest city heuristic on 30 cities: starting from one city, the path always moves to the closest unvisited city, and finally returns to the start.';

// ---------- clustering blobs (simulated like make_blobs: 100 points, three clusters) ----------
const blobs = (() => {
  const r = rng(7), cen = [[-2.6, -5.2], [0.9, 5.9], [3.4, -1.7]], n = [33, 34, 33], out = [];
  cen.forEach((c, k) => { for (let i = 0; i < n[k]; i++) out.push([+r.normal(c[0], 1.0).toFixed(2), +r.normal(c[1], 1.0).toFixed(2), k]); });
  return out;
})();
const blobPlot = (label, layers) => ({ type: 'plot', w: 620, h: 360, label, xlim: [-5, 6.5], ylim: [-8.8, 9], xticks: [-4, -2, 0, 2, 4, 6], yticks: [-8, -6, -4, -2, 0, 2, 4, 6, 8], legend: 'br', layers });
const CL = ['c2', 'c4', 'c1'];

// ---------- toy regression data from the article: seed 123, x ~ U(0,10), y = 3 sin x + x + noise ----------
const DX = [6.965, 2.861, 2.269, 5.513, 7.195, 4.231, 9.808, 6.848, 4.809, 3.921];
const DY = [10.121, 2.824, 3.889, 3.33, 11.057, 0.933, 8.243, 8.02, 4.029, 3.999];
const data = DX.map((x, i) => [x, DY[i]]);
const POLY4 = [[0,-17.59],[0.1,-15.4],[0.2,-13.37],[0.3,-11.49],[0.4,-9.76],[0.5,-8.17],[0.6,-6.71],[0.7,-5.38],[0.8,-4.16],[0.9,-3.07],[1,-2.07],[1.1,-1.19],[1.2,-0.39],[1.3,0.31],[1.4,0.93],[1.5,1.47],[1.6,1.94],[1.7,2.34],[1.8,2.68],[1.9,2.96],[2,3.19],[2.1,3.36],[2.2,3.5],[2.3,3.59],[2.4,3.65],[2.5,3.67],[2.6,3.67],[2.7,3.65],[2.8,3.6],[2.9,3.54],[3,3.46],[3.1,3.38],[3.2,3.28],[3.3,3.19],[3.4,3.09],[3.5,2.99],[3.6,2.89],[3.7,2.8],[3.8,2.72],[3.9,2.65],[4,2.59],[4.1,2.55],[4.2,2.51],[4.3,2.5],[4.4,2.5],[4.5,2.53],[4.6,2.57],[4.7,2.63],[4.8,2.72],[4.9,2.83],[5,2.96],[5.1,3.11],[5.2,3.29],[5.3,3.49],[5.4,3.71],[5.5,3.95],[5.6,4.22],[5.7,4.51],[5.8,4.82],[5.9,5.15],[6,5.5],[6.1,5.87],[6.2,6.25],[6.3,6.65],[6.4,7.06],[6.5,7.49],[6.6,7.92],[6.7,8.37],[6.8,8.81],[6.9,9.27],[7,9.72],[7.1,10.17],[7.2,10.62],[7.3,11.06],[7.4,11.49],[7.5,11.91],[7.6,12.31],[7.7,12.69],[7.8,13.04],[7.9,13.37],[8,13.67],[8.1,13.93],[8.2,14.16],[8.3,14.33],[8.4,14.46],[8.5,14.54],[8.6,14.56],[8.7,14.52],[8.8,14.41],[8.9,14.22],[9,13.96],[9.1,13.61],[9.2,13.18],[9.3,12.65],[9.4,12.02],[9.5,11.28],[9.6,10.42],[9.7,9.45],[9.8,8.35],[9.9,7.12],[10,5.75]];
const POLY9 = [[0,61977.28],[0.1,51099.53],[0.2,41899.88],[0.3,34154.55],[0.4,27665.01],[0.5,22255.66],[0.6,17771.6],[0.7,14076.68],[0.8,11051.62],[0.9,8592.3],[1,6608.18],[1.1,5020.87],[1.2,3762.79],[1.3,2775.96],[1.4,2010.9],[1.5,1425.61],[1.6,984.67],[1.7,658.41],[1.8,422.15],[1.9,255.53],[2,141.92],[2.1,67.89],[2.2,22.68],[2.3,-2.17],[2.4,-13.2],[2.5,-15.4],[2.6,-12.44],[2.7,-6.97],[2.8,-0.79],[2.9,4.93],[3,9.52],[3.1,12.7],[3.2,14.41],[3.3,14.8],[3.4,14.11],[3.5,12.62],[3.6,10.64],[3.7,8.45],[3.8,6.29],[3.9,4.36],[4,2.8],[4.1,1.68],[4.2,1.04],[4.3,0.85],[4.4,1.06],[4.5,1.58],[4.6,2.31],[4.7,3.14],[4.8,3.96],[4.9,4.66],[5,5.16],[5.1,5.41],[5.2,5.35],[5.3,4.99],[5.4,4.35],[5.5,3.46],[5.6,2.41],[5.7,1.27],[5.8,0.16],[5.9,-0.82],[6,-1.56],[6.1,-1.97],[6.2,-1.95],[6.3,-1.47],[6.4,-0.51],[6.5,0.93],[6.6,2.75],[6.7,4.84],[6.8,7.01],[6.9,9.03],[7,10.61],[7.1,11.39],[7.2,11],[7.3,9],[7.4,4.95],[7.5,-1.61],[7.6,-11.13],[7.7,-24.02],[7.8,-40.64],[7.9,-61.28],[8,-86.11],[8.1,-115.14],[8.2,-148.23],[8.3,-185.03],[8.4,-224.96],[8.5,-267.14],[8.6,-310.41],[8.7,-353.29],[8.8,-393.93],[8.9,-430.1],[9,-459.22],[9.1,-478.27],[9.2,-483.89],[9.3,-472.35],[9.4,-439.56],[9.5,-381.17],[9.6,-292.59],[9.7,-169.11],[9.8,-5.99],[9.9,201.4],[10,457.39]];
const TREE = [[0, 3.571], [4.076, 2.764], [6.181, 8.02], [6.906, 9.807], [10, 9.807]];
const treeFit = { kind: 'step', pts: TREE, label: 'Decision tree fit', color: 'c1', bold: true };
const nnFit = { kind: 'line', pts: [[0, 3.65], [4.7, 2.65], [7.2, 9.97], [10, 8.38]], label: 'Neural network fit', color: 'c1', bold: true };
const better = { kind: 'line', label: 'Linear model with better features', color: 'c4', dash: true };
const dataPts = { kind: 'scatter', pts: data, label: 'Data', color: 'solid', r: 4.5 };
const fit = (label, layers, o = {}) => ({ type: 'plot', w: 620, h: 330, label, xlim: [-0.5, 10.5], ylim: [0.3, 11.6], xticks: [0, 2, 4, 6, 8, 10], yticks: [2, 4, 6, 8, 10], xlabel: '*x*', ylabel: '*y*', legend: 'tl', layers, ...o });
const WORDS = 'Ten data points: y rises from about 3 to 10 around x = 7 and falls to 8 at x = 10. ';
const leaf = (m, s, v) => ({ label: ['mse = ' + m, 'samples = ' + s, 'value = ' + v] });
const node = (t, m, s, v, children) => ({ label: ['*x* ≤ ' + t, 'mse = ' + m, 'samples = ' + s, 'value = ' + v], children });

export const specs = [
  // ---- regret heuristics ----
  { old: [1354], animated: true, spec: anim(LBL_G, insFrames(greedyH)) },
  { old: [1383], animated: true, spec: anim(LBL_G, insFrames(greedyH)) },
  { old: [1356], animated: true, spec: anim(LBL_R, insFrames(regretH)) },
  { old: [1355], spec: finalTour(regretH.at(-1).t, 'The tour found by regretful insertion on the 30 cities; a closed tour with no crossings.', '4.58') },
  // ---- simple TSP heuristics ----
  { old: [1380], spec: tsp('Thirty cities scattered over a rectangle, still to be connected into a tour.') },
  { old: [1378], animated: true, spec: anim(LBL_N, nnFrames()) },
  { old: [1382], spec: finalTour(nnTour, 'The closed tour found by the nearest city heuristic; it ends with one long edge back to the start and a few crossings.', '5.17') },
  { old: [1377], spec: finalTour(greedyH.at(-1).t, 'The tour found by greedy insertion on the 30 cities.', '4.95') },
  { old: [1385], spec: finalTour(START_OPT, 'A tour found by greedy insertion after trying different starting cities.', '4.86') },
  { old: [1379], spec: finalTour(randomTour(11), 'A random tour through the 30 cities: edges criss-cross the whole rectangle.', '16.66') },
  { old: [1381], spec: finalTour(randomTour(23), 'Another random tour through the 30 cities, also with many long crossing edges.', '15.86') },
  { old: [1386], spec: finalTour(randomTour(5), 'A third random tour through the 30 cities with many long crossing edges.', '12.97') },
  // ---- clustering ----
  { old: [1373], spec: blobPlot('Scatter plot of 100 two-dimensional points that form three visible clusters: one around (-3, -5), one around (1, 6) and one around (3, -2).', [{ kind: 'scatter', pts: blobs.map((p) => [p[0], p[1]]), label: 'Data', color: 'solid', r: 4 }]) },
  { old: [1372], spec: blobPlot('The same points coloured by the three clusters that k-means found: lower left, top and right.', CL.map((c, k) => ({ kind: 'scatter', pts: blobs.filter((p) => p[2] === k).map((p) => [p[0], p[1]]), label: 'Cluster ' + (k + 1), color: c, r: 4 }))) },
  // ---- linear models ----
  { old: [1396], spec: fit(WORDS + 'A straight line fits poorly; it rises from below 0 to about 11.', [{ kind: 'line', pts: [[0, -0.44], [10, 10.74]], label: 'Simple linear model fit', color: 'c1', bold: true }, dataPts], { ylim: [-1, 11.8], yticks: [0, 2, 4, 6, 8, 10] }) },
  { old: [1402], spec: fit(WORDS + 'A degree-4 polynomial follows the points closely but swings down to about -17 at x = 0.', [{ kind: 'line', pts: POLY4, label: 'Linear model fit with polynomial features up to degree 4', color: 'c1', bold: true }, dataPts], { ylim: [-19, 16], yticks: [-15, -10, -5, 0, 5, 10, 15], legend: 'br' }) },
  { old: [1391], spec: fit(WORDS + 'A degree-9 polynomial passes through every point but explodes to over 60,000 near x = 0.', [{ kind: 'line', pts: POLY9, label: 'Linear model fit with polynomial features up to degree 9', color: 'c1', bold: true }, dataPts], { ylim: [-3500, 64000], yticks: [0, 10000, 20000, 30000, 40000, 50000, 60000], margin: { l: 84 }, legend: 'tr' }) },
  { old: [1394], spec: fit(WORDS + 'A decision tree fits a step function with four levels, jumping at x = 4.1, 6.2 and 6.9.', [treeFit, dataPts]) },
  { old: [1390], spec: fit(WORDS + 'A linear model with tree-like features reproduces the decision tree step function exactly.', [treeFit, { kind: 'step', pts: TREE, label: 'Linear model with better features', color: 'c4', dash: true }, dataPts]) },
  { old: [1395], spec: fit(WORDS + 'A small neural network fits a piecewise linear curve with bends near x = 4.7 and x = 7.2.', [nnFit, dataPts]) },
  { old: [1400], spec: fit(WORDS + 'A linear model with neuron-like features gives nearly the same piecewise linear curve as the neural network.', [nnFit, { ...better, pts: [[0, 5.12], [4.7, 2.13], [7.2, 10.27], [10, 8.09]] }, dataPts]) },
  // ---- decision tree printout ----
  { old: [1403], spec: { type: 'tree', w: 140, h: 92, dx: 152, dy: 136, pad: 16, kinds: ['soft'], label: 'A regression tree on the ten points. The root splits at x of at most 6.181 (10 samples, mean 5.645). The left child splits at 4.076 into leaves with values 3.571 and 2.764; the right child splits at 6.906 into leaves with values 8.02 and 9.807.',
    root: node('6.181', '10.564', 10, '5.645', [node('4.076', '1.182', 6, '3.167', [leaf('0.281', 3, '3.571'), leaf('1.758', 3, '2.764')]), node('6.906', '1.625', 4, '9.36', [leaf('0.0', 1, '8.02'), leaf('1.369', 3, '9.807')])]) } },
];
