import {bell,clamp,estimate,exampleCurve,project} from './spectra.js'
export const pad=n=>String(n).padStart(2,'0')
export function clock(t,ms=false){
  const c=Math.round(Math.abs(t)*100)
  return (t<0?'−':'')+pad(Math.floor(c/6000))+':'+pad(Math.floor(c/100)%60)+(ms?'.'+pad(c%100):'')
}
export const ids=['eeg','ecg','hr','measured','estimated','response','beats','pitch']
export const lanes={
  eeg:['EEG','Muse S Athena','µV','#8fd9ef','brain','Scalp voltage. A transient can also reflect movement or a blink.'],
  ecg:['ECG','Polar H10','mV','#ff889c','pulse','Electrical activity from a chest strap. Inspect the beat shape at high zoom.'],
  hr:['Heart rate','Shen rPPG','bpm','#fab982','heart','A camera estimate over a rolling window. It cannot establish a hormone level.'],
  measured:['Measured HSI','Lab camera','rel.','#88dfce','layers','A time series of spectra from a selected region. Wavelength increases upwards.'],
  estimated:['Estimated HSI','RGB · 31 bands','rel.','#78bffc','aperture','A model maps three colour channels to a possible spectrum. Several spectra can produce the same RGB.'],
  response:['Audience','Frisson markers','%','#ebc9ff','people','Each simulated listener counts once within five seconds on either side of the selected time.'],
  beats:['Beat grid','Music Atlas','/ 64','#e5cf93','beats','Position in a 64-beat cycle. The 64-bar Atlas cycle is tracked separately.'],
  pitch:['Pitch','Musicology','Hz','#bad79a','wave','The strongest repeating pitch in a short analysis window. Complex mixtures can make this estimate uncertain.'],
  value:['Value','Immersion','score','#ceaff9','wave','Imported vendor score. Molecular interpretation remains a research hypothesis.'],
  safety:['Psychological safety','Immersion','score','#9bd4df','heart','Imported vendor score. No hormone concentrations are measured.'],
  strap:['Strap HR','Bluetooth','bpm','#e9a9ff','heart','Heart rate from a paired Bluetooth strap. RR values in the JSON retain their packet arrival time. Raw ECG requires a separate recording.'],
  redness:['Red fraction','Cheek patch','ratio','#ff9eae','aperture','Red divided by total linear RGB for the guided patch. Light, skin tone, camera settings and movement affect this descriptive feature. It cannot establish inflammation.'],
  hrv:['HRV','ECG · RMSSD','ms','#bad79a','pulse','Imported ECG interval variability. Preserve the analysis window with the record.'],
  bp:['Systolic BP','Reference','mmHg','#e5cf93','pulse','Time-stamped imported systolic blood pressure. No interpolation across gaps.']
}
export const sim=(p=1,visit=1)=>({
  id:'P'+String(p).padStart(3,'0')+' · V'+visit, p,visit,source:'simulation',duration:600,offset:30,
  marks:p%9===0?[]:[246+(p===1?0:Math.round(12*Math.sin(p*21)+5*Math.sin(p*2.7)))+2*(visit-1),...(p%4===0?[247]:[]),...(p%5===0?[425+p%30]:[])].sort((a,b)=>a-b),
  data:{},annotations:[],quality:{},map:[],musicEnd:570
})
export const cohort=Array.from({length:100},(_,i)=>sim(i+1))
export const isSim=s=>s.source==='simulation'
export function songTime(s,t){
  if(t<s.offset||t>=s.musicEnd)return null
  if(!s.map.length)return t-s.offset
  const p=nearestBefore(s.map,t)
  if(!p||!p[2])return null
  return p[1]+(t-p[0])*p[2]
}
export function nearestBefore(rows,t){
  let l=0,h=rows.length
  while(l<h){let m=(l+h)>>>1;if(rows[m][0]<=t)l=m+1;else h=m}
  return rows[l-1]
}
export function sample(s,key,t){
  if(t<0||t>s.duration)return null
  if(key==='response'){
    if(!isSim(s))return s.marks.some(x=>Math.abs(t-x)<.5)?1:0
    return cohort.filter(u=>u.marks.some(m=>Math.abs(m-t)<=5)).length
  }
  const time=songTime(s,t)
  if(['beats','pitch'].includes(key)&&time===null)return null
  if(!isSim(s)){
    const row=nearestBefore(s.data[key]||[],t)
    return row&&t-row[0]<=(s.gap?.[key]??(key==='hr'?1.6:.5))?row[1]:null
  }
  const {p,visit}=s, u=t-30, sh=(p%7-1)*.6+visit-1
  const g=bell(u,220+sh,5), b=bell(u,220+sh,18), v=u+p*.73
  if(key==='eeg'){
    if(p%11===0||u>322&&u<331)return null
    return (Math.sin(v*39.7)*.5+Math.sin(v*21.15)*.25+Math.sin(v*138.4)*.35+Math.sin(v*278.1)*g)*
        (12+6*Math.sin(v*.083)+26*g+11*bell(u,94,9)+14*bell(u,401,11))+Math.sin(v*4)*3
  }
  if(key==='ecg'){
    if(p%8===0)return null
    const f=(t*1.19+.23*Math.sin(.52*v)+.62*Math.sin(v*.14)+.16*Math.sin(v*1.43)+2.8*Math.tanh((u-218-sh)/10))%1
    return (.13*bell(f,.15,.03)-.18*bell(f,.27,.018)+1.02*bell(f,.31,.015)-.26*bell(f,.35,.022)+.23*bell(f,.55,.062))*(.78+.21*Math.sin(v*.46)+.3*g)+.03*Math.sin(v*23)
  }
  if(key==='hr')return u>360&&u<371||p%13===0&&Math.abs(u-220)<12?null:
    69+3.1*Math.sin(v*.082)+2.7*Math.sin(v*.21)+.92*Math.sin(v*.79)+15*b-9*bell(u,248,11)+7*bell(u,99,9)+5*bell(u,403,9)+p%8
  if(key==='measured'||key==='estimated'){
    if(key==='measured'&&p%6===0)return null
    const curve=exampleCurve(u,p)
    return key==='estimated'?estimate(project(curve)):curve
  }
  if(key==='beats')return 1+Math.floor(time*2)%64
  if(key==='pitch')return 220+25*Math.sin(time*.1)+16*Math.sin(time*.38)+89*b+30*Math.sin(time*.024)+6*Math.sin(time*1.8)
  return null
}
export const mean=x=>x.length?x.reduce((a,b)=>a+b,0)/x.length:null
export function numeric(s,id,t,band=18){
  const y=sample(s,id,t)
  return Array.isArray(y)?y[band]:y
}
export function windowStats(s,id,t,radius,band=18){
  const a=[]
  for(let i=-20;i<=20;i++){
    const v=numeric(s,id,t+radius*i/20,band)
    if(Number.isFinite(v))a.push(v)
  }
  return {mean:mean(a),min:a.length?Math.min(...a):null,max:a.length?Math.max(...a):null,valid:a.length,total:41}
}
export function group(t,align='song',radius=5,band=18){
  const rows=cohort.map(s=>{
    let center=t
    if(align==='tap')center=s.marks[0]
    if(align==='heart'){
      center=null
      let best=-Infinity
      for(let j=-15;j<=15;j++){
        const v=sample(s,'hr',t+j)
        if(Number.isFinite(v)&&v>best){best=v;center=t+j}
      }
    }
    if(align==='shuffle')center=30+((Math.max(0,t-30)+s.p*137)%540)
    if(!Number.isFinite(center))return {}
    return Object.fromEntries(['eeg','ecg','hr','measured','estimated'].map(k=>{
      const v=windowStats(s,k,center,radius,band)
      return [k,v.valid>=33?v.mean:null]
    }))
  })
  return Object.fromEntries(['eeg','ecg','hr','measured','estimated'].map(k=>{
    const values=rows.map(r=>r[k]).filter(Number.isFinite)
    const avg=mean(values),sd=values.length>1?Math.sqrt(values.reduce((a,v)=>a+(v-avg)**2,0)/(values.length-1)):null
    return [k,{mean:avg,sd,included:values.length,excluded:100-values.length}]
  }))
}
export function fresh(){return {id:'Local session',source:'local',duration:600,offset:30,musicEnd:570,marks:[],annotations:[],data:{},gap:{},quality:{},map:[]}}
export function addRows(s,k,rows){
  if(!Object.hasOwn(lanes,k)||k==='response'||!Array.isArray(rows)||!rows.length)throw Error('Unknown channel or empty rows.')
  let prev=-1
  const hsi=['measured','estimated'].includes(k)
  const ok=rows.every(row=>{
    if(!Array.isArray(row)||row.length!==2)return false
    const [t,v]=row
    if(!Number.isFinite(t)||t<0||t>s.duration||t<=prev)return false
    prev=t
    return hsi?Array.isArray(v)&&v.length===31&&v.some(Number.isFinite)&&v.every(x=>x===null||Number.isFinite(x)):Number.isFinite(v)
  })
  if(!ok)throw Error('Check time order, values and the 600-second limit.')
  s.data[k]=rows
  const deltas=rows.slice(1,101).map((r,i)=>r[0]-rows[i][0]).sort((a,b)=>a-b)
  s.gap[k]=Math.min(1.6,1.8*(deltas[Math.floor(deltas.length/2)]||.05))
}
export function readSession(o){
  if(o?.schema!=='crimson/session-v1'||o.source==='simulation'||!o.data||!Array.isArray(o.marks)||!o.marks.every(x=>Number.isFinite(x)&&x>=0&&x<=600))throw Error('Choose a local Crimson session file.')
  const s=fresh()
  if(o.music&&Array.isArray(o.music.frames))s.music=o.music
  if(Number.isFinite(o.elapsed))s.elapsed=o.elapsed
  for(const [k,v] of Object.entries(o.data))addRows(s,k,v)
  if(Array.isArray(o.map)&&o.map.every((p,i)=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)&&(!i||p[0]>=o.map[i-1][0])))s.map=o.map
  if(Number.isFinite(o.musicEnd)&&o.musicEnd>=30&&o.musicEnd<=570)s.musicEnd=o.musicEnd
  s.marks=o.marks.slice()
  s.source='import'
  s.quality=o.quality||{}
  s.annotations=(o.annotations||[]).filter(a=>Number.isFinite(a.t)&&typeof a.label==='string').slice(0,2000)
  return s
}
