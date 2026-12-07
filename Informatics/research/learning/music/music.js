(() => {
  const buttons = [...document.querySelectorAll('[data-biology]')];
  buttons.forEach(button => button.addEventListener('click', () => {
    buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    document.querySelectorAll('[data-biology-panel]').forEach(panel => {
      panel.hidden = panel.dataset.biologyPanel !== button.dataset.biology;
    });
  }));
})();
(() => {
  const buttons = [...document.querySelectorAll('[data-research-category]')];
  const cards = [...document.querySelectorAll('[data-research-groups]')];
  buttons.forEach(button => button.addEventListener('click', () => {
    const category = button.dataset.researchCategory;
    buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    let count = 0;
    cards.forEach(card => {
      card.hidden = category !== 'all' && !card.dataset.researchGroups.split(' ').includes(category);
      if (!card.hidden) count++;
    });
    document.querySelector('#music-research-count').textContent =
      button.textContent + ' · ' + count + (count === 1 ? ' study' : ' studies');
  }));
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#study-"]');
    if (link && document.getElementById(link.hash.slice(1))?.hidden) {
      buttons.find(button => button.dataset.researchCategory === 'all')?.click();
    }
  });
  // Pause the decorative clip when its section leaves the viewport.
  const frame = document.querySelector('#needs-frame');
  let visible = false;
  const notify = () => frame.contentWindow?.postMessage(
    {type:'music:needs-visibility', visible:visible && !document.hidden}, location.origin);
  new IntersectionObserver(entries => {visible = entries[0].isIntersecting; notify();}).observe(frame);
  frame.addEventListener('load', notify);
  document.addEventListener('visibilitychange', notify);
  window.addEventListener('pagehide', () => {visible = false; notify();});
})();
