import { chromium } from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
const root=path.resolve(import.meta.dirname,'../../..'),out=import.meta.dirname;
const live=process.argv.includes('--live'),origin='https://staging.universalmind.tv';
const report={mode:live?'staging':'local candidate on staging origin',processAudioMuted:true,nativeFullscreenInvoked:false,checks:[]};
const server=await chromium.launchServer({headless:true,args:['--mute-audio','--autoplay-policy=user-gesture-required']});
assert(server.process().spawnargs.includes('--mute-audio'));
const browser=await chromium.connect(server.wsEndpoint());
try {
 for(const width of [1440,390,320]) {
  const context=await browser.newContext({viewport:{width,height:1000},reducedMotion:'reduce'});
  await context.addInitScript(()=>{Element.prototype.requestFullscreen=()=>Promise.reject(new Error('Native fullscreen disabled for QA'));});
  if(!live)await context.route(origin+'/informatics/**',async route=>{
   const u=new URL(route.request().url()),local=path.join(root,'Informatics',u.pathname.slice('/informatics/'.length),u.pathname.endsWith('/')?'index.html':'');
   try {const body=await fs.readFile(local);await route.fulfill({body,contentType:({'.html':'text/html','.css':'text/css','.js':'text/javascript','.json':'application/json','.png':'image/png'})[path.extname(local)]||'application/octet-stream'});}catch{await route.fallback();}
  });
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  try {
   await page.goto(origin+'/informatics/research/learning/emdr/'+(live?'':'?embedded=1'),{waitUntil:'domcontentloaded'});
   let frame=page;
   if(live){await page.locator('#connect-frame').waitFor();frame=await(await page.locator('#connect-frame').elementHandle()).contentFrame();}
   await frame.locator('.emdr-module').waitFor();
   await frame.locator('[data-gene-panel="mood"][hidden]').waitFor({state:'attached'});
   assert.equal(await frame.locator('[data-topic]').count(),17);
   assert.equal(await frame.locator('.pathway-card').count(),4);
   assert.equal(await frame.locator('.trust-card').count(),4);
   const overflow=()=>frame.evaluate(()=>({viewport:innerWidth,width:document.documentElement.scrollWidth,offenders:[...document.querySelectorAll('main *')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.right>innerWidth+1&&!e.closest('svg');}).slice(0,15).map(e=>e.id||e.className)}));
   assert.equal((await overflow()).width<=(await overflow()).viewport,true,JSON.stringify(await overflow()));
   await page.screenshot({path:path.join(out,`${live?'staging':'candidate'}-${width}-hero.png`)});
   for(const logo of await frame.locator('.trust-card img').all()){await logo.scrollIntoViewIfNeeded();await logo.evaluate(img=>img.decode());}
   assert.equal(await frame.locator('.trust-card img').evaluateAll(xs=>xs.every(x=>x.complete&&x.naturalWidth>0)),true);
   for(let i=0;i<8;i++){await frame.locator(`[data-phase="${i}"]`).click();assert.equal(await frame.locator(`[data-phase="${i}"]`).getAttribute('aria-pressed'),'true');assert.match(await frame.locator('#phase-detail').innerText(),new RegExp('Phase '+(i+1),'i'));}
   await frame.locator('[data-phase="7"]').focus();await page.keyboard.press('Enter');assert.match(await frame.locator('#phase-detail').innerText(),/Reevaluation/);
   await frame.locator('[data-motion="hexagonal"]').click();
   assert.equal(await frame.locator('#movement-stops circle').count(),6);
   const before=await frame.locator('#movement-target').getAttribute('cx');await frame.locator('#motion-step').click();
   assert.notEqual(await frame.locator('#movement-target').getAttribute('cx'),before);
   assert.match(await frame.locator('#motion-position').innerText(),/Position 2 of 6/);
   assert.equal(await frame.locator('#motion-play').isDisabled(),true);
   for(const mode of ['pursuit','bilateral','hexagonal']){await frame.locator(`[data-motion="${mode}"]`).click();assert.equal(await frame.locator(`[data-motion="${mode}"]`).getAttribute('aria-pressed'),'true');}
   await frame.locator('[data-geometry="cortex"]').click();
   await frame.locator('#geometry-angle').fill('10');await frame.locator('#geometry-angle').dispatchEvent('input');
   assert.equal(await frame.locator('#geometry-value').innerText(),'10°');
   assert.match(await frame.locator('#geometry-description').innerText(),/Theoretical model/i);
   await frame.locator('[data-geometry="space"]').click();assert.match(await frame.locator('#geometry-description').innerText(),/Human fMRI observation/i);
   for(const id of ['mood','stress','immune','memory']){await frame.locator(`[data-gene-family="${id}"]`).click();assert.equal(await frame.locator('[data-gene-panel]:visible').count(),1);assert.equal(await frame.locator(`[data-gene-panel="${id}"]`).isVisible(),true);}
   await frame.locator('#topic-filter').selectOption('rna');assert.equal(await frame.locator('[data-topic]:visible').count(),1);
   assert.match(await frame.locator('[data-topic="rna"]').innerText(),/Transcriptional Modulation/);
   await frame.locator('#topic-filter').selectOption('all');assert.equal(await frame.locator('[data-topic]:visible').count(),17);
   for(const mode of ['black','video','white']) {
    await frame.locator(`button[data-reading-background="${mode}"]`).click();
    assert.equal(await frame.evaluate(()=>document.documentElement.dataset.readingBackground),mode);
    assert.equal((await overflow()).width<=(await overflow()).viewport,true,JSON.stringify(await overflow()));
    if(mode==='video') {
     const panel=await frame.locator('.emdr-panel').first().evaluate(e=>getComputedStyle(e).backgroundColor);
     assert.equal(panel,'rgb(9, 18, 26)');
     if(live){assert.equal(await frame.locator('#library-film').getAttribute('src'),null);assert.equal(await frame.locator('.library-ambience').evaluate(e=>getComputedStyle(e).display),'none');}
    }
   }
   if(width!==320)for(const id of ['trust','movement','geometry','pathways','molecular']) {
    await frame.locator('#'+id).scrollIntoViewIfNeeded();
    await page.screenshot({path:path.join(out,`${live?'staging':'candidate'}-${width}-${id}.png`)});
   }
   if(width===1440){
    await page.emulateMedia({reducedMotion:'no-preference'});await frame.locator('#movement').scrollIntoViewIfNeeded();
    assert.equal(await frame.locator('#motion-play').isEnabled(),true);
    await frame.locator('#motion-play').click();assert.equal(await frame.locator('#motion-play').getAttribute('aria-pressed'),'true');
    await page.waitForTimeout(12500);assert.equal(await frame.locator('#motion-play').getAttribute('aria-pressed'),'false');
    await frame.locator('#motion-play').click();await frame.locator('#molecular').scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);assert.equal(await frame.locator('#motion-play').getAttribute('aria-pressed'),'false');
   }
   assert.deepEqual(errors,[]);
   report.checks.push({width,passed:true,allEightPhases:true,threeMovementModes:true,sixHexagonalStops:true,manualStepping:true,reducedMotion:true,geometryTabs:true,latticeRotation:true,fourGeneFamilies:true,topicFiltering:true,threeBackgrounds:true,noHorizontalOverflow:true,pageErrors:errors});
  } finally {
   for(const p of context.pages())for(const f of p.frames())await f.evaluate(()=>document.querySelectorAll('video,audio').forEach(v=>v.pause())).catch(()=>{});
   await context.close();
  }
 }
 report.passed=true;
} catch(error){report.passed=false;report.failure=error.stack;throw error;}
finally {await browser.close();await server.close();await fs.writeFile(path.join(out,`${live?'staging':'candidate'}-browser.json`),JSON.stringify(report,null,2)+'\n');}
console.log(JSON.stringify(report));
