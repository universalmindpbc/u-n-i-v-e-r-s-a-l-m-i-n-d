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
      const max = metric.maximum || Math.max(...metric.values.map(v => v.value)) * 1.08;
      const rows = metric.values.map(v => `<div class="bar-row"><div><span>${esc(v.label)}</span><strong>${fmt(v.value)} <small>${esc(metric.unit)}</small></strong></div><div class="bar-track"><span style="width:${(v.value/max*100).toFixed(3)}%"></span></div></div>`).join('');
      const label = metric.label + ': ' + metric.values.map(v => `${v.label} ${fmt(v.value)} ${metric.unit}`).join('; ');
      plot = `<div class="bars" role="img" aria-label="${esc(label)}">${rows}</div>`;
    } else if (metric.kind === 'estimate') {
      const [lo, hi] = metric.domain, [lower, upper] = metric.ci, ref = metric.reference;
      const scale = v => (v-lo)/(hi-lo)*100;
      const label = `${metric.label}: ${fmt(metric.value)} ${metric.unit}; 95% confidence interval ${fmt(lower)} to ${fmt(upper)}; no difference at ${fmt(ref)}.`;
      plot = `<div class="estimate-plot" role="img" aria-label="${esc(label)}"><div class="estimate-track"><span class="estimate-reference" style="left:${scale(ref)}%"></span><span class="estimate-interval" style="left:${scale(lower)}%;width:${scale(upper)-scale(lower)}%"></span><span class="estimate-point" style="left:${scale(metric.value)}%"></span></div><div class="estimate-axis"><span>${fmt(lo)}</span><span>${fmt(ref)} = no difference</span><span>${fmt(hi)}</span></div><p class="estimate-key">Point estimate &amp; 95% confidence interval</p></div>`;
    } else {
      plot = '<div class="gene-signal"><span>Inflammatory signalling</span><span>Antiviral signalling</span><strong>Blood-cell RNA</strong></div>';
    }
    const changes = metric.changes ? `<div class="percent-changes">${metric.changes.map(c => `<span><strong>${fmt(c.percent)}%</strong> ${esc(c.label)}</span>`).join('')}</div><p class="change-basis">${esc(metric.changeBasis)}</p>` : '';
    card.querySelector('.chart-output').innerHTML = `<div class="chart-headline">${esc(metric.headline)}</div><p class="chart-caption">${esc(metric.caption)}</p>${plot}${changes}<p class="statistic">${esc(metric.test)}</p><p class="chart-note">${esc(metric.note)}</p>`;
    card.querySelector('.source-status').textContent = 'Chart source: ' + metric.sourceLocation + '.';
  }
  root.querySelectorAll('[data-mantra-metric]').forEach(select => select.addEventListener('change', () => {
    const card = select.closest('[data-study]');
    render(card, data.studies.find(s => s.id === card.dataset.study).metrics[Number(select.value)]);
  }));
  let category = 'all';
  const benefit = root.querySelector('#mantra-benefit');
  const practice = root.querySelector('#mantra-practice');
  const community = root.querySelector('#mantra-community');
  function filter() {
    let count = 0, outcomes = 0;
    data.studies.forEach(study => {
      const card = root.querySelector(`[data-study="${study.id}"]`);
      const matches = study.metrics.map((m,i) => ({m,i})).filter(({m}) => (practice.value === 'all' || study.practiceGroup === practice.value) && (community.value === 'all' || study.community === community.value) && (category === 'all' || m.category === category) && (benefit.value === 'all' || m.benefit === benefit.value));
      card.hidden = matches.length === 0;
      if (!matches.length) return;
      count++; outcomes += matches.length;
      const select = card.querySelector('[data-mantra-metric]');
      if (select) {
        for (const option of select.options) { option.hidden = !matches.some(v => v.i === Number(option.value)); option.disabled = option.hidden; }
        if (!matches.some(v => v.i === Number(select.value))) select.value = String(matches[0].i);
        render(card, study.metrics[Number(select.value)]);
      }
    });
    root.querySelector('#mantra-empty').hidden = count > 0;
    root.querySelector('#research-count').textContent = `${count} ${count === 1 ? 'study' : 'studies'} · ${outcomes} ${outcomes === 1 ? 'outcome' : 'outcomes'}`;
  }
  practice.addEventListener('change', filter);
  community.addEventListener('change', filter);
  root.querySelector('#mantra-reset').addEventListener('click', () => { category = 'all'; benefit.value = practice.value = community.value = 'all'; categoryState(); filter(); });
  function categoryState() {
    root.querySelectorAll('[data-category]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.category === category)));
  }
  root.querySelectorAll('[data-category]').forEach(button => button.addEventListener('click', () => {
    category = button.dataset.category; benefit.value = 'all'; categoryState(); filter();
  }));
  benefit.addEventListener('change', () => { category = 'all'; categoryState(); filter(); });
  const stepButtons = [...root.querySelectorAll('[data-path-step]')];
  const stepPanels = [...root.querySelectorAll('.path-panel')];
  function showStep(index) {
    stepButtons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    stepPanels.forEach((panel, i) => { panel.hidden = i !== index; });
  }
  stepButtons.forEach((button, i) => button.addEventListener('click', () => showStep(i)));
  showStep(0);
  const voiceLayer = root.querySelector('#voice-layer');
  voiceLayer.addEventListener('input', () => {
    const fraction = Number(voiceLayer.value) / 100;
    root.querySelector('.tutorial-wave').style.setProperty('--voice-level', String(.15 + fraction * .85));
    root.querySelector('.tutorial-wave').style.setProperty('--voice-scale', String(.3 + fraction * 2.5));
    const label = fraction < .34 ? 'Quiet layer beneath music' : fraction < .67 ? 'Voice blended with music' : 'Voice prominent in the illustration';
    root.querySelector('.mix-status').textContent = label;
    voiceLayer.setAttribute('aria-valuetext', label);
  });
  const modes = {
    active: ['Mantra in the voice', 'A mantra is spoken or chanted aloud, with voice, rhythm and breath.', 'Illustration of an audible spoken mantra waveform'],
    silent: ['Mantra in the mind', 'A mantra is repeated or imagined internally, in the inner voice.', 'Conceptual illustration of internally repeated mantra, not a sound recording'],
    masked: ['Mantra within music', 'A recorded voice sits beneath the music, masked by the surrounding sound.', 'Illustration of a recorded mantra layer beneath a music waveform']
  };
  root.querySelectorAll('[data-delivery-mode]').forEach(button => button.addEventListener('click', () => {
    const mode = button.dataset.deliveryMode;
    root.querySelector('.mantra-player').dataset.delivery = mode;
    root.querySelector('#delivery-title').textContent = modes[mode][0];
    root.querySelector('#delivery-caption').textContent = modes[mode][1];
    root.querySelector('.mantra-art').setAttribute('aria-label', modes[mode][2]);
    root.querySelectorAll('[data-delivery-mode]').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
  }));
})();
