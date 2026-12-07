// Index: filter the article list by search text or tag (dropdown, or ?tag= linked from the tags on each article). Without JS the full list stays.
const bar = document.querySelector('.topic-filter');
const status = document.querySelector('.filter-status');
const rows = [...document.querySelectorAll('.article-list li')];
const params = new URLSearchParams(location.search);
let tag = (params.get('tag') || '').toLowerCase();
let query = '';

const text = new Map(rows.map((li) => [li, (li.textContent + ' ' + li.dataset.tags.replace(/\|/g, ' ')).toLowerCase()]));

function apply() {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  let shown = 0;
  rows.forEach((li) => {
    const ok = (!tag || li.dataset.tags.includes('|' + tag + '|'))
      && words.every((w) => text.get(li).includes(w));
    li.hidden = !ok;
    if (ok) shown++;
  });
  document.querySelectorAll('.article-list').forEach((ul) => {
    const empty = ul.querySelectorAll('li:not([hidden])').length === 0;
    ul.hidden = empty;
    ul.previousElementSibling.hidden = empty;
  });
  const dice = bar.querySelector('.filter-dice');
  if (dice) dice.disabled = shown === 0;
  const filtered = tag || words.length;
  status.hidden = !filtered;
  if (filtered) {
    status.textContent = '';
    status.append(shown + (shown === 1 ? ' article' : ' articles') + (tag ? ' tagged “' + params.get('tag') + '”. ' : '. '));
    const a = document.createElement('a');
    a.href = '/writing/';
    a.textContent = 'Show all';
    a.addEventListener('click', (e) => {
      e.preventDefault();
      tag = ''; query = '';
      params.delete('tag');
      bar.querySelector('.filter-search').value = '';
      bar.querySelector('.filter-select').value = '';
      history.replaceState(null, '', location.pathname);
      apply();
    });
    status.append(a);
  }
}

if (bar) {
  bar.hidden = false;
  const search = bar.querySelector('.filter-search');
  const select = bar.querySelector('.filter-select');
  select.value = [...select.options].find((o) => o.value.toLowerCase() === tag)?.value || '';
  search.addEventListener('input', () => { query = search.value; apply(); });
  function setTag(value) {
    select.value = value;
    tag = value.toLowerCase();
    params.set('tag', value);
    history.replaceState(null, '', tag ? '?tag=' + encodeURIComponent(value) : location.pathname);
    apply();
  }
  select.addEventListener('change', () => setTag(select.value));
  apply();

  // Quiet dice button: opens a random article from whatever the current filter leaves visible
  const dice = document.createElement('button');
  dice.type = 'button';
  dice.className = 'filter-dice';
  dice.title = dice.ariaLabel = 'Open a random article';
  dice.innerHTML = '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"></rect><circle cx="8.5" cy="8.5" r=".6"></circle><circle cx="15.5" cy="8.5" r=".6"></circle><circle cx="12" cy="12" r=".6"></circle><circle cx="8.5" cy="15.5" r=".6"></circle><circle cx="15.5" cy="15.5" r=".6"></circle></svg>';
  dice.addEventListener('click', () => {
    const pool = rows.filter((li) => !li.hidden);
    if (pool.length) location.href = pool[Math.floor(Math.random() * pool.length)].querySelector('a').href;
  });
  bar.append(dice);

}
