// Copy button for code blocks. The button is hidden by CSS until this script has set the .js class.
document.querySelectorAll('.code').forEach((box) => {
  const btn = box.querySelector('.code-copy');
  const code = box.querySelector('pre');
  btn.setAttribute('aria-live', 'polite');
  btn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(code.innerText);
    } catch {
      const r = document.createRange();
      r.selectNodeContents(code);
      const s = getSelection();
      s.removeAllRanges();
      s.addRange(r);
      document.execCommand('copy');
      s.removeAllRanges();
    }
    btn.textContent = 'Copied';
    btn.dataset.done = '';
    setTimeout(() => { btn.textContent = 'Copy'; delete btn.dataset.done; }, 2000);
  });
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

// Contents list: long articles get a collapsed list of their sections under the opening.
const sections = [...document.querySelectorAll('.prose > h2')];
if (sections.length >= 5) {
  const toc = document.createElement('details');
  toc.className = 'toc';
  toc.innerHTML = '<summary>In this article</summary><ol></ol>';
  sections.forEach((h) => {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = '#' + h.id;
    a.textContent = h.textContent;
    li.append(a);
    toc.querySelector('ol').append(li);
  });
  const first = document.querySelector('.prose > h2');
  first.before(toc);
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
  URL.revokeObjectURL(url);
  return new Promise((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error('toBlob'))), 'image/png'));
}

document.querySelectorAll('figure.diagram').forEach((fig) => {
  const svg = fig.querySelector(':scope > svg');
  if (!svg || !window.ClipboardItem && !HTMLCanvasElement.prototype.toBlob) return;
  const bar = document.createElement('div');
  bar.className = 'dg-copy-bar';
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'dg-copy';
  btn.setAttribute('aria-live', 'polite');
  const idle = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg><span>Copy image</span>';
  const check = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5 10 17.5 19 7"/></svg><span>';
  btn.innerHTML = idle;
  let timer;
  const say = (text, ok) => {
    btn.innerHTML = check + text + '</span>';
    btn.dataset.state = ok ? 'done' : 'error';
    clearTimeout(timer);
    timer = setTimeout(() => { btn.innerHTML = idle; delete btn.dataset.state; }, 2000);
  };
  btn.addEventListener('click', async () => {
    btn.disabled = true;
    try {
      const png = dgRender(fig);
      if (window.ClipboardItem && navigator.clipboard?.write) {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]);
        say('Copied', true);
      } else {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(await png);
        a.download = (document.title.split(' | ')[0].toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'diagram') + '.png';
        a.click();
        URL.revokeObjectURL(a.href);
        say('Saved', true);
      }
    } catch {
      say('Failed', false);
    }
    btn.disabled = false;
  });
  bar.append(btn);
  fig.prepend(bar);
});
