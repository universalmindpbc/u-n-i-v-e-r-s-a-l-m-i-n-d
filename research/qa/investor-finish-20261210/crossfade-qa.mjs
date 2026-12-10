import fs from 'node:fs';
import assert from 'node:assert/strict';
import {chromium} from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
const server=await chromium.launchServer({headless:true,executablePath:'/Users/benkorbel/Library/Caches/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-mac-arm64/chrome-headless-shell',args:['--mute-audio']});
assert(server.process().spawnargs.includes('--mute-audio'));
const browser=await chromium.connect(server.wsEndpoint());
const result={nativeFullscreenInvoked:false,audioDisabled:true,checks:[]};
try{
 for(const width of [1440,390]){
  const context=await browser.newContext({viewport:{width,height:width===1440?1000:844}});
  await context.addInitScript(()=>{let owner=null;Object.defineProperty(document,'fullscreenElement',{get:()=>owner,configurable:true});Element.prototype.requestFullscreen=function(){owner=this;document.dispatchEvent(new Event('fullscreenchange'));return Promise.resolve()};});
  const page=await context.newPage();
  await page.goto('https://staging.universalmind.tv/invest/',{waitUntil:'networkidle'});
  assert((await page.locator('link[rel="stylesheet"]').getAttribute('href')).includes('finish-2'));
  await page.click('#enter');await page.waitForTimeout(2200);
  for(const [time,pair] of [[11000,[0,1]],[21000,[1,2]],[31000,[2,3]],[41000,[3,0]]]){
   const opacity=await page.evaluate(time=>{const images=[...document.querySelectorAll('.still')];images.forEach(el=>el.getAnimations().forEach(animation=>{animation.pause();animation.currentTime=time}));return images.map(el=>({opacity:Number(getComputedStyle(el).opacity),loaded:el.complete&&el.naturalWidth>0}));},time);
   for(const index of pair){assert(opacity[index].loaded);assert(Math.abs(opacity[index].opacity-.5)<.01,JSON.stringify({width,time,opacity}));}
   result.checks.push({width,time,opacity});
  }
  for(const [label,time] of [['portrait',5000],['biology',15000]]){
   await page.evaluate(time=>document.querySelectorAll('.still').forEach(el=>el.getAnimations().forEach(animation=>{animation.pause();animation.currentTime=time})),time);
   await page.waitForTimeout(300);
   await page.screenshot({path:decodeURIComponent(new URL('./qa/final-'+width+'-'+label+'.png',import.meta.url).pathname)});
  }
  assert(await page.locator('#fullscreen').isHidden());
  await context.close();
 }
 console.log('PASS all four photograph transitions overlap, including the loop boundary, at desktop and mobile sizes. Final screenshots captured.');
}finally{
 fs.writeFileSync(new URL('./qa/crossfade-results.json',import.meta.url),JSON.stringify(result,null,2));
 await browser.close();await server.close();
}
