// Copy buttons (code, diagrams, formulas) share one look; they show on hover or focus (always on touch screens), see .copy-btn in writing.css.
const ICON = (d) => '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
const ICON_COPY = ICON('<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>'), ICON_OK = ICON('<path d="M5 12.5 10 17.5 19 7"/>');
// run() does the copying and returns the confirmation text ("Copied", "Saved").
function copyButton(label, run, btn = document.createElement('button')) {
  btn.type = 'button';
  btn.classList.add('copy-btn');
  btn.setAttribute('aria-live', 'polite');
  const idle = ICON_COPY + '<span>' + label + '</span>';
  btn.innerHTML = idle;
  btn.title = btn.ariaLabel = label;
  let timer;
  const say = (text, ok) => {
    btn.title = btn.ariaLabel = text;
    btn.innerHTML = (ok ? ICON_OK : ICON_COPY) + '<span>' + text + '</span>';
    btn.dataset.state = ok ? 'done' : 'error';
    clearTimeout(timer);
    timer = setTimeout(() => { btn.innerHTML = idle; btn.title = btn.ariaLabel = label; delete btn.dataset.state; }, 2000);
  };
  btn.addEventListener('click', async () => {
    btn.disabled = true;
    try { say(await run(), true); } catch { say('Failed', false); }
    btn.disabled = false;
  });
  return btn;
}
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const t = document.createElement('textarea');
    t.value = text;
    t.style.cssText = 'position:fixed;opacity:0';
    document.body.append(t);
    t.select();
    const ok = document.execCommand('copy');
    t.remove();
    if (!ok) throw new Error('copy');
  }
  return 'Copied';
}
// Buttons for figures, tables and code live in a bar right after the block. CSS shows it only on wide screens with a pointer, in the margin beside the block;
// the bar is placed here: --top is the middle of the content (not its caption), --left the block's right edge. With no room for it (wide tables on mid-size screens) it is hidden.
const bars = [];
const FIGURE_PARTS = (el) => el.querySelectorAll(':scope > svg, :scope > .katex-display');
function placeBars() {
  const room = document.documentElement.clientWidth;
  bars.forEach(([el, bar, parts]) => {
    const list = [...parts(el)];
    if (!list.length) return;
    const root = el.parentElement.getBoundingClientRect(), box = el.getBoundingClientRect();
    const top = list[0].getBoundingClientRect().top, bottom = list[list.length - 1].getBoundingClientRect().bottom;
    bar.style.setProperty('--top', (top + bottom) / 2 - root.top + 'px');
    bar.style.setProperty('--left', box.right - root.left + 'px');
    bar.hidden = box.right + 56 > room;
  });
}
function copyBar(el, btn, parts = FIGURE_PARTS) {
  const bar = document.createElement('div');
  bar.className = 'copy-bar';
  bar.append(btn);
  el.after(bar);
  if (!bars.length) new ResizeObserver(placeBars).observe(el.parentElement);
  bars.push([el, bar, parts]);
  placeBars();
}

document.querySelectorAll('.code').forEach((box) => {
  const code = box.querySelector('pre');
  const copy = () => copyText(code.innerText);
  copyButton('Copy', copy, box.querySelector('.code-copy'));  // header button: phones and tablets
  copyBar(box, copyButton('Copy code', copy), (el) => [el]);  // margin button: wide screens (the header one is hidden there)
});

// Wide diagrams: never scale below 60% of the drawn size; scroll sideways instead, and make that scroller reachable by keyboard.
// Charts (dg-mpl) carry 11–13px axis text baked into their viewBox, so they get a higher floor than drawn diagrams. A diagram that would overflow by under ~12% just shrinks instead of scrolling.
const MIN_DIAGRAM_SCALE = 0.6, MIN_CHART_SCALE = 0.85, FIT_SLACK = 0.88;
document.querySelectorAll('.diagram').forEach((fig) => {
  const svg = fig.querySelector(':scope > svg');
  const vb = svg && svg.viewBox.baseVal;
  if (!vb || !vb.width) return;
  const label = svg.getAttribute('aria-label');
  const floor = Math.round(vb.width * (svg.classList.contains('dg-mpl') ? MIN_CHART_SCALE : MIN_DIAGRAM_SCALE));
  const sync = () => {
    svg.style.minWidth = fig.clientWidth >= floor * FIT_SLACK ? '' : floor + 'px';
    const scrolls = fig.scrollWidth > fig.clientWidth + 1;
    if (scrolls) { fig.tabIndex = 0; fig.setAttribute('role', 'group'); if (label) fig.setAttribute('aria-label', label); }
    else { fig.removeAttribute('tabindex'); fig.removeAttribute('role'); fig.removeAttribute('aria-label'); }
  };
  new ResizeObserver(sync).observe(fig);
  sync();
});

// Section links: give each heading an id and make its text the link, so a section can be shared.
const slugs = new Set();
document.querySelectorAll('.prose h2, .prose h3').forEach((h) => {
  if (!h.id) {
    let s = h.textContent.toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-') || 'section';
    for (let n = 2; slugs.has(s); n++) s = s.replace(/-\d+$/, '') + '-' + n;
    h.id = s;
  }
  slugs.add(h.id);
  const a = document.createElement('a');
  a.className = 'h-link';
  a.href = '#' + h.id;
  a.append(...h.childNodes);
  h.append(a);
});

// Scrollable blocks (code, formulas, tables, diagrams): focusable by keyboard and faded at the edge where more is hidden.
document.querySelectorAll('.code pre, figure.formula, .tbl-wrap, figure.diagram').forEach((el) => {
  el.classList.add('scroll-x');
  const label = el.closest('.code') ? 'Code' : el.matches('.formula') ? 'Formula' : el.matches('.diagram') ? 'Diagram' : 'Table';
  const sync = () => {
    const max = el.scrollWidth - el.clientWidth;
    const more = max > 1 ? [el.scrollLeft > 1 && 'start', el.scrollLeft < max - 1 && 'end'].filter(Boolean).join(' ') : '';
    if (more) el.dataset.more = more; else delete el.dataset.more;
    if (max > 1) { el.tabIndex = 0; el.setAttribute('role', 'region'); if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', label + ', scrolls sideways'); }
    else { el.removeAttribute('tabindex'); if (el.getAttribute('role') === 'region') el.removeAttribute('role'); }
  };
  el.addEventListener('scroll', sync, { passive: true });
  new ResizeObserver(sync).observe(el);
  sync();
});

// Reading bar (replaces the old contents list): articles with 3+ headings (h2 and h3 both count; h3 are indented in the list) get a line of sections, each as wide as its reading time and filled as you read.
// Over the opening and after the end nothing changes. Reading down, the site nav slides away and only the line stays at the top edge;
// scrolling up brings the nav back with the line under it and, in its middle, the current section (a button that opens the full list) and the time left.
// The state lives on <html data-rb="hidden|line|full">, see .rb-* in writing.css.
const readingSections = [...document.querySelectorAll('.prose > h2, .prose > h3')];
const readingProse = document.querySelector('.prose'), readingNav = document.querySelector('.site-nav .container');
if (readingProse && readingNav && readingSections.length >= 3) readingBar(readingProse, readingSections, readingNav);

function readingBar(prose, heads, navRow) {
  const WPM = 230, SCROLL_SLACK = 6, root = document.documentElement, nav = navRow.parentElement;
  const words = (el) => {
    const t = el.cloneNode(true);
    t.querySelectorAll('.katex-mathml, .copy-btn, svg, style, script').forEach((n) => n.remove());
    return (t.textContent.match(/\S+/g) || []).length;
  };
  // One part per h2/h3, plus the intro before the first heading. Each part counts the words up to the next heading.
  const parts = [{ title: 'Introduction', href: '#main', start: null, words: 0 }, ...heads.map((h) => ({ title: h.textContent.trim(), href: '#' + h.id, start: h, sub: h.tagName === 'H3', words: 0 }))];
  let k = 0;
  for (const el of prose.children) {
    if (el === heads[k]) k++;
    else if (!el.matches('.copy-bar')) parts[k].words += words(el);
  }
  if (parts[0].words < 15) parts.shift();
  const total = parts.reduce((s, p) => s + p.words, 0) || 1;

  const track = document.createElement('div');
  track.className = 'rb-track';
  track.setAttribute('aria-hidden', 'true');
  const ctl = document.createElement('div');
  ctl.className = 'rb-nav';
  ctl.innerHTML = '<div class="rb-anchor"><button type="button" class="rb-current" aria-expanded="false" aria-controls="rb-menu"><span class="rb-label"></span>'
    + ICON('<path d="m6 9 6 6 6-6"/>') + '</button>'
    + '<ol class="rb-menu" id="rb-menu" aria-label="Sections" hidden></ol></div><span class="rb-left"></span>';
  const menu = ctl.querySelector('.rb-menu'), btn = ctl.querySelector('.rb-current'), label = ctl.querySelector('.rb-label'), left = ctl.querySelector('.rb-left');
  // A section's time covers its subsections too; subsections list none.
  const minutesOf = (i) => {
    let w = parts[i].words;
    for (let j = i + 1; parts[j] && parts[j].sub; j++) w += parts[j].words;
    return Math.max(1, Math.round(w / WPM)) + ' min';
  };
  let n = 0, sub = 0;
  const rows = parts.map((p, i) => {
    const seg = document.createElement('a');
    seg.className = 'rb-seg';
    seg.href = p.href;
    seg.title = p.title;
    seg.tabIndex = -1;
    seg.style.flexGrow = Math.max(p.words, total * 0.03);  // very short sections stay wide enough to hit
    seg.innerHTML = '<span class="rb-fill"></span>';
    track.append(seg);
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = p.href;
    a.innerHTML = '<span class="rb-num"></span><span class="rb-title"></span><span class="rb-time"></span>';
    if (p.sub) { li.className = 'rb-sub'; a.querySelector('.rb-num').textContent = n ? n + '.' + ++sub : ''; }
    else { sub = 0; a.querySelector('.rb-num').textContent = p.start ? ++n : ''; }
    a.querySelector('.rb-title').textContent = p.title;
    if (!p.sub) a.querySelector('.rb-time').textContent = minutesOf(i);
    li.append(a);
    menu.append(li);
    return { fill: seg.firstChild, item: a };
  });

  // Wide screens: instead of the line, a minimap of ticks at the right edge (one per heading, h3 shorter) whose hover/focus card lists the outline.
  // Styled and shown only from 1200px up (see .mm in writing.css); narrower screens keep the line above.
  const mm = document.createElement('nav');
  mm.className = 'mm';
  mm.setAttribute('aria-label', 'Sections');
  const ticks = document.createElement('div');
  ticks.className = 'mm-ticks';
  ticks.setAttribute('aria-hidden', 'true');
  const card = document.createElement('ol');
  card.className = 'mm-card';
  const mmRows = parts.map((p) => {
    const tick = document.createElement('span');
    tick.className = 'mm-tick' + (p.sub ? ' sub' : '');
    ticks.append(tick);
    const li = document.createElement('li');
    if (p.sub) li.className = 'sub';
    const a = document.createElement('a');
    a.href = p.href;
    const t = document.createElement('span');
    t.textContent = p.title;
    a.append(t);
    li.append(a);
    card.append(li);
    return { tick, item: a };
  });
  mm.append(ticks, card);
  document.body.append(mm);

  // Only a scroll up the reader made counts (wheel, touch, keys, scrollbar): layout shifts and the page end also move scrollY.
  let open = false, current = -1, lastY = scrollY, queued = false, lastInput = 0, hovering = false, lastPointer = 'mouse';
  const touched = () => { lastInput = performance.now(); };
  ['wheel', 'touchmove', 'keydown', 'pointerdown'].forEach((t) => addEventListener(t, touched, { passive: true }));
  const setState = (s) => { if (root.dataset.rb !== s) root.dataset.rb = s; };
  const toggle = (on) => {
    open = on;
    menu.hidden = !on;
    btn.setAttribute('aria-expanded', on);
    if (on) setState('full');
  };
  const measure = () => root.style.setProperty('--rb-nav', nav.offsetHeight + 'px');

  function update() {
    queued = false;
    const line = innerHeight * 0.3;  // what you are reading sits about a third down the screen
    const box = prose.getBoundingClientRect();
    const tops = parts.map((p) => (p.start ? p.start.getBoundingClientRect().top : box.top));
    let cur = 0, wordsLeft = 0;
    parts.forEach((p, i) => {
      const top = tops[i], end = i + 1 < parts.length ? tops[i + 1] : box.bottom;
      const f = Math.min(1, Math.max(0, (line - top) / Math.max(1, end - top)));
      rows[i].fill.style.transform = 'scaleX(' + f + ')';
      if (top <= line) cur = i;
      wordsLeft += p.words * (1 - f);
    });
    if (cur !== current) {
      if (current >= 0) rows[current].item.removeAttribute('aria-current');
      rows[cur].item.setAttribute('aria-current', 'location');
      label.textContent = parts[cur].title;
      current = cur;
      mmRows.forEach((m, i) => {
        m.tick.classList.toggle('read', i < cur);
        m.tick.toggleAttribute('aria-current', i === cur);
        if (i === cur) m.item.setAttribute('aria-current', 'location'); else m.item.removeAttribute('aria-current');
      });
    }
    left.textContent = Math.max(1, Math.ceil(wordsLeft / WPM)) + ' min left';

    const dy = scrollY - lastY;
    if (Math.abs(dy) > SCROLL_SLACK) lastY = scrollY;
    if (box.top > line || box.bottom < line) { if (open) toggle(false); setState('hidden'); }
    else if (open || hovering || nav.querySelector(':focus-visible') || (dy < -SCROLL_SLACK && performance.now() - lastInput < 600)) setState('full');
    else if (dy > SCROLL_SLACK || root.dataset.rb === 'hidden') setState('line');
  }
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };

  btn.addEventListener('click', () => toggle(!open));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) toggle(false); });
  document.addEventListener('click', (e) => { if (open && !ctl.contains(e.target)) toggle(false); });
  ctl.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) { toggle(false); btn.focus(); } });
  nav.addEventListener('focusin', () => { if (root.dataset.rb === 'line') setState('full'); });
  // The line works while reading down too: with a mouse a click on a segment jumps there (the line stays put under the pointer, it thickens and names
  // the section on hover); on touch the 4px line is too thin to aim at, so the first tap brings back the nav and its menu, the next one jumps.
  // While the mouse is on the nav it stays.
  nav.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hovering = true; });
  nav.addEventListener('pointerleave', () => { hovering = false; });
  track.addEventListener('pointerdown', (e) => { lastPointer = e.pointerType; });
  track.addEventListener('click', (e) => { if (lastPointer !== 'mouse' && root.dataset.rb === 'line') { e.preventDefault(); setState('full'); } });
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', () => { measure(); queue(); });
  const wordmark = navRow.querySelector('.wordmark');
  if (wordmark) wordmark.after(ctl); else navRow.prepend(ctl);
  document.body.append(track);
  setState('hidden');
  measure();
  update();
}

// Diagrams: "Copy image" button. Renders the figure's SVG (current frame, resolved colours, embedded Figtree) onto a framed PNG and puts it on the clipboard; falls back to a download.
const DG_PROPS = ['rx', 'ry', 'fill', 'fill-opacity', 'stroke', 'stroke-opacity', 'stroke-width', 'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin', 'opacity', 'paint-order', 'font-family', 'font-size', 'font-weight', 'font-style', 'font-variant-numeric', 'letter-spacing', 'text-anchor', 'dominant-baseline', 'display', 'visibility'];
const DG_FONTS = [
  ['normal', 'figtree-latin', 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'],
  ['normal', 'figtree-latin-ext', 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C4,U+2113,U+2C60-2C7F,U+A720-A7FF'],
  ['italic', 'figtree-italic-latin', 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'],
  ['italic', 'figtree-italic-latin-ext', 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C4,U+2113,U+2C60-2C7F,U+A720-A7FF'],
];
let dgFontCss;
const dgFonts = () => dgFontCss ||= Promise.all(DG_FONTS.map(async ([style, file, range]) => {
  const buf = new Uint8Array(await (await fetch('/assets/fonts/' + file + '.woff2')).arrayBuffer());
  let bin = '';
  for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  return `@font-face{font-family:Figtree;font-style:${style};font-weight:400 700;src:url(data:font/woff2;base64,${btoa(bin)}) format('woff2');unicode-range:${range}}`;
})).then((faces) => faces.join(''));

async function dgRender(fig) {
  const svg = fig.querySelector(':scope > svg');
  const box = svg.getBoundingClientRect();
  const w = Math.round(box.width), h = Math.round(box.height);
  const clone = svg.cloneNode(true);
  const src = [svg, ...svg.querySelectorAll('*')], dst = [clone, ...clone.querySelectorAll('*')];
  src.forEach((el, i) => {
    const cs = getComputedStyle(el);
    dst[i].setAttribute('style', DG_PROPS.map((p) => p + ':' + cs.getPropertyValue(p)).join(';'));
  });
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', w);
  clone.setAttribute('height', h);
  clone.setAttribute('style', 'overflow:visible');
  const style = document.createElementNS('http://www.w3.org/2000/svg', 'style');
  style.textContent = await dgFonts();
  clone.prepend(style);
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)], { type: 'image/svg+xml' }));
  const img = new Image();
  img.src = url;
  await img.decode();

  const png = dgFrame(fig, img, w, h);
  URL.revokeObjectURL(url);
  return png;
}

// PNG with the page's background, a thin border and rounded corners around an image of w×h CSS px.
function dgFrame(fig, img, w, h) {
  const css = getComputedStyle(fig), tok = (n) => css.getPropertyValue(n).trim();
  const scale = 2, pad = 32, cw = w + 2 * pad, ch = h + 2 * pad;
  const canvas = document.createElement('canvas');
  canvas.width = cw * scale;
  canvas.height = ch * scale;
  const g = canvas.getContext('2d');
  g.scale(scale, scale);
  g.beginPath();
  g.roundRect(0.5, 0.5, cw - 1, ch - 1, 16);
  g.fillStyle = tok('--bg');
  g.fill();
  g.lineWidth = 1;
  g.strokeStyle = tok('--border-strong');
  g.stroke();
  g.drawImage(img, pad, pad, w, h);
  return new Promise((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error('toBlob'))), 'image/png'));
}

// Formulas: KaTeX is HTML, so it goes through an SVG foreignObject with the KaTeX stylesheet and fonts inlined.
let fmCss;
const fmStyles = () => fmCss ||= (async () => {
  const dir = '/assets/vendor/katex-0.19.1/';
  let css = await (await fetch(dir + 'katex.min.css')).text();
  css = css.replace(/,url\(fonts\/[^)]+\) format\("(?:woff|truetype)"\)/g, '');
  const files = [...new Set([...css.matchAll(/url\((fonts\/[^)]+)\)/g)].map((m) => m[1]))];
  const data = Object.fromEntries(await Promise.all(files.map(async (f) => {
    const buf = new Uint8Array(await (await fetch(dir + f)).arrayBuffer());
    let bin = '';
    for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
    return [f, 'data:font/woff2;base64,' + btoa(bin)];
  })));
  return css.replace(/url\((fonts\/[^)]+)\)/g, (_, f) => 'url(' + data[f] + ')');
})();

async function fmRender(fig) {
  await document.fonts.ready;
  const shown = [...fig.querySelectorAll('.katex-display')];
  // Natural width: from the leftmost to the rightmost edge of any piece of the rendered math (the block itself spans the whole column).
  const extent = (d) => { const r = [...d.querySelectorAll('.katex-html *:not(svg, svg *)')].map((e) => e.getBoundingClientRect()).filter((b) => b.width); return Math.max(...r.map((b) => b.right)) - Math.min(...r.map((b) => b.left)); };
  const w = Math.ceil(Math.max(...shown.map(extent))) + 2;
  const h = Math.ceil(shown.reduce((n, d) => n + d.querySelector('.katex-html').getBoundingClientRect().height, 0));
  const css = getComputedStyle(fig);
  const box = document.createElementNS('http://www.w3.org/1999/xhtml', 'div');
  box.setAttribute('style', `width:${w}px;font-size:${css.fontSize};line-height:${css.lineHeight};color:${css.color}`);
  shown.forEach((d) => { const c = d.cloneNode(true); c.style.cssText = 'margin:0;width:100%'; box.append(c); });
  const hl = css.getPropertyValue('--accent-soft').trim();
  const style = document.createElementNS('http://www.w3.org/1999/xhtml', 'style');
  style.textContent = await fmStyles() + `.fm-hl{background:${hl};box-shadow:-0.5em 0 0 ${hl},0.5em 0 0 ${hl};border-radius:3px}`;
  box.prepend(style);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><foreignObject width="100%" height="100%">${new XMLSerializer().serializeToString(box)}</foreignObject></svg>`;
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  await img.decode();
  return dgFrame(fig, img, w, h);
}

async function copyImage(render, name) {
  const png = render();
  if (window.ClipboardItem && navigator.clipboard?.write) {
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]);
    return 'Copied';
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(await png);
  a.download = (document.title.split(' | ')[0].toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || name) + '.png';
  a.click();
  URL.revokeObjectURL(a.href);
  return 'Saved';
}

document.querySelectorAll('figure.diagram').forEach((fig) => {
  if (fig.querySelector(':scope > svg')) copyBar(fig, copyButton('Copy image', () => copyImage(() => dgRender(fig), 'diagram')));
});
document.querySelectorAll('figure.formula').forEach((fig) => {
  if (fig.querySelector('.katex-display annotation[encoding="application/x-tex"]')) copyBar(fig, copyButton('Copy image', () => copyImage(() => fmRender(fig), 'formula')));
});

// Tables: one click puts both an HTML table (pastes as cells into Excel, Sheets, Word) and Markdown (pastes as text into editors, GitHub, chat) on the clipboard.
const cellText = (c) => {
  const k = c.cloneNode(true);
  k.querySelectorAll('.katex').forEach((m) => { const t = m.querySelector('annotation[encoding="application/x-tex"]')?.textContent.trim(); m.replaceWith(t ? '$' + t + '$' : m.textContent); });
  return k.textContent.replace(/\s+/g, ' ').trim();
};
const cellsOf = (tr) => [...tr.children].flatMap((c) => [c, ...Array((c.colSpan || 1) - 1).fill(null)]);
function tableMarkdown(table) {
  const head = [...table.querySelectorAll('thead tr')], body = [...table.querySelectorAll('tbody tr, tfoot tr')];
  const rows = body.map((tr) => cellsOf(tr).map((c) => (c ? cellText(c) : '')));
  const first = (head.length ? head : body.slice(0, 1)).map((tr) => cellsOf(tr));
  const n = Math.max(...first.map((r) => r.length), ...rows.map((r) => r.length));
  const header = Array.from({ length: n }, (_, i) => [...new Set(first.map((r) => (r[i] ? cellText(r[i]) : '')).filter(Boolean))].join(' '));
  const align = Array.from({ length: n }, (_, i) => { const c = (body[0] ? cellsOf(body[0])[i] : null) || first[0]?.[i]; return c?.classList.contains('r') ? '---:' : c?.classList.contains('c') ? ':---:' : '---'; });
  const line = (r) => '| ' + Array.from({ length: n }, (_, i) => (r[i] || '').replace(/\|/g, '\\|')).join(' | ') + ' |';
  return [line(header), '| ' + align.join(' | ') + ' |', ...(head.length ? rows : rows.slice(1)).map(line)].join('\n');
}
function tableHtml(table) {
  const t = table.cloneNode(true);
  t.querySelectorAll('.katex').forEach((m) => { const x = m.querySelector('annotation[encoding="application/x-tex"]')?.textContent.trim(); m.replaceWith(x ? '$' + x + '$' : m.textContent); });
  [t, ...t.querySelectorAll('*')].forEach((e) => [...e.attributes].forEach((a) => { if (!['colspan', 'rowspan'].includes(a.name)) e.removeAttribute(a.name); }));
  return t.outerHTML;
}
document.querySelectorAll('figure.table').forEach((fig) => {
  const tables = [...fig.querySelectorAll('table')];
  if (!tables.length) return;
  copyBar(fig, copyButton('Copy table', async () => {
    const md = tables.map(tableMarkdown).join('\n\n'), html = tables.map(tableHtml).join('');
    if (window.ClipboardItem && navigator.clipboard?.write) {
      await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([md], { type: 'text/plain' }) })]);
      return 'Copied';
    }
    return copyText(md);
  }), (el) => el.querySelectorAll('.tbl-wrap'));
});

// Normal selecting and copying: formulas in the selection come out as LaTeX ($…$ inline, $$…$$ display) instead of KaTeX's rendered text.
document.addEventListener('copy', (e) => {
  const sel = getSelection();
  if (!sel.rangeCount || sel.isCollapsed || !e.clipboardData) return;
  const r = sel.getRangeAt(0).cloneRange();
  const wrap = (n) => { const el = n && (n.nodeType === 1 ? n : n.parentElement); return el?.closest('.katex-display') || el?.closest('.katex'); };
  const a = wrap(r.startContainer), b = wrap(r.endContainer);
  if (a) r.setStartBefore(a);
  if (b) r.setEndAfter(b);
  const frag = r.cloneContents();
  if (!frag.querySelector('.katex')) return;
  frag.querySelectorAll('.copy-bar').forEach((n) => n.remove());
  frag.querySelectorAll('.katex-display, .katex').forEach((k) => {
    if (!k.parentNode) return;
    const tex = k.querySelector('annotation[encoding="application/x-tex"]')?.textContent.trim();
    if (tex) k.replaceWith(k.classList.contains('katex-display') ? '$$' + tex + '$$' : '$' + tex + '$');
  });
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;left:-9999px;top:0;white-space:pre-wrap';
  box.append(frag);
  document.body.append(box);
  e.clipboardData.setData('text/plain', box.innerText);
  e.clipboardData.setData('text/html', box.innerHTML);
  box.remove();
  e.preventDefault();
});

// Citations: in articles with a "References" heading, every [n] in the text that has a matching "[n] …" entry becomes a link to it.
// A plain click opens a popover with the full reference (its links open in a new tab); ctrl/middle-click or no JS still jump to the list.
(function citations() {
  const prose = document.querySelector('.prose');
  const head = prose && [...prose.querySelectorAll('h2')].find((h) => /^\s*references\s*$/i.test(h.textContent));
  if (!head) return;
  const refs = new Map();
  for (let el = head.nextElementSibling; el && el.tagName === 'P'; el = el.nextElementSibling) {
    const m = el.textContent.match(/^\s*\[(\d+)\]/);
    if (!m) break;
    el.id ||= 'ref-' + m[1];
    refs.set(m[1], el);
  }
  if (!refs.size) return;
  head.id ||= 'references';
  const SKIP = 'pre, code, .katex, table, svg, a, h1, h2, h3, h4, h5, h6, script, style';
  const walker = document.createTreeWalker(prose, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => head.compareDocumentPosition(n) & Node.DOCUMENT_POSITION_PRECEDING && /\[\d+\]/.test(n.data) && !n.parentElement.closest(SKIP) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT,
  });
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const node of nodes) {
    const frag = document.createDocumentFragment();
    let last = 0;
    for (const m of node.data.matchAll(/\[(\d+)\]/g)) {
      const ref = refs.get(m[1]);
      if (!ref) continue;
      frag.append(node.data.slice(last, m.index));
      const a = document.createElement('a');
      a.className = 'cite';
      a.href = '#' + ref.id;
      a.textContent = m[0];
      a.setAttribute('aria-expanded', 'false');
      a.setAttribute('aria-controls', 'cite-pop');
      frag.append(a);
      last = m.index + m[0].length;
    }
    if (!last) continue;
    frag.append(node.data.slice(last));
    node.replaceWith(frag);
  }
  refs.forEach((p) => p.querySelectorAll('a[href^="http"]').forEach((a) => { a.target = '_blank'; a.rel = 'noopener'; }));

  const pop = document.createElement('div');
  pop.id = 'cite-pop';
  pop.className = 'cite-pop';
  pop.setAttribute('popover', '');
  pop.setAttribute('role', 'dialog');
  document.body.append(pop);
  let current = null;
  const place = () => {
    if (!current) return;
    const r = current.getBoundingClientRect(), vw = document.documentElement.clientWidth, vh = window.innerHeight, gap = 8;
    const w = pop.offsetWidth, h = pop.offsetHeight;
    const left = Math.min(Math.max(gap, r.left + r.width / 2 - w / 2), vw - w - gap);
    const below = r.bottom + gap + h <= vh || r.top - gap - h < 0;
    pop.style.left = left + 'px';
    pop.style.top = (below ? r.bottom + gap : r.top - gap - h) + 'px';
  };
  pop.addEventListener('toggle', (e) => {
    if (e.newState === 'open') return;
    current?.setAttribute('aria-expanded', 'false');
    current = null;
  });
  addEventListener('scroll', place, { passive: true });
  addEventListener('resize', place);
  prose.addEventListener('click', (e) => {
    const a = e.target.closest('a.cite');
    if (!a || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const same = a === current;
    if (pop.matches(':popover-open')) pop.hidePopover();
    if (same) return;
    const ref = document.getElementById(a.hash.slice(1));
    const body = ref.cloneNode(true);
    body.removeAttribute('id');
    body.className = 'cite-pop-ref';
    const first = [...body.childNodes].find((n) => n.nodeType === Node.TEXT_NODE && n.data.trim());
    if (first) first.data = first.data.replace(/^\s*\[\d+\]\s*/, '');
    const num = document.createElement('span');
    num.className = 'cite-pop-num';
    num.textContent = a.textContent;
    const jump = document.createElement('a');
    jump.className = 'cite-pop-jump';
    jump.href = '#' + head.id;
    jump.textContent = 'All references';
    jump.addEventListener('click', () => pop.hidePopover());
    pop.replaceChildren(num, body, jump);
    pop.setAttribute('aria-label', 'Reference ' + a.textContent);
    current = a;
    a.setAttribute('aria-expanded', 'true');
    pop.showPopover();
    place();
  });
})();
