(() => {
  const section = document.querySelector('#recommendations');
  if (!section) return;
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const button = section.querySelector('.recommendation-replay');
  let visible = false;
  const finish = () => {
    section.dataset.recommendationState = 'complete';
    section.dataset.recommendationRunning = 'false';
  };
  function sync() {
    button.hidden = preference.matches;
    if (preference.matches) { finish(); return; }
    if (visible && section.dataset.recommendationState === 'ready') {
      section.dataset.recommendationState = 'playing';
    }
    section.dataset.recommendationRunning = String(visible && !document.hidden);
  }
  section.dataset.recommendationState = preference.matches ? 'complete' : 'ready';
  button.hidden = preference.matches;
  // The last connecting arrow closes the circle. Keep the completed diagram still.
  section.querySelector('.recommendation-connection:last-child .recommendation-arrow')
    .addEventListener('animationend', finish);
  button.addEventListener('click', () => {
    if (preference.matches) return;
    section.dataset.recommendationState = 'ready';
    // Restart all staggered animations together, including their delays.
    void section.offsetWidth;
    sync();
  });
  preference.addEventListener('change', sync);
  new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    sync();
  }, {threshold: innerWidth <= 700 ? .05 : .65}).observe(section);
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pagehide', () => {visible = false; sync();});
})();
