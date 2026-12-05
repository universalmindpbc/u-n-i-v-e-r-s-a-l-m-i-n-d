import {chromium} from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
const root=path.resolve(import.meta.dirname,'../../..'),out=import.meta.dirname,live=true,origin='https://universalmind.tv',results=[];
const server=await chromium.launchServer({headless:true,args:['--mute-audio','--autoplay-policy=user-gesture-required']});assert(server.process().spawnargs.includes('--mute-audio'));const browser=await chromium.connect(server.wsEndpoint());
try{
 for(const width of [1440,390,320]){
  const context=await browser.newContext({viewport:{width,height:1000},reducedMotion:'reduce'});
  await context.addInitScript(()=>{Element.prototype.requestFullscreen=()=>Promise.reject(new Error('Native fullscreen prohibited in this test'));});
  if(!live)await context.route(origin+'/informatics/research/learning/**',async route=>{
   const u=new URL(route.request().url());if(u.pathname.endsWith('/')&&!u.searchParams.has('embedded'))return route.fallback();
   const local=path.join(root,u.pathname.replace('/informatics/','/Informatics/'),u.pathname.endsWith('/')?'index.html':'');
   try{const body=await fs.readFile(local);await route.fulfill({body,contentType:({'.html':'text/html','.css':'text/css','.js':'text/javascript'})[path.extname(local)]||'application/octet-stream'});}catch{await route.fallback();}
  });
  const p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(origin+'/informatics/research/learning/brain-entrainment/',{waitUntil:'domcontentloaded'});await p.locator('#connect-frame').waitFor();let frame=await(await p.locator('#connect-frame').elementHandle()).contentFrame();await frame.locator('.evidence-tiles').waitFor();
  await p.evaluate(()=>{window.__learningQaDocument=document;window.__learningQaOwner=document.documentElement;});
  assert.equal(await frame.locator('.study-card').count(),12);assert.equal(await frame.locator('.be-pagination,.be-search-label,[data-be-next]').count(),0);assert.equal(await frame.locator('.site-head>.wordmark').isVisible(),false);
  assert.deepEqual(await frame.locator('.evidence-tile>strong').allTextContents(),['10','7','30','50']);
  await p.screenshot({path:path.join(out,`${live?'live':'candidate'}-top-${width}.png`)});
  for(const [id,n] of [['double',10],['single',7],['randomised',30],['collection',50]]){await frame.locator(`[data-evidence=${id}]`).click();assert.equal(await frame.locator('#evidence-detail .source-list li').count(),n);await frame.locator(`[data-evidence=${id}]`).click();assert(!await frame.locator('#evidence-detail').isVisible());}
  for(const id of ['delta','theta','alpha','beta','gamma']){await frame.locator(`[data-band=${id}]`).click();assert.equal(await frame.locator(`[data-band=${id}]`).getAttribute('aria-pressed'),'true');assert((await frame.locator('#band-content').innerText()).toLowerCase().includes(id));}
  await frame.locator('[data-band=theta]').click();
  for(const hz of ['7','7.38','7.83','10']){await frame.locator(`[data-pulse="${hz}"]`).click();assert.equal(await frame.locator('#pulse-period').innerText(),(1000/Number(hz)).toFixed(1));}
  await frame.locator('[data-pulse="7.38"]').click();
  assert.deepEqual(await frame.locator('.eeg-bar-row strong').allTextContents(),['+11.5%','+11.1%']);assert.equal(await frame.locator('[data-eeg]').count(),0);assert(!/Harden|Sounds? of Wonder|Solfeggio Matrix|Where 7\.38 Hz fits/i.test(await frame.locator('body').textContent()));await frame.locator('.eeg-feature summary').click();assert((await frame.locator('.eeg-feature').innerText()).includes('10.88'));await frame.locator('.eeg-feature summary').click();
  for(const id of ['pain','autonomic','neural','cognition','biology','sleep','stress']){await frame.locator(`.atlas-options [data-atlas=${id}]`).click();assert.equal(await frame.locator('.brain-atlas .brain-region.active').count(),1);assert((await frame.locator('#atlas-description').innerText()).length>150);}
  const d=JSON.parse(await frame.locator('#entrainment-data').textContent());let metricChecks=0;
  for(const s of [...d.studies,...d.schumannStudies]){
   const card=frame.locator(`[data-study="${s.id}"]`);if(!await card.count())continue;
   for(let i=0;i<s.metrics.length;i++){if(s.metrics.length>1)await card.locator('[data-be-metric]').selectOption(String(i));const headline=await card.locator('.chart-headline').innerText();const m=s.metrics[i],expected=['prepost','between'].includes(m.mode)?`${m.percentageChange>=0?'+':'−'}${Math.abs(m.percentageChange).toFixed(1)}%`:m.headline;assert.equal(headline,expected);assert.equal(await card.locator('.bar-track span').evaluateAll(ns=>ns.some(n=>parseFloat(n.style.width)<0||parseFloat(n.style.width)>100)),false);metricChecks++;}
   if(s.metrics.length>1)await card.locator('[data-be-metric]').selectOption('0');
  }
  await frame.locator('#publications').evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));await p.screenshot({path:path.join(out,`${live?'live':'candidate'}-outcomes-${width}.png`)});
  await frame.locator('[data-cell="26.4"]').click();assert.equal(await frame.locator('.cell-inhibited').count(),26);assert.equal(await frame.locator('.cell-partial').count(),1);await frame.locator('[data-cell="17"]').click();assert.equal(await frame.locator('.cell-inhibited').count(),17);
  await frame.locator('[data-tms=rtms]').click();assert((await frame.locator('#tms-output').innerText()).includes('1.02×'));await frame.locator('[data-tms=sham]').click();assert((await frame.locator('#tms-output').innerText()).includes('2.40×'));
  await frame.locator('[data-answer=comparison]').click();assert((await frame.locator('#check-feedback').innerText()).startsWith('Exactly.'));
  await frame.locator('#microdroplets').evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
  assert.equal(await frame.locator('#micro-player').count(),1);assert((await frame.locator('#microdroplets').innerText()).includes('gene regulation'));
  await frame.locator('#micro-toggle:not([hidden])').waitFor({timeout:30000});
  if(width===1440){
   const media=await(await frame.locator('#micro-player').elementHandle()).contentFrame();
   await media.waitForFunction(()=>document.querySelector('video')?.readyState>=2,null,{timeout:45000});
   await frame.locator('#micro-toggle').click();await media.waitForFunction(()=>{const v=document.querySelector('video');return v&&!v.paused&&v.currentTime>.5;},null,{timeout:20000});
   assert.equal(await media.locator('video').evaluate(v=>v.muted),true);
   await frame.locator('#micro-sound').click();await media.waitForFunction(()=>document.querySelector('video')?.muted===false);assert.equal(await frame.locator('#micro-sound').getAttribute('aria-pressed'),'true');
   await frame.locator('#micro-sound').click();await frame.locator('#micro-toggle').click();await media.waitForFunction(()=>document.querySelector('video')?.paused===true);
  }
  await p.screenshot({path:path.join(out,`${live?'live':'candidate'}-microscopy-${width}.png`)});
  for(const theme of ['black','video','white']){
   await frame.locator(`button[data-reading-background=${theme}]`).click();assert.equal(await frame.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,`overflow ${width} ${theme}`);
   await frame.locator('#brainwaves').evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));await p.screenshot({path:path.join(out,`${live?'live':'candidate'}-brainwaves-${width}-${theme}.png`)});
  }
  await frame.locator('#biology').evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));await p.screenshot({path:path.join(out,`${live?'live':'candidate'}-atlas-${width}.png`)});
  await frame.locator('#schumann').evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));await p.screenshot({path:path.join(out,`${live?'live':'candidate'}-schumann-${width}.png`)});
  await frame.locator('.site-head a[href="/informatics/research/learning/"]').click();await p.waitForURL(origin+'/informatics/research/learning/');frame=await(await p.locator('#connect-frame').elementHandle()).contentFrame();await frame.locator('.be-library-card').waitFor();assert.equal(await frame.locator('.module-card').count(),2);assert.equal(await frame.locator('.site-head>.wordmark').isVisible(),false);
  await frame.locator('a.module-card[href="/informatics/research/learning/528-hz/"]').click();await p.waitForURL(origin+'/informatics/research/learning/528-hz/');frame=await(await p.locator('#connect-frame').elementHandle()).contentFrame();await frame.locator('.study-card').first().waitFor();assert.equal(await frame.locator('.study-card').count(),12);assert.equal(await frame.locator('.site-head>.wordmark').isVisible(),false);for(const theme of ['black','video','white']){await frame.locator(`button[data-reading-background=${theme}]`).click();assert.equal(await frame.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);}
  await frame.locator('.site-head a[href="/informatics/research/learning/"]').click();await p.waitForURL(origin+'/informatics/research/learning/');frame=await(await p.locator('#connect-frame').elementHandle()).contentFrame();await frame.locator('.be-library-card').waitFor();
  await frame.locator('.be-library-card').click();await p.waitForURL(origin+'/informatics/research/learning/brain-entrainment/');frame=await(await p.locator('#connect-frame').elementHandle()).contentFrame();await frame.locator('.evidence-tiles').waitFor();assert(await p.evaluate(()=>window.__learningQaDocument===document&&window.__learningQaOwner===document.documentElement));assert.deepEqual(errors,[]);
  results.push({width,processMuted:true,studyCards:12,evidenceCounts:[10,7,30,50],brainwaveBands:5,metricChecks,interactiveAtlas:true,microscopyComponent:true,isochronicComparison:true,schumann:true,tmsConfidenceInterval:true,knowledgeCheck:true,threeBackgrounds:true,noOverflow:true,sameDocumentNavigation:true,errors});
  for(const page of context.pages())for(const f of page.frames())await f.evaluate(()=>document.querySelectorAll('video,audio').forEach(v=>v.pause())).catch(()=>{});await context.close();console.log('PASS',width);
 }
}finally{await browser.close();await server.close();await fs.writeFile(path.join(out,`${live?'live':'candidate'}-checks.json`),JSON.stringify(results,null,2));}
console.log(JSON.stringify({passed:true,views:results.length,processAudioMuted:true,nativeFullscreenInvoked:false}));
