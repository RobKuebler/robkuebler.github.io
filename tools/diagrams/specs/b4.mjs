// Batch b4: embeddings, regret heuristics, gradients without backprop, merge sort, sliding window, Shapley, optimisation sketches.
const arc = (cx, cy, r, a0, a1, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [+(cx + r * Math.cos(a)).toFixed(1), +(cy + r * Math.sin(a)).toFixed(1)]; });
const person = (cx, cy, kind) => [{ kind, pts: arc(cx, cy - 15, 9, 0, 2 * Math.PI, 20) }, { kind, pts: arc(cx, cy + 17, 18, Math.PI, 2 * Math.PI) }];
const A = (x1, y1, x2, y2, o = {}) => ({ pts: [[x1, y1], [x2, y2]], arrow: true, ...o });
const smooth = (P) => { let d = 'M' + P[0].map((v) => +v.toFixed(1)).join(' '); for (let i = 0; i < P.length - 1; i++) { const p0 = P[i - 1] || P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || P[i + 1]; const c = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]; d += ' C' + c.map((v) => +v.toFixed(1)).join(' ') + ' ' + p2.map((v) => +v.toFixed(1)).join(' '); } return d; };
const T = (ox, oy, s) => (P) => P.map(([x, y]) => [(x - ox) * s, (y - oy) * s]);
const rnd = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const axisPair = (ox, oy, x1, y1) => [A(ox, oy, x1, oy), A(ox, oy, ox, y1)];
const rowCells = (x0, cy, vals, cw, ch, kind) => vals.map((t, i) => ({ x: x0 + cw / 2 + i * cw, y: cy, w: cw, h: ch, label: t, kind }));
const ROW = ['c4', 'c3', 'hi'];

// users and their vectors (one-hot or dense)
const userRows = (rows, cw, label) => ({ type: 'scene', w: 108 + rows[0].length * cw, h: 200, label,
  polys: rows.flatMap((_, r) => person(26, 36 + r * 64, ROW[r])),
  curves: rows.map((_, r) => A(54, 36 + r * 64, 92, 36 + r * 64)),
  boxes: rows.flatMap((v, r) => rowCells(100, 36 + r * 64, v, cw, 40, ROW[r])) });
const oneHot = (i) => Array.from({ length: 9 }, (_, k) => (k === 8 ? '...' : k === i ? '1' : '0'));

// merge step as animated cell rows
const L = [2, 4, 7, 8], Rr = [1, 3, 5, 6];
const mergeFrames = [[0, 0, 0], [0, 1, 1], [1, 1, 2], [1, 2, 3], [2, 2, 4], [2, 3, 5], [2, 4, 6], [3, 4, 7], [4, 4, 8]].map(([a, b, r]) => {
  const boxes = [], curves = [];
  L.forEach((v, i) => i >= a && boxes.push({ x: 26 + i * 44, y: 26, w: 44, h: 40, label: v }));
  Rr.forEach((v, i) => i >= b && boxes.push({ x: 238 + i * 44, y: 26, w: 44, h: 40, label: v }));
  if (a < 4) curves.push(A(26 + a * 44, 92, 26 + a * 44, 56));
  if (b < 4) curves.push(A(238 + b * 44, 92, 238 + b * 44, 56));
  for (let i = 0; i < r; i++) boxes.push({ x: 26 + i * 44, y: 140, w: 44, h: 40, label: i + 1 });
  return { boxes, curves };
});

// regret heuristics: five cities, partial tours
const C = { A: [47, 162], B: [290, 66], C: [380, 361], D: [306, 252], E: [523, 259] };
const tour = (label, solid, dash) => ({ type: 'scene', w: 570, h: 392, label,
  curves: [...dash.map(([p, q]) => ({ pts: [C[p], C[q]], arrow: false, dash: true, thin: true })), ...solid.map(([p, q]) => ({ pts: [C[p], C[q]], arrow: false, bold: true }))],
  dots: Object.values(C).map(([x, y]) => ({ x, y, r: 13, kind: 'c4' })) });

// gradients without backpropagation
const TH = [[45, 93], [45, 213], [45, 333]], PL = [203, 154], DOT = [363, 214];
const gBase = { dots: [...TH.map(([x, y]) => ({ x, y, r: 27, kind: 'soft' })), { x: PL[0], y: PL[1], r: 40, kind: 'plain' }, { x: DOT[0], y: DOT[1], r: 40, kind: 'plain' }],
  boxes: [{ x: 283.5, y: 213.5, w: 319, h: 319, kind: 'dashed' }],
  curves: [{ pts: [[72, 93], [204, 93], [204, 113]], arrow: true }, { pts: [[72, 213], [204, 213], [204, 194]], arrow: true }, { pts: [[243, 154], [364, 154], [364, 173]], arrow: true }, { pts: [[72, 333], [364, 333], [364, 254]], arrow: true }, { pts: [[403, 214], [480, 214]], arrow: true }],
  notes: [{ x: 283, y: 18, text: '$f$', cls: 'dg-nl' }, ...TH.map(([x, y], i) => ({ x, y, text: '$\\theta_' + (i + 1) + '$', cls: 'dg-nl' })), { x: PL[0], y: PL[1], text: '+', cls: 'dg-nl' }, { x: DOT[0], y: DOT[1], text: '·', cls: 'dg-nl' }, { x: 518, y: 214, text: '$f(\\theta)$', cls: 'dg-nl' }] };
const fv = (id) => ({ x: TH[id][0] + 30, y: TH[id][1] - 44, text: ['3', '−1', '2'][id], cls: 'dg-nl dg-tc1' });
const fw = [{ x: PL[0] + 25, y: PL[1] - 47, text: '2', cls: 'dg-nl dg-tc1' }], fd = [{ x: DOT[0] + 30, y: DOT[1] - 46, text: '4', cls: 'dg-nl dg-tc1' }];
const hc = (...cs) => cs.map((c) => ({ pts: c, arrow: true, hi: true }));
const E = { t1: [[72, 93], [204, 93], [204, 113]], t2: [[72, 213], [204, 213], [204, 194]], pd: [[243, 154], [364, 154], [364, 173]], t3: [[72, 333], [364, 333], [364, 254]], out: [[403, 214], [480, 214]] };
const vals = [0, 1, 2].map(fv);
const gw = (f) => ({ type: 'sceneframes', w: 560, h: 420, step: 2.6, base: gBase, ...f });
const grad = (x, y, t) => ({ x, y, text: t, cls: 'dg-nl dg-tc4' });

// sketch landscapes
const land = (pts) => smooth(pts);
const nonconvex = T(860, 730, 0.8)([[902, 913], [930, 885], [950, 873], [975, 875], [990, 895], [1005, 915], [1020, 921], [1050, 918], [1075, 895], [1100, 872], [1125, 862], [1155, 870], [1175, 905], [1190, 960], [1205, 1010], [1225, 1045], [1245, 1058], [1265, 1050], [1285, 1020], [1305, 998], [1325, 998], [1345, 1020], [1365, 1033], [1395, 1030], [1420, 1000], [1455, 932]]);
const sharp = T(860, 1280, 0.8)([[878, 1457], [910, 1452], [945, 1465], [975, 1468], [1010, 1485], [1030, 1520], [1050, 1555], [1075, 1590], [1095, 1610], [1115, 1635], [1130, 1645], [1155, 1647], [1170, 1620], [1185, 1590], [1205, 1555], [1225, 1520], [1255, 1495], [1290, 1490], [1310, 1460], [1335, 1420], [1360, 1410], [1375, 1425], [1380, 1470], [1385, 1520], [1395, 1560], [1405, 1600], [1412, 1690], [1418, 1650], [1425, 1600], [1435, 1540], [1440, 1450], [1450, 1420], [1480, 1415], [1500, 1418]]);
const valley = (t) => (t < 0.65 ? 0.15 + 0.8 * (1 - t / 0.65) ** 1.6 : 0.15 + 0.85 * ((t - 0.65) / 0.35) ** 1.4);
const panelCurve = (ox, noisy) => { const r = rnd(7); return Array.from({ length: 56 }, (_, i) => { const t = i / 55; return [ox + 12 + t * 230, 200 - 12 - valley(t) * 130 + (noisy && t < 0.75 ? (r() - 0.5) * 11 * (1 - t) : 0)]; }); };
const noisyPts = panelCurve(20, true), cy = (ox, x, P) => P.reduce((b, p) => (Math.abs(p[0] - x) < Math.abs(b[0] - x) ? p : b))[1];

// ring of data points with two outliers
const ring = (() => { const r = rnd(11), o = []; for (let i = 0; i < 40; i++) { const a = (i / 40) * 2 * Math.PI + (r() - 0.5) * 0.12, rad = 128 + (r() - 0.5) * 16; o.push({ x: +(262 + rad * Math.cos(a)).toFixed(1), y: +(172 + rad * 0.95 * Math.sin(a)).toFixed(1), r: 4, kind: 'solid' }); } return o; })();
const reg = [[60, 1058], [68, 1048], [82, 1058], [107, 1040], [152, 1057], [157, 1036], [187, 1036], [217, 1048], [229, 1027], [282, 1024], [283, 1036], [322, 1034], [336, 1015], [378, 1016], [404, 1026], [415, 1006], [452, 1005], [470, 1013], [482, 1001], [512, 1006], [590, 993], [600, 983], [614, 996], [628, 981], [645, 990]];
const tr = T(0, 750, 0.8);
const rand461 = [[867, 61], [964, 126], [1124, 119], [1270, 115], [1381, 72], [1503, 60], [1517, 137], [1236, 191], [1395, 208], [1016, 223], [1463, 275], [908, 305], [1102, 310], [1102, 338], [1118, 340], [1118, 372], [1277, 372], [1306, 371], [1306, 408], [1374, 460], [1450, 454], [1528, 465], [1570, 502], [1567, 531], [1325, 514], [1198, 504], [1174, 493], [1149, 535], [1046, 550], [892, 504]];

export const skipped = [
  { id: 372, reason: 'Animated Sierpinski triangle (31 greyscale fade frames); a fractal animation, too bespoke to rebuild with the kit' },
  { id: 413, reason: 'Typeset power-mean formula with handwritten annotations; the formula cannot be set as KaTeX inside the SVG kit, better as KaTeX plus a native list' },
];

export const specs = [
  { old: [376], animated: true, spec: { type: 'sceneframes', w: 430, h: 176, step: 1.6, frames: mergeFrames,
    label: 'The merge step of merge sort on the sorted runs 2, 4, 7, 8 and 1, 3, 5, 6. An arrow points at the smaller front element of each run; it moves to the result row one by one until the result reads 1 to 8.' } },
  { old: [380], spec: { type: 'scene', w: 620, h: 206, label: 'A stream of six elements a1 to a6. Each element has an arrow to a box, labelled with the probabilities 1/1, 1/2, 1/3, 1/4, 1/5 and 1/6.',
    boxes: [{ x: 310, y: 28, w: 54, h: 38, label: 'Box' }, ...[0, 1, 2, 3, 4, 5].map((i) => ({ x: 70 + i * 96, y: 190, w: 40, h: 36, label: '*a*_' + (i + 1), kind: 'plain' }))],
    curves: [A(10, 190, 49, 190), ...[0, 1, 2, 3, 4].map((i) => A(92 + i * 96, 190, 145 + i * 96, 190)), A(572, 190, 616, 190),
      A(70, 172, 70, 172, { d: 'M70 170 C70 60 150 28 283 28', arrow: true }), { d: 'M166 170 C166 90 230 44 283 40', arrow: true }, { d: 'M262 170 C262 120 301 120 301 47', arrow: true }, { d: 'M358 170 C358 120 319 120 319 47', arrow: true }, { d: 'M454 170 C454 90 390 44 337 40', arrow: true }, { d: 'M550 170 C550 60 470 28 337 28', arrow: true }],
    notes: ['1/1', '1/2', '1/3', '1/4', '1/5', '1/6'].map((t, i) => ({ x: [44, 140, 238, 382, 480, 576][i], y: [104, 128, 146, 146, 128, 104][i], text: t, cls: 'dg-el' })) } },
  { old: [389], spec: userRows([0, 1, 2].map(oneHot), 44, 'Three users, each pointing to a one-hot vector. The first has a 1 in the first position, the second in the second position, the third in the third position, followed by zeros and an ellipsis.') },
  { old: [390], spec: userRows([[0.1, 1.7, 2.1, -0.3], [1.1, -1.2, 2.4, 0.6], [0.5, -0.1, -0.7, -1.8]].map((r) => r.map((v) => String(v).replace('-', '−'))), 58, 'The same three users, each pointing to a short dense vector of four real numbers instead of a long one-hot vector.') },
  { old: [391], spec: { type: 'scene', w: 300, h: 296, label: 'An embedding table with N rows, one per category, and d columns. Each row is a vector of four numbers, drawn in a different colour per category.',
    notes: [{ x: 168, y: 14, text: 'Embeddings', cls: 'dg-cap' }, { x: 26, y: 142, text: '$N$ categories', rot: -90 }, { x: 164, y: 280, text: 'dimension $d$' },
      ...([[0.1, 1.7, 2.1, -0.3], [1.1, -1.2, 2.4, 0.6], [0.5, -0.1, -0.7, -1.8], [0.6, 1.1, 1.2, 1.9], [-2.2, -0.1, 0.5, 2.1], [-0.4, 0.1, 0.4, -1.7]]).flatMap((v, r) => v.map((x, c) => ({ x: 83 + 54 * c, y: 58 + 36 * r, text: String(x).replace('-', '−'), cls: 'dg-nl' })))],
    bands: [['c4', 'c3', 'hisoft', 'c2', 'c1', 'muted']].flat().map((kind, r) => ({ x: 164, y: 58 + r * 36, w: 216, h: 36, kind })),
    bars: [{ x: 164, y: 148, w: 216, h: 216, open: true }],
    divs: [...[1, 2, 3].map((i) => ({ pts: [[56 + 54 * i, 40], [56 + 54 * i, 256]] })), ...[1, 2, 3, 4, 5].map((r) => ({ pts: [[56, 40 + 36 * r], [272, 40 + 36 * r]] }))],
    boxes: [] } },
  { old: [392], spec: { type: 'scene', w: 190, h: 304, label: 'A tall grey embedding table with a dashed strip on its right showing columns that are removed: decrease d.',
    boxes: [{ x: 71, y: 141, w: 102, h: 262, kind: 'muted' }, { x: 144, y: 141, w: 44, h: 262, kind: 'dashed' }], notes: [{ x: 98, y: 290, text: 'decrease *d*' }] } },
  { old: [393], spec: { type: 'scene', w: 190, h: 304, label: 'A grey embedding table with a dashed block below it showing rows that are removed: decrease N.',
    boxes: [{ x: 95, y: 95, w: 146, h: 175, kind: 'muted' }, { x: 95, y: 227, w: 146, h: 88, kind: 'dashed' }], notes: [{ x: 95, y: 290, text: 'decrease *N*' }] } },
  { old: [394], spec: { type: 'scene', w: 420, h: 262, label: 'Several categories share one embedding row: categories A, G and H use the first row, category B the second, categories C and D the third, and so on.',
    boxes: [[44, 'muted'], [44, 'muted'], [44, 'muted'], [78, 'muted']].map(([h], i) => ({ x: 316, y: 10 + [22, 66, 110, 177][i], w: 168, h, kind: 'muted' })),
    curves: [32, 76, 120].map((y, i) => A([200, 134, 156][i] + 4, y, 231, y)),
    notes: [{ x: [196, 130, 152][0] - 4, y: 32, text: 'categories A, G, H', anchor: 'end' }, { x: 126, y: 76, text: 'category B', anchor: 'end' }, { x: 148, y: 120, text: 'categories C, D', anchor: 'end' }, { x: 100, y: 190, text: '...' }] } },
  { old: [395], spec: { type: 'scene', w: 500, h: 224, label: 'Two embedding tables of width d. Table 1 has M = 20 rows; Table 2 has N / M = 5 rows.',
    boxes: [{ x: 160, y: 118, w: 120, h: 142, kind: 'muted' }, { x: 340, y: 68, w: 120, h: 48, kind: 'muted' }],
    notes: [{ x: 160, y: 24, text: 'Table 1', cls: 'dg-cap' }, { x: 340, y: 24, text: 'Table 2', cls: 'dg-cap' }, { x: 160, y: 208, text: '*d*' }, { x: 340, y: 112, text: '*d*' }, { x: 84, y: 118, text: '*M* = 20', anchor: 'end' }, { x: 412, y: 68, text: '*N* / *M* = 5', anchor: 'start' }] } },
  { old: [416], spec: { type: 'scene', w: 600, h: 340, label: 'A ring of data points. A point in the middle of the ring is marked as a possible outlier; a point far outside the ring is marked as definitely an outlier.',
    dots: [...ring, { x: 264, y: 150, r: 5, kind: 'hi' }, { x: 520, y: 60, r: 5, kind: 'hi' }],
    notes: [{ x: 66, y: 40, text: 'Data', cls: 'dg-cap' }, { x: 292, y: 176, text: 'Outlier?', anchor: 'start' }, { x: 520, y: 84, text: 'Definitely an outlier' }] } },
  { old: [417], spec: { type: 'scene', w: 580, h: 270, label: 'Points that follow a gently rising trend with a linear regression line through them. One outlier far above the points pulls the line upwards.',
    curves: [{ pts: tr([[10, 1066], [689, 906]]), arrow: false, bold: true }, A(404, 36, 420, 24, { thin: true })],
    dots: [...reg.map(([x, y]) => ({ x: x * 0.8, y: (y - 750) * 0.8, r: 3.5, kind: 'solid' })), { x: 426, y: 16, r: 6, kind: 'hi' }],
    notes: [{ x: 322, y: 62, text: ['pulling up your linear', 'regression line since', 'the dawn of time'] }, { x: 566, y: 112, text: 'Linear regression', cls: 'dg-free dg-tc1', anchor: 'end' }] } },
  { old: [427], spec: { type: 'scene', w: 560, h: 380, label: 'A bumpy loss curve over the parameters with three valleys: two marked as local minima and the deepest one marked as the global (and local) minimum.',
    curves: [...axisPair(22, 328, 510, 22), { d: smooth(nonconvex), hi: true, bold: true, arrow: false }],
    notes: [{ x: 32, y: 8, text: 'Loss', anchor: 'start' }, { x: 520, y: 352, text: 'Parameters', anchor: 'end' }, { x: 120, y: 172, text: 'local', cls: 'dg-free dg-tc1' }, { x: 310, y: 302, text: ['global', '(and local)'], cls: 'dg-free dg-tc3' }, { x: 412, y: 268, text: 'local', cls: 'dg-free dg-tc1' }] } },
  { old: [428], spec: { type: 'scene', w: 640, h: 236, label: 'Two loss sketches. Left, the original function is jagged and gradient descent gets stuck in its small dips. Right, the smoothed function removes the dips; noise added through stochastic gradient descent exposes a good minimum.',
    curves: [...axisPair(20, 200, 270, 40), ...axisPair(360, 200, 610, 40), { pts: noisyPts, hi: true, bold: true, arrow: false }, { pts: panelCurve(360, false).map(([x, y]) => [x, y]), hi: true, bold: true, arrow: false },
      A(278, 120, 344, 120, { dash: true }), ...[[48], [66], [112]].map(([x]) => A(x, cy(20, x, noisyPts) + 44, x, cy(20, x, noisyPts) + 12)), A(521, 138, 521, 160)],
    notes: [{ x: 145, y: 16, text: 'Original function', cls: 'dg-cap' }, { x: 485, y: 16, text: 'Smoothed function', cls: 'dg-cap' }, { x: 30, y: 36, text: 'Loss', anchor: 'start' }, { x: 370, y: 36, text: 'Loss', anchor: 'start' },
      { x: 270, y: 222, text: 'Parameters', anchor: 'end' }, { x: 610, y: 222, text: 'Parameters', anchor: 'end' }, { x: 28, y: 177, text: ['GD gets', 'stuck here'], cls: 'dg-free dg-tc1', anchor: 'start' }, { x: 508, y: 94, text: ['noise added', 'through SGD', 'exposes good', 'minimum'], cls: 'dg-free dg-tc3' }] } },
  { old: [436], spec: { type: 'scene', w: 600, h: 400, label: 'A loss curve with a wide, shallow valley marked Maybe this and a very narrow, deep valley marked is better than this. A wide minimum is the more robust choice.',
    curves: [...axisPair(10, 348, 512, 48), { d: smooth(sharp), hi: true, bold: true, arrow: false }, A(236, 88, 236, 290, { thin: true }), A(442, 88, 442, 222, { thin: true })],
    notes: [{ x: 14, y: 14, text: 'Loss', anchor: 'start' }, { x: 520, y: 380, text: 'Parameters', anchor: 'end' }, { x: 236, y: 58, text: 'Maybe this...', cls: 'dg-free dg-tc3' }, { x: 442, y: 54, text: '...is better than this.', cls: 'dg-free dg-tc1' }] } },
  { old: [439], animated: true, spec: gw({ label: 'Forward pass through f. Three inputs theta1, theta2, theta3 take the values 3, -1 and 2. Adding theta1 and theta2 gives 2; multiplying by theta3 gives 4, so f(theta) = 4.',
    frames: [{}, { notes: vals }, { notes: [...vals, ...fw], curves: hc(E.t1, E.t2) }, { notes: [...vals, ...fw, ...fd], curves: hc(E.t1, E.t2, E.pd, E.t3) }, { notes: [...vals, ...fw, ...fd, { x: 518, y: 251, text: '= 4', cls: 'dg-nl dg-tc1' }], curves: hc(E.t1, E.t2, E.pd, E.t3, E.out) }] }) },
  { old: [440], animated: true, spec: gw({ label: 'Backward pass through f. Starting from an initial gradient of 1 at the output, the gradient flows back to the multiplication, which passes 2 on to the addition and to theta3, and then 2 on to theta1 and theta2.',
    base: { ...gBase, notes: [...gBase.notes, ...vals, ...fw, ...fd, { x: 518, y: 251, text: '= 1', cls: 'dg-nl dg-tc4' }] },
    frames: [{}, { curves: hc([[480, 214], [404, 214]]) }, { curves: hc([[480, 214], [404, 214]], [[364, 174], [364, 154], [246, 154]], [[364, 254], [364, 333], [73, 333]]), notes: [grad(PL[0] + 30, PL[1] + 44, '2'), grad(TH[2][0] + 42, TH[2][1] + 33, '2')] },
      { curves: hc([[480, 214], [404, 214]], [[364, 174], [364, 154], [246, 154]], [[364, 254], [364, 333], [73, 333]], [[204, 114], [204, 93], [73, 93]], [[204, 194], [204, 213], [73, 213]]), notes: [grad(PL[0] + 30, PL[1] + 44, '2'), ...TH.map(([x, y]) => grad(x + 42, y + 33, '2'))] }] }) },
  { old: [456], spec: { type: 'scene', w: 400, h: 388, label: 'A two-tower recommender. A user goes through the user model and a movie through the movie model. Their user embedding and movie embedding meet in a dot product that produces the match score.',
    boxes: [{ x: 7, y: 7 }].slice(0, 0).concat([{ x: 200, y: 134, w: 132, h: 60, label: ['Dot', 'product'], kind: 'solid' }, { x: 90, y: 254, w: 132, h: 60, label: 'User model', kind: 'solid' }, { x: 310, y: 254, w: 132, h: 60, label: 'Movie model', kind: 'solid' }]),
    curves: [A(200, 102, 200, 62), A(96, 222, 148, 170), A(304, 222, 252, 170), A(90, 346, 90, 288), A(310, 346, 310, 288)],
    notes: [{ x: 200, y: 38, text: 'Match score', cls: 'dg-cap' }, { x: 90, y: 372, text: 'User', cls: 'dg-cap' }, { x: 310, y: 372, text: 'Movie', cls: 'dg-cap' }, { x: 56, y: 186, text: ['User', 'embedding'], cls: 'dg-el' }, { x: 344, y: 186, text: ['Movie', 'embedding'], cls: 'dg-el' }] } },
  { old: [461], spec: { type: 'scene', w: 576, h: 408, label: 'A map of thirty cities, drawn as dots scattered over a grey square.',
    boxes: [{ x: 288, y: 204, w: 576, h: 408, kind: 'muted' }], dots: rand461.map(([x, y]) => ({ x: Math.round((x - 818) * 0.72), y: Math.round((y - 22) * 0.72), r: 5, kind: 'c4' })) } },
  { old: [462], spec: tour('A subtour through three cities, the triangle A, B, C. Two unvisited cities remain: one inside the triangle on the left and one outside on the right.', [['A', 'B'], ['B', 'C'], ['A', 'C']], []) },
  { old: [463], spec: tour('Inserting the left city between B and C: the edge B to C (dashed) is replaced by two edges through the city, the best place for it.', [['A', 'B'], ['A', 'C'], ['B', 'D'], ['D', 'C']], [['B', 'C']]) },
  { old: [464], spec: tour('A quite good alternative for the left city: insert it between A and C, replacing the dashed edge A to C.', [['A', 'B'], ['B', 'C'], ['A', 'D'], ['D', 'C']], [['A', 'C']]) },
  { old: [465], spec: tour('Inserting the right city between B and C, replacing the dashed edge B to C.', [['A', 'B'], ['A', 'C'], ['B', 'E'], ['E', 'C']], [['B', 'C']]) },
  { old: [466], spec: tour('The second good option for the right city: insert it between A and C, replacing the dashed edge A to C.', [['A', 'B'], ['B', 'C'], ['A', 'E'], ['E', 'C']], [['A', 'C']]) },
  { old: [474], animated: true, spec: { type: 'sceneframes', w: 440, h: 84, step: 1.2, label: 'A sliding window of length 3 moving along a time axis from 0 to 8, one step at a time, from covering times 0 to 2 up to covering times 6 to 8.',
    base: { curves: [A(8, 36, 396, 36), ...Array.from({ length: 9 }, (_, i) => ({ pts: [[30 + i * 40, 26], [30 + i * 40, 46]], arrow: false }))], notes: [{ x: 418, y: 36, text: 'Time' }, ...Array.from({ length: 9 }, (_, i) => ({ x: 30 + i * 40, y: 66, text: String(i), cls: 'dg-el' }))] },
    frames: Array.from({ length: 7 }, (_, k) => ({ boxes: [{ x: 70 + k * 40, y: 36, w: 120, h: 34 }] })) } },
  { old: [490], spec: { type: 'scene', w: 600, h: 172, label: 'The fair share for everyone: Cambridge 172.00 pounds, London 119.50 pounds and Oxford 191.50 pounds add up to a total of 483 pounds.',
    boxes: [{ x: 300, y: 30, w: 132, h: 42, label: '483 £', kind: 'solid' }, { x: 100, y: 114, w: 132, h: 42, label: '172.00 £' }, { x: 300, y: 114, w: 132, h: 42, label: '119.50 £' }, { x: 500, y: 114, w: 132, h: 42, label: '191.50 £' }],
    curves: [A(130, 92, 246, 54), A(300, 92, 300, 56), A(470, 92, 354, 54)],
    notes: [{ x: 100, y: 156, text: 'Cambridge', cls: 'dg-el' }, { x: 300, y: 156, text: 'London', cls: 'dg-el' }, { x: 500, y: 156, text: 'Oxford', cls: 'dg-el' }] } },
];
