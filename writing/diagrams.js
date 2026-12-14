// Step controls for animated figures (.dg-anim). Without JS the CSS loop in diagrams.css plays on its own.
document.querySelectorAll('svg.dg-anim:not(.dg-auto)').forEach((svg) => {
  const sibs = [...svg.parentElement.querySelectorAll(':scope > svg.dg-anim:not(.dg-auto)')]; // wide + phone version share one bar
  if (sibs[0] !== svg) return;
  const frames = svg.querySelectorAll('.dg-frame'), n = frames.length, fig = svg.parentElement, ms = parseFloat(getComputedStyle(svg).getPropertyValue('--step')) * 1000 || 2400;
  const icon = (d) => '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
  const bar = document.createElement('div');
  bar.className = 'dg-controls';
  bar.innerHTML = '<button type="button" class="btn btn--outline" data-a="prev" aria-label="Previous step">' + icon('<path d="m15 18-6-6 6-6"/>') + '</button>' +
    '<button type="button" class="btn btn--outline" data-a="play" aria-label="Play">' + icon('<path d="M6 4l14 8-14 8z"/>') + '</button>' +
    '<button type="button" class="btn btn--outline" data-a="next" aria-label="Next step">' + icon('<path d="m9 18 6-6-6-6"/>') + '</button>' +
    '<span class="dg-count" aria-live="polite"></span>';
  fig.append(bar);
  const play = bar.querySelector('[data-a=play]'), count = bar.querySelector('.dg-count');
  let i = 0, timer = null;
  const show = (k) => { i = (k + n) % n; sibs.forEach((s) => { s.classList.add('dg-manual'); s.dataset.step = i; }); count.textContent = 'Step ' + (i + 1) + ' of ' + n; };
  const stop = () => { clearInterval(timer); timer = null; play.setAttribute('aria-label', 'Play'); play.innerHTML = icon('<path d="M6 4l14 8-14 8z"/>'); };
  const go = () => { play.setAttribute('aria-label', 'Pause'); play.innerHTML = icon('<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>'); timer = setInterval(() => show(i + 1), ms); };
  bar.onclick = (e) => { const a = e.target.closest('button')?.dataset.a; if (!a) return; if (a === 'play') { timer ? stop() : go(); return; } stop(); show(i + (a === 'next' ? 1 : -1)); };
  show(0);
});

// Self-running animations (spec.auto): one frame visible at a time, driven here so long sequences stay smooth.
document.querySelectorAll('svg.dg-auto').forEach((svg) => {
  const frames = [...svg.querySelectorAll('.dg-frame')], n = frames.length;
  if (!n) return;
  const ms = (parseFloat(getComputedStyle(svg).getPropertyValue('--step')) || 0.1) * 1000;
  let i = n - 1, timer = null;
  const show = (k) => { frames[i].classList.remove('dg-on'); i = k; frames[i].classList.add('dg-on'); };
  svg.classList.add('dg-running');
  show(n - 1);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const run = () => { if (!timer) timer = setInterval(() => show((i + 1) % n), ms); };
  const halt = () => { clearInterval(timer); timer = null; };
  new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? run() : halt()))).observe(svg);
});

// Long frame sequences from matplotlib (svg.dg-slides): one frame shown at a time, prev / play / next. Without JS the last frame shows.
document.querySelectorAll('svg.dg-slides').forEach((svg) => {
  const frames = [...svg.querySelectorAll(':scope > .dg-frame')], n = frames.length, fig = svg.parentElement;
  if (n < 2) return;
  const icon = (d) => '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
  const bar = document.createElement('div');
  bar.className = 'dg-controls';
  bar.innerHTML = '<button type="button" class="btn btn--outline" data-a="prev" aria-label="Previous frame">' + icon('<path d="m15 18-6-6 6-6"/>') + '</button>' +
    '<button type="button" class="btn btn--outline" data-a="play" aria-label="Play">' + icon('<path d="M6 4l14 8-14 8z"/>') + '</button>' +
    '<button type="button" class="btn btn--outline" data-a="next" aria-label="Next frame">' + icon('<path d="m9 18 6-6-6-6"/>') + '</button>' +
    '<span class="dg-count" aria-live="polite"></span>';
  fig.insertBefore(bar, svg.nextSibling);
  const play = bar.querySelector('[data-a=play]'), count = bar.querySelector('.dg-count');
  const ms = parseFloat(svg.dataset.ms) || Math.max(60, Math.min(400, 6000 / n)); // data-ms: a slower pace for a few readable steps
  let i = 0, timer = null;
  svg.classList.add('dg-js');
  const show = (k) => { frames[i].classList.remove('dg-on'); i = (k + n) % n; frames[i].classList.add('dg-on'); count.textContent = frames[i].dataset.label || 'Step ' + (i + 1) + ' of ' + n; };
  const stop = () => { clearInterval(timer); timer = null; play.setAttribute('aria-label', 'Play'); play.innerHTML = icon('<path d="M6 4l14 8-14 8z"/>'); };
  const go = () => { play.setAttribute('aria-label', 'Pause'); play.innerHTML = icon('<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>'); timer = setInterval(() => { if (i === n - 1) { stop(); return; } show(i + 1); }, ms); };
  bar.onclick = (e) => { const a = e.target.closest('button')?.dataset.a; if (!a) return; if (a === 'play') { if (timer) stop(); else { if (i === n - 1) show(0); go(); } return; } stop(); show(i + (a === 'next' ? 1 : -1)); };
  show(0);
});
