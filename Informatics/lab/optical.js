// No frames are persisted. The two fixed guides are only valid while the user stays aligned.
import {estimate,linear} from './spectra.js'
import {skinModel} from './minho.js'
import {privateId,privateFit} from './research-access.js'
import {cheekModel} from './cheek.js'

const lut=Array.from({length:256},(_,i)=>linear(i/255))
const sides=['left','right']
const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null
const avg=rows=>[0,1,2].map(k=>mean(rows.map(r=>r.rgb[k])))
const point=(name,mirrored)=>(name==='left')===mirrored?154:246
export function guide(name,mirrored=true){return [point(name,mirrored)-18,143,36,36]}
// Record the fit on acquisition. Historical sessions retain their original model.
const models=new Map([skinModel,cheekModel].map(m=>[m.id,m]))
export function spectrum(rgb,id=cheekModel.id){
  const model=id===privateId?privateFit():models.get(id)
  if(id===privateId&&!model)return null
  if(!model)throw Error('Unknown cheek model')
  return estimate(rgb,model)
}
export const cheekLabel=id=>id===privateId?'Hyper-Skin':id===cheekModel.id?'Minho + ISSA':'Minho'

function patch(bytes,previous){
  const sums=[0,0,0],grey=new Float32Array(bytes.length/4)
  let n=0,changed=0,texture=0
  for(let i=0;i<grey.length;i++){
    const j=4*i,r=bytes[j],g=bytes[j+1],b=bytes[j+2]
    const y=(.21*r+.72*g+.07*b)/255
    grey[i]=y
    if(previous)changed+=Math.abs(y-previous[i])
    if(i%36)texture+=Math.abs(grey[i-1]-y)
    if(!bytes[j+3]||Math.max(r,g,b)>=250||Math.min(r,g,b)<=5)continue
    sums[0]+=lut[r];sums[1]+=lut[g];sums[2]+=lut[b];n++
  }
  const clipping=1-n/grey.length,change=changed/grey.length
  const reason=clipping>.2?'clipping':change>.09?'movement or light':null
  return {grey,result:{rgb:reason?null:sums.map(x=>x/n),texture:texture/(35*36),clipping,change,reason}}
}
export function makeSampler(mirrored=true){
  const last={}
  return (context,t)=>{
    const row={t}
    for(const side of sides){
      const {grey,result}=patch(context.getImageData(...guide(side,mirrored)).data,last[side])
      last[side]=grey
      row[side]=result
    }
    return row
  }
}
export function initialise(id=cheekModel.id){
  return {sessionId:crypto.randomUUID(),schema:'crimson/cheeks-v1',model:id,profile:'sRGB-assumed-D65',mirrored:true,
    left:guide('left'),right:guide('right'),samplingHz:4,rows:[],selection:{side:'left',band:18,window:'cursor'}}
}
export function nearestPatch(optical,t){
  const match=optical.rows.reduce((a,r)=>!a||Math.abs(t-r.t)<Math.abs(t-a.t)?r:a,null)
  return match&&Math.abs(match.t-t)<=.26?match:null
}
export function matchEvent(optical,t){
  const r=nearestPatch(optical,t)
  if(!r)return {t,observed:null}
  return {t,observed:r.t,deltaSec:r.t-t,...Object.fromEntries(sides.map(side=>[side,
    r[side].rgb?spectrum(r[side].rgb,optical.model):null]))}
}
function snapshot(optical,start,end,elapsed){
  const rows=optical.rows.filter(r=>r.t>=start&&r.t<end)
  const result={start,end,samples:rows.length,missing:Math.max(0,Math.round((end-start)*4)-rows.length)}
  for(const side of sides){
    const good=rows.filter(r=>r[side].rgb)
    const excluded=rows.length-good.length
    const drift=good.length>=2?Math.abs(mean(good.slice(0,8).map(r=>r[side].rgb[1]))-mean(good.slice(-8).map(r=>r[side].rgb[1]))):null
    const reason=elapsed<end?'incomplete':good.length<60?'insufficient coverage':drift>.08?'lighting drift':null
    const rgb=reason?null:avg(good.map(r=>r[side]))
    result[side]={rgb,curve:rgb?spectrum(rgb,optical.model):null,valid:good.length,excluded,reason,drift}
  }
  return result
}
export function summarise(s){
  if(!s.optical)return
  const o=s.optical
  if(o.model===privateId&&!privateFit()&&o.snapshots)return
  const delays=o.rows.map(r=>r.processingMs).filter(Number.isFinite).sort((a,b)=>a-b)
  const target=Math.ceil(s.elapsed*o.samplingHz)
  o.capture={elapsed:s.elapsed,observed:o.rows.length,missedSlots:Math.max(0,target-o.rows.length),
    rateHz:s.elapsed>0?o.rows.length/s.elapsed:null,patchP95Ms:delays.length?delays[Math.ceil(.95*delays.length)-1]:null}
  o.snapshots={opening:snapshot(o,0,30,s.elapsed),closing:snapshot(o,570,600,s.elapsed)}
  o.events=s.marks.map(t=>matchEvent(o,t))
}
export function restoreOptics(input){
  const o=initialise()
  if(input?.model===privateId&&!privateFit())throw Error('Sign in to Hyper-Skin in Hyperspectral analysis before reopening this session.')
  if(input?.schema!==o.schema||(!models.has(input.model)&&input.model!==privateId)||input.profile!==o.profile||input.mirrored!==true||
    input.samplingHz!==4||!Array.isArray(input.rows)||input.rows.length>2500)throw Error('Incompatible optics')
  if(typeof input.sessionId!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(input.sessionId))throw Error('Invalid session identifier')
  o.sessionId=input.sessionId
  o.model=input.model
  let prev=-1
  const unit=v=>Number.isFinite(v)&&v>=0&&v<=1
  o.rows=input.rows.map(row=>{
    if(!Number.isFinite(row.t)||row.t<0||row.t>600||row.t<=prev)throw Error('Invalid time')
    prev=row.t
    const result={t:row.t}
    if(Number.isFinite(row.processingMs)&&row.processingMs>=0)result.processingMs=row.processingMs
    for(const side of sides){
      const {reason,rgb,clipping,change,texture}=row[side]
      if(![clipping,change,texture].every(unit)||reason!==(clipping>.2?'clipping':change>.09?'movement or light':null)||
        (reason?rgb!==null:!Array.isArray(rgb)||rgb.length!==3||!rgb.every(unit)))throw Error('Invalid patch')
      result[side]={reason,rgb,clipping,change,texture}
    }
    return result
  })
  const {side,band,window}=input.selection
  if(!sides.includes(side)||!Number.isInteger(band)||band<0||band>30||!['opening','cursor','closing'].includes(window))throw Error('Invalid selection')
  o.selection={side,band,window}
  return o
}

// A report contains already registered pairs. Re-check compatibility against the original
// local samples. Do not convert arbitrary CSV readings to reference observations.
export function readPairs(o,report){
  if(report?.schema!=='crimson/reference-v1'||report.session_id!==o.sessionId||report.browser_model!==o.model||
    report.units!=='reflectance'||!Array.isArray(report.bands_nm)||report.bands_nm.length!==31||
    report.bands_nm.some((nm,i)=>nm!==400+10*i)||!Array.isArray(report.pairs)||
    !report.pairs.length||report.pairs.length>o.rows.length*2||report.pairs.length!==report.accepted||
    !Number.isFinite(report.limits?.max_time_s)||report.limits.max_time_s<=0||report.limits.max_time_s>.26||
    !/^cal-[0-9a-f]{16}$/.test(report.model))throw Error('This reference does not match the session, wavelength grid or model.')
  const frames=new Map(o.rows.map(r=>[r.t,r])),seen=new Set()
  if(o.model===privateId&&!privateFit())throw Error('Sign in to Hyper-Skin to compare these readings.')
  const valid=a=>Array.isArray(a)&&a.length===31&&a.every(x=>x===null||Number.isFinite(x)&&x>=0&&x<=1)
  const pairs=report.pairs.map(({side,t,delta_sec,measured,browser,predicted})=>{
    const key=side+'-'+t
    const rgb=frames.get(t)?.[side]?.rgb
    if(!sides.includes(side)||!rgb||seen.has(key)||!Number.isFinite(delta_sec)||Math.abs(delta_sec)>report.limits.max_time_s||
      !valid(measured)||measured.filter(Number.isFinite).length<2||!valid(browser)||!valid(predicted)||
      predicted.includes(null)||browser.includes(null)||spectrum(rgb,o.model).some((v,i)=>Math.abs(v-browser[i])>1e-6))
      throw Error('Check the reference timing, cheek selection and sample values.')
    seen.add(key)
    return {side,t,delta_sec,measured,predicted}
  })
  return {model:report.model,pairs}
}
