import {chromium} from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const phase=process.argv[2]||'after';
const output=process.env.QA_OUTPUT;assert(output,'QA_OUTPUT is required');fs.mkdirSync(output,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--mute-audio','--autoplay-policy=user-gesture-required']});
const results=[];
try{
 const context=await browser.newContext({permissions:['clipboard-read','clipboard-write']});
 for(const width of (process.env.QA_ONLY==='no-js'?[]:[1365,390]))for(const collection of ['sound','vision','language','general']){
  const page=await context.newPage();await page.setViewportSize({width,height:900});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const url=`https://universalmind.tv/informatics/research/?collection=${collection}&chapter=1`;
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:60000});
  const frame=page.frameLocator('#research-frame');
  await frame.locator('.chapter-reader .paper').first().waitFor({timeout:60000});
  const details=await frame.locator('body').evaluate(body=>({papers:body.querySelectorAll('.paper').length,trustBadges:body.querySelectorAll('.paper .trust-score').length,heading:body.querySelector('.chapter-opening h2')?.textContent,overflow:body.scrollWidth>innerWidth+1}));
  await page.screenshot({path:path.join(output,`${phase}-${collection}-${width}.png`)});
  if(phase!=='before'){
   const baseline=JSON.parse(fs.readFileSync(path.join(output,'before-browser.json'))).find(r=>r.collection===collection&&r.width===width);
   for(const key of ['papers','trustBadges','heading'])assert.equal(details[key],baseline[key],collection+' '+key);
   assert.equal(errors.length,0,errors.join('\n'));
   const menu=frame.locator('.research-share');assert.equal(await menu.count(),1);
   await menu.locator('summary').click();
   await menu.locator('[data-format=json][href]').waitFor({timeout:15000});
   const href=await menu.locator('[data-format=json]').getAttribute('href');assert(href.includes(collection+'/1.json'),href);
   if(width===1365&&collection==='sound'){
    await menu.locator('[data-copy-link]').click();
    assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),url);
    await menu.locator('[data-copy-text]').click();
    await menu.locator('[role=status]').filter({hasText:'Research text copied.'}).waitFor();
    const copied=await page.evaluate(()=>navigator.clipboard.readText());
    assert(copied.includes('Brain entrainment, sound and gene expression')&&copied.includes('Paper Trust Factor'));
    const downloaded=page.waitForEvent('download');await menu.locator('[data-format=json]').click();
    const download=await downloaded;const pack=JSON.parse(fs.readFileSync(await download.path()));assert.equal(pack.chapters[0].title,details.heading);
    await frame.getByRole('button',{name:'Black',exact:true}).click();
    await menu.locator('summary').click();
    const colors=await menu.locator('.research-share-panel').evaluate(el=>({background:getComputedStyle(el).backgroundColor,text:getComputedStyle(el).color}));
    const luminance=color=>color.match(/[\d.]+/g).slice(0,3).map(Number).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((n,v,i)=>n+v*[.2126,.7152,.0722][i],0);
    const light=[luminance(colors.background),luminance(colors.text)].sort((a,b)=>a-b);
    assert((light[1]+.05)/(light[0]+.05)>=4.5,JSON.stringify(colors));
    await page.screenshot({path:path.join(output,'sharing-menu-black-1365.png')});
    await frame.getByRole('button',{name:'White',exact:true}).click();
    await menu.locator('summary').click();
   }
   await menu.locator('summary').click();
   assert(!details.overflow,`${collection} at ${width} overflows`);
  }
  results.push({collection,width,url,...details,errors});
  for(const f of page.frames())await f.evaluate(()=>document.querySelectorAll('video,audio').forEach(el=>el.pause())).catch(()=>{});
  await page.close();
 }
 await context.close();
 if(phase!=='before'){
  const plain=await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:900}});
  for(const collection of ['sound','general']){
   const page=await plain.newPage();
   await page.goto(`https://universalmind.tv/informatics/research/?collection=${collection}&chapter=1`,{waitUntil:'load',timeout:60000});
   assert(await page.evaluate(()=>[...document.styleSheets].some(s=>s.href?.includes('research-sharing.css?v=20261203-2')&&s.cssRules.length>0)), 'Research stylesheet loaded');
   assert(await page.locator('#research-readable').isVisible());
   assert.equal(await page.locator('#research-readable').evaluate(el=>getComputedStyle(el).display),'block');
   assert((await page.locator('#research-readable .paper .trust-score').count())>0);
   await page.screenshot({path:path.join(output,`no-javascript-${collection}-390.png`)});
   results.push({collection,width:390,noJavaScript:true,trustBadges:await page.locator('#research-readable .trust-score').count()});
   await page.close();
  }
  const page=await plain.newPage();
  await page.goto('https://universalmind.tv/informatics/read/research/sound/1.html',{waitUntil:'load',timeout:60000});
  assert(await page.evaluate(()=>[...document.styleSheets].some(s=>s.href?.includes('research-sharing.css?v=20261203-2')&&s.cssRules.length>0)), 'Research stylesheet loaded');
  assert.equal(await page.locator('html').getAttribute('data-reading-background'),'white');
  assert((await page.locator('.paper .trust-score').count())>0);
  await page.screenshot({path:path.join(output,'reading-room-sound-390.png')});
  results.push({readingRoom:true,width:390,trustBadges:await page.locator('.paper .trust-score').count()});
  await page.close();await plain.close();
 }
}finally{await browser.close();fs.writeFileSync(path.join(output,phase+(process.env.QA_ONLY==='no-js'?'-no-js':'')+'-browser.json'),JSON.stringify(results,null,2));}
console.log(JSON.stringify({phase,pages:results.length,passed:true}));
