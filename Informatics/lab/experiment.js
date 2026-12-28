import {connectStrap} from './strap.js'
import {fresh,clock} from './session.js'
import {camera,stopCamera,drawVideo,rgbRegion,applyOverlay} from './lens.js'
import {estimate} from './spectra.js'
import {fmt} from './charts.js'

const sdkBase='/vogue/iam/research/vendor/shenai-sdk/'
const code=v=>v?.value??v
export async function startHeart(stream,signal,onSDK){
  if(!crossOriginIsolated||!window.SharedArrayBuffer)throw Error('Shen needs an isolated browser window.')
  const shen=await import(sdkBase+'index.mjs')
  const sdk=await shen.default({enableErrorReporting:false,enablePreloadDisplay:false,
    locateFile:path=>new URL(sdkBase+path,location.origin).href})
  if(signal.aborted){sdk.deinitialize?.();throw Error('Cancelled')}
  onSDK(sdk)
  const response=await fetch('/vogue/iam/api/shen-token.php',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:'{}',signal})
  const {token}=await response.json()
  if(!response.ok||!token)throw Error('Shen access unavailable.')
  const preset=shen.MeasurementPreset.INFINITE_HR
  if(!preset)throw Error('Continuous mode unavailable.')
  await new Promise((resolve,reject)=>{
    const settings={measurementPreset:preset,onboardingMode:shen.OnboardingMode.HIDDEN,precisionMode:shen.PrecisionMode.STRICT,
      operatingMode:shen.OperatingMode.POSITIONING,showUserInterface:false,enableSummaryScreen:false,enableStartAfterSuccess:false}
    sdk.initialize(token,crypto.randomUUID(),settings,result=>{
      if(code(result)===code(shen.InitializationResult.OK))resolve()
      else reject(Error('Shen did not authorise the scan.'))
    })
  })
  signal.throwIfAborted()
  sdk.setMediaStream(stream,true)
  sdk.setMeasurementPreset(preset)
  if(code(sdk.getMeasurementPreset())!==code(preset))throw Error('Plan did not confirm continuous heart rate.')
  sdk.setOperatingMode(shen.OperatingMode.MEASURE)
  return ()=>{
    const state=code(sdk.getMeasurementState()),states=shen.MeasurementState
    if([states.FAILED,states.FINISHED].some(v=>code(v)===state))throw Error('Shen ended the scan early.')
    const hr=sdk.getHeartRate4s()
    return {hr:state===code(states.RUNNING_SIGNAL_GOOD)&&Number.isFinite(hr)&&hr>0?hr:null,state}
  }
}
export function experiment(api,heartCheck=false){
  const {$,show,load,state:z}=api
  let stream=null,sdk=null,video,heart,ctx,audio,url,worker,drawId,timeout,recording=false,cancelled=false
  const controller=new AbortController()
  const s=fresh()
  let sourceFile=null,grid=null,strapStatus=''
  function release(){
    if(recording){
      s.elapsed=clockNow()
      s.musicEnd=Math.min(s.musicEnd,Math.max(30,s.elapsed))
      for(const k of Object.keys(s.data))if(!s.data[k].length)delete s.data[k]
    }
    cancelled=true;recording=false;z.live=false;z.endRecording=null
    clearInterval(drawId);clearTimeout(timeout);controller.abort()
    worker?.terminate();stopCamera(stream);stream=null
    if(video){video.pause();video.srcObject=null}
    try{sdk?.deinitialize?.()}catch{}
    if(audio){audio.pause();audio.removeAttribute('src');audio.load()}
    if(url)URL.revokeObjectURL(url)
    ctx?.close().catch(()=>{})
    document.removeEventListener('keydown',key)
    document.removeEventListener('visibilitychange',hidden)
    if(s.elapsed>0)z.local=s
  }
  show('New experiment','Private · 10 minutes',
    '<p>Run a local timing rehearsal or an authorised sensor test. Start with 30 seconds of rest, listen for up to nine minutes, then allow 30 seconds to close.</p>'+
    '<div class="box"><h3>Optional sources</h3><label><input type="checkbox" id="optics"> Camera · estimated spectrum from one guided cheek patch</label>'+
    '<label><input type="checkbox" id="strap" '+(navigator.bluetooth?'':'disabled')+'> Polar or compatible Bluetooth strap · heart rate and RR intervals</label>'+
    (!navigator.bluetooth?'<small>Web Bluetooth unavailable here. Use a timed CSV import for strap data.</small>':'')+
    '<label><input type="checkbox" id="shen"> Shen · continuous heart rate trial</label>'+
    '<small>During a camera session, toggle Hyperspectral for a false-colour simulation. The colour layer never enters the sensor input.</small>'+
    '<small>Shen needs a camera, online authorisation and a compatible plan. A trial may consume a scan. No HRV or hormone measurement is implied.</small>'+
    '<div class="row"><label class="file">Choose your recording<input type="file" id="audio" accept="audio/*" hidden></label><small id="track">Silent rehearsal</small></div>'+
    '<small>Use only recordings you have permission to analyse. Music stays on this device. You can import EEG, ECG and reference data later in the session library.</small></div>'+
    '<label><input type="checkbox" id="consent"> I have permission for this test and consent to the selected processing.</label>'+
    '<small>Destination is this tab only. Starting a new session replaces your last local session on completion. Save any previous results first. No video or audio is stored in an export.</small>'+
    '<button id="start" disabled class="primary">Start experiment</button><p id="error" class="error" role="status"></p>',false,release)
  if(heartCheck){$('#shen').checked=true;$('#title').textContent='Shen Heart Check'}
  const start=$('#start'),error=$('#error')
  let analysing=false
  function allow(){start.disabled=analysing||!$('#consent').checked}
  $('#consent').onchange=allow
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
    load(s,Math.max(0,s.elapsed-.01))
    api.status('Session in this tab. Save a copy via Export.')
  }
  start.onclick=async()=>{
    start.disabled=true;error.textContent=''
    const optics=$('#optics').checked,shen=$('#shen').checked
    for(const el of document.querySelectorAll('#content input'))el.disabled=true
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
        },()=>{strapStatus='Strap disconnected';if(recording)s.annotations.push({t:clockNow(),label:strapStatus})})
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
          start.textContent='Checking continuous Shen access…'
          heart=await Promise.race([startHeart(stream,controller.signal,value=>{sdk=value}),new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error('Shen timed out.')),45000)})])
          clearTimeout(timeout)
        }
      }
      if(cancelled)return
      $('#title').textContent=shen?'Shen Heart Check':'Recording'
      $('#content').innerHTML='<div class="split"><h2 id="timer"></h2><span class="tag" id="phase"></span></div>'+
        (stream?'<div id="preview" style="max-width:400px"><video muted playsinline></video><canvas id="cam" width="400" height="300"></canvas><small id="previewMode">Camera · RGB</small></div><div class="split"><label><input id="hyperspectral" type="checkbox">Hyperspectral simulation</label><label id="liveBand" hidden><input type="range" min="0" max="30" value="18" id="liveWave" aria-label="Simulated wavelength"><span id="liveNm">580 nm</span></label></div><small>Align your face inside the guide. Colours illustrate an RGB estimate only.</small>':'')+
        '<div class="stack"><p id="sensor"></p><p id="trackStatus"></p><small id="last">Keep this tab visible. Press Space to mark frisson.</small></div>'+
        '<div class="row"><button id="tap" class="primary">Mark frisson</button><button id="finish">End and review</button></div>'
      const canvas=$('#cam'),c=canvas?.getContext('2d',{willReadFrequently:true})
      if(stream){
        $('#hyperspectral').onchange=e=>{
          $('#previewMode').textContent=e.target.checked?'Simulation · RGB estimate':'Camera · RGB'
          $('#liveBand').hidden=!e.target.checked
        }
        $('#liveWave').oninput=e=>$('#liveNm').textContent=400+10*e.target.value+' nm'
        video=$('video');video.srcObject=stream;await video.play()}
      if(cancelled)return
      if(optics){s.data.estimated=[];s.data.redness=[];s.gap.redness=.45;s.quality.rgb=[];s.gap.estimated=.45}
      if(shen){s.data.hr=[];s.quality.shen=[];s.gap.hr=1.5}
      s.musicEnd=audio?570:30
      if(grid){s.music={bpm:grid.bpm,offset:grid.offset,confidence:grid.confidence,method:'onsets-autocorrelation-v1',frames:grid.frames};s.data.pitch=[];s.data.beats=[];s.gap.pitch=.4;s.gap.beats=.4}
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
            if(t-lastPhoto>=.25){
              lastPhoto=t
              const {rgb,clipped}=rgbRegion(c)
              s.quality.rgb.push([t,clipped])
              quality=clipped<.2?'Align your cheek with the guide':'Patch clipped · excluded'
              if(clipped<.2&&video.readyState>=2){
                s.data.estimated.push([t,estimate(rgb)])
                const total=rgb[0]+rgb[1]+rgb[2]
                if(total>0)s.data.redness.push([t,rgb[0]/total])
              }
            }
          }
          if($('#hyperspectral').checked)c.putImageData(applyOverlay(c.getImageData(0,0,400,300),.72,undefined,+$('#liveWave').value),0,0)
          c.beginPath();c.ellipse(200,144,93,129,0,0,2*Math.PI)
          c.strokeStyle='#ffffff85';c.lineWidth=1;c.stroke()
          if(optics){c.strokeStyle='#ffdbab';c.lineWidth=2;c.strokeRect(136,143,36,36)}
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
        $('#sensor').textContent=[quality,shen?hr:'',strapStatus].filter(Boolean).join(' · ')
      }
      drawId=setInterval(tick,80);tick()
    }catch(e){
      release()
      if(error.isConnected){
        error.textContent=(e.name==='NotAllowedError'?'Camera permission declined.':e.message)+' No recording started.'
        start.disabled=false;start.textContent='Review source choices';start.onclick=()=>experiment(api)
      }else if($('#content').contains($('#finish'))){api.close();api.status('Camera unavailable. Please try again.')}
    }
  }
}
