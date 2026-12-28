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
  return {bpm,offset,confidence:best,pitch,frames:describe(samples,rate,pitch)}
}
if(typeof self!=='undefined'&&!self.document)self.onmessage=e=>self.postMessage(analyse(e.data.samples,e.data.rate))

// One descriptive harmony estimate per two-second frame. Ambiguous frames stay empty.
export function describe(samples,rate,pitch=[]){
  const notes=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B']
  const bins=Array.from({length:48},(_,i)=>2*Math.cos(2*Math.PI*65.4064*2**(i/12)/rate))
  const frames=[]
  const size=Math.floor(rate*.25),window=Array.from({length:size},(_,i)=>.5-.5*Math.cos(i*2*Math.PI/size))
  for(let t=0;t+2*rate<=samples.length;t+=2*rate){
    const chroma=new Float64Array(12),slices=[]
    let power=0
    for(let i=t;i<t+rate*2;i+=4)power+=samples[i]**2
    for(let offset=0;offset<2;offset+=.25){
      const slice=new Float64Array(12);slices.push(slice)
      const pos=t+Math.floor(rate*offset)
      for(let k=0;k<bins.length;k++){
        const a=bins[k]
        let s1=0,s2=0
        for(let i=0;i<size;i++){
          const v=samples[pos+i]*window[i]+a*s1-s2
          s2=s1;s1=v
        }
        slice[k%12]+=Math.sqrt(Math.max(0,s1*s1+s2*s2-a*s1*s2))
      }
    }
    for(const slice of slices)for(let i=0;i<12;i++)chroma[i]+=slice[i]
    const total=chroma.reduce((x,y)=>x+y,0)
    let best=0,second=0,chord=null,tones=[]
    for(let i=0;i<12;i++)for(let third of [3,4]){
      const score=(chroma[i]+chroma[(i+third)%12]+chroma[(i+7)%12])/(total||1)
      if(score<=best){second=Math.max(second,score);continue}
      second=best
      tones=[i,(i+third)%12,(i+7)%12]
      best=score;chord=notes[i]+(third===3?' minor':' major')
    }
    // Require a complete triad, separation from the runner-up and adequate energy.
    if(total<2||best<.55||best-second<.06||tones.some(k=>chroma[k]<total*.10))chord=null
    let texture=null,outside=null
    if(chord){
      // Eight independent quarter-second slices distinguish coexistence from order.
      let blocks=0
      const order=[]
      for(const slice of slices){
        const sum=slice.reduce((a,b)=>a+b,0)
        if(sum<total*.025)continue
        const levels=tones.map(i=>slice[i]/sum)
        if(levels.every(x=>x>.12))blocks++
        const max=Math.max(...levels),top=levels.indexOf(max)
        if(max>.48&&levels.filter(x=>x>.19).length===1&&order.at(-1)!==top)order.push(top)
      }
      if(blocks>=3)texture='together'
      else if(!blocks&&new Set(order).size===3){
        texture='successive'
        if(order.some((_,i)=>i>=5&&new Set(order.slice(i-2,i+1)).size===3&&
          [0,1,2].every(j=>order[i-j]===order[i-j-3])))texture='repeated'
      }
      const start=t/rate*5
      const notesInFrame=pitch.slice(start,start+10).filter(hz=>hz>0).map(hz=>Math.round(69+12*Math.log2(hz/440))%12)
      if(notesInFrame.length>=4)outside=notesInFrame.filter(n=>!tones.includes(n)).length/notesInFrame.length
    }
    frames.push({sec:t/rate,chord,texture,outside,level:10*Math.log10(Math.max(1e-9,power*2/rate))})
  }
  return frames
}
