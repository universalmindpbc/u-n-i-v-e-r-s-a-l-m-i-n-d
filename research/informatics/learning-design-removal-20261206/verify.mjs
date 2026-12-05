import {chromium} from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
const out=import.meta.dirname,results=[],origin='https://staging.universalmind.tv';
const server=await chromium.launchServer({headless:true,args:['--mute-audio','--autoplay-policy=user-gesture-required']});assert(server.process().spawnargs.includes('--mute-audio'));const browser=await chromium.connect(server.wsEndpoint());
try{for(const width of [1440,390,320]){
 const context=await browser.newContext({viewport:{width,height:1000},reducedMotion:'reduce'});
 await context.addInitScript(()=>{Element.prototype.requestFullscreen=()=>Promise.reject(new Error('Native fullscreen prohibited'));});
 const p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 try{
  await p.goto(origin+'/informatics/research/learning/brain-entrainment/',{waitUntil:'domcontentloaded'});await p.locator('#connect-frame').waitFor();const frame=await(await p.locator('#connect-frame').elementHandle()).contentFrame();await frame.locator('#schumann').waitFor();
  assert(!/Harden|Sounds? of Wonder|Solfeggio Matrix|Where 7\.38 Hz fits/i.test(await frame.locator('body').textContent()));
  assert.equal(await frame.locator('.study-card').count(),12);assert.equal(await frame.locator('#eeg-result h3').innerText(),'Similar alpha responses.');
  assert.equal(await frame.locator('#magnetic').evaluate(n=>n.previousElementSibling.id),'schumann');
  for(const theme of ['white','black','video']){
   await frame.locator(`button[data-reading-background=${theme}]`).click();
   await frame.locator('#magnetic').evaluate(n=>window.scrollTo({top:n.getBoundingClientRect().top+scrollY-250,behavior:'instant'}));
   assert.equal(await frame.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
   if(theme==='white')await p.screenshot({path:path.join(out,`live-${width}.png`)});
  }
  assert.deepEqual(errors,[]);results.push({width,removedBoxAbsent:true,referencesAbsent:true,neighbouringSectionsIntact:true,threeBackgrounds:true,noOverflow:true,errors});
 }finally{for(const page of context.pages())for(const f of page.frames())await f.evaluate(()=>document.querySelectorAll('audio,video').forEach(v=>v.pause())).catch(()=>{});await context.close();}
 console.log('PASS',width);
}}finally{await browser.close();await server.close();await fs.writeFile(path.join(out,'live-browser.json'),JSON.stringify({processMuted:true,nativeFullscreen:false,results},null,2));}
