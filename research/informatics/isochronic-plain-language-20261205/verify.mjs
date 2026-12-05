import {chromium} from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
const root=path.resolve(import.meta.dirname,'../../..'),out=import.meta.dirname,live=process.argv.includes('--live'),origin='https://staging.universalmind.tv',results=[];
const server=await chromium.launchServer({headless:true,args:['--mute-audio','--autoplay-policy=user-gesture-required']});assert(server.process().spawnargs.includes('--mute-audio'));const browser=await chromium.connect(server.wsEndpoint());
try{
 for(const width of [1440,390,320]){
  const context=await browser.newContext({viewport:{width,height:1100},reducedMotion:'reduce'});
  await context.addInitScript(()=>{Element.prototype.requestFullscreen=()=>Promise.reject(new Error('Native fullscreen prohibited'));});
  if(!live)await context.route(origin+'/informatics/research/learning/**',async route=>{
   const u=new URL(route.request().url());if(u.pathname.endsWith('/')&&!u.searchParams.has('embedded'))return route.fallback();
   const local=path.join(root,u.pathname.replace('/informatics/','/Informatics/'),u.pathname.endsWith('/')?'index.html':'');
   try{const body=await fs.readFile(local);await route.fulfill({body,contentType:({'.html':'text/html','.css':'text/css','.js':'text/javascript'})[path.extname(local)]||'application/octet-stream'});}catch{await route.fallback();}
  });
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  try{
   await page.goto(origin+'/informatics/research/learning/brain-entrainment/',{waitUntil:'domcontentloaded'});await page.locator('#connect-frame').waitFor();const frame=await(await page.locator('#connect-frame').elementHandle()).contentFrame();
   await frame.locator('#eeg-result').waitFor();const feature=frame.locator('.eeg-feature');
   assert.equal(await feature.locator('[data-eeg],.eeg-comparison').count(),0);
   assert.deepEqual(await feature.locator('.eeg-bar-row strong').allTextContents(),['+11.5%','+11.1%']);
   assert((await feature.innerText()).includes('Similar alpha responses.'));
   assert(!(await feature.innerText()).includes('p <'));
   const widths=await feature.locator('.eeg-bar-track>span').evaluateAll(ns=>ns.map(n=>parseFloat(n.style.width)));
   assert(Math.abs(widths[0]/widths[1]-11.5/11.1)<.001);
   assert.equal(await frame.locator('.study-card').count(),12);assert.deepEqual(await frame.locator('.evidence-tile>strong').allTextContents(),['10','7','30','50']);
   for(const theme of ['white','black','video']){
    await frame.locator(`button[data-reading-background=${theme}]`).click();
    await feature.evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
    assert.equal(await frame.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
    await feature.screenshot({path:path.join(out,`${live?'live':'candidate'}-${width}-${theme}.png`)});
   }
   await feature.locator('summary').click();assert((await feature.innerText()).includes('100 × (listening − resting)'));
   assert.equal(await feature.locator('details a').first().getAttribute('href'),'https://www.neuroregulation.org/article/download/18039/11660/71199');await feature.locator('summary').click();
   assert.equal(await feature.locator('details').getAttribute('open'),null);
   assert.equal(await frame.locator('.site-head>.wordmark').isVisible(),false);
   assert.deepEqual(errors,[]);results.push({width,threeBackgrounds:true,percentages:[11.5,11.1],proportionalBars:true,noTabs:true,detailsToggle:true,noOverflow:true,originalStudyLinked:true,otherStudyCards:12,errors});
  }finally{for(const p of context.pages())for(const f of p.frames())await f.evaluate(()=>document.querySelectorAll('video,audio').forEach(v=>v.pause())).catch(()=>{});await context.close();}
  console.log('PASS',width);
 }
}finally{await browser.close();await server.close();await fs.writeFile(path.join(out,`${live?'live':'candidate'}-checks.json`),JSON.stringify({processMuted:true,nativeFullscreen:false,results},null,2));}
