import {createRequire} from 'node:module'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const {chromium}=createRequire(import.meta.url)('playwright')
const stage=process.argv.includes('staging')
const browser=await chromium.launch({headless:true,args:['--mute-audio','--enable-automation','--allow-file-access-from-files','--disable-background-networking']})
const dir=process.env.QA_DIR||'/private/tmp/crimson-entry-tests-20261228'
fs.mkdirSync(dir,{recursive:true})
let p
try{
 const cdp=await browser.newBrowserCDPSession()
 assert.ok((await cdp.send('Browser.getBrowserCommandLine')).arguments.includes('--mute-audio'))
 p=await browser.newPage({viewport:{width:1024,height:768},offline:!stage})
 p.setDefaultTimeout(7500)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(()=>{
  window.devices=[]
  Object.defineProperty(navigator,'bluetooth',{value:{requestDevice:async()=>{
   const device=new EventTarget(),channel=new EventTarget()
   channel.startNotifications=async()=>channel
   device.id='device-'+devices.length
   device.gatt={connected:false,connect:async()=>{
     device.gatt.connected=true
     return {getPrimaryService:async()=>({getCharacteristic:async()=>channel})}
   },disconnect(){this.connected=false}}
   device.send=hr=>{
     channel.value=new DataView(new Uint8Array([16,hr,0,3]).buffer)
     channel.dispatchEvent(new Event('characteristicvaluechanged'))
   }
   devices.push(device)
   return device
  }}})
  Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia:()=>{throw Error('Unexpected camera activation')}}})
 })
 await p.goto(stage?'https://staging.universalmind.tv/informatics/lab/':pathToFileURL(path.resolve('Informatics/lab/index.html')).href)
 const click=s=>p.locator(s).click()
 await click('#lens')
 const image=await p.evaluate(()=>{
   const canvas=document.createElement('canvas');canvas.width=1600;canvas.height=1200
   const ctx=canvas.getContext('2d')
   for(let j=0;j<6;j++)for(let i=0;i<8;i++){
     ctx.fillStyle='rgb('+((i+1)*26)+','+((j+1)*36)+','+(220-(i+j)*14)+')'
     ctx.fillRect(i*200,j*200,200,200)
   }
   ctx.fillStyle='#ffffff'
   for(let x=0;x<1600;x+=4)ctx.fillRect(x,400,2,60)
   return canvas.toDataURL().split(',')[1]
 })
 await p.setInputFiles('#photo',{name:'chart.png',mimeType:'image/png',buffer:Buffer.from(image,'base64')})
 await click('#generate')
 await p.waitForSelector('#askCube')
 assert.match(await p.textContent('#overline'),/800 × 600 × 31/)
 assert.equal(await p.locator('#image').evaluate(c=>c.width),800)
 const strip=()=>p.locator('#image').evaluate(c=>Array.from(c.getContext('2d').getImageData(2,210,2,1).data))
 const smooth=await strip()
 await click('#soft')
 const original=await strip()
 assert.notDeepEqual(original.slice(0,3),original.slice(4,7))
 assert.notDeepEqual(original,smooth)
 await click('#soft')
 await click('#pin');await click('[data-x=".49"]')
 const d=p.waitForEvent('download')
 await click('#curve')
 const data=JSON.parse(fs.readFileSync(await (await d).path(),'utf8'))
 assert.equal(data.curve.length,31);assert.notDeepEqual(data.curve,data.pin)
 await p.screenshot({path:dir+'/photo.png'})
 await click('#soft')
 const download=p.waitForEvent('download')
 await click('#saveCube')
 const saved=await download
 assert.match(saved.suggestedFilename(),/\.crimson$/)
 const localPath=await saved.path()
 assert.equal(fs.statSync(localPath).size,1024+800*600*31*4)
 await click('#sample')
 const restoredPath=localPath+'.crimson'
 await saved.saveAs(restoredPath)
 await p.setInputFiles('#cube',restoredPath)
 await p.waitForFunction(()=>document.getElementById('source').textContent.includes('Imported'))
 assert.match(await p.textContent('#overline'),/800 × 600 × 31/)
 const back=p.waitForEvent('download');await click('#curve')
 const restored=JSON.parse(fs.readFileSync(await (await back).path(),'utf8'))
 assert.deepEqual(restored.curve,data.curve)
 assert.equal(restored.model,'minho-polynomial-d65-v1')
 assert.deepEqual(restored.pin,data.pin)
 assert.deepEqual(restored.region,data.region)
 console.log('Full photo resolution, adjacent detail, smoothing, export and reimport verified')
 await click('#close')
 await click('#new');await click('#pairWatch')
 await p.waitForFunction(()=>document.getElementById('pairWatch').textContent==='Watch paired')
 await click('#strap');await click('#consent');await click('#start')
 await p.waitForSelector('#timer')
 await p.evaluate(()=>{devices[0].send(79);devices[1].send(74)})
 await p.waitForFunction(()=>document.querySelector('#sensor').textContent.includes('Watch 79 bpm'))
 await p.keyboard.press('Space');await click('#finish')
 assert.equal(await p.locator('[data-lane=watch] b').textContent(),'79.0')
 assert.equal(await p.locator('[data-lane=strap] b').textContent(),'74.0')
 assert.ok(await p.evaluate(()=>devices.every(d=>!d.gatt.connected)))
 assert.deepEqual(errors,[])
 console.log('Independent photo regions and concurrent synthetic Bluetooth inputs verified. Both disconnected.')
}finally{
 if(p){await p.evaluate(()=>document.querySelectorAll('audio,video').forEach(v=>v.pause())).catch(()=>{});await p.close()}
 await browser.close()
}
