import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
const root=process.cwd();
const out=path.join(root,'research/informatics/music-production-20261207');
const candidate=process.env.CANDIDATE==='1',mode=candidate?'candidate':'production';
const origin='https://universalmind.tv';
await fs.mkdir(out,{recursive:true});
const server=await chromium.launchServer({executablePath:'/Users/benkorbel/Library/Caches/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-mac-arm64/chrome-headless-shell',headless:true,args:['--mute-audio','--autoplay-policy=user-gesture-required']});
assert.ok(server.process().spawnargs.includes('--mute-audio'));
const browser=await chromium.connect(server.wsEndpoint());
const errors=[],results=[];
const stop=async p=>{for(const f of p.frames())await Promise.race([f.evaluate(()=>document.querySelectorAll('audio,video').forEach(x=>x.pause())).catch(()=>{}),new Promise(r=>setTimeout(r,1500))]);};
async function setup(width,js=true){
 const c=await browser.newContext({viewport:{width,height:768},reducedMotion:'reduce',javaScriptEnabled:js});
 if(candidate)await c.route(origin+'/informatics/**',async r=>{
  let rel=decodeURIComponent(new URL(r.request().url()).pathname).replace('/informatics/','');if(!path.extname(rel))rel+=(rel.endsWith('/')?'':'/')+'index.html';
  const p=path.join(root,'Informatics',rel);
  try{await r.fulfill({status:200,contentType:{'.html':'text/html','.css':'text/css','.js':'text/javascript','.json':'application/json','.csv':'text/csv','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2'}[path.extname(p)],body:await fs.readFile(p)});}catch{await r.continue();}
 });
 const p=await c.newPage();p.setDefaultTimeout(30000);p.setDefaultNavigationTimeout(30000);p.on('pageerror',e=>errors.push(e.message));return {c,p};
}
try{
 for(const width of process.env.JOURNEY_ONLY==='1'?[]:[1366,390]){
  const {c,p}=await setup(width);
  try{
   await p.goto(origin+'/informatics/research/learning/music/?embedded=1',{waitUntil:'domcontentloaded'});
   assert.equal(await p.locator('.study-card').count(),20);
   assert.equal(await p.locator('select,input[type="search"]').count(),0);
   assert.equal(await p.locator('.music-network').count(),1);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,'Page width '+width);
   await p.screenshot({path:path.join(out,`${mode}-hero-${width}.png`)});
   for(let i=0;i<6;i++){await p.locator(`[data-biology="${i}"]`).click();assert.equal(await p.locator(`[data-biology-panel="${i}"]`).isVisible(),true);}
   await p.locator('[data-biology="0"]').click();
   assert.equal(await p.locator('.network-outline').count(),9);
   assert.ok(await p.locator('.network-outline').first().evaluate(e=>parseFloat(getComputedStyle(e).strokeWidth)>parseFloat(getComputedStyle(document.querySelector('.network-link')).strokeWidth)));
   await p.locator('#hypothesis').scrollIntoViewIfNeeded();await p.screenshot({path:path.join(out,`${mode}-network-${width}.png`)});
   await p.locator('#needs').scrollIntoViewIfNeeded();
   const f=p.frameLocator('#needs-frame');
   await f.locator('.sector').first().waitFor();
   assert.equal(await f.locator('.sector').count(),6);
   assert.equal(await f.locator('video').count(),1);
   const film=f.locator('#needs-film');
   await film.evaluate(v=>new Promise((resolve,reject)=>{const deadline=setTimeout(()=>reject(new Error('Video did not decode')),20000);const check=()=>{if(v.readyState>=2){clearTimeout(deadline);resolve();}};v.addEventListener('loadeddata',check,{once:true});v.addEventListener('seeked',check,{once:true});check();}));
   assert.equal(await film.evaluate(v=>v.muted && v.volume===0 && v.paused),true,'Reduced-motion starts with a silent still frame');
   if(width===1366){
    await p.emulateMedia({reducedMotion:'no-preference'});
    await film.evaluate(v=>new Promise((resolve,reject)=>{let tries=0;const tick=()=>{if(!v.paused&&v.currentTime>.4)resolve();else if(++tries>100)reject(new Error('Muted playback did not advance'));else setTimeout(tick,100);};tick();}));
    assert.equal(await film.evaluate(v=>v.muted&&v.volume===0&&!v.paused),true);
    await f.locator('.needs-motion').click();
    assert.equal(await film.evaluate(v=>v.paused),true);
    await f.locator('.needs-motion').click();
   }
   await film.evaluate(v=>{window.__musicTestFilm=v;});
   const bounds=await f.locator('.radar-frame').boundingBox();const frameBounds=await p.locator('#needs-frame').boundingBox();
   assert.ok(bounds.y>=frameBounds.y && bounds.y+bounds.height<=frameBounds.y+frameBounds.height+1,'Radar fits iframe');
   await f.locator('.sector').first().focus();await p.keyboard.press('Enter');
   assert.ok(await f.locator('.radar-frame.has-domain').count()>0);
   await f.locator('.label-set.is-active [data-has-detail]').first().focus();await p.keyboard.press('Enter');
   assert.equal(await f.locator('[data-need-card].is-visible').count(),1);
   await p.keyboard.press('Escape');

   await p.screenshot({path:path.join(out,`${mode}-radar-${width}.png`)});
   await f.locator('.radar-toolbar [data-tensor-open]').click();
   await f.locator('.radar-frame.is-kernel-open').waitFor();
   await f.locator('[data-tensor-close]').waitFor(); await f.locator('[data-tensor-close]').evaluate(el=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))); results.push({width,frameworkAutoFocus:await f.locator('[data-tensor-close]').evaluate(el=>document.activeElement===el)});
   assert.equal(await f.locator('[data-tensor-overlay]').getAttribute('aria-hidden'),'false');
   await f.locator('.kernel-hit-layers [data-kernel-layer="needs"]').focus();await p.keyboard.press('Enter');
   assert.equal(await f.locator('[data-tensor-overlay]').getAttribute('data-active-layer'),'needs');
   await p.keyboard.press('Escape');
   await f.locator('.radar-toolbar [data-tensor-open]').click();
   await f.locator('[data-tensor-close]').waitFor(); await f.locator('[data-tensor-close]').evaluate(el=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))); results.push({width,frameworkAutoFocus:await f.locator('[data-tensor-close]').evaluate(el=>document.activeElement===el)});
   await p.screenshot({path:path.join(out,`${mode}-framework-${width}.png`)});
   assert.equal(await film.evaluate(v=>v===window.__musicTestFilm),true,'One clip persists through the framework flip');
   await f.locator('[data-tensor-close]').click();
   assert.equal(await f.locator('[data-tensor-overlay]').getAttribute('aria-hidden'),'true');
   await f.locator('.radar-toolbar [data-tensor-open]').focus();await p.keyboard.press('Enter');
   await f.locator('[data-tensor-close]').waitFor(); await f.locator('[data-tensor-close]').evaluate(el=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))); results.push({width,frameworkAutoFocus:await f.locator('[data-tensor-close]').evaluate(el=>document.activeElement===el)});
   assert.equal(await f.locator('[data-tensor-overlay]').getAttribute('aria-hidden'),'false');
   await p.keyboard.press('Escape');assert.equal(await f.locator('[data-tensor-overlay]').getAttribute('aria-hidden'),'true');
   await p.locator('#publications h2').scrollIntoViewIfNeeded();await p.screenshot({path:path.join(out,`${mode}-research-${width}.png`)});
   const counts={'all':20,'mental-health':5,'pain-recovery':3,'brain-memory':3,'autonomic':3,'hormones-immunity':5,'gene-expression':2};
   for(const [key,count] of Object.entries(counts)){
    await p.locator('[data-research-category="'+key+'"]').click();
    assert.equal(await p.locator('.study-card:not([hidden])').count(),count,key);
    assert.equal(await p.locator('[data-research-category="'+key+'"]').getAttribute('aria-pressed'),'true');
   }
   await p.locator('[data-research-category="all"]').focus();await p.keyboard.press('Enter');
   assert.equal(await p.locator('.study-card:not([hidden])').count(),20);
   await p.locator('.study-card').first().evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
   await film.evaluate(v=>new Promise((resolve,reject)=>{const deadline=setTimeout(()=>reject(new Error('Offscreen video did not pause')),5000);const tick=()=>{if(v.paused){clearTimeout(deadline);resolve();}else setTimeout(tick,50);};tick();}));
   await p.locator('.study-card .study-detail').first().locator('summary').click();
   assert.equal(await p.locator('.study-card .study-detail[open]').count(),1);
   results.push({width,height:768,noOverflow:true,studies:20,researchCategories:7,noSearchOrDropdowns:true,videoDecoded:true,videoMuted:true,offscreenPause:true,biologyPanels:6,oneGraph:true,originalRadar:true,frameworkFlip:true,keyboardFlip:true});
  }finally{await stop(p);await c.close();}
 }
 const journey=await setup(1366);
 try{
  const p=journey.p;
  console.log('Checking Learning order');
  await p.goto(origin+'/informatics/research/learning/?embedded=1',{waitUntil:'domcontentloaded'});
  assert.equal(await p.locator('.module-card').first().getAttribute('href'),'/informatics/research/learning/music/');
  await p.goto(origin+'/informatics/library.html?embedded=1&collection=sound&chapter=3',{waitUntil:'domcontentloaded'});
  console.log('Checking research lightbox');
  const reader=p.frameLocator('#research-frame');
  await reader.locator('[data-music-learning]').waitFor({timeout:60000});
  await reader.locator('[data-music-learning]').click();
  await p.locator('#music-learning-dialog[open]').waitFor();
  const music=p.frameLocator('#music-learning-dialog iframe');
  await music.locator('.study-card').first().waitFor();
  assert.equal(await music.locator('.study-card').count(),20);
  for(const mode of ['black','white']){
   await music.locator(`[data-reading-background="${mode}"]`).click();
   assert.equal(await music.locator('html').getAttribute('data-reading-background'),mode);
  }
  await music.locator('h1').click();await p.keyboard.press('Escape');
  console.log('Checking lightbox focus return');
  assert.equal(await p.locator('#music-learning-dialog[open]').count(),0);
  await reader.locator('[data-music-learning]:focus').waitFor();
  await p.goto(origin+'/informatics/research/learning/music/',{waitUntil:'domcontentloaded'});
  console.log('Checking canonical page');
  const direct=candidate?p:p.frameLocator('#connect-frame');
  await direct.locator('.study-card').first().waitFor({timeout:30000});
  assert.equal(await direct.locator('.study-card').count(),20);
  if(!candidate){
   console.log('Checking Learning return journey');
   await direct.locator('footer a[href="/informatics/research/learning/"]').click();
   console.log('Learning footer clicked');
   await direct.locator('.module-card').first().waitFor();
   console.log('Learning cards loaded');
   assert.equal(await direct.locator('.module-card').first().getAttribute('href'),'/informatics/research/learning/music/');
   await direct.locator('.module-card').first().click();
   console.log('Music card clicked');
   await direct.locator('.study-card').first().waitFor();
   assert.ok(p.url().includes('/learning/music/'));
  }
  results.push({musicFirst:true,researchLightbox:true,escapeClose:true,focusRestored:true,blackWhiteThemes:true,canonicalRoute:true});
 }catch(error){console.log('Journey failure:',error.message);console.log('Open routes:',journey.p.frames().map(f=>f.url()));throw error;}finally{console.log('Closing journey browser');await stop(journey.p);await journey.c.close();}
 const fallback=await setup(390,false);
 try{await fallback.p.goto(origin+'/informatics/research/learning/music/?embedded=1');assert.equal(await fallback.p.locator('.study-card:visible').count(),20);assert.equal(await fallback.p.locator('[data-biology-panel]:visible').count(),6);results.push({noJavaScriptStudiesReadable:true});}finally{await fallback.c.close();}
 assert.deepEqual(errors,[]);const report={passed:true,mode,processAudioMuted:true,nativeFullscreen:false,errors,results};await fs.writeFile(path.join(out,`${mode}-${process.env.JOURNEY_ONLY==='1'?'journey':'browser'}.json`),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
}finally{for(const c of browser.contexts()){for(const p of c.pages())await stop(p);await c.close();}await browser.close();await server.close();}
