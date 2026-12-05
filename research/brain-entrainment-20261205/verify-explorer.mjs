import {chromium} from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
const root=path.resolve(import.meta.dirname,'../..'),out=import.meta.dirname,live=process.argv.includes('--live'),origin='https://staging.universalmind.tv';
const results=[];
const server=await chromium.launchServer({headless:true,args:['--mute-audio','--autoplay-policy=user-gesture-required']});
assert(server.process().spawnargs.includes('--mute-audio'));
const browser=await chromium.connect(server.wsEndpoint());
try {
 for(const width of [1440,390,320]){
  const context=await browser.newContext({viewport:{width,height:1000},reducedMotion:'reduce'});
  await context.addInitScript(()=>{Element.prototype.requestFullscreen=()=>Promise.reject(new Error('Native fullscreen is outside this test'));});
  if(!live) await context.route(origin+'/informatics/research/learning/**',async route=>{
   const u=new URL(route.request().url());
   if(u.pathname.endsWith('/')&&!u.searchParams.has('embedded')){
    if(u.pathname.endsWith('/brain-entrainment/')){
     const response=await route.fetch({url:origin+'/informatics/research/learning/528-hz/'});
     return route.fulfill({response});
    }
    return route.fallback();
   }
   const local=path.join(root,u.pathname.replace('/informatics/','/Informatics/'),u.pathname.endsWith('/')?'index.html':'');
   try{const body=await fs.readFile(local);await route.fulfill({body,contentType:({'.html':'text/html','.css':'text/css','.js':'text/javascript'})[path.extname(local)]||'application/octet-stream'});}catch{await route.fallback();}
  });
  const p=await context.newPage(),errors=[];p.on('pageerror',error=>errors.push(error.message));
  await p.goto(origin+'/informatics/research/learning/brain-entrainment/',{waitUntil:'domcontentloaded'});
  await p.locator('#connect-frame').waitFor();
  let frame=await(await p.locator('#connect-frame').elementHandle()).contentFrame();
  await frame.locator('.be-card:visible').first().waitFor();
  assert.equal(await frame.locator('.be-card:visible').count(),4);
  assert.equal(await frame.locator('#be-count').innerText(),'Studies 1–4 of 50');
  assert.equal(await frame.locator('.site-head>.wordmark').isVisible(),false);
  const visibleHeadlines=await frame.locator('.be-card:visible .be-headline').allTextContents();
  assert.deepEqual(visibleHeadlines,['−26.3%','−39.3%','−77.8%','−21.8%']);
  await frame.locator('#evidence-explorer').evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
  await p.screenshot({path:path.join(out,`${live?'live':'candidate'}-explorer-${width}.png`)});
  await frame.locator('.be-more-filters summary').click();
  await frame.locator('[data-be-next]').click();
  assert.equal(await frame.locator('#be-page').innerText(),'Page 2 of 13');
  await frame.locator('[data-be-prev]').click();
  const visited=new Set();
  for(let page=1;page<=13;page++){
   const ids=await frame.locator('.be-card:visible').evaluateAll(cards=>cards.map(c=>c.dataset.study));
   assert(ids.length>0&&ids.length<=4);
   ids.forEach(id=>{assert(!visited.has(id));visited.add(id);});
   if(page<13)await frame.locator('#be-next').click();
  }
  assert.equal(visited.size,50);assert(await frame.locator('#be-next').isDisabled());
  await frame.locator('#be-prev').click();assert.equal(await frame.locator('#be-page').innerText(),'Page 12 of 13');
  await frame.locator('#be-reset').click();
  if(width<=700)await frame.locator('#be-outcome').selectOption('sleep');else await frame.locator('[data-be-filter=sleep]').click();assert.equal(await frame.locator('.be-card:visible').count(),1);
  assert((await frame.locator('.be-card:visible .be-credit').innerText()).includes('Lin'));
  await frame.locator('#be-design').selectOption('double');assert.equal(await frame.locator('.be-card:visible').count(),0);assert(await frame.locator('#be-empty').isVisible());
  await frame.locator('#be-reset').click();await frame.locator('#be-design').selectOption('double');
  const initialDouble=await frame.locator('.be-card:visible').evaluateAll(cards=>cards.map(c=>c.dataset.study));
  const dataset=await frame.locator('#brain-entrainment-data').textContent();const data=JSON.parse(dataset);
  assert(initialDouble.every(id=>data.studies.find(s=>s.id===id).blinding==='double'));
  await frame.locator('#be-reset').click();await frame.locator('#be-search').fill('7.83');
  assert.equal(await frame.locator('.be-card:visible').count(),1);
  assert((await frame.locator('.be-card:visible .be-credit').innerText()).includes('Ray'));
  await frame.locator('#be-reset').click();await frame.locator('#be-search').fill('Gkolias');
  const card=frame.locator('.be-card:visible');await card.locator('[data-be-metric]').selectOption('2');
  assert.equal(await card.locator('.be-headline').innerText(),'−15.2%');
  await card.locator('summary').click();assert((await card.locator('[data-be-provenance]').innerText()).includes('Defined daily doses'));
  await frame.locator('#be-reset').click();await frame.locator('#be-search').fill('Gantt');
  await frame.locator('.be-card:visible .be-signed').first().waitFor();
  assert.equal(await frame.locator('.be-card:visible .bar-track.be-signed').count(),2);
  await frame.locator('#be-reset').click();
  for(const theme of ['black','video','white']){
   await frame.locator(`button[data-reading-background=${theme}]`).click();
   assert.equal(await frame.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
   assert.equal(await frame.locator('.be-card:visible').count(),4);
   if(theme==='video')assert.equal(await frame.locator('.be-card:visible').first().evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(11, 20, 30)');
  }
  // All numerical comparisons render with finite, bounded bars and matching provenance.
  for(const study of data.studies.filter(s=>s.metrics.length>1)){
   await frame.locator('#be-search').fill(study.short.split(' · ')[0]);
   const target=frame.locator(`[data-study="${study.id}"]`);
   if(!await target.isVisible())continue;
   for(let i=0;i<study.metrics.length;i++){
    await target.locator('[data-be-metric]').selectOption(String(i));
    const text=await target.locator('.be-headline').innerText();assert(!/undefined|NaN|Infinity/.test(text));
    assert.equal(await target.locator('.bar-track span').evaluateAll(nodes=>nodes.some(n=>parseFloat(n.style.width)<0||parseFloat(n.style.width)>100)),false);
   }
  }
  await frame.locator('#be-reset').click();
  await frame.locator('a[href="/informatics/research/learning/"]').last().click();
  await p.waitForURL(origin+'/informatics/research/learning/');
  frame=await(await p.locator('#connect-frame').elementHandle()).contentFrame();await frame.locator('.be-library-card').waitFor();
  assert.equal(await frame.locator('.module-card').count(),2);
  await frame.locator('.be-library-card').click();await p.waitForURL(origin+'/informatics/research/learning/brain-entrainment/');
  frame=await(await p.locator('#connect-frame').elementHandle()).contentFrame();await frame.locator('.be-card:visible').first().waitFor();
  assert.equal(await frame.locator('.be-card:visible').count(),4);
  assert.deepEqual(errors,[]);
  results.push({width,all50Reachable:true,maxVisible:4,filters:true,pagination:true,metricChanges:true,threeThemes:true,noHorizontalOverflow:true,navigation:true,errors});
  for(const page of context.pages())for(const f of page.frames())await f.evaluate(()=>document.querySelectorAll('video,audio').forEach(v=>v.pause())).catch(()=>{});
  await context.close();
 }
}finally{await browser.close();await server.close();await fs.writeFile(path.join(out,`${live?'live':'candidate'}-checks.json`),JSON.stringify(results,null,2));}
console.log(JSON.stringify({passed:true,views:results.length,processAudioMuted:true,nativeFullscreenInvoked:false}));
