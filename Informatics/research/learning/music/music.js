(() => {
  const buttons = [...document.querySelectorAll('[data-biology]')];
  buttons.forEach(button => button.addEventListener('click', () => {
    buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    document.querySelectorAll('[data-biology-panel]').forEach(panel => {
      panel.hidden = panel.dataset.biologyPanel !== button.dataset.biology;
    });
  }));
})();
