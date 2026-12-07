(() => {
  const section = document.querySelector('#recommendations');
  if (!section) return;
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const button = section.querySelector('.recommendation-replay');
  const openButtons = [...section.querySelectorAll('.recommendation-open')];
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
    visible = entries[0].intersectionRatio >= (innerWidth <= 700 ? .05 : .5);
    sync();
  }, {threshold: [0,.05,.5]}).observe(section);

  // Expand only this teaching frame. The parent remains in normal browser mode.
  const nav = document.querySelector('.section-nav');
  let owner = window, experience, header, parentStyle, parentObserver;
  try {
    if (parent !== window && parent.document.querySelector('#connect-frame')?.contentWindow === window) {
      owner = parent;
      experience = owner.document.querySelector('#experience');
      header = experience.querySelector(':scope > header');
      parentStyle = owner.document.createElement('style');
      parentStyle.textContent = `
        #experience.recommendation-shell-ready>header{transition:margin-top .4s cubic-bezier(.22,1,.36,1),opacity .3s}
        #experience.recommendation-shell-focus>header{margin-top:calc(-1 * var(--recommendation-header-height));opacity:0;pointer-events:none}
        @media(prefers-reduced-motion:reduce){#experience.recommendation-shell-ready>header{transition:none}}
      `;
      owner.document.head.append(parentStyle);
      experience.classList.add('recommendation-shell-ready');
    }
  } catch {}
  let focused = false, queued = false, aligningUntil = 0;
  const navInert = nav?.inert, headerInert = header?.inert;
  const activeDocument = () => !experience || (!experience.hidden && experience.dataset.area === 'document' && owner.document.documentElement.dataset.portalDocument?.includes('/learning/music'));
  function setFocus(next, align = false) {
    if (focused === next) return;
    focused = next;
    document.documentElement.classList.toggle('recommendation-focused', next);
    if (nav) nav.inert = next || navInert;
    experience?.classList.toggle('recommendation-shell-focus', next);
    if (header) header.inert = next || headerInert;
    if (next && align) {
      aligningUntil = performance.now() + 700;
      setTimeout(queueFocus, 720);
      scrollTo({top: section.getBoundingClientRect().top + scrollY, behavior: preference.matches ? 'instant' : 'smooth'});
    }
  }
  function measureFocus() {
    queued = false;
    const height = owner.innerHeight;
    section.style.setProperty('--recommendation-viewport', `${height}px`);
    if (header) experience.style.setProperty('--recommendation-header-height', `${header.getBoundingClientRect().height}px`);
    if (innerWidth <= 700 || !activeDocument()) {setFocus(false); return;}
    if (performance.now() < aligningUntil) return;
    const box = section.getBoundingClientRect();
    const panel = section.querySelector('.recommendation-panel').getBoundingClientRect();
    const within = box.top <= (nav?.offsetHeight || 0) + 24 && panel.bottom > height * .45;
    setFocus(within, within);
  }
  function queueFocus() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(measureFocus);
  }
  addEventListener('scroll', queueFocus, {passive:true});
  addEventListener('resize', queueFocus);
  if (owner !== window) {
    owner.addEventListener('resize', queueFocus);
    parentObserver = new MutationObserver(queueFocus);
    parentObserver.observe(experience,{attributes:true,attributeFilter:['data-area','hidden']});
    parentObserver.observe(owner.document.documentElement,{attributes:true,attributeFilter:['data-portal-document']});
  }
  addEventListener('pagehide', () => {
    setFocus(false);
    experience?.classList.remove('recommendation-shell-ready');
    experience?.style.removeProperty('--recommendation-header-height');
    parentObserver?.disconnect();
    parentStyle?.remove();
    owner.removeEventListener('resize', queueFocus);
  });
  queueFocus();

  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pagehide', () => {visible = false; sync();});
})();
