import {chromium} from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
const root=path.resolve(import.meta.dirname,'../../..'),out=import.meta.dirname,live=process.argv.includes('--live'),origin='https://staging.universalmind.tv',results=[];
const server=await chromium.launchServer({headless:true,args:['--mute-audio','--autoplay-policy=user-gesture-required']});assert(server.process().spawnargs.includes('--mute-audio'));const browser=await chromium.connect(server.wsEndpoint());
try{for(const width of [1440,390,320]){
 const c=await browser.newContext({viewport:{width,height:1000},reducedMotion:'reduce'});
 await c.addInitScript(()=>{let owner=null;window.__mastheadDocument=Math.random();Object.defineProperty(document,'fullscreenElement',{get:()=>owner,configurable:true});Element.prototype.requestFullscreen=function(){owner=this;document.dispatchEvent(new Event('fullscreenchange'));return Promise.resolve();};document.exitFullscreen=()=>{owner=null;document.dispatchEvent(new Event('fullscreenchange'));return Promise.resolve();};});
 if(!live)await c.route(origin+'/informatics/research/learning/**',async route=>{
  const u=new URL(route.request().url());if(u.pathname.endsWith('/')&&!u.searchParams.has('embedded'))return route.fallback();
  const local=path.join(root,u.pathname.replace('/informatics/','/Informatics/'),u.pathname.endsWith('/')?'index.html':'');
  try{const body=await fs.readFile(local);await route.fulfill({body,contentType:({'.html':'text/html','.css':'text/css','.js':'text/javascript'})[path.extname(local)]||'application/octet-stream'});}catch{await route.fallback();}
 });
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(origin+'/informatics/research/learning/',{waitUntil:'domcontentloaded'});let frame=await(await p.locator('#connect-frame').elementHandle()).contentFrame();await frame.locator('.site-head nav').waitFor();
 const marker=await p.evaluate(()=>window.__mastheadDocument);await p.locator('#fullscreen').click();
 for(const kind of ['library','module',...(live?['brain-entrainment']:[])]){
  if(kind==='brain-entrainment'){await frame.getByRole('link',{name:'Learning',exact:true}).click();await p.waitForFunction(()=>location.pathname==='/informatics/research/learning/');frame=await(await p.locator('#connect-frame').elementHandle()).contentFrame();await frame.locator('.module-card').first().waitFor();}
  if(kind!=='library'){const modulePath='/informatics/research/learning/'+(kind==='module'?'528-hz':kind)+'/';await frame.locator(`.module-card[href="${modulePath}"]`).click();await p.waitForFunction(expected=>location.pathname===expected,modulePath);frame=await(await p.locator('#connect-frame').elementHandle()).contentFrame();await frame.locator(kind==='module'?'.module-hero h1':'.be-card:visible').first().waitFor();await frame.locator('.site-head nav').waitFor();}
  assert.equal(await p.evaluate(()=>window.__mastheadDocument),marker);assert.equal(await p.evaluate(()=>document.fullscreenElement?.id),'experience');
  assert.equal(await p.locator('#experience>header .brand:visible').count(),1);assert.equal(await frame.locator('.site-head>.wordmark').isVisible(),false);
  assert(await frame.evaluate(()=>document.documentElement.classList.contains('learning-embedded')));assert(await frame.getByRole('link',{name:'Research',exact:true}).isVisible());assert(await frame.getByRole('link',{name:'Learning',exact:true}).isVisible());
  for(const mode of ['white','black','video']){
   await frame.locator(`button[data-reading-background=${mode}]`).click();
   const layout=await frame.evaluate(()=>({height:document.querySelector('.site-head').getBoundingClientRect().height,overflow:document.documentElement.scrollWidth>innerWidth,brand:getComputedStyle(document.querySelector('.site-head>.wordmark')).display,mode:document.documentElement.dataset.readingBackground}));
   assert.equal(layout.brand,'none');assert.equal(layout.overflow,false);assert(layout.height<=66,JSON.stringify(layout));assert.equal(layout.mode,mode);
   if((width===1440&&mode==='white')||(width===390&&mode==='video')||(width===320&&mode==='white'))await p.screenshot({path:path.join(out,`${live?'live':'candidate'}-${kind}-${width}-${mode}.png`)});
  }
  results.push({kind,width,oneVisibleMasthead:true,toolbarControlsPreserved:true,modes:3,documentAndFullscreenOwnerRetained:true,passed:true});
 }
 // Direct links retain the same compact toolbar. Raw standalone documents keep their own brand.
 await p.goto(origin+'/informatics/research/learning/528-hz/',{waitUntil:'domcontentloaded'});frame=await(await p.locator('#connect-frame').elementHandle()).contentFrame();await frame.locator('.site-head nav').waitFor();assert.equal(await frame.locator('.site-head>.wordmark').isVisible(),false);
 await p.goto(origin+'/informatics/research/learning/?embedded=1',{waitUntil:'domcontentloaded'});assert(await p.locator('.site-head>.wordmark').isVisible());
 assert.deepEqual(errors,[]);
 for(const page of c.pages())for(const f of page.frames())await f.evaluate(()=>document.querySelectorAll('video,audio').forEach(v=>v.pause())).catch(()=>{});await c.close();
}}finally{await browser.close();await server.close();await fs.writeFile(path.join(out,`${live?'live':'candidate'}-checks.json`),JSON.stringify(results,null,2));}
console.log(JSON.stringify({passed:true,pages:results.length,backgroundModeChecks:results.length*3,processAudioMuted:true,nativeFullscreenInvoked:false}));
