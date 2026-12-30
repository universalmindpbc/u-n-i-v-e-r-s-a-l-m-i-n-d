// Request fullscreen in the original pointer or keyboard activation.
// Research, Learning and Quantum continue through the existing Atlas router.
(() => {
  const experience=document.querySelector('#experience')
  function expand(element){
    if(document.fullscreenElement||document.webkitFullscreenElement)return
    const request=element.requestFullscreen||element.webkitRequestFullscreen
    try{request?.call(element)?.catch(()=>{})}catch{}
  }
  window.addEventListener('click',event=>{
    const a=event.target.closest('#landing .research-shortcuts a')
    if(!a||event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return
    const lab=a.pathname==='/informatics/lab/'
    if(!lab&&!window.PortalRoutes?.resolve(a.href))return
    experience.hidden=false
    expand(experience)
    if(lab)return
    // If the geometry bundle is still initialising, retain the activation and route once ready.
    if(document.querySelector('#launch').disabled){
      event.preventDefault()
      document.addEventListener('atlas:ready',()=>document.dispatchEvent(new CustomEvent('atlas:route',
        {detail:{route:window.PortalRoutes.resolve(a.href),mode:'push'}})),{once:true})
    }
  },true)
})()
