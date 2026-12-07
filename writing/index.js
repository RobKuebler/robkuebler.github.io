// Index: filter the article list by search text, topic dropdown or ?tag= (linked from the tags on each article). Without JS the full list stays.
const bar = document.querySelector('.topic-filter');
const status = document.querySelector('.filter-status');
const rows = [...document.querySelectorAll('.article-list li')];
const params = new URLSearchParams(location.search);
let topic = params.get('topic') || '';
let tag = (params.get('tag') || '').toLowerCase();
let query = '';

const text = new Map(rows.map((li) => [li, (li.textContent + ' ' + li.dataset.tags.replace(/\|/g, ' ')).toLowerCase()]));

function apply() {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  let shown = 0;
  rows.forEach((li) => {
    const ok = (!topic || li.dataset.topics.split(' ').includes(topic))
      && (!tag || li.dataset.tags.includes('|' + tag + '|'))
      && words.every((w) => text.get(li).includes(w));
    li.hidden = !ok;
    if (ok) shown++;
  });
  document.querySelectorAll('.article-list').forEach((ul) => {
    const empty = ul.querySelectorAll('li:not([hidden])').length === 0;
    ul.hidden = empty;
    ul.previousElementSibling.hidden = empty;
  });
  const filtered = topic || tag || words.length;
  status.hidden = !filtered;
  if (filtered) {
    status.textContent = '';
    status.append(shown + (shown === 1 ? ' article' : ' articles') + (tag ? ' tagged “' + params.get('tag') + '”. ' : '. '));
    const a = document.createElement('a');
    a.href = '/writing/';
    a.textContent = 'Show all';
    a.addEventListener('click', (e) => {
      e.preventDefault();
      tag = ''; topic = ''; query = '';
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
  select.value = topic;
  search.addEventListener('input', () => { query = search.value; apply(); });
  select.addEventListener('change', () => {
    topic = select.value;
    tag = '';
    params.delete('tag');
    history.replaceState(null, '', topic ? '?topic=' + topic : location.pathname);
    apply();
  });
  apply();
}
