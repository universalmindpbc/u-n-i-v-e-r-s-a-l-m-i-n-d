import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
const {chromium}=createRequire(import.meta.url)('playwright')
const stage=process.argv.includes('staging')
const out=process.env.QA_DIR
const base='https://staging.universalmind.tv/informatics/'
const stats=[],issues=[]
const browser=await chromium.launch({headless:true,args:['--enable-automation','--mute-audio','--disable-background-networking']})
// Test checkout files in memory before deployment. No server and no external media.
async function checkout(route){
  const url=new URL(route.request().url())
  if(url.origin!==new URL(base).origin)return route.abort()
  if(route.request().isNavigationRequest()&&route.request().frame().parentFrame()&&url.pathname!=="/informatics/lab/")return route.fulfill({contentType:'text/html',body:'<!doctype html><title>Frame boundary</title>'})
  let file=decodeURIComponent(url.pathname).replace(/^\/[Ii]nformatics\//,'Informatics/').replace(/^\//,'')
  if(file==='Informatics/research/learning/'||file==='Informatics/research/')file='Informatics/chapters/research.html'
  if(file==='Informatics/sound/')file='Informatics/chapters/sound.html'
  if(file.endsWith('/'))file+='index.html'
  if(!/^(Informatics|site-navigation)\//.test(file)||file.includes('..')||!fs.existsSync(file))return route.abort()
  return route.fulfill({path:file})
}
try {
  const cdp=await browser.newBrowserCDPSession()
  assert.ok((await cdp.send('Browser.getBrowserCommandLine')).arguments.includes('--mute-audio'))
  for(const width of [1440,390,320]) {
    const mobile=width<700
    const p=await browser.newPage({viewport:{width,height:mobile?844:900},isMobile:mobile,hasTouch:mobile})
    try {
      if(!stage)await p.route('**/*',checkout)
      p.setDefaultTimeout(15000)
      await p.addInitScript(()=>{Element.prototype.requestFullscreen=Element.prototype.webkitRequestFullscreen=()=>Promise.reject(Error('Disabled in QA'))})
      p.on('pageerror',e=>{if(stage)issues.push(e.message.slice(0,124))})
      await p.goto(base+'sound/',{waitUntil:'domcontentloaded'})
      const section=p.locator('#music-measurement')
      await section.waitFor({state:'visible'})
      assert.ok(await p.locator('#brand-tagline').isHidden())
      assert.ok((await section.innerText()).includes('Crimson Lab now lets you explore the timeline, mark a peak moment and create a 31-band spectral estimate from a photo.'))
      const figures=section.locator('.measurement-figures figure')
      assert.equal(await figures.count(),3)
      const link=section.getByRole('link',{name:'Open Crimson Lab',exact:true})
      assert.equal(await link.count(),1)
      assert.equal(await link.getAttribute('href'),'/informatics/lab/')
      assert.equal(await figures.first().locator('button + a.measurement-lab').count(),1)
      const first=figures.first().locator('button')
      await first.scrollIntoViewIfNeeded()
      await first.locator('img').evaluate(e=>e.decode())
      await first.click()
      await p.locator('.measurement-dialog[open]').waitFor()
      await p.locator('[data-measurement-close]').click()
      await link.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}))
      await p.waitForTimeout(320)
      const metrics=await link.evaluate(a=>{
        const r=a.getBoundingClientRect(),img=a.previousElementSibling.getBoundingClientRect()
        return {width:innerWidth,x:r.x,y:r.y,height:r.height,right:r.right,gap:r.top-img.bottom,overflow:document.documentElement.scrollWidth-innerWidth}
      })
      console.log(width,metrics)
      assert.ok(metrics.x>=0&&metrics.right<=width+1&&metrics.height===44&&metrics.gap>=0&&metrics.gap<=24&&metrics.overflow<=1)
      await p.screenshot({path:out+'/sound-lab-'+width+'.png'})
      if(mobile)await link.tap()
      else {await link.focus();await p.keyboard.press('Enter')}
      await p.waitForURL(base+'lab/')
      const lab=p.frameLocator('#crimson-frame')
      await lab.locator('.lane').first().waitFor()
      assert.equal(await lab.locator('.lane').count(),9)
      assert.ok(await lab.locator('#brand-tagline').isHidden())
      assert.equal(await lab.locator('#mode').textContent(),'Illustrative data')
      assert.equal(p.context().pages().length,1)
      stats.push(metrics)
    }finally{
      for(const f of p.frames())await f.evaluate(()=>document.querySelectorAll('audio,video').forEach(m=>m.pause())).catch(()=>{})
      await p.close()
    }
  }
}finally{
  await browser.close()
  fs.writeFileSync(out+'/sound-qa.json',JSON.stringify({stage,stats,issues},null,2))
}
assert.deepEqual(issues,[])
console.log('Sound Atlas to Crimson Lab passed')
