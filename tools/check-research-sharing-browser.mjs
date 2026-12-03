import {chromium} from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const phase=process.argv[2]||'after';
const output=process.env.QA_OUTPUT;assert(output,'QA_OUTPUT is required');fs.mkdirSync(output,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--mute-audio','--autoplay-policy=user-gesture-required']});
const results=[];
try{
 const context=await browser.newContext();
 for(const width of [1365,390])for(const collection of ['sound','vision','language','general']){
  const page=await context.newPage();await page.setViewportSize({width,height:900});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const url=`https://staging.universalmind.tv/informatics/research/?collection=${collection}&chapter=1`;
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:60000});
  const frame=page.frameLocator('#research-frame');
  await frame.locator('.chapter-reader .paper').first().waitFor({timeout:60000});
  const details=await frame.locator('body').evaluate(body=>({papers:body.querySelectorAll('.paper').length,trustBadges:body.querySelectorAll('.paper .trust-score').length,heading:body.querySelector('.chapter-opening h2')?.textContent,overflow:body.scrollWidth>innerWidth+1}));
  await page.screenshot({path:path.join(output,`${phase}-${collection}-${width}.png`)});
  if(phase!=='before'){
   const menu=frame.locator('.research-share');assert.equal(await menu.count(),1);
   await menu.locator('summary').click();
   await menu.locator('[data-format=json]').waitFor();
   const href=await menu.locator('[data-format=json]').getAttribute('href');assert(href.includes(collection+'/1.json'),href);
   await menu.locator('summary').click();
   assert(!details.overflow,`${collection} at ${width} overflows`);
  }
  results.push({collection,width,url,...details,errors});
  for(const f of page.frames())await f.evaluate(()=>document.querySelectorAll('video,audio').forEach(el=>el.pause())).catch(()=>{});
  await page.close();
 }
 await context.close();
}finally{await browser.close();fs.writeFileSync(path.join(output,phase+'-browser.json'),JSON.stringify(results,null,2));}
console.log(JSON.stringify({phase,pages:results.length,passed:true}));
