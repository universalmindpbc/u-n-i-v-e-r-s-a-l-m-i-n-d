import {chromium} from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
const root=path.resolve(import.meta.dirname,'../../..'),origin='https://staging.universalmind.tv',live=process.argv.includes('--live');
const mode=live?'staging':'candidate',checks=[],server=await chromium.launchServer({headless:true,args:['--mute-audio','--autoplay-policy=user-gesture-required']});
assert(server.process().spawnargs.includes('--mute-audio'));const browser=await chromium.connect(server.wsEndpoint());
try{for(const width of (process.argv.includes("--mobile-only")?[390]:[1440,390,320])){
 const context=await browser.newContext({viewport:{width,height:1000},reducedMotion:'reduce'}),page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await context.addInitScript(()=>{Element.prototype.requestFullscreen=()=>Promise.reject(new Error('Native fullscreen disabled for QA'));});
 if(!live)await context.route(origin+'/informatics/**',async route=>{
  const name=new URL(route.request().url()).pathname.split('/').pop();
  if(!['library.html','library-learning.js','library-learning.css'].includes(name))return route.fallback();
  await route.fulfill({body:await fs.readFile(path.join(root,'Informatics',name)),contentType:name.endsWith('.js')?'text/javascript':name.endsWith('.css')?'text/css':'text/html'});
 });
 try{
  await page.goto(origin+'/informatics/research/'+(width===1440?'':'?collection=vision'),{waitUntil:'domcontentloaded'});
  await page.locator('#research-frame').waitFor();
  const research=await(await page.locator('#research-frame').elementHandle()).contentFrame();
  await research.locator('.contents-grid').waitFor();
  if(width===1440)await research.locator('[data-collection="vision"]').click();
  const card=research.locator('[data-emdr-learning]');await card.waitFor();await card.scrollIntoViewIfNeeded();
  assert.equal(await card.count(),1);
  assert.equal(await card.evaluate(x=>x.nextElementSibling.matches('.edition-intro')),true);
  assert.equal(await research.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await page.screenshot({path:path.join(import.meta.dirname,`${mode}-${width}-entry.png`)});
  const route=page.url(),scroll=await research.evaluate(()=>scrollY),film=await page.locator('#film').evaluate(x=>({src:x.currentSrc,volume:x.volume,muted:x.muted,paused:x.paused}));
  await card.click();const dialog=page.locator('#emdr-learning-dialog');await dialog.waitFor();
  const module=await(await dialog.locator('iframe').elementHandle()).contentFrame();await module.locator('.emdr-module').waitFor();
  assert.equal(page.url(),route);assert.equal(await dialog.count(),1);
  assert.equal(await module.locator('.study-card').count(),8);assert.equal(await module.locator('.pathway-card').count(),4);
  assert.equal(await module.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  assert.equal(await module.locator('#library-film').getAttribute('src'),null);
  const bounds=await dialog.boundingBox();assert(bounds.x>=0&&bounds.width<=width&&bounds.y>=0&&bounds.y+bounds.height<=1001);
  assert.deepEqual(await page.locator('#film').evaluate(x=>({src:x.currentSrc,volume:x.volume,muted:x.muted,paused:x.paused})),film);
  await page.screenshot({path:path.join(import.meta.dirname,`${mode}-${width}-lightbox.png`)});
  for(const background of ['video','black','white']){await module.locator(`button[data-reading-background="${background}"]`).click();await dialog.evaluate((x,value)=>new Promise(resolve=>{if(x.dataset.readingBackground===value)return resolve();const observer=new MutationObserver(()=>{if(x.dataset.readingBackground===value){observer.disconnect();resolve();}});observer.observe(x,{attributes:true});}),background);}
  const metric=module.locator('[data-emdr-metric]').first();await metric.selectOption('1');
  await dialog.locator('.learning-lightbox-close').click();await dialog.waitFor({state:'hidden'});
  await research.waitForFunction(()=>document.activeElement.matches('[data-emdr-learning]'));
  assert.equal(await research.evaluate(()=>scrollY),scroll);assert.equal(page.url(),route);
  await page.waitForFunction(()=>!document.querySelector('#emdr-learning-dialog iframe').hasAttribute('src'));
  await card.focus();await page.keyboard.press('Enter');await dialog.waitFor();
  const reopened=await(await dialog.locator('iframe').elementHandle()).contentFrame();await reopened.locator('.emdr-module').waitFor();
  await reopened.locator('.site-head a').first().focus();await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});
  assert.equal(page.url(),route);await research.waitForFunction(()=>document.activeElement.matches('[data-emdr-learning]'));
  await research.locator('[data-collection="sound"]').click();assert.equal(await research.locator('[data-emdr-learning]').count(),0);
  await research.locator('[data-collection="vision"]').click();await card.waitFor();assert.equal(await card.count(),1);
  if(width===1440){
   await card.click();const m=await(await dialog.locator('iframe').elementHandle()).contentFrame();await m.locator('details').filter({has:m.locator('a[href="/informatics/vision/"]')}).locator('summary').click();await m.locator('a[href="/informatics/vision/"]').click();
   await page.waitForURL('**/informatics/vision/');await dialog.waitFor({state:'hidden'});
   await page.waitForFunction(()=>!document.querySelector('#emdr-learning-dialog iframe').hasAttribute('src'));
  }
  assert.deepEqual(errors,[]);
  checks.push({width,entryImmediatelyAboveContents:true,oneEntryAfterCollectionSwitch:true,noHorizontalOverflow:true,lightboxFitsViewport:true,eightCharts:true,fourPathways:true,metricSelectWorks:true,closeButton:true,keyboardOpenAndEscape:true,focusAndScrollRestored:true,parentURLPreserved:true,sharedFilmStatePreserved:true,noExtraFilmLoaded:true,internalAtlasLink:width===1440?'passed':'covered at desktop',errors});
 }catch(error){console.log(JSON.stringify({width,error:error.message,state:await page.evaluate(()=>({active:document.activeElement?.outerHTML.slice(0,350),area:document.querySelector('#experience')?.dataset.area,dialog:document.querySelector('#emdr-learning-dialog')?.open,researchActive:document.querySelector('#research-frame')?.contentDocument?.activeElement?.outerHTML.slice(0,350),frameSource:document.querySelector('#emdr-learning-dialog iframe')?.getAttribute('src')}))}));throw error;}finally{for(const p of context.pages())for(const f of p.frames())await f.evaluate(()=>document.querySelectorAll('video,audio').forEach(v=>v.pause())).catch(()=>{});await context.close();}
}}finally{await browser.close();await server.close();}
await fs.writeFile(path.join(import.meta.dirname,`${mode}-browser.json`),JSON.stringify({passed:true,mode,processAudioMuted:true,nativeFullscreenInvoked:false,checks},null,2)+'\n');console.log(JSON.stringify({passed:true,mode,checks}));
