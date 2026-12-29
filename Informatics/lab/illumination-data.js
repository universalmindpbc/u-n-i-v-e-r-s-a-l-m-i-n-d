// A scan contains six independent RGB-derived estimates, never a measured light spectrum.
// Retain median cheek pixels for research comparisons, never video or model coefficients.
import {createCube,bands,linear} from './spectra.js'

export const width=64, height=48, samples=5
export const steps=[
  ['Ambient','#000000'],['White','#ffffff'],['Red','#ff0000'],
  ['Green','#00ff00'],['Blue','#0000ff'],['White repeat','#ffffff']
]
const size=width*height, headerBytes=4096
export const scanBytes=headerBytes+steps.length*size*(3+4*bands.length)
const schema='crimson/illumination-v1'
const levels=Array.from({length:256},(_,i)=>linear(i/255))

// Quantify within-step variation on the same patch. No comparison across colours here.
export function combine(frames,model){
  if(frames.length!==samples||frames.some(f=>f.length!==4*size))throw Error('Incomplete sample')
  const rgba=new Uint8ClampedArray(4*size),rgb=new Uint8Array(3*size)
  const values=new Uint8Array(samples)
  let variation=0
  for(let p=0;p<size;p++){
    rgba[4*p+3]=255
    for(let k=0;k<3;k++){
      const j=4*p+k
      for(let f=0;f<samples;f++)values[f]=frames[f][j]
      values.sort()
      rgba[j]=rgb[p*3+k]=values[2]
      variation+=values[4]-values[0]
    }
  }
  const cube=createCube({width,height,data:rgba},model,1)
  return {rgb,data:cube.data,variation:variation/(size*3*255)}
}

export function metrics(row){
  const mean=[0,0,0],curve=bands.map(()=>0)
  let dark=0,clipped=0
  for(let p=0;p<size;p++){
    const j=p*3,max=Math.max(row.rgb[j],row.rgb[j+1],row.rgb[j+2])
    if(max<12)dark++
    if(max>=252)clipped++
    for(let k=0;k<3;k++)mean[k]+=levels[row.rgb[j+k]]/size
    for(let k=0;k<curve.length;k++)curve[k]+=row.data[p*curve.length+k]/size
  }
  return {curve,mean,dark:dark/size,clipped:clipped/size}
}

// These are capture warnings, not thresholds for biological effects.
export function checks(rows,stats){
  const warnings=[]
  const names=where=>steps.filter((_,i)=>where(stats[i],rows[i])).map(s=>s[0]).join(', ')
  const dark=names(s=>s.dark>.2),clipped=names(s=>s.clipped>.1)
  const unstable=names((s,r)=>r.variation>.08)
  if(dark)warnings.push('Too dark ('+dark+'). Try gentle, steady room light.')
  if(clipped)warnings.push('Overexposed ('+clipped+'). Reduce glare or brightness.')
  if(unstable)warnings.push('Movement or changing light ('+unstable+'). Hold still and repeat.')
  const a=rows[1].rgb,b=rows[5].rgb
  let drift=0
  for(let i=0;i<a.length;i++)drift+=Math.abs(a[i]-b[i])
  drift/=255*a.length
  if(drift>.06)warnings.push('The two white passes differ. Check your position and room light.')
  const weak=names((s,r)=>{
    const i=rows.indexOf(r)
    if(i<2||i>4)return false
    const chroma=v=>v[i-2]/Math.max(.001,v[0]+v[1]+v[2])
    return chroma(s.mean)-chroma(stats[1].mean)<.025
  })
  if(weak)warnings.push('Weak screen colour ('+weak+'). Move out of daylight and disable adaptive screen colours.')
  return {drift,warnings}
}

// Fixed layout, six small patches. RGB is 8-bit sRGB followed by interleaved Float32 bands.
export function packScan(scan){
  const {rows,...info}=scan
  const metadata={...info,schema,source:'estimated',units:'relative',wavelengths:bands,width,height,
    layout:'rgb8 then float32le, row-major per light',samples,method:'per-channel median',
    timeUnit:'ms since scan start',guide:'400x300 mirrored centre crop',
    illumination:'visible display RGB requests, uncalibrated',
    steps:rows.map(({times,variation},i)=>({light:steps[i][0],display:steps[i][1],times,variation}))}
  const encoded=new TextEncoder().encode(JSON.stringify(metadata))
  if(encoded.length>=headerBytes)throw Error('Scan metadata too large')
  const header=new Uint8Array(headerBytes)
  header.set(encoded)
  return new Blob([header,...rows.flatMap(r=>[r.rgb,r.data])],{type:'application/octet-stream'})
}
export function unpackScan(buffer){
  const require=ok=>{if(!ok)throw Error('Invalid illumination scan')}
  require(buffer.byteLength===scanBytes)
  const head=new Uint8Array(buffer,0,headerBytes)
  const end=head.indexOf(0)
  require(end>0)
  const m=JSON.parse(new TextDecoder().decode(head.subarray(0,end)))
  require(m.schema===schema&&m.source==='estimated'&&m.units==='relative'&&m.width===width&&m.height===height&&
    m.samples===samples&&Array.isArray(m.steps)&&m.steps.length===steps.length&&JSON.stringify(m.wavelengths)===JSON.stringify(bands))
  const {model,point,exposure,whiteBalance}=m
  require(typeof model==='string'&&/^[a-z0-9_.-]{1,64}$/i.test(model)&&
    Array.isArray(point)&&point.length===2&&point.every((v,i)=>Number.isInteger(v)&&v>=(i?24:32)&&v<=(i?276:368))&&
    [exposure,whiteBalance].every(v=>['fixed','automatic','unknown'].includes(v)))
  let offset=headerBytes,last=-1
  const rows=m.steps.map(({light,display,times,variation},i)=>{
    require(light===steps[i][0]&&display===steps[i][1]&&Number.isFinite(variation)&&variation>=0&&variation<=1)
    require(Array.isArray(times)&&times.length===samples)
    for(const t of times){require(Number.isInteger(t)&&t>last&&t<60000);last=t}
    const rgb=new Uint8Array(buffer,offset,size*3)
    offset+=rgb.byteLength
    const data=new Float32Array(buffer,offset,size*bands.length)
    offset+=data.byteLength
    require(data.every(v=>Number.isFinite(v)&&v>=0&&v<=1))
    return {times,variation,rgb,data}
  })
  return {model,point,exposure,whiteBalance,rows}
}
