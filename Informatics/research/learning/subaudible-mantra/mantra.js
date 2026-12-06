'use strict';
(() => {
  const root = document.querySelector('.mantra-module');
  if (!root) return;
  const data = JSON.parse(document.getElementById('mantra-data').textContent);
  const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fmt = value => Number(value).toLocaleString('en', {maximumFractionDigits: 3}).replace('-', '−');
  function render(card, metric) {
    let plot;
    if (metric.kind === 'bars') {
      const signed = metric.values.some(v => v.value < 0);
      const max = metric.maximum || Math.max(...metric.values.map(v => Math.abs(v.value))) * 1.08 || 1;
      const rows = metric.values.map(v => {
        const width = Math.abs(v.value)/max*(signed ? 48 : 100);
        const left = signed ? (v.value < 0 ? 50-width : 50) : 0;
        return `<div class="bar-row"><div><span>${esc(v.label)}</span><strong>${fmt(v.value)} <small>${esc(metric.unit)}</small></strong></div><div class="bar-track ${signed ? 'signed' : ''}"><span style="width:${width.toFixed(3)}%;margin-left:${left.toFixed(3)}%"></span></div></div>`;
      }).join('');
      const label = metric.label + ': ' + metric.values.map(v => `${v.label} ${fmt(v.value)} ${metric.unit}`).join('; ');
      plot = `<div class="bars" role="img" aria-label="${esc(label)}">${rows}</div>`;
    } else if (metric.kind === 'estimate') {
      const [lo, hi] = metric.domain, [lower, upper] = metric.ci, ref = metric.reference;
      const scale = v => (v-lo)/(hi-lo)*100;
      const label = `${metric.label}: ${fmt(metric.value)} ${metric.unit}; 95% confidence interval ${fmt(lower)} to ${fmt(upper)}; no difference at ${fmt(ref)}.`;
      plot = `<div class="estimate-plot" role="img" aria-label="${esc(label)}"><div class="estimate-track"><span class="estimate-reference" style="left:${scale(ref)}%"></span><span class="estimate-interval" style="left:${scale(lower)}%;width:${scale(upper)-scale(lower)}%"></span><span class="estimate-point" style="left:${scale(metric.value)}%"></span></div><div class="estimate-axis"><span>${fmt(lo)}</span><span>${fmt(ref)} = no difference</span><span>${fmt(hi)}</span></div><p class="estimate-key">Point estimate &amp; 95% confidence interval</p></div>`;
    } else if (metric.kind === 'ranges') {
      const rows = metric.ranges.map(r => `<div class="effect-range"><div><span>${esc(r.label)}</span><strong>${fmt(r.low)}–${fmt(r.high)}</strong></div><div class="range-track"><i style="left:${r.low/metric.maximum*100}%;width:${(r.high-r.low)/metric.maximum*100}%"></i></div></div>`).join('');
      const label = metric.ranges.map(r => `${r.label}: ${r.low} to ${r.high}`).join('; ');
      plot = `<div class="effect-ranges" role="img" aria-label="${esc(label)}">${rows}<p class="estimate-key">Range across outcome measures · Scale 0–1 · Not a confidence interval</p></div>`;
    } else {
      plot = '<div class="gene-signal"><span>Inflammatory signalling</span><span>Antiviral signalling</span><strong>Blood-cell RNA</strong></div>';
    }
    const changes = metric.changes ? `<div class="percent-changes">${metric.changes.map(c => `<span><strong>${fmt(c.percent)}%</strong> ${esc(c.label)}</span>`).join('')}</div><p class="change-basis">${esc(metric.changeBasis)}</p>` : '';
    card.querySelector('.chart-output').innerHTML = `<div class="chart-headline">${esc(metric.headline)}</div><p class="chart-caption">${esc(metric.caption)}</p>${plot}${changes}<p class="metric-sample">${esc(metric.sampleNote || metric.sampleNotes || "")}</p><p class="statistic">${esc(metric.test)}</p><p class="chart-note">${esc(metric.note)}</p>`;
    card.querySelector('.source-status').textContent = 'Chart source: ' + metric.sourceLocation + '.';
  }
  function chooseMetric(card, study, index) {
    card.dataset.metric = String(index);
    card.querySelectorAll('[data-mantra-metric]').forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.mantraMetric) === index)));
    render(card, study.metrics[index]);
  }
  root.querySelectorAll('[data-mantra-metric]').forEach(button => button.addEventListener('click', () => {
    const card = button.closest('[data-study]');
    chooseMetric(card, data.studies.find(s => s.id === card.dataset.study), Number(button.dataset.mantraMetric));
  }));
  root.querySelectorAll('[data-category]').forEach(button => button.addEventListener('click', () => {
    const category = button.dataset.category;
    const benefits = button.dataset.benefits.split(' ');
    root.querySelectorAll('[data-category]').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    let count = 0, outcomes = 0;
    data.studies.forEach(study => {
      const card = root.querySelector(`[data-study="${study.id}"]`);
      const matches = study.metrics.map((m,i) => ({m,i})).filter(({m}) => category === 'all' || m.category === category || benefits.includes(m.benefit));
      card.hidden = matches.length === 0;
      if (!matches.length) return;
      count++; outcomes += matches.length;
      card.querySelectorAll('[data-mantra-metric]').forEach(b => { b.hidden = !matches.some(v => v.i === Number(b.dataset.mantraMetric)); });
      const current = Number(card.dataset.metric || 0);
      chooseMetric(card, study, matches.some(v => v.i === current) ? current : matches[0].i);
    });
    root.querySelector('#research-count').textContent = `${count} ${count === 1 ? 'study' : 'studies'} · ${outcomes} ${outcomes === 1 ? 'outcome' : 'outcomes'}`;
  }));
  function showPhysiology(id) {
    root.querySelector('.physiology-explorer').dataset.activePathway = id;
    root.querySelectorAll('[data-physiology]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.physiology === id)));
    root.querySelectorAll('.physiology-panel').forEach(p => { p.hidden = p.id !== 'physiology-' + id; });
    root.querySelectorAll('[data-region]').forEach(region => region.classList.toggle('is-active', region.dataset.region.split(' ').includes(id)));
  }
  root.querySelectorAll('[data-physiology]').forEach(button => button.addEventListener('click', () => showPhysiology(button.dataset.physiology)));
  showPhysiology('brain');
})();
