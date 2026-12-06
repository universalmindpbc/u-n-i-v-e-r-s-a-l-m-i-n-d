import {chromium} from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
const root=path.resolve(import.meta.dirname,'../../..'),out=import.meta.dirname;
const origin='https://universalmind.tv',live=process.argv.includes('--live');
const base=origin+'/informatics/research/learning/subaudible-mantra/';
const data=JSON.parse(await fs.readFile(path.join(root,'Informatics/library-data/learning/subaudible-mantra.json')));
const report={mode:live?'production':'candidate intercepted on staging origin',processAudioMuted:true,nativeFullscreenInvoked:false,checks:[]};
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
   assert.equal(await page.locator('.mantra-module select,.mantra-module input[type=range],.music-wave,.voice-wave').count(),0);
   assert.equal(await page.locator('.study-card').count(),24);
   assert.match(await page.locator('#gratitude').innerText(),/primary schools and high schools/);
   const hero=await page.locator('.module-hero').boundingBox();
   const teaching=await page.locator('#delivery').boundingBox();
   assert(teaching.y>=hero.y+hero.height);
   if(width<=700)assert((await page.locator('.module-hero h1').boundingBox()).x>=20);
   assert.equal(await page.locator('.module-hero .physiology-buttons,.module-hero .passive-hypothesis,.anatomy-body').count(),0);
   if([1440,390].includes(width))await page.screenshot({path:path.join(out,`${live?'production':'candidate'}-${width}-opening.png`)});
   if([1440,390].includes(width))await page.locator('.physiology-explorer').screenshot({path:path.join(out,`${live?'production':'candidate'}-${width}-brain.png`)});

   if([1440,390,320].includes(width))await page.locator('.module-hero').screenshot({path:path.join(out,`${live?'production':'candidate'}-${width}-hero.png`)});
   for(const id of ['brain','limbic','alpha','autonomic','hormones']){
    await page.locator(`[data-physiology="${id}"]`).click();
    assert.equal(await page.locator('.physiology-panel:visible').count(),1);
    assert(await page.locator('#physiology-'+id).isVisible());
    assert.equal(await page.locator('.physiology-buttons [aria-pressed=true]').count(),1);
    assert.equal(await page.locator('.physiology-explorer .brain-region.is-active').count(),1);
    assert((await page.locator('.physiology-explorer .brain-region.is-active').getAttribute('data-region')).split(' ').includes(id));
    assert((await page.locator('.physiology-panel:visible').innerText()).split(/\s+/).length<90);
    if([1440,390].includes(width)&&['autonomic','hormones'].includes(id))await page.locator('.physiology-explorer').screenshot({path:path.join(out,`${live?'production':'candidate'}-${width}-${id}.png`)});
   }
   assert.match(await page.locator('#physiology-hormones .evidence-tag').innerText(),/Hypothesis/);
   assert.match(await page.locator('#physiology-hormones').innerText(),/do not demonstrate that mantra increases serotonin or oxytocin/);
   const passiveWords=(await page.locator('.passive-hypothesis').innerText()).split(/\s+/).length;
   assert(passiveWords<75);
   await page.locator('[data-physiology="brain"]').focus();await page.keyboard.press('Space');
   assert.equal(await page.locator('[data-physiology="brain"]').getAttribute('aria-pressed'),'true');
   for(const study of data.studies){
    const card=page.locator(`[data-study="${study.id}"]`);
    assert(await card.locator('.study-credentials').isVisible());
    const credentials=await card.locator('.study-credentials').innerText();
    for(const k of ['sample','design','blinding','comparison'])assert(credentials.includes(study.evidence[k]));
    assert(await card.locator('.credential-sources a').first().isVisible());
    assert.equal(await card.locator('details[open]').count(),0);

    for(let i=0;i<study.metrics.length;i++){
     const m=study.metrics[i];
     if(study.metrics.length>1)await card.locator(`[data-mantra-metric="${i}"]`).click();
     assert.equal(await card.locator('.chart-headline').innerText(),m.headline);
     assert.equal(await card.locator('.chart-note').innerText(),m.note);
     assert.equal(await card.locator('.metric-sample').innerText(),m.sampleNote||m.sampleNotes||'');
     if(m.kind==='ranges')assert.equal(await card.locator('.effect-range').count(),m.ranges.length);

     assert((await card.locator('.source-status').textContent()).includes(m.sourceLocation));
     if(m.kind==='estimate'){
      assert((await card.locator('.estimate-plot').getAttribute('aria-label')).includes('95% confidence interval'));
      const point=await card.locator('.estimate-point').evaluate(e=>parseFloat(e.style.left));
      assert(Math.abs(point-(m.value-m.domain[0])/(m.domain[1]-m.domain[0])*100)<.01);
     }
     if(m.changes){
      const actual=await card.locator('.percent-changes strong').allTextContents();
      assert.deepEqual(actual,m.changes.map(c=>`${String(c.percent).replace('-','−')}%`));
     }
     if(m.kind==='bars'){
      assert.equal(await card.locator('.bar-row').count(),m.values.length);
      const signed=m.values.some(v=>v.value<0);const max=m.maximum||Math.max(...m.values.map(v=>Math.abs(v.value)))*1.08||1;
      const bars=await card.locator('.bar-track>span').evaluateAll(els=>els.map(e=>parseFloat(e.style.width)));
      bars.forEach((v,j)=>assert(Math.abs(v-Math.abs(m.values[j].value)/max*(signed?48:100))<.01));
     }
    }
   }
   const categories={all:()=>true,psychological:m=>m.category==='psychological',biological:m=>m.category==='biological',cardiovascular:m=>['blood-pressure','cardiovascular'].includes(m.benefit),autonomic:m=>m.benefit==='autonomic',genomic:m=>m.benefit==='gene-expression'};
   for(const [key,match] of Object.entries(categories)){
    await page.locator(`[data-category="${key}"]`).click();
    const expected=data.studies.filter(s=>s.metrics.some(match));
    assert(expected.length>0);
    assert.equal(await page.locator('.study-card:visible').count(),expected.length);
    assert.equal(await page.locator('.outcome-tabs [aria-pressed=true]').count(),1);
    assert.equal(await page.locator('#research-count').innerText(),`${expected.length} ${expected.length===1?'study':'studies'} · ${expected.reduce((n,s)=>n+s.metrics.filter(match).length,0)} ${expected.reduce((n,s)=>n+s.metrics.filter(match).length,0)===1?'outcome':'outcomes'}`);
    for(const s of expected){
     const card=page.locator(`[data-study="${s.id}"]`);
     assert(match(s.metrics[Number(await card.getAttribute('data-metric'))]));
     if(s.metrics.length>1)assert.equal(await card.locator('[data-mantra-metric]:visible').count(),s.metrics.filter(match).length);
    }
   }
   await page.locator('[data-category="all"]').focus();await page.keyboard.press('Space');
   assert.equal(await page.locator('.study-card:visible').count(),24);
   assert.equal(await page.locator('#research-count').innerText(),'24 studies · 42 outcomes');
   if([1440,390].includes(width)){
    await page.locator('.study-card').first().screenshot({path:path.join(out,`${live?'production':'candidate'}-${width}-study.png`)});
    await page.locator('#publications').evaluate(e=>e.scrollIntoView({block:'start',behavior:'instant'}));
    await page.screenshot({path:path.join(out,`${live?'production':'candidate'}-${width}-research.png`)});
   }
   const dimensions=await page.evaluate(()=>({scrollWidth:document.documentElement.scrollWidth,viewport:innerWidth}));
   assert(dimensions.scrollWidth<=width,JSON.stringify(dimensions));
   for(const mode of ['black','video','white']){
    await page.locator(`button[data-reading-background="${mode}"]`).click();
    assert.equal(await page.evaluate(()=>document.documentElement.dataset.readingBackground),mode);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    if(width===1440&&mode==='black')await page.locator('.physiology-explorer').screenshot({path:path.join(out,`${live?'production':'candidate'}-black-physiology.png`)});
   }
   await page.goto(origin+'/informatics/research/learning/?embedded=1',{waitUntil:'domcontentloaded'});
   await page.locator('.mantra-library-card').waitFor();assert.equal(await page.locator('.module-card').count(),4);
   await page.locator('.mantra-library-card').click();
   if(live)await page.frameLocator('#connect-frame').locator('.mantra-module').waitFor();
   else await page.locator('.mantra-module').waitFor();
   assert.deepEqual(errors,[]);
   report.checks.push({width,heroHeight:Math.round(hero.height),passiveWords,...dimensions,dropdowns:0,physiologyAreas:5,researchCategories:6,outcomes:42,keyboardActivation:true,backgrounds:3,libraryNavigation:true,errors});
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
   await page.screenshot({path:path.join(out,'production-shared-shell.png')});
   await page.frameLocator('#connect-frame').getByRole('link',{name:'Explore the research',exact:true}).click();
   await page.waitForURL(/collection=language.*chapter=7/);
   report.sharedShell={singleMasthead:true,libraryRoundTrip:true,researchNavigation:true};
  }finally{for(const f of page.frames())await f.evaluate(()=>document.querySelectorAll('video,audio').forEach(v=>v.pause())).catch(()=>{});await context.close();}
 }
 report.passed=true;
}catch(e){report.passed=false;report.failure=e.stack;throw e;}
finally{await browser.close();await server.close();await fs.writeFile(path.join(out,`${live?'production':'candidate'}-browser.json`),JSON.stringify(report,null,2)+'\n');}
console.log(JSON.stringify(report));
