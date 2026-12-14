// The diagrams of "The Chronicles of Chronos", drawn with the diagram kit (local copy: diagrams-render.mjs).
// Prints {name: svg} as JSON; build.sh writes it to figures.json, and build.mjs inlines it for "@dg <name>".
// Each diagram has a wide version (640 px) and a phone version (340 px), see .dg-d / .dg-m in writing/diagrams.css.
import { render } from './diagrams-render.mjs';

const box = (x, y, w, h, label, kind = 'plain', cls = 'dg-t') => ({ type: 'rect', x, y, w, h, kind, label, cls });
const txt = (x, y, text, cls = 'dg-note', anchor = 'middle') => ({ type: 'text', x, y, text, cls, anchor });
const arrow = (x1, y1, x2, y2, extra = {}) => ({ type: 'line', x1, y1, x2, y2, arrow: true, ...extra });
const both = (wide, narrow) =>
  render(wide, { boost: true }).replace('class="dg-svg ', 'class="dg-svg dg-d ') +
  render(narrow).replace('class="dg-svg ', 'class="dg-svg dg-m ');

// ---- Chronos: scale, quantize, T5, sample, unscale ----
const C1_LABEL = 'Chronos pipeline: the context 112, 118, 132 and so on is divided by its mean absolute value 280.3, each scaled value is replaced by the token of its nearest bin (2104, 2106, ..., EOS), T5 encodes the tokens, the decoder outputs probabilities for all 4,096 tokens, a token is sampled and fed back H times, and the sampled tokens are mapped back to values and multiplied by 280.3.';
const inSteps = [['112, 118, …', 'plain', 'context'], ['÷ 280.3', 'soft', 'scale'], ['nearest bin', 'soft', 'quantize'], ['2104, 2106, …', 'plain', 'tokens + EOS'], ['T5 encoder', 'solid', 'model']];
const outSteps = [['441, 417, …', 'plain', 'forecast'], ['× 280.3', 'soft', 'unscale'], ['bin center', 'soft', 'dequantize'], ['sample', 'soft', '20 paths'], ['T5 decoder', 'solid', '']];
function c1Wide() {
  const W = 112, G = 20, x = (i) => i * (W + G), y1 = 30, y2 = 140, H = 40;
  const shapes = [];
  inSteps.forEach(([l, k, cap], i) => {
    shapes.push(txt(x(i) + W / 2, y1 - 14, cap, 'dg-caption'), box(x(i), y1, W, H, l, k, k === 'solid' ? 'dg-nl' : 'dg-t'));
    if (i < 4) shapes.push(arrow(x(i) + W + 2, y1 + H / 2, x(i + 1) - 3, y1 + H / 2));
  });
  shapes.push(arrow(x(4) + W / 2, y1 + H + 2, x(4) + W / 2, y2 - 3));
  outSteps.forEach(([l, k, cap], i) => {
    shapes.push(box(x(i), y2, W, H, l, k, k === 'solid' ? 'dg-nl' : 'dg-t'));
    if (cap) shapes.push(txt(x(i) + W / 2, y2 + H + 16, cap, 'dg-caption'));
    if (i < 4) shapes.push(arrow(x(i + 1) - 2, y2 + H / 2, x(i) + W + 3, y2 + H / 2));
  });
  shapes.push(txt(x(4) + W / 2 - 8, (y1 + H + y2) / 2, '4,096 probabilities', 'dg-note', 'end'));
  // feedback loop: the sampled token goes back into the decoder
  shapes.push({ type: 'path', d: 'M' + (x(3) + W / 2) + ' ' + (y2 + H + 28) + ' V' + (y2 + H + 40) + ' H' + (x(4) + W / 2) + ' V' + (y2 + H + 3), arrow: true });
  shapes.push(txt((x(3) + x(4) + W) / 2, y2 + H + 54, 'append, repeat H times', 'dg-note'));
  return { type: 'points', w: 640, h: 250, label: C1_LABEL, shapes };
}
function c1Narrow() {
  const W = 150, H = 36, G = 18, xl = 0, xr = 190, y = (i) => 10 + i * (H + G);
  const shapes = [];
  inSteps.forEach(([l, k], i) => {
    shapes.push(box(xl, y(i), W, H, l, k, k === 'solid' ? 'dg-nl' : 'dg-t'));
    if (i < 4) shapes.push(arrow(xl + W / 2, y(i) + H + 2, xl + W / 2, y(i + 1) - 3));
  });
  outSteps.forEach(([l, k], i) => {
    shapes.push(box(xr, y(i), W, H, l, k, k === 'solid' ? 'dg-nl' : 'dg-t'));
    if (i < 4) shapes.push(arrow(xr + W / 2, y(i + 1) - 2, xr + W / 2, y(i) + H + 3));
  });
  shapes.push(arrow(xl + W + 2, y(4) + H / 2, xr - 3, y(4) + H / 2));
  shapes.push(txt(xr + W / 2, y(4) + H + 18, 'fed back, H times', 'dg-note'));
  return { type: 'points', w: 340, h: y(4) + H + 30, label: C1_LABEL, shapes };
}

// ---- Chronos-Bolt: patches, encoder with [REG], one decoder step, quantile head ----
const BOLT_LABEL = 'Chronos-Bolt: the context is cut into 9 patches of 16 values, each patch plus its 16 mask bits (32 numbers) goes through a residual block to a 512-dimensional embedding, the T5 encoder reads the 9 patch embeddings plus a [REG] token, the T5 decoder runs once from a single start token, and a residual block turns its output into 9 quantiles for each of 64 steps.';
function bolt(Wd) {
  const narrow = Wd < 400, cw = narrow ? 26 : 34, gap = narrow ? 4 : 6, n = 10, rowW = n * cw + (n - 1) * gap;
  const encW = narrow ? 340 : 400, x0 = (encW - rowW) / 2, shapes = [];
  shapes.push(txt(encW / 2, 12, narrow ? '9 patches + [REG]' : '9 patches (16 values + 16 mask bits) + [REG]', 'dg-caption'));
  for (let i = 0; i < n; i++) {
    const reg = i === n - 1, x = x0 + i * (cw + gap);
    shapes.push(box(x, 30, cw, cw, reg ? 'R' : 'p' + '_' + (i + 1), reg ? 'hi' : 'plain', 'dg-note'));
    shapes.push(arrow(x + cw / 2, 30 + cw + 2, x + cw / 2, 96 - 3, { thin: true }));
  }
  shapes.push(txt(encW / 2, 30 + cw + (96 - 30 - cw) / 2, 'residual block: 32 → 512', 'dg-note dg-halo'));
  shapes.push(box(0, 96, encW, 40, 'T5 encoder · 10 tokens × 512', 'solid', 'dg-nl'));
  const dx = narrow ? 70 : encW + 40, dy = narrow ? 170 : 96, dW = narrow ? 200 : 200;
  if (narrow) shapes.push(arrow(dx + dW / 2, 136 + 2, dx + dW / 2, dy - 3));
  else shapes.push(arrow(encW + 2, 116, dx - 3, 116));
  shapes.push(box(dx, dy, dW, 40, 'T5 decoder · 1 step', 'solid', 'dg-nl'));
  shapes.push(arrow(dx + dW / 2, dy + 42, dx + dW / 2, dy + 80 - 3));
  shapes.push(txt(dx + dW / 2 + 8, dy + 61, '1 × 512', 'dg-note', 'start'));
  shapes.push(box(dx, dy + 80, dW, 36, 'residual block', 'soft'));
  shapes.push(arrow(dx + dW / 2, dy + 118, dx + dW / 2, dy + 150 - 3));
  shapes.push(box(dx, dy + 150, dW, 36, '9 quantiles × 64 steps', 'plain'));
  return { type: 'points', w: Wd, h: dy + 196, label: BOLT_LABEL, shapes };
}

// ---- Chronos-2: rows are series, columns are patches ----
const C2_LABEL = 'Chronos-2 input grid: three rows (the price target, the load forecast and the wind and solar forecast), each with 128 context patches, a [REG] token and 2 future patches. The future patches of the price are empty, those of the two covariates hold their known values. Time attention runs along each row, group attention along each column, across the rows of one group.';
function c2(Wd) {
  const narrow = Wd < 400, lab = narrow ? 56 : 150, cw = narrow ? 32 : 52, gap = narrow ? 5 : 8, rh = narrow ? 34 : 40, rg = 12, top = 46;
  const cols = [['c_1', 'ctx'], ['c_2', 'ctx'], ['…', 'dots'], ['c_{128}', 'ctx'], ['REG', 'reg'], ['f_1', 'fut'], ['f_2', 'fut']];
  const rows = narrow ? [['price', 1], ['load', 0], ['wind', 0]] : [['price (target)', 1], ['load (known)', 0], ['wind + solar (known)', 0]];
  const cx = (j) => lab + j * (cw + gap), ry = (i) => top + i * (rh + rg), shapes = [];
  shapes.push(txt((cx(0) + cx(3) + cw) / 2, 14, 'context patches', 'dg-caption'), { type: 'path', d: 'M' + (cx(0) + 2) + ' 34 V28 H' + (cx(3) + cw - 2) + ' V34' });
  shapes.push(txt((cx(5) + cx(6) + cw) / 2, 14, 'future', 'dg-caption'), { type: 'path', d: 'M' + (cx(5) + 2) + ' 34 V28 H' + (cx(6) + cw - 2) + ' V34' });
  rows.forEach(([name, isTarget], i) => {
    shapes.push(txt(lab - 10, ry(i) + rh / 2, name, narrow ? 'dg-note' : 'dg-t', 'end'));
    cols.forEach(([l, kind], j) => {
      const x = cx(j), y = ry(i);
      if (kind === 'dots') shapes.push(txt(x + cw / 2, y + rh / 2, '…', 'dg-t'));
      else if (kind === 'reg') shapes.push(box(x, y, cw, rh, 'R', 'hi', 'dg-note'));
      else if (kind === 'fut' && isTarget) shapes.push({ type: 'rect', x, y, w: cw, h: rh, r: 6, dash: true, label: '?', cls: 'dg-t' });
      else shapes.push(box(x, y, cw, rh, l, kind === 'fut' ? 'solid' : 'soft', 'dg-note'));
    });
  });
  // time attention: row 0 outline; group attention: column f_1 outline
  const pad = 5, rx0 = cx(0) - pad, rx1 = cx(6) + cw + pad;
  shapes.push({ type: 'rect', x: rx0, y: ry(0) - pad, w: rx1 - rx0, h: rh + 2 * pad, r: 10, dash: true, kind: undefined });
  shapes.push({ type: 'rect', x: cx(5) - pad, y: ry(0) - pad + 2, w: cw + 2 * pad, h: ry(2) + rh - ry(0) + 2 * pad - 4, r: 10, dash: true });
  const by = ry(2) + rh + 26;
  shapes.push(txt(rx0, by, 'time attention: along a row', 'dg-note', 'start'));
  shapes.push(txt(rx1, by + (narrow ? 20 : 0), 'group attention: along a column', 'dg-note', 'end'));
  return { type: 'points', w: Wd, h: by + (narrow ? 34 : 14), label: C2_LABEL, shapes };
}

// ---- Chronos-3: a statement becomes text tokens and a position row ----
const C3_LABEL = 'Chronos-3 with text: the level_shift statement sends its sentence through Qwen3-Embedding-0.6B and a projector into 41 text slots of the series row, and its episode becomes a 0/1 position row in the same group, with its own marker text and a tag token. Group attention connects the two rows. Each row is: task token, 41 text slots, tag, frame token, 378 context patches, [REG], 36 future patches, 459 tokens in total.';
function c3(Wd) {
  const narrow = Wd < 400, lab = narrow ? 0 : 92, g = narrow ? 3 : 4, rh = narrow ? 30 : 36;
  const segs = narrow
    ? [['T', 16, 'plain'], ['text × 41', 60, 'soft'], ['tag', 24, 'soft'], ['F', 18, 'plain'], ['378 ctx', 78, 'plain'], ['R', 18, 'hi'], ['36 fut', 52, 'plain']]
    : [['task', 36, 'plain'], ['41 text slots', 104, 'soft'], ['tag', 32, 'soft'], ['frame', 44, 'plain'], ['378 context patches', 132, 'plain'], ['R', 26, 'hi'], ['36 future', 90, 'plain']];
  const xs = []; let x = lab; for (const s of segs) { xs.push(x); x += s[1] + g; }
  const end = x - g, shapes = [];
  const r1 = narrow ? 22 : 8, sy = r1 + rh + 36, sh = narrow ? 44 : 36, r2 = sy + sh + (narrow ? 50 : 36);
  // the statement sits between the two rows: its sentence goes up into the series, its episode down into the position row
  shapes.push(box(lab, sy, end - lab, sh, narrow ? ['level\\_shift · episode (−1152, 179)', '"a temporary negative level shift, …"'] : 'level\\_shift · episode (−1152, 179) · "a temporary negative level shift, …"', 'plain', 'dg-note'));
  const tx = xs[1] + segs[1][1] / 2, px = xs[4] + segs[4][1] / 2;
  shapes.push(arrow(tx, sy - 2, tx, r1 + rh + 3), txt(tx + 8, (r1 + rh + sy) / 2, narrow ? 'Qwen3 embedding' : 'Qwen3-Embedding + projector', 'dg-note', 'start'));
  shapes.push(arrow(px, sy + sh + 2, px, r2 - 3), txt(px + 8, (sy + sh + r2) / 2, narrow ? 'episode: 0/1' : 'episode as 0/1 values', 'dg-note', 'start'));
  if (narrow) shapes.push(txt(0, r1 - 10, 'series', 'dg-note', 'start'), txt(0, r2 - 10, 'position row', 'dg-note', 'start'));
  else shapes.push(txt(lab - 10, r1 + rh / 2, 'series', 'dg-t', 'end'), txt(lab - 10, r2 + rh / 2, 'position row', 'dg-t', 'end'));
  [r1, r2].forEach((y, i) => segs.forEach(([l, w, kind], j) => {
    if (j === 2 && i === 0) shapes.push({ type: 'rect', x: xs[j], y, w, h: rh, r: 6, dash: true });
    else if (j === 1 && i === 1) shapes.push(box(xs[j], y, w, rh, narrow ? 'marker' : '"<marker\\_0> …"', 'soft', 'dg-note'));
    else if (j === 4 && i === 1) shapes.push(box(xs[j], y, w, rh, narrow ? '0 … 0 1 1' : '0 0 … 0 1 1 1 1', 'plain', 'dg-note'));
    else if (j === 6 && i === 1) shapes.push(box(xs[j], y, w, rh, '1 1 … 0 0', 'solid', 'dg-note'));
    else shapes.push(box(xs[j], y, w, rh, l, kind, 'dg-note'));
  }));
  // group attention: a bracket on the right that joins the two rows
  const bx = end + 6, gy1 = r1 + rh / 2, gy2 = r2 + rh / 2;
  shapes.push({ type: 'path', d: 'M' + (end + 2) + ' ' + gy1 + ' H' + (bx + 8) + ' V' + gy2 + ' H' + (end + 3), arrow: true });
  shapes.push({ type: 'text', x: bx + 20, y: (gy1 + gy2) / 2, text: 'group attention', cls: 'dg-note', anchor: 'middle', rot: 90 });
  const by = r2 + rh + 22;
  shapes.push({ type: 'path', d: 'M' + (xs[0] + 2) + ' ' + (by - 12) + ' V' + (by - 6) + ' H' + (xs[3] + segs[3][1] - 2) + ' V' + (by - 12) });
  shapes.push(txt((xs[0] + xs[3] + segs[3][1]) / 2, by + 8, '44 text tokens', 'dg-note'));
  shapes.push(txt(end, by + 8, narrow ? '459 per row' : '44 + 378 + 1 + 36 = 459 per row', 'dg-note', 'end'));
  return { type: 'points', w: Wd, h: by + 20, label: C3_LABEL, shapes };
}

console.log(JSON.stringify({
  c1: both(c1Wide(), c1Narrow()),
  bolt: both(bolt(640), bolt(340)),
  c2: both(c2(640), c2(340)),
  c3: both(c3(640), c3(340)),
}));
