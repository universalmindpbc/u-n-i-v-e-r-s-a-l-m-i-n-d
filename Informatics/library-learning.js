'use strict';
// Learning entries retain the current research collection and publication records.
(() => {
 const content=document.getElementById('reading-content');if(!content)return;
 const moduleURL='/informatics/research/learning/emdr/';
 const mantraURL='/informatics/research/learning/subaudible-mantra/';
 const musicURL='/informatics/research/learning/music/';
 const modules={
  frisson:{id:'frisson',url:'/informatics/research/learning/frisson/',title:'Universal Learning · Frisson',frameTitle:'Frisson: Can electronic music influence oxytocin pathways?',closeLabel:'Close Frisson learning module'},
  music:{id:'music',url:musicURL,title:'Universal Learning · Music',frameTitle:'Music · Brain, body and wellbeing',closeLabel:'Close music learning module'},
  emdr:{id:'emdr',url:moduleURL,title:'Universal Learning · EMDR',frameTitle:'EMDR · Movement, memory and recovery',closeLabel:'Close EMDR learning module'},
  mantra:{id:'mantra',url:mantraURL,title:'Universal Learning · Sub-audible mantra',frameTitle:'Sub-audible mantra · Language, mind and connection',closeLabel:'Close mantra learning module'}
 };
 let owner=window;
 try{if(parent!==window&&parent.document.querySelector('#experience'))owner=parent;}catch{}
 const host=owner.document;
 if(owner!==window&&!host.querySelector('[data-learning-lightbox-style]')){
  const style=host.createElement('link');style.rel='stylesheet';
  style.href='/informatics/library-learning.css?v=20261206-learning-entry-3';
  style.dataset.learningLightboxStyle='';host.head.append(style);
 }
 let dialog,frame,opener,activeModule;
 function closeLearning(){if(dialog?.open)dialog.close();}
 function openLearning(link){
  activeModule=Object.values(modules).find(module=>link.hasAttribute(`data-${module.id}-learning`));
  if(!activeModule)return;
  opener=link;
  if(!dialog){
   dialog=host.createElement('dialog');dialog.className='learning-lightbox';
   dialog.setAttribute('aria-labelledby','research-learning-title');
   dialog.innerHTML='<div class="learning-lightbox-bar"><h2 id="research-learning-title"></h2><button type="button" class="learning-lightbox-close" aria-label="Close EMDR learning module" autofocus><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div><iframe title="EMDR · Movement, memory and recovery" allow="autoplay"></iframe>';
   frame=dialog.querySelector('iframe');
   dialog.querySelector('.learning-lightbox-close').addEventListener('click',closeLearning);
   dialog.addEventListener('cancel',event=>{event.preventDefault();closeLearning();});
   dialog.addEventListener('click',event=>{
    if(event.target!==dialog)return;
    const rect=dialog.getBoundingClientRect();
    if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)closeLearning();
   });
   dialog.addEventListener('close',()=>{
    frame.contentDocument?.querySelectorAll('video,audio').forEach(media=>media.pause());
    frame.removeAttribute('src');
    owner.requestAnimationFrame(()=>{
     const target=opener?.isConnected?opener:content.querySelector(`[data-${activeModule.id}-learning]`);
     if(!dialog.open&&target&&(!host.querySelector('#experience')||host.querySelector('#experience').dataset.area==='research'))target.focus({preventScroll:true});
    });
   });
   frame.addEventListener('load',()=>{
    if(!frame.hasAttribute('src'))return;
    frame.contentDocument?.addEventListener('keydown',event=>{
     if(event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();closeLearning();}
    },true);
   });
   owner.addEventListener('message',event=>{
    if(event.origin===location.origin&&event.source===frame.contentWindow&&event.data?.type==='informatics:library-background'&&['white','black','video'].includes(event.data.mode))dialog.dataset.readingBackground=event.data.mode;
   });
   host.addEventListener('atlas:route',closeLearning);
   host.addEventListener('atlas:area',closeLearning);
  }
  (host.fullscreenElement||host.querySelector('#experience')||host.body).append(dialog);
  dialog.id=activeModule.id+'-learning-dialog';
  dialog.querySelector('.learning-lightbox-bar h2').textContent=activeModule.title;
  dialog.querySelector('.learning-lightbox-close').setAttribute('aria-label',activeModule.closeLabel);
  frame.title=activeModule.frameTitle;
  frame.src=activeModule.url+'?embedded=1';dialog.showModal();
 }
 const learningSelector=Object.keys(modules).map(id=>`[data-${id}-learning]`).join(',');
 document.addEventListener('click',event=>{
  const link=event.target.closest(learningSelector);
  if(!link||event.defaultPrevented||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  event.preventDefault();event.stopImmediatePropagation();openLearning(link);
 },true);
 window.addEventListener('pagehide',()=>{closeLearning();dialog?.remove();});
 function attach(){
  const contents=content.querySelector('.edition-intro');
  const soundOpening=contents||content.querySelector('.chapter-opening');
  const context=window.UniversalResearchContext?.();
  if(soundOpening&&context?.collection==='sound'&&document.querySelector('[data-collection="sound"][aria-pressed="true"]')&&!content.querySelector('[data-music-learning],[data-frisson-learning]')){
   const isFrisson=!contents&&context.chapter===9;
   const lesson=isFrisson?modules.frisson:modules.music;
   const card=document.createElement('a');
   card.href=lesson.url;
   card.className=`research-learning-card ${lesson.id}-learning-card`;
   card.setAttribute(`data-${lesson.id}-learning`,'');
   card.setAttribute('aria-haspopup','dialog');
   const art=isFrisson
    ? '<svg class="frisson-entry-graph" viewBox="88 0 424 350"><defs><linearGradient id="frisson-entry-line"><stop stop-color="#51dccb"/><stop offset=".5" stop-color="#ff88ab"/><stop offset="1" stop-color="#ba9aff"/></linearGradient></defs><g fill="none" stroke="url(#frisson-entry-line)" stroke-width="3"><path d="M300 34 136 304H464Z M300 34V215L136 304 M300 215 464 304"/><path d="M300 139 366 177V253L300 291 234 253V177Z"/><path d="M136 304 300 139 464 304 234 177 300 34 366 177 136 304" opacity=".55"/></g><circle cx="300" cy="34" r="7" fill="#ff88ab"/><circle cx="464" cy="304" r="7" fill="#ba9aff"/><circle cx="136" cy="304" r="7" fill="#51dccb"/><circle cx="300" cy="215" r="9" fill="#ffcf67"/></svg>'
    : '<svg viewBox="0 0 500 420" class="music-entry-graph"><path d="M20 210h35l20-30 20 70 20-140 20 190 20-240 20 285 20-200 20 120 20-70 20 15 20-50 20 130 20-190 20 250 20-200 20 95 20-40h55"/></svg>';
   card.innerHTML=`<span class="learning-card-art" aria-hidden="true">${art}</span>
    <span class="learning-card-copy">
     <span class="eyebrow">Universal Learning / ${isFrisson?'Frisson*':'Music'}</span>
     <strong>${isFrisson?'Can electronic music influence oxytocin pathways?':'How music affects us.'}</strong>
     <span>${isFrisson?'* Frisson means musical chills, sometimes felt as goosebumps.':'Explore the brain, body, human needs and research.'}</span>
     <span class="learning-card-link">Explore ${isFrisson?'Frisson':'music'} <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg></span>
    </span>`;
   // Direct links scroll to .chapter-opening. Keep the Frisson lesson in that opening.
   if(isFrisson)soundOpening.prepend(card);
   else soundOpening.before(card);
  }
  if(contents&&document.querySelector('[data-collection="vision"][aria-pressed="true"]')&&window.UniversalResearchContext?.().collection==='vision'&&!content.querySelector('[data-emdr-learning]')){
   const card=document.createElement('a');card.href=moduleURL;
   card.className='research-learning-card vision-learning-card';card.dataset.emdrLearning='';
   card.setAttribute('aria-haspopup','dialog');
   card.innerHTML=`<span class="learning-card-art" aria-hidden="true"><svg class="vision-art" viewBox="0 0 720 660" aria-hidden="true"><circle class="vision-circle" cx="360" cy="330" r="240" pathLength="1" fill="none" stroke="#5ca8ff" stroke-width=".8"/><path class="vision-triangle-a" d="M360.0000,90.0000 L567.8461,450.0000 L152.1539,450.0000 Z" pathLength="1" fill="none" stroke="#ff84c5" stroke-width="1.6"/><path class="vision-triangle-b" d="M360.0000,570.0000 L152.1539,210.0000 L567.8461,210.0000 Z" pathLength="1" fill="none" stroke="#e2e8ec" stroke-width="1.6"/><path class="vision-hexagon vision-outer-hexagon" d="M360,90 L567.8461,210 L567.8461,450 L360,570 L152.1539,450 L152.1539,210 Z" pathLength="1" fill="none" stroke="#62d998" stroke-width="1.4"/><path class="vision-hexagon" d="M429.2820,210.0000 L498.5641,330.0000 L429.2820,450.0000 L290.7180,450.0000 L221.4359,330.0000 L290.7180,210.0000 Z" pathLength="1" fill="#62d998" fill-opacity=".09" stroke="#62d998" stroke-width="2"/></svg></span><span class="learning-card-copy"><span class="eyebrow">Universal Learning / 003</span><strong>EMDR. Movement, memory &amp; care.</strong><span>Research results, clinical trust and four pathways to care.</span><span class="learning-card-link">Explore EMDR <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg></span></span>`;
   contents.before(card);
  }
  const languageOpening=content.querySelector('.masked-feature')||content.querySelector('.edition-intro')||content.querySelector('.chapter-opening');
  if(languageOpening&&document.querySelector('[data-collection="language"][aria-pressed="true"]')&&window.UniversalResearchContext?.().collection==='language'&&!content.querySelector('[data-mantra-learning]')){
   const card=document.createElement('a');card.href=mantraURL;
   card.className='research-learning-card mantra-learning-card';card.dataset.mantraLearning='';
   card.setAttribute('aria-haspopup','dialog');
   card.innerHTML=`<span class="learning-card-art" aria-hidden="true"><svg class="mantra-brain" viewBox="0 0 700 470" role="img" aria-labelledby="mantra-research-card-title mantra-research-card-desc"><title id="mantra-research-card-title">The brain: networks, emotion and regulation</title><desc id="mantra-research-card-desc">Schematic medial view, front at left. Labels identify medial prefrontal cortex, anterior cingulate cortex, posterior cingulate and precuneus, thalamus, and brainstem. Coloured areas locate research topics; they are not measured activation maps. The amygdala is deeper and lateral to this view and is described in the emotion panel.</desc>
<defs><linearGradient id="mantra-research-card-cortex" x1="0" y1="0" x2=".8" y2="1"><stop stop-color="currentColor" stop-opacity=".04"/><stop offset=".6" stop-color="currentColor" stop-opacity=".12"/><stop offset="1" stop-color="currentColor" stop-opacity=".03"/></linearGradient><radialGradient id="mantra-research-card-light"><stop stop-color="currentColor" stop-opacity=".1"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></radialGradient></defs>
<ellipse cx="345" cy="235" rx="285" ry="216" fill="url(#mantra-research-card-light)" stroke="none"/>
<g class="brain-structure">
<path class="cortex-outline" fill="url(#mantra-research-card-cortex)" d="M147 296C114 286 101 264 108 240c-13-19-9-40 6-53-5-23 5-44 24-55 4-24 23-39 47-42 13-21 36-30 59-27 20-18 45-22 68-14 21-12 48-13 67-4 25-8 52-2 69 12 27-1 48 12 58 30 25 3 45 21 48 43 23 12 37 36 34 57 21 19 24 45 10 65 5 26-9 47-32 55-15 22-43 28-66 17-15 10-40 12-56 4-21 10-48 9-65 1-16 10-40 8-55-3-14 12-38 15-57 5-18 8-41 5-52-9-25 10-48-1-48-26z"/>
<path class="brainstem" d="M339 284c-7 23 1 39 13 50-2 23 6 43 15 56l4 39 24-2-5-41c-12-21-15-41-10-62l-20-39z"/>
<path class="cerebellum" d="M407 321c26-20 60-20 82-7 29-9 58 7 62 29 10 24-13 50-41 49-21 12-46 6-61-7-23 1-42-15-44-34-11-8-11-21 2-30z"/>
<g class="cortical-folds">
<path d="M123 249c19-17 32 3 44-13 10-13-2-32 11-44 13-12 31 1 42-14m-87 103c25-4 31 20 55 6 19-11 25 7 45 7m-112-68c23 5 39-8 36-29-4-22 7-35 26-35 16 0 20-10 20-24m-63 8c21-9 20-30 39-30 22-1 24-25 44-22m-45 53c13 11 30 6 39-9 9-16 23-10 34-19m-28-36c3 20 24 14 30 30 5 15-3 25 9 38m-9-76c20 5 24-18 43-10 18 8 30-9 48-1m-52 19c-1 20 11 26 9 43m18-70c12 14-4 28 8 39 13 11 25 0 32 14m-6-56c-8 20 16 26 10 45m24-47c-8 15 15 28 5 43m17-36c12 15 28 7 37 25 9 17 24 10 28 29m-54-39c-8 17 9 25 6 42m39-26c-13 17-1 35-12 48m35-35c-5 15 17 29 7 47m-55-34c16 16-5 29 8 47m35-22c17 4 21 15 15 28-7 14-20 12-23 27m-43-68c-18 4-14 23-25 34m25-13c7 21-16 28-10 47m44-24c-10 11-2 30-20 34m-64-35c-4 19-21 19-27 34m-18-21c-15 2-13 20-32 20m-120-17c-12 8-29-3-38 10m10-36c-21-10-36 9-54-3"/>
<path d="M154 198c15 1 11-21 26-23m28-53c9 10 0 27 13 34m56-74c-3 18 14 24 12 39m41-52c-10 13-1 27-8 40m55-40c14 4 15 19 31 21m22 3c-1 14 15 16 14 29m48 38c-12 6-2 20-12 25m55 26c-15-8-26 4-26 19m-8 36c18 1 21 15 32 17m-57-5c-18-10-30 3-40 15m-110-8c-14 6-27-8-41-1"/>
</g>
<path class="cingulate-contour" d="M195 268c-13-35 4-73 36-91 42-24 112-27 160-7 37 15 57 45 45 74-7 19-29 29-46 25"/>
<path class="callosum" d="M213 263c-13-25 3-53 28-66 39-20 99-20 139-5 29 11 44 31 34 51-5 9-17 10-24 2 11-13-4-27-26-34-33-11-85-10-115 5-20 10-29 25-20 40 8 11-8 19-16 7z"/>
<path class="ventricle" d="M244 242c26-17 74-24 111-12 23 7 32 18 29 29-21-9-37-6-48 5-24-11-52-13-68-3z"/>
<path class="thalamus" d="M285 258c10-17 45-19 64-6 21 14 12 36-12 41-24 4-53-9-52-35z"/>
<path class="deep-contours" d="M273 274c-7 15 2 28 23 30l28-10m18 4c-7 12 2 20 14 26m-71-12c-26 10-49 4-57-9m-15-14c-13 13-30 13-42 5m213-16c24 12 52 10 65-5"/>
<g class="cerebellar-folds"><path d="M414 330c34-15 87-8 119 9m-121-1c35-12 84-4 124 10m-122-1c37-10 82-3 123 10m-118-1c32-8 79 2 112 10m-102-1c30-5 65 2 95 10m-82-1c22-1 45 4 60 9"/></g>
</g>
<g class="brain-region" data-region="brain"><path d="M137 203c5-28 21-45 40-42 18 5 8 26 10 44 1 20 18 34 5 51-14 17-40-2-48-17z"/><path d="M391 128c17-17 40-23 58-14 20 10 20 31 8 44-12 14-23 22-34 16-12-6-19-17-32-20z"/><path class="network-link" d="M166 215Q285 91 429 143"/><circle cx="166" cy="215" r="5"/><circle cx="429" cy="143" r="5"/></g>
<g class="brain-region" data-region="limbic"><path d="M199 241c0-27 19-54 54-65l11 17c-26 10-40 27-43 48z"/><ellipse cx="319" cy="267" rx="30" ry="20"/></g>
<g class="brain-region" data-region="alpha"><path class="network-link" d="M184 150Q321 30 460 119M158 181Q315 61 469 151M207 126Q319 82 438 106"/><circle cx="184" cy="150" r="7"/><circle cx="460" cy="119" r="7"/><circle cx="158" cy="181" r="5"/><circle cx="469" cy="151" r="5"/></g>
<g class="brain-region" data-region="autonomic"><path d="M344 312c22-3 33 14 30 33-3 21 8 35 12 49l-17 3c-14-23-21-37-17-62z"/></g>
<g class="brain-region hypothesis-region" data-region="hormones"><ellipse cx="325" cy="266" rx="111" ry="76"/><path d="M223 224q96-105 207-65M318 318q12-43-5-69"/></g>
</svg></span><span class="learning-card-copy"><span class="eyebrow">Universal Learning / 004</span><strong>Sub-audible mantra. Language, mind &amp; connection.</strong><span>Explore brain science and 24 studies, with study design, participants and results.</span><span class="learning-card-link">Explore mantra <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg></span></span>`;
   languageOpening.before(card);
  }
  const template=content.querySelector('#topic-ii .research-learning-card');if(!template)return;
  for(const id of ['i','iii']){
   const topic=content.querySelector(`#topic-${id}`),paper=topic?.querySelector('.paper');
   if(!paper||topic.querySelector('.research-learning-card'))continue;
   const card=template.cloneNode(true),schumann=id==='iii';
   card.href='/informatics/research/learning/brain-entrainment/';
   card.querySelector('.learning-card-art').firstChild.textContent=schumann?'7.83':'7–10';
   card.querySelector('.eyebrow').textContent='Universal Learning / 002';
   card.querySelector('.learning-card-copy strong').textContent=schumann?'7.83 Hz & brain rhythms.':'Brain entrainment.';
   card.querySelector('.learning-card-copy strong + span').textContent=schumann?'Explore Schumann resonance, brainwaves and the biological research.':'Learn how brain entrainment works through interactive brain maps and measured outcomes.';
   paper.before(card);
  }
 }
 new MutationObserver(attach).observe(content,{childList:true,subtree:true});attach();
})();
