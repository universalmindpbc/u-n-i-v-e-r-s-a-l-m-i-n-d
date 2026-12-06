import {chromium} from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
const root=path.resolve(import.meta.dirname,'../../..'),out=import.meta.dirname,origin=process.env.LEARNING_QA_ORIGIN||'https://universalmind.tv';
const live=process.argv.includes('--live'),mode=live?(origin.includes('staging.')?'staging':'production'):'candidate',checks=[];
const server=await chromium.launchServer({headless:true,args:['--mute-audio','--autoplay-policy=user-gesture-required']});
assert(server.process().spawnargs.includes('--mute-audio'));const browser=await chromium.connect(server.wsEndpoint());
async function library(page){const frame=page.frameLocator('#connect-frame');await frame.locator('.module-card').first().waitFor();assert.equal(await frame.locator('.module-card').count(),4);const hrefs=await frame.locator('.module-card').evaluateAll(els=>els.map(e=>e.getAttribute('href')));for(const slug of ['528-hz','brain-entrainment','emdr','subaudible-mantra'])assert(hrefs.some(h=>h.endsWith('/'+slug+'/')),slug);}
try{for(const width of [1440,390,320]){
 const context=await browser.newContext({viewport:{width,height:1000},reducedMotion:'reduce'}),page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await context.addInitScript(()=>{Element.prototype.requestFullscreen=()=>Promise.reject(new Error('Native fullscreen disabled for QA'));});
 if(!live)await context.route(origin+'/informatics/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,name=pathname.split('/').pop();let file;
  if(['library.html','library-learning.js','library-learning.css'].includes(name))file='Informatics/'+name;
  if(['/informatics/read/','/informatics/read/index.html'].includes(pathname))file='Informatics/read/index.html';
  if(!file)return route.fallback();await route.fulfill({body:await fs.readFile(path.join(root,file)),contentType:file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html'});
 });
 try{
  await page.goto(origin+'/informatics/research/?collection=language',{waitUntil:'domcontentloaded'});
  const research=await(await page.locator('#research-frame').elementHandle()).contentFrame();await research.locator('.contents-grid').waitFor();
  const card=research.locator('[data-mantra-learning]');await card.waitFor();await card.scrollIntoViewIfNeeded();
  assert.equal(await card.count(),1);assert(await card.evaluate(x=>x.nextElementSibling.matches('.masked-feature')));
  assert(await research.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.screenshot({path:path.join(out,`${mode}-${width}-language-entry.png`)});
  const route=page.url(),scroll=await research.evaluate(()=>scrollY),film=await page.locator('#film').evaluate(x=>({src:x.currentSrc,volume:x.volume,muted:x.muted,paused:x.paused}));
  await card.click();const dialog=page.locator('#mantra-learning-dialog');await dialog.waitFor();
  const module=await(await dialog.locator('iframe').elementHandle()).contentFrame();await module.locator('.mantra-module').waitFor();
  assert.equal(page.url(),route);assert.equal(await module.locator('.study-card').count(),24);assert.equal(await module.locator('.study-credentials').count(),24);
  assert(await module.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.equal(await module.locator('#library-film').getAttribute('src'),null);
  const bounds=await dialog.boundingBox();assert(bounds.x>=0&&bounds.width<=width&&bounds.y>=0&&bounds.y+bounds.height<=1001);
  assert.deepEqual(await page.locator('#film').evaluate(x=>({src:x.currentSrc,volume:x.volume,muted:x.muted,paused:x.paused})),film);
  await page.screenshot({path:path.join(out,`${mode}-${width}-mantra-lightbox.png`)});
  await module.locator('[data-physiology="autonomic"]').click();assert(await module.locator('#physiology-autonomic').isVisible());
  await module.locator('[data-mantra-metric="1"]').first().click();
  for(const background of ['video','black','white']){await module.locator(`button[data-reading-background="${background}"]`).click();await page.waitForFunction(value=>document.querySelector('#mantra-learning-dialog').dataset.readingBackground===value,background);}
  await dialog.locator('.learning-lightbox-close').click();await dialog.waitFor({state:'hidden'});
  await research.waitForFunction(()=>document.activeElement.matches('[data-mantra-learning]'));assert.equal(await research.evaluate(()=>scrollY),scroll);
  assert.equal(await dialog.locator('iframe').getAttribute('src'),null);assert.equal(page.url(),route);
  await card.focus();await page.keyboard.press('Enter');await dialog.waitFor();
  const reopened=await(await dialog.locator('iframe').elementHandle()).contentFrame();await reopened.locator('.mantra-module').waitFor();
  await reopened.locator('.site-head a').first().focus();await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});
  await research.waitForFunction(()=>document.activeElement.matches('[data-mantra-learning]'));
  await research.locator('[data-collection="vision"]').click();assert.equal(await research.locator('[data-mantra-learning]').count(),0);
  await research.locator('[data-emdr-learning]').click();const emdr=page.locator('#emdr-learning-dialog');await emdr.waitFor();
  await emdr.frameLocator('iframe').locator('.emdr-module').waitFor();assert.equal(await emdr.frameLocator('iframe').locator('.study-card').count(),8);
  assert.match(await emdr.locator('.learning-lightbox-bar h2').innerText(),/EMDR/);await emdr.locator('.learning-lightbox-close').click();await emdr.waitFor({state:'hidden'});
  await research.locator('[data-collection="language"]').click();await card.waitFor();assert.equal(await card.count(),1);
  await research.locator('.contents-grid [data-chapter="1"]').first().click();await research.locator('.chapter-opening').waitFor();await card.waitFor();
  assert.equal(await card.count(),1);assert(await card.evaluate(x=>x.nextElementSibling.matches('.chapter-opening')));
  await card.click();await page.locator('#mantra-learning-dialog').waitFor();await page.locator('#mantra-learning-dialog').frameLocator('iframe').locator('.mantra-module').waitFor();
  await page.locator('#mantra-learning-dialog .learning-lightbox-close').click();
  await research.locator('.research-share summary').click();
  const [wiki]=await Promise.all([page.waitForEvent('popup'),research.getByRole('link',{name:'LLM wiki / reading room'}).click()]);await wiki.waitForLoadState('domcontentloaded');
  await wiki.locator('#learning-summary').waitFor();assert.match(await wiki.locator('#learning-summary').innerText(),/snapshot of the larger research repository/);
  await wiki.locator('#learning-summary a').click();await library(wiki);for(const f of wiki.frames())await f.evaluate(()=>document.querySelectorAll('video,audio').forEach(v=>v.pause())).catch(()=>{});await wiki.close();
  const landing=await context.newPage();await landing.goto(origin+'/informatics/',{waitUntil:'domcontentloaded'});await landing.locator('.ai-wiki-link').click();await landing.waitForURL('**/informatics/read/',{waitUntil:'domcontentloaded'});const guide=await(await landing.locator('#connect-frame').elementHandle()).contentFrame();await guide.locator('#learning-summary').waitFor();
  assert.equal(await guide.locator('#learning-summary').count(),1);assert.match(await guide.locator('#learning-summary').innerText(),/high theta \/ low alpha/);
  assert(await guide.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await guide.locator('#learning-summary').screenshot({path:path.join(out,`${mode}-${width}-wiki-learning.png`)});
  await guide.locator('#learning-summary a').click();await library(landing);for(const f of landing.frames())await f.evaluate(()=>document.querySelectorAll('video,audio').forEach(v=>v.pause())).catch(()=>{});await landing.close();
  assert.deepEqual(errors,[]);
  checks.push({width,languageEntry:true,chapterEntry:true,oneCallout:true,mantraLightbox:true,studyCredentials:24,brainPanelAndChartButtons:true,backgrounds:3,closeButton:true,keyboardEscape:true,focusAndScrollRestored:true,parentURLPreserved:true,sharedFilmPreserved:true,noExtraFilmLoaded:true,emdrRegression:true,bothWikiJourneys:true,libraryModules:4,noOverflow:true,errors});
 }finally{for(const p of context.pages())for(const f of p.frames())await f.evaluate(()=>document.querySelectorAll('video,audio').forEach(v=>v.pause())).catch(()=>{});await context.close();}
}}finally{await browser.close();await server.close();}
await fs.writeFile(path.join(out,`${mode}-browser.json`),JSON.stringify({passed:true,processAudioMuted:true,nativeFullscreenInvoked:false,checks},null,2)+'\n');console.log(JSON.stringify({passed:true,checks}));
