// Music Atlas M9 P24. The 64-beat overlay is an explicit timing convention.
export const alpha=[9,1,1,2,3,5,8,4,3,7,1,8,9,8,8,7,6,4,1,5,6,2,8,1]
export const gamma=[24,4,8,12,16,20]
export const beta=gamma.map((_,i)=>alpha.slice(i*4+1,i*4+4).reduce((s,v)=>s+v,0)%9)
export const names=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B']
export const midi=hz=>hz>0?Math.round(69+12*Math.log2(hz/440)):null
export const note=n=>Number.isFinite(n)?names[(n%12+12)%12]+(Math.floor(n/12)-1):'—'
export function position(absolute){
  if(!Number.isInteger(absolute)||absolute<1)return null
  const i=absolute%24,j=Math.floor(i/4)
  return {absolute,beat:(absolute-1)%64+1,block:Math.floor((absolute-1)/64)+1,bar:Math.floor((absolute-1)/4)%16+1,
    clock:i||24,alpha:alpha[i],beta:beta[j],interval:j,from:gamma[j],to:gamma[(j+1)%6],
    gamma:i%4===0?alpha[i]:null}
}
export function scaleEstimate(melody){
  const counts=Array(12).fill(0)
  for(const n of melody)if(Number.isFinite(n))counts[(n+120)%12]++
  if(counts.filter(Boolean).length<5)return null
  const candidates=[]
  const profiles=[[6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88],
                  [6.33,2.68,3.52,5.38,2.6,3.53,2.54,4.75,3.98,2.69,3.34,3.17]]
  for(let key=0;key<12;key++)for(let type=0;type<2;type++){
    const ref=profiles[type],mu=ref.reduce((a,b)=>a+b)/12,mean=counts.reduce((a,b)=>a+b)/12
    const a=ref.map((v,i)=>v-mu),b=ref.map((_,i)=>counts[(key+i)%12]-mean)
    const denom=Math.sqrt(a.reduce((p,v)=>p+v*v,0)*b.reduce((p,v)=>p+v*v,0))
    const score=denom?a.reduce((p,v,i)=>p+v*b[i],0)/denom:0
    candidates.push({name:names[key]+(type?' minor':' major'),score})
  }
  candidates.sort((a,b)=>b.score-a.score)
  return candidates[0].score>.48&&candidates[0].score-candidates[1].score>.04?candidates[0].name:null
}
export function classify(values){
  const a=values.filter((v,i)=>Number.isFinite(v)&&v!==values[i-1])
  if(a.length<3)return 'Pattern uncertain'
  const d=a.slice(1).map((v,i)=>v-a[i])
  const steps=d.map(Math.abs)
  const direction=d.every(n=>n>0)?'Rising':d.every(n=>n<0)?'Falling':'Mixed'
  const classes=new Set(a.map(n=>n%12))
  const chord=[...classes].some(n=>classes.has((n+7)%12)&&(classes.has((n+3)%12)||classes.has((n+4)%12)))
  if(chord&&classes.size===3&&steps.every(n=>n>=3))return direction+' arpeggio candidate'
  return direction+(steps.every(n=>n<=2)?' stepwise line':' contour')
}
// Synthetic, silent scale-degree exercise, separate from any recorded performance.
export function demoNote(time){
  const block=Math.floor(time/8)%3
  const degrees=block===0?[0,4,7,12,7,4,0,4]:block===1?[0,2,4,5,7,9,11,12]:[12,11,9,7,5,4,2,0]
  return 60+degrees[Math.floor(time*2)%8]
}

// All three sequences use the same clockwise origin. Position 24 is index zero.
export const paths=[
  {name:'Alpha',description:'Fibonacci',positions:alpha.map((_,i)=>i||24),values:alpha},
  {name:'Beta',description:'Doubling',positions:gamma,values:beta},
  {name:'Gamma',description:'Clockwise',positions:gamma,values:gamma.map(n=>alpha[n%24])}
]
export function sequenceSummary(a){
  const node=a.gamma===null?'Gamma between positions '+a.from+' and '+a.to:'Gamma '+a.gamma
  return 'Alpha '+a.alpha+', Beta '+a.beta+', '+node
}
export function atlasPaths(a){
  return paths.map(({name,description,positions,values})=>{
    const active=a?positions.indexOf(name==='Alpha'?a.clock:a.from):-1
    const nodes=values.map((v,i)=>{
      const state=i!==active?'':name==='Gamma'&&a.gamma===null?'from':'on'
      const title=name+' '+v+' · '+(name==='Beta'?'positions '+positions[i]+' to '+gamma[(i+1)%6]:'position '+positions[i])
      return '<span class="'+state+'" title="'+title+'">'+v+'</span>'
    })
    return '<span class="path" data-sequence="'+name+'"><b>'+name+'<small>'+description+'</small></b><span class="nodes">'+nodes.join('')+'</span></span>'
  }).join('')
}
