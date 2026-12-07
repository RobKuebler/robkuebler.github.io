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
