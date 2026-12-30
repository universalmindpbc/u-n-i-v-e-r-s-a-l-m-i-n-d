"use strict";
(() => {
  const frames = {research: document.querySelector('#research-frame'), connect: document.querySelector('#connect-frame')};
  const initial = window.PortalRoutes.resolve();
  if (initial?.id === 'research') {
    const url = new URL(initial.href);
    document.documentElement.dataset.libraryQuery = url.search;
    document.documentElement.dataset.libraryHash = url.hash;
  }
  function navigate(area) {
    document.querySelectorAll('dialog[open]').forEach(dialog => dialog.close());
    document.dispatchEvent(new CustomEvent('atlas:navigate', {detail: area}));
  }
  function load(area, extra) {
    const frame = frames[area];
    if (!frame) return;
    frame.title=area==='connect'?'Connect your AI':'Universal Research';
    const url = new URL(area === 'connect' ? 'connect.html' : 'library.html', document.baseURI);
    if (area === 'research') {
      url.search = document.documentElement.dataset.libraryQuery || '';
      url.hash = document.documentElement.dataset.libraryHash || '';
    }
    if (extra) for (const [key, value] of Object.entries(extra)) if (value) url.searchParams.set(key, value);
    if (area === 'research') document.documentElement.dataset.libraryQuery = url.search;
    url.searchParams.set('embedded', '1');
    window.PortalRoutes.loadFrame(frame, url.href);
    frame.contentWindow?.UniversalResearchTheme?.reset();
  }
  document.addEventListener('atlas:area', event => load(event.detail));
  document.addEventListener('click', event => {
    const link = event.target.closest('[data-library],[data-connect]');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault(); event.stopImmediatePropagation();
    const area = link.hasAttribute('data-connect') ? 'connect' : 'research';
    if (area === 'research') {
      document.documentElement.dataset.libraryQuery = '';
      document.documentElement.dataset.libraryHash = '';
    }
    load(area, area === 'research' ? {collection: link.dataset.library || 'all', target: link.dataset.libraryGene || ''} : null);
    navigate(area);
  }, true);
  // Lab shares the existing fullscreen owner. Keep the frame mounted so returning
  // to a session preserves its timeline, but release capture whenever it is hidden.
  const experience=document.querySelector('#experience')
  const landing=document.querySelector('#landing')
  const labPath='/informatics/lab/'
  let lab,frame,loading,retry,timer,previous,channel
  function pending(){
    clearTimeout(timer)
    loading.hidden=false
    loading.textContent='Opening Crimson Lab…'
    retry.hidden=true
    timer=setTimeout(()=>{
      loading.textContent='Crimson Lab is taking longer to open.'
      retry.hidden=false
    },15000)
  }
  function ready(){
    if(frame.classList.contains('ready'))return
    loading.parentElement.hidden=true
    clearTimeout(timer)
    loading.hidden=retry.hidden=true
    frame.classList.add('ready')
    if(!lab.hidden)frame.focus()
  }
  function createLab(){
    lab=document.createElement('section')
    lab.id='crimson-view'
    lab.setAttribute('aria-label','Crimson Lab')
    lab.innerHTML='<div class="crimson-start"><span role="status"></span><button type="button" hidden>Retry</button><button type="button">Back to Informatics</button></div>'
    loading=lab.querySelector('[role=status]')
    retry=lab.querySelector('button')
    retry.onclick=loadLab
    retry.nextElementSibling.onclick=backFromLab
    experience.append(lab)
    loadLab()
  }
  function loadLab(){
    channel?.close()
    frame?.remove()
    pending()
    frame=document.createElement('iframe')
    frame.id='crimson-frame'
    frame.title='Crimson Lab'
    frame.allow="camera 'self'; bluetooth 'self'; fullscreen 'self'; cross-origin-isolated 'self'"
    frame.src=labPath+'?shell=1'
    // Communicate with the specific dashboard we loaded, even when its
    // camera isolation policy prevents direct access to the child document.
    frame.addEventListener('load',event=>{
      if(event.target!==frame)return
      channel?.close()
      const {port1,port2}=new MessageChannel()
      channel=port1
      port1.onmessage=({data})=>{
        if(channel!==port1)return
        if(data==='ready')return ready()
        if(!previous)return
        if(data==='home')return backFromLab()
        if(data?.type!=='navigate'||typeof data.href!=='string')return
        const route=window.PortalRoutes.resolve(data.href)
        if(route?.portal!=='informatics')return
        leaveLab()
        document.dispatchEvent(new CustomEvent('atlas:route',{detail:{route,mode:'push'}}))
      }
      frame.contentWindow.postMessage('crimson:connect',location.origin,[port2])
    })
    lab.append(frame)
  }
  function openLab(push,fromLanding=!landing.hidden){
    if(previous)return
    document.dispatchEvent(new Event('atlas:close-navigation'))
    const siblings=[...experience.children].filter(el=>el!==lab&&!el.inert)
    previous={title:document.title,fromLanding,siblings}
    experience.dataset.labOrigin=fromLanding?'landing':'chapter'
    siblings.forEach(el=>el.inert=true)
    experience.hidden=false
    landing.hidden=true
    document.body.classList.add('in-lab')
    document.title='Crimson Lab · Universal Informatics'
    if(push)history.pushState({portalRoute:labPath,crimson:true,fromLanding},'',labPath)
    if(!lab)createLab()
    lab.hidden=false
    if(frame.classList.contains('ready')){
      frame.focus()
      channel?.postMessage('resume')
    }else retry.nextElementSibling.focus({preventScroll:true})
  }
  function backFromLab(){
    if(previous)history.back()
  }
  function leaveLab(splash=false){
    if(!previous)return
    channel?.postMessage('leave')
    lab.hidden=true
    document.title=previous.title
    document.body.classList.remove('in-lab')
    delete experience.dataset.labOrigin
    previous.siblings.forEach(el=>el.inert=false)
    previous=null
    if(splash){
      experience.hidden=true
      landing.hidden=false
      landing.querySelector('a[href="/informatics/lab/"]')?.focus()
    }
  }
  // A late geometry selection belongs to the chapter underneath the Lab.
  document.addEventListener('atlas:record',event=>{
    if(previous)event.stopImmediatePropagation()
  },true)
  // Restore the overlay before the shared route handler runs on Back or Forward.
  window.addEventListener('popstate',event=>{
    if(location.pathname==='/informatics/' && event.state?.fromResultsLink){
      event.stopImmediatePropagation()
      if(previous)leaveLab()
      document.querySelector('#back').click()
      history.replaceState({...event.state,fromResultsLink:false},'',location.href)
    }else if(location.pathname===labPath&&event.state?.crimson){
      event.stopImmediatePropagation()
      openLab(false,event.state.fromLanding)
    }else if(previous){
      const splash=previous.fromLanding&&location.pathname==='/informatics/'
      leaveLab(splash)
      if(splash)event.stopImmediatePropagation()
    }
  },true)

  function followLink(event) {
    const link = event.target.closest('a[href]');
    if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.target === '_blank' || link.hasAttribute('download') || link.getAttribute('href').startsWith('#')) return;
    const target=new URL(link.href)
    if(link.matches('#landing .experiment-link') && location.pathname==='/informatics/'){
      history.replaceState({...history.state,fromResultsLink:true},'',location.href)
    }
    if(target.origin===location.origin&&target.pathname===labPath&&!target.hash&&!target.search){
      event.preventDefault()
      if(!previous)openLab(true)
      return
    }
    const route = window.PortalRoutes.resolve(link.href);
    if (route?.portal !== 'informatics') return;
    leaveLab();
    event.preventDefault(); event.stopImmediatePropagation();
    document.dispatchEvent(new CustomEvent('atlas:route', {detail: {route, mode: 'push'}}));
  }
  document.addEventListener('click', followLink, true);
  const known = () => [...document.querySelectorAll('#atlas-frame,#molecular-frame,#quantum-frame,#research-frame,#connect-frame')];
  window.addEventListener('message', event => {
    if (event.origin !== location.origin || !known().some(frame => frame.contentWindow === event.source)) return;
    const data = event.data;
    if (data?.type === 'informatics:connect') navigate('connect');
    else if (data?.type === 'informatics:library-navigate' && window.InformaticsNavigation.entries.some(entry => entry.id === data.area)) navigate(data.area);
    else if (data?.type === 'informatics:close-library') navigate('geometry');
    else if (data?.type === 'informatics:library-selection' && frames.research.contentWindow === event.source) {
      const route = window.PortalRoutes.resolve(data.href);
      if (route?.id !== 'research') return;
      const url = new URL(route.href);
      document.documentElement.dataset.libraryQuery = url.search;
      document.documentElement.dataset.libraryHash = url.hash;
      if (!previous && experience.dataset.area === 'research') window.PortalRoutes.commit(route.href, 'replace');
    }
  });
  // Cached Atlas data can finish startup before this deferred bridge runs.
  if(document.body.dataset.entered==='true')load(document.querySelector('#experience').dataset.area);
  for (const frame of known()) frame.addEventListener('load', () => {
    if (!frame.getAttribute('src')) return;
    const doc = frame.contentDocument;
    if (!doc) return;
    doc.addEventListener('pointerdown', () => document.dispatchEvent(new Event('atlas:close-navigation')));
    doc.addEventListener('click', followLink, true);
  });
})();
