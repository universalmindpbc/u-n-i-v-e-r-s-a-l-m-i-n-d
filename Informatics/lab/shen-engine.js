const sdkBase='/vogue/iam/research/vendor/shenai-sdk/'
const code=v=>v?.value??v
// Executed only in the dedicated SDK document. No tokens or frames cross the network via postMessage.
window.startHeart=async (stream,signal,onSDK,progress)=>{
  progress('Loading the Shen SDK')
  if(!crossOriginIsolated||!window.SharedArrayBuffer)throw Error('Shen needs an isolated browser window.')
  const shen=await import(sdkBase+'index.mjs')
  signal.throwIfAborted()
  progress('Preparing the camera engine')
  const sdk=await shen.default({enableErrorReporting:false,enablePreloadDisplay:false,
    locateFile:(path,prefix)=>path==='shenai_sdk.wasm'?sdkBase+path+'?v=3.1.9-fb17342b16ff':new URL(path,prefix||import.meta.url).href})
  if(signal.aborted){sdk.deinitialize?.();throw Error('Cancelled')}
  onSDK(sdk)
  const preset=shen.MeasurementPreset.INFINITE_HR
  if(!preset)throw Error('Continuous mode unavailable.')
  progress('Requesting Shen access')
  const response=await fetch('/vogue/iam/api/shen-token.php',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:'{}',signal})
  const {token}=await response.json().catch(()=>({}))
  if(!response.ok||!token)throw Error('Shen access unavailable (HTTP '+response.status+').')
  signal.throwIfAborted()
  progress('Authorising continuous heart rate')
  await new Promise((resolve,reject)=>{
    const settings={measurementPreset:preset,onboardingMode:shen.OnboardingMode.HIDDEN,precisionMode:shen.PrecisionMode.STRICT,
      operatingMode:shen.OperatingMode.POSITIONING,showUserInterface:false,enableSummaryScreen:false,enableStartAfterSuccess:false}
    sdk.initialize(token,crypto.randomUUID(),settings,result=>{
      if(code(result)===code(shen.InitializationResult.OK))resolve()
      else reject(Error('Shen did not authorise the scan.'))
    })
  })
  signal.throwIfAborted()
  progress('Connecting the camera')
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
