import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({headless:true,args:['--mute-audio','--enable-automation','--disable-background-networking','--enable-unsafe-swiftshader']})
let page
try{
 const cdp=await browser.newBrowserCDPSession()
 assert.ok((await cdp.send('Browser.getBrowserCommandLine')).arguments.includes('--mute-audio'))
 page=await browser.newPage({viewport:{width:1470,height:956}})
 const start=Date.now(),log=(...a)=>console.log(((Date.now()-start)/1000).toFixed(1),...a)
 page.on('console',m=>log(m.type(),m.text().slice(0,280)))
 page.on('pageerror',e=>log('error',e.message.slice(0,240)))
 page.on('requestfailed',r=>log('failed',new URL(r.url()).pathname.slice(0,90),r.failure()?.errorText))
 page.on('response',r=>{if(/shen/.test(r.url()))log(r.status(),new URL(r.url()).pathname)})
 let reached=false
 await page.route('**/*',async route=>{
   const r=route.request(),u=new URL(r.url())
   if(u.pathname.endsWith('/shen-token.php')){
     reached=true
     return route.fulfill({status:403,json:{error:'QA stops before requesting credentials'}})
   }
   if(r.method()!=='GET'||u.hostname!=='staging.universalmind.tv')return route.abort()
   return route.continue()
 })
 await page.addInitScript(()=>{
   Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{getUserMedia:async o=>{
     if(o.audio)throw Error('unexpected audio')
     const canvas=document.createElement('canvas');canvas.width=640;canvas.height=480
     const c=canvas.getContext('2d');c.fillStyle='#bd8866';c.fillRect(0,0,640,480)
     return canvas.captureStream(15)
   }}})
 })
 await page.goto('https://staging.universalmind.tv/informatics/lab/',{waitUntil:'domcontentloaded'})
 for(const id of ['lens','trial','consent','start'])await page.locator('#'+id).click()
 let last=''
 for(let i=0;i<130;i++){
   await page.waitForTimeout(500)
   const s=await page.locator('#start').textContent()
   if(last!==s)log(last=s)
   if((await page.locator('#error').textContent()).trim())break
 }
 log('Result',await page.locator('#error').textContent(),'Reached credential gate',reached)
 assert.ok(reached)
}finally{
 if(page){await page.evaluate(()=>document.querySelectorAll('audio,video').forEach(v=>v.pause())).catch(()=>{});await page.close()}
 await browser.close()
}
