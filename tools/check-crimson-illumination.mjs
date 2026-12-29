import assert from 'node:assert/strict'
import {steps,width,height,combine,metrics,checks,packScan,unpackScan,scanBytes} from '../Informatics/lab/illumination-data.js'
import {skinModel} from '../Informatics/lab/minho.js'
import {estimate,linear,createCube,packPhotoCube,unpackPhotoCube} from '../Informatics/lab/spectra.js'
const pixels=width*height
const frame=(rgb)=>{
  const v=new Uint8ClampedArray(pixels*4)
  for(let j=0;j<pixels;j++)v.set([...rgb,255],4*j)
  return v
}
const colours=[[92,71,54],[165,124,100],[198,78,59],[120,175,85],[95,80,167],[165,124,100]]
const rows=colours.map((rgb,i)=>{
  const f=frame(rgb)
  const r=combine([f,frame([0,0,0]),f,frame([255,255,255]),f],skinModel)
  assert.deepEqual(Array.from(r.rgb.subarray(0,3)),rgb)
  assert.equal(r.data.length,pixels*31)
  assert.deepEqual(r.data.slice(0,31),Float32Array.from(estimate(rgb.map(v=>linear(v/255)),skinModel)))
  assert.equal(r.variation,1)
  return {...combine([f,f,f,f,f],skinModel),times:[0,1,2,3,4].map(n=>1100+i*1600+100*n)}
})
const scan={point:[154,163],model:skinModel.id,whiteBalance:'automatic',exposure:'unknown',rows}
assert.throws(()=>combine([],skinModel))
const buffer=await packScan(scan).arrayBuffer()
assert.equal(buffer.byteLength,scanBytes)
assert.deepEqual(unpackScan(buffer),scan)
const assess=rs=>checks(rs,rs.map(metrics))
assert.deepEqual(assess(rows),{drift:0,warnings:[]})
const poor=structuredClone(rows)
poor[0].rgb.fill(0);poor[1].rgb.fill(255);poor[3].variation=.4;poor[2].rgb=poor[1].rgb
assert.equal(assess(poor).warnings.length,5)
assert.throws(()=>unpackScan(buffer.slice(1)))
for(const tweak of [m=>m.steps.reverse(),m=>m.steps[2].times.fill(0),m=>m.point[0]=-2,m=>m.source='measured',m=>m.wavelengths[30]=500]){
  const changed=buffer.slice(0),h=new Uint8Array(changed,0,4096)
  const metadata=JSON.parse(new TextDecoder().decode(h.slice(0,h.indexOf(0))))
  tweak(metadata);h.fill(0);h.set(new TextEncoder().encode(JSON.stringify(metadata)))
  assert.throws(()=>unpackScan(changed))
}
new Float32Array(buffer,buffer.byteLength-4)[0]=NaN
assert.throws(()=>unpackScan(buffer))
const photo=createCube({width,height,data:frame(colours[0])},skinModel,1)
const saved=await packPhotoCube(photo).arrayBuffer()
assert.deepEqual(unpackPhotoCube(saved).data,photo.data)
console.log('Passed',steps.length,'light conditions, median, 31-band values, quality flags, binary round trip, invalid input and original photo format.')
