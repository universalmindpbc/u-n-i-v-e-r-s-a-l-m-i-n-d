const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {chromium}=require('playwright')
const url='https://staging.universalmind.tv/informatics/lab/'
// Run from the repository root. Default to local files with no network access.
// --staging checks the same journey against the approved staging host.
// Camera and private-model responses are fixtures in both cases.
const online=process.argv.includes('--staging')
async function probe(browser,caseId){
 const c=await browser.newContext({viewport:{width:393,height:755},hasTouch:true,isMobile:true,serviceWorkers:'block'})
 const p=await c.newPage()
 const errors=[],requests=[]
 try{
   p.setDefaultTimeout(9000)
   p.on('pageerror',e=>errors.push(e.message))
   p.on('request',r=>requests.push(r.method()+' '+new URL(r.url()).pathname))
   await p.route('**/*',r=>{
     const u=new URL(r.request().url())
     if(u.origin!==new URL(url).origin)return r.abort()
     if(u.pathname.endsWith('/research.php'))return r.fulfill({json:{model:{id:'hyper-skin-rgb31-v1',encoding:'linear-rgb',weights:Array.from({length:31},(_,i)=>Array.from({length:26},(_,j)=>j===1?.2+i/60:0))},remaining:240}})
     if(r.request().method()!=='GET')return r.abort()
     if(online)return r.continue()
     const f=path.join(process.cwd(),u.pathname.replace('/informatics/','/Informatics/').replace(/\/$/,'/index.html'))
     if(fs.existsSync(f))return r.fulfill({path:f})
     return r.abort()
   })
   await p.addInitScript(test=>{
     const proto=HTMLVideoElement.prototype
     const request=proto.requestVideoFrameCallback
     window.testState={frames:0,callbacks:0,plays:0,phases:[]}
     const s=window.testState
     if(test==='badtime'){
       proto.requestVideoFrameCallback=function(cb){
         return request.call(this,(t,m)=>{s.callbacks++;cb(t,{...m,mediaTime:0})})
       }
     }else if(test==='lost'||test==='stuck'||test==='frozen'){
       proto.requestVideoFrameCallback=()=>-1
       Object.defineProperty(proto,'currentTime',{get:()=>0})
       proto.getVideoPlaybackQuality=()=>({totalVideoFrames:0,droppedVideoFrames:0})
       Object.defineProperty(proto,'webkitDecodedFrameCount',{get:()=>0})
     }
     const play=HTMLMediaElement.prototype.play
     proto.play=function(){s.plays++;return play.call(this)}
     Object.defineProperty(navigator.mediaDevices,'getUserMedia',{value:async opts=>{
       if(opts.audio!==false)throw Error('No audio allowed')
       const canvas=document.createElement('canvas')
       canvas.width=480;canvas.height=640
       const ctx=canvas.getContext('2d')
       const draw=()=>{
         const hex=document.querySelector('#modal').style.getPropertyValue('--illumination')
         if(hex&&s.phases.at(-1)!==hex)s.phases.push(hex)
         if((test==='frozen'||test==='stuck'&&s.plays<2)&&s.frames>4)return
         s.frames++
         const col=({'#ffffff':[166,130,75],'#ff0000':[199,82,54],'#00ff00':[94,162,78],'#0000ff':[86,81,178]})[hex]||[88,73,56]
         ctx.fillStyle='rgb('+col.join(',')+')';ctx.fillRect(0,0,480,640)
         ctx.fillStyle='rgba(120,120,140,.55)';ctx.fillRect(0,(s.frames%14)*4+307,480,4)
       }
       draw()
       const stream=canvas.captureStream(30)
       window.track=stream.getVideoTracks()[0]
       const timer=setInterval(()=>track.readyState==='ended'?clearInterval(timer):draw(),40)
       return stream
     }})
     window.fixtureInstalled=true
   },caseId)
   await p.goto(url,{waitUntil:'load',timeout:30000})
   assert(await p.evaluate(()=>window.fixtureInstalled===true))
   await p.click('#lens')
   await p.selectOption('#method','private')
   await p.waitForSelector('#lockFit:visible')
   await p.click('#illumination')
   assert.match(await p.innerText('#overline'),/Hyper-Skin/i)
   requests.length=0
   await p.click('#lightCamera');await p.click('#lightStart:enabled')
   await p.waitForSelector('#modal.light-on')
   if(caseId==='pause'){
     await p.waitForTimeout(680)
     await p.evaluate(()=>document.querySelector('.light-view video').pause())
   }
   if(caseId==='cancel'){
     await p.waitForTimeout(1450)
     await p.click('#lightStop')
     await p.waitForTimeout(6000)
     assert(await p.isVisible('#lightCamera')&&!await p.isVisible('#lightError'))
   }else{
     await p.waitForSelector('#lightSave:visible,#lightError:visible',{timeout:22000})
   }
   const outcome=await p.evaluate(()=>({...testState,track:track.readyState,issue:document.querySelector('#lightError')?.textContent||'',result:document.querySelector('#lightModel')?.textContent||'',cubes:document.querySelectorAll('#lights button').length}))
   console.log(caseId,JSON.stringify(outcome),'requests',requests.length)
   assert.equal(requests.length,0);assert.equal(errors.length,0)
   assert.equal(outcome.track,'ended')
   if(caseId==='frozen'){
     assert.match(outcome.issue,/No fresh frames during Ambient/)
     assert.equal(outcome.cubes,0)
   }
   else if(caseId!=='cancel'){
     assert.equal(outcome.cubes,6);assert.match(outcome.result,/Hyper-Skin/)
     assert.deepEqual(outcome.phases,['#000000','#ffffff','#ff0000','#00ff00','#0000ff','#ffffff'])
     if(caseId==='pause'||caseId==='stuck')assert.equal(outcome.plays,2)
   }
 }finally{
   await p.evaluate(()=>{window.track?.stop();document.querySelectorAll('video').forEach(v=>v.pause())}).catch(()=>{})
   await c.close()
 }
}
;(async()=>{
 const b=await chromium.launch({headless:true,args:['--mute-audio','--disable-background-networking','--no-first-run','--enable-automation']})
 try{
   assert((await(await b.newBrowserCDPSession()).send('Browser.getBrowserCommandLine')).arguments.includes('--mute-audio'))
   for(const test of ['badtime','lost','pause','stuck','frozen','cancel'])await probe(b,test)
   console.log(online?'staging':'local','all camera cases passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,650));process.exitCode=1})
