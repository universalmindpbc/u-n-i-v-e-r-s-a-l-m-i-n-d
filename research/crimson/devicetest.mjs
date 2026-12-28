import {createRequire} from 'node:module'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const {chromium}=createRequire(import.meta.url)('playwright')
const stage=process.argv.includes('staging')
const browser=await chromium.launch({headless:true,args:['--mute-audio','--enable-automation','--allow-file-access-from-files','--disable-background-networking']})
const dir='/private/tmp/crimson-entry-tests-20261228'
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
   const canvas=document.createElement('canvas');canvas.width=480;canvas.height=360
   const ctx=canvas.getContext('2d')
   for(let j=0;j<6;j++)for(let i=0;i<8;i++){
     ctx.fillStyle='rgb('+((i+1)*26)+','+((j+1)*36)+','+(220-(i+j)*14)+')'
     ctx.fillRect(i*60,j*60,60,60)
   }
   return canvas.toDataURL().split(',')[1]
 })
 await p.setInputFiles('#photo',{name:'chart.png',mimeType:'image/png',buffer:Buffer.from(image,'base64')})
 await click('#generate')
 await p.waitForSelector('#askCube')
 await click('#pin');await click('[data-x=".49"]')
 const d=p.waitForEvent('download')
 await click('#curve')
 const data=JSON.parse(fs.readFileSync(await (await d).path(),'utf8'))
 assert.equal(data.curve.length,31);assert.notDeepEqual(data.curve,data.pin)
 await p.screenshot({path:dir+'/photo.png'})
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
