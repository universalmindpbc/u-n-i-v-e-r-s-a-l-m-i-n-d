import {chromium} from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
const root=path.resolve(import.meta.dirname,'../../..'),out=import.meta.dirname;
const origin='https://universalmind.tv',live=process.argv.includes('--live');
const data=JSON.parse(await fs.readFile(path.join(root,'Informatics/library-data/learning/emdr.json')));
const report={mode:live?'production':'local candidate on staging origin',processAudioMuted:true,nativeFullscreenInvoked:false,checks:[]};
const server=await chromium.launchServer({headless:true,args:['--mute-audio','--autoplay-policy=user-gesture-required']});
assert(server.process().spawnargs.includes('--mute-audio'));
const browser=await chromium.connect(server.wsEndpoint());
try{
 for(const width of [1440,390,320]){
  const context=await browser.newContext({viewport:{width,height:1000},reducedMotion:'reduce'});
  await context.addInitScript(()=>{Element.prototype.requestFullscreen=()=>Promise.reject(new Error('Native fullscreen disabled for QA'));});
  if(!live)await context.route(origin+'/informatics/**',async route=>{
   const url=new URL(route.request().url());
   const file=path.join(root,'Informatics',url.pathname.slice('/informatics/'.length),url.pathname.endsWith('/')?'index.html':'');
   try{await route.fulfill({body:await fs.readFile(file),contentType:({'.html':'text/html','.css':'text/css','.js':'text/javascript','.json':'application/json','.png':'image/png'})[path.extname(file)]||'application/octet-stream'});}catch{await route.fallback();}
  });
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  try{
   await page.goto(origin+'/informatics/research/learning/emdr/?embedded=1',{waitUntil:'domcontentloaded'});
   await page.locator('.emdr-module').waitFor();await page.waitForTimeout(400);
   assert.equal(await page.locator('.study-card').count(),8);
   assert.equal(await page.locator('.pathway-card').count(),4);
   assert.equal(await page.locator('.trust-card').count(),5);
   const dimensions=await page.evaluate(()=>({height:document.documentElement.scrollHeight,words:document.querySelector('main').innerText.split(/\s+/).length,width:document.documentElement.scrollWidth,viewport:innerWidth}));
   assert(dimensions.width<=dimensions.viewport,JSON.stringify(dimensions));
   await page.screenshot({path:path.join(out,`${live?'production':'candidate'}-${width}-hero.png`)});
   for(const logo of await page.locator('.trust-card img').all()){await logo.scrollIntoViewIfNeeded();await logo.evaluate(img=>img.decode());}
   for(const study of data.studies){
    const card=page.locator(`[data-study="${study.id}"]`);
    for(let i=0;i<study.metrics.length;i++){
     const metric=study.metrics[i];
     if(study.metrics.length>1)await card.locator('select').selectOption(String(i));
     assert.equal(await card.locator('.chart-headline').innerText(),metric.headline);
     assert.equal(await card.locator('.chart-caption').innerText(),metric.caption);
     assert.equal(await card.locator('.bar-row').count(),metric.values.length);
     const actual=await card.locator('.bar-row strong').allTextContents();
     metric.values.forEach((v,j)=>assert.equal(parseFloat(actual[j]),v.value));
     const expectedMax=metric.unit==='%'?100:Math.max(...metric.values.map(v=>v.value))*1.08;
     const widths=await card.locator('.bar-track span').evaluateAll(xs=>xs.map(x=>parseFloat(x.style.width)));
     metric.values.forEach((v,j)=>assert(Math.abs(widths[j]-v.value/expectedMax*100)<0.002));
    }
    if(study.metrics.length>1)await card.locator('select').selectOption('0');
    await card.locator('summary').click();assert.equal(await card.locator('details').getAttribute('open'),'');
    await card.locator('summary').click();
   }
   await page.locator('.vision-player').scrollIntoViewIfNeeded();
   assert.equal(await page.locator('#vision-pause').isDisabled(),true);
   for(const mode of ['bilateral','pursuit','hexagonal']){
    await page.locator(`[data-motion-mode="${mode}"]`).click();
    assert.equal(await page.locator('.vision-player').getAttribute('data-motion'),mode);
    assert.equal(await page.locator(`[data-motion-mode="${mode}"]`).getAttribute('aria-pressed'),'true');
   }
   if(width===1440){
    await page.emulateMedia({reducedMotion:'no-preference'});await page.waitForTimeout(250);
    assert.equal(await page.locator('.vision-player').getAttribute('data-playing'),'true');
    const hex=page.locator('.vision-player .vision-triangle-a');
    const a=await hex.evaluate(e=>getComputedStyle(e).strokeDashoffset);await page.waitForTimeout(650);
    const b=await hex.evaluate(e=>getComputedStyle(e).strokeDashoffset);assert.notEqual(a,b);
    await page.locator('#vision-pause').click();assert.equal(await page.locator('.vision-player').getAttribute('data-playing'),'false');
    await page.locator('#vision-pause').click();assert.equal(await page.locator('.vision-player').getAttribute('data-playing'),'true');
    await page.locator('#publications').scrollIntoViewIfNeeded();await page.waitForTimeout(250);
    assert.equal(await page.locator('.vision-player').getAttribute('data-playing'),'false');
    await page.emulateMedia({reducedMotion:'reduce'});
   }
   if(width!==320)for(const id of ['trust','publications','pathways','molecular']){
    await page.locator('#'+id).evaluate(e=>e.scrollIntoView({block:'start',behavior:'instant'}));await page.screenshot({path:path.join(out,`${live?'production':'candidate'}-${width}-${id}.png`)});
   }
   for(const mode of ['black','video','white']){
    await page.locator(`button[data-reading-background="${mode}"]`).click();
    assert.equal(await page.evaluate(()=>document.documentElement.dataset.readingBackground),mode);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   }
   assert.deepEqual(errors,[]);
   report.checks.push({width,...dimensions,charts:8,metrics:data.studies.reduce((a,s)=>a+s.metrics.length,0),barValuesAndWidths:true,fourPathways:true,fiveTrustSources:true,threeMovementModes:true,reducedMotion:true,threeBackgrounds:true,errors});
  }finally{for(const f of page.frames())await f.evaluate(()=>document.querySelectorAll('video,audio').forEach(v=>v.pause())).catch(()=>{});await context.close();}
 }
 report.passed=true;
}catch(e){report.passed=false;report.failure=e.stack;throw e;}
finally{await browser.close();await server.close();await fs.writeFile(path.join(out,`${live?'production':'candidate'}-browser.json`),JSON.stringify(report,null,2)+'\n');}
console.log(JSON.stringify(report));
