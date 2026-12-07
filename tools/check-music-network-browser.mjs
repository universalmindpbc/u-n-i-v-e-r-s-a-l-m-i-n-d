import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const out=path.join(root,'research/informatics/music-network-animation-20261207');
const candidate=process.env.CANDIDATE==='1',mode=candidate?'candidate':'staging',origin='https://staging.universalmind.tv';
await fs.mkdir(out,{recursive:true});
const server=await chromium.launchServer({executablePath:'/Users/benkorbel/Library/Caches/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-mac-arm64/chrome-headless-shell',headless:true,args:['--mute-audio','--autoplay-policy=user-gesture-required']});
assert.ok(server.process().spawnargs.includes('--mute-audio'));
const browser=await chromium.connect(server.wsEndpoint()),errors=[],results=[];
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
try{
 for(const width of [1366,900,390,320]){
  const context=await browser.newContext({viewport:{width,height:768},reducedMotion:'reduce'});
  if(candidate)await context.route(origin+'/informatics/**',async r=>{
   let rel=decodeURIComponent(new URL(r.request().url()).pathname).replace('/informatics/','');
   if(!path.extname(rel))rel+=(rel.endsWith('/')?'':'/')+'index.html';
   const file=path.join(root,'Informatics',rel);
   try{await r.fulfill({body:await fs.readFile(file),contentType:{'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'}[path.extname(file)]});}catch{await r.continue();}
  });
  const page=await context.newPage();page.setDefaultTimeout(20000);page.on('pageerror',e=>errors.push(e.message));
  try{
   await page.goto(origin+'/informatics/research/learning/music/?embedded=1',{waitUntil:'domcontentloaded'});
   const figure=page.locator('.network-figure'),svg=page.locator('.music-network');
   await figure.scrollIntoViewIfNeeded();
   assert.equal(await figure.getAttribute('data-network-playing'),'false');
   assert.equal(await page.locator('.network-motion').getAttribute('aria-pressed'),'true');
   assert.equal(await page.locator('.network-edges line').count(),30);
   assert.equal(await page.locator('.network-particle').count(),15);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
   const colours=await page.locator('.music-tag').evaluateAll(nodes=>nodes.map(n=>getComputedStyle(n).fill));
   assert.equal(new Set(colours).size,3);
   const staticImage=await svg.innerHTML();await delay(180);assert.equal(await svg.innerHTML(),staticImage,'Reduced motion stays still');
   await figure.screenshot({path:path.join(out,`${mode}-static-${width}.png`)});
   if(width===1366){
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.locator('[data-network-playing="true"]').waitFor();
    const movement=await figure.evaluate(el=>new Promise(resolve=>{
     const routes=[...el.querySelectorAll('.network-particle')],seen=new Set(),positions=new Set();
     const labels=[...el.querySelectorAll('text')].map(x=>x.getBoundingClientRect().toJSON());
     const start=performance.now();
     const sample=()=>{
      routes.forEach((r,i)=>{if(Number(r.getAttribute('opacity'))>.15){seen.add(i);positions.add(r.getAttribute('transform'));}});
      if(performance.now()-start<10200)requestAnimationFrame(sample);
      else resolve({routesSeen:seen.size,positions:positions.size,labelsStable:JSON.stringify(labels)===JSON.stringify([...el.querySelectorAll('text')].map(x=>x.getBoundingClientRect().toJSON()))});
     };sample();
    }));
    assert.equal(movement.routesSeen,15);assert.ok(movement.positions>50);assert.equal(movement.labelsStable,true);
    await figure.screenshot({path:path.join(out,`${mode}-flow-desktop.png`)});
    // Preference changes stop automatic motion before any manual override.
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.locator('[data-network-paused="true"]').waitFor();
    assert.equal(await figure.getAttribute('data-network-playing'),'false');
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.locator('[data-network-playing="true"]').waitFor();
    results.push({cycleRoutesSeen:movement.routesSeen,movingPositions:movement.positions,labelsStable:true,reducedMotionChange:true});
   }else{
    await page.locator('.network-motion').click();
    await page.locator('[data-network-playing="true"]').waitFor();
   }
   await page.locator('.network-motion').click();
   assert.equal(await figure.getAttribute('data-network-playing'),'false');
   const pausedImage=await svg.innerHTML();await delay(220);assert.equal(await svg.innerHTML(),pausedImage,'Pause freezes the diagram');
   await page.locator('.network-motion').focus();await page.keyboard.press('Enter');
   await page.locator('[data-network-playing="true"]').waitFor();await delay(500);
   assert.notEqual(await svg.innerHTML(),pausedImage,'Keyboard resumes motion');
   await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
   await page.locator('[data-network-playing="false"]').waitFor();
   const offscreen=await svg.innerHTML();await delay(180);assert.equal(await svg.innerHTML(),offscreen,'Offscreen animation stops');
   if(width===1366){
    await page.locator('[data-reading-background="black"]').click();
    await figure.scrollIntoViewIfNeeded();
    await page.locator('.network-motion').click();
    await figure.screenshot({path:path.join(out,`${mode}-dark-desktop.png`)});
   }
   if(!candidate && width===1366){
    await page.goto(origin+'/informatics/research/learning/music/',{waitUntil:'domcontentloaded'});
    const embedded=page.frameLocator('#connect-frame');
    await embedded.locator('.network-figure').scrollIntoViewIfNeeded();
    await embedded.locator('[data-network-playing="true"]').waitFor();
    await embedded.locator('.network-motion').click();
    assert.equal(await embedded.locator('.network-figure').getAttribute('data-network-playing'),'false');
    await page.screenshot({path:path.join(out,`${mode}-canonical.png`)});
    results.push({canonicalEmbeddedAnimation:true});
   }
   results.push({width,height:768,distinctColours:3,noOverflow:true,pause:true,keyboardResume:true,offscreenPause:true});
  }finally{
   for(const frame of page.frames())await Promise.race([frame.evaluate(()=>document.querySelectorAll('audio,video').forEach(v=>v.pause())).catch(()=>{}),delay(1200)]);
   await context.close();
  }
 }
 assert.deepEqual(errors,[]);
 const report={passed:true,mode,processAudioMuted:true,nativeFullscreen:false,errors,results};
 await fs.writeFile(path.join(out,`${mode}-browser.json`),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
}finally{await browser.close();await server.close();}
