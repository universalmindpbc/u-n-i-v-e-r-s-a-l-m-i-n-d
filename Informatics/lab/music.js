// Local, once-per-recording timing analysis. No audio leaves the browser.
export function analyse(samples,rate){
  const hop=Math.round(rate*.01),env=[]
  let previous=0
  for(let start=0;start+hop<samples.length;start+=hop){
    let e=0
    for(let i=start;i<start+hop;i++)e+=samples[i]**2
    const log=Math.log1p(e*100)
    env.push(Math.max(0,log-previous));previous=log
  }
  let best=0,period=0
  for(let lag=30;lag<=100;lag++){
    let cross=0,a=0,b=0
    for(let i=lag;i<env.length;i++){
      cross+=env[i]*env[i-lag];a+=env[i]**2;b+=env[i-lag]**2
    }
    const score=cross/Math.sqrt(a*b||1)
    if(score>best+1e-6){best=score;period=lag}
  }
  const bpm=best>.13&&env.length>=400?6000/period:null
  let offset=0
  if(bpm){
    const strengths=new Float64Array(period)
    env.forEach((v,i)=>strengths[i%period]+=v)
    offset=strengths.indexOf(Math.max(...strengths))*.01
  }
  const pitch=[]
  for(let start=0;start+720<samples.length;start+=Math.round(rate*.2)){
    let max=.64,hz=null
    for(let lag=Math.floor(rate/950);lag<Math.ceil(rate/70);lag++){
      let a=0,b=0,c=0
      for(let i=start;i<start+480;i+=2){
        const x=samples[i],y=samples[i+lag]
        a+=x*x;b+=y*y;c+=x*y
      }
      const corr=c/Math.sqrt(a*b||1)
      if(a>.0001&&corr>max+.025){max=corr;hz=rate/lag}
    }
    pitch.push(hz)
  }
  return {bpm,offset,confidence:best,pitch,frames:describe(samples,rate)}
}
if(typeof self!=='undefined'&&!self.document)self.onmessage=e=>self.postMessage(analyse(e.data.samples,e.data.rate))

// One descriptive harmony estimate per two-second frame. Ambiguous frames stay empty.
export function describe(samples,rate){
  const notes=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B']
  const bins=Array.from({length:48},(_,i)=>2*Math.cos(2*Math.PI*65.4064*2**(i/12)/rate))
  const frames=[]
  const size=Math.floor(rate*.25),window=Array.from({length:size},(_,i)=>.5-.5*Math.cos(i*2*Math.PI/size))
  for(let t=0;t+2*rate<=samples.length;t+=2*rate){
    const chroma=new Float64Array(12)
    let power=0
    for(let i=t;i<t+rate*2;i+=4)power+=samples[i]**2
    for(const offset of [0,.5,1,1.5]){
      const pos=t+Math.floor(rate*offset)
      for(let k=0;k<bins.length;k++){
        const a=bins[k]
        let s1=0,s2=0
        for(let i=0;i<size;i++){
          const v=samples[pos+i]*window[i]+a*s1-s2
          s2=s1;s1=v
        }
        chroma[k%12]+=Math.sqrt(Math.max(0,s1*s1+s2*s2-a*s1*s2))
      }
    }
    const total=chroma.reduce((x,y)=>x+y,0)
    let best=0,chord=null
    for(let i=0;i<12;i++)for(let third of [3,4]){
      const score=(chroma[i]+chroma[(i+third)%12]+chroma[(i+7)%12])/(total||1)
      if(score>best&&score>.51&&total>1){
        best=score;chord=notes[i]+(third===3?' minor':' major')
      }
    }
    frames.push({sec:t/rate,chord,level:10*Math.log10(Math.max(1e-9,power*2/rate))})
  }
  return frames
}
