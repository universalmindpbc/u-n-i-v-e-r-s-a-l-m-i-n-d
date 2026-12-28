import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import path from 'node:path'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const {chromium}=createRequire(import.meta.url)('playwright')
const stage=process.argv.includes('staging')
const root='https://staging.universalmind.tv'
const url=stage?root+'/informatics/lab/':pathToFileURL(path.resolve('Informatics/lab/index.html')).href
const dir=process.env.QA_DIR||'/private/tmp/crimson-entry-tests-20261228'
fs.mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({headless:true,args:['--enable-automation','--mute-audio','--disable-background-networking',...stage?[]:['--allow-file-access-from-files']]})
const cdp=await browser.newBrowserCDPSession()
const flags=(await cdp.send('Browser.getBrowserCommandLine')).arguments
assert.ok(flags.includes('--mute-audio'))
const errors=[]
let page
const check=async(w,h)=>{
 await page.setViewportSize({width:w,height:h})
 await page.waitForTimeout(240)
 const metrics=await page.evaluate(()=>({width:innerWidth,overflow:document.documentElement.scrollWidth-innerWidth,
  height:document.body.scrollHeight,modal:document.querySelector('dialog[open]')?.scrollWidth-document.querySelector('dialog')?.clientWidth||0}))
 console.log(metrics)
 assert.ok(metrics.overflow<=1&&metrics.modal<=1)
}
const shot=async name=>page.screenshot({path:dir+'/'+name+'.png',fullPage:true})
const click=async selector=>page.locator(selector).click()
const close=()=>click('#close')
const finish=async()=>{
 if(!page||page.isClosed())return
 await page.evaluate(()=>document.querySelectorAll('video,audio').forEach(m=>m.pause())).catch(()=>{})
 await page.close()
}
try{
 page=await browser.newPage({viewport:{width:1440,height:900},offline:!stage})
 page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
 page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,220))})
 page.setDefaultTimeout(6500)
 await page.goto(url,{waitUntil:'domcontentloaded'})
 await page.waitForSelector('.lane')
 assert.equal(await page.innerText('#mode').then(s=>s.toLowerCase()),'ready')
 assert.equal(await page.locator('.lane').count(),9)
 assert.ok(!/simulation|simulated|proxies/i.test(await page.innerText('body')))
 await page.locator('#navigation').hover();await page.waitForSelector('#brand-tagline',{state:'visible'})
 assert.match(await page.innerText('#brand-tagline'),/A bioinformatics platform for mental health/)
 await page.mouse.move(0,0)
 await check(1440,900);await shot('start')
 await check(390,844);await shot('mobile-start')
 await click('#new');await shot('devices-mobile');await close()
 await check(1280,720);await click('#new');await shot('devices');await close()
 await click('#example');await check(1440,900);await shot('overview')
 await click('[data-view=deck][aria-pressed]');await shot('deck')
 await click('[data-view=detail][aria-pressed]');await shot('detail')
 await click('[data-view=stack][aria-pressed]')
 await click('#about');await shot('about');await click('#roadmap');await shot('roadmap');await close()
 await click('[data-lane=beats] .label');await shot('music');await close()
 await click('#lens');await shot('lens')
 if(await page.locator('#spots').isVisible()){await click('[data-x="0"]');await click('#pin');await click('[data-x=".49"]')}
 if(await page.locator('#paint').isVisible()){await click('#paint');await click('#paint')}
 await check(390,844);await shot('mobile-lens')
 await close();await shot('mobile')
 await click('#inspect');await shot('mobile-moment')
 assert.match(await page.locator('#content').innerText(),/4\.00 s earlier/)
 await click('#compare');await page.selectOption('#align','tap');await shot('mobile-group');await close()
 await check(320,640)
 await check(1280,720)
 await shot('laptop')
 if(process.argv.includes('quick'))console.log('Layouts tested')
 else await interactions()
 assert.deepEqual(errors,[])
}finally{await finish();await browser.close()}
async function interactions(){
 const content=()=>page.locator('#content').innerText()
 const file=(name,data)=>({name,mimeType:name.endsWith('.csv')?'text/csv':'application/json',buffer:Buffer.from(typeof data==='string'?data:JSON.stringify(data))})
 const save=async id=>{
  const d=page.waitForEvent('download')
  await click(id)
  return fs.readFileSync(await (await d).path(),'utf8')
 }
 const checkNav=async selector=>{
   const entries=await page.locator(selector+' a').evaluateAll(els=>els.map(a=>[a.textContent.trim(),new URL(a.href).pathname]))
   assert.deepEqual(entries.slice(-5),[['Universal Research','/informatics/research/'],['Learning','/informatics/research/learning/'],['Lab','/informatics/lab/'],['Connect your AI','/informatics/connect/'],['Partners','/informatics/partners/']])
 }
 if(stage){
   assert.ok(await page.locator('.brand-flower').evaluate(img=>img.complete&&img.naturalWidth>0))
   assert.ok(await page.evaluate(()=>crossOriginIsolated&&!!window.SharedArrayBuffer))
   await click('#navigation');await checkNav('#destinations');await page.keyboard.press('Escape')
 }
 for(const [width,height] of [[768,1024],[820,620],[861,640],[971,640],[1024,768],[1271,720],[401,800],[476,855],[1180,820],[1920,1080],[360,740],[390,844]]){
   await check(width,height)
 }
 await click('#about');await check(360,740);await click('#roadmap');await check(320,680)
 assert.match(await content(),/DOCK2/)
 assert.doesNotMatch(await content(),/\bDOK2\b/)
 await close()
 await check(1280,800)
 assert.equal(await page.locator('.lane').count(),9)
 await click('button[data-optics=lab]');assert.ok(await page.isHidden('[data-key=estimated]'))
 await click('button[data-optics=rgb]');assert.ok(await page.isHidden('[data-key=measured]'))
 await click('button[data-optics=both]')
 await click('[data-lane=atlas] .label')
 assert.equal(await page.locator('[data-abs]').count(),64)
 assert.match(await content(),/beat 57 of 64/)
 await click('[data-abs="440"]')
 assert.match(await content(),/beat 56 of 64/)
 await close()
 await click('#lens');await click('#trial');if(stage)assert.ok(await page.isChecked('#shen'));assert.ok(await page.isDisabled('#start'));await close()
 const graph=page.locator('[data-key=hr]')
 const box=await graph.boundingBox()
 for(const method of ['right','double']){
   const x=box.x+box.width*246/600,y=box.y+box.height/2
   if(method==='right')await page.mouse.click(x,y,{button:'right'})
   else await page.mouse.dblclick(x,y)
   await page.waitForSelector('#question')
   const stamp=(await page.textContent('#shared')).split('\n')[0]
   console.log(method,stamp,box,await graph.boundingBox())
   assert.match(stamp,/Session 04:06\.00/)
   assert.match(await page.textContent('#shared'),/Generated example/)
   await click('#oxtr');assert.match(await page.inputValue('#question'),/OXTR/)
   await shot('marker');await close()
 }
 await click('#library');await click('#demo')
 await click('#clock');await page.selectOption('#origin',{label:'Session'});await page.fill('#time','04:10');await click('#jump button')
 await click('#marks');assert.match(await content(),/03:36/);await close()
 await click('#inspect');await click('#pin');await click('#next');await click('#inspect')
 assert.match(await content(),/A · P001/);await click('#pin')
 await click('#clock');await page.fill('#time','03:40');await click('#jump button')
 assert.equal(await page.innerText('#when'),'04:10.00')
 await click('#in');assert.equal(await page.innerText('#range'),'5 min')
 await click('#out');await click('#mark')
 assert.match(await page.innerText('#marks'),/2 markers/)
 await click('#play');await page.waitForTimeout(250);await click('#play')
 assert.notEqual(await page.innerText('#when'),'04:10.00')
 await click('[data-lane="measured"] .label')
 await page.locator('#band').press('ArrowRight');assert.match(await content(),/590 nm/)
 await click('#magnify');assert.equal(await page.innerText('#range'),'10 s')
 await click('#range');await click('#library');await page.selectOption('#person','13');await click('#demo')
 assert.equal(await page.innerText('[data-lane="hr"] b'),'—')
 await click('#channels');await page.locator('#content input[value=atlas]').uncheck();await click('#apply')
 assert.equal(await page.locator('.lane').count(),8)
 await click('#lens')
 const cube={schema:'crimson/cube-v1',width:2,height:2,wavelengths:[440,460],source:'simulated',units:'relative',values:[.3,.1,.6,.2,.2,.6,.1,.8]}
 await page.setInputFiles('#cube',file('fixture.json',cube))
 await page.waitForFunction(()=>document.querySelector('#source').textContent.includes('Imported'))
 assert.match(await content(),/460 nm/)
 const curve=JSON.parse(await save('#curve'))
 assert.equal(curve.source,'simulated')
 await click('#sample')
 // A synthetic canvas stream avoids browser camera and microphone permissions.
 await page.evaluate(()=>{
   const fake=document.createElement('canvas')
   fake.width=400;fake.height=300
   const c=fake.getContext('2d')
   const paint=()=>{const ramp=c.createLinearGradient(0,0,400,300);ramp.addColorStop(0,'#396092');ramp.addColorStop(.55,'#b27c58');ramp.addColorStop(1,'#449b81');c.fillStyle=ramp;c.fillRect(0,0,400,300)}
   paint()
   Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{getUserMedia:async opts=>{
     if(opts.audio!==false)throw Error('Unexpected microphone request')
     window.testStream=fake.captureStream(15);setTimeout(paint,100);return window.testStream
   }}})
 })
 await click('#camera');await page.waitForSelector('#freeze',{timeout:5000});await click('#paint')
 await page.locator('#nm').press('ArrowRight')
 await click('[data-x="0"]');await click('#pin');await click('[data-x=".49"]')
 await click('#freeze')
 assert.equal(await page.evaluate(()=>window.testStream.getTracks()[0].readyState),'ended')
 await click('#generate');await page.waitForSelector('#saveCube')
 assert.equal(await page.locator('#bandViews button').count(),6)
 await click('[data-band="6"]')
 assert.match(await content(),/460 nm/)
 await click('#pin');await click('[data-x=".49"]')
 await shot('created')
 const generated=JSON.parse(await save('#saveCube'))
 assert.equal(generated.source,'estimated');assert.equal(generated.values.length,200*150*31)
 await click('#askCube');assert.ok(await page.isDisabled('#send'))
 assert.match(await page.textContent('#shared'),/RGB-estimated spectrum/)
 await click('#resume');assert.match(await content(),/460 nm/)
 await close()
 await click('#new');assert.ok(await page.isDisabled('#start'));await click('#consent');await click('#optics');await click('#start')
 await page.waitForSelector('#timer');await page.waitForTimeout(500)
 const pixel=()=>page.locator('#cam').evaluate(canvas=>Array.from(canvas.getContext('2d').getImageData(200,145,1,1).data))
 const original=await pixel()
 await click('#hyperspectral')
 await page.waitForTimeout(300);assert.notDeepEqual(await pixel(),original)
 await page.locator('#liveWave').press('ArrowRight')
 assert.match(await content(),/590 nm/)
 await click('#hyperspectral');await page.waitForTimeout(250)
 assert.deepEqual(await pixel(),original)
 await click('#snap')
 await page.keyboard.press('Space')
 await click('#finish')
 await click('#cubeEntry');await page.waitForSelector('#saveCube');await close()
 await click('#ask')
 assert.ok(await page.isDisabled('#send'));await click('#share')
 assert.ok(await page.isEnabled('#send'));await close()
 assert.equal(await page.evaluate(()=>window.testStream.getTracks()[0].readyState),'ended')
 assert.ok(await page.isVisible('#ask'));assert.ok(await page.isHidden('#group'))
 await click('#export');const run=JSON.parse(await save('#json'));await close()
 assert.equal(run.cube,undefined);assert.equal(run.marks.length,1);assert.equal(run.data.estimated[0][1].length,31);assert.ok(run.data.redness[0][1]>0)
 assert.doesNotMatch(JSON.stringify(run),/data:image|data:audio|token|blob:/)
 await click('#library');await page.setInputFiles('#file',file('replay.json',run))
 await page.waitForSelector('#modal',{state:'hidden'})
 await click('#library');await page.locator('details summary').click()
 await page.setInputFiles('#csv',file('eeg.csv','time_s,uV\n0,1\n1,2\n2,3'))
 await page.waitForSelector('#modal',{state:'hidden'})
 assert.equal(await page.innerText('[data-lane=eeg] b'),'1.0')
 await click('#export');assert.match(await save('#table'),/eeg/);await close()
 await page.clock.install()
 await click('#new');await click('#consent');await click('#start')
 await page.clock.fastForward(250000);await page.keyboard.press('Space')
 await page.clock.fastForward(350100)
 await page.waitForSelector('#modal',{state:'hidden'})
 await click('#export');const full=JSON.parse(await save('#json'));await close()
 assert.equal(full.elapsed,600);assert.equal(full.marks.length,1)
 assert.ok(Math.abs(full.marks[0]-250)<2)
 console.log('Controls, 600-second virtual rehearsal, synthetic video, stop, data isolation, roundtrip, CSV passed')
 await page.clock.resume().catch(()=>{})
 if(!stage)return
 await finish()
 page=await browser.newPage({viewport:{width:1280,height:780}})
 page.setDefaultTimeout(15000)
 // Never enter native fullscreen during QA. Verify dispatch, target, activation and fallback.
 await page.addInitScript(()=>{
   window.qaLaunch=[]
   Element.prototype.requestFullscreen=function(){
     window.qaLaunch.push([this.id,navigator.userActivation.isActive])
     return Promise.reject(new DOMException('Deliberate QA refusal','NotAllowedError'))
   }
   Element.prototype.webkitRequestFullscreen=Element.prototype.requestFullscreen
 })
 page.on('pageerror',err=>errors.push(err.message))
 const home=root+'/informatics/'
 for(const [i,slug] of ['research/','quantum/','lab/','research/learning/'].entries()){
   await page.goto(home,{waitUntil:'domcontentloaded'})
   await page.waitForSelector('#launch:enabled')
   assert.equal(await page.locator('.research-paths a svg').count(),4)
   assert.equal(await page.locator('.research-paths').getByRole('link',{name:'Lab',exact:true}).textContent(),'Lab')
   if(i===0)for(const [width,height] of [[1440,900],[1280,720],[1024,768],[768,1024],[390,844],[375,667],[320,640],[844,390],[667,375],[568,320]]){
     await page.setViewportSize({width,height});await page.waitForTimeout(200)
     const bounds=await page.evaluate(()=>{
       const box=s=>document.querySelector(s).getBoundingClientRect()
       const links=box('.research-paths')
       const orb=box('.uo .iam-realtime-voice__summon')
       const clear=links.right<=orb.left||links.bottom<=orb.top||links.top>=orb.bottom
       return [links.top>=box('#launch').bottom,links.left>=-1,links.right<=innerWidth+1,links.bottom<=innerHeight+1,links.bottom<=box('.ai-wiki-link').top+1,clear]
     })
     console.log('Landing bounds',width,height,bounds)
     await shot('landing-'+width)
     assert.ok(bounds.every(Boolean))
   }
   await page.setViewportSize(i===3?{width:390,height:844}:{width:1280,height:780})
   await page.locator('.research-paths a[href="/informatics/'+slug+'"]').click()
   await page.waitForURL(home+slug)
   assert.deepEqual(await page.evaluate(()=>window.qaLaunch),[[slug==='lab/'?'crimson-frame':'experience',true]])
   if(slug==='lab/'){
     const lab=page.frameLocator('#crimson-frame')
     await lab.locator('.lane').first().waitFor()
     assert.equal(await lab.locator('#about').textContent(),'CRIMSON LAB')
     assert.match(await page.title(),/^Crimson Lab/)
     await lab.locator('#lens').click();await lab.locator('#trial').click()
     const hasShen=await lab.locator('#shen').isEnabled()
     console.log('Lab embedded Shen',hasShen)
     if(!hasShen)assert.ok(await lab.locator('a[href="/informatics/lab/#shen"]').isVisible())
     await lab.locator('#close').click()
     await lab.locator('#home').click()
     await page.waitForURL(home)
     await page.waitForSelector('#launch')
   }
   else {
     const id=slug==='research/learning/'?'connect':slug.slice(0,-1)
     await page.waitForSelector('#'+id+'-panel:not([hidden])')
     await page.waitForFunction(id=>document.querySelector('#'+id+'-frame')?.contentDocument?.body?.innerText.length>60,id)
   }
   for(const frame of page.frames())await frame.evaluate(()=>document.querySelectorAll('audio,video').forEach(m=>m.pause())).catch(()=>{})
 }
 console.log('Four landing destinations passed')
 await page.setViewportSize({width:1280,height:780})
 await page.locator('#atlas-menu-toggle').first().click()
 await checkNav('#atlas-menu')
 await page.locator('#atlas-menu a[href$="/informatics/research/learning/"]').first().click()
 await page.waitForTimeout(500)
 assert.ok(page.url().includes('research/learning/'))
 await page.locator('#atlas-menu-toggle').first().click()
 await page.locator('#atlas-menu a[href$="/informatics/lab/"]').first().click()
 await page.waitForURL(url)
 await page.waitForSelector('.lane')
 console.log('Informatics menu order and Learning to Lab journey passed')
 if(process.argv.includes('gpt')){
   await click('#example')
   await page.locator('[data-key=hr]').click({button:'right'})
   await page.fill('#question','Explain this generated example heart rate group mean and excluded listeners in two sentences.')
   const response=page.waitForResponse(r=>r.url()==='https://informatics-universal-one-staging.universalmind.workers.dev/research'&&r.request().method()==='POST',{timeout:100000})
   await click('#send')
   const result=await response,body=await result.json()
   console.log('Research request',result.status(),body.model,body.providerResponses?.map(r=>r.status),body.answer?.length,body.error)
   assert.equal(result.status(),200)
   assert.ok(body.providerResponses.some(r=>r.status==='completed')&&body.answer.length>40)
   await page.waitForFunction(answer=>document.querySelector('#answer').textContent.startsWith(answer),body.answer)
   assert.match(body.answer,/generat|example|synthetic|simulat/i)
   await shot('universal-one')
   console.log('Universal One returned a completed OpenAI response displayed in the lab.')
 }
}
