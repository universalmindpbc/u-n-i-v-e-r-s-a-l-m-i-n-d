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
  // Update the header flower on the page timeline instead of a compositor-only
  // CSS animation, retaining its angle when Safari changes fullscreen layers.
  const brandFlowers = [...document.querySelectorAll('.brand-flower')];
  let flowerFrame = 0, flowerTime = null, flowerAngle = 0;
  function stopFlowerMotion() {
    cancelAnimationFrame(flowerFrame);
    flowerFrame = 0;
    flowerTime = null;
  }
  function drawFlower(time) {
    if (flowerTime !== null) flowerAngle = (flowerAngle + (time - flowerTime) * .12) % 360;
    flowerTime = time;
    brandFlowers.forEach(flower => { flower.style.transform = `rotate(${flowerAngle}deg)`; });
    flowerFrame = requestAnimationFrame(drawFlower);
  }
  function syncFlowerMotion() {
    if (!brandFlowers.length) return;
    if (reducedMotion.matches || document.hidden || experience.hidden) {
      stopFlowerMotion();
      if (reducedMotion.matches) {
        flowerAngle = 0;
        brandFlowers.forEach(flower => { flower.style.transform = 'rotate(0deg)'; });
      }
    } else if (!flowerFrame) flowerFrame = requestAnimationFrame(drawFlower);
  }
  function resumeFlowerMotion() {
    stopFlowerMotion();
    syncFlowerMotion();
  }
  reducedMotion.addEventListener('change', syncFlowerMotion);
  document.addEventListener('visibilitychange', syncFlowerMotion);
  window.addEventListener('pagehide', stopFlowerMotion);
  window.addEventListener('pageshow', resumeFlowerMotion);
  document.addEventListener('fullscreenchange', resumeFlowerMotion);
  document.addEventListener('webkitfullscreenchange', resumeFlowerMotion);

  let route = 'splash';
  let accessView = 'request';
  const isFullscreen = () => Boolean(document.fullscreenElement || document.webkitFullscreenElement);
  // Safari's contact AutoFill popover can dismiss DOM fullscreen. In that mode
  // only, use native one-line textareas: no contact popover, same labels, values,
  // validation and POST fields. Restore the original inputs and AutoFill on exit.
  const desktopSafari = /Macintosh/.test(navigator.userAgent) &&
    /Version\/[\d.]+.*Safari\//.test(navigator.userAgent) && navigator.maxTouchPoints < 2;
  const fullscreenFields = desktopSafari ? [...document.querySelectorAll('#access .field input')].map(input => {
    const editor = document.createElement('textarea');
    for (const {name, value} of input.attributes) {
      if (!['type', 'autocomplete'].includes(name)) editor.setAttribute(name, value);
    }
    editor.classList.add('fullscreen-field');
    editor.rows = 1;
    editor.wrap = 'off';
    editor.autocomplete = 'off';
    editor.setAttribute('aria-multiline', 'false');
    editor.spellcheck = false;
    if (input.type === 'email') {
      editor.inputMode = 'email';
      editor.autocapitalize = 'none';
    }
    const syncValue = () => {
      const start = editor.selectionStart, end = editor.selectionEnd;
      input.value = editor.value.replace(/[\r\n]/g, '');
      if (editor.value !== input.value) {
        editor.value = input.value;
        editor.setSelectionRange(Math.min(start, editor.value.length), Math.min(end, editor.value.length));
      }
      editor.setCustomValidity(input.validity.valid ? '' : input.validationMessage);
    };
    editor.addEventListener('input', event => { if (!event.isComposing) syncValue(); });
    editor.addEventListener('compositionend', syncValue);
    editor.addEventListener('keydown', event => {
      if (event.key === 'Enter' && !event.isComposing) {
        event.preventDefault();
        syncValue();
        editor.form?.requestSubmit();
      }
    });
    return {input, editor, syncValue};
  }) : [];
  function syncFullscreenFields() {
    const active = isFullscreen();
    for (const {input, editor, syncValue} of fullscreenFields) {
      const from = active ? input : editor, to = active ? editor : input;
      if (!from.isConnected) continue;
      const focused = document.activeElement === from;
      const start = from.selectionStart, end = from.selectionEnd;
      if (active) { editor.value = input.value; syncValue(); }
      else syncValue();
      from.replaceWith(to);
      if (focused) {
        to.focus({preventScroll: true});
        if (start !== null && to.type !== 'email') to.setSelectionRange(start, end);
      }
    }
  }
  function updateFullscreen() {
    syncFullscreenFields();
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
    if (next === 'access') {
      document.querySelector('.room-contents')?.removeAttribute('open');
      setAccessView(new URLSearchParams(search).get('view'));
    }
    if (focus && next !== 'splash') title?.focus({preventScroll:true});
    if (next === 'company' && new URLSearchParams(search).get('view') === 'universal-light') {
      const light = document.getElementById('universal-light');
      light.open = true;
      requestAnimationFrame(() => {
        if (route !== 'company') return;
        // Reserve space for the fixed navigation controls on short screens.
        if (light.getBoundingClientRect().bottom > content.getBoundingClientRect().bottom - 72) {
          const target = light.offsetHeight > content.clientHeight - 156 ? light.querySelector('.crimson-news') : light;
          target.scrollIntoView({block:'center'});
        }
      });
    }
    updateFullscreen();
    syncFlowerMotion();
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

  // Send access requests in place, retaining the active route and fullscreen state.
  const requestForm = document.querySelector('#request-form');
  let requestPending = false;
  requestForm?.addEventListener('submit', async event => {
    event.preventDefault();
    if (requestPending || !requestForm.reportValidity()) return;
    const status = requestForm.querySelector('[role="status"]');
    const submit = requestForm.querySelector('[type="submit"]');
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);
    const fallback = 'Unable to send your request. Please try again or email bk@universalmind.tv.';
    requestPending = true;
    submit.disabled = true;
    requestForm.setAttribute('aria-busy', 'true');
    status.textContent = 'Sending your request…';
    try {
      const tokenResponse = await fetch('request.php', {
        credentials: 'same-origin', cache: 'no-store', signal: controller.signal,
        headers: {'Accept': 'application/json'}
      });
      const token = await tokenResponse.json();
      if (!tokenResponse.ok || typeof token.csrf !== 'string') throw new Error(fallback);
      const fields = Object.fromEntries(new FormData(requestForm));
      const response = await fetch('request.php', {
        method: 'POST', credentials: 'same-origin', cache: 'no-store', signal: controller.signal,
        headers: {'Accept': 'application/json', 'Content-Type': 'application/json'},
        body: JSON.stringify({...fields, csrf: token.csrf})
      });
      const result = await response.json();
      if (!response.ok || result.ok !== true) {
        status.textContent = typeof result.message === 'string' ? result.message : fallback;
        return;
      }
      if (typeof result.reference !== 'string' || !/^UM-[A-F0-9]{10}$/.test(result.reference)) throw new Error(fallback);
      status.textContent = `Your request has been received. We will respond by email. Reference: ${result.reference}.`;
    } catch (_) {
      status.textContent = fallback;
    } finally {
      clearTimeout(timeout);
      requestPending = false;
      submit.disabled = false;
      requestForm.removeAttribute('aria-busy');
    }
  });

  // Approved-email entry remains within the public document and its fullscreen session.
  const emailForm = document.querySelector('#email-signin-form');
  const roomReady = document.querySelector('#room-ready');
  const privateRoom = document.querySelector('#private-room');
  const privateFrame = document.querySelector('#private-room-frame');
  let roomAuthenticated = false, roomOpener = null, roomFullscreenElement = null;
  function setRoomAccess(active) {
    const changed = active !== roomAuthenticated;
    roomAuthenticated = active;
    if (changed) window.dispatchEvent(new Event('investor:access-changed'));
    emailForm.hidden = active;
    roomReady.hidden = !active;
  }
  async function roomRequest(fields) {
    // Finish the initial session check before a sign-in can rotate its cookie.
    await roomSessionReady;
    const tokenResponse = await fetch('room.php?action=csrf', {credentials:'same-origin', cache:'no-store'});
    if (!tokenResponse.ok) throw new Error('Access is temporarily unavailable. Please try again.');
    const token = await tokenResponse.json();
    const response = await fetch('room.php', {method:'POST', credentials:'same-origin', cache:'no-store', headers:{'Content-Type':'application/json', 'Accept':'application/json'}, body:JSON.stringify({...fields, csrf:token.csrf})});
    const result = await response.json();
    if (!response.ok || result.ok !== true) throw new Error(result.message || 'Unable to continue. Please try again.');
    return result;
  }
  function openPrivateRoom() {
    if (!roomAuthenticated || privateRoom.open) return;
    roomOpener = document.activeElement;
    privateFrame.src = 'room.php';
    roomFullscreenElement = document.fullscreenElement || document.webkitFullscreenElement || null;
    privateRoom.showModal();
    privateFrame.focus();
  }
  function closePrivateRoom() {
    if (privateRoom.open) privateRoom.close();
  }
  // Escape belongs to the browser's fullscreen exit, not room navigation.
  // Return to Investor Access through the room's existing brand link.
  privateRoom.addEventListener('cancel', event => event.preventDefault());
  privateRoom.addEventListener('close', () => {
    // Fullscreen layer repair reopens the same dialog before this queued event.
    if (privateRoom.open) return;
    privateFrame.removeAttribute('src');
    (roomOpener?.isConnected && !roomOpener.closest('[hidden]') ? roomOpener : document.querySelector('#sign-in-tab'))?.focus({preventScroll:true});
  });
  function syncRoomFullscreen() {
    if (!privateRoom.open) return;
    const active = document.fullscreenElement || document.webkitFullscreenElement || null;
    if (active !== roomFullscreenElement) {
      roomFullscreenElement = active;
      // The fullscreen root is added above an already-open modal in the top
      // layer. Raise this dialog again without removing or reloading its iframe.
      const focused = document.activeElement;
      privateRoom.close();
      privateRoom.showModal();
      if (privateRoom.contains(focused)) focused.focus({preventScroll:true});
    }
    privateFrame.contentWindow?.postMessage({type:'um:room:fullscreen'}, location.origin);
  }
  privateFrame.addEventListener('load', syncRoomFullscreen);
  document.addEventListener('fullscreenchange', syncRoomFullscreen);
  document.addEventListener('webkitfullscreenchange', syncRoomFullscreen);
  window.addEventListener('message', event => {
    if (event.origin !== location.origin || event.source !== privateFrame.contentWindow) return;
    if (event.data?.type === 'um:room:close') closePrivateRoom();
    if (event.data?.type === 'um:room:signed-out' || event.data?.type === 'um:room:expired') {
      setRoomAccess(false); closePrivateRoom();
      emailForm.querySelector('[role="status"]').textContent = event.data.type === 'um:room:expired' ? 'Your session has ended. Enter your approved email to continue.' : '';
    }
  });
  document.querySelector('[data-open-room]')?.addEventListener('click', openPrivateRoom);
  document.querySelector('[data-room-signout]')?.addEventListener('click', async event => {
    const button = event.currentTarget; button.disabled = true;
    try { await roomRequest({action:'logout'}); setRoomAccess(false); }
    catch (error) { roomReady.querySelector('[role="status"]').textContent = error.message; }
    finally { button.disabled = false; }
  });
  emailForm?.addEventListener('submit', async event => {
    event.preventDefault();
    const status = emailForm.querySelector('[role="status"]'), button = emailForm.querySelector('button[type="submit"]');
    if (!emailForm.reportValidity() || button.disabled) return;
    button.disabled = true; emailForm.setAttribute('aria-busy', 'true'); status.textContent = 'Opening private access…';
    try {
      await roomRequest({action:'email', email:emailForm.elements.email.value});
      status.textContent = ''; setRoomAccess(true); openPrivateRoom();
    } catch (error) { status.textContent = error.message; }
    finally { button.disabled = false; emailForm.removeAttribute('aria-busy'); }
  });
  const roomSessionReady = window.investorSessionReady = fetch('room.php?action=session', {credentials:'same-origin', cache:'no-store'})
    .then(response => response.ok ? response.json() : null)
    .then(session => { if (session?.authenticated && !emailForm.hasAttribute('aria-busy')) setRoomAccess(true); })
    .catch(() => {});

  document.querySelector('[data-global-discover]')?.addEventListener('click', () => {
    const section = document.querySelector('#global-participation');
    if (!section || !content) return;
    const top = content.scrollTop + section.getBoundingClientRect().top - content.getBoundingClientRect().top;
    document.querySelector('#global-participation-title')?.focus({preventScroll:true});
    content.scrollTo({top, behavior:reducedMotion.matches ? 'instant' : 'smooth'});
  });

  // Read each chapter in either direction, then move to its neighbour.
  const scrollNavigation = document.createElement('div');
  scrollNavigation.className = 'portal-scroll-navigation';
  scrollNavigation.setAttribute('role', 'group');
  scrollNavigation.setAttribute('aria-label', 'Page navigation');
  const scrollControls = [-1, 1].map(direction => {
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'portal-scroll-control';
    button.dataset.direction = direction < 0 ? 'up' : 'down';
    button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 9 7 7 7-7"/></svg>';
    button.addEventListener('click', () => moveThroughPages(direction));
    scrollNavigation.append(button);
    return button;
  });
  experience.append(scrollNavigation); document.body.classList.add('has-scroll-navigation');
  let scrollFrame = 0;
  const routeOrder = ['home', 'company', 'science', 'opportunity', 'access'];
  const navigationBlocked = () => route === 'splash' ||
    Boolean(document.querySelector('dialog[open]')) || masthead.classList.contains('menu-open');
  const canRead = direction => direction < 0 ? content.scrollTop > 3 :
    content.scrollTop + content.clientHeight < content.scrollHeight - 3;
  const neighbour = direction => routeOrder[routeOrder.indexOf(route) + direction];
  function changeChapter(direction) {
    const next = neighbour(direction);
    if (!next) return;
    go('#' + next);
    if (direction < 0) content.scrollTop = content.scrollHeight;
    queueScrollControl();
  }
  function moveThroughPages(direction) {
    if (navigationBlocked()) return;
    if (canRead(direction)) content.scrollBy({top:direction * content.clientHeight * .75,
      behavior:reducedMotion.matches ? 'instant' : 'smooth'});
    else changeChapter(direction);
    queueScrollControl();
  }
  function updateScrollControl() {
    scrollFrame = 0;
    const hidden = navigationBlocked();
    if (scrollNavigation.hidden !== hidden) scrollNavigation.hidden = hidden;
    scrollControls.forEach((button, index) => {
      const direction = index === 0 ? -1 : 1, next = neighbour(direction);
      const reading = canRead(direction), unavailable = !reading && !next;
      if (button.hidden !== unavailable) button.hidden = unavailable;
      const label = reading ? (direction < 0 ? 'Scroll up' : 'Scroll for more') :
        next === 'home' ? 'Back to the brand film' :
        (direction < 0 ? 'Previous: ' : 'Next: ') + (pages.get(next)?.querySelector('h1')?.textContent || '');
      button.setAttribute('aria-label', label); button.title = label;
    });
  }
  function queueScrollControl() { if (!scrollFrame) scrollFrame = requestAnimationFrame(updateScrollControl); }
  const gestureControl = target => target.closest('input,textarea,select,button,a,summary,[role="slider"],[role="tab"],[role="button"],[contenteditable]');
  function nestedReading(target, direction) {
    for (let node = target; node && node !== content && node !== experience; node = node.parentElement) {
      if (!/(auto|scroll)/.test(getComputedStyle(node).overflowY)) continue;
      if (direction < 0 ? node.scrollTop > 3 : node.scrollTop + node.clientHeight < node.scrollHeight - 3) return true;
    }
    return false;
  }
  // One wheel/trackpad gesture advances at most one chapter. A gesture that
  // starts inside a long page finishes reading before a fresh gesture advances.
  let lastWheel = 0, wheelDirection = 0, wheelDistance = 0, wheelUsed = false, wheelAtEdge = false;
  experience.addEventListener('wheel', event => {
    if (navigationBlocked() || event.ctrlKey || event.metaKey || event.target.closest('input,textarea,select,[role="slider"],[contenteditable]') ||
        Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
    const direction = Math.sign(event.deltaY), now = performance.now();
    if (!direction) return;
    const distance = Math.abs(event.deltaY) * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? content.clientHeight : 1);
    if (now - lastWheel > 220 || direction !== wheelDirection) {
      wheelDistance = 0; wheelUsed = false; wheelAtEdge = !canRead(direction);
    }
    lastWheel = now; wheelDirection = direction;
    if (nestedReading(event.target, direction)) { wheelAtEdge = false; return; }
    event.preventDefault();
    if (wheelUsed) return;
    if (canRead(direction)) {
      content.scrollTop += direction * distance;
      wheelAtEdge = false;
      return;
    }
    if (!wheelAtEdge) return;
    wheelDistance += distance;
    if (wheelDistance >= 56 && neighbour(direction)) {
      wheelUsed = true;
      changeChapter(direction);
    }
  }, {passive:false});
  let touch = null;
  experience.addEventListener('touchstart', event => {
    if (navigationBlocked() || event.touches.length !== 1 || event.target.closest('input,textarea,select,[role="slider"],[contenteditable]')) { touch = null; return; }
    const point = event.touches[0];
    touch = {x:point.clientX, y:point.clientY, route, top:!canRead(-1), bottom:!canRead(1), target:event.target};
  }, {passive:true});
  experience.addEventListener('touchmove', event => {
    if (!touch || event.touches.length !== 1) { touch = null; return; }
    const point = event.touches[0], dy = touch.y - point.clientY, dx = touch.x - point.clientX;
    if (Math.abs(dy) > 16 && Math.abs(dy) > Math.abs(dx) * 1.5 &&
        (dy > 0 ? touch.bottom : touch.top) && !nestedReading(touch.target, Math.sign(dy)) && event.cancelable) event.preventDefault();
  }, {passive:false});
  experience.addEventListener('touchend', event => {
    const start = touch; touch = null;
    if (!start || navigationBlocked() || start.route !== route || event.changedTouches.length !== 1) return;
    const point = event.changedTouches[0], dy = start.y - point.clientY, dx = start.x - point.clientX;
    const direction = Math.sign(dy);
    if (Math.abs(dy) > 64 && Math.abs(dy) > Math.abs(dx) * 1.5 &&
        (direction > 0 ? start.bottom : start.top) && !nestedReading(start.target, direction)) changeChapter(direction);
  }, {passive:true});
  experience.addEventListener('touchcancel', () => { touch = null; }, {passive:true});
  experience.addEventListener('keydown', event => {
    if (navigationBlocked() || event.altKey || event.ctrlKey || event.metaKey || gestureControl(event.target)) return;
    const direction = ['ArrowDown','PageDown'].includes(event.key) ? 1 : ['ArrowUp','PageUp'].includes(event.key) ? -1 : 0;
    if (!direction || event.repeat) return;
    event.preventDefault(); moveThroughPages(direction);
  });
  content.addEventListener('scroll', queueScrollControl, {passive:true});
  document.addEventListener('toggle', queueScrollControl, true);
  addEventListener('resize', queueScrollControl);
  const scrollChanges = new MutationObserver(queueScrollControl);
  scrollChanges.observe(experience, {subtree:true, attributes:true, attributeFilter:['hidden','open','class']});
  document.querySelectorAll('dialog').forEach(dialog => scrollChanges.observe(dialog, {attributes:true, attributeFilter:['open']}));
  const scrollSizes = new ResizeObserver(queueScrollControl);
  scrollSizes.observe(content); pages.forEach(page => scrollSizes.observe(page));
  updateFullscreen(); showRoute(location.hash, false); queueScrollControl();
})();
