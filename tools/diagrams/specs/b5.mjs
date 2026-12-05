// Batch b5: reductions, subset-sum grid, linear/causal learners, EBM, decision trees, cryptography, camera placement.
const ghost = (id, x, y, r = 1) => ({ id, x, y, r, kind: 'ghost' });
const arr = (s) => (Array.isArray(s) ? s : [s]);

// three "reduction" figures share one layout
function reduction({ title, bLabel, inT, mid, back, outT, extra = [], dx = 0 }) {
  const nodes = [
    { id: 'T', x: 245 - dx, y: 140, shape: 'box', w: 130, h: 96, label: 'Transform' },
    { id: 'B', x: 545 + dx, y: 140, shape: 'box', w: 130, h: 96, label: bLabel, kind: 'c4' },
    ghost('i0', 10, 108), ghost('i1', 180 - dx, 108), ghost('m0', 310 - dx, 108), ghost('m1', 480 + dx, 108),
    ghost('b0', 480 + dx, 172), ghost('b1', 310 - dx, 172), ghost('o0', 180 - dx, 172), ghost('o1', 10, 172),
  ];
  const up = (a) => -14 - 17 * (arr(a).length - 1), down = (a) => 14 + 17 * (arr(a).length - 1);
  const edges = [
    { from: 'i0', to: 'i1', label: inT, labelOff: up(inT) },
    { from: 'm0', to: 'm1', label: mid, labelOff: up(mid) },
    { from: 'b0', to: 'b1', label: back, labelOff: down(back) },
    { from: 'o0', to: 'o1', label: outT, labelOff: down(outT) },
  ];
  return { type: 'graph', w: 640, h: 240, nodes, edges, labels: [{ x: 320, y: 12, text: title, cls: 'dg-cap' }, ...extra] };
}

export const skipped = [
  { id: 525, reason: 'Screenshot of a train/test table split (tables with sketch arrow); better as real HTML tables than a redrawn figure' },
  { id: 585, reason: 'Venn diagram with translucent overlap and a hand-drawn star; needs overlapping-circle fills the kit does not have' },
  { id: 598, reason: 'Program output (networkx drawing of the graph), not a conceptual figure; the same graph is rebuilt from 594-597' },
  { id: 602, reason: 'AI-generated illustration of a population with hundreds of dots; too bespoke' },
];

const cell = (t, x, y) => ({ x, y, text: t, cls: 'dg-t' });
const camGraph = () => {
  const nodes = [
    { id: 'a', x: 175, y: 56, label: '' }, { id: 'b', x: 40, y: 196, label: '' }, { id: 'c', x: 315, y: 196, label: '' },
    { id: 'd', x: 175, y: 336, label: '' }, { id: 'e', x: 560, y: 196, label: '' },
  ].map((n) => ({ ...n, r: 30 }));
  const edges = [['a', 'b'], ['a', 'c'], ['b', 'd'], ['c', 'd'], ['c', 'e']].map(([from, to]) => ({ from, to, arrow: false }));
  const cam = (...ids) => Object.fromEntries(ids.map((i) => [i, { kind: 'solid', icon: 'camera' }]));
  const frames = [
    { nodes: {}, caption: 'The floor plan: rooms are nodes, hallways are edges' },
    { nodes: cam('a'), hi: [0, 1], caption: 'The first camera covers the two hallways at its room' },
    { nodes: cam('a', 'd', 'e'), hi: [0, 1, 2, 3, 4], caption: 'Three cameras cover all hallways' },
    { nodes: cam('b', 'c'), hi: [0, 1, 2, 3, 4], caption: 'Two cameras cover all hallways as well' },
  ];
  return { nodes, edges, frames };
};

export const specs = [
  { old: [503], spec: { label: 'Algorithm for A via reduction to B: the input for A goes into a Transform box, which hands a transformed input to the algorithm for B; the solution from B flows back through Transform as the solution for A.',
    ...reduction({ title: 'Algorithm for A via reduction to B', bLabel: ['Algorithm', 'for B'], inT: 'input for A', mid: 'transform for B', back: 'solve', outT: 'solution for A' }) } },
  { old: [504], spec: { label: 'Partition via reduction to Subset Sum: a = [5, 2, -1, 3, 3] goes in; Transform passes a and the target t = sum(a)/2 = 6 to Subset Sum; Subset Sum returns s = [5, 2, -1]; the result is t1 = s = [5, 2, -1] and t2 = a - s = [3, 3].',
    ...reduction({ title: 'Algorithm for Partition via reduction to Subset Sum', bLabel: ['Algorithm for', 'Subset Sum'], inT: '$a=[5, 2, -1, 3, 3]$', mid: ['$a=[5, 2, -1, 3, 3]$', '$t=\\operatorname{sum}(a)/2=6$'], back: '$s=[5, 2, -1]$', outT: ['$t_1=s=[5, 2, -1]$', '$t_2=a-s=[3, 3]$'] }) } },
  { old: [505], spec: { label: "Subset Sum via reduction to Partition: a = [5, 2, -1, 3, 3] with t = 5 becomes a' = [5, 2, -1, 3, 3, -2], where the extra element is 2t - sum(a). Partition returns t1 = [3, 3, -1] and t2 = [5, 2, -2]; the answer is s = t1 = [3, 3, -1].",
    ...reduction({ title: 'Algorithm for Subset Sum via reduction to Partition', bLabel: ['Algorithm for', 'Partition'], dx: 12, inT: ['$a=[5, 2, -1, 3, 3]$', '$t=5$'], mid: "$\\small a'=[5, 2, -1, 3, 3, \\htmlClass{dg-mark}{-2}]$", back: ['$t_1=[3, 3, -1]$', '$t_2=[5, 2, \\htmlClass{dg-mark}{-2}]$'], outT: '$s=t_1=[3, 3, -1]$',
      extra: [{ x: 455, y: 50, text: '$2t-\\operatorname{sum}(a)$' }] }),
    shapes: [{ type: 'line', x1: 455, y1: 62, x2: 455, y2: 80, arrow: true }] } },

  { old: [507], spec: { type: 'graph', w: 600, h: 300, label: 'The table of subproblems Solution(i, j) for i from 0 to n and j from 0 to target. The bottom right cell, Solution(n, target), is the one we care about.',
    nodes: [
      { id: 'g', x: 285, y: 100, shape: 'box', w: 540, h: 200, kind: 'plain' },
      { id: 'h', x: 462, y: 180, shape: 'box', w: 168, h: 40, label: 'Solution(n, target)', kind: 'hi' },
      ghost('a0', 440, 262)],
    edges: [{ from: 'a0', to: 'h' }],
    labels: [['Solution(0, 0)', 90, 28], ['Solution(0, 1)', 215, 28], ['…', 330, 28], ['Solution(0, target)', 462, 28],
      ['Solution(1, 0)', 90, 76], ['Solution(1, 1)', 215, 76], ['…', 330, 76], ['Solution(1, target)', 462, 76],
      ['⋮', 90, 126], ['⋮', 215, 126], ['⋱', 330, 126], ['⋮', 462, 126],
      ['Solution(n, 0)', 90, 180], ['Solution(n, 1)', 215, 180], ['…', 330, 180]].map(([t, x, y]) => cell(t, x, y))
      .concat([{ x: 420, y: 276, text: 'What we care about', cls: 'dg-cap', anchor: 'end' }]) } },

  { old: [513], spec: { type: 'graph', w: 560, h: 330, label: 'The input x is transformed three ways into x1, x2 and x3 by T1, T2 and T3; each is multiplied by a weight alpha1, alpha2, alpha3 and the results feed y.',
    nodes: [{ id: 'x', x: 50, y: 165, r: 40, label: '$x$', kind: 'c4' }, { id: 'x1', x: 280, y: 48, r: 40, label: '$x_1$' }, { id: 'x2', x: 280, y: 165, r: 40, label: '$x_2$' }, { id: 'x3', x: 280, y: 282, r: 40, label: '$x_3$' }, { id: 'y', x: 510, y: 165, r: 40, label: '$y$', kind: 'c3' }],
    edges: [{ from: 'x', to: 'x1', label: '$T_1$', labelCls: 'dg-nl', labelOff: -20 }, { from: 'x', to: 'x2', label: '$T_2$', labelCls: 'dg-nl', labelOff: -18 }, { from: 'x', to: 'x3', label: '$T_3$', labelCls: 'dg-nl', labelOff: 20 },
      { from: 'x1', to: 'y', label: '$\\cdot\\alpha_1$', labelCls: 'dg-nl', labelOff: -22 }, { from: 'x2', to: 'y', label: '$\\cdot\\alpha_2$', labelCls: 'dg-nl', labelOff: -18 }, { from: 'x3', to: 'y', label: '$\\cdot\\alpha_3$', labelCls: 'dg-nl', labelOff: 22 }] } },

  { old: [529], spec: { type: 'graph', w: 600, h: 190, label: 'S-Learner: one model takes (x, t) and gives a prediction for t=1 and a prediction for t=0.',
    nodes: [{ id: 'm', x: 250, y: 105, shape: 'box', w: 120, h: 60, label: 'Model' }, ghost('i', 70, 105), ghost('p1', 380, 60), ghost('p0', 380, 150)],
    edges: [{ from: 'i', to: 'm' }, { from: 'm', to: 'p1' }, { from: 'm', to: 'p0' }],
    labels: [{ x: 12, y: 105, text: '$(x, t)$', anchor: 'start', cls: 'dg-nl' }, { x: 395, y: 60, text: 'Prediction for $t=1$', anchor: 'start', cls: 'dg-t' }, { x: 395, y: 150, text: 'Prediction for $t=0$', anchor: 'start', cls: 'dg-t' }, { x: 300, y: 14, text: 'S-Learner', cls: 'dg-cap' }] } },
  { old: [530], spec: { type: 'graph', w: 600, h: 230, label: 'T-Learner: x goes into two separate models. Model 1 predicts for t=1 and Model 0 predicts for t=0.',
    nodes: [{ id: 'm1', x: 250, y: 75, shape: 'box', w: 120, h: 56, label: 'Model$_1$' }, { id: 'm0', x: 250, y: 160, shape: 'box', w: 120, h: 56, label: 'Model$_0$' }, ghost('i1', 70, 75), ghost('i0', 70, 160), ghost('p1', 380, 75), ghost('p0', 380, 160)],
    edges: [{ from: 'i1', to: 'm1' }, { from: 'i0', to: 'm0' }, { from: 'm1', to: 'p1' }, { from: 'm0', to: 'p0' }],
    labels: [{ x: 30, y: 75, text: '$x$', cls: 'dg-nl' }, { x: 30, y: 160, text: '$x$', cls: 'dg-nl' }, { x: 395, y: 75, text: 'Prediction for $t=1$', anchor: 'start', cls: 'dg-t' }, { x: 395, y: 160, text: 'Prediction for $t=0$', anchor: 'start', cls: 'dg-t' }, { x: 300, y: 14, text: 'T-Learner', cls: 'dg-cap' }] } },
  { old: [531], spec: { type: 'graph', w: 620, h: 270, label: 'TARNet: x passes through three feed-forward layers; the result and the treatment t meet in a node that routes to one of two heads of two feed-forward layers each, giving the prediction for t=1 or for t=0.',
    nodes: [
      ...[85, 150, 215].map((x, i) => ({ id: 'f' + i, x, y: 125, shape: 'box', w: 40, h: 140, label: 'FF' })),
      { id: 'c', x: 290, y: 125, r: 11, label: '' },
      ...[['u1', 370, 80], ['u2', 435, 80], ['d1', 370, 170], ['d2', 435, 170]].map(([id, x, y]) => ({ id, x, y, shape: 'box', w: 44, h: 50, label: 'FF' })),
      ghost('xi', 25, 125), ghost('t0', 30, 238), ghost('t1', 290, 238), ghost('p1', 475, 80), ghost('p0', 475, 170)],
    edges: [{ from: 'xi', to: 'f0' }, { from: 'f0', to: 'f1' }, { from: 'f1', to: 'f2' }, { from: 'f2', to: 'c' },
      { from: 't0', to: 't1', arrow: false }, { from: 't1', to: 'c' },
      { from: 'c', to: 'u1', label: '$t=1$', labelAt: [318, 84] }, { from: 'c', to: 'd1', label: '$t=0$', labelAt: [318, 166] },
      { from: 'u1', to: 'u2' }, { from: 'd1', to: 'd2' }, { from: 'u2', to: 'p1' }, { from: 'd2', to: 'p0' }],
    labels: [{ x: 10, y: 125, text: '$x$', cls: 'dg-nl', anchor: 'start' }, { x: 10, y: 238, text: '$t$', cls: 'dg-nl', anchor: 'start' },
      { x: 485, y: 80, text: 'Prediction for $t=1$', cls: 'dg-t', anchor: 'start' }, { x: 485, y: 170, text: 'Prediction for $t=0$', cls: 'dg-t', anchor: 'start' }, { x: 310, y: 14, text: 'TARNet', cls: 'dg-cap' }] } },
];

// ── second half ──
const ell = (id, x, y, label, o = {}) => ({ id, x, y, shape: 'box', w: 150, h: 38, label, ...o });
const AXES = [ghost('ya', 14, 322), ghost('yb', 14, 24), ghost('xb', 505, 322)];
const axesEdges = [{ from: 'ya', to: 'yb' }, { from: 'ya', to: 'xb' }];
const axesLabels = [{ x: 22, y: 10, text: 'Accuracy', anchor: 'start' }, { x: 270, y: 346, text: 'Interpretability', cls: 'dg-cap' }];
const ebmBase = () => [ell('nn', 118, 52, 'Neural Network', { kind: 'c1' }), ell('gb', 187, 94, 'Gradient Boosting'), ell('rf', 249, 152, 'Random Forest'), ell('dt', 396, 215, 'Decision Tree'), ell('lr', 438, 267, 'Linear Regression')];
const dgNode = (id, x, y, label, kind) => ({ id, x, y, r: 52, label, kind });
const dot = (id, x, y, kind) => ({ id, x, y, r: 6, label: '', kind });
const circleDots = (cx, spec, k) => spec.map(([x, y, kind], i) => dot('d' + cx + '_' + i, cx + x * k, 100 + y * k, kind));
const bigDots = (cx, spec, k) => circleDots(cx, spec, k).map((n) => ({ ...n, r: 8 }));

specs.push(
  { old: [538], spec: { type: 'graph', w: 520, h: 355, label: 'Accuracy against interpretability: Neural Network and Gradient Boosting and Random Forest are accurate but hard to interpret; Decision Tree and Linear Regression are interpretable but less accurate.',
    nodes: [...AXES, ...ebmBase()], edges: axesEdges, labels: axesLabels } },
  { old: [539], spec: { type: 'graph', w: 520, h: 355, label: 'The same accuracy against interpretability chart with the Explainable Boosting Machine added in the top right: both accurate and interpretable.',
    nodes: [...AXES, ...ebmBase(), { id: 'ebm', x: 433, y: 92, r: 58, label: ['Explainable', 'Boosting', 'Machine'], kind: 'hisoft' }], edges: axesEdges, labels: axesLabels } },

  { old: [549], spec: { type: 'graph', w: 640, h: 120, label: 'A node x with an arrow to a node y, labelled with a question mark: what does x do to y?',
    nodes: [{ id: 'x', x: 56, y: 62, r: 50, label: '*x*', kind: 'c4' }, { id: 'y', x: 584, y: 62, r: 50, label: '*y*', kind: 'c3' }], edges: [{ from: 'x', to: 'y' }], labels: [{ x: 320, y: 40, text: '?', cls: 'dg-cap' }] } },
  { old: [550], spec: { type: 'graph', w: 640, h: 120, label: 'The same two nodes, x and y, with the arrow labelled "times 2": y is twice x.',
    nodes: [{ id: 'x', x: 56, y: 62, r: 50, label: '*x*', kind: 'c4' }, { id: 'y', x: 584, y: 62, r: 50, label: '*y*', kind: 'c3' }], edges: [{ from: 'x', to: 'y' }], labels: [{ x: 320, y: 40, text: '·2', cls: 'dg-cap' }] } },
  { old: [551], spec: { type: 'graph', w: 520, h: 390, label: 'A causal graph: Duty points to Overtime and to Income; Overtime points to Income and to Happiness; Income points to Happiness.',
    nodes: [dgNode('d', 260, 56, 'Duty', 'hi'), dgNode('o', 70, 195, 'Overtime', 'c4'), dgNode('i', 450, 195, 'Income', 'c3'), dgNode('h', 260, 334, 'Happiness', 'c1')],
    edges: [{ from: 'd', to: 'o' }, { from: 'd', to: 'i' }, { from: 'o', to: 'i' }, { from: 'o', to: 'h' }, { from: 'i', to: 'h' }] } },

  { old: [555], spec: { type: 'graph', w: 600, h: 300, label: 'The data is split into two parts: a smaller top part becomes Data Part 1 and the larger bottom part becomes Data Part 2.',
    nodes: [{ id: 'p1', x: 90, y: 75, shape: 'box', w: 150, h: 70, kind: 'c3' }, { id: 'p2', x: 90, y: 185, shape: 'box', w: 150, h: 150, kind: 'c4' },
      { id: 'q1', x: 500, y: 65, shape: 'box', w: 150, h: 70, kind: 'c3' }, { id: 'q2', x: 500, y: 215, shape: 'box', w: 150, h: 130, kind: 'c4' }],
    edges: [{ from: 'p1', to: 'q1' }, { from: 'p2', to: 'q2' }],
    labels: [{ x: 90, y: 14, text: 'Data', cls: 'dg-cap' }, { x: 500, y: 14, text: 'Data Part 1', cls: 'dg-cap' }, { x: 500, y: 126, text: 'Data Part 2', cls: 'dg-cap' }, { x: 290, y: 140, text: 'split' }] } },

  { old: [558], spec: { type: 'graph', w: 640, h: 235, label: 'Three circles of dots: "total chaos" mixes four green and four orange dots, "cleaner" has six green and one orange, "perfection" has only green dots.',
    nodes: [
      ...[100, 320, 540].map((cx, i) => ({ id: 'c' + i, x: cx, y: 100, r: 91, label: '', kind: 'plain' })),
      ...bigDots(100, [[-28, -72, 'gs'], [27, -60, 'ms'], [-62, -28, 'ms'], [2, -5, 'ms'], [80, -18, 'gs'], [-58, 44, 'gs'], [55, 52, 'ms'], [25, 87, 'gs']], 0.711),
      ...bigDots(320, [[-37, -60, 'gs'], [56, -45, 'gs'], [-75, -1, 'gs'], [-3, -3, 'ms'], [71, 32, 'gs'], [-55, 78, 'gs'], [14, 88, 'gs']], 0.711),
      ...bigDots(540, [[-29, -69, 'gs'], [61, -30, 'gs'], [-65, -19, 'gs'], [-9, 15, 'gs'], [48, 29, 'gs'], [-52, 64, 'gs'], [55, 97, 'gs']], 0.711)],
    labels: [{ x: 100, y: 220, text: 'total chaos', cls: 'dg-cap' }, { x: 320, y: 220, text: 'cleaner', cls: 'dg-cap' }, { x: 540, y: 220, text: 'perfection', cls: 'dg-cap' }] } },

  { old: [564], spec: { type: 'graph', w: 600, h: 400, label: 'A decision tree: if x2 < -0.15 is yes, test x1 < 0.046 (yes gives Output 0, no gives Output 1); if x2 < -0.15 is no, the output is 0.',
    nodes: [{ id: 'r', x: 330, y: 50, shape: 'box', w: 140, h: 42, label: '*x*_2 < -0.15' }, { id: 'a', x: 160, y: 185, shape: 'box', w: 140, h: 42, label: '*x*_1 < 0.046' },
      { id: 'o0', x: 510, y: 205, r: 46, label: 'Output 0', kind: 'c2' }, { id: 'l', x: 70, y: 335, r: 46, label: 'Output 0', kind: 'c2' }, { id: 'm', x: 250, y: 335, r: 46, label: 'Output 1', kind: 'hisoft' }],
    edges: [{ from: 'r', to: 'a', label: 'yes' }, { from: 'r', to: 'o0', label: 'no' }, { from: 'a', to: 'l', label: 'yes' }, { from: 'a', to: 'm', label: 'no' }] } },

  { old: [575], spec: { type: 'graph', w: 450, h: 450, label: 'A square split into six rectangles R1 to R6 by axis-parallel lines: R3 across the top left, R1 and R2 stacked on the right, R4 in the middle, R6 and R5 stacked on the left.',
    nodes: [['R_1', 305, 7, 127, 213], ['R_2', 305, 220, 127, 212], ['R_3', 7, 7, 298, 85], ['R_4', 135, 92, 170, 340], ['R_5', 7, 390, 128, 42], ['R_6', 7, 92, 128, 298]]
      .map(([label, x, y, w, h], i) => ({ id: 'r' + i, x: x + w / 2 + 5, y: y + h / 2 + 5, shape: 'box', w, h, label: '*R*' + label.slice(1), kind: 'plain' })) } },

  { old: [588], spec: { type: 'graph', w: 640, h: 330, label: 'Two RFID chips try to open a door guarded by a reader holding secret s. The chip holding the same secret sends s, gets approved and the door opens. The chip holding another secret s\' sends it, gets rejected and the door stays locked.',
    nodes: [{ id: 'rd', x: 105, y: 165, shape: 'box', w: 170, h: 76, label: ['Reader', 'holding secret s'] },
      { id: 'c1', x: 530, y: 55, shape: 'box', w: 180, h: 80, label: ['RFID chip', 'holding the', 'same secret s'], kind: 'c3' }, { id: 'c2', x: 530, y: 275, shape: 'box', w: 180, h: 80, label: ['RFID chip', 'holding another', "secret s'"], kind: 'c1' }],
    edges: [{ from: 'c1', to: 'rd', dash: true }, { from: 'c2', to: 'rd', dash: true }],
    labels: [{ x: 205, y: 50, anchor: 'start', text: ['1. send s', '2. get approved', '3. ?????', '4. door opens!'] }, { x: 205, y: 285, anchor: 'start', text: ["1. send s'", '2. get rejected', '3. !!!!!', '4. door remains locked'] }] } },

  { old: [591], spec: { type: 'graph', w: 640, h: 165, label: 'Challenge and response: the reader R sends a random challenge a to the tag T, which holds the same secret; the tag answers with b = the pair of a and s. This is repeated several times.',
    nodes: [{ id: 'R', x: 85, y: 84, shape: 'box', w: 150, h: 90, label: ['Reader $R$', 'holding', 'secret $s$'] }, { id: 'T', x: 555, y: 84, shape: 'box', w: 150, h: 90, label: ['Tag $T$', 'holding the', 'same secret $s$'], kind: 'c3' },
      ghost('c0', 170, 40), ghost('c1', 470, 40), ghost('r0', 470, 128), ghost('r1', 170, 128)],
    edges: [{ from: 'c0', to: 'c1', label: 'challenge: random $a$', labelOff: -14 }, { from: 'r0', to: 'r1', label: 'response: $b = \\langle a, s\\rangle$', labelOff: -14 }],
    shapes: [{ type: 'path', d: 'M241.4 72.5 A20 20 0 1 0 241.4 95.5', bold: true, arrow: true }],
    labels: [{ x: 266, y: 84, text: '(repeat several times)', anchor: 'start' }] } },

  { old: [594, 595, 596, 597], animated: true, spec: { type: 'graph', w: 600, h: 415, step: 2.6, label: 'Museum floor plan as a graph of five rooms and five hallways. First no cameras; then one camera in the top room covers its two hallways; then three cameras cover all hallways; then two cameras, in the left and middle rooms, cover all hallways as well.', ...camGraph() } },
);
