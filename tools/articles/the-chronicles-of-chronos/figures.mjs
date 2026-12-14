// The diagrams of "The Chronicles of Chronos", drawn with the diagram kit (local copy: diagrams-render.mjs).
// Prints {name: svg} as JSON; build.sh writes it to figures.json, and build.mjs inlines it for "@dg <name>".
// Each diagram has a wide version (640 px) and a phone version (340 px), see .dg-d / .dg-m in writing/diagrams.css.
import { render } from './diagrams-render.mjs';
import { readFileSync } from 'node:fs';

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

// ---- Chronos: tokens and attention mask of a small batch ----
const MASK_LABEL = 'A batch of two series as tokens and attention masks. Series 1 has a missing third value: it becomes the PAD token 0 with mask 0. Series 2 is shorter and padded on the left with two PAD tokens with mask 0. All other tokens, including the final EOS, have mask 1, and attention ignores the positions with mask 0.';
const maskRows = [['series 1', ['2173', '2180', null, '2192', '2183', '2199', 'EOS']], ['series 2', [null, null, '2170', '2182', '2198', '2191', 'EOS']]];
function maskDg(Wd) {
  const narrow = Wd < 400, lab = narrow ? 0 : 120, cw = narrow ? 42 : 58, gap = narrow ? 5 : 8, ch = narrow ? 28 : 32, mh = narrow ? 22 : 24;
  const cx = (j) => lab + j * (cw + gap), shapes = [];
  let y = narrow ? 18 : 6;
  maskRows.forEach(([name, cells], i) => {
    if (narrow) shapes.push(txt(0, y - 10, name, 'dg-note', 'start'));
    else shapes.push(txt(lab - 10, y + ch / 2, name + ': tokens', 'dg-t', 'end'), txt(lab - 10, y + ch + 4 + mh / 2, 'mask', 'dg-note', 'end'));
    cells.forEach((c, j) => {
      const x = cx(j);
      if (c === null) {
        shapes.push({ type: 'rect', x, y, w: cw, h: ch, r: 6, dash: true, label: narrow ? '0' : 'PAD 0', cls: 'dg-note' });
        shapes.push({ type: 'rect', x, y: y + ch + 4, w: cw, h: mh, r: 6, dash: true, label: '0', cls: 'dg-note' });
      } else {
        shapes.push(box(x, y, cw, ch, c, c === 'EOS' ? 'soft' : 'plain', 'dg-note'));
        shapes.push(box(x, y + ch + 4, cw, mh, '1', 'solid', 'dg-note'));
      }
    });
    y += ch + 4 + mh + (narrow ? 34 : 18);
  });
  shapes.push(txt(narrow ? 0 : lab, y + 2, narrow ? 'mask 0: attention ignores it' : 'mask 0: a missing value or left padding, which attention ignores', 'dg-note', 'start'));
  return { type: 'points', w: Wd, h: y + 14, label: MASK_LABEL, shapes };
}

// ---- Chronos: the logits are a table of future steps × vocabulary, the labels pick one cell per row ----
const LOGITS_LABEL = 'The logits of shape (65, 4096) as a table: one row per future step h = 1 to 65 (64 values plus EOS), one column per token id 0 to 4095. The labels of shape (65,) pick one cell per row, the true token: 2269 for h = 1 with probability 3.1%, 2242 for h = 2 with 3.8%, 2354 for h = 64 with 3.2%, and EOS (id 1) for h = 65 with 100%. The loss is the average of minus the log of these probabilities.';
const lgColsWide = ['0', '1', '…', '2242', '…', '2269', '…', '2354', '…', '4095'], lgColsNarrow = ['0', '1', '…', '2242', '2269', '2354', '…', '4095'];
const lgRows = [['h = 1', '2269', '3.1%', '3%'], ['h = 2', '2242', '3.8%', '4%'], ['⋮'], ['h = 64', '2354', '3.2%', '3%'], ['h = 65', '1', '100%', '100%']];
function logitsDg(Wd) {
  const narrow = Wd < 400, lab = narrow ? 44 : 100, nw = narrow ? 34 : 50, dw = narrow ? 12 : 18, g = narrow ? 3 : 4, rh = narrow ? 24 : 28, rg = narrow ? 3 : 4, top = narrow ? 50 : 52;
  const lgCols = narrow ? lgColsNarrow : lgColsWide;
  const xs = []; let x = lab; for (const c of lgCols) { xs.push(x); x += (c === '…' ? dw : nw) + g; }
  const end = x - g, lx = end + (narrow ? 6 : 18), lw = narrow ? 34 : 50, shapes = [];
  shapes.push(txt((lab + end) / 2, 12, narrow ? 'token id (4,096)' : 'token id: the vocabulary of 4,096 tokens', 'dg-caption'));
  shapes.push(txt(lx + lw / 2, 12, 'label', 'dg-caption'), txt(lab - 8, top - 14, narrow ? 'step' : 'future step', 'dg-caption', 'end'));
  lgCols.forEach((c, j) => shapes.push(txt(xs[j] + (c === '…' ? dw : nw) / 2, top - 14, c, 'dg-note')));
  let y = top;
  lgRows.forEach(([name, label, pw, pn]) => {
    if (name === '⋮') {
      shapes.push(txt(lab - 8, y + 10, '⋮', 'dg-t', 'end'), txt((lab + end) / 2, y + 10, '⋮', 'dg-t'), txt(lx + lw / 2, y + 10, '⋮', 'dg-t'));
      y += 22 + rg; return;
    }
    shapes.push(txt(lab - 8, y + rh / 2, name, 'dg-note', 'end'));
    lgCols.forEach((c, j) => {
      if (c === '…') { shapes.push(txt(xs[j] + dw / 2, y + rh / 2, '…', 'dg-note')); return; }
      const hit = c === label;
      shapes.push(box(xs[j], y, nw, rh, hit ? (narrow ? pn : pw) : '', hit ? 'hi' : 'soft', 'dg-note'));
    });
    shapes.push(box(lx, y, lw, rh, label === '1' ? 'EOS' : label, 'plain', 'dg-note'));
    y += rh + rg;
  });
  y += 14;
  shapes.push(txt(narrow ? 0 : lab, y, narrow ? 'each row: softmax over 4,096 tokens' : 'each row: a softmax over all 4,096 tokens; the label picks the true one', 'dg-note', 'start'));
  shapes.push(txt(narrow ? 0 : lab, y + 20, narrow ? 'loss = mean of −log(marked)' : 'loss = the mean of −log(marked probability) over the 65 rows', 'dg-note', 'start'));
  return { type: 'points', w: Wd, h: y + 30, label: LOGITS_LABEL, shapes };
}

// ---- Chronos: forecasts longer than 64 steps ----
const LH_LABEL = 'Forecasting more than 64 steps with Chronos: the model samples 20 paths for the first 64 steps, their median is appended to the context, and the model forecasts the next 64 steps from the longer context. This repeats until the horizon is reached.';
function lhDg(Wd) {
  const narrow = Wd < 400, lab = narrow ? 0 : 70, cw = narrow ? 110 : 190, bw = narrow ? 84 : 120, h = narrow ? 34 : 38, rg = narrow ? 52 : 46, g = 4, s = [];
  const y1 = narrow ? 22 : 8, y2 = y1 + h + rg;
  const ctxX = lab, b1 = ctxX + cw + g, b2 = b1 + bw + g;
  if (narrow) s.push(txt(0, y1 - 10, 'pass 1', 'dg-note', 'start'), txt(0, y2 - 10, 'pass 2', 'dg-note', 'start'));
  else s.push(txt(lab - 10, y1 + h / 2, 'pass 1', 'dg-t', 'end'), txt(lab - 10, y2 + h / 2, 'pass 2', 'dg-t', 'end'));
  s.push(box(ctxX, y1, cw, h, 'context', 'soft', 'dg-note'));
  s.push(box(b1, y1, bw, h, narrow ? '64 sampled' : '64 steps, 20 paths', 'hi', 'dg-note'));
  s.push(box(ctxX, y2, cw, h, 'context', 'soft', 'dg-note'));
  s.push(box(b1, y2, bw, h, narrow ? 'median' : 'median of the 20', 'solid', 'dg-note'));
  s.push(box(b2, y2, bw, h, narrow ? 'next 64' : 'next 64 steps', 'hi', 'dg-note'));
  s.push(arrow(b1 + bw / 2, y1 + h + 3, b1 + bw / 2, y2 - 3));
  s.push(txt(b1 + bw / 2 + 8, y1 + h + rg / 2, narrow ? 'median' : 'take the median, append it', 'dg-note', 'start'));
  s.push({ type: 'path', d: 'M' + (ctxX + 2) + ' ' + (y2 + h + 10) + ' V' + (y2 + h + 16) + ' H' + (b1 + bw - 2) + ' V' + (y2 + h + 10) });
  s.push(txt((ctxX + b1 + bw) / 2, y2 + h + 30, narrow ? 'new context' : 'the new context of the second pass', 'dg-note'));
  return { type: 'points', w: Wd, h: y2 + h + 42, label: LH_LABEL, shapes: s };
}

// ---- Chronos-Bolt: forecasts longer than 64 steps ----
const BLH_LABEL = 'Forecasting more than 64 steps with Chronos-Bolt: the first pass outputs 9 quantile paths for 64 steps. Each of the 9 paths is appended to the context separately, and the model forecasts 9 quantiles for the next 64 steps from each of these 9 contexts. From the resulting 81 paths, it computes 9 empirical quantiles again.';
function blhDg(Wd) {
  const narrow = Wd < 400, lab = narrow ? 0 : 70, cw = narrow ? 70 : 150, bw = narrow ? 70 : 110, h = narrow ? 30 : 32, g = 4, rg = narrow ? 50 : 44, s = [];
  const y1 = narrow ? 22 : 8, y2 = y1 + h + rg, ctxX = lab, b1 = ctxX + cw + g, b2 = b1 + bw + g, end = b2 + bw;
  s.push(box(ctxX, y1, cw, h, 'context', 'soft', 'dg-note'));
  s.push(box(b1, y1, bw, h, narrow ? '9 paths' : '9 quantile paths', 'hi', 'dg-note'));
  s.push(arrow(b1 + bw / 2, y1 + h + 3, b1 + bw / 2, y2 - 3));
  s.push(txt(b1 + bw / 2 + 8, y1 + h + rg / 2, narrow ? 'append each' : 'append each path separately', 'dg-note', 'start'));
  // pass 2: one row per quantile path, the middle ones elided
  const rows = [['0.1', y2], ['0.2', y2 + h + g], ['⋮', y2 + 2 * (h + g)], ['0.9', y2 + 2 * (h + g) + 22]];
  for (const [q, y] of rows) {
    if (q === '⋮') { [ctxX + cw / 2, b1 + bw / 2, b2 + bw / 2].forEach((x) => s.push(txt(x, y + 12, '⋮', 'dg-note'))); continue; }
    s.push(box(ctxX, y, cw, h, 'context', 'soft', 'dg-note'));
    s.push(box(b1, y, bw, h, (narrow ? 'q' : 'path q = ') + q, 'solid', 'dg-note'));
    s.push(box(b2, y, bw, h, narrow ? '9 paths' : '9 quantile paths', 'hi', 'dg-note'));
  }
  const yTop = y2 + h / 2, yBot = rows[3][1] + h / 2, yEnd = rows[3][1] + h;
  if (narrow) s.push(txt(0, y1 - 10, 'pass 1', 'dg-note', 'start'), txt(0, y2 - 10, 'pass 2', 'dg-note', 'start'));
  else s.push(txt(lab - 10, y1 + h / 2, 'pass 1', 'dg-t', 'end'), txt(lab - 10, (yTop + yBot) / 2, 'pass 2', 'dg-t', 'end'));
  // join the 9 × 9 paths and reduce them to 9 quantiles
  const bx = end + 10, fx = bx + (narrow ? 12 : 18), fw = Wd - fx - 2, mid = (yTop + yBot) / 2;
  s.push({ type: 'path', d: 'M' + (end + 3) + ' ' + yTop + ' H' + bx + ' V' + yBot + ' H' + (end + 3) });
  s.push(arrow(bx, mid, fx - 3, mid));
  s.push(box(fx, mid - h / 2, fw, h, narrow ? '9 quantiles' : '9 quantiles of 81', 'hi', 'dg-note'));
  s.push(txt(fx + fw / 2, mid + h / 2 + 16, narrow ? 'of 81 paths' : 'steps 65 to 128', 'dg-note'));
  return { type: 'points', w: Wd, h: yEnd + 10, label: BLH_LABEL, shapes: s };
}

// ---- Chronos-Bolt: the decoder output as a table of quantile levels × steps (values from figdata.json) ----
const FIG = JSON.parse(readFileSync(new URL('./figdata.json', import.meta.url), 'utf8'));
const r0 = (v) => String(Math.round(v));
function gridDg(Wd, { values, truth = null, marks = {}, label }) {
  const narrow = Wd < 400, lab = narrow ? 46 : 96, cw = narrow ? 52 : 62, dw = narrow ? 18 : 26, g = narrow ? 3 : 4, rh = narrow ? 20 : 22, rg = 3;
  const cols = [0, 1, 2, null, 63];
  const xs = []; let x = lab; for (const c of cols) { xs.push(x); x += (c === null ? dw : cw) + g; }
  const end = x - g, x0 = narrow ? 0 : Math.round((Wd - end) / 2), s = [];
  const X = (j) => x0 + xs[j], W = (j) => (cols[j] === null ? dw : cw);
  s.push(txt(x0 + (lab + end) / 2, 12, narrow ? 'step h' : 'forecast step h (64 in total)', 'dg-caption'));
  s.push(txt(x0 + lab - 8, 32, narrow ? 'τ' : 'quantile τ', 'dg-caption', 'end'));
  cols.forEach((c, j) => s.push(txt(X(j) + W(j) / 2, 32, c === null ? '…' : 'h = ' + (c + 1), 'dg-note')));
  let y = 46;
  if (truth) {
    s.push(txt(x0 + lab - 8, y + rh / 2, 'truth', 'dg-note', 'end'));
    cols.forEach((c, j) => s.push(c === null ? txt(X(j) + W(j) / 2, y + rh / 2, '…', 'dg-note') : box(X(j), y, W(j), rh, r0(truth[c]), 'solid', 'dg-note')));
    y += rh + 10;
  }
  for (let i = 8; i >= 0; i--) {
    s.push(txt(x0 + lab - 8, y + rh / 2, '0.' + (i + 1), 'dg-note', 'end'));
    cols.forEach((c, j) => {
      if (c === null) { s.push(txt(X(j) + W(j) / 2, y + rh / 2, '…', 'dg-note')); return; }
      s.push(box(X(j), y, W(j), rh, r0(values[i][c]), marks[i + ',' + c] ? 'hi' : 'plain', 'dg-note'));
    });
    y += rh + rg;
  }
  return { type: 'points', w: Wd, h: y + 4, label, shapes: s };
}
const GRID_LABEL = 'The output of one Chronos-Bolt pass as a table: 9 rows for the quantile levels 0.1 to 0.9 and 64 columns for the forecast steps. Column h = 1 holds the forecast for January 1961, from 422 thousand passengers at level 0.1 to 471 thousand at level 0.9.';

// ---- Chronos-Bolt: patch + mask -> u (32) -> residual block -> e (512) ----
const RB_LABEL = 'Chronos-Bolt patch embedding: the 16 standardized values of a patch and its 16 mask bits (1 = observed) are concatenated into one vector u of length 32. A residual block maps u to the embedding e of size 512: one branch goes through W1 (32 to 2048), a ReLU and W2 (2048 to 512), the other through the linear map Wr (32 to 512), and the two results are added.';
function vstrip(shapes, x, y0, n, w, h, kind) { for (let i = 0; i < n; i++) shapes.push({ type: 'rect', x, y: y0 + i * h, w, h: h - 1, kind, r: 1, label: '', cls: 'dg-note' }); }
// patch and mask as column vectors, stacked into u; returns the right edge and the vertical centre of u
function rbVectors(s, x0, y0) {
  const cw = 22, ch = 6, n = 16, H = n * ch, gap = 12, ux = x0 + 110;
  const py = y0, my = y0 + H + gap;
  s.push(txt(x0 + cw / 2, py - 10, 'patch (16)', 'dg-caption'), txt(x0 + cw / 2, my + H + 14, 'mask (16)', 'dg-caption'));
  vstrip(s, x0, py, n, cw, ch, 'soft'); vstrip(s, x0, my, n, cw, ch, 'solid');
  const uy = y0 + gap / 2;
  vstrip(s, ux, uy, n, cw, ch, 'soft'); vstrip(s, ux, uy + H, n, cw, ch, 'solid');
  s.push(txt(ux + cw / 2, uy - 10, 'u (32)', 'dg-caption'));
  s.push(arrow(x0 + cw + 4, py + H / 2, ux - 4, uy + H / 2), arrow(x0 + cw + 4, my + H / 2, ux - 4, uy + H + H / 2));
  s.push(txt((x0 + cw + ux) / 2, uy + H, 'concatenate', 'dg-note dg-halo'));
  return { right: ux + cw, cy: uy + H, bottom: my + H + 20 };
}
function rbDg(Wd) {
  const narrow = Wd < 400, s = [];
  if (!narrow) {
    const v = rbVectors(s, 28, 30), bh = 44, ty = v.cy - 56 - bh / 2, by = v.cy + 56 - bh / 2, sx = v.right + 22, x1 = sx + 26;
    s.push({ type: 'path', d: 'M' + (v.right + 4) + ' ' + v.cy + ' H' + sx });
    s.push({ type: 'path', d: 'M' + sx + ' ' + v.cy + ' V' + (ty + bh / 2) + ' H' + (x1 - 3), arrow: true });
    s.push({ type: 'path', d: 'M' + sx + ' ' + v.cy + ' V' + (by + bh / 2) + ' H' + (x1 - 3), arrow: true });
    const w1 = 90, wr = 54, g = 28, xr = x1 + w1 + g, x2 = xr + wr + g, rEnd = x2 + w1;
    s.push(txt((x1 + rEnd) / 2, ty - 14, 'residual block', 'dg-caption'));
    s.push(box(x1, ty, w1, bh, ['W_1', '32 → 2048'], 'plain', 'dg-note'), arrow(x1 + w1 + 3, ty + bh / 2, xr - 3, ty + bh / 2));
    s.push(box(xr, ty, wr, bh, 'ReLU', 'soft', 'dg-note'), arrow(xr + wr + 3, ty + bh / 2, x2 - 3, ty + bh / 2));
    s.push(box(x2, ty, w1, bh, ['W_2', '2048 → 512'], 'plain', 'dg-note'));
    s.push(box(x1, by, rEnd - x1, bh, ['W_r', '32 → 512, the residual connection'], 'plain', 'dg-note'));
    const ps = 26, px = rEnd + 34, py = v.cy - ps / 2;
    s.push(box(px - ps / 2, py, ps, ps, '+', 'soft', 'dg-t'));
    s.push({ type: 'path', d: 'M' + (rEnd + 3) + ' ' + (ty + bh / 2) + ' H' + px + ' V' + (py - 3), arrow: true });
    s.push({ type: 'path', d: 'M' + (rEnd + 3) + ' ' + (by + bh / 2) + ' H' + px + ' V' + (py + ps + 3), arrow: true });
    const ex = Wd - 64;
    s.push(arrow(px + ps / 2 + 3, v.cy, ex - 3, v.cy), box(ex, v.cy - 22, 56, 44, ['e', '512'], 'solid', 'dg-note'));
    return { type: 'points', w: Wd, h: Math.max(v.bottom, by + bh) + 8, label: RB_LABEL, shapes: s };
  }
  // narrow: vectors on top, residual block below
  const v = rbVectors(s, 110, 30), cx = 121 + 55, bh = 40, lw = 146, lx = 6, rx = Wd - 152, g = 26, top = v.bottom + 30;
  s.push({ type: 'path', d: 'M' + (v.right - 11) + ' ' + (v.cy + 96 + 4) + ' V' + (top - 10) + ' H' + (lx + lw / 2) + ' V' + (top - 3), arrow: true });
  s.push({ type: 'path', d: 'M' + (v.right - 11) + ' ' + (top - 10) + ' H' + (rx + 73) + ' V' + (top - 3), arrow: true });
  const y1 = top, y2 = y1 + bh + g, y3 = y2 + bh + g;
  s.push(box(lx, y1, lw, bh, ['W_1', '32 → 2048'], 'plain', 'dg-note'), arrow(lx + lw / 2, y1 + bh + 3, lx + lw / 2, y2 - 3));
  s.push(box(lx, y2, lw, bh, 'ReLU', 'soft', 'dg-note'), arrow(lx + lw / 2, y2 + bh + 3, lx + lw / 2, y3 - 3));
  s.push(box(lx, y3, lw, bh, ['W_2', '2048 → 512'], 'plain', 'dg-note'));
  s.push(box(rx, y1, 146, y3 + bh - y1, ['W_r', '32 → 512', 'residual'], 'plain', 'dg-note'));
  const ps = 26, pcx = Wd / 2, py = y3 + bh + 22;
  s.push({ type: 'path', d: 'M' + (lx + lw / 2) + ' ' + (y3 + bh + 3) + ' V' + (py + ps / 2) + ' H' + (pcx - ps / 2 - 3), arrow: true });
  s.push({ type: 'path', d: 'M' + (rx + 73) + ' ' + (y3 + bh + 3) + ' V' + (py + ps / 2) + ' H' + (pcx + ps / 2 + 3), arrow: true });
  s.push(box(pcx - ps / 2, py, ps, ps, '+', 'soft', 'dg-t'), arrow(pcx, py + ps + 3, pcx, py + ps + 26 - 3));
  s.push(box(pcx - 60, py + ps + 26, 120, 34, 'e: 512', 'solid', 'dg-note'));
  return { type: 'points', w: Wd, h: py + ps + 26 + 34 + 4, label: RB_LABEL, shapes: s };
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
const C2_LABEL = 'Chronos-2 input grid for store 1: six rows (Sales as target, Open, Promo, SchoolHoliday and StateHoliday as known future covariates, Customers as past-only covariate), each with 8 context patches, a [REG] token and 1 future patch. The future patch of Sales is to be forecast, the one of Customers is empty, those of the known covariates hold their known values. Time attention runs along each row, group attention along each column, across the rows of one group.';
function c2(Wd) {
  const narrow = Wd < 400, lab = narrow ? 56 : 180, cw = narrow ? 32 : 58, gap = narrow ? 5 : 10, rh = narrow ? 26 : 30, rg = narrow ? 7 : 8, top = 46;
  const cols = [['c_1', 'ctx'], ['c_2', 'ctx'], ['…', 'dots'], ['c_8', 'ctx'], ['REG', 'reg'], ['f_1', 'fut']];
  const rows = narrow
    ? [['Sales', 1], ['Open', 0], ['Promo', 0], ['School', 0], ['State', 0], ['Cust.', 2]]
    : [['Sales (target)', 1], ['Open (known)', 0], ['Promo (known)', 0], ['SchoolHoliday (known)', 0], ['StateHoliday (known)', 0], ['Customers (past-only)', 2]];
  const cx = (j) => lab + j * (cw + gap), ry = (i) => top + i * (rh + rg), shapes = [];
  shapes.push(txt((cx(0) + cx(3) + cw) / 2, 14, 'context patches', 'dg-caption'), { type: 'path', d: 'M' + (cx(0) + 2) + ' 34 V28 H' + (cx(3) + cw - 2) + ' V34' });
  shapes.push(txt(cx(5) + cw / 2, 14, 'future', 'dg-caption'), { type: 'path', d: 'M' + (cx(5) + 2) + ' 34 V28 H' + (cx(5) + cw - 2) + ' V34' });
  rows.forEach(([name, kindOfRow], i) => {
    shapes.push(txt(lab - 10, ry(i) + rh / 2, name, narrow ? 'dg-note' : 'dg-t', 'end'));
    cols.forEach(([l, kind], j) => {
      const x = cx(j), y = ry(i);
      if (kind === 'dots') shapes.push(txt(x + cw / 2, y + rh / 2, '…', 'dg-t'));
      else if (kind === 'reg') shapes.push(box(x, y, cw, rh, 'R', 'hi', 'dg-note'));
      else if (kind === 'fut' && kindOfRow === 1) shapes.push({ type: 'rect', x, y, w: cw, h: rh, r: 6, dash: true, label: '?', cls: 'dg-t' });
      else if (kind === 'fut' && kindOfRow === 2) shapes.push({ type: 'rect', x, y, w: cw, h: rh, r: 6, dash: true });
      else shapes.push(box(x, y, cw, rh, l, kind === 'fut' ? 'solid' : 'soft', 'dg-note'));
    });
  });
  // time attention: row 0 outline; group attention: column f_1 outline
  const pad = 5, rx0 = cx(0) - pad, rx1 = cx(5) + cw + pad;
  shapes.push({ type: 'rect', x: rx0, y: ry(0) - pad, w: rx1 - rx0, h: rh + 2 * pad, r: 10, dash: true, kind: undefined });
  shapes.push({ type: 'rect', x: cx(5) - pad, y: ry(0) - pad + 2, w: cw + 2 * pad, h: ry(5) + rh - ry(0) + 2 * pad - 4, r: 10, dash: true });
  const by = ry(5) + rh + 26;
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

// ---- Chronos-2: the three kinds of columns, split into df and future_df ----
const COLS_LABEL = 'The retail table for the last three weeks of train (April 12, 19 and 26, 2015) and the first two weeks of test (May 3 and 10). Columns: Sales (target), Open, Promo, SchoolHoliday and StateHoliday (known future covariates), Customers (past-only covariate). In the past rows, every column is known. In the future rows, only the four known future covariates have values: Sales is what we forecast, and Customers is unknown. The past rows go into df, the future rows into future_df, which has only the time and the four known future covariates.';
function colsDg(Wd) {
  const narrow = Wd < 400, lab = narrow ? 74 : 84, tw = narrow ? 44 : 54, g = narrow ? 3 : 5, rh = narrow ? 24 : 28, rg = 5, top = narrow ? 104 : 58;
  const n = 6, cw = (Wd - lab - tw - n * g) / n;
  const names = narrow ? ['Sales', 'Open', 'Promo', 'School', 'State', 'Cust.'] : ['Sales', 'Open', 'Promo', 'School hol.', 'State hol.', 'Customers'];
  const kinds = ['target', 'known', 'known', 'known', 'known', 'past'];
  const past = ['Apr 12', 'Apr 19', 'Apr 26'], fut = ['May 3', 'May 10'];
  const cx = (j) => lab + tw + g + j * (cw + g), shapes = [];
  const ry = (i) => top + i * (rh + rg) + (i >= past.length ? 14 : 0);
  // column names, then the kind of each column: one label per group of columns
  // on phones, the column names stand upright to fit
  names.forEach((name, j) => shapes.push(narrow ? { ...txt(cx(j) + cw / 2, top - 8, name, 'dg-note', 'start'), rot: -90 } : txt(cx(j) + cw / 2, top - 12, name, 'dg-t')));
  const kx = (j1, j2) => (cx(j1) + cx(j2) + cw) / 2, ky = narrow ? top - 80 : top - 38;
  shapes.push(txt(kx(0, 0), ky, 'target', 'dg-note'));
  shapes.push(txt(kx(1, 4), ky, 'known future', 'dg-note'), { type: 'path', d: 'M' + (cx(1) + 2) + ' ' + (ky + 14) + ' V' + (ky + 9) + ' H' + (cx(4) + cw - 2) + ' V' + (ky + 14) });
  if (narrow) shapes.push(txt(Wd, ky - 14, 'past-', 'dg-note', 'end'), txt(Wd, ky, 'only', 'dg-note', 'end'));
  else shapes.push(txt(kx(5, 5), ky, 'past-only', 'dg-note'));
  shapes.push(narrow ? { ...txt(lab + tw / 2, top - 8, 'week', 'dg-note', 'start'), rot: -90 } : txt(lab + tw / 2, top - 12, 'week', 'dg-t'));
  [...past, ...fut].forEach((t, i) => {
    const y = ry(i), future = i >= past.length;
    shapes.push(txt(lab + tw / 2, y + rh / 2, t, 'dg-note'));
    kinds.forEach((kind, j) => {
      const x = cx(j);
      if (!future) shapes.push(box(x, y, cw, rh, '', 'soft', 'dg-note'));
      else if (kind === 'known') shapes.push(box(x, y, cw, rh, '', 'solid', 'dg-note'));
      else shapes.push({ type: 'rect', x, y, w: cw, h: rh, r: 6, dash: true, label: narrow ? '?' : kind === 'target' ? 'forecast' : 'unknown', cls: 'dg-note' });
    });
  });
  // brackets on the left: which rows go into df, which into future_df
  const bx = lab - 6, b = (y1, y2, name) => {
    shapes.push({ type: 'path', d: 'M' + (bx + 6) + ' ' + (y1 + 2) + ' H' + bx + ' V' + (y2 - 2) + ' H' + (bx + 6) });
    shapes.push(txt(bx - 8, (y1 + y2) / 2, name, narrow ? 'dg-note' : 'dg-t', 'end'));
  };
  b(ry(0), ry(past.length - 1) + rh, 'df');
  b(ry(past.length), ry(past.length + fut.length - 1) + rh, 'future\\_df');
  const by = ry(past.length + fut.length - 1) + rh + 22;
  shapes.push(txt(narrow ? 0 : lab + tw / 2, by, narrow ? 'future\\_df: week + known columns' : 'future\\_df only has the week and the known future covariates', 'dg-note', 'start'));
  return { type: 'points', w: Wd, h: by + 10, label: COLS_LABEL, shapes };
}

// ---- Chronos-2: one context patch = 16 time encodings + 16 values + 16 mask entries (values from figdata.json) ----
const PATCH_LABEL = 'The first context patch of the sales of store 1, as Chronos-2 builds it. Steps 1 to 8 are left padding: value 0, mask 0. Steps 9 to 16 are the first 8 weeks, standardized and arcsinh-transformed, with mask 1. Each step also gets its time encoding j / 8192, from -128 to -113. The 16 time encodings, 16 values and 16 mask entries form 48 numbers, which a residual block maps to a vector of 768 numbers.';
function patchDg(Wd) {
  const narrow = Wd < 400, p = FIG.c2_patch, shapes = [];
  const show = [0, 1, null, 7, 8, 9, null, 15];  // step indices, null = dots
  const cols = narrow ? [['step', 32], ['time', 92], ['value', 56], ['mask', 44]] : [['step', 44], ['time encoding', 116], ['value', 74], ['mask', 56]];
  const g = 4, rh = narrow ? 24 : 26, top = 30, x0 = 0;
  const cx = []; let x = x0; for (const [, w] of cols) { cx.push(x); x += w + g; }
  const tableEnd = x - g;
  cols.forEach(([name, w], j) => shapes.push(txt(cx[j] + w / 2, top - 14, name, 'dg-caption')));
  const fmt = (v) => (Math.abs(v) < 1e-9 ? '0' : v.toFixed(2).replace('-', '−'));
  show.forEach((s, i) => {
    const y = top + i * (rh + g);
    if (s === null) { cols.forEach(([, w], j) => shapes.push(txt(cx[j] + w / 2, y + rh / 2, '⋮', 'dg-t'))); return; }
    const pad = p[32 + s] === 0, kind = pad ? 'plain' : 'soft';
    shapes.push(txt(cx[0] + cols[0][1] / 2, y + rh / 2, String(s + 1), 'dg-note'));
    shapes.push(box(cx[1], y, cols[1][1], rh, '−' + Math.round(-p[s] * 8192) + ' / 8192', kind, 'dg-note'));
    shapes.push(box(cx[2], y, cols[2][1], rh, fmt(p[16 + s]), kind, 'dg-note'));
    shapes.push(box(cx[3], y, cols[3][1], rh, String(p[32 + s]), kind, 'dg-note'));
  });
  const tableBottom = top + show.length * (rh + g) - g;
  // padding vs observed, on the side of the table
  const brace = (y1, y2, label) => {
    const bx = tableEnd + 8;
    shapes.push({ type: 'path', d: 'M' + bx + ' ' + (y1 + 2) + ' H' + (bx + 6) + ' V' + (y2 - 2) + ' H' + bx });
    shapes.push(txt(bx + 12, (y1 + y2) / 2, label, 'dg-note', 'start'));
  };
  brace(top, top + 4 * (rh + g) - g, 'padding');
  brace(top + 4 * (rh + g), tableBottom, narrow ? 'weeks 1–8' : 'weeks 1 to 8');
  // the flow: 48 numbers -> residual block -> 768
  const steps = [['3 × 16 = 48 numbers', 'plain'], ['residual block', 'solid'], ['768 numbers', 'soft']];
  if (narrow) {
    const bw = 220, bh = 32, fx = (tableEnd - bw) / 2; let y = tableBottom + 28;
    shapes.push(arrow(fx + bw / 2, tableBottom + 4, fx + bw / 2, y - 3));
    steps.forEach(([l, k], i) => {
      shapes.push(box(fx, y, bw, bh, l, k, k === 'solid' ? 'dg-nl' : 'dg-t'));
      if (i < steps.length - 1) shapes.push(arrow(fx + bw / 2, y + bh + 2, fx + bw / 2, y + bh + 22));
      y += bh + 24;
    });
    return { type: 'points', w: Wd, h: y - 14, label: PATCH_LABEL, shapes };
  }
  const bw = 170, bh = 36, fx = Wd - bw, mid = (top + tableBottom) / 2, ys = [mid - 80 - bh / 2, mid - bh / 2, mid + 80 - bh / 2];
  shapes.push(arrow(tableEnd + 104, ys[0] + bh / 2, fx - 3, ys[0] + bh / 2));
  steps.forEach(([l, k], i) => {
    shapes.push(box(fx, ys[i], bw, bh, l, k, k === 'solid' ? 'dg-nl' : 'dg-t'));
    if (i < steps.length - 1) shapes.push(arrow(fx + bw / 2, ys[i] + bh + 2, fx + bw / 2, ys[i + 1] - 3));
  });
  return { type: 'points', w: Wd, h: tableBottom + 6, label: PATCH_LABEL, shapes };
}

// ---- Chronos-2: the forward pass with the shapes from the hooks ----
const ARCH_LABEL = 'Chronos-2 forward pass for store 1. Top: 8 context patches of shape (6, 8, 48) and 1 future patch of shape (6, 1, 48) go through the same input residual block and become (6, 8, 768) and (6, 1, 768); the [REG] token is a learned vector (6, 1, 768) placed between them. Together: (6, 10, 768). The encoder with 12 blocks of time attention, group attention and feed-forward keeps the shape (6, 10, 768). The last ceil(H / 16) = 1 token of each row, one per future patch, (6, 1, 768), goes through the output residual block to (6, 1, 336), which is reshaped to (6, 21, 16): 21 quantiles for 16 steps per row.';
function archDg(Wd) {
  const narrow = Wd < 400, shapes = [], cls = narrow ? 'dg-note' : 'dg-t';
  const colW = narrow ? 104 : 180, g = narrow ? 14 : 50, totalW = 3 * colW + 2 * g, x0 = (Wd - totalW) / 2;
  const cx = (j) => x0 + j * (colW + g), mid = (j) => cx(j) + colW / 2, bh = narrow ? 44 : 40, sh = narrow ? 18 : 16;
  const shapeTxt = (x, y, s) => shapes.push(txt(x, y, s, 'dg-caption'));
  let y = 0;
  // inputs
  const ins = [[narrow ? ['8 context', 'patches'] : '8 context patches', '(6, 8, 48)', 'soft'], [narrow ? ['[REG]', 'token'] : '[REG] token', '', 'hi'], [narrow ? ['1 future', 'patch'] : '1 future patch', '(6, 1, 48)', 'soft']];
  ins.forEach(([l, s, k], j) => { shapes.push(box(cx(j), y, colW, bh, l, k, cls)); });
  y += bh;
  [0, 2].forEach((j) => { shapeTxt(mid(j), y + sh, ins[j][1]); shapes.push(arrow(mid(j), y + sh + 10, mid(j), y + sh + 30)); });
  shapes.push(txt(mid(1), y + sh, narrow ? 'learned' : 'learned vector', 'dg-caption'));
  y += sh + 32;
  // the shared input residual block: one box under columns 0 and 2, drawn twice and marked shared
  shapes.push(box(cx(0), y, colW, bh, narrow ? ['input', 'res. block'] : 'input residual block', 'solid', cls));
  shapes.push(box(cx(2), y, colW, bh, narrow ? ['same input', 'res. block'] : ['same input', 'residual block'], 'solid', cls));
  shapeTxt(mid(1), y + bh / 2, '(6, 1, 768)');
  y += bh;
  [0, 2].forEach((j) => shapeTxt(mid(j), y + sh, j === 0 ? '(6, 8, 768)' : '(6, 1, 768)'));
  [0, 2].forEach((j) => shapes.push(arrow(mid(j), y + sh + 10, mid(j), y + sh + 30)));
  shapes.push(arrow(mid(1), y - bh / 2 + 12, mid(1), y + sh + 30));
  y += sh + 32;
  // concatenation + encoder
  shapes.push(box(cx(0), y, totalW, bh, narrow ? ['concatenate: 8 + 1 + 1 = 10', 'tokens, (6, 10, 768)'] : 'concatenate: 8 + 1 + 1 = 10 tokens per row, (6, 10, 768)', 'plain', cls));
  y += bh; shapes.push(arrow(Wd / 2, y + 2, Wd / 2, y + 22)); y += 24;
  shapes.push(box(cx(0), y, totalW, bh + 10, narrow ? ['encoder: 12 × (time attention,', 'group attention, feed-forward)'] : ['encoder: 12 blocks of', 'time attention, group attention, feed-forward'], 'solid', narrow ? 'dg-note' : 'dg-nl'));
  y += bh + 10; shapeTxt(mid(0), y + sh, '(6, 10, 768)');
  // last token only
  shapes.push(arrow(mid(2), y + 2, mid(2), y + 30));
  shapes.push(txt(mid(2) - 8, y + 18, narrow ? 'last ⌈H/16⌉ = 1' : 'last ⌈H / 16⌉ = 1 token of each row', 'dg-note', 'end'));
  y += 32;
  shapes.push(box(cx(2), y, colW, bh, narrow ? ['output', 'res. block'] : 'output residual block', 'solid', cls));
  shapes.push(txt(cx(2) - 10, y + bh / 2, '(6, 1, 768) →', 'dg-caption', 'end'));
  y += bh; shapeTxt(mid(2), y + sh, '(6, 1, 336)'); shapes.push(arrow(mid(2), y + sh + 10, mid(2), y + sh + 30)); y += sh + 32;
  shapes.push(box(cx(2), y, colW, bh, narrow ? ['reshape,', 'unscale'] : ['reshape, undo scaling'], 'plain', cls));
  shapes.push(txt(cx(2) - 10, y + bh / 2, narrow ? '336 = 21 × 16' : '336 = 21 quantiles × 16 steps', 'dg-caption', 'end'));
  y += bh; shapeTxt(mid(2), y + sh, '(6, 21, 16)');
  return { type: 'points', w: Wd, h: y + sh + 10, label: ARCH_LABEL, shapes };
}

console.log(JSON.stringify({
  arch: both(archDg(640), archDg(340)),
  patch: both(patchDg(640), patchDg(340)),
  cols: both(colsDg(640), colsDg(340)),
  c1: both(c1Wide(), c1Narrow()),
  mask: both(maskDg(640), maskDg(340)),
  logits: both(logitsDg(640), logitsDg(340)),
  longh: both(lhDg(640), lhDg(340)),
  resblock: both(rbDg(640), rbDg(340)),
  bolt: both(bolt(640), bolt(340)),
  boltgrid: both(gridDg(640, { values: FIG.bolt_q64, label: GRID_LABEL }), gridDg(340, { values: FIG.bolt_q64, label: GRID_LABEL })),
  boltlong: both(blhDg(640), blhDg(340)),
  c2: both(c2(640), c2(340)),
  c3: both(c3(640), c3(340)),
}));
