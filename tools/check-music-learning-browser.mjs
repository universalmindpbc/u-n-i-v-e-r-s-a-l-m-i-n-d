import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const out=path.join(root,'research/informatics/music-learning-20261207');
const candidate=process.env.CANDIDATE==='1',mode=candidate?'candidate':'staging';
const origin='https://staging.universalmind.tv';
const server=await chromium.launchServer({executablePath:'/Users/benkorbel/Library/Caches/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-mac-arm64/chrome-headless-shell',headless:true,args:['--mute-audio','--autoplay-policy=user-gesture-required']});
assert.ok(server.process().spawnargs.includes('--mute-audio'));
const browser=await chromium.connect(server.wsEndpoint());
const errors=[],results=[];
const stop=async p=>{for(const f of p.frames())await f.evaluate(()=>document.querySelectorAll('audio,video').forEach(x=>x.pause())).catch(()=>{});};
async function setup(width,js=true){
 const c=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce',javaScriptEnabled:js});
 if(candidate)await c.route(origin+'/informatics/**',async r=>{
  let rel=decodeURIComponent(new URL(r.request().url()).pathname).replace('/informatics/','');if(!path.extname(rel))rel+=(rel.endsWith('/')?'':'/')+'index.html';
  const p=path.join(root,'Informatics',rel);
  try{await r.fulfill({status:200,contentType:{'.html':'text/html','.css':'text/css','.js':'text/javascript','.json':'application/json','.csv':'text/csv','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2'}[path.extname(p)],body:await fs.readFile(p)});}catch{await r.continue();}
 });
 const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));return {c,p};
}
try{
 for(const width of (process.env.LINKS_ONLY?[]:[1440,900,390,320])){
  const {c,p}=await setup(width);
  try{
   await p.goto(origin+'/informatics/research/learning/music/?embedded=1',{waitUntil:'domcontentloaded'});
   await p.locator('#music-count').filter({hasText:'13 of 13'}).waitFor();
   assert.equal(await p.locator('.music-study').count(),13);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,'Page width '+width);
   await p.screenshot({path:path.join(out,`${mode}-hero-${width}.png`)});
   for(const hub of ['message','connection','learning','movement','inflammation','trauma','stress']){
    await p.locator(`.hub-tabs [data-hub="${hub}"]`).click();assert.equal(await p.locator(`[data-hub-panel="${hub}"]`).isVisible(),true);
   }
   await p.locator('.network-figure [data-hub="connection"]').focus();await p.keyboard.press('Enter');assert.equal(await p.locator('#hub-connection').isVisible(),true);
   await p.locator('#hypothesis').scrollIntoViewIfNeeded();await p.screenshot({path:path.join(out,`${mode}-network-${width}.png`)});
   const trace=await p.locator('#needs-trace').getAttribute('d');await p.locator('[data-scenario="connection"]').click();assert.notEqual(await p.locator('#needs-trace').getAttribute('d'),trace);assert.match(await p.locator('#scenario-copy').innerText(),/belonging/);
   for(const layer of ['memory','mindfulness','exterioring','mental','maslow','monomyth']){await p.locator(`.framework-tabs [data-framework="${layer}"]`).click();assert.equal(await p.locator(`[data-framework-panel="${layer}"]`).isVisible(),true);}
   await p.locator('#framework').scrollIntoViewIfNeeded();await p.screenshot({path:path.join(out,`${mode}-framework-${width}.png`)});
   await p.locator('[data-care="1"]').click();assert.match(await p.locator('#care-context').innerText(),/Heart rate/);
   await p.locator('#music-search').fill('IL6');assert.ok(await p.locator('.music-study:visible').count()>0);assert.ok(await p.locator('.music-study:visible').count()<13);
   await p.locator('#reset-research').click();await p.locator('#music-design').selectOption('double');assert.equal(await p.locator('.music-study:visible').count(),2);
   await p.locator('#music-design').selectOption('reported-double');assert.equal(await p.locator('.music-study:visible').count(),1);
   await p.locator('#reset-research').click();await p.locator('[data-category="transcription"]').click();assert.equal(await p.locator('.music-study:visible').count(),2);
   await p.locator('#music-search').fill('zzzz');assert.equal(await p.locator('#music-empty').isVisible(),true);
   await p.locator('#reset-research').click();await p.locator('#music-sort').selectOption('sample');assert.equal(await p.locator('.music-study').first().getAttribute('id'),'study-nowak2020');
   await p.locator('#reset-research').click();await p.locator('#study-hole2015 [data-metric="3"]').click();assert.match(await p.locator('#study-hole2015 .metric-output').innerText(),/crosses zero/);
   await p.locator('#publications').scrollIntoViewIfNeeded();await p.screenshot({path:path.join(out,`${mode}-research-${width}.png`)});
   await p.locator('.hub-tabs [data-hub="connection"]').click();await p.locator('#hub-connection .citations a').first().click();assert.equal(await p.evaluate(()=>document.activeElement.id),'ref-nilsson');
   await p.evaluate(()=>document.documentElement.dataset.readingBackground='black');await p.locator('#needs').scrollIntoViewIfNeeded();await p.screenshot({path:path.join(out,`${mode}-dark-${width}.png`)});
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
   assert.equal(await p.evaluate(()=>document.fullscreenElement===null),true);
   results.push({width,hubs:7,frameworkLayers:6,radar:true,careInputs:true,filters:true,sorting:true,outcomeToggle:true,keyboardGraph:true,citationFocus:true,noPageOverflow:true});
  }finally{await stop(p);await c.close();}
 }
 const {c,p}=await setup(1440);
 try{
  await p.goto(origin+'/informatics/research/learning/?embedded=1',{waitUntil:'domcontentloaded'});assert.equal(await p.locator('.module-card').first().getAttribute('href'),'/informatics/research/learning/music/');
  await p.goto(origin+'/informatics/library.html?embedded=1&collection=sound&chapter=3',{waitUntil:'domcontentloaded'});
  const reader=p.frameLocator('#research-frame');
  await reader.locator('[data-music-learning]').waitFor();await reader.locator('[data-music-learning]').click();await p.locator('#music-learning-dialog[open]').waitFor();
  const f=p.frameLocator('#music-learning-dialog iframe');await f.locator('#music-count').filter({hasText:'13 of 13'}).waitFor();await f.locator('#music-search').fill('dopamine');assert.ok(await f.locator('.music-study:visible').count()>0);
  await p.keyboard.press('Escape');assert.equal(await p.locator('#music-learning-dialog[open]').count(),0);
  await reader.locator('[data-music-learning]').evaluate(x=>new Promise(resolve=>requestAnimationFrame(()=>resolve(x===document.activeElement)))).then(x=>assert.equal(x,true));
  results.push({libraryFirst:true,soundResearchLightbox:true,escapeClose:true,focusRestored:true});
 }finally{await stop(p);await c.close();}
 const fallback=await setup(390,false);
 try{await fallback.p.goto(origin+'/informatics/research/learning/music/?embedded=1');assert.equal(await fallback.p.locator('.hub-detail:visible').count(),7);assert.equal(await fallback.p.locator('.music-study:visible').count(),13);assert.equal(await fallback.p.locator('.reference-list li').count(),25);results.push({noJavaScriptAllStudiesAndHubs:true});}finally{await fallback.c.close();}
 assert.deepEqual(errors,[]);const report={passed:true,mode,processAudioMuted:true,nativeFullscreen:false,errors,results};await fs.writeFile(path.join(out,`${mode}-browser.json`),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
}finally{for(const c of browser.contexts()){for(const p of c.pages())await stop(p);await c.close();}await browser.close();await server.close();}
