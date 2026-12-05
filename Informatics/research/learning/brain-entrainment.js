/* Compact outcome explorer: four studies per page, with complete source data. */
(() => {
  'use strict';
  const dataNode = document.getElementById('brain-entrainment-data');
  if (!dataNode) return;
  const data = JSON.parse(dataNode.textContent);
  const byId = new Map(data.studies.map(s => [s.id, s]));
  const studies = data.displayOrder.map(id => byId.get(id));
  const cards = new Map([...document.querySelectorAll('.be-card')].map(el => [el.dataset.study, el]));
  const design = document.getElementById('be-design');
  const outcomeSelect = document.getElementById('be-outcome');
  const search = document.getElementById('be-search');
  const prev = document.getElementById('be-prev');
  const next = document.getElementById('be-next');
  const pageLabel = document.getElementById('be-page');
  const count = document.getElementById('be-count');
  const explorer = document.getElementById('evidence-explorer');
  let outcome = 'all', page = 0;
  const perPage = 4;
  const esc = v => String(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const format = v => Number(v).toLocaleString('en', {maximumFractionDigits: 3});
  function matches(s) {
    if (outcome !== 'all' && !s.systems.includes(outcome)) return false;
    const filter = design.value;
    if (filter === 'blinded' && !['double','single'].includes(s.blinding)) return false;
    if (['double','single'].includes(filter) && s.blinding !== filter) return false;
    if (filter === 'randomised' && !s.randomized) return false;
    if (filter === 'quantitative' && !s.metrics.length) return false;
    const text = [s.short,s.title,s.delivery,s.explanation,s.type,...s.metrics.map(m=>m.label),...s.systems.map(id=>data.systems.find(x=>x.id===id)?.title)].join(' ').toLocaleLowerCase();
    return search.value.trim().toLocaleLowerCase().split(/\s+/).every(term => text.includes(term));
  }
  function render(scroll = false) {
    const filtered = studies.filter(matches);
    const pages = Math.max(1, Math.ceil(filtered.length / perPage));
    page = Math.max(0, Math.min(page, pages - 1));
    const shown = new Set(filtered.slice(page * perPage, (page + 1) * perPage).map(s => s.id));
    cards.forEach((card,id) => { card.hidden = !shown.has(id); });
    count.textContent = filtered.length ? `Studies ${page * perPage + 1}–${Math.min((page + 1) * perPage, filtered.length)} of ${filtered.length}` : 'No matching studies';
    outcomeSelect.value = outcome;
    pageLabel.textContent = `Page ${page + 1} of ${pages}`;
    prev.disabled = page === 0;
    document.querySelector('[data-be-prev]').disabled = prev.disabled;
    next.disabled = page + 1 === pages;
    document.querySelector('[data-be-next]').disabled = next.disabled;
    document.getElementById('be-empty').hidden = !!filtered.length;
    document.querySelector('.be-pagination').hidden = !filtered.length;
    document.querySelectorAll('[data-be-filter]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.beFilter === outcome)));
    if (scroll) explorer.scrollIntoView({behavior:'instant',block:'start'});
  }
  function result(m) {
    const numeric = ['prepost','between'].includes(m.mode);
    const headline = numeric ? `${m.percentageChange > 0 ? '+' : ''}${m.percentageChange.toFixed(1)}%`.replace('-','−') : m.headline;
    const signed = m.values.some(v=>v.value<0);
    const max = Math.max(...m.values.map(v=>Math.abs(v.value)), 0.001);
    const bars = m.values.map(v => {
      const width = Math.abs(v.value)/max*(signed ? 48 : 100);
      const left = signed ? (v.value<0 ? 50-width : 50) : 0;
      return `<div class="bar-row"><div><span>${esc(v.label)}</span><strong>${format(v.value)} <small>${esc(m.unit)}</small></strong></div><div class="bar-track ${signed?'be-signed':''}"><span style="width:${width}%;margin-left:${left}%"></span></div></div>`;
    }).join('');
    const kind = {prepost:'Change from baseline',between:'Difference between conditions',reported:'Percentage reported by authors',absolute:'Published change · original units'}[m.mode];
    return `<div class="be-result"><h3 class="be-headline">${esc(headline)}</h3><p class="be-caption">${esc(m.caption)}</p><div class="bars" aria-label="Published measurements">${bars}</div><p class="be-test">${esc(m.test)}</p><p class="be-comparison">${kind}</p></div>`;
  }
  document.querySelectorAll('[data-be-metric]').forEach(select => select.addEventListener('change', () => {
    const card = select.closest('.be-card');
    const m = byId.get(card.dataset.study).metrics[Number(select.value)];
    const target = card.querySelector('[data-be-output]');
    target.setAttribute('aria-live','polite');
    target.setAttribute('aria-atomic','true');
    target.innerHTML = result(m);
    const provenance = card.querySelector('[data-be-provenance]');
    provenance.innerHTML = `<p><strong>Reading this result</strong><br>${esc(m.note)}</p><p class="source-status">Numerical source: ${esc(m.sourceLocation)}</p><p><a href="${esc(m.sourceURL)}" target="_blank" rel="noopener noreferrer">Source for this measure</a></p>`;
  }));
  document.querySelectorAll('[data-be-filter]').forEach(b => b.addEventListener('click',()=>{outcome=b.dataset.beFilter;page=0;render();}));
  outcomeSelect.addEventListener('change',()=>{outcome=outcomeSelect.value;page=0;render();});
  design.addEventListener('change',()=>{page=0;render();});
  search.addEventListener('input',()=>{page=0;render();});
  document.getElementById('be-reset').addEventListener('click',()=>{outcome='all';page=0;design.value='all';search.value='';render();});
  [prev,document.querySelector('[data-be-prev]')].forEach(b=>b.addEventListener('click',()=>{page--;render(true);}));
  [next,document.querySelector('[data-be-next]')].forEach(b=>b.addEventListener('click',()=>{page++;render(true);}));
  function reveal(id) {
    const index = studies.findIndex(s=>s.id===id);
    if(index<0) return;
    outcome='all';design.value='all';search.value='';page=Math.floor(index/perPage);render();
    const card=cards.get(id);card.querySelector('details').open=true;
    card.scrollIntoView({behavior:'instant',block:'start'});
  }
  document.querySelectorAll('[data-be-study]').forEach(a=>a.addEventListener('click',event=>{event.preventDefault();reveal(a.dataset.beStudy);}));
  document.querySelector('.be-controls').hidden=false;
  render();
  if(location.hash.startsWith('#study-')) reveal(location.hash.slice(7));
})();
