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
const MIN_DIAGRAM_SCALE = 0.6;
document.querySelectorAll('.diagram').forEach((fig) => {
  const svg = fig.querySelector(':scope > svg');
  const vb = svg && svg.viewBox.baseVal;
  if (!vb || !vb.width) return;
  svg.style.minWidth = Math.round(vb.width * MIN_DIAGRAM_SCALE) + 'px';
  const label = svg.getAttribute('aria-label');
  const sync = () => {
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
