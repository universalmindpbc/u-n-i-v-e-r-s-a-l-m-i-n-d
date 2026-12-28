'use strict';
// Shared labels, order and destinations for every Universal Informatics menu.
(() => {
  // Learning is an existing shell document. The lab needs a top-level camera context.
  const destinations = [
    {id:'learning',label:'Learning',url:'/informatics/research/learning/'},
    {id:'lab',label:'Lab',url:'/informatics/lab/'}
  ];
  const entries = Object.freeze(window.PortalRoutes.data.portals.find(p=>p.id==='informatics').entries.flatMap(item=>
    item.id==='research' ? [item,...destinations] : [item]
  ).map(item=>Object.freeze({...item})));
  window.InformaticsNavigation = Object.freeze({entries});
  const entryURL=id=>new URL(entries.find(e=>e.id===id).url,location.origin).href;
  for (const menu of document.querySelectorAll('[data-global-menu]')) {
    const surface = menu.dataset.globalMenu;
    const trigger = menu.closest('header')?.querySelector('.inf-menu-trigger');
    if (trigger) {
      const content = trigger.querySelector('#atlas-menu-toggle') || trigger;
      content.innerHTML = `<span class="inf-menu-label">Menu</span>
        <svg class="inf-chevron" aria-hidden="true" viewBox="0 0 20 20"><path d="m4 7 6 6 6-6"/></svg>
        <svg class="inf-bars" aria-hidden="true" viewBox="0 0 20 20"><path d="M2 5h16M2 10h16M2 15h16"/></svg>`;
      trigger.setAttribute('aria-label', 'Menu');
      const details = trigger.closest('details');
      if (details) {
        document.addEventListener('pointerdown', event => { if (!details.contains(event.target)) details.open = false; });
        details.addEventListener('focusout', () => setTimeout(() => { if (!details.contains(document.activeElement)) details.open = false; }, 0));
        details.addEventListener('keydown', event => {
          if (event.key === 'Escape') { details.open = false; trigger.focus(); }
        });
      }
    }
    menu.style.maxHeight='calc(100dvh - 100px)';
    menu.style.overflowY='auto';
    menu.replaceChildren(...entries.map(({id, label}) => {
      const item = document.createElement('a');
      item.href = entryURL(id); item.setAttribute('role', 'menuitem'); item.tabIndex = surface === 'quantum' ? 0 : -1; item.textContent = label;
      if (surface === 'lab' || id === 'lab' || id === 'learning') {
        if (surface === 'lab') {
          item.tabIndex = 0;
          if (id === 'lab') item.setAttribute('aria-current','page');
          else { item.target='_blank'; item.rel='noopener'; }
        } else if (id === 'lab' || surface !== 'main') item.target='_top';
        return item;
      }
      if (surface === 'main') {
        if (id === 'about') item.dataset.about = '';
        else if (id === 'transcription') item.dataset.area = id;
        else if (id === 'research') item.dataset.area = id;
        else if (id === 'connect') item.dataset.area = id;
        else item.dataset.area = id;
      } else {
        const url = new URL(entryURL(id));
        if (id === 'about') { item.dataset.globalAbout = ''; }
        else if (id === 'connect') item.dataset.globalConnect = '';
        else if (id !== 'research') { item.dataset.globalArea = id; }
        item.href = url.href;
        if ((surface === 'library' && id === 'research') || (surface === 'molecular' && id === 'molecular') || (surface === 'connect' && id === 'connect')) item.setAttribute('aria-current', 'page');
      }
      return item;
    }));
  }
})();
