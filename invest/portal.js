(() => {
  'use strict';
  const entrance = document.querySelector('.entrance');
  const menu = document.querySelector('#menu');
  const menuToggle = document.querySelector('#menu-toggle');
  const chapters = new Map();
  let opener = null;
  let active = null;
  // Native modal behaviour preserves keyboard focus, Escape and background isolation.
  if (typeof HTMLDialogElement !== 'undefined') {
    document.querySelectorAll('section.chapter').forEach(section => {
      const dialog = document.createElement('dialog');
      [...section.attributes].forEach(a => dialog.setAttribute(a.name, a.value));
      dialog.append(...section.childNodes);
      section.replaceWith(dialog);
      chapters.set(dialog.id, dialog);
      dialog.addEventListener('cancel', event => { event.preventDefault(); closeChapter(); });
    });
  }
  function setMenu(open) {
    menu.hidden = !open;
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  }
  menuToggle.addEventListener('click', () => setMenu(menu.hidden));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !menu.hidden) { setMenu(false); menuToggle.focus(); }
  });
  document.addEventListener('click', event => {
    if (!menu.hidden && !menu.contains(event.target) && !menuToggle.contains(event.target)) setMenu(false);
    const control = event.target.closest('[data-close], [data-open], a[href^="#"]');
    if (!control) return;
    if (control.hasAttribute('data-close')) { closeChapter(); return; }
    const id = control.dataset.open || control.getAttribute('href')?.slice(1);
    if (!chapters.has(id)) return;
    event.preventDefault();
    if (control.dataset.pathway) selectPathway(control.dataset.pathway);
    if (!active) opener = control;
    if (location.hash !== '#' + id) history.pushState({ investorChapter: id }, '', '#' + id);
    renderChapter(id);
  });
  function renderChapter(id) {
    setMenu(false);
    if (active && active !== chapters.get(id)) active.close();
    active = chapters.get(id) || null;
    document.body.style.overflow = active ? 'hidden' : '';
    if (active) {
      if (!active.open) active.showModal();
      active.scrollTop = 0;
      active.querySelector('h2')?.focus({ preventScroll: true });
    }
  }
  function closeChapter() {
    if (!active) return;
    active.close(); active = null;
    document.body.style.overflow = '';
    history.replaceState(null, '', location.pathname + location.search);
    (opener?.isConnected && !opener.closest('dialog') ? opener : document.querySelector('.destinations a'))?.focus({ preventScroll: true });
  }
  window.addEventListener('popstate', () => renderChapter(location.hash.slice(1)));
  window.addEventListener('hashchange', () => renderChapter(location.hash.slice(1)));
  renderChapter(location.hash.slice(1));

  const pathwayCopy = {
    government: 'Discuss grant assessment, research sponsorship and eligibility.',
    impact: 'Discuss scientific philanthropy, research milestones and anticipated public benefit.',
    capital: 'Discuss strategic participation, the technology roadmap and investment due diligence.'
  };
  function selectPathway(pathway) {
    if (!Object.hasOwn(pathwayCopy, pathway)) return;
    document.querySelector(`input[name="pathway"][value="${pathway}"]`).checked = true;
    document.querySelector('#pathway-description').textContent = pathwayCopy[pathway];
    const name = pathway[0].toUpperCase() + pathway.slice(1);
    const subject = `Universal Mind — ${name} participation`;
    const body = `Hi Ben,\n\nI am interested in the ${name.toLowerCase()} pathway and access to relevant due diligence materials.\n\nName:\nOrganisation:\nArea of interest:\n\nThank you.`;
    document.querySelector('#request-access').href = `mailto:bk@universalmind.tv?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }
  document.querySelectorAll('input[name="pathway"]').forEach(input => input.addEventListener('change', () => selectPathway(input.value)));
  selectPathway('government');

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const motionToggle = document.querySelector('#motion-toggle');
  const canvas = document.querySelector('#rain');
  const ctx = canvas.getContext('2d');
  let paused = reducedMotion.matches;
  let timer = null;
  let columns = [];
  let width = 0, height = 0;
  let seed = 613;
  const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  function draw(advance) {
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);
    ctx.font = '12px monospace';
    columns.forEach((column, index) => {
      const count = 24;
      for (let j = 0; j < count; j++) {
        const y = column.y - j * 16;
        if (y < -16 || y > height + 16) continue;
        ctx.fillStyle = `rgba(215,215,210,${(1 - j / count) * column.alpha})`;
        ctx.fillText(column.chars[j], index * 23 + 6, y);
      }
      if (advance) column.y = column.y > height + 420 ? -20 : column.y + column.speed;
    });
  }
  function resize() {
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    width = rect.width; height = rect.height;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.ceil(width * dpr); canvas.height = Math.ceil(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    seed = 613;
    columns = Array.from({ length: Math.ceil(width / 23) }, () => ({ y: random() * (height + 350), speed: .5 + random() * 1.4, alpha: .15 + random() * .55, chars: Array.from({ length: 24 }, () => '01ACGT'[Math.floor(random() * 6)]) }));
    draw(false);
  }
  function syncMotion() {
    clearInterval(timer); timer = null;
    document.body.classList.toggle('motion-paused', paused);
    document.body.classList.toggle('page-hidden', document.hidden);
    document.body.classList.toggle('reduced-motion', reducedMotion.matches);
    motionToggle.hidden = reducedMotion.matches;
    motionToggle.setAttribute('aria-pressed', String(paused));
    motionToggle.querySelector('span').textContent = paused ? 'Resume motion' : 'Pause motion';
    if (!paused && !document.hidden && !reducedMotion.matches && ctx) timer = setInterval(() => draw(true), 80);
  }
  motionToggle.addEventListener('click', () => { paused = !paused; syncMotion(); });
  reducedMotion.addEventListener('change', () => { paused = reducedMotion.matches; resize(); syncMotion(); });
  document.addEventListener('visibilitychange', syncMotion);
  window.addEventListener('pagehide', () => clearInterval(timer));
  new ResizeObserver(resize).observe(entrance);
  resize(); syncMotion();
})();
