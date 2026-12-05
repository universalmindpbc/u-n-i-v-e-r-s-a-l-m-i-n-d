import {chromium} from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
const root=path.resolve(import.meta.dirname,'../../..'),out=import.meta.dirname;
const origin='https://staging.universalmind.tv',live=process.argv.includes('--live');
const base=origin+'/informatics/research/learning/subaudible-mantra/';
const data=JSON.parse(await fs.readFile(path.join(root,'Informatics/library-data/learning/subaudible-mantra.json')));
const report={mode:live?'staging':'local candidate via request interception on staging origin',processAudioMuted:true,nativeFullscreenInvoked:false,checks:[]};
const server=await chromium.launchServer({headless:true,args:['--mute-audio','--autoplay-policy=user-gesture-required']});
assert(server.process().spawnargs.includes('--mute-audio'));
const browser=await chromium.connect(server.wsEndpoint());
try{
 for(const width of [1440,768,390,320]){
  const context=await browser.newContext({viewport:{width,height:1000},reducedMotion:'reduce'});
  await context.addInitScript(()=>{Element.prototype.requestFullscreen=()=>Promise.reject(new Error('Native fullscreen disabled for QA'));});
  if(!live)await context.route(origin+'/informatics/**',async route=>{
   const url=new URL(route.request().url());
   const file=path.join(root,'Informatics',url.pathname.slice('/informatics/'.length),url.pathname.endsWith('/')?'index.html':'');
   try{await route.fulfill({body:await fs.readFile(file),contentType:({'.html':'text/html','.css':'text/css','.js':'text/javascript','.json':'application/json','.png':'image/png'})[path.extname(file)]||'application/octet-stream'});}catch{await route.fallback();}
  });
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  try{
   await page.goto(base+'?embedded=1',{waitUntil:'domcontentloaded'});
   await page.locator('.mantra-module').waitFor();
   await page.screenshot({path:path.join(out,`${live?'staging':'candidate'}-${width}-hero.png`)});
   assert.equal(await page.locator('.study-card').count(),24);
   const visual=await page.locator('.hero-visual').boundingBox(),panel=await page.locator('.mantra-player').boundingBox();
   assert(visual && panel && panel.y>=visual.y-1 && panel.y+panel.height<=visual.y+visual.height+1, 'Complete delivery panel is visible');
   assert.match(await page.locator('#gratitude').innerText(),/primary schools and high schools/);
   for(const mode of ['active','silent','masked']){
    await page.locator(`[data-delivery-mode="${mode}"]`).click();
    assert.equal(await page.locator('.mantra-player').getAttribute('data-delivery'),mode);
    assert.equal(await page.locator('.delivery-tabs [aria-pressed="true"]').count(),1);
   }
   for(const study of data.studies){
    const card=page.locator(`[data-study="${study.id}"]`);
    for(let i=0;i<study.metrics.length;i++){
     const m=study.metrics[i];
     if(study.metrics.length>1)await card.locator('select').selectOption(String(i));
     assert.equal(await card.locator('.chart-headline').innerText(),m.headline);
     assert.equal(await card.locator('.chart-note').innerText(),m.note);
     assert((await card.locator('.source-status').textContent()).includes(m.sourceLocation));
     if(m.kind==='estimate'){
      const plot=card.locator('.estimate-plot');assert((await plot.getAttribute('aria-label')).includes('95% confidence interval'));
      const point=await card.locator('.estimate-point').evaluate(e=>parseFloat(e.style.left));
      assert(Math.abs(point-(m.value-m.domain[0])/(m.domain[1]-m.domain[0])*100)<.01);
     }
     if(m.changes)assert.equal(await card.locator('.percent-changes strong').count(),m.changes.length);
     if(m.kind==='bars')assert.equal(await card.locator('.bar-row').count(),m.values.length);
    }
   }
   for(const category of ['psychological','biological','all']){
    await page.locator(`[data-category="${category}"]`).click();
    assert.equal(await page.locator('.study-card:visible').count(),data.studies.filter(s=>category==='all'||s.metrics.some(m=>m.category===category)).length);
   }
   for(const benefit of data.benefits){
    await page.locator('#mantra-benefit').selectOption(benefit.id);
    const expected=data.studies.filter(s=>s.metrics.some(m=>m.benefit===benefit.id));
    assert.equal(await page.locator('.study-card:visible').count(),expected.length);
    for(const s of expected){
     const card=page.locator(`[data-study="${s.id}"]`);const select=card.locator('select');
     if(await select.count())assert.equal(s.metrics[Number(await select.inputValue())].benefit,benefit.id);
    }
   }
   await page.locator('#mantra-reset').click();
   for(const [selector,key,items] of [['#mantra-practice','practiceGroup',data.practices],['#mantra-community','community',data.communities]]){
    for(const item of items){
     await page.locator(selector).selectOption(item.id);
     assert.equal(await page.locator('.study-card:visible').count(),data.studies.filter(s=>s[key]===item.id).length);
    }
    await page.locator(selector).selectOption('all');
   }
   await page.locator('#mantra-practice').selectOption('loving-kindness');
   await page.locator('#mantra-community').selectOption('refugees');
   assert.equal(await page.locator('.study-card:visible').count(),0);
   assert(await page.locator('#mantra-empty').isVisible());
   await page.locator('#mantra-reset').click();
   assert.equal(await page.locator('.study-card:visible').count(),24);
   for(let i=0;i<4;i++){
    await page.locator(`[data-path-step="${i}"]`).click();
    assert.equal(await page.locator('.path-panel:visible').count(),1);
    assert(await page.locator('#path-panel-'+i).isVisible());
   }
   if([1440,390].includes(width))await page.locator('.processing-tutorial').screenshot({path:path.join(out,`${live?'staging':'candidate'}-${width}-hypothesis.png`)});
   const slider=page.locator('#voice-layer');
   await slider.fill('95');await slider.dispatchEvent('input');
   assert.match(await page.locator('.mix-status').innerText(),/prominent/);
   await slider.fill('20');await slider.dispatchEvent('input');
   await page.locator('[data-path-step="0"]').click();
   await page.locator('[data-category="all"]').click();
   for(const s of data.studies)if(s.metrics.length>1)await page.locator(`[data-study="${s.id}"] select`).selectOption('0');
   if(width===1440)await page.locator('[data-study="loving-kindness-veterans-2021"]').screenshot({path:path.join(out,`${live?'staging':'candidate'}-study-card.png`)});
   const dimensions=await page.evaluate(()=>({height:document.documentElement.scrollHeight,scrollWidth:document.documentElement.scrollWidth,viewport:innerWidth,words:document.querySelector('main').innerText.split(/\s+/).length}));
   assert(dimensions.scrollWidth<=width,JSON.stringify(dimensions));
   if([1440,390].includes(width))for(const id of ['gratitude','approaches','publications','delivery']){
    await page.locator('#'+id).evaluate(e=>e.scrollIntoView({block:'start',behavior:'instant'}));
    await page.screenshot({path:path.join(out,`${live?'staging':'candidate'}-${width}-${id}.png`)});
   }
   for(const mode of ['black','video','white']){
    await page.locator(`button[data-reading-background="${mode}"]`).click();
    assert.equal(await page.evaluate(()=>document.documentElement.dataset.readingBackground),mode);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    if(width===1440&&mode==='black'){await page.locator('#publications').evaluate(e=>e.scrollIntoView({block:'start',behavior:'instant'}));await page.screenshot({path:path.join(out,`${live?'staging':'candidate'}-black-research.png`)});}
   }
   await page.goto(origin+'/informatics/research/learning/?embedded=1',{waitUntil:'domcontentloaded'});
   await page.locator('.mantra-library-card').waitFor();assert.equal(await page.locator('.module-card').count(),4);
   await page.locator('.mantra-library-card').scrollIntoViewIfNeeded();
   if(width===390)await page.screenshot({path:path.join(out,`${live?'staging':'candidate'}-390-library.png`)});
   await page.locator('.mantra-library-card').click();
   if(live)await page.frameLocator('#connect-frame').locator('.mantra-module').waitFor();
   else await page.locator('.mantra-module').waitFor();
   assert.deepEqual(errors,[]);
   report.checks.push({width,...dimensions,deliveryModes:3,outcomes:39,benefitFilters:15,categories:3,practices:5,communities:9,emptyStateAndReset:true,tutorialStages:4,illustratedMixer:true,backgrounds:3,libraryNavigation:true,errors});
  }finally{for(const f of page.frames())await f.evaluate(()=>document.querySelectorAll('video,audio').forEach(v=>v.pause())).catch(()=>{});await context.close();}
 }
 if(live){
  const context=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'}),page=await context.newPage();
  try{
   await page.goto(base,{waitUntil:'domcontentloaded'});
   const frame=page.frameLocator('#connect-frame');await frame.locator('.mantra-module').waitFor();
   assert.equal(await frame.locator('.site-head>.wordmark:visible').count(),0);
   await frame.getByRole('link',{name:'Learning',exact:true}).click();
   await page.frameLocator('#connect-frame').locator('.mantra-library-card').waitFor();
   await page.frameLocator('#connect-frame').locator('.mantra-library-card').click();
   await page.frameLocator('#connect-frame').locator('.mantra-module').waitFor();
   assert.equal(new URL(page.url()).pathname,'/informatics/research/learning/subaudible-mantra/');
   await page.screenshot({path:path.join(out,'staging-shared-shell.png')});
   await page.frameLocator('#connect-frame').getByRole('link',{name:'Explore masked-language research'}).click();
   await page.waitForURL(/collection=language.*chapter=7/);
   report.sharedShell={singleMasthead:true,libraryRoundTrip:true,researchNavigation:true};
  }finally{for(const f of page.frames())await f.evaluate(()=>document.querySelectorAll('video,audio').forEach(v=>v.pause())).catch(()=>{});await context.close();}
 }
 report.passed=true;
}catch(e){report.passed=false;report.failure=e.stack;throw e;}
finally{await browser.close();await server.close();await fs.writeFile(path.join(out,`${live?'staging':'candidate'}-browser.json`),JSON.stringify(report,null,2)+'\n');}
console.log(JSON.stringify(report));
