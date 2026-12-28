// Request fullscreen in the original pointer or keyboard activation.
// Research, Learning and Quantum continue through the existing Atlas router.
(() => {
  const landing=document.querySelector('#landing')
  const experience=document.querySelector('#experience')
  const opener=landing.querySelector('a[href="/informatics/lab/"]')
  const baseTitle=document.title
  let frame
  function expand(element){
    if(document.fullscreenElement||document.webkitFullscreenElement)return
    const request=element.requestFullscreen||element.webkitRequestFullscreen
    try{request?.call(element)?.catch(()=>{})}catch{}
  }
  function openLab(push){
    if(frame)return
    const f=document.createElement('iframe')
    f.id='crimson-frame'
    f.title='Crimson Lab'
    f.allow="camera 'self'; bluetooth 'self'; fullscreen 'self'; cross-origin-isolated 'self'"
    f.src='/informatics/lab/?shell=1'
    frame=f
    landing.hidden=true
    experience.hidden=true
    document.body.append(f)
    document.body.classList.add('in-lab')
    document.title='Crimson Lab · Universal Informatics'
    if(push){
      history.pushState({crimson:true},'',opener.href)
      expand(f)
    }
    f.focus()
  }
  function leaveLab(){
    if(!frame)return
    frame.remove()
    frame=null
    document.title=baseTitle
    document.body.classList.remove('in-lab')
    landing.hidden=false
    opener.focus()
  }
  window.addEventListener('click',event=>{
    const a=event.target.closest('.research-paths a')
    if(!a||event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return
    if(a===opener){
      event.preventDefault()
      openLab(true)
      return
    }
    if(!window.PortalRoutes?.resolve(a.href))return
    // If the geometry bundle is still initialising, retain the activation and route once ready.
    experience.hidden=false
    expand(experience)
    if(document.querySelector('#launch').disabled){
      event.preventDefault()
      document.addEventListener('atlas:ready',()=>document.dispatchEvent(new CustomEvent('atlas:route',
        {detail:{route:window.PortalRoutes.resolve(a.href),mode:'push'}})),{once:true})
    }
  },true)
  window.addEventListener('popstate',event=>{
    if(location.pathname==='/informatics/lab/'&&event.state?.crimson){
      event.stopImmediatePropagation()
      openLab(false)
    }else if(frame){
      leaveLab()
      if(location.pathname==='/informatics/')event.stopImmediatePropagation()
    }
  },true)
  window.addEventListener('message',event=>{
    if(frame&&event.source===frame.contentWindow&&event.origin===location.origin&&event.data==='crimson:home')history.back()
  })
})()
