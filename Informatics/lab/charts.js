import {phrases,phrasePoint,radiusFor} from './phrasing.js'
import {midi,note} from './atlas.js'
import {sample,lanes,isSim,clock,songTime,atlasAt,numeric} from './session.js'
import {bell,clamp,colour} from './spectra.js'
const circle=Math.PI*2
export const fmt=(v,n=1)=>Number.isFinite(v)?v.toFixed(n):'—'
export function setup(el){
  const w=el.clientWidth,h=el.clientHeight,d=Math.min(devicePixelRatio||1,2)
  if(el.width!==w*d||el.height!==h*d){el.width=w*d;el.height=h*d}
  const ctx=el.getContext('2d')
  ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h)
  return [ctx,w,h]
}
export function line(c,points,col,width=1,fill=null){
  c.beginPath()
  for(let [x,y] of points)c.lineTo(x,y)
  if(fill){c.fillStyle=fill;c.fill()}
  if(col){c.strokeStyle=col;c.lineWidth=width;c.stroke()}
}
function text(c,x,y,str,color='#c6bfc8',size=10,align='center'){
  c.font=size+'px -apple-system,Arial,sans-serif';c.fillStyle=color;c.textAlign=align;c.fillText(str,x,y)
}
function dot(c,x,y,r,col,stroke=false){
  c.beginPath();c.arc(x,y,r,0,circle)
  if(stroke){c.strokeStyle=col;c.lineWidth=1;c.stroke()}else{c.fillStyle=col;c.fill()}
}
export const step=(width,span)=>[.2,.5,1,2,5,10,15,20,30,45,60,90,120,180,240,300,600].find(v=>width*v/span>=Math.min(80,width/3))||600
function grid(c,w,h,start,span){
  const interval=step(w,span)
  for(let i=Math.floor(start/interval);i<=(start+span)/interval;i++){
    const x=w*(i*interval-start)/span
    line(c,[[x,0],[x,h]],'#ffffff16')
  }
  for(let i=1;i<4;i++)line(c,[[0,h*i/4],[w,h*i/4]],i===2?'#ffffff0e':'#ffffff07')
}
export function timeline(el,s,key,start,span,pair=false,cues=false){
  const [c,w,h]=setup(el)
  if(!w||!h)return
  const col=lanes[key][3],t=x=>start+span*x/w, x=t=>(t-start)*w/span
  if(!pair||!el.previousElementSibling)grid(c,w,h,start,span)
  if(s.source==='ready')return
  if(!isSim(s)&&!cues&&!s.data[key]?.length&&!['response','atlas'].includes(key)){
    text(c,w/2,h/2+4,'No data','#96909c',12);return
  }
  if(['measured','estimated'].includes(key)){
    const z=document.createElement('canvas')
    z.width=Math.max(1,Math.round(w));z.height=31
    const g=z.getContext('2d'),m=g.createImageData(z.width,31)
    for(let i=0;i<z.width;i++){
      const tm=t(i),a=sample(s,key,tm)
      if(!a)continue
      for(let j=0;j<31;j++){
        if(!Number.isFinite(a[j]))continue
        const v=a[j]*1.24
        m.data.set([...colour(v),236],4*((30-j)*z.width+i))
      }
    }
    g.putImageData(m,0,0)
    c.drawImage(z,0,pair?1:5,w,h-(pair?2:10))
    if(h>94){
      c.fillStyle='#080914b8';c.fillRect(0,5,52,h-10)
      ;[700,550,400].forEach((nm,i)=>text(c,26,20+i*(h-34)/2,nm+' nm'))
    }
  }else if(key==='atlas'){
    // Alpha advances every beat. Beta spans four beats. Gamma occurs only at the boundary.
    const beatWidth=60*w/(span*(isSim(s)?120:s.music?.bpm))
    let last=null
    for(let i=0;i<w;i++){
      const a=atlasAt(s,t(i))
      if(!a){last=null;continue}
      const beat=a.absolute!==last?.absolute
      const interval=a.interval!==last?.interval||Math.abs(a.absolute-last.absolute)>=4
      c.fillStyle='rgba(248,170,198,'+(.12+.08*a.alpha)+')'
      c.fillRect(i,h*.21,1,h*.15)
      c.fillStyle=a.interval%2?'#ffcd7242':'#ffcd7277'
      c.fillRect(i,h*.47,1,h*.15)
      if(beat&&beatWidth>=16)text(c,i+beatWidth/2,h*.285+4,String(a.alpha),'#fff0f5',11)
      if(interval&&beatWidth>=6)text(c,i+6,h*.545+4,String(a.beta),'#ffe1ad',11,'left')
      if(beat&&a.gamma!=null){
        dot(c,i,h*.8,Math.min(3,beatWidth+1),'#8cdaec')
        if(beatWidth>=6)text(c,i+6,h*.8+4,String(a.gamma),'#8cdaec',11,'left')
      }
      last=a
    }
    if(h>90)text(c,8,15,w<330?'α · β · γ':'Alpha · Fibonacci    Beta · Doubling    Gamma · Clockwise','#d6c0d0',11,'left')
  }else if(key==='pitch'&&cues){
    const frames=phrases(s),radius=radiusFor(span)
    for(const [field,ink] of [['outside','#ff9386'],['arrival','#b4e597']]){
      const samples=Array.from({length:w},(_,i)=>phrasePoint(frames,songTime(s,t(i)),field,radius))
      const scale=Math.max(...samples,.001)
      const baseline=h*.87,gradient=c.createLinearGradient(0,0,0,baseline)
      gradient.addColorStop(0,ink+'58');gradient.addColorStop(1,ink+'05')
      let points=[]
      function flush(){
        if(!points.length)return
        line(c,[[points[0][0],baseline],...points,[points.at(-1)[0],baseline]],null,1,gradient)
        line(c,points,ink,1.5)
        if(points.length===1)dot(c,...points[0],1.2,ink)
        points=[]
      }
      for(let i=0;i<w;i++){
        const value=samples[i]
        if(value==null){flush();continue}
        points.push([i,baseline-value/scale*h*.74])
      }
      flush()
    }
  }else if(key==='pitch'){
    const bins=Math.max(1,Math.ceil(span/w/.25))
    const dx=w*.25*bins/span
    const points=[]
    for(let i=0;i<w;i+=dx){
      const n=midi(sample(s,key,t(i)))
      if(n!=null)points.push([i,n])
    }
    if(points.length){
      const low=Math.min(...points.map(p=>p[1]))-2,high=Math.max(...points.map(p=>p[1]))+2
      for(const [i,n] of points){
        const y=h*.88-(n-low)*h*.77/(high-low)
        c.fillStyle=col
        c.fillRect(i,y-1,Math.max(1,dx*.94),Math.min(7,h*.045))
        if(dx>35)text(c,i+4,y-4,note(n),col,11,'left')
      }
    }
  }else if(key==='beats'){
    const bins=span>240?16:span>100?8:span>40?4:1
    let prev=null
    for(let i=0;i<w;i++){
      const val=sample(s,key,t(i))
      if(!Number.isFinite(val))continue
      const n=Math.floor((val-1)/bins)
      const major=n%((bins===16?64:16)/bins)===0,top=major?.18:.28
      c.fillStyle=major?'#e9ba7f':n%2?'#d8c69f96':'#f0dfb3c4'
      if(prev===n||!isSim(s)||w*bins/span<4)c.fillRect(i,h*top,1,h*(1-2*top))
      prev=n
    }
    if(isSim(s)&&h>110)for(let k=30;k<570;k+=32)text(c,x(k)+4,h-10,'Cycle '+(1+(k-30)/32),col,10,'left')
  }else if(key==='response'){
    const bw=Math.max(3,Math.min(16,w*3/span))
    if(isSim(s))for(let i=0;i<w;i+=bw){
      const v=sample(s,key,t(i+bw*.5)),q=Math.min(1,v/65)
      c.fillStyle=v>0?'#e4b6f4':'#d6a8e930'
      c.fillRect(i,h-8,bw*.72,-Math.max(2,q*(h-15)))
    }
    for(const m of s.marks){
      c.fillStyle='#ff728e';c.fillRect(x(m)-1.5,7,3,h-14)
      dot(c,x(m),9,4,'#ff728e')
    }
  }else{
    const defaultBounds={hr:[53,98],eeg:[-64,64],ecg:[-.55,1.42],pitch:[115,385],hrv:[22,93],bp:[58,141],dbp:[58,141]}
    let [lo,hi]=defaultBounds[key]||[0,100]
    if(!isSim(s)){
      lo=Infinity;hi=-Infinity
      for(const [tm,v] of s.data[key])if(tm>=start&&tm<=start+span){lo=Math.min(lo,v);hi=Math.max(hi,v)}
      const margin=Math.max(.001,(hi-lo)*.1);lo-=margin;hi+=margin
    }
    const wave=key==='eeg'||key==='ecg'
    if(!Number.isFinite(lo)||!Number.isFinite(hi))return
    const y=v=>h-5-(h-10)*clamp((v-lo)/(hi-lo))
    const path=[],f=c.createLinearGradient(0,0,0,h)
    f.addColorStop(0,col+'66');f.addColorStop(1,col+'02')
    const flush=()=>{
      if(!path.length)return
      if(!wave&&!pair)line(c,[[path[0][0],h],...path,[path.at(-1)[0],h]],null,1,f)
      if(path.length===1)dot(c,path[0][0],path[0][1],2,col)
      line(c,path,col,wave?1:1.55);path.length=0
    }
    // Preserve narrow peaks by reducing each pixel column to a min/max pair.
    const bins=wave?Math.min(120,Math.ceil(span/w*(key==='ecg'?130:128))):1
    for(let i=0;i<w;i++){
      let l=Infinity,r=-Infinity
      for(let j=0;j<bins;j++){
        const v=sample(s,key,t(i+j/bins))
        if(Number.isFinite(v)){l=Math.min(l,v);r=Math.max(r,v)}
      }
      if(!Number.isFinite(l)){flush();continue}
      path.push([i,y(l)])
      if(l!==r)path.push([i+.4,y(r)])
    }
    flush()
    if(h>115&&Number.isFinite(lo))for(let j=0;j<=2;j++)text(c,5,15+(h-26)*j/2,fmt(hi-j*(hi-lo)/2,key==='ecg'?2:1),col,10,'left')
  }
  if(pair&&el.previousElementSibling&&key!=='estimated')return
  for(const [a,b] of [[0,s.offset],[s.musicEnd,s.duration]]){
    c.fillStyle='#07070b6b';c.fillRect(x(a),0,x(b)-x(a),h)
  }
  for(const a of s.annotations){const px=x(a.t);line(c,[[px,0],[px,6]],'#fff9',1.5)}
}
export function overview(el,s,time,start,span){
  const [c,w,h]=setup(el)
  if(s.source==='ready')return
  for(let x=0;x<w;x+=3){
    const t=600*x/w,v=sample(s,'hr',t)
    const size=isSim(s)?(.16+.12*Math.cos(t*.05)+.38*bell(t,250,24)+.09*Math.sin(t*2.37)+.14*bell(t,122,19)+.2*bell(t,423,36)):
      v?clamp(v/220):.028
    c.fillStyle=x<time/600*w?'#ff8398':'#706976'
    c.fillRect(x,h*.5-size*h*.46,1.6,Math.max(1,size*h*.92))
  }
  const l=w*start/600,r=w*span/600
  c.fillStyle='#fff1';c.fillRect(l,0,r,h)
  c.strokeStyle='#ffffff35';c.strokeRect(l+.5,.5,r-1,h-1)
  c.fillStyle='#ffc991';c.fillRect(w*time/600-1,0,2,h)
  for(let m of s.marks)dot(c,w*m/600,4,3,'#ff6483')
}
export function signature(el,series,waves,marker){
  const [c,w,h]=setup(el),left=16,right=w-18
  const nums=series.flatMap(s=>s[0]||[]).filter(Number.isFinite)
  if(!nums.length){text(c,w/2,h/2,'No spectrum here');return}
  let lo=Math.min(...nums,0),hi=Math.max(...nums,1)
  const X=i=>left+(right-left)*i/(waves.length-1),Y=v=>h-24-(h-36)*(v-lo)/(hi-lo)
  for(let i=0;i<=4;i++){
    const j=Math.round(i*(waves.length-1)/4)
    line(c,[[X(j),9],[X(j),h-23]],'#ffffff1f')
    text(c,X(j),h-6,Math.round(waves[j]))
  }
  for(const [vs,col] of series){
    if(!vs)continue
    let pts=[]
    for(let i=0;i<vs.length;i++){
      if(Number.isFinite(vs[i]))pts.push([X(i),Y(vs[i])])
      else {line(c,pts,col,2);pts=[]}
    }
    line(c,pts,col,2)
    if(Number.isFinite(vs[marker]))dot(c,X(marker),Y(vs[marker]),3.5,col)
  }
  line(c,[[X(marker),5],[X(marker),h-20]],'#fff7')
}
export function flight(el,s,k,t,band){
  const [c,w,h]=setup(el),x=w*.5,y=h*.5,r=Math.min(w,h)*.41
  const col=lanes[k][3],v=numeric(s,k,t,band)
  if(v==null){text(c,x,y,'No sample here');return}
  if(k==='beats'){
    for(let i=0;i<64;i++){
      c.beginPath();c.ellipse(x,y,r*1.24,r,0,-Math.PI/2+i*circle/64,-Math.PI/2+(i+.87)*circle/64)
      c.strokeStyle=i+1===v?'#fff':i<v?col:'#534855';c.lineWidth=i%4===0?14:8;c.stroke()
    }
    text(c,x,y-4,v+' / 64','#fff2cc',24)
    text(c,x,y+17,isSim(s)?'Bar '+(Math.floor(songTime(s,t)/2)%64+1)+' of 64':'Beat position')
  }else if(k==='eeg'){
    dot(c,x,y,r,col,true)
    line(c,[[x-9,y-r],[x,y-r-9],[x+9,y-r]],col)
    for(let i=0;i<4;i++){
      const a=[-.76,-.26,.26,.76][i]*Math.PI
      const dx=x+Math.sin(a)*r*.84,dy=y-Math.cos(a)*r*.84
      const g=c.createRadialGradient(dx,dy,1,dx,dy,r*.55)
      g.addColorStop(0,'#99eeffba');g.addColorStop(1,'#27467900');dot(c,dx,dy,r*.55,g);dot(c,dx,dy,4,'#fff')
      text(c,dx,dy+17,['TP9','AF7','AF8','TP10'][i],'#fff')
    }
    text(c,x,y+3,'Sensor map',col,11)
  }else if(k==='measured'||k==='estimated'){
    const a=sample(s,k,t),side=r*.83
    for(let j=0;j<31;j++){
      const top=y+.43*r-j*r*.039
      if(a[j]===null)continue
      const fill='rgb('+colour(a[j]*1.12).join(',')+')'
      const z=j===band?side+12:side
      line(c,[[x-z,top],[x,top-z*.44],[x+z,top],[x,top+z*.44],[x-z,top]],j===band?'#fff':'#fff4',.6,fill)
      line(c,[[x-z,top],[x,top+z*.44],[x+z,top]],fill,3)
    }
    text(c,x,h-3,400+10*band+' nm  ·  '+fmt(v,3),col,12)
  }else{
    const start=clamp(t-(k==='hr'?30:25),0,540)
    timeline(el,s,k,start,60)
    line(c,[[w*(t-start)/60,0],[w*(t-start)/60,h]],'#ffda9a')
  }
}
