import {chromium} from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
const root=path.resolve(import.meta.dirname,'../../..'),out=import.meta.dirname,live=process.argv.includes('--live'),origin='https://staging.universalmind.tv',results=[];
const server=await chromium.launchServer({headless:true,args:['--mute-audio','--autoplay-policy=user-gesture-required']});assert(server.process().spawnargs.includes('--mute-audio'));const browser=await chromium.connect(server.wsEndpoint());
try{for(const width of [1440,390,320]){
 const c=await browser.newContext({viewport:{width,height:1000},reducedMotion:'reduce'});
 // Block native fullscreen in this test; only use explicit viewport dimensions.
 await c.addInitScript(()=>{Element.prototype.requestFullscreen=()=>Promise.reject(new Error('Native fullscreen is outside this test'));});
 if(!live)await c.route(origin+'/informatics/research/learning/**',async route=>{
  const u=new URL(route.request().url());if(u.pathname.endsWith('/')&&!u.searchParams.has('embedded'))return route.fallback();
  const local=path.join(root,u.pathname.replace('/informatics/','/Informatics/'),u.pathname.endsWith('/')?'index.html':'');
  try{const body=await fs.readFile(local);await route.fulfill({body,contentType:({'.html':'text/html','.css':'text/css','.js':'text/javascript'})[path.extname(local)]||'application/octet-stream'});}catch{await route.fallback();}
 });
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 for(const module of [true,false]){
  const kind=module?'module':'library',url=origin+'/informatics/research/learning/'+(module?'528-hz/':'');
  await p.goto(url,{waitUntil:'domcontentloaded'});await p.locator('#connect-frame').waitFor();
  const frame=await(await p.locator('#connect-frame').elementHandle()).contentFrame();await frame.locator('.hero').waitFor();
  await frame.locator('button[data-reading-background=video]').waitFor();
  const film=p.locator('#film');await film.evaluate(v=>{v.muted=true;});await p.waitForFunction(()=>document.querySelector('#film').readyState>=2,null,{timeout:30000});
  const initial=await frame.evaluate(()=>getComputedStyle(document.documentElement).backgroundColor);assert.equal(initial,'rgb(255, 255, 255)');
  await frame.locator('button[data-reading-background=video]').click();
  const styles=await frame.evaluate(()=>{
   const style=s=>getComputedStyle(document.querySelector(s));
   return {mode:document.documentElement.dataset.readingBackground,embedded:document.body.classList.contains('embedded'),root:style('html').backgroundColor,body:style('body').backgroundColor,ambience:style('.library-ambience').display,hero:style('.hero').backgroundColor,section:style('.section').backgroundColor,readingPanel:style('.hero-copy').backgroundColor,card:style('.study-card,.module-card').backgroundColor,overflow:document.documentElement.scrollWidth>innerWidth,localFilmSrc:document.querySelector('#library-film').getAttribute('src')};
  });
  assert.equal(styles.mode,'video');assert(styles.embedded);assert.equal(styles.ambience,'none');assert.equal(styles.localFilmSrc,null);
  for(const key of ['root','body','hero','section'])assert.equal(styles[key],'rgba(0, 0, 0, 0)');
  assert.equal(styles.readingPanel,'rgb(9, 18, 26)');assert.equal(styles.overflow,false);
  const time=await film.evaluate(v=>v.currentTime);await p.waitForFunction(t=>{const v=document.querySelector('#film');return !v.paused&&v.currentTime>t+.15;},time,{timeout:10000});
  await film.evaluate(v=>{v.currentTime=30;});await p.waitForFunction(()=>!document.querySelector('#film').seeking);await film.evaluate(v=>v.pause());
  await p.screenshot({path:path.join(out,`${live?'live':'candidate'}-${kind}-${width}-video.png`)});
  await film.evaluate(v=>v.style.visibility='hidden');await p.screenshot({path:path.join(out,`${live?'live':'candidate'}-${kind}-${width}-hidden.png`)});await film.evaluate(v=>v.style.visibility='');
  if(module){
   assert.equal(await frame.locator('[data-study]').count(),12);
   await frame.locator('#microdroplets').scrollIntoViewIfNeeded();await p.screenshot({path:path.join(out,`${live?'live':'candidate'}-microscopy-${width}.png`)});
   await frame.locator('#publications').scrollIntoViewIfNeeded();await p.screenshot({path:path.join(out,`${live?'live':'candidate'}-publications-${width}.png`)});
   const over=await frame.evaluate(()=>Array.from(document.querySelectorAll('.section,.hero,.study-card,.micro-context,.tuning-panel')).filter(e=>e.getBoundingClientRect().right>innerWidth+1).map(e=>e.className));assert.deepEqual(over,[]);
  }
  for(const mode of ['black','white']){await frame.locator(`button[data-reading-background=${mode}]`).click();assert.equal(await frame.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);assert.equal(await frame.evaluate(()=>getComputedStyle(document.documentElement).backgroundColor),mode==='white'?'rgb(255, 255, 255)':'rgb(16, 20, 24)');}
  if(width===390&&module)await p.screenshot({path:path.join(out,`${live?'live':'candidate'}-white-${width}.png`)});
  results.push({kind,width,passed:true,sharedVideo:true,opaqueReadingPanels:true,whiteBlackModes:true,styles});
 }
 assert.deepEqual(errors,[]);
 for(const page of c.pages())for(const frame of page.frames())await frame.evaluate(()=>document.querySelectorAll('video,audio').forEach(v=>v.pause())).catch(()=>{});await c.close();
}}finally{await browser.close();await server.close();await fs.writeFile(path.join(out,`${live?'live':'candidate'}-checks.json`),JSON.stringify(results,null,2));}
console.log(JSON.stringify({passed:true,views:results.length,processAudioMuted:true,nativeFullscreenInvoked:false}));
