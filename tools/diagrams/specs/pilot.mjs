// One entry per old image (or group of old images) -> the shared-kit spec that replaces it.
// old: ids in tools/diagrams/manifest.json order; the spec's "type" picks the primitive in tools/lib/diagrams-render.mjs.
const dice = (cells, extra = {}) => ({ type: 'cells', ...extra, cells });
const W = { kind: 'win' };

export const skipped = [];
export const specs = [
  // ── How long until you roll two consecutive sixes? ──
  { old: [285], spec: dice([4, 2, 6, 1, 3, { t: 6, ...W }, { t: 6, ...W }], { label: 'A game: 4, 2, 6, 1, 3, 6, 6. The last two rolls are both sixes.' }) },
  { old: [286], spec: dice([1, 2, 3, 6, 6, 5, 1, 7, { t: 6, ...W }, { t: 6, ...W }], { sep: [1, 3, 5, 7], label: 'The same rolls cut into pairs. Only the last pair is two sixes.' }) },
  { old: [287], spec: dice([1, 2, 3, { t: 6, ...W }, { t: 6, ...W }, 5, 1, 7, 6, 6], { label: 'Without pairs: the two sixes in positions four and five already win.' }) },
  { old: [288], spec: { type: 'graph', w: 620, h: 190, label: 'Three states: S0 moves to S1 with probability 1/6 and stays with 5/6; S1 moves to S2 with 1/6 and back to S0 with 5/6; S2 is absorbing.',
    nodes: [{ id: 's0', x: 110, y: 95, r: 30, label: 'S_0' }, { id: 's1', x: 310, y: 95, r: 30, label: 'S_1' }, { id: 's2', x: 510, y: 95, r: 30, label: 'S_2', kind: 'hi' }],
    edges: [{ from: 's0', to: 's1', bend: -20, label: '1/6' }, { from: 's1', to: 's0', bend: -20, label: '5/6' }, { from: 's1', to: 's2', label: '1/6' }, { from: 's0', to: 's0', loop: 'left', label: '5/6' }, { from: 's2', to: 's2', loop: 'right', label: '1' }] } },

  // ── Bellman-Ford: graph, then the four steps as one animation ──
  { old: [258], spec: { type: 'graph', w: 620, h: 410, label: 'A directed graph with four nodes and weighted edges.', ...(() => { const g = bf(); return { nodes: g.nodes, edges: g.edges }; })() } },
  { old: [259, 260, 261, 262], animated: true, spec: { type: 'graph', w: 620, h: 450, step: 2.6, label: 'Four steps of Bellman-Ford on the graph: node 0 starts at distance 0; relaxing 0→1 and 0→2 gives -1 and 1; relaxing 1→3 gives 0; relaxing 3→2 improves node 2 from 1 to 0.', ...(() => { const g = bf(); return { nodes: g.nodes, edges: g.edges, frames: g.frames }; })() } },

  // ── pipeline, tree, two pointers, loop, geometry, convex/concave ──
  { old: [30], spec: { type: 'graph', w: 660, h: 310, label: 'Each channel (TV, Radio, Banners) goes through carryover and then saturation. Together they feed a linear regression that predicts sales.', ...pipeline() } },
  { old: [294], spec: { type: 'tree', label: 'Sales hierarchy: Total splits into Cat and Dog. Cat holds A and B; Dog holds C, D and E.', dx: 110, root: { label: 'Total', children: [{ label: 'Cat', children: [{ label: 'A' }, { label: 'B' }] }, { label: 'Dog', children: [{ label: 'C' }, { label: 'D' }, { label: 'E' }] }] } } },
  { old: [155], spec: { type: 'cells', joined: true, left: 76, rowLabel: 'nums:', cells: ['−2', 1, 1, 3, 4, 5], pointers: [{ at: 2, text: '*left*' }, { at: 4, text: '*right*' }], aside: 'target: 4', asideW: 64, label: 'The sorted array nums = [−2, 1, 1, 3, 4, 5] with target 4. The left pointer is at index 2 and the right pointer at index 4.' } },
  { old: [192], spec: { type: 'graph', w: 600, h: 250, label: 'The loop between agent and environment: the agent takes an action, the environment changes state, rewards the agent, and the agent observes the new state.',
    nodes: [{ id: 'a', x: 120, y: 115, shape: 'box', w: 130, h: 110, label: 'Agent' }, { id: 'e', x: 470, y: 115, r: 66, label: ['Environment', '(Game)'], kind: 'c4' }],
    edges: [{ from: 'a', to: 'e', bend: -42, label: '1. takes action' }, { from: 'e', to: 'a', bend: -42, label: '3. rewards agent' }],
    labels: [{ x: 520, y: 30, text: '2. changes state', anchor: 'middle' }, { x: 120, y: 214, text: '4. observes new state', anchor: 'middle' }] } },
  { old: [168], spec: { type: 'points', w: 700, h: 340, label: 'The directed line from A to B. Point C lies to its left, point D to its right.',
    lines: [{ x1: 20, y1: 318, x2: 650, y2: 30, arrow: true, bold: true }],
    points: [{ x: 143, y: 262, label: 'A', labelAt: [16, 22] }, { x: 499, y: 99, label: 'B', labelAt: [16, 24] }, { x: 335, y: 57, label: 'C', labelAt: [18, -12], kind: 'c4' }, { x: 301, y: 287, label: 'D', labelAt: [18, -14], kind: 'c1' }],
    notes: [{ x: 180, y: 28, text: 'on the left', from: [250, 36], to: [316, 52] }, { x: 450, y: 312, text: 'on the right', from: [390, 312], to: [322, 292] }] } },
  { old: [310], spec: { type: 'axes', w: 520, h: 230, label: 'Two sketches: a convex function (a valley) and a concave function (a hill).',
    panels: [{ x: 10, y: 8, w: 220, h: 170, fn: (t) => 0.1 + 0.9 * (2 * t - 1) ** 2, label: 'Convex' }, { x: 290, y: 8, w: 220, h: 170, fn: (t) => 0.95 - 0.85 * (2 * t - 1) ** 2, label: 'Concave' }] } },
];

// ---- shared pieces used by more than one figure ----
function bf() {
  const nodes = [{ id: '0', x: 70, y: 210, label: '0' }, { id: '1', x: 310, y: 66, label: '1' }, { id: '3', x: 550, y: 210, label: '3' }, { id: '2', x: 310, y: 352, label: '2', noteAt: 'bottom' }];
  const edges = [{ from: '0', to: '1', label: '−1' }, { from: '1', to: '3', label: '1' }, { from: '3', to: '0', label: '1' }, { from: '0', to: '2', label: '1' }, { from: '3', to: '2', bend: 14, label: '0' }, { from: '2', to: '3', bend: 14, label: '2' }];
  const d = (...v) => Object.fromEntries(['0', '1', '3', '2'].map((id, i) => [id, { note: 'dist = ' + v[i] }]));
  const hi = (o, ...ids) => { ids.forEach((i) => (o[i] = { ...o[i], kind: 'hi' })); return o; };
  const frames = [
    { nodes: hi(d('0', '∞', '∞', '∞'), '0'), caption: 'Start: only node 0 is known' },
    { nodes: hi(d('0', '−1', '∞', '1'), '1', '2'), hi: [0, 3], caption: 'Relax 0→1 and 0→2' },
    { nodes: hi(d('0', '−1', '0', '1'), '3'), hi: [1], caption: 'Relax 1→3' },
    { nodes: hi(d('0', '−1', '0', '0'), '2'), hi: [4], caption: 'Relax 3→2: 0 + 0 is better than 1' },
  ];
  return { nodes, edges, frames };
}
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
