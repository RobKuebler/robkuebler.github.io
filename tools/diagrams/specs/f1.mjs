// Batch f1: hand-made diagrams redone as HTML-grade SVG after the author's feedback (decision tree with data tables, split worked example, classifier -> regressor flow).
export const skipped = [];

const HEAD4 = ['*X*_1', '*X*_2', '*X*_3', '*X*_4'];
const tbl4 = (cx, cy, rows) => ({ x: cx, y: cy, head: HEAD4, colWs: [30, 30, 30, 30], rowH: 22, rows, kind: 'soft' });
const stem = (cx, cy, tx, ty) => ({ d: 'M' + cx + ' ' + (cy + 28) + ' V' + (cy + 44) + ' H' + tx + ' V' + ty, arrow: true });
const yn = (x, y, t) => ({ x, y, text: t, cls: 'dg-caption dg-halo' });
const dia = (x, y, label) => ({ x, y, w: 120, h: 56, label });

// ---- toy eTree with one more level (id 131) ----
const tree = {
  type: 'stage', w: 640, h: 520,
  label: 'A toy encoding tree with four data rows (columns X1 to X4). The first split asks whether X1 is at most 4. If yes, X2 at least 3 is asked: if no, the row (3.5, 2.6, 0, C) lands in bin 3; if yes, X1 at least 2 is asked, sending (2.2, 3.6, 1, B) to bin 1 and (1.7, 4.3, 0, A) to bin 2. If X1 is not at most 4, X4 equals B is asked: yes leads to bin 4, which is empty, no leads to bin 5 with the row (4.1, 1.9, 1, A).',
  tables: [
    tbl4(330, 62, [['1.7', '4.3', '0', 'A'], ['2.2', '3.6', '1', 'B'], ['3.5', '2.6', '0', 'C'], ['4.1', '1.9', '1', 'A']]),
    tbl4(60, 470, [['2.2', '3.6', '1', 'B']]), tbl4(190, 470, [['1.7', '4.3', '0', 'A']]),
    tbl4(320, 362, [['3.5', '2.6', '0', 'C']]), tbl4(450, 362, [['', '', '', '']]), tbl4(580, 362, [['4.1', '1.9', '1', 'A']]),
  ],
  diamonds: [dia(330, 170, '*X*_1 ≤ 4?'), dia(215, 266, '*X*_2 ≥ 3?'), dia(505, 266, '*X*_4 = B?'), dia(125, 362, '*X*_1 ≥ 2?')],
  paths: [
    { d: 'M330 120 V138', arrow: true },
    stem(330, 170, 215, 238), stem(330, 170, 505, 238),
    stem(215, 266, 125, 334), stem(215, 266, 320, 340),
    stem(505, 266, 450, 340), stem(505, 266, 580, 340),
    stem(125, 362, 60, 448), stem(125, 362, 190, 448),
  ],
  notes: [
    yn(272, 206, 'Yes'), yn(388, 206, 'No'), yn(170, 302, 'Yes'), yn(268, 302, 'No'), yn(478, 302, 'Yes'), yn(542, 302, 'No'), yn(92, 398, 'Yes'), yn(158, 398, 'No'),
    { x: 450, y: 398, text: '(empty)', cls: 'dg-free' },
    { x: 320, y: 402, text: 'Bin 3', cls: 'dg-caption' }, { x: 450, y: 422, text: 'Bin 4', cls: 'dg-caption' }, { x: 580, y: 402, text: 'Bin 5', cls: 'dg-caption' },
    { x: 60, y: 510, text: 'Bin 1', cls: 'dg-caption' }, { x: 190, y: 510, text: 'Bin 2', cls: 'dg-caption' },
  ],
};

// ---- worked split example: five samples, split on Feature 3 > 4 (id 1254) ----
const HEAD = ['Feature 1', 'Feature 2', 'Feature 3', 'Label'];
const WS = [76, 76, 76, 54];
const tbl = (x, y, rows) => ({ x, y, head: HEAD, colWs: WS, rowH: 24, rows, kind: 'soft' });
const fbox = (x, y, w, t) => ({ x, y, w, h: 38, label: t, kind: 'plain', tcls: 'dg-free' });
const split = {
  type: 'stage', w: 640, h: 650,
  label: 'Five samples with three features and a label are split by the question "Feature 3 > 4?". The full table has rows (4, 3, 6, 0), (2, 2, 2, 1), (1, 1, 3, 1), (6, 6, 1, 1), (3, 1, 3, 0), with p1 = 3/5 and I1 = 3/5 log2(5/3) + 2/5 log2(5/2) ≈ 0.971. Yes: one row (4, 3, 6, 0) with p = 0 and I = 0. No: four rows (2, 2, 2, 1), (1, 1, 3, 1), (6, 6, 1, 1), (3, 1, 3, 0) with p = 3/4 and I ≈ 0.811. The weighted impurity is I2 = 1/5 · I21 + 4/5 · I22 ≈ 0.649, so the gain is G = I1 − I2 ≈ 0.322.',
  tables: [
    tbl(150, 92, [[4, 3, 6, 0], [2, 2, 2, 1], [1, 1, 3, 1], [6, 6, 1, 1], [3, 1, 3, 0]]),
    tbl(160, 366, [[4, 3, 6, 0]]),
    tbl(480, 366, [[2, 2, 2, 1], [1, 1, 3, 1], [6, 6, 1, 1], [3, 1, 3, 0]]),
  ],
  diamonds: [{ x: 320, y: 230, w: 190, h: 76, label: 'Feature 3 > 4?' }],
  paths: [
    { d: 'M225 230 H160 V337', arrow: true, bold: true }, { d: 'M415 230 H480 V299', arrow: true, bold: true },
    { d: 'M140 488 V532 H168', arrow: true }, { d: 'M500 488 V532 H472', arrow: true }, { d: 'M320 552 V576', arrow: true },
  ],
  boxes: [
    fbox(470, 54, 120, '$p_1 = \\frac{3}{5}$'), fbox(470, 108, 292, '$I_1 = \\frac{3}{5}\\log_2\\frac{5}{3} + \\frac{2}{5}\\log_2\\frac{5}{2} \\approx 0.971$'),
    fbox(80, 468, 104, '$p_2^1 = 0$'), fbox(200, 468, 100, '$I_2^1 = 0$'), fbox(440, 468, 112, '$I_2^2 \\approx 0.811$'), fbox(560, 468, 100, '$p_2^2 = \\frac{3}{4}$'),
    fbox(320, 532, 300, '$I_2 = \\frac{1}{5}\\cdot I_2^1 + \\frac{4}{5}\\cdot I_2^2 \\approx 0.649$'), fbox(320, 604, 190, '$G = I_1 - I_2 \\approx 0.322$'),
  ],
  notes: [yn(190, 220, 'Yes'), yn(450, 220, 'No')],
};

// ---- zero-inflated regressor at prediction time (id 1474) ----
const flow = {
  type: 'graph', w: 640, h: 320,
  label: 'Prediction time. The input x goes into a classifier C that asks whether the output should be zero. If C(x) = 1 (yes), the output is 0. If C(x) = 0 (no), x goes on to a regressor R, and the output is R(x).',
  nodes: [
    { id: 'x', x: 42, y: 110, r: 24, label: '*x*' },
    { id: 'C', x: 240, y: 110, shape: 'box', w: 230, h: 70, label: ['Classifier $C$', 'Should the output be zero?'], kind: 'soft' },
    { id: 'R', x: 565, y: 110, shape: 'box', w: 140, h: 70, label: 'Regressor $R$', kind: 'soft' },
    { id: 'z', x: 240, y: 262, r: 26, label: '0' },
    { id: 'o', x: 565, y: 262, r: 30, label: '$R(x)$' },
  ],
  edges: [
    { from: 'x', to: 'C' },
    { from: 'C', to: 'R', label: '$C(x)=0$ (no)', labelAt: [425, 84] },
    { from: 'C', to: 'z', label: '$C(x)=1$ (yes)', labelAt: [330, 190] },
    { from: 'R', to: 'o' },
  ],
  labels: [{ x: 320, y: 26, text: 'Prediction time', cls: 'dg-cap' }],
};

export const specs = [{ old: [131], spec: tree }, { old: [1254], spec: split }, { old: [1474], spec: flow }];
