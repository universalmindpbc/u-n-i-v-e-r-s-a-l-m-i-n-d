import {chromium} from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
const root=path.resolve(import.meta.dirname,'../../..'),out=import.meta.dirname,live=process.argv.includes('--live'),origin='https://staging.universalmind.tv',results=[];
const server=await chromium.launchServer({headless:true,args:['--mute-audio','--autoplay-policy=user-gesture-required']});assert(server.process().spawnargs.includes('--mute-audio'));const browser=await chromium.connect(server.wsEndpoint());
try{for(const width of [1440,390,320]){
 const c=await browser.newContext({viewport:{width,height:1000},reducedMotion:'reduce'});
 await c.addInitScript(()=>{
   // Test controller calls and document retention without invoking native fullscreen.
   let current=null;window.__fsCalls=[];window.__pageMarker=Math.random();
   Object.defineProperty(document,'fullscreenElement',{configurable:true,get:()=>current});
   Element.prototype.requestFullscreen=function(){current=this;window.__fsCalls.push('enter');document.dispatchEvent(new Event('fullscreenchange'));return Promise.resolve();};
   document.exitFullscreen=()=>{current=null;window.__fsCalls.push('exit');document.dispatchEvent(new Event('fullscreenchange'));return Promise.resolve();};
   Element.prototype.webkitRequestFullscreen=Element.prototype.requestFullscreen;document.webkitExitFullscreen=document.exitFullscreen;
 });
 if(!live)await c.route(origin+'/**',async route=>{
   const u=new URL(route.request().url());let rel=decodeURIComponent(u.pathname).replace(/^\/informatics\//i,'/Informatics/');
   let local=path.join(root,rel);const learning=/^\/Informatics\/research\/learning\/(?:528-hz\/)?(?:index\.html)?$/.test(rel);
   if(learning&&!u.searchParams.has('embedded'))local=path.join(root,'Informatics/chapters/research.html');
   else if(rel==='/Informatics/research/')local=path.join(root,'Informatics/chapters/research.html');
   else if(rel.endsWith('/'))local=path.join(local,'index.html');
   try{const body=await fs.readFile(local);await route.fulfill({body,contentType:({'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'})[path.extname(local)]||'application/octet-stream'});}catch{await route.fallback();}
 });
 const p=await c.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(origin+'/informatics/research/?collection=sound&chapter=1#topic-ii',{waitUntil:'domcontentloaded'});
 await p.waitForFunction(()=>document.querySelector('#experience')?.dataset.area==='research',{timeout:30000});
 const research=await (await p.locator('#research-frame').elementHandle()).contentFrame();await research.locator('.research-learning-card').waitFor({timeout:30000});
 const marker=await p.evaluate(()=>window.__pageMarker);await p.locator('#fullscreen').click();
 assert.equal(await p.evaluate(()=>document.fullscreenElement?.id),'experience');
 await research.locator('.research-learning-card').click();
 await p.waitForFunction(()=>location.pathname==='/informatics/research/learning/528-hz/');
 let learning=await (await p.locator('#connect-frame').elementHandle()).contentFrame();await learning.locator('#microdroplets').waitFor();
 assert.equal(await p.evaluate(()=>window.__pageMarker),marker);assert.equal(await p.evaluate(()=>document.fullscreenElement?.id),'experience');
 assert.equal(await learning.locator('[data-study]').count(),12);assert(await p.locator('#fullscreen').isVisible());
 await learning.getByRole('link',{name:'Learning',exact:true}).click();await p.waitForFunction(()=>location.pathname==='/informatics/research/learning/');
 learning=await (await p.locator('#connect-frame').elementHandle()).contentFrame();await learning.locator('.module-card').click();await p.waitForFunction(()=>location.pathname==='/informatics/research/learning/528-hz/');
 learning=await (await p.locator('#connect-frame').elementHandle()).contentFrame();assert.equal(await p.evaluate(()=>window.__pageMarker),marker);assert.equal(await p.evaluate(()=>document.fullscreenElement?.id),'experience');
 if(width===1440){await p.goBack({waitUntil:'commit'});await p.waitForFunction(()=>location.pathname==='/informatics/research/learning/');await p.goForward({waitUntil:'commit'});await p.waitForFunction(()=>location.pathname==='/informatics/research/learning/528-hz/');learning=await (await p.locator('#connect-frame').elementHandle()).contentFrame();await learning.locator('#microdroplets').waitFor();assert.equal(await p.evaluate(()=>window.__pageMarker),marker);}
 await p.locator('#fullscreen').click();assert.equal(await p.evaluate(()=>document.fullscreenElement),null);await p.locator('#fullscreen').click();assert.equal(await p.evaluate(()=>document.fullscreenElement?.id),'experience');
 await learning.locator('.micro-screen').scrollIntoViewIfNeeded();await learning.locator('#micro-sound').waitFor({state:'visible',timeout:30000});
 const media=await (await learning.locator('#micro-player').elementHandle()).contentFrame();await media.waitForFunction(()=>document.querySelector('video')?.readyState>=2,null,{timeout:30000});
 assert(await media.locator('video').evaluate(v=>v.paused&&v.muted));
 await learning.locator('#micro-sound').click();await media.waitForFunction(()=>{const v=document.querySelector('video');return v&&!v.paused&&!v.muted&&v.currentTime>.5;},null,{timeout:15000});
 assert.equal(await learning.locator('#micro-volume').count(),0);assert.equal((await learning.locator('#micro-sound').innerText()).trim(),'');assert.equal(await learning.locator('#micro-sound svg').count(),1);
 const audio=await media.locator('video').evaluate(v=>({muted:v.muted,volume:v.volume,decodedAudioBytes:v.webkitAudioDecodedByteCount||0,audioTracks:v.audioTracks?.length||0,currentTime:v.currentTime}));
 assert(audio.decodedAudioBytes>0||audio.audioTracks>0,'Original audio decoded');
 if(width===1440){await media.locator('video').evaluate(v=>v.currentTime=v.duration-.6);await media.waitForFunction(()=>document.querySelector('video').currentTime<3,null,{timeout:7000});assert.equal(await media.locator('video').evaluate(v=>v.muted),false);}
 await learning.locator('#micro-sound').click();await media.waitForFunction(()=>document.querySelector('video').muted);
 await learning.locator('#micro-toggle').click();await media.waitForFunction(()=>document.querySelector('video').paused);
 assert.equal(await learning.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 await p.screenshot({path:path.join(out,`regression-${live?'live':'candidate'}-${width}.png`)});
 await learning.getByRole('link',{name:'Research',exact:true}).click();await p.waitForFunction(()=>location.pathname==='/informatics/research/');assert.equal(await p.evaluate(()=>window.__pageMarker),marker);assert.equal(await p.evaluate(()=>document.fullscreenElement?.id),'experience');
 // Direct links reuse the same shell after a fresh document load.
 await p.goto(origin+'/informatics/research/learning/528-hz/#microdroplets',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>document.querySelector('#experience')?.dataset.area==='document',null,{timeout:30000});
 learning=await (await p.locator('#connect-frame').elementHandle()).contentFrame();await learning.locator('#microdroplets').waitFor();assert(await p.locator('#fullscreen').isVisible());
 assert.equal(await p.locator('link[rel="canonical"]').getAttribute('href'),'https://universalmind.tv/informatics/research/learning/528-hz/');
 assert.deepEqual(errors,[]);results.push({width,passed:true,retainedDocumentAndFullscreenOwner:true,fullscreenControls:'API calls simulated; no native fullscreen invoked',originalAudio:audio});
 for(const page of c.pages())for(const f of page.frames())await f.evaluate(()=>document.querySelectorAll('audio,video').forEach(v=>v.pause())).catch(()=>{});await c.close();
}}finally{await browser.close();await server.close();await fs.writeFile(path.join(out,`regression-${live?'live':'candidate'}-checks.json`),JSON.stringify(results,null,2));}
console.log(JSON.stringify(results));
