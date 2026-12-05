// Shared renderer for the conceptual figures in /writing. Pure functions: spec in, static inline SVG out.
// Colours and type come from /writing/diagrams.css (which only aliases shared.css tokens); nothing here knows a colour.
import { createRequire } from 'node:module';
const katex = createRequire(import.meta.url)('../../assets/vendor/katex-0.16.11/katex.min.js');
let uid = 0;
export const resetIds = () => { uid = 0; }; // ids are per page, so apply_diagrams resets per article and re-runs stay stable
const f = (n) => Math.round(n * 100) / 100;
export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Inline markup for labels: S_0 / S_{12} subscripts, *x* italic variables.
export function rich(s) {
  return esc(s)
    .replace(/\^(\{[^}]+\}|[A-Za-z0-9])/g, (_, g) => '<tspan class="dg-sub" dy="-0.4em">' + g.replace(/[{}]/g, '') + '</tspan><tspan dy="0.4em">&#8203;</tspan>')
    .replace(/\*([^*]+)\*/g, '<tspan class="dg-v">$1</tspan>')
    .replace(/_(\{[^}]+\}|[A-Za-z0-9])/g, (_, g) => '<tspan class="dg-sub" dy="0.28em">' + g.replace(/[{}]/g, '') + '</tspan><tspan dy="-0.28em">&#8203;</tspan>');
}
// Labels may contain $TeX$ segments (KaTeX, same as the articles). Those labels become a foreignObject with HTML.
export const tex = (t, display = false) => katex.renderToString(t, { throwOnError: false, output: 'html', displayMode: display, strict: 'ignore', trust: (c) => c.command === '\\htmlClass' });
function foText(x, y, lines, cls, anchor) {
  const W = 300, H = 36 * lines.length, x0 = anchor === 'middle' ? x - W / 2 : anchor === 'end' ? x - W : x;
  const jc = anchor === 'middle' ? 'center' : anchor === 'end' ? 'flex-end' : 'flex-start';
  const html = lines.map((l) => String(l).split(/\$([^$]+)\$/).map((p, i) => (i % 2 ? tex(p) : esc(p))).join('')).join('<br>');
  return '<foreignObject class="dg-fo-box" x="' + f(x0) + '" y="' + f(y - H / 2) + '" width="' + W + '" height="' + H + '"><div xmlns="http://www.w3.org/1999/xhtml" class="dg-fo ' + cls + '" style="justify-content:' + jc + '"><span style="text-align:' + (anchor === 'middle' ? 'center' : anchor === 'end' ? 'right' : 'left') + '">' + html + '</span></div></foreignObject>';
}
export function text(x, y, s, { cls = '', anchor = 'middle', base = 'central' } = {}) {
  const lines = Array.isArray(s) ? s : [s];
  if (lines.some((l) => String(l).includes('$'))) return foText(x, y, lines, cls, anchor);
  const tspans = lines.length === 1 ? rich(lines[0])
    : lines.map((l, i) => '<tspan x="' + f(x) + '" dy="' + (i ? '1.3em' : (-0.65 * (lines.length - 1)) + 'em') + '">' + rich(l) + '</tspan>').join('');
  return '<text class="dg-t ' + cls + '" x="' + f(x) + '" y="' + f(y) + '" text-anchor="' + anchor + '" dominant-baseline="' + base + '">' + tspans + '</text>';
}

function wrap({ w, h, body, label, cls = '', frames = 0, step = 2.4, id }) {
  const style = frames ? ' style="--n:' + frames + ';--step:' + step + 's"' : '';
  return '<svg class="dg-svg ' + cls + (frames ? ' dg-anim' : '') + '" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" role="img" aria-label="' + esc(label) + '"' + style + '>' +
    '<defs>' +
    '<marker id="' + id + 'a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="10" markerHeight="10" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path class="dg-ah" d="M1.5 1.5 L8.5 5 L1.5 8.5"/></marker>' +
    '<marker id="' + id + 'h" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="10" markerHeight="10" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path class="dg-ah dg-ah-hi" d="M1.5 1.5 L8.5 5 L1.5 8.5"/></marker>' +
    '</defs>' + body + '</svg>';
}

// ---------- geometry ----------
function clip(n, tx, ty, gap) {
  const dx = tx - n.x, dy = ty - n.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
  if (n.shape === 'circle') return [n.x + ux * (n.r + gap), n.y + uy * (n.r + gap)];
  const hw = n.w / 2 + gap, hh = n.h / 2 + gap;
  const t = Math.min(ux ? hw / Math.abs(ux) : Infinity, uy ? hh / Math.abs(uy) : Infinity);
  return [n.x + ux * t, n.y + uy * t];
}
const quad = (p0, c, p1, t) => [(1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * c[0] + t * t * p1[0], (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * c[1] + t * t * p1[1]];

function arrowAttr(id, e) { return e.arrow === false ? '' : ' marker-end="url(#' + id + (e.hi ? 'h' : 'a') + ')"'; }
const ecls = (e) => 'dg-e' + (e.hi ? ' dg-e-hi' : '') + (e.dash ? ' dg-e-dash' : '') + (e.kind ? ' dg-k-' + e.kind : '');

function edgeSvg(e, N, id) {
  const a = N[e.from], b = N[e.to];
  if (e.from === e.to) { // self-loop
    const th = { right: 0, bottom: Math.PI / 2, left: Math.PI, top: -Math.PI / 2 }[e.loop || 'top'], r = a.r;
    const P = (ang, k) => [a.x + Math.cos(ang) * k, a.y + Math.sin(ang) * k];
    const s = P(th - 0.62, r + 3), t = P(th + 0.62, r + 5), c1 = P(th - 0.42, r * 2.7), c2 = P(th + 0.42, r * 2.7);
    const lp = P(th, r * 2.15 + 13);
    return '<path class="' + ecls(e) + '" d="M' + f(s[0]) + ' ' + f(s[1]) + ' C' + f(c1[0]) + ' ' + f(c1[1]) + ' ' + f(c2[0]) + ' ' + f(c2[1]) + ' ' + f(t[0]) + ' ' + f(t[1]) + '"' + arrowAttr(id, e) + '/>' +
      (e.label != null ? text(lp[0], lp[1], e.label, { cls: 'dg-el' }) : '');
  }
  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d;
  const bend = e.bend || 0, c = [mx + nx * bend * 2, my + ny * bend * 2];
  let p0 = clip(a, bend ? c[0] : b.x, bend ? c[1] : b.y, e.arrow === false ? 0 : 3);
  let p1 = clip(b, bend ? c[0] : a.x, bend ? c[1] : a.y, e.arrow === false ? 0 : 4);
  if (e.vertical) { // straight down from a's bottom edge to b's top edge, at a's x
    p0 = [a.x, a.y + a.h / 2 + 3]; p1 = [a.x, b.y - b.h / 2 - 4];
  }
  const dpath = bend ? 'M' + f(p0[0]) + ' ' + f(p0[1]) + ' Q' + f(c[0]) + ' ' + f(c[1]) + ' ' + f(p1[0]) + ' ' + f(p1[1]) : 'M' + f(p0[0]) + ' ' + f(p0[1]) + ' L' + f(p1[0]) + ' ' + f(p1[1]);
  let lab = '';
  if (e.label != null) {
    const m = bend ? quad(p0, c, p1, 0.5) : [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2], off = bend ? Math.sign(bend) * 11 : (e.labelOff || 0);
    const lx = e.labelAt ? e.labelAt[0] : m[0] + nx * off, ly = e.labelAt ? e.labelAt[1] : m[1] + ny * off;
    lab = text(lx, ly, e.label, { cls: (e.labelCls || 'dg-el') + (bend || e.labelOff ? '' : ' dg-halo') });
  }
  return '<path class="' + ecls(e) + '" d="' + dpath + '"' + arrowAttr(id, e) + '/>' + lab;
}

// icon glyph inside a node (camera); filled with the node's text colour via CSS
function iconSvg(n) {
  if (n.icon === 'camera') return '<g class="dg-ico" transform="translate(' + f(n.x) + ' ' + f(n.y) + ')"><rect x="-16" y="-9.5" width="21" height="19" rx="4.5"/><path d="M8.5 -2.5 L16.5 -8 Q18 -8.8 18 -7 L18 7 Q18 8.8 16.5 8 L8.5 2.5 Z"/></g>';
  return '';
}
function nodeSvg(n) {
  const shape = n.shape === 'circle'
    ? '<circle cx="' + n.x + '" cy="' + n.y + '" r="' + n.r + '"/>'
    : '<rect x="' + f(n.x - n.w / 2) + '" y="' + f(n.y - n.h / 2) + '" width="' + n.w + '" height="' + n.h + '"/>';
  const hh = n.shape === 'circle' ? n.r : n.h / 2;
  const note = n.note != null ? text(n.x, n.noteAt === 'bottom' ? n.y + hh + 14 : n.y - hh - 12, n.note, { cls: 'dg-note' }) : '';
  return '<g class="dg-n k-' + (n.kind || 'soft') + '">' + shape + (n.icon ? iconSvg(n) : text(n.x, n.y, n.label ?? '', { cls: 'dg-nl' + (n.cls ? ' ' + n.cls : '') })) + '</g>' + note;
}

// ---------- graph / flow / tree ----------
// nodes: {id,x,y,label,shape:'circle'|'box',r|w,h,kind,note,noteAt}; edges: {from,to,label,bend,loop,arrow,hi,dash}
// labels: free text {x,y,text,anchor,cls}; braces: {x,y1,y2,side:'left'|'right'}
function graphBody(spec, id) {
  const N = {};
  for (const n of spec.nodes) N[n.id] = { shape: 'circle', r: 26, w: 100, h: 40, ...n };
  let s = (spec.braces || []).map((b) => { const d = b.side === 'right' ? 1 : -1, x = b.x, m = (b.y1 + b.y2) / 2;
    return '<path class="dg-brace" d="M' + (x - d * 6) + ' ' + b.y1 + ' Q' + x + ' ' + b.y1 + ' ' + x + ' ' + (b.y1 + 8) + ' L' + x + ' ' + (m - 8) + ' Q' + x + ' ' + m + ' ' + (x + d * 6) + ' ' + m + ' Q' + x + ' ' + m + ' ' + x + ' ' + (m + 8) + ' L' + x + ' ' + (b.y2 - 8) + ' Q' + x + ' ' + b.y2 + ' ' + (x - d * 6) + ' ' + b.y2 + '"/>'; }).join('');
  s += shapesSvg(spec.shapes, id);
  s += (spec.edges || []).map((e) => edgeSvg(e, N, id)).join('');
  s += Object.values(N).map(nodeSvg).join('');
  s += (spec.labels || []).map((l) => text(l.x, l.y, l.text, { cls: l.cls || 'dg-free', anchor: l.anchor || 'middle' })).join('');
  return s;
}
export function graph(spec) {
  const id = 'dg' + ++uid;
  let body, frames = 0;
  if (spec.frames) {
    frames = spec.frames.length;
    body = spec.frames.map((fr, i) => {
      const nodes = spec.nodes.map((n) => ({ ...n, ...(fr.nodes?.[n.id] || {}) }));
      const hi = new Set(fr.hi || []);
      const edges = (spec.edges || []).map((e, k) => ({ ...e, hi: hi.has(k), ...(fr.edges?.[k] || {}), k })).filter((e) => !fr.showEdges || fr.showEdges.includes(e.k));
      return '<g class="dg-frame" style="--i:' + i + '">' + graphBody({ ...spec, nodes, edges }, id) + text(spec.w / 2, spec.h - 14, fr.caption || '', { cls: 'dg-caption' }) + '</g>';
    }).join('');
  } else body = graphBody(spec, id);
  return wrap({ ...spec, body, id, frames, step: spec.step });
}

// Layered tree helper: root = {label,kind,children:[...]}; leaves are spaced evenly, parents centred over children.
export function tree(spec) {
  const { root, dx = 100, dy = 80, w: bw = 76, h: bh = 36, pad = 20, kinds = ['solid', 'soft', 'plain'] } = spec;
  let leaf = 0; const nodes = [], edges = []; let depth = 0;
  (function place(n, d) {
    depth = Math.max(depth, d);
    n.y = pad + bh / 2 + d * dy;
    if (!n.children?.length) n.x = pad + bw / 2 + leaf++ * dx;
    else { n.children.forEach((c) => place(c, d + 1)); n.x = (n.children[0].x + n.children.at(-1).x) / 2; }
  })(root, 0);
  (function collect(n, d, parent) {
    const id = 'n' + nodes.length; n.id = id;
    nodes.push({ id, x: n.x, y: n.y, label: n.label, shape: 'box', w: bw, h: bh, kind: n.kind || kinds[Math.min(d, kinds.length - 1)] });
    if (parent) edges.push({ from: parent, to: id, arrow: false });
    (n.children || []).forEach((c) => collect(c, d + 1, id));
  })(root, 0, null);
  return graph({ w: pad * 2 + bw + (leaf - 1) * dx, h: pad * 2 + bh + depth * dy, nodes, edges, label: spec.label });
}

// ---------- cell row ----------
// cells: 'x' | {t,kind}; sep: [indices after which a divider is drawn]; pointers: [{at,text}]; joined: one bar instead of tiles
export function cells(spec) {
  const many = spec.cells.length > 8, id = 'dg' + ++uid, { cw = many ? 36 : 44, ch = many ? 40 : 44, gap = many ? 8 : 12, sepGap = many ? 14 : 22, joined = false, pointers = [], sep = [], x0 = spec.left ? spec.left : 4 } = spec;
  const items = spec.cells.map((c) => (typeof c === 'object' ? c : { t: String(c) }));
  const g = joined ? 0 : gap, top = 6, xs = []; let x = x0;
  items.forEach((_, i) => { xs.push(x); x += cw + g + (sep.includes(i) ? sepGap : 0); });
  const endX = xs.at(-1) + cw, y = top + (spec.marks ? 24 : 0);
  let s = '';
  if (spec.title) s += text(x0, 12, spec.title, { cls: 'dg-free', anchor: 'start' });
  if (joined) {
    s += '<rect class="dg-bar" x="' + xs[0] + '" y="' + y + '" width="' + (endX - xs[0]) + '" height="' + ch + '"/>';
    items.forEach((c, i) => { if (c.kind) s += '<rect class="dg-n k-' + c.kind + ' dg-inset" x="' + (xs[i] + 1.5) + '" y="' + (y + 1.5) + '" width="' + (cw - 3) + '" height="' + (ch - 3) + '"/>'; if (i) s += '<line class="dg-div" x1="' + xs[i] + '" y1="' + y + '" x2="' + xs[i] + '" y2="' + (y + ch) + '"/>'; });
    s += items.map((c, i) => text(xs[i] + cw / 2, y + ch / 2, c.t, { cls: 'dg-nl' + (c.kind ? ' k-' + c.kind + '-t' : '') })).join('');
  } else {
    s += items.map((c, i) => '<g class="dg-n k-' + (c.kind || 'soft') + '"><rect x="' + xs[i] + '" y="' + y + '" width="' + cw + '" height="' + ch + '"/>' + text(xs[i] + cw / 2, y + ch / 2, c.t, { cls: 'dg-nl' }) + '</g>').join('');
  }
  for (const i of sep) { const mx = xs[i] + cw + (g + sepGap) / 2; s += '<line class="dg-sep" x1="' + f(mx) + '" y1="' + (y - 14) + '" x2="' + f(mx) + '" y2="' + (y + ch + 14) + '"/>'; }
  if (spec.left) s += text(spec.left - 12, y + ch / 2, spec.rowLabel || '', { cls: 'dg-free', anchor: 'end' });
  for (const p of pointers) { const cx = xs[p.at] + cw / 2; s += '<path class="dg-e" d="M' + cx + ' ' + (y + ch + 44) + ' L' + cx + ' ' + (y + ch + 8) + '" marker-end="url(#' + id + 'a)"/>' + text(cx, y + ch + 58, p.text, { cls: 'dg-free' }); }
  if (spec.aside) s += text(endX + 56, y + ch / 2, spec.aside, { cls: 'dg-free', anchor: 'start' });
  const w = Math.ceil(endX + 4 + (spec.aside ? 56 + (spec.asideW || 90) : 0)), h = y + ch + (pointers.length ? 70 : 18) + (sep.length ? 0 : 0);
  return wrap({ w, h, body: s, label: spec.label, id });
}

// ---------- points / geometry ----------
// points: {x,y,label,labelAt:[dx,dy],kind}; lines: {x1,y1,x2,y2,arrow,hi,dash}; notes: {x,y,text,anchor,to:[x,y]}
export function points(spec) {
  const id = 'dg' + ++uid;
  let s = shapesSvg(spec.shapes, id) + (spec.lines || []).map((l) => '<path class="' + ecls(l) + (l.bold ? ' dg-e-bold' : '') + '" d="M' + l.x1 + ' ' + l.y1 + ' L' + l.x2 + ' ' + l.y2 + '"' + arrowAttr(id, l) + '/>').join('');
  s += (spec.points || []).map((p) => (p.pin ? '<g class="dg-pin k-' + (p.kind || 'c1') + '"><path d="M' + p.x + ' ' + p.y + ' L' + (p.x - 9) + ' ' + (p.y - 14) + '"/><circle cx="' + (p.x - 12) + '" cy="' + (p.y - 19) + '" r="' + (p.r || 7) + '"/></g>' : '<circle class="dg-pt k-' + (p.kind || 'solid') + '" cx="' + p.x + '" cy="' + p.y + '" r="' + (p.r || 7) + '"/>') + (p.label ? text(p.x + (p.labelAt?.[0] ?? 14), p.y + (p.labelAt?.[1] ?? -14), p.label, { cls: 'dg-pl' }) : '')).join('');
  s += (spec.notes || []).map((n) => text(n.x, n.y, n.text, { cls: n.cls || 'dg-free', anchor: n.anchor || 'middle' }) + (n.to ? '<path class="dg-e dg-e-thin" d="M' + n.from[0] + ' ' + n.from[1] + ' L' + n.to[0] + ' ' + n.to[1] + '" marker-end="url(#' + id + 'a)"/>' : '')).join('');
  return wrap({ ...spec, body: s, id });
}

// ---------- sketch axes with a curve ----------
// panels: {x,y,w,h,fn:(t)=>0..1,label}; the curve is sampled from fn over t in 0..1 (y up).
export function axes(spec) {
  const id = 'dg' + ++uid;
  const s = spec.panels.map((p) => {
    const pts = Array.from({ length: 41 }, (_, i) => { const t = i / 40; return [p.x + 14 + t * (p.w - 34), p.y + p.h - 12 - p.fn(t) * (p.h - 36)]; });
    return '<path class="dg-e" d="M' + (p.x + 8) + ' ' + (p.y + p.h - 12) + ' L' + (p.x + p.w) + ' ' + (p.y + p.h - 12) + '" marker-end="url(#' + id + 'a)"/>' +
      '<path class="dg-e" d="M' + (p.x + 8) + ' ' + (p.y + p.h - 12) + ' L' + (p.x + 8) + ' ' + p.y + '" marker-end="url(#' + id + 'a)"/>' +
      '<path class="dg-curve" d="M' + pts.map((q) => f(q[0]) + ' ' + f(q[1])).join(' L') + '"/>' +
      (p.label ? text(p.x + p.w / 2, p.y + p.h + 22, p.label, { cls: 'dg-cap' }) : '');
  }).join('');
  return wrap({ ...spec, body: s, id });
}

// ---------- generic drawing shapes (b2 additions): spec.shapes on graph and points ----------
// {type:'line',x1,y1,x2,y2} | {type:'path',d} | {type:'poly',pts} | {type:'ellipse',cx,cy,rx,ry} all take dash,bold,thin,arrow,both,kind (stroke colour);
// {type:'rect',x,y,w,h,kind,label,rot,sharp,r} filled when kind is set, else an outline; {type:'circle',cx,cy,r,kind,label,heavy};
// {type:'text',x,y,text,anchor,cls,rot}; {type:'table',x,y,w,h,headH,cols:[{w,head,rows,mid}]}
function shapesSvg(list, id) {
  const lc = (s) => 'dg-e' + (s.dash ? ' dg-e-dash' : '') + (s.bold ? ' dg-e-bold' : '') + (s.thin ? ' dg-e-thin' : '') + (s.kind ? ' dg-k-' + s.kind : '');
  const mk = (s) => (s.arrow || s.both ? ' marker-end="url(#' + id + 'a)"' : '') + (s.both ? ' marker-start="url(#' + id + 'a)"' : '');
  const rot = (s, x, y, inner) => (s.rot ? '<g transform="rotate(' + s.rot + ' ' + f(x) + ' ' + f(y) + ')">' + inner + '</g>' : inner);
  return (list || []).map((s) => {
    if (s.type === 'line') return '<path class="' + lc(s) + '" d="M' + s.x1 + ' ' + s.y1 + ' L' + s.x2 + ' ' + s.y2 + '"' + mk(s) + '/>';
    if (s.type === 'path') return '<path class="' + lc(s) + '" d="' + s.d + '"' + mk(s) + '/>';
    if (s.type === 'poly') return '<path class="' + lc(s) + '" d="M' + s.pts.map((p) => p[0] + ' ' + p[1]).join(' L') + ' Z"/>';
    if (s.type === 'ellipse') return '<ellipse class="' + lc(s) + '" cx="' + s.cx + '" cy="' + s.cy + '" rx="' + s.rx + '" ry="' + s.ry + '"/>';
    if (s.type === 'rect') {
      const geo = ' x="' + s.x + '" y="' + s.y + '" width="' + s.w + '" height="' + s.h + '"' + (s.sharp ? ' style="rx:0"' : s.r != null ? ' style="rx:' + s.r + 'px"' : '');
      const lab = s.label != null ? rot(s, s.x + s.w / 2, s.y + s.h / 2, text(s.x + s.w / 2, s.y + s.h / 2, s.label, { cls: s.cls || 'dg-nl' })) : '';
      return s.kind ? '<g class="dg-n k-' + s.kind + '"><rect' + geo + '/>' + lab + '</g>' : '<rect class="' + lc(s) + '"' + geo + ' rx="' + (s.r ?? 8) + '"/>' + lab;
    }
    if (s.type === 'circle') return '<g class="dg-n k-' + (s.kind || 'soft') + '"><circle cx="' + s.cx + '" cy="' + s.cy + '" r="' + s.r + '"' + (s.heavy ? ' style="stroke-width:3px"' : '') + '/>' + (s.label != null ? text(s.cx, s.cy, s.label, { cls: 'dg-nl' }) : '') + '</g>';
    if (s.type === 'text') return rot(s, s.x, s.y, text(s.x, s.y, s.text, { cls: s.cls || 'dg-free', anchor: s.anchor || 'middle' }));
    if (s.type === 'table') {
      const hh = s.headH ?? 44; let x = s.x, o = '<rect class="dg-bar" x="' + s.x + '" y="' + s.y + '" width="' + s.w + '" height="' + s.h + '"/><line class="dg-div" x1="' + s.x + '" y1="' + (s.y + hh) + '" x2="' + (s.x + s.w) + '" y2="' + (s.y + hh) + '"/>';
      s.cols.forEach((c, i) => {
        if (i) o += '<line class="dg-div" x1="' + x + '" y1="' + s.y + '" x2="' + x + '" y2="' + (s.y + s.h) + '"/>';
        const cx = x + c.w / 2, by = s.y + hh, bh = s.h - hh;
        if (c.head != null) o += text(cx, s.y + hh / 2, c.head, { cls: 'dg-nl' });
        if (c.mid != null) o += text(cx, by + bh / 2, c.mid, { cls: 'dg-nl' });
        (c.rows || []).forEach((r, k) => { o += text(cx, by + (k + 0.5) * bh / c.rows.length, r, { cls: 'dg-nl' }); });
        x += c.w;
      });
      return o;
    }
    return '';
  }).join('');
}

// ---------- registry ----------
export const renderers = { graph, tree, cells, points, axes };
// math: a typeset equation as a figure (KaTeX display), for figures that are really formulas
renderers.math = (spec) => '<span class="dg-math" role="img" aria-label="' + esc(spec.label) + '">' + tex(spec.tex, true) + '</span>';
// spec.auto: the animation loops by itself and gets no step controls
export const render = (spec, { boost = false } = {}) => { let h = renderers[spec.type](spec); if (boost) h = h.replace('class="dg-svg ', 'class="dg-svg dg-boost '); if (spec.auto) h = h.replace('class="dg-svg ', 'class="dg-svg dg-auto '); return h + '<!--/dg-->'; };

// ---------- scene: free-form boxes, polygons, curves, dots, notes (coordinates in px) ----------
// boxes: {x,y,w,h,label,kind,tcls}; polys: {pts:[[x,y]],kind,label,at:[x,y]}; curves: {pts|d,arrow,dash,bold,thin,hi}
// dots: {x,y,r,kind}; notes: {x,y,text,anchor,cls,rot}
export function scene(spec) {
  const id = 'dg' + ++uid;
  const pth = (c) => c.d || 'M' + c.pts.map((q) => f(q[0]) + ' ' + f(q[1])).join(' L');
  let s = (spec.polys || []).map((p) => '<g class="dg-n k-' + (p.kind || 'soft') + '"><polygon points="' + p.pts.map((q) => q.join(',')).join(' ') + '"/>' + (p.label != null ? text(p.at[0], p.at[1], p.label, { cls: p.tcls || 'dg-nl' }) : '') + '</g>').join('');
  s += (spec.bands || []).map((b) => '<g class="dg-n dg-band k-' + (b.kind || 'soft') + '"><rect x="' + f(b.x - b.w / 2) + '" y="' + f(b.y - b.h / 2) + '" width="' + b.w + '" height="' + b.h + '"/></g>').join(''); // fill-only tinted rects (table rows)
  s += (spec.bars || []).map((b) => '<rect class="dg-bar' + (b.open ? ' dg-bar-open' : '') + '" x="' + f(b.x - b.w / 2) + '" y="' + f(b.y - b.h / 2) + '" width="' + b.w + '" height="' + b.h + '"/>').join('') + (spec.divs || []).map((c) => '<path class="dg-div" d="' + pth(c) + '"/>').join(''); // joined bars with hairline dividers, like cells({joined})
  s += (spec.boxes || []).map((b, bi) => (b.grad ? '<linearGradient id="' + id + 'g' + bi + '" gradientUnits="userSpaceOnUse" x1="' + b.grad[0] + '" y1="0" x2="' + b.grad[1] + '" y2="0"><stop offset="0" class="dg-gs0' + (b.gradFull ? ' dg-gx' : '') + '"/><stop offset="0.5" class="dg-gsm' + (b.gradFull ? ' dg-gx' : '') + '"/><stop offset="1" class="dg-gs1' + (b.gradFull ? ' dg-gx' : '') + '"/></linearGradient>' : '') + '<g class="dg-n k-' + (b.kind || 'soft') + '"><rect x="' + f(b.x - b.w / 2) + '" y="' + f(b.y - b.h / 2) + '" width="' + b.w + '" height="' + b.h + '"' + (b.grad ? ' style="fill:url(#' + id + 'g' + bi + ')' + (b.sharp ? ';rx:0' : '') + '"' : b.sharp ? ' style="rx:0"' : '') + '/>' + (b.label != null ? text(b.x, b.y, b.label, { cls: b.tcls || 'dg-nl' }) : '') + '</g>').join('');
  s += (spec.curves || []).map((c) => '<path class="' + ecls(c) + (c.bold ? ' dg-e-bold' : '') + (c.thin ? ' dg-e-thin' : '') + '" d="' + pth(c) + '"' + (c.arrow ? arrowAttr(id, c) : '') + '/>').join('');
  s += (spec.dots || []).map((p) => '<circle class="dg-pt k-' + (p.kind || 'soft') + '" cx="' + p.x + '" cy="' + p.y + '" r="' + (p.r || 7) + '"/>').join('');
  s += (spec.topCurves || []).map((c) => '<path class="' + ecls(c) + (c.bold ? ' dg-e-bold' : '') + (c.thin ? ' dg-e-thin' : '') + '" d="' + pth(c) + '"' + (c.arrow ? arrowAttr(id, c) : '') + '/>').join(''); // scene: curves drawn above dots (b6)
  s += (spec.notes || []).map((n) => { const t = text(n.x, n.y, n.text, { cls: n.cls || 'dg-free', anchor: n.anchor || 'middle' }); return n.rot ? '<g transform="rotate(' + n.rot + ' ' + n.x + ' ' + n.y + ')">' + t + '</g>' : t; }).join('');
  return wrap({ ...spec, body: s, id });
}
renderers.scene = scene;

// ---------- sceneframes (b4): animated scene. base + frames[i] are scene specs whose arrays are concatenated; each frame is one step ----------
export function sceneframes(spec) {
  const { frames, w, h, label, step, base = {} } = spec, ks = ['polys', 'boxes', 'curves', 'dots', 'notes'];
  const inner = frames.map((fr, i) => '<g class="dg-frame" style="--i:' + i + '">' + scene({ w, h, label, ...Object.fromEntries(ks.map((k) => [k, [...(base[k] || []), ...(fr[k] || [])]])) }).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '') + '</g>').join('');
  return '<svg class="dg-svg dg-anim" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" role="img" aria-label="' + esc(label) + '" style="--n:' + frames.length + ';--step:' + (step || 2.4) + 's"><defs/>' + (frames.length > 11 ? '<style>@keyframes dg-seq-' + frames.length + '{0%,' + (100 / frames.length - 0.01).toFixed(3) + '%{opacity:1}' + (100 / frames.length).toFixed(3) + '%,100%{opacity:0}}.dg-anim[style*="--n:' + frames.length + ';"] .dg-frame{animation-name:dg-seq-' + frames.length + '}</style>' : '') + inner + '</svg>';
}
renderers.sceneframes = sceneframes;


// ---------- stage: free-form figure that may step through frames (batch b1) ----------
// layers (static + per frame): boxes {x,y,w,h,label,kind,tcls}; circles {x,y,r,label,kind}; tables {x,y,colW,rowH,head,rows,kind};
// paths {d|pts,arrow,dash,bold,thin,hi,kind}; dots {x,y,r,kind}; notes {x,y,text,anchor,cls}. frames: [{...layers, caption}]
function stageLayer(L, id) {
  const pth = (c) => c.d || 'M' + c.pts.map((q) => f(q[0]) + ' ' + f(q[1])).join(' L');
  let s = (L.panels || []).map((b) => '<g class="dg-n k-' + (b.kind || 'plain') + '"><rect x="' + f(b.x - b.w / 2) + '" y="' + f(b.y - b.h / 2) + '" width="' + b.w + '" height="' + b.h + '" rx="' + (b.rx || 10) + '"/></g>').join('');
  s += (L.paths || []).map((c) => '<path class="' + ecls(c) + (c.bold ? ' dg-e-bold' : '') + (c.thin ? ' dg-e-thin' : '') + (c.kind ? ' dg-ln-' + c.kind : '') + '" d="' + pth(c) + '"' + arrowAttr(id, { ...c, arrow: !!c.arrow }) + '/>').join('');
  s += (L.boxes || []).map((b) => '<g class="dg-n k-' + (b.kind || 'soft') + '"><rect x="' + f(b.x - b.w / 2) + '" y="' + f(b.y - b.h / 2) + '" width="' + b.w + '" height="' + b.h + '"' + (b.rx ? ' rx="' + b.rx + '"' : '') + '/>' + (b.label != null ? text(b.x, b.y, b.label, { cls: b.tcls || 'dg-nl' }) : '') + '</g>').join('');
  s += (L.circles || []).map((c) => '<g class="dg-n k-' + (c.kind || 'soft') + '"><circle cx="' + c.x + '" cy="' + c.y + '" r="' + c.r + '"/>' + (c.label != null ? text(c.x, c.y, c.label, { cls: c.tcls || 'dg-nl' }) : '') + '</g>').join('');
  s += (L.tables || []).map((t) => {
    const rh = t.rowH || 26, ws = t.colWs || t.head.map(() => t.colW || 36), w = ws.reduce((a, b) => a + b, 0), h = (t.rows.length + 1) * rh, x0 = t.x - w / 2, y0 = t.y - h / 2, cx = (i) => x0 + ws.slice(0, i).reduce((a, b) => a + b, 0) + ws[i] / 2;
    let g = '<g class="dg-n dg-tbl k-' + (t.kind || 'soft') + '"><rect x="' + f(x0) + '" y="' + f(y0) + '" width="' + w + '" height="' + h + '"/><rect class="dg-tbl-h" x="' + f(x0) + '" y="' + f(y0) + '" width="' + w + '" height="' + rh + '"/>';
    t.rows.forEach((_, r) => { g += '<line class="dg-div" x1="' + f(x0) + '" y1="' + f(y0 + (r + 1) * rh) + '" x2="' + f(x0 + w) + '" y2="' + f(y0 + (r + 1) * rh) + '"/>'; });
    t.head.forEach((c, i) => { g += text(cx(i), y0 + rh / 2, c, { cls: 'dg-tbl-ht' }); });
    t.rows.forEach((row, r) => row.forEach((c, i) => { g += text(cx(i), y0 + (r + 1.5) * rh, String(c), { cls: 'dg-tbl-t' }); }));
    return g + '</g>';
  }).join('');
  s += (L.dots || []).map((p) => '<circle class="dg-pt k-' + (p.kind || 'solid') + '" cx="' + p.x + '" cy="' + p.y + '" r="' + (p.r || 7) + '"/>').join('');
  s += (L.notes || []).map((n) => text(n.x, n.y, n.text, { cls: n.cls || 'dg-free', anchor: n.anchor || 'middle' })).join('');
  return s;
}
export function stage(spec) {
  const id = 'dg' + ++uid, fr = spec.frames || [];
  // frames come first so they are svg children 2..n+1 (the step CSS counts them); the static layer paints on top
  const body = fr.map((F, i) => '<g class="dg-frame" style="--i:' + i + '">' + stageLayer(F, id) + (F.caption != null ? text(spec.w / 2, spec.h - 14, F.caption, { cls: 'dg-caption' }) : '') + '</g>').join('') + stageLayer(spec, id);
  return wrap({ ...spec, body, id, frames: fr.length, step: spec.step });
}
renderers.stage = stage;
