// Deterministic synthetic patches compared with HyperSpy and PyTorch on CPU.
import assert from 'node:assert/strict'
import {analyse} from '../Informatics/lab/patch-model.js'
import {skinModel} from '../Informatics/lab/minho.js'
import {reference,checkpoint} from '../Informatics/lab/minho-quality.js'
const expected=[
  {
    "mean": 0.4895787621665943,
    "coverage": 0.8316744243497871,
    "score": 0.8987511396408081
  },
  {
    "mean": 0.3002614729126455,
    "coverage": 0.9945493406088636,
    "score": 0.8466648459434509
  },
  {
    "mean": 0.3100000023841858,
    "coverage": null,
    "score": 0.8304896354675293
  },
  {
    "mean": 0.5990646379869632,
    "coverage": 0.990387777570432,
    "score": 0.916939377784729
  },
  {
    "mean": 0.5013071996142952,
    "coverage": 0.6832196296298041,
    "score": 0.8801862597465515
  }
]
assert.equal(checkpoint.model,skinModel.id)
assert.equal(reference.n,20736)
const patterns=[a=>a%97/98,a=>.3+Math.sin(a/47)*.1,()=>.31,a=>.6+.2*Math.cos(a/40)+.18*Math.sin(a/11),a=>(Math.floor(a/31)*17+a%31*5)%256/255]
patterns.forEach((pattern,i)=>{
  const patch=Float32Array.from({length:144*31},(_,k)=>pattern(k))
  const got=analyse(patch,skinModel.id)
  console.log(i,got)
  for(const key of ['score','coverage','mean']){
    const target=expected[i][key]
    if(target===null)assert.equal(got[key],null)
    else assert(Math.abs(got[key]-target)<(key==='score'?1e-5:1e-8))
  }
  assert.equal(analyse(patch,'unrecognised').score,null)
})
assert.throws(()=>analyse(new Float32Array(31),skinModel.id))
assert.throws(()=>analyse(new Float32Array(144*31).fill(NaN),skinModel.id))
