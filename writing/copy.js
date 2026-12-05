// Copy button for code blocks. The button is hidden by CSS until this script has set the .js class.
document.querySelectorAll('.code').forEach((box) => {
  const btn = box.querySelector('.code-copy');
  const code = box.querySelector('pre');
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
