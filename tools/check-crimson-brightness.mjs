import assert from 'node:assert/strict'
import {field} from './crimson-white.mjs'
import {compare,summarise,comparison,patternURL} from '../Informatics/lab/brightness.js'
import {skinModel} from '../Informatics/lab/minho.js'

const bytes=Buffer.from(patternURL.split(',')[1],'base64')
assert(bytes.equals(field(406)))
assert(bytes.includes(Buffer.from([99,73,67,80,9,16,0,1])))
const names=comparison.map(([name])=>name)
assert.deepEqual(names,['Dark','Standard','HDR full','HDR edge','Dark','HDR edge','HDR full','Standard','Dark'])
const fixture=(delta)=>comparison.map(([,,key],i)=>({
  time:i*2000+200,signal:15+i/4+delta[key],clipped:0,dark:0,variation:.01
}))
const settings={exposure:'automatic',whiteBalance:'unknown'}
const assess=rs=>compare(rs,settings)
for(const i of [1,2,3]){
  const levels=[0,8,8,8]
  levels[i]=13
  const r=assess(fixture(levels))
  assert.equal(r.headline,names[i]+' led both camera rounds')
  assert.equal(r.fixed,false)
  for(const [j,row] of r.results.entries()){
    assert.equal(row.first,levels[j+1])
    assert.equal(row.second,row.first)
  }
}
assert.equal(assess(fixture([0,10,10,5])).headline,'No clear difference')
assert.equal(assess(fixture([0,0,0,0])).headline,'Little change in the camera image')
for(const edits of [{clipped:.2},{dark:.8},{variation:.2},{signal:40}]){
  const rows=fixture([0,10,14,5])
  Object.assign(rows[2],edits)
  assert.equal(assess(rows).headline,'Repeat recommended')
}
const rows=fixture([0,10,12,4])
assert.throws(()=>assess(rows.slice(1)))
rows[3].time=0
assert.throws(()=>assess(rows))
const frames=Array.from({length:5},()=>new Uint8ClampedArray(64*48*4).fill(127))
const profile=summarise(frames,[0,100,200,300,400],skinModel)
assert(profile.signal>21&&profile.signal<22)
assert.equal(profile.time,200)
assert.equal(profile.curve.length,31)
assert(!('rgb' in profile||'data' in profile))
console.log('Passed HDR stimulus, both orders, drift correction, all mode rankings, ties, inconsistent capture, quality gates, timestamps and patch reduction.')
