// Shared behaviour for robert-kuebler.de: scroll reveal + mobile nav drawer.
// This script owns the `js` class on <html>: if it fails to load or never
// runs, the class is never set and every section stays visible.
document.documentElement.classList.add('js');

// Scroll entrance animations: reveal sections as they enter the viewport.
(() => {
  const items = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    items.forEach((el) => el.classList.add('is-visible'));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0, rootMargin: '0px 0px -40px 0px' });
  items.forEach((el) => io.observe(el));
})();

// Scrollspy: mark the nav link of the section in view with aria-current="true".
// Only in-page #hash links take part, so sub-pages with crumb links are untouched.
// A thin line at 35% of the viewport decides which section is current.
(() => {
  const links = [...document.querySelectorAll('.nav-links a[href^="#"], .nav-drawer a[href^="#"]')];
  const ids = new Set(links.map((a) => a.getAttribute('href').slice(1)));
  const sections = [...document.querySelectorAll('main > section[id]')];
  if (!sections.some((s) => ids.has(s.id)) || !('IntersectionObserver' in window)) return;
  const mark = (id) => links.forEach((a) => {
    if (id && a.getAttribute('href') === '#' + id) a.setAttribute('aria-current', 'true');
    else a.removeAttribute('aria-current');
  });
  const io = new IntersectionObserver((entries) => {
    // Sections without a nav link keep the previous mark (About sits between
    // Projects and Writing); only the first section (the hero) clears it.
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      if (ids.has(e.target.id)) mark(e.target.id);
      else if (e.target === sections[0]) mark(null);
    });
  }, { rootMargin: '-35% 0px -64% 0px' });
  sections.forEach((s) => io.observe(s));
})();

// Mobile nav drawer (only on pages whose nav has a toggle).
(() => {
  const toggle = document.querySelector('.nav-toggle');
  const drawer = document.getElementById('nav-drawer');
  if (!toggle || !drawer) return;

  const setOpen = (open) => {
    drawer.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    document.body.style.overflow = open ? 'hidden' : '';
    document.querySelectorAll('main, footer').forEach((el) => { el.inert = open; });
  };
  const isOpen = () => drawer.classList.contains('open');

  toggle.addEventListener('click', () => setOpen(!isOpen()));
  drawer.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setOpen(false)));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen()) { setOpen(false); toggle.focus(); }
  });
  matchMedia('(max-width: 960px)').addEventListener('change', (e) => {
    if (!e.matches) setOpen(false);
  });
})();

// Home page: hide the nav CTA while the hero (with its own CTA) is on screen.
(() => {
  const nav = document.querySelector('.site-nav');
  const hero = document.querySelector('main > .hero');
  if (!nav || !hero || !('IntersectionObserver' in window)) return;
  nav.classList.add('over-hero');
  new IntersectionObserver(([e]) => nav.classList.toggle('over-hero', e.isIntersecting), { rootMargin: '-64px 0px 0px 0px' }).observe(hero);
  // ...and while the contact band, which holds the real actions, is on screen.
  const contact = document.getElementById('contact');
  if (contact) new IntersectionObserver(([e]) => nav.classList.toggle('over-contact', e.isIntersecting)).observe(contact);
})();

// Copy-address buttons: shown only where the Clipboard API exists.
(() => {
  if (!navigator.clipboard) return;
  document.querySelectorAll('.copy-email').forEach((btn) => {
    const status = btn.parentElement.querySelector('.copy-status');
    const label = btn.textContent;
    btn.hidden = false;
    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(btn.dataset.copy);
        btn.textContent = 'Copied';
        btn.dataset.copied = '';
        if (status) status.textContent = 'Email address copied';
        setTimeout(() => { btn.textContent = label; delete btn.dataset.copied; if (status) status.textContent = ''; }, 2000);
      } catch {
        // Keep the message until the next click, and select the address so a manual copy is one keystroke
        btn.textContent = 'Copy failed: address selected';
        if (status) status.textContent = 'Copy failed. The address is selected; press Control C or Command C to copy it.';
        const addr = btn.parentElement.querySelector('a[href^="mailto:"]');
        if (addr) { const range = document.createRange(); range.selectNodeContents(addr); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(range); }
      }
    });
  });
})();
