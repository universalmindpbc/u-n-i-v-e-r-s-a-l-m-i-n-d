import {chromium} from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
const root=path.resolve(import.meta.dirname,'../../..'),out=path.join(import.meta.dirname,'layout');await fs.mkdir(out,{recursive:true});
const live=process.argv.includes('--live');
const origin='https://staging.universalmind.tv';
const server=await chromium.launchServer({headless:true,args:['--mute-audio','--autoplay-policy=user-gesture-required']});
assert(server.process().spawnargs.includes('--mute-audio'));
const browser=await chromium.connect(server.wsEndpoint());
const results=[];
try{
 for(const width of [1440,390,320]){
  const context=await browser.newContext({viewport:{width,height:1000},reducedMotion:'reduce'});
  if(!live)await context.route(origin+'/informatics/**',async route=>{
   let rel=decodeURIComponent(new URL(route.request().url()).pathname).replace('/informatics/','');if(rel.endsWith('/'))rel+='index.html';
   try{const file=path.join(root,'Informatics',rel);const body=await fs.readFile(file);await route.fulfill({body,contentType:({'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'})[path.extname(file)]||'application/octet-stream'});}catch{await route.fallback();}
  });
  const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin+'/informatics/research/learning/528-hz/',{waitUntil:'networkidle'});
  assert.equal(await page.locator('[data-study]').count(),12);
  assert.equal(await page.locator('#cymatics').count(),0);
  assert.equal(await page.locator('.site-head .brand-flower').count(),1);
  assert(!/\//.test(await page.locator('.site-head .wordmark').innerText()));
  assert.equal(await page.locator('html').getAttribute('data-reading-background'),'white');
  assert.equal(await page.locator('#c5-value').textContent(),'528.01');
  await page.locator('[data-tuning="440"]').click();assert.equal(await page.locator('#c5-value').textContent(),'523.25');
  await page.locator('[data-tuning="432"]').click();assert.equal(await page.locator('#c5-value').textContent(),'513.74');
  await page.locator('[data-tuning="444"]').click();
  const bozok=page.locator('[data-study="sound528-bozok2026"]');
  assert.equal(await bozok.locator('.chart-headline').textContent(),'+29.8%');
  await bozok.locator('[data-comparator]').selectOption('1');assert.equal(await bozok.locator('.chart-headline').textContent(),'+42.3%');
  await bozok.locator('[data-metric]').selectOption('2');assert.equal(await bozok.locator('.chart-headline').textContent(),'+18.6%');
  await bozok.locator('[data-comparator]').selectOption('0');assert.equal(await bozok.locator('.chart-headline').textContent(),'+4.6%');
  assert.match(await bozok.locator('.statistic').textContent(),/not significant/);
  await bozok.locator('[data-metric]').selectOption('0');
  const aki=page.locator('[data-study="src-ae3dc0d94fef"]');assert.equal(await aki.locator('.chart-headline').textContent(),'+95.8%');
  await aki.locator('[data-metric]').selectOption('1');assert.equal(await aki.locator('.chart-headline').textContent(),'−41.9%');await aki.locator('[data-metric]').selectOption('0');
  await page.locator('[data-system-filter="emotion"]').click();assert.equal(await page.locator('[data-study]:visible').count(),2);
  await page.locator('#show-all').click();assert.equal(await page.locator('[data-study]:visible').count(),12);
  for(const mode of ['black','video','white']){await page.locator('[data-reading-background="'+mode+'"]').click();assert.equal(await page.locator('html').getAttribute('data-reading-background'),mode);}
  await page.locator('[data-study="sound528-khalisha2026"] summary').click();assert.match(await page.locator('[data-study="sound528-khalisha2026"] .detail-content').innerText(),/Full text not accessed/);
  await page.locator('[data-study="sound528-khalisha2026"] summary').click();
  const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);assert.equal(overflow,false,'Horizontal page overflow '+width);
  await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:path.join(out,`${live?'live':'candidate'}-module-${width}.png`)});
  if(width===1440){await page.locator('#publications').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(out,`${live?'live':'candidate'}-charts.png`)});}
  await page.goto(origin+'/informatics/research/learning/',{waitUntil:'networkidle'});assert.equal(await page.locator('.module-card').count(),1);assert.equal(await page.locator('.future-grid a').count(),0);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await page.screenshot({path:path.join(out,`${live?'live':'candidate'}-library-${width}.png`)});
  assert.deepEqual(errors,[]);results.push({width,passed:true,checks:['12 papers','tuning','percentages','comparators','null findings','atlas filters','white black video controls','source disclosure','no horizontal overflow','library']});
  for(const p of context.pages()){await p.evaluate(()=>document.querySelectorAll('audio,video').forEach(m=>m.pause())).catch(()=>{});await p.close();}await context.close();
 }
}finally{await browser.close();await server.close();await fs.writeFile(path.join(out,(live?'live':'candidate')+'-results.json'),JSON.stringify(results,null,2));}
console.log(JSON.stringify(results));
