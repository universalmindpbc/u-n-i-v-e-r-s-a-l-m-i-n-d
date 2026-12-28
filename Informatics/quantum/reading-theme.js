'use strict'
// As in Universal Research, each visit starts on white. The visitor can change
// the background without changing the preference on any other reading surface.
;(()=>{
  const modes=['video','black','white']
  const root=document.documentElement
  function apply(mode){
    root.dataset.readingBackground=mode
    for(const b of document.querySelectorAll('[data-quantum-background]')){
      b.setAttribute('aria-pressed',String(b.dataset.quantumBackground===mode))
    }
    if(parent!==window){
      try{
        const host=parent.document
        host.documentElement.dataset.quantumReading=mode
        if(!host.getElementById('quantum-reading-theme')){
          const link=host.createElement('link')
          link.id='quantum-reading-theme'
          link.rel='stylesheet'
          link.href=new URL('reading-theme.css?v=1',document.baseURI).href
          host.head.append(link)
        }
      }catch{}
    }
  }
  const reset=()=>apply('white')
  window.QuantumReadingTheme={reset}
  reset()
  document.addEventListener('DOMContentLoaded',()=>{
    const group=document.createElement('div')
    group.className='quantum-reading-options'
    group.setAttribute('role','group')
    group.setAttribute('aria-label','Reading background')
    for(const name of modes){
      const b=document.createElement('button')
      b.type='button'
      b.dataset.quantumBackground=name
      b.textContent=name[0].toUpperCase()+name.slice(1)
      b.onclick=()=>apply(name)
      group.append(b)
    }
    document.querySelector('.masthead').append(group)
    reset()
  },{once:true})
})()
