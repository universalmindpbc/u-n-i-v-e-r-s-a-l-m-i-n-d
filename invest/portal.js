(() => {
  'use strict';
  // Language strings and 9-second rhythm match the existing /iam/tv wordmark.
  const wordmarks = [...document.querySelectorAll('[data-wordmark]')];
  const reducedMotion = matchMedia('(prefers-reduced-motion:reduce)');
  let wordmarkTimers = [];
  let languageIndex = 0;
  const clearWordmarkTimers = () => {
    wordmarkTimers.forEach(clearTimeout);
    wordmarkTimers = [];
  };
  const displayLanguage = index => {
    wordmarks.forEach(mark => [...mark.children].forEach((language, i) => {
      language.classList.toggle('is-visible', i === index);
    }));
  };
  const scheduleWordmark = (callback, delay) => wordmarkTimers.push(setTimeout(callback, delay));
  function cycleWordmark(first = false) {
    if (first) displayLanguage(languageIndex);
    else scheduleWordmark(() => displayLanguage(languageIndex), 1000);
    scheduleWordmark(() => displayLanguage(-1), 7600);
    scheduleWordmark(() => {
      clearWordmarkTimers();
      languageIndex = (languageIndex + 1) % 3;
      cycleWordmark();
    }, 9000);
  }
  function syncWordmark() {
    clearWordmarkTimers();
    languageIndex = 0;
    displayLanguage(0);
    if (wordmarks.length && !reducedMotion.matches && !document.hidden) cycleWordmark(true);
  }
  reducedMotion.addEventListener('change', syncWordmark);
  document.addEventListener('visibilitychange', syncWordmark);
  window.addEventListener('pagehide', clearWordmarkTimers);
  window.addEventListener('pageshow', syncWordmark);
  syncWordmark();

  const entry = document.querySelector('#entry');
  const experience = document.querySelector('#experience');
  const pages = new Map([...document.querySelectorAll('[data-page]')].map(page => [page.id, page]));
  const fullscreen = document.querySelector('#fullscreen');
  const content = document.querySelector('#content');
  const masthead = document.querySelector('.masthead');
  const navigation = document.querySelector('#primary-navigation');
  const menuToggle = document.querySelector('#menu-toggle');
  const compactMenu = matchMedia('(max-width:900px)');
  const privateView = document.querySelector('#private-view');
  const requestForm = document.querySelector('#request-form');
  let privateSequence = 0;
  let route = 'splash';
  let accessView = 'request';
  let requestPending = false;
  const isFullscreen = () => Boolean(document.fullscreenElement || document.webkitFullscreenElement);
  function updateFullscreen() {
    if (fullscreen) fullscreen.hidden = isFullscreen() || !(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
  }
  function requestFullscreen() {
    const enter = document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen;
    if (isFullscreen() || !enter) return;
    try { Promise.resolve(enter.call(document.documentElement, {navigationUI:'hide'})).then(updateFullscreen).catch(updateFullscreen); }
    catch (_) { updateFullscreen(); }
  }
  fullscreen?.addEventListener('click', requestFullscreen);
  document.addEventListener('fullscreenchange', updateFullscreen);
  document.addEventListener('webkitfullscreenchange', updateFullscreen);

  function closeMenu(restoreFocus = false) {
    masthead?.classList.remove('menu-open');
    menuToggle?.setAttribute('aria-expanded','false');
    menuToggle?.setAttribute('aria-label','Open navigation');
    if (restoreFocus) menuToggle?.focus();
  }
  menuToggle?.addEventListener('click', () => {
    if (masthead.classList.contains('menu-open')) return closeMenu(true);
    masthead.classList.add('menu-open');
    menuToggle.setAttribute('aria-expanded','true');
    menuToggle.setAttribute('aria-label','Close navigation');
    navigation.querySelector('a')?.focus();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && masthead?.classList.contains('menu-open')) { event.preventDefault(); closeMenu(true); }
  });
  for (const type of ['pointerdown','focusin']) document.addEventListener(type, event => {
    if (masthead?.classList.contains('menu-open') && !masthead.contains(event.target)) closeMenu();
  });
  compactMenu.addEventListener('change', () => closeMenu());

  function setAccessView(view, record = false, focus = false) {
    accessView = view === 'sign-in' ? 'sign-in' : 'request';
    document.querySelectorAll('[data-access-view]').forEach(tab => {
      const selected = tab.dataset.accessView === accessView;
      tab.setAttribute('aria-selected', String(selected)); tab.tabIndex = selected ? 0 : -1;
    });
    const requestPanel = document.querySelector('#request-panel');
    const signInPanel = document.querySelector('#sign-in-panel');
    if (requestPanel) requestPanel.hidden = accessView !== 'request';
    if (signInPanel) signInPanel.hidden = accessView !== 'sign-in';
    if (record) history.replaceState(null, '', accessView === 'sign-in' ? '#access?view=sign-in' : '#access');
    if (focus) document.querySelector(`[data-access-view="${accessView}"]`)?.focus();
    if (accessView === 'sign-in') void loadPrivateView();
  }
  function showRoute(hash, focus = true) {
    if (!experience) return;
    closeMenu();
    const [name, search = ''] = hash.replace(/^#/, '').split('?');
    const next = pages.has(name) ? name : name ? 'home' : 'splash';
    route = next;
    document.body.dataset.route = next;
    document.body.classList.toggle('entered', next !== 'splash');
    document.body.classList.toggle('is-experience-shell', next !== 'splash');
    document.dispatchEvent(new CustomEvent('um:rain-motion', {detail:{paused:next !== 'splash'}}));
    entry.hidden = next !== 'splash'; experience.hidden = next === 'splash';
    pages.forEach((page, id) => { page.hidden = id !== next; });
    document.querySelectorAll('.primary-nav a').forEach(link => {
      if (link.hash === '#' + next) link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current');
    });
    if (content) content.scrollTop = 0;
    const title = pages.get(next)?.querySelector('h1');
    document.title = next === 'home' || next === 'splash' ? 'Universal Mind — Invest in human potential.' : `${title?.textContent} — Universal Mind`;
    if (next === 'access') setAccessView(new URLSearchParams(search).get('view'));
    else privateSequence++;
    if (focus && next !== 'splash') title?.focus({preventScroll:true});
    updateFullscreen();
  }
  function go(hash) {
    if (location.hash !== hash) history.pushState(null,'',hash);
    showRoute(hash);
  }
  document.querySelector('#enter')?.addEventListener('click', () => {
    requestFullscreen();
    go('#home');
  });
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (link) { const hash = link.getAttribute('href'); if (pages.has(hash.slice(1).split('?')[0])) { event.preventDefault(); go(hash); } }
    const pathway = event.target.closest('[data-participate]');
    if (pathway) { go('#access'); const input = document.querySelector(`input[name="pathway"][value="${pathway.dataset.participate}"]`); if (input) input.checked = true; document.querySelector('#request-name')?.focus({preventScroll:true}); }
    const tab = event.target.closest('[data-access-view]');
    if (tab) setAccessView(tab.dataset.accessView, true);
  });
  document.querySelector('.access-tabs')?.addEventListener('keydown', event => {
    if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === 'Home' ? 'request' : event.key === 'End' ? 'sign-in' : accessView === 'request' ? 'sign-in' : 'request';
    setAccessView(next, true, true);
  });
  window.addEventListener('hashchange', () => showRoute(location.hash));

  async function loadPrivateView(form = null) {
    if (!privateView) return;
    const sequence = ++privateSequence;
    privateView.setAttribute('aria-busy','true');
    try {
      const response = await fetch('room.php', {method:form ? 'POST' : 'GET', credentials:'same-origin', cache:'no-store', ...(form ? {body:new FormData(form)} : {})});
      const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
      if (sequence !== privateSequence) return;
      const view = doc.querySelector('[data-private-view]');
      if (!view) throw new Error('Private access unavailable');
      privateView.replaceChildren(...[...view.childNodes].map(node => document.importNode(node, true)));
      if (form) privateView.querySelector('[role="alert"],h2,input[type="password"]')?.focus({preventScroll:true});
    } catch (_) {
      if (sequence !== privateSequence) return;
      const message = document.createElement('p'); message.className='private-view-error'; message.textContent='Unable to verify your invitation. Please try again.'; privateView.replaceChildren(message);
    } finally { if (sequence === privateSequence) privateView.removeAttribute('aria-busy'); }
  }
  privateView?.addEventListener('submit', event => { event.preventDefault(); void loadPrivateView(event.target); });

  requestForm?.addEventListener('submit', async event => {
    event.preventDefault();
    if (requestPending || !requestForm.reportValidity()) return;
    requestPending = true;
    const submit = document.querySelector('#request-submit');
    const status = document.querySelector('#request-status');
    const data = Object.fromEntries(new FormData(requestForm));
    submit.disabled = true; status.textContent = 'Sending your request…';
    try {
      const tokenResponse = await fetch('request.php', {credentials:'same-origin',cache:'no-store'});
      if (!tokenResponse.ok) throw new Error('Unable to prepare request');
      const {csrf} = await tokenResponse.json();
      const response = await fetch('request.php', {method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,csrf})});
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.message || 'Unable to send your request. Please try again.');
      requestForm.reset();
      status.textContent = `Your access request has been received. Reference: ${result.reference}.`;
      status.dataset.state = 'success';
    } catch (error) {
      status.textContent = error.message === 'Failed to fetch' ? 'Unable to send your request. Please try again or contact bk@universalmind.tv.' : error.message;
      status.dataset.state = 'error';
    } finally { requestPending = false; submit.disabled = false; }
  });

  updateFullscreen(); showRoute(location.hash, false);
})();
