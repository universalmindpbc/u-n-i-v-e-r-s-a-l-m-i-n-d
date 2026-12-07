(() => {
  const section = document.querySelector('#recommendations');
  if (!section) return;
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const button = section.querySelector('.recommendation-replay');
  const openButtons = [...section.querySelectorAll('.recommendation-open')];
  const viewControls = section.querySelector('.recommendation-view-controls');
  const viewButtons = [...viewControls.querySelectorAll('button')];
  const dialog = section.querySelector('.recommendation-detail');
  const content = dialog.querySelector('.recommendation-detail-content');
  let visible = false;
  const finish = () => {
    section.dataset.recommendationState = 'complete';
    section.dataset.recommendationRunning = 'false';
    openButtons.forEach(control => {control.disabled = false;});
  };
  function sync() {
    button.hidden = preference.matches;
    if (preference.matches) { finish(); return; }
    if (visible && section.dataset.recommendationState === 'ready') {
      section.dataset.recommendationState = 'playing';
    }
    section.dataset.recommendationRunning = String(visible && !document.hidden && !dialog.open);
  }
  section.dataset.recommendationState = preference.matches ? 'complete' : 'ready';
  button.hidden = preference.matches;
  viewControls.hidden = false;
  openButtons.forEach(control => {
    control.hidden = false;
    control.disabled = !preference.matches;
    control.closest('li').addEventListener('animationend', event => {
      if (event.animationName === 'recommendation-arrive') control.disabled = false;
    });
    control.addEventListener('click', () => {
      const node = control.closest('li');
      content.replaceChildren(...[...node.children].filter(el=>el.matches('svg,h3,p')).map(el=>el.cloneNode(true)));
      content.querySelector('h3').id = 'recommendation-detail-title';
      dialog.showModal();
      sync();
    });
  });
  dialog.querySelector('.recommendation-close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',event=>{
    if(event.target !== dialog)return;
    const box=dialog.getBoundingClientRect();
    if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)dialog.close();
  });
  dialog.addEventListener('close',sync);
  viewButtons.forEach(control=>control.addEventListener('click',()=>{
    section.dataset.recommendationView=control.dataset.recommendationViewButton;
    viewButtons.forEach(item=>item.setAttribute('aria-pressed',String(item===control)));
    section.scrollIntoView({block:'start',behavior:'instant'});
  }));
  // The last connecting arrow closes the circle. Keep the completed diagram still.
  section.querySelector('.recommendation-connection:last-child .recommendation-arrow')
    .addEventListener('animationend', finish);
  button.addEventListener('click', () => {
    if (preference.matches) return;
    section.dataset.recommendationState = 'ready';
    openButtons.forEach(control => {control.disabled = true;});
    // Restart all staggered animations together, including their delays.
    void section.offsetWidth;
    sync();
  });
  preference.addEventListener('change', sync);
  new IntersectionObserver(entries => {
    visible = entries[0].intersectionRatio >= (innerWidth <= 700 || section.dataset.recommendationView === 'large' ? .05 : .65);
    sync();
  }, {threshold: [0,.05,.65]}).observe(section);
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pagehide', () => {visible = false; sync();});
})();
