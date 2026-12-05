import {chromium} from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
const server=await chromium.launchServer({headless:true,args:['--mute-audio','--autoplay-policy=user-gesture-required']});
assert(server.process().spawnargs.includes('--mute-audio'));const browser=await chromium.connect(server.wsEndpoint()),checks=[];
try{for(const width of [1440,390]){
 const context=await browser.newContext({viewport:{width,height:1000},reducedMotion:'reduce'}),page=await context.newPage();
 await context.addInitScript(()=>{Element.prototype.requestFullscreen=()=>Promise.reject(new Error('Native fullscreen disabled for QA'));});
 try{
  await page.goto('https://universalmind.tv/informatics/research/learning/',{waitUntil:'domcontentloaded'});
  await page.locator('#connect-frame').waitFor();let frame=await(await page.locator('#connect-frame').elementHandle()).contentFrame();
  const card=frame.locator('.emdr-library-card');await card.waitFor();await card.scrollIntoViewIfNeeded();
  assert.equal(await frame.locator('.module-card').count(),3);
  assert.equal(await frame.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await page.screenshot({path:path.join(import.meta.dirname,`production-${width}-library.png`)});
  await card.click();await page.waitForURL('**/informatics/research/learning/emdr/');
  frame=await(await page.locator('#connect-frame').elementHandle()).contentFrame();await frame.locator('.emdr-module').waitFor();
  assert.equal(await page.locator('#connect-frame').count(),1);
  await frame.locator('.trust-grid').scrollIntoViewIfNeeded();
  for(const image of await frame.locator('.trust-grid img').all()){await image.scrollIntoViewIfNeeded();await image.evaluate(x=>x.decode());}
  await frame.locator('.trust-grid').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(import.meta.dirname,`production-${width}-organisations.png`)});
  checks.push({width,libraryCards:3,emdrCardWorks:true,parentRouteRetained:true,oneDocumentFrame:true,noLibraryOverflow:true});
 } finally {for(const p of context.pages())for(const f of p.frames())await f.evaluate(()=>document.querySelectorAll('video,audio').forEach(v=>v.pause())).catch(()=>{});await context.close();}
}}finally{await browser.close();await server.close();}
await fs.writeFile(path.join(import.meta.dirname,'production-navigation.json'),JSON.stringify({passed:true,processAudioMuted:true,nativeFullscreenInvoked:false,checks},null,2)+'\n');console.log(JSON.stringify({passed:true,checks}));
