import {connectStrap} from './strap.js'
import {fresh,clock} from './session.js'
import {camera,stopCamera,drawVideo,applyOverlay} from './lens.js'
import {createCube} from './spectra.js'
import {skinModel} from './minho.js'
import {makeSampler,initialise,spectrum,summarise,guide} from './optical.js'
import {fmt,timeline} from './charts.js'

// Remove the SDK realm on cancellation so a late load cannot start a scan.
export async function startHeart(stream,signal,onSDK,progress){
  if(!window.crossOriginIsolated||!window.SharedArrayBuffer)throw Error('Open the standalone Lab for Shen.')
  const frame=document.createElement('iframe')
  frame.title='Shen processing'
  frame.setAttribute('aria-hidden','true')
  frame.tabIndex=-1
  frame.className='shen-runtime'
  frame.allow="camera 'self'; cross-origin-isolated 'self'"
  frame.src='./shen-engine.html'
  signal.addEventListener('abort',()=>frame.remove(),{once:true})
  progress('Opening the Shen engine')
  await new Promise((resolve,reject)=>{
    frame.onload=resolve
    frame.onerror=()=>reject(Error('Unable to open the Shen engine.'))
    signal.addEventListener('abort',()=>reject(signal.reason),{once:true})
    document.body.append(frame)
  })
  signal.throwIfAborted()
  const initialise=frame.contentWindow.startHeart
  if(!initialise)throw Error('The Shen engine did not load. Open the standalone Lab.')
  return initialise(stream,signal,onSDK,progress)
}
export function experiment(api,preset='',fit=null){
  const photoFit=fit||skinModel
  const {$,show,load,state:z}=api
  let stream=null,sdk=null,video,heart,ctx,audio,url,worker,drawId,timeout,recording=false,cancelled=false
  const controller=new AbortController()
  const s=fresh()
  const locked=()=>{api.close();api.status('Hyper-Skin signed out.')}
  if(fit)window.addEventListener('crimson-locked',locked)
  let sourceFile=null,grid=null,strapStatus='',watchStatus='',watch=null
  const canRun=window.crossOriginIsolated&&!!window.SharedArrayBuffer
  function release(){
    window.removeEventListener('crimson-locked',locked)
    if(recording){
      s.elapsed=clockNow()
      summarise(s)
      s.musicEnd=Math.min(s.musicEnd,Math.max(30,s.elapsed))
      for(const k of Object.keys(s.data))if(!s.data[k].length)delete s.data[k]
    }
    cancelled=true;recording=false;z.live=false;z.endRecording=null
    clearInterval(drawId);clearTimeout(timeout);try{sdk?.deinitialize?.()}catch{};controller.abort()
    worker?.terminate();stopCamera(stream);stream=null
    if(video){video.pause();video.srcObject=null}
    if(audio){audio.pause();audio.removeAttribute('src');audio.load()}
    if(url)URL.revokeObjectURL(url)
    ctx?.close().catch(()=>{})
    document.removeEventListener('keydown',key)
    document.removeEventListener('visibilitychange',hidden)
    if(s.elapsed>0)z.local=s
  }
  show('Connect devices','Private · 10 minutes',
    '<div class="device-grid">'+
    '<section class="box"><h3>Camera</h3>'+
    '<label><input type="checkbox" id="optics"> RGB hyperspectral inference'+(fit?' · Hyper-Skin':'')+'</label><small>Align both cheeks with the guides. Crimson saves two regional summaries at 0–30 and 570–600 seconds, plus timed cheek colours for marker review. Full images stay out of session exports.</small>'+
    (fit?'<small>Hyper-Skin · Private research. Photos and both cheeks use the same 31-band fit. Webcam accuracy remains untested.</small>':
    '<details><summary>How Crimson estimates colour</summary><small>Photos use Minho. Guided cheeks use Minho + ISSA. Both estimate 31 visible bands from RGB under assumed daylight.</small>'+
    '<small>Adapted from <a href="https://doi.org/10.6084/m9.figshare.c.7163569" target="_blank" rel="noopener noreferrer">UMINHO-HSFD</a> by Gomes, Linhares and Nascimento and <a href="https://doi.org/10.6084/m9.figshare.28228571.v4" target="_blank" rel="noopener noreferrer">ISSA</a> by Lu et al. · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a></small></details>')+
    '<label><input type="checkbox" id="shen" '+(canRun?'':'disabled')+'> Shen AI · Heart Check</label>'+
    (canRun?'<small>Continuous heart rate requires online authorisation. Starting may use one scan.</small>':'<small>Shen needs a separate browser window. <a href="/informatics/lab/#shen" target="_blank" rel="noopener">Open standalone Heart Check</a></small>')+
    '</section><section class="box"><h3>Heart sensors</h3>'+
    '<label><input type="checkbox" id="strap" '+(navigator.bluetooth?'':'disabled')+'> Polar · heart rate and RR</label>'+
    '<small>Select the strap at the start of the experiment.</small>'+
    '<button id="pairWatch" '+(navigator.bluetooth?'':'disabled')+'>Pair Apple Watch</button>'+
    '<small id="watchInfo">Requires a companion app broadcasting the Bluetooth Heart Rate Service.</small>'+
    (!navigator.bluetooth?'<small>Bluetooth is unavailable in this browser. Use a supported desktop browser or import recordings.</small>':'')+
    '</section></div>'+
    '<div class="box"><h3>Import timed readings</h3><small>Align recordings with the same session clock after capture. Muse EEG and raw ECG need an export from your recorder.</small>'+
    '<div class="row" id="imports">'+[['eeg','Muse S Athena'],['ecg','Polar ECG'],['watch','Apple Watch'],['hrv','HRV'],['bp','Blood pressure'],['measured','Lab HSI'],['value','Immersion']].map(([key,name])=>'<button data-import="'+key+'">'+name+'</button>').join('')+'</div></div>'+
    '<div class="row"><label class="file">Choose your recording<input type="file" id="audio" accept="audio/*" hidden></label><small id="track">Silent rehearsal</small></div>'+
    '<small>30 seconds of rest, up to nine minutes of listening, then 30 seconds to close. Use only music you have permission to analyse. Save any previous session before recording.</small>'+
    '<label><input type="checkbox" id="consent"> I have permission for this test and consent to the selected processing.</label>'+
    '<button id="start" disabled class="primary">Start experiment</button><p id="error" class="error" role="status"></p>',true,release)
  if(preset==='cheeks'){$('#optics').checked=true;$('#title').textContent='Guided cheek analysis'}
  if(preset==='shen'){$('#shen').checked=canRun;$('#optics').checked=true;$('#title').textContent='Shen Heart Check'}
  const start=$('#start'),error=$('#error'),pair=$('#pairWatch')
  for(const btn of api.all('[data-import]'))btn.onclick=()=>api.importSignal(btn.dataset.import)
  let analysing=false,pairing=false
  function allow(){start.disabled=analysing||pairing||!$('#consent').checked}
  $('#consent').onchange=allow
  pair.onclick=async()=>{
    pair.disabled=true;pairing=true;allow()
    try{
      watch=await connectStrap(controller.signal,payload=>{
        if(!recording)return
        const t=clockNow()
        if(payload?.hr>0&&payload.contact!==false){
          if(t>(s.data.watch.at(-1)?.[0]??-1))s.data.watch.push([t,payload.hr])
          watchStatus='Watch '+payload.hr+' bpm'
        }else watchStatus='Watch contact unavailable'
      },()=>{
        watch=null;watchStatus='Watch disconnected'
        if(recording)s.annotations.push({t:clockNow(),label:watchStatus})
        else if(pair.isConnected){pair.disabled=false;pair.textContent='Pair Apple Watch'}
      })
      if(cancelled)return
      s.data.watch=[];s.gap.watch=2
      pair.textContent='Watch paired'
      $('#watchInfo').textContent='Heart rate capture begins when you start.'
    }catch{
      if(!cancelled){pair.disabled=false;$('#watchInfo').textContent='No watch connected. Check the companion app and try again.'}
    }finally{pairing=false;if(!cancelled)allow()}
  }
  $('#audio').onchange=async e=>{
    sourceFile=e.target.files[0];grid=null;worker?.terminate()
    if(!sourceFile){analysing=false;allow();$('#track').textContent='Silent rehearsal';return}
    const file=sourceFile
    analysing=true;allow()
    try{
      if(file.size>80*1024**2)throw Error()
      $('#track').textContent='Analysing pulse and pitch locally…'
      const data=await file.arrayBuffer()
      const buff=await new OfflineAudioContext(1,1,12000).decodeAudioData(data)
      if(cancelled||sourceFile!==file)return
      if(buff.duration>1200)throw Error()
      const samples=buff.getChannelData(0).slice(0,540*buff.sampleRate)
      worker=new Worker('./music.js',{type:'module'})
      worker.onmessage=e=>{
        if(cancelled||sourceFile!==file)return
        grid=e.data;analysing=false;allow()
        $('#track').textContent=clock(buff.duration)+' · '+(grid.bpm?fmt(grid.bpm,1)+' BPM estimate':'No stable pulse')
      }
      worker.onerror=()=>{if(!cancelled){analysing=false;allow();$('#track').textContent='Timing only · analysis unavailable'}}
      worker.postMessage({samples,rate:buff.sampleRate},[samples.buffer])
    }catch{
      if(cancelled||sourceFile!==file)return
      sourceFile=null;analysing=false;allow()
      $('#track').textContent='Use a supported file under 80 MiB and 20 minutes.'
    }
  }
  api.state.endRecording=finish
  let startAt,clockNow=()=>Math.min(600,(performance.now()-startAt)/1000)
  function key(e){
    if(recording&&e.code==='Space'){e.preventDefault();if(!e.repeat)tap()}
  }
  function tap(){
    const t=clockNow();s.marks.push(t)
    $('#last').textContent='Marker '+s.marks.length+' · '+clock(t,true)
  }
  function hidden(){
    if(document.hidden&&recording){s.annotations.push({t:clockNow(),label:'Tab hidden · stopped'});finish()}
  }
  function finish(){
    if(!recording)return
    recording=false;z.live=false;s.elapsed=clockNow()
    for(const k of Object.keys(s.data))if(!s.data[k].length)delete s.data[k]
    s.musicEnd=Math.min(570,Math.max(30,Math.min(s.musicEnd,s.elapsed)))
    if(s.elapsed<600)s.annotations.push({t:s.elapsed,label:'Early stop'})
    summarise(s)
    load(s,Math.max(0,s.elapsed-.01))
    api.status('Session in this tab. Save a copy via Export.')
  }
  start.onclick=async()=>{
    start.disabled=true;error.textContent=''
    const optics=$('#optics').checked,shen=$('#shen').checked
    for(const el of document.querySelectorAll('#content input,#imports button,#pairWatch'))el.disabled=true
    try{
      if(sourceFile){ctx=new AudioContext();await ctx.resume()}
      if(cancelled)return
      if($('#strap').checked){
        start.textContent='Connecting strap…'
        s.data.strap=[];s.gap.strap=2;s.quality.strap=[]
        await connectStrap(controller.signal,payload=>{
          if(!recording)return
          const t=clockNow()
          s.quality.strap.push([t,payload])
          if(payload?.hr>0&&payload.contact!==false){
            if(t>(s.data.strap.at(-1)?.[0]??-1))s.data.strap.push([t,payload.hr])
            strapStatus='Strap '+payload.hr+' bpm'
          }else strapStatus='Strap contact unavailable'
        },()=>{strapStatus='Strap disconnected';if(recording)s.annotations.push({t:clockNow(),label:strapStatus})},watch)
      }
      if(sourceFile){
        if(cancelled)return
        audio=new Audio();url=URL.createObjectURL(sourceFile);audio.src=url;audio.preload='auto'
        ctx.createMediaElementSource(audio).connect(ctx.destination)
      }
      if(cancelled)return
      if(optics||shen){
        start.textContent='Requesting camera…'
        const acquired=await camera()
        if(cancelled){stopCamera(acquired);return}
        stream=acquired
        stream.getVideoTracks()[0].addEventListener('ended',()=>{if(recording){s.annotations.push({t:clockNow(),label:'Camera disconnected'});finish()}})
        if(shen){
          let stage='Opening the Shen engine'
          const report=label=>{stage=label;start.textContent=stage+'…'}
          const deadline=new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error(stage+' took too long.')),45000)})
          heart=await Promise.race([startHeart(stream,controller.signal,value=>{sdk=value},report),deadline])
          clearTimeout(timeout)
        }
      }
      if(cancelled)return
      $('#title').textContent=shen?'Shen Heart Check':'Recording'
      $('#modal').scrollTop=0
      $('#content').innerHTML='<div class="split"><h2 id="timer"></h2><span class="tag" id="phase"></span></div>'+
        (stream?'<div id="preview" style="max-width:400px"><video muted playsinline></video><canvas id="cam" width="400" height="300"></canvas><small id="previewMode">Camera · RGB</small></div><div class="split"><label><input id="hyperspectral" type="checkbox">Hyperspectral overlay</label><label id="liveBand" hidden><input type="range" min="0" max="30" value="18" id="liveWave" aria-label="Estimated wavelength"><span id="liveNm">580 nm</span></label></div><small>Align your face inside the guide. Colours illustrate an RGB estimate only.</small>':'')+
        (optics?'<div class="row"><button id="snap" class="primary">Capture 31-band cube</button><small id="snapStatus">One frame stays in this tab for review.</small></div>':'')+
        '<div id="streaming"></div><div class="stack"><p id="sensor"></p><p id="trackStatus"></p><small id="last">Keep this tab visible. Press Space to mark frisson*.</small><small>* Frisson means musical chills, sometimes felt as goosebumps.</small></div>'+
        '<div class="row"><button id="tap" class="primary">Mark frisson*</button><button id="finish">End and review</button></div>'
      const canvas=$('#cam'),c=canvas?.getContext('2d',{willReadFrequently:true})
      if(stream){
        $('#hyperspectral').onchange=e=>{
          $('#previewMode').textContent=e.target.checked?'RGB estimate':'Camera · RGB'
          $('#liveBand').hidden=!e.target.checked
        }
        $('#liveWave').oninput=e=>$('#liveNm').textContent=400+10*e.target.value+' nm'
        video=$('video');video.srcObject=stream;await video.play()}
      if(cancelled)return
      const readPatches=makeSampler()
      if(optics){s.optical=initialise(fit?.id);s.data.estimated=[];s.data.redness=[];s.gap.redness=.45;s.quality.rgb=[];s.gap.estimated=.45}
      if(shen){s.data.hr=[];s.quality.shen=[];s.gap.hr=1.5}
      if(optics)$('#snap').onclick=()=>{
        if(!recording||video.readyState<2)return
        const t=clockNow()
        drawVideo(c,video)
        s.cube=createCube(c.getImageData(0,0,400,300),photoFit)
        s.cube.sessionSec=t
        s.annotations.push({t,label:'RGB cube · 31-band estimate'})
        $('#snap').disabled=true
        $('#snapStatus').textContent='Captured at '+clock(t,true)+' · Select View cube after recording.'
      }
      s.musicEnd=audio?570:30
      if(grid){s.music={bpm:grid.bpm,offset:grid.offset,confidence:grid.confidence,method:'onsets-autocorrelation-v1',frames:grid.frames};s.data.pitch=[];s.data.beats=[];s.gap.pitch=.4;s.gap.beats=.4}
      let lastPlot=-1
      const plots=Object.keys(s.data).filter(k=>['strap','hr','estimated','watch'].includes(k))
      $('#streaming').innerHTML=plots.map(k=>'<div><small>'+({hr:'Shen AI',strap:'Polar',estimated:'RGB estimate',watch:'Watch'})[k]+'</small><canvas data-stream="'+k+'"></canvas></div>').join('')
      let lastPhoto=-1,lastPulse=-1,lastMusic=-1,prevFrame=-1,began=false,ended=false,hr='Waiting for signal',quality=''
      recording=true;z.live=true;startAt=performance.now()
      document.addEventListener('keydown',key)
      document.addEventListener('visibilitychange',hidden)
      $('#finish').onclick=finish;$('#tap').onclick=tap
      if(audio){
        for(const event of ['playing','waiting','pause','seeking','seeked','ended','ratechange']){
          audio.addEventListener(event,()=>{
            if(!recording)return
            const t=clockNow()
            const rate=['playing','ratechange','seeked'].includes(event)&&!audio.paused?audio.playbackRate:0
            s.map.push([t,audio.currentTime,rate])
            if(event==='ended'){ended=true;s.musicEnd=t}
          })
        }
      }
      function tick(){
        if(!recording)return
        const t=clockNow()
        if(t>=600){finish();return}
        $('#timer').textContent=clock(t,true)
        $('#phase').textContent=t<30?'Opening rest':t>=570?'Closing rest':audio&&!ended?'Listening':'Silent interval'
        if(audio&&t>=30&&!began&&t<570){
          began=true;s.map.push([t,0,0])
          audio.play().catch(()=>{ended=true;s.musicEnd=30;$('#trackStatus').textContent='Playback blocked. Continuing in silence.'})
        }
        if(audio&&t>=570&&!ended){ended=true;audio.pause()}
        if(audio&&!audio.paused&&grid&&t-lastMusic>=.2){
          lastMusic=t
          const index=Math.floor(audio.currentTime/2)
          if(index!==prevFrame&&grid.frames[index]){
            const frame=grid.frames[index]
            if(prevFrame>=0&&grid.frames[prevFrame]&&Math.abs(frame.level-grid.frames[prevFrame].level)>8)
              s.annotations.push({t,label:'Energy change · section candidate'})
            prevFrame=index
          }
          const time=audio.currentTime,f=grid.pitch[Math.floor(time*5)]
          if(f>0)s.data.pitch.push([t,f])
          if(grid.bpm&&time>=grid.offset)s.data.beats.push([t,1+Math.floor((time-grid.offset)*grid.bpm/60)%64])
          $('#trackStatus').textContent='Track '+clock(time,true)+(grid.bpm?' · '+fmt(grid.bpm,1)+' BPM':'')
        }
        if(stream){
          drawVideo(c,video)
          if(optics){
            if(Math.floor(t*4)>lastPhoto&&video.readyState>=2){
              lastPhoto=Math.floor(t*4)
              const tick=performance.now(),row=readPatches(c,t)
              row.processingMs=performance.now()-tick
              s.optical.rows.push(row)
              const {left,right}=row
              s.quality.rgb.push([t,Math.max(left.clipping,right.clipping)])
              if(left.rgb&&right.rgb){
                const rgb=left.rgb.map((v,k)=>(v+right.rgb[k])/2)
                s.data.estimated.push([t,spectrum(rgb,s.optical.model)])
                const total=rgb[0]+rgb[1]+rgb[2]
                s.data.redness.push([t,rgb[0]/total])
                quality='Both guides sampled · stay aligned'
              }else quality='Excluded · '+(left.reason||right.reason)
            }
          }
          if($('#hyperspectral').checked)c.putImageData(applyOverlay(c.getImageData(0,0,400,300),.72,undefined,+$('#liveWave').value,photoFit),0,0)
          c.beginPath();c.ellipse(200,144,93,129,0,0,2*Math.PI)
          c.strokeStyle='#ffffff85';c.lineWidth=1;c.stroke()
          if(optics){c.strokeStyle='#ffdbab';c.lineWidth=2;for(const side of ['left','right'])c.strokeRect(...guide(side))}
          if(heart&&t-lastPulse>=1){
            lastPulse=t
            try{
              const result=heart()
              s.quality.shen.push([t,result.state])
              hr=result.hr?fmt(result.hr,0)+' bpm · 4 s window':'Waiting for a clear signal'
              if(result.hr)s.data.hr.push([t,result.hr])
            }catch{hr='Shen stopped · gap recorded';heart=null;s.annotations.push({t,label:'Shen stopped'})}
          }
        }
        if(t-lastPlot>=.45){
          lastPlot=t
          for(const plot of api.all('[data-stream]')){
            const k=plot.dataset.stream
            const sample=s.data[k]?.at(-1)
            if(sample&&t-sample[0]>s.gap[k]){
              if(k==='strap')strapStatus='Strap · waiting for data'
              if(k==='watch')watchStatus='Watch · waiting for data'
            }
            timeline(plot,s,k,Math.max(0,t-15),15)
          }
        }
        $('#sensor').textContent=[quality,shen?hr:'',strapStatus,watchStatus].filter(Boolean).join(' · ')
      }
      drawId=setInterval(tick,80);tick()
    }catch(e){
      release()
      if(error.isConnected){
        error.textContent=(e.name==='NotAllowedError'?'Camera permission declined.':e.message)+' No recording started.'
        start.disabled=false;start.textContent='Review source choices';start.onclick=()=>experiment(api,preset)
      }else if($('#content').contains($('#finish'))){api.close();api.status('Camera unavailable. Please try again.')}
    }
  }
}
