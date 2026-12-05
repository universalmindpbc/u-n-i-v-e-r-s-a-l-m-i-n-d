'use strict';
// Learning entries retain the current research collection and publication records.
(() => {
 const content=document.getElementById('reading-content');if(!content)return;
 const moduleURL='/informatics/research/learning/emdr/';
 let owner=window;
 try{if(parent!==window&&parent.document.querySelector('#experience'))owner=parent;}catch{}
 const host=owner.document;
 if(owner!==window&&!host.querySelector('[data-learning-lightbox-style]')){
  const style=host.createElement('link');style.rel='stylesheet';
  style.href='/informatics/library-learning.css?v=20261206-emdr-entry-2';
  style.dataset.learningLightboxStyle='';host.head.append(style);
 }
 let dialog,frame,opener;
 function closeLearning(){if(dialog?.open)dialog.close();}
 function openLearning(link){
  opener=link;
  if(!dialog){
   dialog=host.createElement('dialog');dialog.id='emdr-learning-dialog';dialog.className='learning-lightbox';
   dialog.setAttribute('aria-labelledby','emdr-learning-title');
   dialog.innerHTML='<div class="learning-lightbox-bar"><h2 id="emdr-learning-title">Universal Learning · EMDR</h2><button type="button" class="learning-lightbox-close" aria-label="Close EMDR learning module" autofocus><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div><iframe title="EMDR · Movement, memory and recovery" allow="autoplay"></iframe>';
   frame=dialog.querySelector('iframe');
   dialog.querySelector('button').addEventListener('click',closeLearning);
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
     const target=opener?.isConnected?opener:content.querySelector('[data-emdr-learning]');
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
  frame.src=moduleURL+'?embedded=1';dialog.showModal();
 }
 document.addEventListener('click',event=>{
  const link=event.target.closest('[data-emdr-learning]');
  if(!link||event.defaultPrevented||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  event.preventDefault();event.stopImmediatePropagation();openLearning(link);
 },true);
 window.addEventListener('pagehide',()=>{closeLearning();dialog?.remove();});
 function attach(){
  const contents=content.querySelector('.edition-intro');
  if(contents&&document.querySelector('[data-collection="vision"][aria-pressed="true"]')&&window.UniversalResearchContext?.().collection==='vision'&&!content.querySelector('[data-emdr-learning]')){
   const card=document.createElement('a');card.href=moduleURL;
   card.className='research-learning-card vision-learning-card';card.dataset.emdrLearning='';
   card.setAttribute('aria-haspopup','dialog');
   card.innerHTML=`<span class="learning-card-art" aria-hidden="true"><svg class="vision-art" viewBox="0 0 720 660" aria-hidden="true"><circle class="vision-circle" cx="360" cy="330" r="240" pathLength="1" fill="none" stroke="#5ca8ff" stroke-width=".8"/><path class="vision-triangle-a" d="M360.0000,90.0000 L567.8461,450.0000 L152.1539,450.0000 Z" pathLength="1" fill="none" stroke="#ff84c5" stroke-width="1.6"/><path class="vision-triangle-b" d="M360.0000,570.0000 L152.1539,210.0000 L567.8461,210.0000 Z" pathLength="1" fill="none" stroke="#e2e8ec" stroke-width="1.6"/><path class="vision-hexagon vision-outer-hexagon" d="M360,90 L567.8461,210 L567.8461,450 L360,570 L152.1539,450 L152.1539,210 Z" pathLength="1" fill="none" stroke="#62d998" stroke-width="1.4"/><path class="vision-hexagon" d="M429.2820,210.0000 L498.5641,330.0000 L429.2820,450.0000 L290.7180,450.0000 L221.4359,330.0000 L290.7180,210.0000 Z" pathLength="1" fill="#62d998" fill-opacity=".09" stroke="#62d998" stroke-width="2"/></svg></span><span class="learning-card-copy"><span class="eyebrow">Universal Learning / 003</span><strong>EMDR. Movement, memory &amp; care.</strong><span>Research results, clinical trust and four pathways to care.</span><span class="learning-card-link">Explore EMDR <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg></span></span>`;
   contents.before(card);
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
