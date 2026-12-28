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
  if(route.request().isNavigationRequest()&&route.request().frame().parentFrame())return route.fulfill({contentType:'text/html',body:'<!doctype html><title>Frame boundary</title>'})
  let file=decodeURIComponent(url.pathname).replace(/^\/[Ii]nformatics\//,'Informatics/').replace(/^\//,'')
  if(file==='Informatics/research/learning/'||file==='Informatics/research/')file='Informatics/chapters/research.html'
  if(file==='Informatics/geometry/')file='Informatics/chapters/geometry.html'
  if(file.endsWith('/'))file+='index.html'
  if(!/^(Informatics|site-navigation)\//.test(file)||file.includes('..')||!fs.existsSync(file))return route.abort()
  return route.fulfill({path:file})
}
const widths=[1440,1381,1280,1271,1191,1180,1081,1024,971,970,880,871,820,768,761,760,651,650,551,550,476,430,401,390,360,320]
try{
  const cdp=await browser.newBrowserCDPSession()
  assert.ok((await cdp.send('Browser.getBrowserCommandLine')).arguments.includes('--mute-audio'))
  for(const slug of ['lab/','research/learning/','geometry/','research/']){
    const lab=slug==='lab/'
    const p=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'no-preference'})
    try{
      if(!stage)await p.route('**/*',checkout)
      p.setDefaultTimeout(10000)
      p.on('pageerror',e=>{if(stage)issues.push([slug,e.message.slice(0,130)])})
      await p.addInitScript(()=>{Element.prototype.requestFullscreen=Element.prototype.webkitRequestFullscreen=()=>Promise.reject(new Error('Disabled in QA'))})
      await p.goto(base+slug,{waitUntil:'domcontentloaded'})
      const trigger=p.locator('.inf-masthead .inf-menu-trigger')
      const menu=p.locator('[data-global-menu]')
      const tip=p.locator('#brand-tagline')
      const word=trigger.locator('span').last()
      const hidden=async reason=>{
        assert.equal(await tip.evaluate(t=>getComputedStyle(t).visibility),'hidden',slug+' '+reason)
      }
      await p.mouse.move(880,580)
      await hidden('on arrival')
      await trigger.focus()
      await p.waitForTimeout(180)
      await hidden('focus with the pointer away')
      await trigger.blur()
      assert.equal(await trigger.count(),1)
      assert.equal(await trigger.getAttribute('aria-label'),'Universal Informatics navigation')
      assert.equal(await trigger.locator('a,[data-about],[data-global-about],.inf-bars').count(),0)
      assert.equal(await trigger.evaluate(b=>b.textContent.trim()),'UNIVERSALINFORMATICS')
      await trigger.waitFor({state:'visible'})
      await p.waitForTimeout(400)
      const title=slug.split('/').filter(Boolean).pop()
      for(const width of widths){
        await p.setViewportSize({width,height:width===320?640:900})
        await p.waitForTimeout(65)
        const metrics=await trigger.evaluate(button=>{
          const header=button.closest('header'),m=button.getBoundingClientRect()
          const mark=button.querySelector('img').nextElementSibling.getBoundingClientRect()
          const arrow=button.querySelector('.inf-chevron').getBoundingClientRect()
          const style=getComputedStyle(button)
          const rects=[...header.querySelectorAll('a,button,summary')].map(el=>[el.id||el.tagName,el.getBoundingClientRect()]).filter(([,r])=>r.width&&r.height)
          const problems=[]
          for(const [i,[name,r]] of rects.entries()){
            if(r.left<-.5||r.right>innerWidth+.5)problems.push('outside '+name)
            for(const [other,b] of rects.slice(i+1))if(r.left<b.right-1&&b.left<r.right-1&&r.top<b.bottom-1&&b.top<r.bottom-1)problems.push(name+' overlaps '+other)
          }
          if(arrow.left<mark.right||arrow.left-mark.right>14||m.height<40||!arrow.width||style.backgroundColor!=='rgba(0, 0, 0, 0)'||style.borderTopWidth!=='0px'||style.boxShadow!=='none')problems.push('masthead alignment')
          if(document.documentElement.scrollWidth>innerWidth+1)problems.push('overflow')
          return {width:innerWidth,x:Math.round(m.x),height:m.height,problems}
        })
        stats.push({title,...metrics})
        if(metrics.problems.length)issues.push([title,width,metrics.problems])
        if([1440,390,320,761,1081].includes(width)){
          await p.screenshot({path:out+'/masthead-'+title+'-'+width+'.png',clip:{x:0,y:0,width,height:width<=650?196:119}})
        }
        if([1440,390,320].includes(width)){
          await trigger.locator('.inf-chevron').click()
          await menu.waitFor({state:'visible'})
          assert.equal(await trigger.getAttribute('aria-expanded'),'true')
          const box=await menu.boundingBox()
          if(box.x<0||box.x+box.width>width+1||box.y+box.height>(width===320?641:901))issues.push([title,width,'menu off screen',box])
          if(width!==320)await p.screenshot({path:out+'/menu-'+title+'-'+width+'.png',clip:{x:0,y:0,width:Math.min(width,690),height:735}})
          await p.keyboard.press('End')
          assert.equal(await p.evaluate(()=>document.activeElement.textContent.trim()),'Partners')
          await p.keyboard.press('Escape')
          assert.ok(await menu.isHidden())
          assert.ok(await trigger.evaluate(el=>el===document.activeElement))
          await p.mouse.move(4,8)
          await hidden('after Escape and pointer exit')
          await p.keyboard.press('ArrowDown')
          assert.equal(await p.evaluate(()=>document.activeElement.textContent.trim()),'About')
          await p.mouse.click(4,8)
          assert.ok(await menu.isHidden())
          const original=p.url()
          for(const part of [trigger.locator('img'),word,trigger]){
            await part.hover()
            await tip.waitFor({state:'visible'})
            assert.equal(await tip.textContent(),'bioinformatics platform for mental health')
            const style=await tip.evaluate(el=>{
              const s=getComputedStyle(el)
              return [s.fontFamily,s.fontSize,s.fontStyle,s.color,s.backgroundColor,s.transitionDuration,s.top]
            })
            assert.deepEqual(style,['Georgia, serif',width>720?'11px':'10px','italic','rgb(169, 179, 184)','rgba(0, 0, 0, 0)','0.7s, 0s','38px'])
            if(part===word&&width===1440){
              await p.waitForTimeout(870)
              await p.screenshot({path:out+'/rollover-'+title+'.png',clip:{x:0,y:0,width:570,height:115}})
            }
            assert.ok(await menu.isHidden())
            const options=part===trigger?{position:{x:12,y:20}}:{}
            await part.click(options)
            await menu.waitFor({state:'visible'})
            assert.ok(await tip.isHidden())
            assert.equal(p.url(),original)
            assert.equal(p.context().pages().length,1)
            await trigger.click()
            assert.ok(await menu.isHidden())
          }
          await p.mouse.move(4,8)
          await hidden('on leaving the focused button')
        }
      }
      await p.setViewportSize({width:1280,height:800})
      if(!lab)await p.locator('#film').evaluate(e=>e.dataset.navTest='preserved')
      await trigger.click()
      const about=menu.locator('a').first()
      assert.equal(await about.textContent(),'About')
      if(lab){
        assert.equal(await about.getAttribute('target'),'_blank')
        if(stage){
          const opened=p.waitForEvent('popup')
          await about.click()
          const popup=await opened
          try{
            await popup.waitForSelector('#about-panel',{timeout:10000})
            assert.ok(await popup.locator('#brand-tagline').isHidden())
          }
          finally{await pauseAndClose(popup)}
          assert.equal(await p.innerText('#when'),'04:10.00')
        }
      }else{
        await about.click()
        await p.waitForSelector('#about-panel')
        await hidden('after choosing About')
        await p.waitForTimeout(850)
        await hidden('while focus remains after navigation')
        await p.screenshot({path:out+'/arrival-'+title+'.png',clip:{x:0,y:0,width:570,height:115}})
        await trigger.hover()
        await tip.waitFor({state:'visible'})
        await p.mouse.move(830,470)
        await hidden('after moving away from the masthead')
        assert.equal(await p.locator('#film').getAttribute('data-nav-test'),'preserved')
        assert.ok(await menu.isHidden())
      }
      console.log(title,'tested',widths.length,'widths')
    }finally{await pauseAndClose(p)}
  }
}finally{
  await browser.close()
  console.log('Issues',JSON.stringify(issues).slice(0,1100))
  if(out)fs.writeFileSync(out+'/masthead-qa.json',JSON.stringify({stage,stats,issues},null,2))
}
assert.deepEqual(issues,[])
async function pauseAndClose(p){
  for(const frame of p.frames())await frame.evaluate(()=>document.querySelectorAll('audio,video').forEach(m=>m.pause())).catch(()=>{})
  await p.close()
}
