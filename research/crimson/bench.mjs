// Isolated CPU benchmark. A generated gradient rules out any dependence on patient images.
import {skinModel} from '../../Informatics/lab/minho.js'
import {createCube} from '../../Informatics/lab/spectra.js'
const width=800,height=600
const frame={width,height,data:Uint8ClampedArray.from({length:width*height*4},(_,i)=>i%4===3?255:i%251)}
const model=process.argv.includes('prior')?null:skinModel
let bytes
const ms=[]
for(let i=0;i<6;i++){
  global.gc?.()
  const start=performance.now()
  const cube=createCube(frame,model,1)
  bytes=cube.data.byteLength
  if(i>0)ms.push(performance.now()-start)
}
console.log(JSON.stringify({runtime:process.version,os:process.platform,arch:process.arch,model:model?.id||'linear-smooth-v1',
  width,height,bytes,medianMs:ms.slice().sort((a,b)=>a-b)[2],ms,peakProcessKiB:process.resourceUsage().maxRSS}))
