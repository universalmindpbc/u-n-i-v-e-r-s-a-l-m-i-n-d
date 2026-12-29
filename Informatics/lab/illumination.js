import {bands,clamp,colour} from './spectra.js'
import {signature} from './charts.js'
import {save} from './panels.js'
import {privateId,privateFit} from './research-access.js'
import {comparison,canRequestHDR,instructions,patternURL,summarise,reviewComparison} from './brightness.js'
import {steps,width,height,samples,combine,metrics,checks,packScan} from './illumination-data.js'

const strip=steps.map(([name,hex])=>'<span style="--swatch:'+hex+'">'+name+'</span>').join('')
const title='Spectral Illumination'
const modelName=id=>id===privateId?'Hyper-Skin':id==='minho-polynomial-d65-v1'?'Minho':id
const normal=`
    <p>Use your screen to light one cheek. Crimson estimates a 31-band cube for each of six passes in about 10 seconds.</p>
    <div class="light-steps">${strip}</div>
    <p>Choose even, dim room light. Keep your screen at a comfortable brightness. Turn off Night Shift and True Tone if possible.</p>
    <small>The border changes colour every 1–2 seconds. Skip this scan if changing light is uncomfortable. Visible light only. No UV.</small>
`
const setup=(compare,passes)=>`
  <section class="light-intro stack">
    <div class="choice light-modes" role="group" aria-label="Experiment">
      <button id="lightCubes" aria-pressed="${!compare}">Six cubes</button>
      <button id="lightCompare" aria-pressed="${compare}">Compare brightness</button>
    </div>
    ${compare?instructions:normal}
    <button class="primary" id="lightCamera" data-icon="camera">Preview camera</button>
    <small id="lightPrivacy">Five samples per pass, processed on this device. No video recording, audio or upload. You choose whether to save the cheek data.</small>
  </section>
  ${compare?'<div class="white-field" aria-hidden="true"><img id="whitePattern" alt=""><div></div></div>':''}
  <div class="light-stage" hidden>
    <div class="light-view">
      <video playsinline muted aria-label="Mirrored camera preview"></video>
      <div class="light-oval"></div><div class="light-patch"></div>
    </div>
    <div class="light-ready stack">
      <p>Centre your face in the oval. Tap a cheek or choose a side of the screen to place the box. Stay still until the scan ends.</p>
      <div class="choice"><button id="lightLeft" aria-pressed="true">Left</button><button id="lightRight" aria-pressed="false">Right</button></div>
      <button id="lightStart" class="primary" disabled>${compare?'Begin comparison':'Begin six passes'}</button>
    </div>
    <div class="light-running stack" hidden>
      <div class="split"><strong id="lightPhase" role="status"></strong><small>Hold still</small></div>
      <div class="light-progress" aria-hidden="true">${passes.map(()=>'<span></span>').join('')}</div>
    </div>
    <button id="lightStop">Stop camera</button>
  </div>
  <small id="lightError" class="error" role="alert" hidden></small>
  <button id="lightBack" class="quiet">Back to hyperspectral analysis</button>`

// Read only the patch displayed by the guide, compensating for the mirrored cover crop.
function patch(context,video,[x,y]){
  const scale=Math.max(400/video.videoWidth,300/video.videoHeight)
  const sx=video.videoWidth/2+(200-x-width/2)/scale
  const sy=video.videoHeight/2+(y-150-height/2)/scale
  context.setTransform(-1,0,0,1,width,0)
  context.drawImage(video,sx,sy,width/scale,height/scale,0,0,width,height)
  return context.getImageData(0,0,width,height).data
}
function settings(track){
  const s=track.getSettings?.()||{}
  const describe=mode=>mode==='manual'||mode==='none'?'fixed':mode?'automatic':'unknown'
  return {exposure:describe(s.exposureMode),whiteBalance:describe(s.whiteBalanceMode)}
}

export function illuminate(api,model,camera,back,compare=false){
  const passes=compare?comparison:steps
  const settle=compare?1600:1100
  const {$,show}=api,modal=$('#modal')
  const id=model?.id||'linear-smooth-v1'
  if(id===privateId&&privateFit()!==model)return
  let active=true,generation=0,stream,timeout,frame,poll,scanning=false
  let point=[154,163],rows=[],frames=[],times=[],index,start,phaseTime,lastProgress
  const canvas=document.createElement('canvas')
  canvas.width=width;canvas.height=height
  const context=canvas.getContext('2d',{willReadFrequently:true})
  show(title,compare?'Brightness test · Three modes':modelName(id)+' · Six estimated cubes',setup(compare,passes),false,()=>{
    active=false;stop()
    $('#content').replaceChildren()
    document.removeEventListener('visibilitychange',hidden)
    window.removeEventListener('crimson-locked',locked)
    window.removeEventListener('orientationchange',rotate)
    window.screen.orientation?.removeEventListener?.('change',rotate)
  })
  const intro=$('.light-intro'),stage=$('.light-stage'),view=$('.light-view'),video=$('.light-view video')
  const preview=$('#lightCamera'),begin=$('#lightStart'),cancel=$('#lightStop'),error=$('#lightError')
  const pattern=$('#whitePattern')
  const reopen=choice=>id===privateId&&privateFit()!==model?back():illuminate(api,model,camera,back,choice)
  $('#lightCubes').onclick=()=>{if(compare)reopen(false)}
  $('#lightCompare').onclick=()=>{if(!compare)reopen(true)}
  let ready=!compare
  if(compare){
    const support=$('#whiteSupport')
    preview.disabled=true
    function unavailable(reason){
      if(!active)return
      support.hidden=false;support.textContent=reason
      preview.hidden=true
    }
    if(!canRequestHDR())unavailable('This browser or display isn’t reporting HDR. Try Safari on an HDR display, or select Six cubes for the standard scan.')
    else{
      pattern.src=patternURL
      pattern.decode().then(()=>{
        if(!active)return
        if(pattern.naturalWidth!==64)return unavailable('The HDR pattern did not load. Reload before testing.')
        ready=true;preview.disabled=false
      }).catch(()=>unavailable('The browser didn’t decode the HDR pattern. Try updating Safari.'))
    }
  }
  const left=$('#lightLeft'),right=$('#lightRight'),guide=$('.light-patch')
  function select(x,y){
    if(scanning)return
    point=[clamp(Math.round(x),32,368),clamp(Math.round(y),24,276)]
    guide.style.left=point[0]/4+'%';guide.style.top=point[1]/3+'%'
    left.setAttribute('aria-pressed',point[0]===154&&point[1]===163)
    right.setAttribute('aria-pressed',point[0]===246&&point[1]===163)
  }
  left.onclick=()=>select(154,163);right.onclick=()=>select(246,163)
  view.onclick=e=>{
    const r=view.getBoundingClientRect()
    select(400*(e.clientX-r.left)/r.width,300*(e.clientY-r.top)/r.height)
  }
  select(...point)
  function stop(message=''){
    generation++;scanning=false
    clearTimeout(timeout)
    if(frame!=null){try{video.cancelVideoFrameCallback?.(frame)}catch{/* Generation guard invalidates late frames. */}}
    frame=null;clearTimeout(poll)
    stream?.getTracks().forEach(track=>track.stop())
    stream=null;video.pause();video.srcObject=null
    canvas.width=width
    rows=[];frames=[];times=[]
    modal.classList.remove('light-on','white-on');delete modal.dataset.pattern;modal.style.removeProperty('--illumination')
    if(!active)return
    stage.hidden=true;intro.hidden=false
    $('.light-ready').hidden=false;$('.light-running').hidden=true
    $('#lightBack').hidden=false;cancel.textContent='Stop camera'
    begin.disabled=true;preview.disabled=!ready;preview.textContent='Preview camera'
    error.hidden=!message;error.textContent=message
    preview.focus()
  }
  function hidden(){if(document.hidden&&(stream||(ready&&preview.disabled)))stop('Scan cancelled while the page was hidden.')}
  function locked(){if(id===privateId)api.close()}
  function rotate(){if(scanning)stop('Camera orientation changed. Repeat in one position.')}
  window.addEventListener('orientationchange',rotate)
  window.screen.orientation?.addEventListener?.('change',rotate)
  document.addEventListener('visibilitychange',hidden)
  window.addEventListener('crimson-locked',locked)
  $('#lightBack').onclick=back
  cancel.onclick=()=>stop()
  preview.onclick=async()=>{
    if(!active||!ready||preview.disabled||document.hidden)return
    const current=++generation
    preview.disabled=true;error.hidden=true;preview.textContent='Waiting for camera…'
    try{
      const acquired=await camera()
      if(!active||generation!==current||document.hidden){acquired.getTracks().forEach(t=>t.stop());return}
      stream=acquired
      const track=stream.getVideoTracks()[0]
      track.onended=()=>{if(active&&generation===current)stop('Camera disconnected. Check access and try again.')}
      stage.hidden=false;intro.hidden=true;$('#lightBack').hidden=true
      modal.scrollTop=0
      video.playsInline=true;video.defaultMuted=true;video.muted=true;video.srcObject=stream
      timeout=setTimeout(()=>stop('No camera picture. Check camera access and try again.'),12000)
      await video.play()
      if(!active||generation!==current)return
      clearTimeout(timeout)
      begin.disabled=false;begin.focus({preventScroll:true})
    }catch{if(active&&generation===current)stop('Camera unavailable. Allow camera access and try again.')}
  }
  function next(){
    frames=[];times=[]
    if(compare)modal.dataset.pattern=['dark','standard','full','edge'][passes[index][2]]
    modal.style.setProperty('--illumination',passes[index][1])
    $('#lightPhase').textContent=(index+1)+' / '+passes.length+' · '+passes[index][0]
    api.all('.light-progress span').forEach((el,i)=>el.classList.toggle('filled',i<=index))
    phaseTime=performance.now();lastProgress=phaseTime+settle
    clearTimeout(timeout)
    timeout=setTimeout(()=>{
      const reason=video.paused||stream?.getVideoTracks()[0]?.muted?'Camera paused':'No fresh frames'
      stop(reason+' during '+passes[index][0]+'. Scan discarded. Try again in Safari with the camera in view.')
    },6500)
  }
  begin.onclick=async()=>{
    if(scanning||!stream)return
    if(video.readyState<2||!video.videoWidth)return stop('No camera picture. Check camera access and try again.')
    scanning=true
    const current=generation,track=stream.getVideoTracks()[0]
    const valid=()=>active&&current===generation&&scanning&&!document.hidden
    begin.disabled=true;cancel.textContent='Cancel scan'
    // Request a hold on the existing camera settings only where supported.
    // Automatic controls are common on mobile. Never report a lock without confirmation.
    timeout=setTimeout(()=>stop('Camera setup stalled. Please try again.'),8000)
    try{
      const caps=track.getCapabilities?.()||{},s=track.getSettings?.()||{},hold={}
      if(caps.exposureMode?.includes('manual')&&s.exposureTime>0){
        hold.exposureMode='manual';hold.exposureTime=s.exposureTime
      }
      if(caps.whiteBalanceMode?.includes('manual')&&s.colorTemperature>0){
        hold.whiteBalanceMode='manual';hold.colorTemperature=s.colorTemperature
      }
      if(Object.keys(hold).length)await track.applyConstraints({advanced:[hold]})
    }catch{/* Use the camera's available controls and report their status. */}
    if(!valid())return
    const controls=settings(track),dimensions=[video.videoWidth,video.videoHeight]
    $('.light-ready').hidden=true;$('.light-running').hidden=false
    if(compare)modal.classList.add('white-on')
    modal.classList.add('light-on');modal.scrollTop=0;cancel.focus({preventScroll:true})
    index=0;start=performance.now();next()
    // A live camera can keep presenting frames with an unchanged mediaTime.
    // Schedule reads on our clock. Frame callbacks are evidence, never the timer.
    const dimensionsChanged=()=>modal.clientWidth!==viewport[0]||modal.clientHeight!==viewport[1]
    const viewport=[modal.clientWidth,modal.clientHeight]
    let presented=0,lastPresented=0,lastDisplayed=0,resuming=false,retried=-1
    function listen(){
      if(!valid()||!video.requestVideoFrameCallback)return
      try{
        frame=video.requestVideoFrameCallback(()=>{
          if(!valid())return
          presented++
          listen()
        })
      }catch{/* Continue with the display counter and the cheek pixels. */}
    }
    function displayed(){
      try{
        const quality=video.getVideoPlaybackQuality?.()
        return quality?quality.totalVideoFrames-quality.droppedVideoFrames:0
      }catch{return 0}
    }
    function tick(){
      if(!valid())return
      try{
        const now=performance.now()
        if(compare&&(!canRequestHDR()||dimensionsChanged()))
          return stop('Display settings or window size changed. Repeat under the same conditions.')
        if(track.readyState==='ended')return stop('Camera disconnected. Check access and try again.')
        if(!resuming&&retried!==index&&(video.paused||now-lastProgress>=1300)){
          // Recover once per pass, even if a suspended preview reports 'playing'.
          // Reuse the authorised stream and retain the original timeout.
          retried=index;resuming=true
          if(!video.paused)video.srcObject=stream
          video.play().then(()=>{if(valid())resuming=false},()=>{
            if(valid())stop('Preview interrupted. Open this page in Safari and try again.')
          })
        }
        if(resuming||video.paused||track.muted||video.readyState<2){
          // A break in delivery invalidates the current burst, not earlier passes.
          frames=[];times=[];phaseTime=now
        }else if(video.videoWidth!==dimensions[0]||video.videoHeight!==dimensions[1]){
          return stop('Camera orientation changed. Repeat in one position.')
        }else if(now-phaseTime>=settle){
          const count=displayed(),pixels=patch(context,video,point)
          const previous=frames.at(-1)
          // Some in-app browsers expose neither frame signal. A changed patch
          // also proves delivery. Wall time alone never qualifies a repeated frame.
          if(!previous||presented>lastPresented||count>lastDisplayed||
            pixels.some((value,i)=>value!==previous[i])){
            frames.push(pixels);times.push(Math.round(now-start))
            lastPresented=presented;lastDisplayed=count;lastProgress=now
            if(frames.length===samples){
              rows.push(compare?summarise(frames,times,model):{...combine(frames,model),times})
              if(++index===passes.length){
                const scan={rows,model:id,point,...controls}
                stop()
                if(compare)reviewComparison(api,scan,()=>reopen(true),back,save)
                else reviewLights(api,scan,back,()=>reopen(false))
                return
              }
              next()
            }
          }
        }
        poll=setTimeout(tick,100)
      }catch{if(valid())stop('Capture interrupted. No scan saved. Please try again.')}
    }
    listen()
    tick()
  }
}

export function reviewLights(api,scan,back,repeat=null){
  const {$,show}=api,{rows}=scan
  const stats=rows.map(metrics),{warnings,drift}=checks(rows,stats)
  let selected=5,band=15,observer
  const labels=['Ambient','White 1','Red','Green','Blue','White 2']
  const buttons=labels.map((name,i)=>`<button type="button" aria-pressed="false" style="--swatch:${steps[i][1]}">${name}</button>`).join('')
  show(title,'6 cubes · 64 × 48 · 31 bands',`
    <div class="light-review stack">
      <div class="split"><strong id="lightModel"></strong><small>Camera off · Local review</small></div>
      <small id="lightAlert" role="status" hidden></small>
      <div id="lights" aria-label="Choose a lighting condition">${buttons}</div>
      <div class="light-results">
        <div class="stack">
          <canvas id="lightMap" width="64" height="48" aria-label="Cheek patch in false colour"></canvas>
          <div class="split"><b id="lightBand"></b><small id="lightTime"></small></div>
          <input id="lightWavelength" type="range" min="0" max="30" value="15" aria-label="Wavelength in nanometres">
        </div>
        <div class="stack">
          <div class="split"><h3>Estimated spectrum</h3><small>400–700 nm</small></div>
          <canvas id="lightGraph" aria-label="Mean estimated intensity across the cheek patch"></canvas>
          <div class="split light-legend"><span id="lightActive"></span><span id="lightRef"></span></div>
          <small>Same colour scale for all passes. Each curve is the average across the box.</small>
        </div>
      </div>
      <div class="box stack" id="lightReport">
        <b id="lightQuality"></b>
        <small id="lightDrift"></small>
        <small id="lightSettings"></small>
      </div>
      <small>These estimates include the effects of screen colour and camera processing. The model has no calibration for coloured light. This scan cannot establish fluorescence, oxytocin release or OXTR activity.</small>
      <div class="row"><button id="lightSave" class="primary" data-icon="save">Save six cubes</button><button id="lightRepeat" hidden>Repeat scan</button><button id="lightDone">Back to analysis</button></div>
      <small>One private .crimson file includes the six cheek patches, estimates and timing. Keep it private. Reopen it with Open spectral cube.</small>
    </div>`,true,()=>{observer?.disconnect();window.removeEventListener('crimson-locked',locked);$('#content').replaceChildren()})
  function locked(){if(scan.model===privateId)api.close()}
  window.addEventListener('crimson-locked',locked)
  $('#lightModel').textContent=modelName(scan.model)+' · RGB estimates'
  $('#lightQuality').textContent=warnings.length?'Repeat recommended':'White repeat check'
  for(const warning of warnings){
    if(warning===warnings[0]){
      $('#lightAlert').hidden=false
      $('#lightAlert').textContent=warning
      continue
    }
    const note=document.createElement('small')
    note.className='error';note.textContent=warning
    $('#lightReport').append(note)
  }
  $('#lightDrift').textContent='White 1 to White 2 · '+(drift*100).toFixed(1)+'% average pixel difference on the camera scale.'
  $('#lightSettings').textContent='Exposure '+scan.exposure+' · White balance '+scan.whiteBalance+
    (scan.exposure==='fixed'&&scan.whiteBalance==='fixed'?'.':' · Automatic adjustments can affect comparisons.')
  const buttonsList=api.all('#lights button'),graph=$('#lightGraph'),slider=$('#lightWavelength')
  const ctx=$('#lightMap').getContext('2d'),image=ctx.createImageData(width,height)
  function plot(){
    const active=stats[selected].curve
    signature(graph,[[selected===1?null:stats[1].curve,'#ffd293'],[active,'#70e0c4']],bands,band)
  }
  function render(){
    buttonsList.forEach((button,i)=>button.setAttribute('aria-pressed',i===selected))
    const row=rows[selected]
    for(let p=0;p<width*height;p++){
      const rgb=colour(row.data[p*bands.length+band])
      image.data.set(rgb,p*4);image.data[4*p+3]=255
    }
    ctx.putImageData(image,0,0)
    $('#lightTime').textContent=(row.times[0]/1000).toFixed(2)+'–'+(row.times.at(-1)/1000).toFixed(2)+' s'
    $('#lightBand').textContent=bands[band]+' nm'
    slider.setAttribute('aria-valuetext',bands[band]+' nm')
    $('#lightActive').textContent=labels[selected]+' · '+stats[selected].curve[band].toFixed(4)
    $('#lightRef').textContent=selected===1?'':'White 1 · '+stats[1].curve[band].toFixed(4)
    plot()
  }
  slider.oninput=()=>{band=+slider.value;render()}
  buttonsList.forEach((button,i)=>button.onclick=()=>{selected=i;render()})
  $('#lightSave').onclick=()=>save('crimson-illumination.crimson',packScan(scan),'application/octet-stream')
  if(repeat){
    const button=$('#lightRepeat')
    button.hidden=false
    button.onclick=()=>{if(scan.model===privateId&&!privateFit())back();else repeat()}
  }
  $('#lightDone').onclick=back
  observer=new ResizeObserver(plot);observer.observe(graph)
  render();buttonsList[selected].focus({preventScroll:true})
}
