// A session cookie lives on the server's origin. Only the selector choice survives a refresh.
export const privateId='hyper-skin-rgb31-v1'
let unlocked=null,expiry
export const privateFit=()=>unlocked
function prefer(on){
  try{if(on)sessionStorage.setItem('crimson-fit','private')
      else sessionStorage.removeItem('crimson-fit')}catch{}
}
function clear(){
  clearTimeout(expiry)
  if(unlocked)for(const row of unlocked.weights)row.fill(0)
  unlocked=null
  prefer(false)
}
const channel=typeof window!=='undefined'&&window.BroadcastChannel?new BroadcastChannel('crimson-access'):null
function lock(){
  clear()
  window.dispatchEvent(new Event('crimson-locked'))
}
if(channel)channel.onmessage=e=>{if(e.data==='lock')lock()}
async function access(action,body='',signal){
  const response=await fetch(new URL('research.php',import.meta.url),{
    method:'POST',credentials:'same-origin',cache:'no-store',redirect:'error',
    referrerPolicy:'same-origin',headers:{'X-Crimson':action},body,signal
  })
  if(response.status===401)return null
  if(response.status===429)throw Error('limit')
  if(!response.ok)throw Error('access')
  return response.json()
}
export const pickerMarkup=
  '<div class="model-picker">'+
    '<div class="split"><label for="method">Reconstruction model</label><button type="button" id="lockFit" hidden>Sign out</button></div>'+
    '<select id="method"><option value="skin">Minho · Public</option><option value="private">Hyper-Skin · Sign in</option><option disabled value="voyage">Voyage81 · Coming soon</option></select>'+
    '<small id="fitNote"></small>'+
    '<form id="signInFit" hidden method="post" action="./research.php">'+
      '<input hidden readonly autocomplete="username" value="Ben Korbel">'+
      '<input required type="password" id="fitPassword" aria-label="Hyper-Skin password" placeholder="Password" autocomplete="current-password" maxlength="128">'+
      '<button class="primary" type="submit">Sign in</button></form>'+
    '<small id="fitStatus" role="status" hidden></small></div>'

export function bindPicker($,onChange,resume){
  const method=$('#method'),note=$('#fitNote'),status=$('#fitStatus'),login=$('#signInFit')
  const password=$('#fitPassword'),signOut=$('#lockFit'),capture=$('#captureControls')
  const privateOption=method.querySelector('[value=private]')
  let pending=false,active=true,request
  function update(message=''){
    const chosen=method.value==='private'
    const locked=chosen&&!unlocked
    privateOption.textContent=unlocked?'Hyper-Skin · Private':'Hyper-Skin · Sign in'
    signOut.hidden=!unlocked
    signOut.disabled=pending
    login.hidden=!locked
    login.querySelector('button').disabled=password.disabled=pending
    capture.disabled=pending||locked
    $('#model').disabled=pending||locked||!$('#spectrum').hidden
    $('#usePrior').disabled=pending||locked
    $('#guided').disabled=$('#trial').disabled=!['skin','private'].includes(method.value)
    method.disabled=pending
    method.setAttribute('aria-busy',String(pending))
    note.textContent=chosen?(locked?'Private research access · Ben Korbel':'Hyper-Skin · Photos, camera and guided cheeks. Webcam accuracy remains untested.'):
      method.value==='skin'?'Minho for photos and camera frames · Minho + ISSA for guided cheeks.':'Available for photos and camera frames.'
    status.hidden=!message
    status.textContent=message
    onChange(method.value,chosen?unlocked:null)
  }
  async function verify(action){
    if(pending)return
    pending=true
    const secret=action==='login'?password.value:''
    password.value=''
    request=new AbortController()
    const timeout=setTimeout(()=>request.abort(),15000)
    update(action==='login'?'Signing in…':action==='logout'?'Signing out…':'Checking access…')
    let message=''
    try{
      const result=await access(action,secret,request.signal)
      if(action==='logout'){
        channel?.postMessage('lock')
        lock()
        return
      }
      if(!active)return
      if(!result){
        clear()
        if(action==='login')message='Incorrect password. Try again.'
        return
      }
      const {model,remaining}=result
      if(model?.id!==privateId||model.encoding!=='linear-rgb'||model.weights?.length!==31||
        !model.weights.every(row=>Array.isArray(row)&&row.length===26&&row.every(Number.isFinite))||
        !Number.isFinite(remaining)||remaining<=0||remaining>28800)throw Error('fit')
      clear()
      unlocked=model
      expiry=setTimeout(lock,remaining*1000)
      prefer(true)
    }catch(error){
      message=error.message==='limit'?'Too many attempts. Try again in 15 minutes.':
        action==='logout'?'Sign out failed. Check your connection and try again.':'Unable to reach private access. Try again or select Minho.'
    }finally{
      clearTimeout(timeout)
      pending=false
      if(active){update(message);if(!login.hidden)password.focus({preventScroll:true})}
    }
  }
  function locked(){
    method.value='skin'
    password.value=''
    update()
  }
  window.addEventListener('crimson-locked',locked)
  method.onchange=()=>{
    password.value=''
    prefer(false)
    if(method.value==='private')verify('resume')
    else update()
  }
  login.onsubmit=e=>{e.preventDefault();if(!pending)verify('login')}
  signOut.onclick=()=>verify('logout')
  try{if(resume&&sessionStorage.getItem('crimson-fit')==='private')method.value='private'}catch{}
  if(method.value==='private')verify('resume')
  else update()
  return ()=>{active=false;password.value='';window.removeEventListener('crimson-locked',locked)}
}
