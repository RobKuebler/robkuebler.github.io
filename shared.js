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

// Mobile nav drawer (only on pages whose nav has a toggle).
(() => {
  const toggle = document.querySelector('.nav-toggle');
  const drawer = document.getElementById('nav-drawer');
  if (!toggle || !drawer) return;

  const setOpen = (open) => {
    drawer.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
    document.querySelectorAll('main, footer').forEach((el) => { el.inert = open; });
  };
  const isOpen = () => drawer.classList.contains('open');

  toggle.addEventListener('click', () => setOpen(!isOpen()));
  drawer.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setOpen(false)));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen()) { setOpen(false); toggle.focus(); }
  });
  matchMedia('(max-width: 1100px)').addEventListener('change', (e) => {
    if (!e.matches) setOpen(false);
  });
})();
