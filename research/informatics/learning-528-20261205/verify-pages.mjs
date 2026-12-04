import {chromium} from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
const out=import.meta.dirname,origin='https://staging.universalmind.tv';
const server=await chromium.launchServer({headless:true,args:['--mute-audio']});assert(server.process().spawnargs.includes('--mute-audio'));
const browser=await chromium.connect(server.wsEndpoint());let context;const report={passed:false};
try{
 context=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
 await context.addInitScript(()=>{HTMLMediaElement.prototype.play=()=>Promise.reject(Error('Playback disabled'));Element.prototype.requestFullscreen=()=>Promise.reject(Error('Fullscreen disabled'));});
 await context.route('**/*',r=>r.request().resourceType()==='media'?r.abort():r.continue());
 const page=await context.newPage();await page.goto(origin+'/informatics/research/?collection=sound&chapter=1#topic-ii',{waitUntil:'networkidle'});
 let reader;for(const frame of page.frames())if(await frame.locator('.research-learning-card').count() && await frame.locator('.learning-nav-link').count()){reader=frame;break;}
 assert(reader,'Research learning card and navigation are present in the visible research frame');
 const card=reader.locator('.research-learning-card');assert.equal(await card.getAttribute('href'),'/informatics/research/learning/528-hz/');
 report.researchCardBeforePublications=await card.evaluate(el=>{const paper=el.parentElement.querySelector('.paper');return !!paper&&!!(el.compareDocumentPosition(paper)&Node.DOCUMENT_POSITION_FOLLOWING);});
 assert(report.researchCardBeforePublications);
 assert(await reader.locator('a[href="/informatics/research/learning/"]').count());
 report.researchCanonical=await page.locator('link[rel=canonical]').getAttribute('href');assert.match(report.researchCanonical,/collection=sound.*chapter=1/);
 await card.scrollIntoViewIfNeeded();await page.screenshot({path:out+'/research-card-desktop.png'});
 await page.setViewportSize({width:390,height:900});await card.scrollIntoViewIfNeeded();assert(await card.evaluate(el=>{const r=el.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth;}));await page.screenshot({path:out+'/research-card-mobile.png'});
 await reader.locator('.learning-nav-link').click();await page.waitForURL(origin+'/informatics/research/learning/');report.learningNavigation=true;
 for(const route of ['/informatics/research/learning/','/informatics/research/learning/528-hz/']){
  await page.goto(origin+route,{waitUntil:'networkidle'});assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),'https://universalmind.tv'+route);
  assert.equal(await page.locator('.wordmark .brand-flower').count(),2);
 }
 const nojs=await browser.newContext({javaScriptEnabled:false});const staticPage=await nojs.newPage();await staticPage.goto(origin+'/informatics/research/learning/528-hz/');assert.equal(await staticPage.locator('[data-study]').count(),12);assert.equal(await staticPage.locator('.chart-output').count(),7);await nojs.close();
 report.noJavaScriptPublications=12;report.passed=true;
}finally{for(const page of context?.pages()||[])await page.evaluate(()=>document.querySelectorAll('audio,video').forEach(m=>m.pause())).catch(()=>{});await context?.close();await browser.close();await server.close();await fs.writeFile(out+'/page-verification.json',JSON.stringify(report,null,2));}
console.log(JSON.stringify(report));
