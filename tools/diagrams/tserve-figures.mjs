// The two figures of the TServe article, drawn with the shared kit. Prints {arch, cov} as inline SVG (used by tools/sktime_import.py).
import { render } from '../lib/diagrams-render.mjs';

const ARCH_LABEL = 'Architecture: HTTP clients send POST /predict to one TServe process, which validates, routes and converts the request, calls sktime fit and predict on models kept in memory, and returns a JSON forecast.';
const COV_LABEL = 'Covariates in a request: past holds month, sales and promo for 80 months; future holds month and promo for the 4-month horizon, with a promotion planned in November; the model returns sales for those 4 months, with the jump in November.';

// ---- architecture ----
const clients = ['Go service', 'Dashboard', 'ERP system', 'Python client'];
const cy = (i) => 82 + i * 48;
const arch = {
  type: 'points', w: 640, h: 308, label: ARCH_LABEL,
  shapes: [
    { type: 'text', x: 0, y: 34, text: 'Any HTTP client', cls: 'dg-caption', anchor: 'start' },
    ...clients.flatMap((c, i) => [{ type: 'rect', x: 0, y: cy(i) - 18, w: 104, h: 36, kind: 'plain', label: c, cls: 'dg-t' }, { type: 'line', x1: 104, y1: cy(i), x2: 118, y2: cy(i) }]),
    { type: 'line', x1: 118, y1: cy(0), x2: 118, y2: cy(3) },
    { type: 'line', x1: 124, y1: 126, x2: 222, y2: 126, arrow: true, bold: true },
    { type: 'text', x: 173, y: 108, text: 'POST /predict', cls: 'dg-t' },
    { type: 'line', x1: 222, y1: 168, x2: 124, y2: 168, arrow: true, bold: true },
    { type: 'text', x: 173, y: 188, text: 'JSON forecast', cls: 'dg-t' },
    // the server
    { type: 'rect', x: 228, y: 16, w: 412, h: 276, r: 12 },
    { type: 'text', x: 244, y: 40, text: 'TServe', cls: 'dg-cap', anchor: 'start' },
    { type: 'text', x: 624, y: 40, text: 'one process, on your hardware', cls: 'dg-free', anchor: 'end' },
    { type: 'rect', x: 244, y: 64, w: 116, h: 36, kind: 'plain', label: 'validate request', cls: 'dg-t' },
    { type: 'line', x1: 360, y1: 82, x2: 374, y2: 82, arrow: true },
    { type: 'rect', x: 376, y: 64, w: 116, h: 36, kind: 'plain', label: 'route by model', cls: 'dg-t' },
    { type: 'line', x1: 492, y1: 82, x2: 506, y2: 82, arrow: true },
    { type: 'rect', x: 508, y: 64, w: 116, h: 36, kind: 'plain', label: 'convert tables', cls: 'dg-t' },
    { type: 'line', x1: 434, y1: 100, x2: 434, y2: 122, arrow: true },
    { type: 'rect', x: 244, y: 124, w: 380, h: 40, kind: 'solid', label: 'sktime · fit(past) → predict(fh)' },
    ...[['chronos\\_2', 'soft'], ['timesfm\\_2\\_5', 'soft'], ['moirai\\_2', 'soft'], ['my\\_pipeline', 'hi']].flatMap(([l, k], i) => [
      { type: 'line', x1: 244 + i * 96.67 + 45, y1: 164, x2: 244 + i * 96.67 + 45, y2: 190 },
      { type: 'rect', x: 244 + i * 96.67, y: 190, w: 90, h: 34, kind: k, label: l, cls: 'dg-note' }]),
    { type: 'text', x: 434, y: 258, text: 'Loaded once at startup, warmed up, kept in memory', cls: 'dg-free' },
  ],
};

// ---- covariates ----
const past = [['Nov', 137.7, 1], ['Dec', 101.7, 0], ['Jan', 98.8, 0], ['Feb', 97.9, 0], ['Mar', 98.2, 0], ['Apr', 139.2, 1], ['May', 103.3, 0], ['Jun', 97.6, 0], ['Jul', 100.3, 0], ['Aug', 95.7, 0]];
const fut = [['Sep', 98.8, 0], ['Oct', 98.9, 0], ['Nov', 143.2, 1], ['Dec', 98.6, 0]];
const X0 = 62, CW = 40, GAP = 14, BASE = 176, bh = (v) => Math.round((v - 80) * 1.2 * 10) / 10;
const colX = (i, isFut) => X0 + (isFut ? 10 * CW + GAP + i * CW : i * CW);
const cols = [...past.map((p, i) => [p, colX(i, false), false]), ...fut.map((p, i) => [p, colX(i, true), true])];
const futStart = colX(0, true), futEnd = colX(3, true) + CW;
const cov = {
  type: 'points', w: 640, h: 244, label: COV_LABEL,
  shapes: [
    { type: 'text', x: (X0 + 10 * CW) / 2 + X0 / 2 - 2, y: 14, text: 'past · 80 months, last 10 shown', cls: 'dg-note' },
    { type: 'path', d: 'M' + (X0 + 4) + ' 38 V32 H' + (X0 + 10 * CW - 4) + ' V38' },
    { type: 'text', x: (futStart + futEnd) / 2, y: 14, text: 'future · fh = 4', cls: 'dg-note' },
    { type: 'path', d: 'M' + (futStart + 4) + ' 38 V32 H' + (futEnd - 4) + ' V38' },
    { type: 'text', x: 0, y: 62, text: 'month', cls: 'dg-caption', anchor: 'start' },
    { type: 'text', x: 0, y: 150, text: 'sales', cls: 'dg-caption', anchor: 'start' },
    { type: 'text', x: 0, y: 212, text: 'promo', cls: 'dg-caption', anchor: 'start' },
    { type: 'line', x1: X0, y1: BASE, x2: futEnd, y2: BASE, thin: true },
    ...cols.flatMap(([[m, v, p], x, f]) => [
      { type: 'text', x: x + CW / 2, y: 62, text: m, cls: 'dg-el' },
      f ? { type: 'rect', x: x + 6, y: BASE - bh(v), w: CW - 12, h: bh(v), r: 3, dash: true } : { type: 'rect', x: x + 6, y: BASE - bh(v), w: CW - 12, h: bh(v), r: 3, kind: 'soft' },
      { type: 'text', x: x + CW / 2, y: BASE - bh(v) - 10, text: String(v), cls: 'dg-note' },
      { type: 'rect', x: x + 5, y: 198, w: CW - 10, h: 28, r: 6, kind: p ? 'solid' : 'plain', label: String(p), cls: 'dg-t' }]),
  ],
};
console.log(JSON.stringify({ arch: render(arch, { boost: true }), cov: render(cov, { boost: true }) }));
