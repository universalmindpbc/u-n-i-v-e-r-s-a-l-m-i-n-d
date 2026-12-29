// Crimson optics. All estimates use a labelled prior. Radiometry and RGB stay separate.
export const bands = Array.from({length:31},(_,i)=>400+i*10)
export const clamp = (x,lo=0,hi=1)=>Math.min(hi,Math.max(lo,x))
export const bell = (x,m,s)=>Math.exp(-.5*((x-m)/s)**2)
const sum = xs=>xs.reduce((a,b)=>a+b,0)
const dot = (a,b)=>sum(a.map((v,i)=>v*b[i]))
const normalize = a=>a.map(v=>v/sum(a))
const transpose = a=>a[0].map((_,i)=>a.map(r=>r[i]))
const multiply = (a,b)=>{const cols=transpose(b);return a.map(row=>cols.map(c=>dot(row,c)))}
function invert(a) {
  const n=a.length, rows=a.map((r,i)=>[...r,...r.map((_,j)=>+(i===j))])
  for(let i=0;i<n;i++){
    let p=i
    for(let j=i+1;j<n;j++)if(Math.abs(rows[j][i])>Math.abs(rows[p][i]))p=j
    if(Math.abs(rows[p][i])<1e-10)throw Error('Unstable camera profile')
    ;[rows[p],rows[i]]=[rows[i],rows[p]]
    const f=rows[i][i]
    rows[i]=rows[i].map(v=>v/f)
    for(let j=0;j<n;j++)if(i!==j){
      const c=rows[j][i]
      rows[j]=rows[j].map((v,k)=>v-c*rows[i][k])
    }
  }
  return rows.map(r=>r.slice(n))
}
export const sensor=[605,545,455].map((c,i)=>normalize(bands.map(w=>bell(w,c,[42,36,31][i]))))
export const project=curve=>sensor.map(r=>dot(r,curve))
// Linear minimum mean square estimator under a smooth spectral prior.
const covariance=bands.map(a=>bands.map(b=>.3+.7*bell(a,b,48)))
const prior=multiply(covariance,transpose(sensor))
const gram=multiply(sensor,prior)
export const weights=multiply(prior,invert(gram.map((r,i)=>r.map((v,j)=>v+(i===j?.012:0)))))
export const linear=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4
// Match the training design matrix. Both fits share the first ten terms.
export function featuresFor(f,r,g,b){
  f[0]=1;f[1]=r;f[2]=g;f[3]=b;f[4]=r*r;f[5]=g*g;f[6]=b*b
  f[7]=r*g;f[8]=g*b;f[9]=b*r
  if(f.length===26){
    f[10]=r*r*r;f[11]=r*r*g;f[12]=r*r*b;f[13]=r*g*g;f[14]=r*g*b;f[15]=r*b*b
    f[16]=g*g*g;f[17]=g*g*b;f[18]=g*b*b;f[19]=b*b*b
    f[20]=Math.sqrt(r);f[21]=Math.sqrt(g);f[22]=Math.sqrt(b)
    f[23]=Math.sqrt(r*g);f[24]=Math.sqrt(g*b);f[25]=Math.sqrt(b*r)
  }
  return f
}
export function projectBand(row,features){
  let value=0
  for(let i=0;i<row.length;i++)value+=row[i]*features[i]
  return clamp(value)
}
export const estimate=(rgb,model)=> {
  if(!model)return weights.map(r=>clamp(dot(r,rgb)))
  const features=featuresFor(new Float64Array(model.weights[0].length),...rgb)
  return model.weights.map(row=>projectBand(row,features))
}
export function readModel(o){
  if(o?.schema!=='crimson/rgb31-v1'||o.encoding!=='linear-rgb'||!Array.isArray(o.weights)||o.weights.length!==31||
    !o.weights.every(r=>Array.isArray(r)&&r.length===10&&r.every(x=>Number.isFinite(x)&&Math.abs(x)<1e4))||
    o.id==='hyper-skin-rgb31-v1'||typeof o.id!=='string'||!/^[a-z0-9_.-]{1,64}$/i.test(o.id))throw Error('Expected a Crimson RGB31 model.')
  return {schema:o.schema,encoding:o.encoding,id:o.id,weights:o.weights}
}
export function difference(a,b){
  const pairs=a.map((v,i)=>[v,b[i]]).filter(r=>r.every(Number.isFinite))
  if(!pairs.length)return null
  const [x,y]=transpose(pairs), norm=Math.sqrt(dot(x,x)*dot(y,y))
  return {n:x.length,rmse:Math.sqrt(sum(x.map((v,i)=>(v-y[i])**2))/x.length),
    angle:norm?Math.acos(clamp(dot(x,y)/norm,-1,1))*180/Math.PI:null}
}
export function resample(wavelengths,values) {
  return bands.map(n=>{
    const j=wavelengths.findIndex(w=>w>=n)
    if(j<0||n<wavelengths[0])return null
    if(wavelengths[j]===n)return values[j]
    const a=wavelengths[j-1],b=wavelengths[j]
    return (values[j-1]*(b-n)+values[j]*(n-a))/(b-a)
  })
}
// An educational false-colour scale, kept independent of the wavelength axis.
const thermal=[[14,10,43],[44,30,100],[25,73,154],[8,146,183],[61,211,192],[246,227,134],[255,137,61],[234,49,67],[255,223,209]]
export const palette=Array.from({length:256},(_,i)=>{
  const p=i/255*(thermal.length-1), j=Math.min(thermal.length-2,Math.floor(p))
  return thermal[j].map((c,k)=>Math.round(c+(p-j)*(thermal[j+1][k]-c)))
})
export const colour=x=>palette[Math.round(clamp(x)*255)]
export function exampleCurve(t,p=1,side=0){
  const peak=bell(t,220+(p%7-1)*.6,6)
  const change=.26*bell(t,220,15)+.09*peak+.15*bell(t,94,13)+.14*bell(t,401,26)+.042*Math.sin(t*.096)+.025*Math.cos(t*.88)
  return bands.map(w=>.13+.22/(1+Math.exp((588-w)/29))+change+.04*Math.sin(w/17+p*.01)+
    .07*bell(w,485,15)-.06*bell(w,545,9)+.024*Math.cos(t*.23+w*.03+side)+
    (.04+.1*peak)*bell(w,580+side*12,14)+.022*Math.sin(.05*t+p))
}
// Optional review state uses the 400 x 300 viewer coordinate system, never image bytes.
function reviewMeta(c){
  const {review,sessionSec,model}=c
  if(model!=null && (typeof model!=='string'||!/^[a-z0-9_.-]{1,64}$/i.test(model)))throw Error('Invalid model label.')
  if(sessionSec!=null && !(Number.isFinite(sessionSec)&&sessionSec>=0&&sessionSec<=600))throw Error('Invalid snapshot time.')
  const point=p=>Array.isArray(p)&&p.length===2&&p.every((v,i)=>Number.isFinite(v)&&v>=0&&v<(i?300:400))
  if(review!=null && (!point(review.point)||(review.pin!=null&&!point(review.pin))||
    !Number.isInteger(review.band)||review.band<0||review.band>=c.wavelengths.length))throw Error('Invalid review selection.')
  return {...(review?{review:{band:review.band,point:review.point,pin:review.pin??null}}:{}),
    ...(model?{model}:{}),...(sessionSec!=null?{sessionSec}:{})}
}
export function readCube(c){
  const {width:w,height:h,wavelengths:lambda,values,source,units}=c||{}
  if(c?.schema!=='crimson/cube-v1'||![w,h].every(n=>Number.isInteger(n)&&n>0&&n<=1024)||
    !Array.isArray(lambda)||lambda.length<2||lambda.length>512||!lambda.every((v,i)=>Number.isFinite(v)&&v>0&&(!i||v>lambda[i-1]))||
    !Array.isArray(values)||values.length!==w*h*lambda.length||values.length>8000000||!values.every(Number.isFinite)||
    !['measured','estimated','simulated'].includes(source)||!['reflectance','relative','counts'].includes(units))
    throw Error('Expected a Crimson cube with ascending wavelengths and one spectrum per pixel.')
  const data=Float32Array.from(values)
  if(!data.every(Number.isFinite))throw Error('Cube values out of range.')
  return {width:w,height:h,wavelengths:lambda,source,units,data,...reviewMeta(c)}
}
export function region(cube,x,y,r){
  const {width:w,height:h,wavelengths,data}=cube, mean=wavelengths.map(()=>0)
  let n=0
  for(let j=Math.max(0,Math.floor(y-r));j<=Math.min(h-1,y+r);j++)
    for(let i=Math.max(0,Math.floor(x-r));i<=Math.min(w-1,x+r);i++){
      if((x-i)**2+(y-j)**2>r*r)continue
      for(let k=0;k<mean.length;k++)mean[k]+=data[(j*w+i)*mean.length+k]
      n++
    }
  return n?mean.map(v=>v/n):null
}

// Keep one spectrum per photo pixel. Live snapshots retain the 2 x 2 linear-light average.
export function createCube(frame,model=null,step=2){
  const {width:w,height:h,data:rgba}=frame
  if(![1,2].includes(step)||w%step||h%step||w<step||h<step||w*h>480000||rgba.length!==w*h*4)throw Error('Invalid RGB dimensions.')
  const width=w/step,height=h/step,data=new Float32Array(width*height*bands.length)
  const lut=Array.from({length:256},(_,i)=>linear(i/255))
  const channels=model?.weights||weights
  const features=new Float64Array(channels[0].length)
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=4*step*(y*w+x),j=i+4*w
    for(let k=0;k<3;k++){
      features[k+(model?1:0)]=step===1?lut[rgba[i+k]]:
        (lut[rgba[i+k]]+lut[rgba[i+k+4]]+lut[rgba[j+k]]+lut[rgba[j+k+4]])*.25
    }
    if(model)featuresFor(features,features[1],features[2],features[3])
    const base=(y*width+x)*bands.length
    for(let n=0;n<bands.length;n++){
      data[base+n]=projectBand(channels[n],features)
    }
  }
  return {schema:'crimson/cube-v1',width,height,wavelengths:bands.slice(),source:'estimated',units:'relative',
    model:model?.id||'linear-smooth-v1',encoding:'linear-rgb',data}
}
export function serializeCube({data,...meta}){
  return JSON.stringify({...meta,values:Array.from(data,v=>Math.round(v*1e6)/1e6)})
}

// Full-size photos can exceed the JSON import limit. Keep all 31 float values
// per pixel without allocating a very large array of decimal strings.
export function packPhotoCube(cube){
  const {width,height,wavelengths,source,units,model,data}=cube
  const meta={schema:'crimson/photo-f32le-v1',width,height,wavelengths,source,units,model,...reviewMeta(cube)}
  const header=new TextEncoder().encode(JSON.stringify(meta))
  if(header.byteLength>=1024)throw Error('Review metadata too large.')
  const prefix=new Uint8Array(1024)
  prefix.set(header)
  return new Blob([prefix,data],{type:'application/octet-stream'})
}
export function unpackPhotoCube(buffer){
  if(buffer.byteLength<=1024||buffer.byteLength>1024+480000*31*4)throw Error('Invalid photo cube size.')
  const header=new Uint8Array(buffer,0,1024)
  const m=JSON.parse(new TextDecoder().decode(header.subarray(0,header.indexOf(0))))
  const {width,height,model}=m
  if(m.schema!=='crimson/photo-f32le-v1'||m.source!=='estimated'||m.units!=='relative'||
    !Number.isInteger(width)||!Number.isInteger(height)||width<4||width>800||width*3!==height*4||
    buffer.byteLength!==1024+4*width*height*bands.length||JSON.stringify(m.wavelengths)!==JSON.stringify(bands)||
    typeof model!=='string'||!/^[a-z0-9_.-]{1,64}$/i.test(model))throw Error('Invalid photo cube header.')
  const data=new Float32Array(buffer,1024)
  if(!data.every(v=>v>=0&&v<=1))throw Error('Invalid photo cube samples.')
  return {schema:'crimson/cube-v1',width,height,wavelengths:bands.slice(),source:'estimated',units:'relative',
    model,encoding:'linear-rgb',data,...reviewMeta(m)}
}
