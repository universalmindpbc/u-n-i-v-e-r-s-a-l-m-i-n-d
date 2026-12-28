// A visual comparison of musical cues. Neither curve measures the listener.
import {names,demoNote} from './atlas.js'
import {isSim,songTime} from './session.js'

const triads=new Map()
names.forEach((name,root)=>{
  for(const third of [3,4]){
    const chord=name+(third===4?' major':' minor')
    triads.set(chord,{chord,root,major:third===4,tones:[root,(root+third)%12,(root+7)%12]})
  }
})
// Hypothetical harmony for the silent C-major exercise. Independent of all markers.
const exercise=[
  ['A minor','A minor','F major','F major','D minor','D minor','A minor','A minor'],
  ['C major','A minor','G major','C major','F major','F major','G major','G major'],
  ['F major','C major','A minor','D minor','F major','D minor','G major','G major'],
  ['D minor','G major','C major','F major','C major','F major','D minor','G major']
]
const cache=new WeakMap()
function describeFrame(raw,previous){
  const c=triads.get(raw?.chord)
  if(!c)return null
  const {chord,root,major}=c
  const arrival=previous?previous.major&&(root-previous.root+12)%12===5:null
  const outside=Number.isFinite(raw.outside)&&raw.outside>=0&&raw.outside<=1?raw.outside:null
  const texture=['together','successive','repeated'].includes(raw.texture)?raw.texture:null
  return {chord,root,major,arrival,outside,texture}
}
export function phrases(s){
  const demo=isSim(s),raw=s.music?.frames
  if(!demo&&!raw?.length)return []
  const key=demo?s:raw
  if(cache.has(key))return cache.get(key)
  const list=[]
  for(let i=0;i<(demo?270:Math.min(270,raw.length));i++){
    let f=raw?.[i]
    if(demo){
      const section=exercise[[0,2,3,1,2,0,3][Math.floor(i/24)%7]]
      const chord=i%12<4?'C major':section[i%12-4],tones=triads.get(chord).tones
      const notes=Array.from({length:4},(_,j)=>demoNote(i*2+j*.5)%12)
      f={chord,outside:notes.filter(n=>!tones.includes(n)).length/4,texture:i%12<4?'successive':null}
    }
    list.push(describeFrame(f,list[i-1]))
  }
  cache.set(key,list)
  return list
}
export const textures={together:'Block chord candidate',successive:'Arpeggio candidate',repeated:'Repeated arpeggio candidate'}
export function harmonyAt(s,t){
  const time=songTime(s,t),frames=phrases(s)
  if(time===null||time<0||time>=2*frames.length)return null
  const index=Math.floor(time/2),now=frames[index],prior=frames[index-1]
  const start=Math.max(0,index-7),recent=frames.slice(start,index+1)
  const major=recent.filter(f=>f?.major).length,minor=recent.filter(f=>f&&!f.major).length
  // Root interval is ascending and octave-folded. Skip gaps and intervening minor chords.
  let pair=null
  if(now?.major)for(let i=index-1;i>=start&&frames[i]?.major;i--){
    const from=frames[i]
    if(from.root===now.root)continue
    const steps=(now.root-from.root+12)%12
    pair={from:from.chord,to:now.chord,steps,ratio:2**(steps/12)}
    break
  }
  return {now,prior,pair,major,minor,unknown:recent.length-major-minor,frames:recent,first:start*2,
    texture:textures[now?.texture]||'Texture uncertain'}
}
// Zooming in removes the overview smoothing. Missing observations always break the line.
export const radiusFor=span=>span>=300?15:span>=120?8:span>=60?5:0
export function phrasePoint(frames,time,key,radius=0){
  if(time===null||time<0)return null
  const i=Math.floor(time/2),value=frames[i]?.[key]
  if(value==null)return null
  if(radius){
    let sum=0,weight=0
    for(const direction of [-1,1]){
      for(let j=direction===1?i:i-1;frames[j]?.[key]!=null;j+=direction){
        const d=Math.abs(j*2+1-time)
        if(d>=radius)break
        const w=1+Math.cos(Math.PI*d/radius)
        sum+=Number(frames[j][key])*w;weight+=w
      }
    }
    return sum/weight
  }
  const phase=time/2-i-.5
  const neighbour=frames[i+Math.sign(phase)]?.[key]
  return Number(value)+(Number(neighbour??value)-Number(value))*(1-Math.cos(Math.PI*phase))/2
}
export function hasCues(s){
  return phrases(s).some(f=>f&&(f.outside!=null||f.arrival!=null))
}
