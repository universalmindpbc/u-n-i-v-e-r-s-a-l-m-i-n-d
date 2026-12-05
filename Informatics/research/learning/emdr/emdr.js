'use strict';
(() => {
  const root = document.querySelector('.emdr-module');
  if (!root) return;
  const data = JSON.parse(document.getElementById('emdr-data').textContent);
  const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fmt = value => Number(value).toLocaleString('en', {maximumFractionDigits: 2});
  root.querySelectorAll('[data-emdr-metric]').forEach(select => select.addEventListener('change', () => {
    const card = select.closest('[data-study]');
    const metric = data.studies.find(s => s.id === card.dataset.study).metrics[Number(select.value)];
    const maximum = metric.unit === '%' ? 100 : Math.max(...metric.values.map(v => v.value)) * 1.08;
    const bars = metric.values.map(v => `<div class="bar-row"><div><span>${esc(v.label)}</span><strong>${fmt(v.value)} <small>${esc(metric.unit)}</small></strong></div><div class="bar-track"><span style="width:${(v.value / maximum * 100).toFixed(3)}%"></span></div></div>`).join('');
    const label = metric.label + ': ' + metric.values.map(v => v.label + ' ' + fmt(v.value) + ' ' + metric.unit).join('; ');
    card.querySelector('.chart-output').innerHTML = `<div class="chart-headline">${esc(metric.headline)}</div><p class="chart-caption">${esc(metric.caption)}</p><div class="bars" role="img" aria-label="${esc(label)}">${bars}</div><p class="statistic">${esc(metric.test)}</p><p class="chart-note">${esc(metric.note)}</p>`;
    card.querySelector('.source-status').textContent = 'Chart source: ' + metric.sourceLocation + '. Percentages of score change are calculated from the published means.';
  }));

  const player = root.querySelector('.vision-player');
  const pause = document.getElementById('vision-pause');
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  let inView = false, userPaused = false;
  const update = () => {
    const playing = inView && !userPaused && !preference.matches && !document.hidden;
    player.dataset.playing = String(playing);
    pause.setAttribute('aria-label', userPaused ? 'Resume visual animation' : 'Pause visual animation');
    pause.setAttribute('aria-pressed', String(userPaused));
    pause.disabled = preference.matches;
    pause.title = preference.matches ? 'Animation respects your reduced-motion setting' : '';
  };
  const captions = {
    hexagonal: 'Universal Mind’s six-direction visual hypothesis, using the Vision Atlas geometry.',
    bilateral: 'Saccades are rapid shifts between fixation points. Here the target alternates left and right.',
    pursuit: 'Smooth pursuit follows a continuously moving target, unlike the rapid shifts of saccades.'
  };
  root.querySelectorAll('[data-motion-mode]').forEach(button => button.addEventListener('click', () => {
    player.dataset.motion = button.dataset.motionMode;
    root.querySelectorAll('[data-motion-mode]').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    document.getElementById('motion-caption').textContent = captions[button.dataset.motionMode];
    player.querySelector('.linear-art').setAttribute('aria-label', button.dataset.motionMode === 'pursuit' ? 'An illustrative target moving smoothly left and right' : 'An illustrative target shifting between left and right fixation points');
    update();
  }));
  pause.addEventListener('click', () => { userPaused = !userPaused; update(); });
  new IntersectionObserver(entries => { inView = entries[0].isIntersecting; update(); }, {threshold: .15}).observe(player);
  preference.addEventListener('change', update);
  document.addEventListener('visibilitychange', update);
  window.addEventListener('pagehide', () => { inView = false; update(); });
  update();
})();
