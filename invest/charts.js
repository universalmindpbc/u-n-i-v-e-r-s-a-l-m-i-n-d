(() => {
  'use strict';
  const phases = [
    {count:10,title:'Proof of concept & technical validation.',description:'Two-arm study assessing platform delivery, biometric signal integrity and transcriptomic data quality.'},
    {count:50,title:'Signal detection & parameter refinement.',description:'Four-arm study investigating preliminary clinical, physiological and genomic responses.'},
    {count:100,title:'Efficacy & clinical translation.',description:'Proposed four-arm trial evaluating clinical efficacy, subject to formal sample-size justification.'}
  ];
  const phaseTabs = [...document.querySelectorAll('[data-phase]')];
  function selectPhase(index, focus=false) {
    const phase=phases[index]; if(!phase)return;
    phaseTabs.forEach((tab,i)=>{tab.setAttribute('aria-selected',String(i===index));tab.tabIndex=i===index?0:-1;});
    document.querySelectorAll('[data-phase-bar]').forEach((bar,i)=>bar.querySelector('rect').style.fill=i===index?'#eee':'#454545');
    document.querySelector('#phase-count').textContent=String(phase.count);
    document.querySelector('#phase-label').textContent=`Phase 0${index+1}`;
    const detail=document.querySelector('#phase-detail');
    detail.setAttribute('aria-labelledby',`phase-tab-${index}`);
    detail.querySelector('h2').textContent=phase.title;detail.querySelector('p').textContent=phase.description;
    if(focus)phaseTabs[index].focus();
  }
  phaseTabs.forEach((tab,index)=>{
    tab.addEventListener('click',()=>selectPhase(index));
    tab.addEventListener('keydown',e=>{
      const target={ArrowLeft:(index+2)%3,ArrowRight:(index+1)%3,Home:0,End:2}[e.key];
      if(target!==undefined){e.preventDefault();selectPhase(target,true);}
    });
  });
  selectPhase(2);
  const names=['People','Business','Government'];
  const items=[...document.querySelectorAll('[data-funding]')];
  let selected=null,preview=null;
  function renderFunding(){
    const active=preview??selected;
    document.querySelector('#funding-amount').textContent=active===null?'$555,000':'$185,000';
    document.querySelector('#funding-caption').textContent=active===null?'USD · TARGET':`USD · ${names[active].toUpperCase()}`;
    items.forEach(item=>{
      const index=Number(item.dataset.funding);
      item.style.opacity=active===null||active===index?'1':'.3';
      item.setAttribute('aria-pressed',String(selected===index));
    });
  }
  items.forEach(item=>{
    const index=Number(item.dataset.funding);
    item.addEventListener('pointerenter',()=>{preview=index;renderFunding();});
    item.addEventListener('pointerleave',()=>{preview=null;renderFunding();});
    item.addEventListener('focus',()=>{preview=index;renderFunding();});
    item.addEventListener('blur',()=>{preview=null;renderFunding();});
    const activate=()=>{selected=selected===index?null:index;preview=null;renderFunding();};
    item.addEventListener('click',activate);
    if(item.tagName.toLowerCase()!=='button') item.addEventListener('keydown',e=>{
      if(e.key==='Enter'||e.key===' '){e.preventDefault();activate();}
    });
    item.addEventListener('keydown',e=>{if(e.key==='Escape'){selected=null;preview=null;renderFunding();}});
  });
})();
