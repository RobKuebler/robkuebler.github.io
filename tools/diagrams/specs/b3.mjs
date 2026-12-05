// Batch b3: network sketches, replay memory, cards, label propagation, bucket sort, autoencoder, PCA, embeddings.
export const skipped = [];

const arr = (x1, y1, x2, y2, o = {}) => ({ pts: [[x1, y1], [x2, y2]], arrow: true, ...o });
const bracket = (x, y0, y1, side) => ({ pts: [[x + side * 8, y0], [x, y0], [x, y1], [x + side * 8, y1]] });

// ---- label propagation: one animated figure for the four steps ----
const lp = () => {
  const P = { A: [348, 75], B: [523, 53], C: [84, 262], D: [268, 383], E: [446, 284] };
  const nodes = Object.entries(P).map(([id, [x, y]]) => ({ id, x, y, r: 30, kind: 'plain', label: '' }));
  const pairs = [['A', 'B', '1', '1'], ['A', 'C', '3', '0.33'], ['A', 'D', '3', '0.33'], ['A', 'E', '2', '0.5'], ['B', 'E', '2', '0.5'], ['C', 'E', '4', '0.25'], ['D', 'E', '1', '1']];
  const edges = pairs.map(([from, to]) => ({ from, to, arrow: false }));
  const ov = (i) => Object.fromEntries(pairs.map((p, k) => [k, { label: p[i] }]));
  const start = { A: { kind: 'plain' }, B: { kind: 'c1' }, C: { kind: 'c4' }, D: { kind: 'c4' }, E: { kind: 'plain' } };
  const end = { A: { kind: 'c1' }, B: { kind: 'c1' }, C: { kind: 'c4' }, D: { kind: 'c4' }, E: { kind: 'c4' } };
  return { nodes, edges, frames: [
    { nodes: start, showEdges: [], caption: 'Two points are labelled, three are not' },
    { nodes: start, edges: ov(2), caption: 'Connect the points with weighted edges' },
    { nodes: start, edges: ov(3), caption: 'Normalise the weights' },
    { nodes: end, showEdges: [], caption: 'The labels have spread to every point' },
  ] };
};

// ---- bucket sort ----
const tiles = (vals, y, label) => vals.map((v, i) => ({ x: 50 + 78 * i, y, w: 54, h: 54, label: v }));
const buckets = (y, counts) => {
  const curves = [], notes = [], dots = [];
  for (let i = 0; i < 5; i++) {
    const cx = 89 + 78 * i;
    curves.push({ pts: [[cx - 30, y], [cx - 30, y + 52], [cx + 30, y + 52], [cx + 30, y]] });
    notes.push({ x: cx, y: y + 76, text: String(i + 1), cls: 'dg-nl' });
    const c = counts?.[i] || 0;
    for (let k = 0; k < c; k++) dots.push({ x: cx + (c === 2 ? (k ? 13 : -13) : 0), y: y + 38, r: 8, kind: 'soft' });
  }
  return { curves, notes, dots };
};

// ---- bucket sort animations (316 counting pass, 317 output pass) ----
const bucketDots = (y, counts) => buckets(y, counts).dots;
const pointer = (x, y) => ({ pts: [[x, y], [x, y + 22]], arrow: true });
const bucketX = (i) => 89 + 78 * i;
const sortIn = () => {
  const vals = [5, 3, 3, 5, 4, 1], c = [0, 0, 0, 0, 0], frames = [{ dots: [], curves: [] }];
  vals.forEach((v, f) => { c[v - 1]++; frames.push({ curves: [pointer(50 + 78 * f, 0)], dots: bucketDots(130, c) }); });
  return { type: 'sceneframes', w: 490, h: 270, step: 2, frames,
    label: 'Bucket sort, first pass: the array 5, 3, 3, 5, 4, 1 is read from left to right and each number is dropped into the bucket with its value. At the end, buckets 1 to 5 hold 1, 0, 2, 1 and 2 items.',
    base: { boxes: tiles([5, 3, 3, 5, 4, 1], 52), curves: buckets(130).curves, notes: buckets(130).notes } };
};
const sortOut = () => {
  const seq = [[-1, [1, 0, 2, 1, 2], []], [0, [0, 0, 2, 1, 2], [1]], [1, [0, 0, 2, 1, 2], [1]], [2, [0, 0, 1, 1, 2], [1, 3]], [2, [0, 0, 0, 1, 2], [1, 3, 3]], [3, [0, 0, 0, 0, 2], [1, 3, 3, 4]], [4, [0, 0, 0, 0, 1], [1, 3, 3, 4, 5]], [4, [0, 0, 0, 0, 0], [1, 3, 3, 4, 5, 5]]];
  return { type: 'sceneframes', w: 490, h: 262, step: 2,
    label: 'Bucket sort, second pass: the buckets are read from left to right and their items are written into six slots, which end up holding the sorted array 1, 3, 3, 4, 5, 5.',
    base: { curves: buckets(40).curves, notes: buckets(40).notes },
    frames: seq.map(([a, cnt, out]) => ({ curves: a < 0 ? [] : [pointer(bucketX(a), 8)], dots: bucketDots(40, cnt), boxes: tiles([0, 1, 2, 3, 4, 5].map((i) => out[i] ?? ''), 220) })) };
};

// ---- PCA: four panels, clockwise ----
const pca = (pts, label) => {
  const U = 0.64, DX = 307, DY = 248, L = Math.hypot(DX, DY), dx = DX / L, dy = DY / L;
  const boxes = [], curves = [], dots = [], notes = [], polys = [];
  const loc = (ox, oy, x, y) => [ox + (x - 52) * U, oy - (313 - y) * U];
  const axes = (ox, oy) => {
    curves.push(arr(ox, oy, ox + 238, oy), arr(ox, oy, ox, oy - 172));
    notes.push({ x: ox + 256, y: oy + 2, text: '*x*_1', cls: 'dg-nl' }, { x: ox, y: oy - 190, text: '*x*_2', cls: 'dg-nl' });
  };
  const P1 = [30, 215], P2 = [400, 215], P3 = [400, 475];
  axes(...P1); axes(...P2); axes(...P3);
  for (const p of pts) { const [x, y] = loc(...P1, ...p); dots.push({ x, y, r: 5 }); const [x2, y2] = loc(...P2, ...p); dots.push({ x: x2, y: y2, r: 5 }); }
  curves.push(arr(P2[0], P2[1], P2[0] + DX * U, P2[1] - DY * U, { hi: true }));
  curves.push(arr(P3[0], P3[1], P3[0] + DX * U, P3[1] - DY * U, { hi: true }));
  const ts = pts.map(([x, y]) => (x - 52) * dx + (313 - y) * dy);
  for (const t of ts) dots.push({ x: P3[0] + t * dx * U, y: P3[1] - t * dy * U, r: 5 }, { x: 30 + (t - 40) * U, y: 475, r: 5 });
  curves.push(arr(30, 475, 270, 475, { hi: true }));
  notes.push({ x: 285, y: 477, text: 'PCA_1', cls: 'dg-nl', anchor: 'start' }, { x: 140, y: 350, text: '(only 1 dimension left)' });
  polys.push({ pts: [[262, 100], [326, 100], [326, 84], [378, 120], [326, 156], [326, 140], [262, 140]], kind: 'c3', label: ['Find good', 'line'], at: [297, 120], tcls: 'dg-note' },
    { pts: [[477, 226], [533, 226], [533, 258], [555, 258], [505, 294], [455, 258], [477, 258]], kind: 'c3', label: 'Project', at: [505, 247], tcls: 'dg-note' },
    { pts: [[378, 392], [318, 392], [318, 374], [272, 407], [318, 440], [318, 422], [378, 422]], kind: 'c3', label: 'New axis', at: [334, 407], tcls: 'dg-note' });
  return { type: 'scene', w: 650, h: 495, label, polys, curves, dots, notes };
};
const P341 = [[83, 281], [121, 268], [134, 217], [172, 243], [172, 204], [224, 204], [224, 166], [262, 166], [262, 115], [274, 140], [312, 102], [325, 64], [325, 115]];
const P342 = [[77, 140], [96, 165], [108, 204], [147, 229], [172, 280], [223, 280], [197, 64], [236, 89], [262, 102], [287, 115], [325, 153], [338, 204], [376, 216]];

// ---- NN with 3 hidden units, two layers ----
const nn = () => {
  const nodes = [{ id: 'x', x: 40, y: 150, r: 26, label: '$x$', kind: 'hi' }], edges = [];
  const ys = [60, 150, 240];
  ys.forEach((y, i) => { nodes.push({ id: 'a' + i, x: 190, y, r: 30, label: '' }, { id: 'b' + i, x: 370, y, r: 30, label: '' }); edges.push({ from: 'x', to: 'a' + i }); });
  nodes.push({ id: 'm', x: 560, y: 105, r: 34, label: '$\\mu(x)$', kind: 'c3' }, { id: 's', x: 560, y: 195, r: 34, label: '$\\sigma(x)$', kind: 'c3' });
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) edges.push({ from: 'a' + i, to: 'b' + j });
  for (let i = 0; i < 3; i++) edges.push({ from: 'b' + i, to: 'm' }, { from: 'b' + i, to: 's' });
  return { nodes, edges };
};

const cards = (rows, x0) => rows.flatMap((r, i) => r.map((v, k) => ({ x: x0 + 76 * k, y: 36 + 80 * i, w: 50, h: 62, label: v, kind: k === r.length - 1 ? 'c1' : 'c3' })));

export const specs = [
  { old: [264], spec: { type: 'scene', w: 640, h: 270, label: 'Two pipelines. Linear regression turns the input x into a single y, drawn as one bar at 100 percent at that value. Bayesian linear regression turns x into many values y1, y2, up to yn, drawn as a smooth bump of probability over y.',
    boxes: [{ x: 175, y: 65, w: 130, h: 46, label: 'Linear regression', kind: 'c1', tcls: 'dg-t' }, { x: 175, y: 195, w: 130, h: 56, label: ['Bayesian', 'linear regression'], kind: 'c3', tcls: 'dg-t' }],
    notes: [{ x: 14, y: 65, text: '$x$', cls: 'dg-nl' }, { x: 350, y: 65, text: '$y$', cls: 'dg-nl' }, { x: 14, y: 195, text: '$x$', cls: 'dg-nl' }, { x: 385, y: 195, text: '$y_1, y_2, \\ldots, y_n$', cls: 'dg-nl' }, { x: 568, y: 133, text: '$y$' }, { x: 568, y: 263, text: '$y$' }, { x: 490, y: 45, text: '100%', anchor: 'end', cls: 'dg-el' }],
    curves: [arr(34, 65, 100, 65), arr(250, 65, 332, 65), arr(372, 65, 436, 65), arr(34, 195, 100, 195), arr(250, 195, 318, 195), arr(448, 195, 480, 195),
      arr(500, 118, 628, 118), arr(500, 118, 500, 10), arr(500, 248, 628, 248), arr(500, 248, 500, 140),
      { pts: [[568, 118], [568, 45]] }, { pts: [[496, 45], [504, 45]] },
      { pts: Array.from({ length: 31 }, (_, i) => { const t = i / 30, v = t < 0.55 ? Math.pow(t / 0.55, 2.2) : Math.exp(-Math.pow((t - 0.55) / 0.22, 1.2)); return [510 + t * 100, 246 - v * 88]; }), bold: true }],
    dots: [{ x: 568, y: 45, r: 4, kind: 'solid' }] } },
  { old: [265], spec: { type: 'graph', w: 620, h: 300, label: 'A small neural network: the input x feeds three units, then another three units, and the output has two units, the mean mu of x and the standard deviation sigma of x.', ...nn() } },
  { old: [273], spec: { type: 'scene', w: 640, h: 120, label: 'A number line for the cart position cut into four buckets at minus 3, 0 and 3: far left, left, right and far right.',
    curves: [arr(10, 60, 626, 60), { pts: [[150, 50], [150, 70]] }, { pts: [[310, 50], [310, 70]] }, { pts: [[470, 50], [470, 70]] }],
    notes: [{ x: 70, y: 25, text: 'far left', cls: 'dg-nl' }, { x: 230, y: 25, text: 'left', cls: 'dg-nl' }, { x: 390, y: 25, text: 'right', cls: 'dg-nl' }, { x: 548, y: 25, text: 'far right', cls: 'dg-nl' },
      { x: 150, y: 90, text: '−3', cls: 'dg-nl' }, { x: 310, y: 90, text: '0', cls: 'dg-nl' }, { x: 470, y: 90, text: '3', cls: 'dg-nl' }, { x: 585, y: 90, text: 'cart position' }] } },
  { old: [274], spec: { type: 'scene', w: 640, h: 240, label: 'Q-learning keeps a table of Q-values with states as rows and actions as columns. Deep Q-learning uses a neural network instead: the state goes in, and it returns a Q-value for action A and one for action B.',
    boxes: [{ x: 125, y: 105, w: 110, h: 110, label: 'Q-values', kind: 'solid' }],
    curves: [[300, 105, 372, 55], [300, 105, 372, 105], [300, 105, 372, 155], ...[55, 105, 155].flatMap((y) => [[372, y, 446, 80], [372, y, 446, 140]])].map(([a, b, c, d]) => ({ pts: [[a, b], [c, d]], thin: true })),
    dots: [[300, 105], [372, 55], [372, 105], [372, 155], [446, 80], [446, 140]].map(([x, y]) => ({ x, y, r: 14, kind: 'solid' })),
    notes: [{ x: 125, y: 28, text: 'Actions' }, { x: 56, y: 100, text: 'States', anchor: 'end' }, { x: 276, y: 105, text: 'State', anchor: 'end' }, { x: 466, y: 80, text: 'Q-value for action A', anchor: 'start' }, { x: 466, y: 140, text: 'Q-value for action B', anchor: 'start' },
      { x: 120, y: 214, text: 'Q-learning', cls: 'dg-cap' }, { x: 380, y: 214, text: 'Deep Q-learning', cls: 'dg-cap' }] } },
  { old: [275], spec: { type: 'cells', joined: true, marks: true, title: 'Replay memory of size 6', cw: 56, ch: 112, cells: [1, 2, 3, 4, 5, 6], label: 'A replay memory of size 6 holding the entries 1 to 6.' } },
  { old: [276], spec: { type: 'scene', w: 520, h: 150, label: 'The replay memory is full with entries 2 to 7: the oldest entry, 1, leaves on the left while the new entry, 7, enters from the right.',
    bars: [{ x: 288, y: 75, w: 336, h: 112 }],
    divs: [1, 2, 3, 4, 5].map((i) => ({ pts: [[120 + 56 * i, 19], [120 + 56 * i, 131]] })),
    curves: [arr(110, 75, 62, 75), arr(500, 75, 466, 75)],
    notes: [...[2, 3, 4, 5, 6, 7].map((v, i) => ({ x: 148 + 56 * i, y: 75, text: String(v), cls: 'dg-nl' })), { x: 44, y: 75, text: '1', cls: 'dg-nl' }, { x: 516, y: 75, text: '7', cls: 'dg-nl' }] } },
  { old: [290], spec: { type: 'cells', cw: 56, ch: 72, gap: 24, cells: [{ t: 6, kind: 'c3' }, { t: 8, kind: 'c3' }, { t: 2, kind: 'c1' }], label: 'Three cards drawn in order: 6, 8 and 2. The last card, 2, ends the game.' } },
  { old: [291], spec: { type: 'scene', w: 580, h: 230, label: 'All six possible orders of the cards 1, 2, 3 and what happens in each: 1, 2, 3 and 1, 3, 2 and 2, 3, 1 draw all three cards, while 2, 1 and 3, 1 and 3, 2 draw only two. The card that ends the game is marked.',
    boxes: [...cards([[1, 2, 3], [1, 3, 2], [2, 1]], 40), ...cards([[2, 3, 1], [3, 1], [3, 2]], 340)] } },
  { old: [303, 304, 305, 306], animated: true, spec: { type: 'graph', w: 600, h: 455, step: 2.6, label: 'Label propagation on five points. Two are labelled, one red and one blue; edges with weights connect all points; the weights are normalised; finally the labels have spread so every point is coloured.', ...lp() } },
  { old: [311], spec: { type: 'axes', w: 340, h: 260, label: 'A sketch of a function that is neither convex nor concave: it curves up first and then flattens out.',
    panels: [{ x: 14, y: 8, w: 300, h: 200, fn: (t) => 0.08 + 0.9 / (1 + Math.exp(-9 * (t - 0.5))), label: 'Not convex or concave' }] } },
  { old: [309], spec: { type: 'graph', w: 660, h: 310, label: 'Each channel (TV, Radio, Banners) goes through carryover and then saturation. Together they feed a linear regression that predicts sales.', ...pipeline() } },
  { old: [312], spec: { type: 'math', label: 'A carryover matrix with ones on the diagonal and 0.2 just below it, multiplied by the vector of original spending x1 to x6, equals a vector whose first entry is x1 and whose other entries are x_k plus 0.2 times the spending of the week before.', tex: '\\underbrace{\\begin{bmatrix}1&0&0&0&0&0\\\\0.2&1&0&0&0&0\\\\0&0.2&1&0&0&0\\\\0&0&0.2&1&0&0\\\\0&0&0&0.2&1&0\\\\0&0&0&0&0.2&1\\end{bmatrix}}_{\\text{carryover matrix}}\\;\\underbrace{\\begin{bmatrix}x_1\\\\x_2\\\\x_3\\\\x_4\\\\x_5\\\\x_6\\end{bmatrix}}_{\\text{original spending}}\\;=\\;\\underbrace{\\begin{bmatrix}x_1\\\\x_2+0.2\\,x_1\\\\x_3+0.2\\,x_2\\\\x_4+0.2\\,x_3\\\\x_5+0.2\\,x_4\\\\x_6+0.2\\,x_5\\end{bmatrix}}_{\\text{with carryover}}' } },
  { old: [315], spec: { type: 'cells', cells: [5, 3, 3, 5, 4, 1], label: 'The input array to sort: 5, 3, 3, 5, 4, 1.' } },
  { old: [316], animated: true, spec: sortIn() },
  { old: [317], animated: true, spec: sortOut() },
  { old: [340], spec: { type: 'scene', w: 560, h: 410, label: 'General autoencoder: the input x goes into the encoder e, which compresses it to the latent code z. The decoder d turns z back into x prime, which should be approximately x.',
    boxes: [{ x: 62, y: 215, w: 32, h: 244, label: '$x$', kind: 'c4' }, { x: 275, y: 215, w: 32, h: 124, label: '$z$', kind: 'hi' }, { x: 489, y: 215, w: 32, h: 244, label: "$x'$", kind: 'c4' }],
    polys: [{ pts: [[107, 93], [229, 153], [229, 277], [107, 337]], label: 'Encoder $e$', at: [160, 215] }, { pts: [[443, 93], [321, 153], [321, 277], [443, 337]], label: 'Decoder $d$', at: [390, 215] }],
    notes: [{ x: 275, y: 300, text: 'Latent space' }, { x: 275, y: 392, text: '≈', cls: 'dg-nl' }],
    curves: [{ pts: [[62, 350], [62, 392], [255, 392]], dash: true }, { pts: [[295, 392], [489, 392], [489, 350]], dash: true }] } },
  { old: [341], spec: pca(P341, 'PCA in four steps on points that lie along a diagonal. Find a good line through the data, project the points onto it, and keep the line as the single new axis PCA 1. The points spread out well along it.') },
  { old: [342], spec: pca(P342, 'PCA in four steps on points that follow a curve. The line found is a poor one: projected onto it, the points fall into two tight clusters on the new axis PCA 1, so structure is lost.') },
  { old: [353], spec: { type: 'scene', w: 620, h: 120, label: 'A recommender system takes a user and a movie as input and returns a rating.',
    boxes: [{ x: 300, y: 60, w: 220, h: 84, label: ['Recommender', 'system'], kind: 'solid' }],
    curves: [arr(86, 38, 186, 38), arr(86, 90, 186, 90), arr(412, 60, 506, 60)],
    notes: [{ x: 40, y: 38, text: 'User', cls: 'dg-nl' }, { x: 40, y: 90, text: 'Movie', cls: 'dg-nl' }, { x: 556, y: 60, text: 'Rating', cls: 'dg-nl' }] } },
  { old: [354], spec: { type: 'scene', w: 440, h: 50, label: 'The user is mapped to a vector of numbers: 0.5, minus 0.3, 1.7, 0.1.',
    curves: [arr(70, 25, 168, 25)], notes: [{ x: 30, y: 25, text: 'User', cls: 'dg-nl' }, { x: 182, y: 25, text: '[0.5, −0.3, 1.7, 0.1]', cls: 'dg-nl', anchor: 'start' }] } },
  { old: [355], spec: { type: 'scene', w: 640, h: 316, label: 'An embedding layer, which maps a user to an embedding, equals a one-hot encoding followed by a linear layer. The one-hot encoding produces a long and sparse vector.',
    boxes: [{ x: 320, y: 36, w: 130, h: 56, label: ['Embedding', 'layer'], kind: 'solid' }, { x: 165, y: 210, w: 120, h: 56, label: ['One-hot', 'encoding'], kind: 'solid' }, { x: 405, y: 210, w: 110, h: 56, label: ['Linear', 'layer'], kind: 'solid' }],
    curves: [arr(200, 36, 248, 36), arr(392, 36, 462, 36), { pts: [[10, 112], [270, 112]], thin: true }, { pts: [[370, 112], [630, 112]], thin: true }, arr(52, 210, 98, 210), arr(230, 210, 346, 210), arr(464, 210, 520, 210), arr(288, 268, 288, 218, { thin: true })],
    notes: [{ x: 150, y: 36, text: 'User', cls: 'dg-nl' }, { x: 530, y: 36, text: 'Embedding', cls: 'dg-nl' }, { x: 320, y: 112, text: 'equals', cls: 'dg-nl' }, { x: 24, y: 210, text: 'User', cls: 'dg-nl' }, { x: 528, y: 210, text: 'Embedding', cls: 'dg-nl', anchor: 'start' }, { x: 288, y: 292, text: ['long and', 'sparse vector'] }] } },
  { old: [356], spec: { type: 'scene', w: 470, h: 460, label: 'Two-tower recommender: the user goes through an embedding layer and the movie goes through another embedding layer. The user embedding and the movie embedding feed a dot product, which outputs the rating.',
    boxes: [{ x: 232, y: 148, w: 170, h: 76, label: ['Dot', 'product'], kind: 'solid' }, { x: 88, y: 303, w: 170, h: 76, label: ['Embedding', 'layer'], kind: 'solid' }, { x: 368, y: 303, w: 170, h: 76, label: ['Embedding', 'layer'], kind: 'solid' }],
    curves: [arr(232, 104, 232, 48), arr(110, 256, 178, 196), arr(356, 256, 288, 196), arr(88, 410, 88, 352), arr(368, 410, 368, 352)],
    notes: [{ x: 232, y: 24, text: 'Rating', cls: 'dg-nl' }, { x: 88, y: 440, text: 'User', cls: 'dg-nl' }, { x: 368, y: 440, text: 'Movie', cls: 'dg-nl' }, { x: 66, y: 218, text: ['User', 'embedding'] }, { x: 402, y: 218, text: ['Movie', 'embedding'] }] } },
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
