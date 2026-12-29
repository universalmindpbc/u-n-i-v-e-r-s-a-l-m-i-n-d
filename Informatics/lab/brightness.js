import {bands} from './spectra.js'
import {combine,metrics} from './illumination-data.js'

// Two matched rounds. Bracket each round with a dark surround and reverse the
// order of the three whites so a steady change in daylight favours neither end.
export const modes=['Dark','Standard','HDR full','HDR edge']
const order=[0,1,2,3,0,3,2,1,0]
export const comparison=order.map(i=>[modes[i],i===1?'#ffffff':'#000000',i])
export const canRequestHDR=()=>window.matchMedia('(dynamic-range: high)').matches
// Self-contained 64 × 64 test signal from tools/crimson-white.mjs.
export const patternURL='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABAEAIAAAB1mzrKAAAABGNJQ1AJEAABTSMj/gAAAAhjTExpAD3zYAA982ARHV7jAAAAcElEQVR42u3RQREAAAzCMFwjCZuTsU+uDpqs+iwWAAAgAAAEAIAAABAAAAIAQAAACAAAAQAgAAAEAIAAABAAAAIAQAAACAAAAQAgAAAEAIAAABAAAAIAQAAACAAAAQAgAAAEAIAAABAAAAIAQAAAaD0f8KMc/ZYHUAAAAABJRU5ErkJggg=='

export const instructions=`
  <p>Which light reaches your cheek? Compare three white patterns twice in about 19 seconds.</p>
  <div class="white-options"><span>Standard</span><span>HDR full</span><span>HDR edge</span></div>
  <p>Choose steady, dim light. Keep brightness and distance fixed. Turn off Apple Edge Light, True Tone and Night Shift if available.</p>
  <small>HDR requests brighter white. The display sets the actual output. The screen alternates between dark and bright. Skip this test if that feels uncomfortable.</small>
  <small id="whiteSupport" role="status" hidden></small>`

// Work in linearised camera RGB. Compare the input rather than the model's
// spectra. Store only spatial averages and timing, never images, in this mode.
export function summarise(frames,times,model){
  const row=combine(frames,model)
  const {mean,curve,clipped,dark}=metrics(row)
  const [r,g,b]=mean
  return {time:times[2],times,curve,clipped,dark,variation:row.variation,
    signal:100*(.2126*r+.7152*g+.0722*b)}
}

export function compare(rows,controls){
  if(rows.length!==order.length||rows.some((r,i)=>!Number.isFinite(r.signal)||
    !Number.isFinite(r.time)||(i>0&&r.time<=rows[i-1].time)))throw Error('Incomplete comparison')
  const adjusted=rows.map(({time,signal},i)=>{
    if(!order[i])return 0
    const a=i<4?rows[0]:rows[4],b=i<4?rows[4]:rows[8]
    return signal-a.signal-(b.signal-a.signal)*(time-a.time)/(b.time-a.time)
  })
  const results=modes.slice(1).map((name,i)=>{
    const first=adjusted[i+1],second=adjusted[7-i]
    return {name,first,second,average:(first+second)/2}
  })
  const issues=[]
  // These are capture checks in camera-scale points, not statistical tests.
  const darks=[0,4,8].map(i=>rows[i].signal)
  if(rows.some(r=>r.clipped>.1))issues.push('Highlights clipped. Lower the brightness.')
  if(rows.some((r,i)=>order[i]&&r.dark>.2))issues.push('The cheek was too dark. Check the box placement.')
  if(rows.some(r=>r.variation>.08))issues.push('The picture changed during a pass. Hold still.')
  if(Math.max(...darks)-Math.min(...darks)>3)issues.push('The dark readings drifted. Try steadier lighting.')
  if(results.some(r=>Math.abs(r.first-r.second)>Math.max(2,.3*Math.abs(r.average))))
    issues.push('The two rounds differed. Repeat at a fixed distance.')
  const fixed=controls.exposure==='fixed'&&controls.whiteBalance==='fixed'
  const ranked=results.slice().sort((a,b)=>b.average-a.average)
  const best=ranked[0]
  const clear=ranked.slice(1).every(r=>best.first-r.first>1&&best.second-r.second>1)
  let headline='No clear difference'
  if(issues.length)headline='Repeat recommended'
  else if(best.average<=1)headline='Little change in the camera image'
  else if(clear)headline=best.name+' led both camera rounds'
  return {results,adjusted,issues,headline,fixed}
}

const signed=x=>(x>=.05?'+':'')+(Math.abs(x)<.05?0:x).toFixed(1)
export function reviewComparison(api,scan,repeat,back,save){
  const {$,show}=api,{rows,exposure,whiteBalance}=scan
  const {results,adjusted,issues,headline,fixed}=compare(rows,scan)
  const peak=Math.max(1,...results.map(r=>Math.abs(r.average)))
  const bars=results.map((r,i)=>`
    <div class="white-reading">
      <div class="split"><strong>${r.name}</strong><b>${signed(r.average)}</b></div>
      <div class="white-rail"><i style="width:${Math.max(0,100*r.average/peak)}%"></i></div>
      <small>Round 1  ${signed(r.first)}   ·   Round 2  ${signed(r.second)}</small>
    </div>`).join('')
  show('Compare brightness','Camera off · Local results',`
    <section class="stack white-review">
      <h3 id="whiteVerdict">${headline}</h3>
      ${issues.map(s=>'<small class="error">'+s+'</small>').join('')}
      <p>Average change from the dark surround, in points on a 0–100 camera scale. Higher means the cheek looked brighter to the camera.</p>
      ${bars}
      <div class="box stack"><strong>Exposure ${exposure} · White balance ${whiteBalance}</strong>
      <small>${fixed?'Both settings reported a lock at the start.':'The camera may have compensated for the light. Treat this as a preview.'} HDR output is unconfirmed. These values do not measure screen brightness in nits or light in lux.</small></div>
      <div class="row"><button class="primary" id="whiteAgain">Repeat comparison</button><button id="whiteExport">Save readings</button></div>
      <small>CSV includes timing, camera readings and 31 estimated band averages for each pass. No photos or video.</small>
      <button class="quiet" id="whiteDone">Back to analysis</button>
    </section>`,false,()=>$('#content').replaceChildren())
  $('#whiteAgain').onclick=repeat
  $('#whiteDone').onclick=back
  $('#whiteExport').onclick=()=>{
    const header=['pass','requested_pattern','sample_1_ms','sample_2_ms','sample_3_ms','sample_4_ms','sample_5_ms','camera_0_100','change_from_dark_points','clipped_fraction','dark_fraction','variation','exposure_at_start','balance_at_start','display_output','estimate_model',...bands.map(n=>'estimated_mean_'+n+'nm')]
    const values=rows.map((r,i)=>[i+1,comparison[i][0],...r.times,r.signal,adjusted[i],r.clipped,r.dark,r.variation,exposure,whiteBalance,'uncalibrated','model_'+scan.model,...r.curve])
    save('crimson-brightness.csv',[header,...values].map(v=>v.join(',')).join('\r\n')+'\r\n','text/csv')
  }
}
