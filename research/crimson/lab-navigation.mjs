import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const playwright=createRequire(import.meta.url)('playwright')
const base='https://staging.universalmind.tv/informatics/'
const local=process.argv.includes('local'),baseline=process.argv.includes('baseline')
const engine=process.argv.includes('webkit')?'webkit':'chromium'
const root=new URL(base).origin
const browser=await playwright[engine].launch({headless:true,...engine==='chromium'?{args:['--enable-automation','--mute-audio','--disable-background-networking']}:{} })
const report=[],errors=[]
try {
 if(engine==='chromium'){
  const cdp=await browser.newBrowserCDPSession()
  assert.ok((await cdp.send('Browser.getBrowserCommandLine')).arguments.includes('--mute-audio'))
 }
 const context=await browser.newContext({viewport:{width:1470,height:956},serviceWorkers:'block'})
 // No media or physical devices. Emulate an already active fullscreen owner.
 await context.addInitScript(()=>{
  HTMLMediaElement.prototype.play=async function(){}
  window.requests=[]
  window.exits=0
  const disabled=()=>Promise.reject(new DOMException('QA stub','NotAllowedError'))
  Element.prototype.requestFullscreen=Element.prototype.webkitRequestFullscreen=function(){
   window.requests.push(this.id)
   return disabled()
  }
  document.exitFullscreen=document.webkitExitFullscreen=()=>{window.exits++;return disabled()}
  try{localStorage.setItem('informatics-library-background','video')}catch{}
 })
 await context.route('**/*',async route=>{
  const r=route.request(),u=new URL(r.url())
  if(u.origin!==root||r.resourceType()==='media'||/\.(mp3|m4a|m3u8|mp4|webm|wav)$/i.test(u.pathname)||r.method()!=='GET')return route.abort()
  if(!local)return route.continue()
  let file=decodeURIComponent(u.pathname).replace(/^\/[Ii]nformatics\//,'Informatics/').replace(/^\//,'')
  if(file==='Informatics/research/learning/'&&!u.searchParams.has('embedded'))file='Informatics/chapters/research.html'
  if(/^Informatics\/[a-z-]+\/$/.test(file)&&!u.searchParams.has('embedded')&&fs.existsSync('Informatics/chapters/'+file.split('/')[1]+'.html'))file='Informatics/chapters/'+file.split('/')[1]+'.html'
  if(file.endsWith('/'))file+='index.html'
  if(!/^(Informatics|site-navigation)\//.test(file)||file.includes('..')||!fs.existsSync(file)||!fs.statSync(file).isFile())return route.abort()
  return route.fulfill({path:file})
 })
 const p=await context.newPage()
 p.setDefaultTimeout(14000)
 p.on('pageerror',e=>{errors.push(e.message.slice(0,180));console.log('pageerror',e.message.slice(0,160))})
 context.on('page',popup=>{errors.push('unexpected new tab');popup.close().catch(()=>{})})
 const visit=async path=>{
  console.log("Checking",path||"splash")
  await p.goto(base+path,{waitUntil:'domcontentloaded',timeout:40000})
  await p.waitForSelector('#launch:enabled',{state:'attached'})
  await p.evaluate(()=>{
   window.hostDocument=document
   window.owner=document.querySelector('#experience')
   window.filmNode=document.querySelector('#film')
  })
 }
 const menu=async path=>{
  await p.locator('#atlas-toggle').click()
  const item=p.locator('#atlas-menu a[href$="/informatics/'+path+'"]')
  await item.click()
 }
 const lab=p.frameLocator('#crimson-frame'),quantum=p.frameLocator('#quantum-frame')
 async function validate(){
  await p.waitForURL(base+'lab/')
  await p.locator('#crimson-frame.ready').waitFor()
  await lab.locator('.lane:visible, #flight:visible').first().waitFor()
  assert.equal(await lab.locator('.lane').count(),await lab.locator('#flight').isVisible()?14:9)
  assert.ok(await lab.locator('#lens').isVisible())
  const info=await p.evaluate(()=>{
   const frame=document.querySelector('#crimson-frame')
   const rect=frame.getBoundingClientRect()
   return {same:window.hostDocument===document&&window.owner===document.querySelector('#experience')&&window.filmNode===document.querySelector('#film'),inside:window.owner?.contains(frame),top:document.elementFromPoint(innerWidth/2,innerHeight/2)===frame,exits:window.exits,fit:Math.abs(rect.width-innerWidth)<2&&Math.abs(rect.height-innerHeight)<2}
  })
  assert.deepEqual(info,{same:true,inside:true,top:true,exits:0,fit:true})
  assert.equal(context.pages().length,1)
 }
 async function white(){
  await quantum.locator('[data-quantum-background=white][aria-pressed=true]').waitFor()
  assert.equal(await quantum.locator('body').evaluate(b=>getComputedStyle(b).backgroundColor),'rgb(255, 255, 255)')
  await p.waitForFunction(()=>getComputedStyle(document.querySelector('#quantum-panel')).backgroundColor==='rgb(255, 255, 255)')
  const header=await p.evaluate(()=>{
   const style=selector=>getComputedStyle(document.querySelector(selector))
   return {
    film:style('#film').visibility,
    bar:style('#experience>header').backgroundColor,
    menu:style('#atlas-menu').backgroundColor,
    current:style('#atlas-menu [aria-current=page]').color
   }
  })
  assert.equal(header.film,'visible')
  assert.equal(header.bar,'rgba(0, 0, 0, 0)')
  assert.match(header.menu,/^rgba?\(11, 17, 22[,)]/)
  assert.equal(header.current,'rgb(255, 255, 255)')
 }
 await visit('quantum/')
 await quantum.locator('[data-quantum-background]').first().waitFor()
 if(baseline){
  const starting=await quantum.locator('[aria-pressed=true][data-quantum-background]').textContent()
  await menu('lab/')
  await p.waitForTimeout(1800)
  console.log({engine,starting,url:p.url(),firstLoad:await p.evaluate(()=>({same:window.hostDocument===document,body:document.body?.innerText?.length,frames:document.querySelectorAll('#crimson-frame').length})),tabs:context.pages().length})
 }else{
  await white()
  for(const option of ['video','black','white']){
   await quantum.locator('[data-quantum-background='+option+']').click()
   assert.equal(await p.locator('html').getAttribute('data-quantum-reading'),option)
   assert.equal(await quantum.locator('[aria-pressed=true][data-quantum-background]').getAttribute('data-quantum-background'),option)
  }
  await quantum.locator('[data-quantum-background=video]').click()
  await p.evaluate(()=>{Object.defineProperty(document,'fullscreenElement',{configurable:true,get:()=>window.owner})})
  await menu('lab/');await validate()
  assert.deepEqual(await p.evaluate(()=>window.requests),[])
  await lab.locator('button[data-view=deck]').click()
  await lab.locator('#navigation').click()
  await lab.locator('#destinations a[href$="/informatics/quantum/"]').click()
  await p.waitForURL(base+'quantum/');await white()
  await p.goBack();await validate()
  assert.equal(await lab.locator('button[data-view=deck]').getAttribute('aria-pressed'),'true')
  await p.goForward();await p.waitForURL(base+'quantum/');await white()
  report.push('White first, Video, Black, White, preserved host and Lab state, Back and Forward')
  const paths=['research/','research/learning/','sound/','geometry/']
  for(const path of paths){
   await visit(path)
   await p.locator('#experience:not([hidden])').waitFor()
   const original=new URL(p.url())
   if(path==='sound/')await p.locator('a.measurement-lab').first().click()
   else await menu('lab/')
   await validate()
   await p.waitForTimeout(420)
   assert.equal(p.url(),base+'lab/')
   await lab.locator('#home').click()
   await p.waitForFunction(path=>location.pathname===path,original.pathname)
   assert.equal(new URL(p.url()).pathname,original.pathname)
   await p.locator('#crimson-frame').waitFor({state:'hidden'})
   assert.ok(await p.locator('#experience').isVisible())
   report.push(path+' to Lab and back')
  }
  await p.setViewportSize({width:390,height:844})
  await visit('')
  await p.locator('.research-paths a[href="/informatics/lab/"]').click()
  await validate()
  assert.deepEqual(await p.evaluate(()=>window.requests),['experience'])
  await lab.locator('#home').click();await p.waitForURL(base)
  await p.locator('#launch').waitFor()
  await p.goForward();await validate()
  await lab.locator('#navigation').click()
  await lab.locator('#destinations a[href$="/informatics/research/learning/"]').click()
  await p.waitForURL(base+'research/learning/')
  await p.locator('#connect-panel:not([hidden])').waitFor()
  await menu('lab/');await validate()
  report.push('Mobile splash, home, forward, Learning and menu return')
  // Drop a single dashboard module to exercise the recovery path on a cold load.
  await visit('quantum/')
  await white()
  await p.route('**/informatics/lab/app.js*',r=>r.abort(),{times:1})
  await menu('lab/')
  const start=p.locator('#crimson-view .crimson-start')
  await start.getByText('Opening Crimson Lab…').waitFor()
  assert.ok(await start.getByRole('button',{name:'Back to Informatics'}).isVisible())
  const retry=start.getByRole('button',{name:'Retry'})
  await retry.waitFor({timeout:22000})
  await retry.click()
  await validate()
  await lab.locator('#home').click()
  await p.waitForURL(base+'quantum/')
  report.push('Blocked first load, visible recovery, Retry, single-step return')
  assert.deepEqual(errors,[])
  console.log(JSON.stringify({engine,local,report,tabs:context.pages().length}))
 }
}finally{
 for(const c of browser.contexts())for(const p of c.pages()){
  for(const f of p.frames())await f.evaluate(()=>document.querySelectorAll('audio,video').forEach(v=>v.pause())).catch(()=>{})
  await p.close().catch(()=>{})
 }
 await browser.close()
}
