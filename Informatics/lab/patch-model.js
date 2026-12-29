// Browser inference for Crimson's trained Minho quality model. Scores describe
// reconstruction error on the virtual daylight benchmark only. See Li et al.,
// MambaHSI (2024), https://github.com/li-yapeng/MambaHSI for the architecture.
import {checkpoint as net,reference} from './minho-quality.js'
const f=n=>new Float64Array(n)
const silu=x=>x/(1+Math.exp(-x))
const L=net.layers
function linear(a,name){
  const w=L[name+'.weight'], bias=L[name+'.bias']
  const result=f(w.length/a.length)
  for(let i=0,k=0;i<result.length;i++){
    let x=bias?.[i]??0
    for(let j=0;j<a.length;j++)x+=w[k++]*a[j]
    result[i]=x
  }
  return result
}
function normalise(rows,key){
  const scale=L[key+'.weight'], shift=L[key+'.bias'], group=scale.length/4
  for(let i=0;i<scale.length;i+=group){
    let sum=0,v=0
    for(const row of rows)for(let j=i;j<i+group;j++)sum+=row[j]
    const mean=sum/(rows.length*group)
    for(const row of rows)for(let j=i;j<i+group;j++)v+=(row[j]-mean)**2
    const factor=1/Math.sqrt(v/(rows.length*group)+1e-5)
    for(const row of rows)for(let j=i;j<i+group;j++)
      row[j]=silu((row[j]-mean)*factor*scale[j]+shift[j])
  }
  return rows
}
// Each sequence starts with empty memory. Spatial sequences run in raster
// order. Four spectral tokens per pixel form a separate, independent sequence.
function scan(tokens,key){
  const n=2*tokens[0].length, state=f(n*16)
  const taps=L[key+'.conv1d.weight'], base=L[key+'.conv1d.bias']
  const dt=L[key+'.dt_proj.weight'], offset=L[key+'.dt_proj.bias']
  const A=L[key+'.A_log'], D=L[key+'.D']
  const inputs=tokens.map(row=>linear(row,key+'.in_proj'))
  return inputs.map((u,t)=>{
    const x=f(n)
    for(let c=0;c<n;c++){
      let sum=base[c]
      for(let k=0;k<4&&k<=t;k++)sum+=inputs[t-k][c]*taps[4*c+3-k]
      x[c]=silu(sum)
    }
    const control=linear(x,key+'.x_proj'), y=f(n)
    for(let c=0;c<n;c++){
      const delta=Math.log1p(Math.exp(dt[c]*control[0]+offset[c]))
      let z=x[c]*D[c]
      for(let k=0;k<16;k++){
        const i=c*16+k
        state[i]=state[i]*Math.exp(-delta*Math.exp(A[i]))+delta*control[1+k]*x[c]
        z+=control[17+k]*state[i]
      }
      y[c]=silu(u[c+n])*z
    }
    return linear(y,key+'.out_proj')
  })
}
function mix(rows,block){
  const a=block+'.spa_mamba', b=block+'.spe_mamba', w=L[block+'.weights']
  const spatial=normalise(scan(rows,a+'.mamba'),a+'.proj.0')
  const spectral=normalise(rows.map(row=>{
    const tokens=[0,4,8,12].map(i=>row.subarray(i,i+4))
    const joined=f(16)
    scan(tokens,b+'.mamba').forEach((token,i)=>joined.set(token,4*i))
    return joined
  }),b+'.proj.0')
  const alpha=1/(1+Math.exp(w[1]-w[0]))
  return rows.map((row,i)=>row.map((v,j)=>2*v+alpha*spatial[i][j]+(1-alpha)*spectral[i][j]))
}
function pool(rows,width){
  const reduced=[]
  for(let y=0;y<width;y+=2)for(let x=0;x<width;x+=2){
    const k=y*width+x
    reduced.push(rows[k].map((v,j)=>(v+rows[k+1][j]+rows[k+width][j]+rows[k+width+1][j])/4))
  }
  return reduced
}
function quality(pixels){
  const embedded=pixels.map(r=>linear(Float64Array.from(r,(v,j)=>(v-net.mean[j])/net.scale[j]),'patch_embedding.0'))
  let rows=normalise(embedded,'patch_embedding.1')
  for(const i of [0,2,4]){
    rows=mix(rows,'mamba.'+i)
    if(i<4)rows=pool(rows,i===0?12:6)
  }
  const head=normalise(rows.map(r=>linear(r,'cls_head.0')),'cls_head.1')
  let sum=0
  for(const row of head){
    const [low,high]=linear(row,'cls_head.3')
    sum+=low-high
  }
  return 1/(1+Math.exp(sum/head.length))
}
// Apply the three measured spectral patterns fitted with HyperSpy. The
// denominator is variation between pixels, not brightness or probability.
export function analyse(data,model){
  if(data.length!==144*31||!data.every(v=>v>=0&&v<=1))throw Error('Invalid patch')
  const pixels=Array.from({length:144},(_,i)=>data.subarray(i*31,(i+1)*31))
  const mean=f(31)
  for(const row of pixels)for(let j=0;j<31;j++)mean[j]+=row[j]/144
  let total=0,projected=0
  for(const row of pixels){
    const delta=mean.map((v,j)=>row[j]-v)
    for(const x of delta)total+=x*x
    for(const axis of reference.axes){
      let dot=0
      for(let j=0;j<31;j++)dot+=axis[j]*delta[j]
      projected+=dot*dot
    }
  }
  const score=model===net.model?quality(pixels):null
  if(score!==null&&!Number.isFinite(score))throw Error('Invalid score')
  return {mean:mean.reduce((a,b)=>a+b,0)/31,coverage:total>1e-18?Math.min(1,projected/total):null,score}
}
