import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)('playwright')
const b=await chromium.launch({headless:true,args:['--mute-audio','--enable-automation','--disable-background-networking']})
let p
try{
 const cdp=await b.newBrowserCDPSession()
 assert.ok((await cdp.send('Browser.getBrowserCommandLine')).arguments.includes('--mute-audio'))
 p=await b.newPage({viewport:{width:1280,height:800}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(6500)
 await p.goto('https://staging.universalmind.tv/informatics/lab/')
 const data=await p.evaluate(async()=>{
   const rate=12000,tones=[261.6256,329.63,391.995]
   const wave=(hz,i)=>.2*Math.sin(2*Math.PI*hz*i/rate)
   const samples=Float32Array.from({length:4*rate},(_,i)=>{
     if(i<2*rate)return tones.reduce((a,b)=>a+wave(b,i),0)
     return wave(tones[Math.floor(i*4/rate)%3],i)
   })
   const worker=new Worker('./music.js',{type:'module'})
   try{
     return await new Promise((resolve,reject)=>{
       worker.onmessage=e=>resolve(e.data)
       worker.onerror=e=>reject(Error(e.message))
       worker.postMessage({samples,rate},[samples.buffer])
       setTimeout(()=>reject(Error('Worker timeout')),5000)
     })
   }finally{worker.terminate()}
 })
 assert.deepEqual(data.frames.map(f=>[f.chord,f.texture]),[['C major','together'],['C major','repeated']])
 const session={schema:'crimson/session-v1',source:'local',marks:[],music:{bpm:120,offset:0,frames:data.frames},map:[[249,0,1]],musicEnd:253,data:{pitch:[[250,261.6],[251,261.6],[252,261.6]]}}
 await p.locator('#library').click()
 await p.setInputFiles('#file',{name:'test.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(session))})
 await p.locator('[data-lane=pitch] .label').click()
 assert.match(await p.innerText('#harmony'),/Block chord candidate/)
 await p.locator('[data-abs="5"]').click()
 assert.match(await p.innerText('#harmony'),/Repeated arpeggio candidate/)
 assert.deepEqual(errors,[])
 console.log('Staging music worker and local review distinguish both calibration inputs. No audio playback.')
}finally{
 if(p){await p.evaluate(()=>document.querySelectorAll('audio,video').forEach(v=>v.pause())).catch(()=>{});await p.close()}
 await b.close()
}
