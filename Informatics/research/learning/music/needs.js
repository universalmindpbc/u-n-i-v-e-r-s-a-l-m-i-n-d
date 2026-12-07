// Keep the original I AM state machine; expose its state on the teaching button.
(() => {
  const video = document.querySelector('#needs-film');
  const control = document.querySelector('.needs-motion');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = parent === window, userPaused = reducedMotion.matches, chosen = false;
  video.muted = true;
  video.defaultMuted = true;
  video.volume = 0;
  const paint = () => {
    control.setAttribute('aria-pressed', String(userPaused));
    control.setAttribute('aria-label', userPaused ? 'Play background video' : 'Pause background video');
  };
  const sync = () => {
    if (visible && !video.hasAttribute('src')) {
      video.src = video.dataset.src;
      video.preload = 'metadata';
    }
    if (visible && !document.hidden && !userPaused) {
      video.play().catch(error => {
        if (error.name !== 'AbortError') {userPaused = true; paint();}
      });
    } else video.pause();
    paint();
  };
  video.addEventListener('loadedmetadata', () => {
    if (userPaused && video.currentTime === 0) video.currentTime = .1;
  });
  window.addEventListener('message', event => {
    if (event.source !== parent || event.origin !== location.origin ||
        event.data?.type !== 'music:needs-visibility') return;
    visible = event.data.visible === true; sync();
  });
  control.addEventListener('click', () => {chosen = true; userPaused = !userPaused; sync();});
  reducedMotion.addEventListener('change', () => {
    if (!chosen) userPaused = reducedMotion.matches;
    sync();
  });
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pagehide', () => {visible = false; video.pause();});
  sync();
})();
(() => {
  const overlay = document.querySelector('[data-tensor-overlay]');
  const opener = document.querySelector('.radar-toolbar [data-tensor-open]');
  const sync = () => {
    const open = overlay.getAttribute('aria-hidden') === 'false';
    opener.setAttribute('aria-expanded', String(open));
    // The original overlay stays in the DOM. Hidden layers must not receive keyboard focus.
    overlay.inert = !open;
    if (open) requestAnimationFrame(() => requestAnimationFrame(() => {
      if (!overlay.inert && !overlay.contains(document.activeElement)) {
        overlay.querySelector('[data-tensor-close]')?.focus({preventScroll:true});
      }
    }));
  };
  new MutationObserver(sync).observe(overlay, {attributes:true, attributeFilter:['aria-hidden']});
  sync();
})();
// Keyboard adapters use the original component's actions and data.
(() => {
  document.querySelectorAll('.sector').forEach(sector => {
    sector.setAttribute('tabindex','0');
    sector.setAttribute('role','button');
    sector.setAttribute('aria-label',`Explore ${sector.dataset.domain} needs`);
    sector.addEventListener('focus',() => setDomain(sector.dataset.domain));
    sector.addEventListener('keydown',event => {
      if(event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();setDomain(sector.dataset.domain);
      document.querySelector('.label-set.is-active [data-has-detail]')?.focus();
    });
  });
  document.querySelector('.kernel-hit-layers').removeAttribute('aria-hidden');
  const labels={development:'Monomyth',emotion:'Memory',connection:'Mindfulness and Dadirri',health:'Mental health',needs:'Maslow’s hierarchy'};
  document.querySelectorAll('.kernel-hit-layers [data-kernel-layer]').forEach(layer => {
    layer.setAttribute('tabindex','0');layer.setAttribute('role','button');
    layer.setAttribute('aria-label',`Explore ${labels[layer.dataset.kernelLayer]}`);
    layer.addEventListener('focus',() => setTensorKernelLayer(layer.dataset.kernelLayer,true));
    layer.addEventListener('keydown',event => {
      if(event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();setTensorKernelLayer(layer.dataset.kernelLayer,true);
    });
  });
  document.addEventListener('keydown',event => {
    if(event.key === 'Escape') hideNeedCard(true);
  });
})();
