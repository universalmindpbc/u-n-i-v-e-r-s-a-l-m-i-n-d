(() => {
  'use strict';
  const entry = document.querySelector('#entry');
  const experience = document.querySelector('#experience');
  const fullscreen = document.querySelector('#fullscreen');
  const dialogs = new Map([...document.querySelectorAll('dialog.chapter')].map(d => [d.id, d]));
  let active = null;
  let opener = null;
  let requestSequence = 0;
  const activeFullscreen = () => Boolean(document.fullscreenElement || document.webkitFullscreenElement);
  const requestFullscreen = () => {
    if (activeFullscreen()) return Promise.resolve(true);
    const enter = document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen;
    if (!enter) return Promise.resolve(false);
    try { return Promise.resolve(enter.call(document.documentElement, { navigationUI: 'hide' })).then(() => true).catch(() => false); }
    catch (_) { return Promise.resolve(false); }
  };
  const exitFullscreen = async () => {
    try {
      const leave = document.exitFullscreen || document.webkitExitFullscreen;
      if (activeFullscreen() && leave) await leave.call(document);
    } catch (_) { /* Fullscreen remains under visitor control. */ }
  };
  const updateFullscreen = () => {
    if (!fullscreen) return;
    fullscreen.setAttribute('aria-label', activeFullscreen() ? 'Exit fullscreen' : 'Enter fullscreen');
    fullscreen.setAttribute('aria-pressed', String(activeFullscreen()));
  };
  function revealExperience() {
    if (!experience) return;
    entry.hidden = true;
    experience.hidden = false;
    document.body.classList.add('entered');
  }
  function openChapter(id, record = true) {
    if (!dialogs.has(id)) return;
    revealExperience();
    if (active && active !== dialogs.get(id)) active.close();
    active = dialogs.get(id);
    document.body.classList.add('chapter-open');
    active.append(document.querySelector('#motion'));
    if (!active.open) active.showModal();
    active.scrollTop = 0;
    active.querySelector('h2')?.focus({preventScroll:true});
    if (record && location.hash !== '#' + id) history.pushState(null, '', '#' + id);
  }
  function showHome(record = true) {
    if (active) active.close();
    active = null;
    document.body.classList.remove('chapter-open');
    document.body.append(document.querySelector('#motion'));
    revealExperience();
    if (record) history.replaceState(null, '', '#home');
    (opener && !opener.closest('dialog') ? opener : document.querySelector('.destinations a'))?.focus({preventScroll:true});
  }
  document.querySelector('#enter')?.addEventListener('click', () => {
    // Same synchronous document-level fullscreen request as the main website's Enter control.
    void requestFullscreen();
    revealExperience();
    history.replaceState(null, '', '#home');
    document.querySelector('#home').focus({preventScroll:true});
  });
  fullscreen?.addEventListener('click', () => { if (activeFullscreen()) void exitFullscreen(); else void requestFullscreen(); });
  document.addEventListener('fullscreenchange', updateFullscreen);
  document.addEventListener('webkitfullscreenchange', updateFullscreen);
  dialogs.forEach(dialog => dialog.addEventListener('cancel', e => { e.preventDefault(); if (dialog.id === 'data-room') openChapter('access'); else showHome(); }));
  document.addEventListener('click', event => {
    const target = event.target.closest('[data-close], [data-open], a[href^="#"]');
    if (!target) return;
    if (target.hasAttribute('data-close')) {
      if (active?.id === 'data-room') openChapter('access'); else showHome();
      return;
    }
    const id = target.dataset.open || target.getAttribute('href')?.slice(1);
    if (id === 'home') { event.preventDefault(); showHome(); return; }
    if (!dialogs.has(id)) return;
    event.preventDefault();
    if (!active) opener = target;
    openChapter(id);
  });
  const restoreRoute = () => {
    const id = location.hash.slice(1);
    if (dialogs.has(id)) { openChapter(id, false); if (id === 'data-room') void loadPrivateView(); }
    else if (id === 'home' || document.body.classList.contains('entered')) showHome(false);
  };
  window.addEventListener('popstate', restoreRoute);
  window.addEventListener('hashchange', restoreRoute);

  const privateView = document.querySelector('#private-view');
  async function loadPrivateView(form = null) {
    const sequence = ++requestSequence;
    privateView.setAttribute('aria-busy', 'true');
    try {
      const response = await fetch('room.php', { method:form ? 'POST' : 'GET', credentials:'same-origin', cache:'no-store', ...(form ? { body:new FormData(form) } : {}) });
      const html = await response.text();
      if (sequence !== requestSequence) return;
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const view = doc.querySelector('[data-private-view]');
      if (!view) throw new Error('Private view unavailable');
      privateView.replaceChildren(...[...view.childNodes].map(n => document.importNode(n, true)));
      privateView.querySelector('input[type="password"], h2')?.focus({preventScroll:true});
    } catch (_) {
      if (sequence !== requestSequence) return;
      const error = document.createElement('p');
      error.className = 'private-view-error';
      error.textContent = 'unable to verify — please try again';
      privateView.replaceChildren(error);
    } finally { if (sequence === requestSequence) privateView.removeAttribute('aria-busy'); }
  }
  document.querySelector('#open-data-room')?.addEventListener('click', () => { openChapter('data-room'); void loadPrivateView(); });
  privateView?.addEventListener('submit', event => { event.preventDefault(); void loadPrivateView(event.target); });

  const motion = document.querySelector('#motion');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = reduced.matches;
  function syncMotion() {
    document.body.classList.toggle('motion-paused', paused);
    document.body.classList.toggle('page-hidden', document.hidden);
    motion?.setAttribute('aria-pressed', String(paused));
    motion?.setAttribute('aria-label', paused ? 'Play' : 'Pause');
    document.dispatchEvent(new CustomEvent('um:rain-motion', {detail:{paused}}));
  }
  motion?.addEventListener('click', () => { paused = !paused; syncMotion(); });
  reduced.addEventListener('change', () => { paused = reduced.matches; syncMotion(); });
  document.addEventListener('visibilitychange', syncMotion);
  syncMotion(); updateFullscreen(); restoreRoute();
})();
