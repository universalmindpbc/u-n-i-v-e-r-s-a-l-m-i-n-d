'use strict';
// Shared labels, order and destinations for every Universal Informatics menu.
(() => {
  // Shared destinations stay in the active Informatics experience.
  const destinations = [
    {id:'learning',label:'Learning Centre',url:'/informatics/research/learning/'},
    {id:'lab',label:'Lab',url:'/informatics/lab/'},
    {id:'results',label:'Experiments and Results',url:'/informatics/read/experiments/index.html'}
  ];
  const entries = Object.freeze(window.PortalRoutes.data.portals.find(p=>p.id==='informatics').entries.flatMap(item=>
    item.id==='research' ? [{...item,label:'Research Center'},...destinations] : [item]
  ).map(item=>Object.freeze({...item})));
  window.InformaticsNavigation = Object.freeze({entries});
  const entryURL=id=>new URL(entries.find(e=>e.id===id).url,location.origin).href;
  const atlasIDs = new Set(['geometry','transcription','molecular','quantum','sound','vision','language']);
  for (const menu of document.querySelectorAll('[data-global-menu]')) {
    const surface = menu.dataset.globalMenu;
    const trigger = menu.closest('header')?.querySelector('.inf-menu-trigger');
    if (trigger) {
      const details = trigger.closest('details');
      if (details) {
        document.addEventListener('pointerdown', event => { if (!details.contains(event.target)) details.open = false; });
        details.addEventListener('focusout', () => setTimeout(() => { if (!details.contains(document.activeElement)) details.open = false; }, 0));
        details.addEventListener('keydown', event => {
          if (event.key === 'Escape') { details.open = false; trigger.focus(); }
        });
      }
    }
    function link({id, label}) {
      const item = document.createElement('a');
      item.href = entryURL(id); item.setAttribute('role', 'menuitem'); item.tabIndex = surface === 'quantum' ? 0 : -1; item.textContent = label;
      if (surface === 'lab' || id === 'lab' || id === 'learning' || id === 'results') {
        if (surface === 'lab') {
          item.tabIndex = 0;
          if (id === 'lab') item.setAttribute('aria-current','page');
        } else if (surface !== 'main' && id !== 'lab') item.target='_top';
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
    }
    // Keep the route catalogue flat. Only the visible navigation groups Atlas pages.
    const group = document.createElement('div');
    group.className = 'atlas-group';
    group.setAttribute('role','none');
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'atlas-disclosure';
    toggle.setAttribute('role','menuitem');
    toggle.setAttribute('aria-haspopup','menu');
    toggle.setAttribute('aria-expanded','false');
    toggle.tabIndex = ['lab','quantum'].includes(surface) ? 0 : -1;
    toggle.textContent = 'Atlas';
    const sub = document.createElement('div');
    sub.setAttribute('role','menu');
    sub.id = 'atlas-topics-' + surface;
    sub.setAttribute('aria-label','Atlas');
    toggle.setAttribute('aria-controls',sub.id);
    sub.hidden = true;
    group.append(toggle,sub);
    const main = [];
    for (const entry of entries) {
      if (!atlasIDs.has(entry.id)) main.push(link(entry));
      else {
        if (!sub.childElementCount) main.push(group);
        sub.append(link({...entry,label:entry.label.replace(/ Atlas$/,'')}));
      }
    }
    menu.replaceChildren(...main);
    const details = trigger?.closest('details');
    const side = matchMedia('(min-width: 650px) and (min-height: 560px) and (hover:hover) and (pointer:fine)');
    let timer, pinned = false;
    function expand(open) {
      clearTimeout(timer);
      if (!open) pinned = false;
      sub.hidden = !open;
      toggle.setAttribute('aria-expanded',String(open));
    }
    function closeAfterExit() {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (!group.contains(document.activeElement) && !group.matches(':hover')) expand(false);
      },170);
    }
    group.addEventListener('pointerenter',event=>{
      if (side.matches && event.pointerType === 'mouse') expand(true);
    });
    group.addEventListener('pointerleave',event=>{
      if (side.matches && event.pointerType === 'mouse') closeAfterExit();
    });
    group.addEventListener('focusout',event=>{
      if (!group.contains(event.relatedTarget)) expand(false);
    });
    toggle.addEventListener('click',event=>{
      // The Lab also closes on link activation. This control stays inside its menu.
      event.stopPropagation();
      const open = sub.hidden || (side.matches && !pinned && event.detail > 0);
      expand(open);
      pinned = open;
      if (open && !event.detail) sub.firstElementChild.focus();
    });
    // Handle both levels here before the older single-level key handlers run.
    menu.addEventListener('keydown',event=>{
      const key = event.key, active = document.activeElement;
      const inside = sub.contains(active);
      let next;
      if (!sub.hidden && (key === 'Escape' || key === 'ArrowLeft')) {
        expand(false);
        next = toggle;
      } else if (active === toggle && (key === 'ArrowRight' || key === 'ArrowDown')) {
        expand(true);
        next = sub.firstElementChild;
      } else if (['Home','End','ArrowUp','ArrowDown'].includes(key)) {
        const list = inside ? [...sub.children] : main.map(el=>el===group ? toggle : el);
        const index = list.indexOf(active);
        if (index === -1) return;
        next = key === 'Home' ? list[0] : key === 'End' ? list.at(-1) :
          list[(index + (key === 'ArrowUp' ? -1 : 1) + list.length) % list.length];
        if (inside && key === 'ArrowUp' && !index) { expand(false); next = toggle; }
        if (inside && key === 'ArrowDown' && index === list.length-1) next = main[main.indexOf(group)+1];
      } else return;
      event.preventDefault();
      event.stopImmediatePropagation();
      next.focus();
    },true);
    function layout() {
      if (menu.hidden || (details && !details.open)) { expand(false); return; }
      const rect = menu.getBoundingClientRect();
      const available = Math.max(100, innerHeight - rect.top - 12);
      menu.style.maxHeight = available + 'px';
      menu.classList.toggle('atlas-side',side.matches && available > 400 && innerWidth - rect.right > 215);
    }
    new MutationObserver(layout).observe(details || menu,{attributes:true,attributeFilter:[details ? 'open' : 'hidden']});
    window.addEventListener('resize',layout);
    layout();
  }
})();
