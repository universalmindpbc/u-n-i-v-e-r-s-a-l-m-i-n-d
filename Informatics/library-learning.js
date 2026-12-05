'use strict';
// Reuse the existing 528 Hz callout without changing research records or renderers.
(() => {
 const content=document.getElementById('reading-content');if(!content)return;
 function attach(){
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
