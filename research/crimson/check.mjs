import assert from 'node:assert/strict'
import {test} from 'node:test'
import {spawnSync} from 'node:child_process'
import {addRows,sim,group,sample,fresh,songTime,readSession,clock,windowStats} from '../../Informatics/lab/session.js'
import {estimate,project,bands,resample,region,readCube,difference,readModel} from '../../Informatics/lab/spectra.js'
import {analyse} from '../../Informatics/lab/music.js'
import {decodeHeart} from '../../Informatics/lab/strap.js'
test('track 03:40 maps to 04:10 with a separate marker at 03:36',()=>{
  const s=sim()
  assert.equal(clock(songTime(s,250)),'03:40')
  assert.equal(clock(songTime(s,s.marks[0])),'03:36')
  assert.equal(songTime(s,570),null)
  assert.equal(songTime(s,29),null)
  assert.equal(songTime(s,30),0)
  s.map=[[30,0,1],[75,45,0],[80,45,1],[100,2,1]]
  assert.equal(songTime(s,76),null)
  assert.equal(songTime(s,85),50)
  assert.equal(songTime(s,104),6)
})
test('independent source rates and missing windows',()=>{
  const s=fresh()
  addRows(s,'hr',[[1,66],[2,67],[3,73],[40,82]])
  assert.equal(sample(s,'hr',2.1),67)
  assert.equal(sample(s,'hr',10),null)
  assert.equal(sample(s,'ecg',0),null)
  assert.throws(()=>addRows(s,'hr',[[3,85],[3,80]]))
  assert.throws(()=>addRows(s,'hr',[[601,85]]))
  assert.throws(()=>addRows(s,'measured',[[0,Array(16).fill(.5)]]))
  assert.equal(windowStats(sim(13),'hr',250,5).valid,0)
  assert.equal(sample(readSession({...s,schema:'crimson/session-v1'}),'hr',3),73)
  assert.throws(()=>readSession({...sim(),schema:'crimson/session-v1'}))
})
test('listener exclusions, repeated taps, aligned peaks and time controls',()=>{
  const g=group(250)
  assert.equal(g.hr.included,93);assert.equal(g.measured.included,84)
  assert.equal(group(250,'tap').estimated.included,89)
  for(const mode of ['heart','tap','song','shuffle'])for(const row of Object.values(group(250,mode)))assert.equal(row.included+row.excluded,100)
  assert.notEqual(g.hr.mean,group(250,'shuffle').hr.mean)
})
test('no extrapolation beyond the camera span and no missing values treated as zero',()=>{
  const v=resample([440,500,700],[.2,.4,.8])
  assert.deepEqual(v.slice(0,4),Array(4).fill(null))
  assert.equal(difference(v,v).n,27)
  assert.equal(difference(v,v).rmse,0)
  assert.equal(difference([0,0],[1,1]).angle,null)
  assert.equal(estimate([1,0,0]).length,31)
  assert.throws(()=>readModel({weights:[]}))
})
test('an RGB reconstruction cannot uniquely resolve two different spectra',()=>{
  // Same three projections of two distinct curves, via a four-column linear dependence.
  const cols=[4,12,18,23].map(j=>project(bands.map((_,i)=>+(i===j))))
  const det=([a,b,c])=>a[0]*(b[1]*c[2]-c[1]*b[2])-a[1]*(b[0]*c[2]-c[0]*b[2])+a[2]*(b[0]*c[1]-c[0]*b[1])
  const offsets=cols.map((_,j)=>(-1)**j*det(cols.filter((_,i)=>i!==j)))
  const a=bands.map(()=>.5),b=a.slice()
  ;[4,12,18,23].forEach((j,i)=>b[j]+=offsets[i]*.2/Math.max(...offsets.map(Math.abs)))
  assert.ok(difference(a,b).rmse>.01)
  assert.ok(difference(project(a),project(b)).rmse<1e-12)
})
test('cube dimensions, typed bands, patch selection and invalid ordering',()=>{
  const o={schema:'crimson/cube-v1',width:2,height:1,source:'simulated',units:'relative',wavelengths:[400,410],values:[1,2,3,4]}
  assert.deepEqual(region(readCube(o),0,0,2),[2,3])
  assert.throws(()=>readCube({...o,wavelengths:[410,410]}))
  assert.throws(()=>readCube({...o,values:[1]}))
})
test('heart rate service packets include RR in milliseconds and contact state',()=>{
  const packet=bytes=>decodeHeart(new DataView(Uint8Array.from(bytes).buffer))
  assert.deepEqual(packet([22,61,0,4,0,3]),{hr:61,rr:[1000,750],contact:true})
  assert.equal(packet([1,44,1]).hr,300)
  assert.throws(()=>packet([16,75,2]))
})
test('analysis of silent input and isolated calibration pulses',()=>{
  const s=new Float32Array(12000*8)
  assert.equal(analyse(s,12000).bpm,null)
  for(let i=0;i<s.length;i+=6000)s[i]=1
  assert.equal(analyse(s,12000).bpm,120)
})
test('local MCP only serves the same simulated cohort',()=>{
  const requests=[['initialize',{}],['tools/list',{}],... [220,999].map(trackSeconds=>['tools/call',{name:'crimson_simulation_window',arguments:{trackSeconds}}])]
  const res=spawnSync(process.execPath,['research/crimson/mcp.mjs'],{input:requests.map(([method,params],id)=>JSON.stringify({jsonrpc:'2.0',method,params,id})).join('\n'),encoding:'utf8'})
  const replies=res.stdout.trim().split('\n').map(JSON.parse)
  assert.equal(replies[1].result.tools.length,1)
  assert.deepEqual(replies[2].result.structuredContent.rows,group(250))
  assert.ok(replies[3].error)
})
import fs from 'node:fs'
import {alpha,beta,gamma,atlasPaths,position,note,midi,classify} from '../../Informatics/lab/atlas.js'
import {atlasAt,melodyAt} from '../../Informatics/lab/session.js'
test('the three Crimson sequences match the published Atlas, with continuous 24-position phase',()=>{
  const m=JSON.parse(fs.readFileSync('Informatics/m9p24.json'))
  assert.deepEqual(alpha,m.alpha.display_values)
  assert.deepEqual(gamma,m.gamma.clock_positions)
  assert.deepEqual(paths[0].positions,m.conventions.clock_labels)
  assert.deepEqual(paths[2].values,m.gamma.clockwise_values)
  assert.deepEqual(beta,m.beta.display_cycle)
  assert.equal(position(64).beat,64);assert.equal(position(65).beat,1)
  assert.equal(position(65).clock,17);assert.equal(position(24).gamma,9)
  const x=atlasAt(sim(),250)
  assert.equal(x.beat,57);assert.equal(x.beta,7);assert.equal(x.bar,15)
  assert.equal(beatless(),null)
  function beatless(){return atlasAt(fresh(),250)}
  assert.equal(melodyAt(sim(),250).scale,'C major')
  assert.equal(note(midi(440)),'A4')
  assert.match(classify([60,64,67,72]),/arpeggio/)
})
import {createCube,serializeCube,linear} from '../../Informatics/lab/spectra.js'
import {momentSummary} from '../../Informatics/lab/questions.js'
test('cube preserves spatial order and estimates each band from linear RGB before display',()=>{
 const data=Uint8ClampedArray.from(Array.from({length:8},(_,i)=>i%4<2?[128,0,0,255]:[0,0,255,255]).flat())
 const cube=readCube(JSON.parse(serializeCube(createCube({width:4,height:2,data}))))
 assert.equal(cube.source,'estimated')
 assert.deepEqual(cube.wavelengths,bands)
 assert.equal(cube.data.length,62)
 for(const [i,rgb] of [[0,[linear(128/255),0,0]],[1,[0,0,1]]])
  estimate(rgb).forEach((v,k)=>assert.ok(Math.abs(cube.data[31*i+k]-v)<1e-6))
})
test('question preview preserves time and gaps and excludes private identifiers and hidden channels',()=>{
 const s=fresh()
 s.id='Test private identity';s.marks=[246]
 s.data.hr=[[246,72]];s.data.eeg=[[246,123.456]]
 s.annotations=[{t:246,label:'Test private label'}]
 const {summary,example}=momentSummary(s,246,['hr'],18,5,'hr')
 assert.equal(example,false)
 assert.match(summary,/04:06.00 · Track 03:36.00/)
 assert.match(summary,/72.000 bpm/)
 assert.doesNotMatch(summary,/private|123.456|group means/)
 assert.doesNotMatch(momentSummary(s,258,['hr'],18,5).summary,/72.000/)
})

import {beatTime} from '../../Informatics/lab/session.js'
import {harmonyAt,phrases,phrasePoint} from '../../Informatics/lab/phrasing.js'
import {paths} from '../../Informatics/lab/atlas.js'
test('three aligned paths match the clock and the beat picker handles a pause, a skipped segment and a rate change',()=>{
  assert.deepEqual(paths.map(p=>p.name),['Alpha','Beta','Gamma'])
  assert.deepEqual(paths.map(p=>p.values),[alpha,[4,8,7,5,1,2],[9,3,3,9,6,6]])
  const s=sim()
  s.map=[[30,0,1],[35,5,0],[40,5,2],[45,20,1]]
  assert.equal(beatTime(s,31,11),40)
  assert.equal(beatTime(s,31,15),41)
  assert.equal(beatTime(s,31,33),null)
  assert.equal(beatTime(s,31,41),45)
})
test('two-second chord estimates distinguish an isolated triad, a repeating order and ambiguous input',()=>{
  const rate=12000,tones=[261.6256,329.63,391.995]
  const wave=(hz,i)=>.2*Math.sin(2*Math.PI*hz*i/rate)
  const signal=Float32Array.from({length:8*rate},(_,i)=>{
    if(i<2*rate)return tones.reduce((a,b)=>a+wave(b,i),0)
    if(i<4*rate)return wave(tones[Math.floor(i*4/rate)%3],i)
    if(i<6*rate)return wave(tones[0],i)
    return 0
  })
  assert.deepEqual(analyse(signal,rate).frames.map(f=>[f.chord,f.texture]),[
    ['C major','together'],['C major','repeated'],[null,null],[null,null]])
})
test('descriptors omit uncertain frames and never use frisson markers or interpolate missing chords',()=>{
  const s=fresh()
  s.music={frames:['A minor','G major','C major',null,'C major','<invalid>'].map(chord=>({chord,outside:.25}))}
  const h=harmonyAt(s,34)
  assert.equal(h.major,2);assert.equal(h.minor,1);assert.equal(h.now.arrival,true)
  assert.equal(h.pair.steps,5);assert.equal(h.pair.ratio,2**(5/12))
  assert.equal(harmonyAt(s,36).unknown,1)
  assert.equal(harmonyAt(s,38).now.arrival,null)
  assert.equal(harmonyAt(s,40).now,null)
  assert.equal(phrasePoint(phrases(s),6,'outside',15),null)
  assert.equal(phrasePoint(phrases(s),6,'arrival'),null)
  s.marks=[34,35];assert.deepEqual(harmonyAt(s,34),h)
  assert.doesNotMatch(momentSummary(s,34,['hr'],18,5).summary,/C major|musical hypotheses/i)
})

import {packPhotoCube,unpackPhotoCube} from '../../Informatics/lab/spectra.js'
test('photo sampling keeps neighbouring pixels separate in the default and optional models',()=>{
 const frame={width:4,height:3,data:Uint8ClampedArray.from(Array.from({length:12},(_,i)=>[i*21,70,126,255]).flat())}
 const custom={id:'test',weights:bands.map(()=>[0,0,0,0,0,0,0,.5,0,0])}
 for(const model of [null,custom]){
   const cube=createCube(frame,model,1)
   assert.equal(cube.data.length,4*3*31)
   for(let i=0;i<12;i++){
     const expected=estimate([i*21,70,126].map(x=>linear(x/255)),model)
     expected.forEach((v,k)=>assert.ok(Math.abs(cube.data[i*31+k]-v)<1e-6))
   }
 }
})
test('full resolution photo export keeps every value and rejects bad sizes and samples',async()=>{
 const frame={width:800,height:600,data:new Uint8ClampedArray(800*600*4).fill(97)}
 const cube=createCube(frame,null,1)
 const buffer=await packPhotoCube(cube).arrayBuffer()
 assert.equal(buffer.byteLength,1024+800*600*31*4)
 const restored=unpackPhotoCube(buffer)
 assert.equal(restored.model,'linear-smooth-v1')
 assert.deepEqual(restored.data,cube.data)
 assert.throws(()=>unpackPhotoCube(buffer.slice(0,1500)))
 restored.data[9]=NaN
 assert.throws(()=>unpackPhotoCube(buffer))
})

test('M9 P24 highlights all 24 positions across three 64-beat grids and reports the same values to Universal One',()=>{
  const ref=JSON.parse(fs.readFileSync('Informatics/m9p24.json'))
  for(let i=1;i<=192;i++){
    const a=position(i),j=i%24,interval=Math.floor(j/4)
    assert.equal(a.alpha,ref.alpha.display_values[j])
    assert.equal(a.beta,ref.beta.display_cycle[interval])
    assert.equal(a.gamma,j%4?null:ref.gamma.clockwise_values[interval])
    const html=atlasPaths(a)
    const lit=[...html.matchAll(/class="on" title="(.*?)"/g)].map(m=>m[1])
    assert.equal(lit.length,j%4?2:3)
    assert.equal(lit[0],'Alpha '+a.alpha+' · position '+a.clock)
    assert.equal(lit[1],'Beta '+a.beta+' · positions '+a.from+' to '+a.to)
    assert.equal(html.includes('class="from"'),j%4!==0)
  }
  const report=t=>momentSummary(sim(),t,['atlas'],18,5).summary
  assert.match(report(250),/position 9, Alpha 7, Beta 7, Gamma between positions 8 and 12/)
  assert.match(report(249.5),/position 8, Alpha 3, Beta 7, Gamma 3/)
  assert.doesNotMatch(report(250)+report(249.5),/Epsilon/)
})

import {skinModel} from '../../Informatics/lab/minho.js'
import {initialise,makeSampler,guide,matchEvent,summarise,restoreOptics,spectrum} from '../../Informatics/lab/optical.js'
test('the deployed RGB31 coefficients reproduce the offline Minho predictions',()=>{
  const parity=JSON.parse(fs.readFileSync('research/crimson/minho-parity.json'))
  const report=JSON.parse(fs.readFileSync('research/crimson/minho-report.json'))
  assert.equal(report.selected,skinModel.id)
  assert.equal(new Set(report.files.map(f=>f.file_id)).size,29)
  assert.deepEqual(['train','validation','test'].map(s=>report.files.filter(f=>f.split===s).length),[18,5,6])
  for(const [i,rgb] of parity.input.entries()){
    assert.ok(spectrum(rgb,skinModel.id).every((v,k)=>Math.abs(v-parity.output[i][k])<1e-8))
  }
})
test('two 30 s summaries keep sides, timing, movement exclusions and missing intervals isolated',()=>{
  const s=fresh();s.optical=initialise();s.elapsed=600;s.marks=[220,275]
  assert.deepEqual(guide('left',true),guide('right',false))
  const sample=makeSampler()
  let glare=false
  const ctx={getImageData:x=>({data:new Uint8ClampedArray(36*36*4).fill(glare?255:x<180?122:167)})}
  for(let t=0;t<600;t+=.25){
    if(t>=274&&t<=276)continue
    glare=t===29
    s.optical.rows.push(sample(ctx,t))
  }
  summarise(s)
  const {opening,closing}=s.optical.snapshots
  assert.equal(Object.keys(s.optical.snapshots).length,2)
  assert.equal(opening.left.excluded,2)
  assert.notDeepEqual(opening.left.curve,opening.right.curve)
  assert.equal(closing.right.valid,120)
  assert.equal(s.optical.events[1].observed,null)
  assert.equal(matchEvent(s.optical,220.03).observed,220)
  const restored=readSession(JSON.parse(JSON.stringify({schema:'crimson/session-v1',...s})))
  assert.deepEqual(restored.optical.snapshots,s.optical.snapshots)
  for(const r of restored.optical.rows)if(r.t>=30)r.left.rgb=[.6,.1,.3]
  summarise(restored)
  assert.deepEqual(restored.optical.snapshots.opening,opening)
  assert.notDeepEqual(restored.optical.snapshots.closing,closing)
  assert.throws(()=>restoreOptics({...s.optical,model:'unknown'}))
  assert.throws(()=>restoreOptics({...s.optical,rows:s.optical.rows.slice().reverse()}))
})

test('guided cheek fit matches offline coefficients and older sessions keep Minho',()=>{
  const fixture=JSON.parse(fs.readFileSync('research/crimson/cheek-parity.json'))
  const rgb=fixture.rgb.map(x=>((x/255+.055)/1.055)**2.4)
  const o=initialise()
  assert.equal(o.model,'crimson-minho-issa-cheek-v1')
  const sample={rgb,clipping:0,change:0,texture:0,reason:null}
  o.rows=Array.from({length:120},(_,i)=>({t:i/4,left:sample,right:sample}))
  const reopen=model=>{
    const s={optical:restoreOptics({...o,model}),elapsed:30,marks:[10]}
    summarise(s)
    assert.equal(s.optical.model,model)
    const curve=s.optical.events[0].right
    assert.ok(curve.every((v,i)=>Math.abs(v-s.optical.snapshots.opening.left.curve[i])<1e-10))
    return curve
  }
  const guided=reopen(o.model)
  assert.equal(guided.length,31)
  assert.ok(guided.every((v,i)=>Math.abs(v-fixture.expected[i])<1e-10))
  const prior=reopen(skinModel.id)
  assert.deepEqual(prior,estimate(rgb,skinModel))
  assert.notDeepEqual(prior,guided)
  assert.throws(()=>spectrum(rgb,'unknown'))
})

test('all 26 RGB terms preserve training order for photos, live snapshots and region curves',()=>{
  const rgba=[143,95,70,255]
  const [r,g,b]=rgba.slice(0,3).map(v=>linear(v/255))
  const target=[1,r,g,b,r*r,g*g,b*b,r*g,g*b,b*r]
  const rgb=[r,g,b]
  for(let i=0;i<3;i++)for(let j=i;j<3;j++)for(let k=j;k<3;k++)target.push(rgb[i]*rgb[j]*rgb[k])
  target.push(...[r,g,b,r*g,g*b,b*r].map(Math.sqrt))
  const model={id:'qa-26',weights:bands.map((_,i)=>target.map((_,j)=>+(i===j)))}
  const frame={data:Uint8ClampedArray.from(Array(4).fill(rgba).flat()),width:2,height:2}
  const expected=target.concat([0,0,0,0,0])
  assert.deepEqual(estimate(rgb,model),expected)
  for(const step of [1,2]){
    const cube=createCube(frame,model,step)
    assert.equal(cube.model,model.id)
    for(let i=0;i<cube.data.length;i++)assert.ok(Math.abs(cube.data[i]-expected[i%31])<1e-7)
    assert.ok(!serializeCube(cube).includes('weights'))
  }
})
