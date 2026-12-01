import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {chromium} from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
const root=path.resolve(import.meta.dirname,'..');
const out=path.join(root,'research/qa/comedy-fullscreen-production-20261202');fs.mkdirSync(out,{recursive:true});
const base='https://universalmind.tv/vogue/iam/';
const results={checkedAt:new Date().toISOString(),sourceCommit:execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(),nativeFullscreenInvoked:false,microphoneUsed:false,parity:[],errors:[]};
const server=await chromium.launchServer({executablePath:'/Users/benkorbel/Library/Caches/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-mac-arm64/chrome-headless-shell',headless:true,args:['--mute-audio','--autoplay-policy=no-user-gesture-required']});
const proc=server.process();
assert.ok(proc.spawnargs.includes('--mute-audio'));
assert.match(execFileSync('ps',['-p',String(proc.pid),'-o','args='],{encoding:'utf8'}),/--mute-audio/);
results.processAudioDisabled=true;
const browser=await chromium.connect(server.wsEndpoint());
const context=await browser.newContext({viewport:{width:1440,height:1000}});
await context.addInitScript(()=>{
 window.__fullscreenCalls=[];
 for(const name of ['requestFullscreen','webkitRequestFullscreen']) Element.prototype[name]=function(){window.__fullscreenCalls.push(this.className||this.tagName);return Promise.resolve();};
 HTMLVideoElement.prototype.webkitEnterFullscreen=function(){window.__fullscreenCalls.push('video');};
 if(navigator.mediaDevices)navigator.mediaDevices.getUserMedia=async()=>{throw Error('QA blocks camera and microphone');};
});
const close=async page=>{await page.evaluate(()=>{window.IAMRealtimeVoice?.end?.();document.querySelector('[data-voice-end]')?.click();document.querySelectorAll('video,audio').forEach(v=>v.pause());}).catch(()=>{});await page.close();};
try {
 for(const file of fs.readFileSync(path.join(root,'tools/iam-navigation-release-files.txt'),'utf8').trim().split('\n')){
  const sourceHash=crypto.createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex').slice(0,12);
  const url=(file.startsWith('i  a m/')?base+file.slice(7):'https://universalmind.tv/'+file)+'?v=qa-'+sourceHash;
  const response=await context.request.get(url);assert.equal(response.status(),200,url);
  const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
  const resolved = new URL(response.url()).pathname;
  const expectedFile = resolved === "/iam/tv/" ? "iam/tv/index.html" : resolved === "/iam/program/" ? "iam/program/index.html" : file;
  assert.equal(hash(await response.body()),hash(fs.readFileSync(path.join(root,expectedFile))),file);
  results.parity.push({requested:file,verified:expectedFile});
 }
 console.log('HTTP parity passed for all deployed files.');
 const guide=await context.newPage();
 await guide.goto(base+'program.html?mode=comedy',{waitUntil:'domcontentloaded'});
 await guide.waitForFunction(()=>document.body.dataset.programGuideState==='ready');
 assert.equal(await guide.evaluate(()=>window.IAMProgrammeGuide.getState().activeMode),'comedy');
 await guide.waitForFunction(()=>document.body.innerText.includes('The Midnight Gospel'));
 await guide.waitForFunction(()=>Array.from(document.querySelectorAll('[data-program-channel-rail] img')).every(i=>i.complete&&i.naturalWidth>0));
 results.guide=await guide.evaluate(()=>({state:window.IAMProgrammeGuide.getState(),thumbnails:Array.from(document.querySelectorAll('[data-program-channel-rail] img')).map(i=>({src:i.currentSrc,width:i.naturalWidth}))}));
 assert.ok(results.guide.thumbnails.length);
 await guide.locator('[data-program-panel]').evaluate(el=>el.scrollIntoView({block:'start'}));
 await guide.screenshot({path:path.join(out,'comedy-programme-desktop.png')});await close(guide);
 console.log('Comedy guide and thumbnails passed.');
 const page=await context.newPage();
 page.on('pageerror',e=>results.errors.push(String(e.message)));
 await page.goto(base+'index.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.IAMComedyChannel&&window.IAMProgrammeCatalogue?.comedyBroadcastSlots?.length===38);
 results.slots=await page.evaluate(()=>window.IAMProgrammeCatalogue.comedyBroadcastSlots.map(x=>({id:x.id,seconds:x.durationSeconds})));
 await page.evaluate(async()=>{
  const c=window.IAMProgrammeCatalogue;const t=performance.now();
  window.IAMBroadcastClock.nowMs=()=>Date.parse(c.comedyEpochUtc)+(c.comedyBroadcastSlots[0].durationSeconds-15)*1000+performance.now()-t;
  await window.IAMComedyChannel.joinBroadcast();
 });
 await page.waitForFunction(()=>document.querySelector('[data-comedy-video]').readyState>=2&&document.body.dataset.comedyProgramme==='comedy-big-lez-show-1',{},{timeout:45000});
 results.beforeTrailer=await page.evaluate(()=>({id:document.body.dataset.comedyProgramme,time:document.querySelector('[data-comedy-video]').currentTime}));
 await page.waitForFunction(()=>document.body.dataset.comedyProgramme?.includes('midnight-gospel')&&document.querySelector('[data-comedy-video]').dataset.streamUid==='34acf7465e8ca30e8d7e2e4d39ca9f67'&&document.querySelector('[data-comedy-video]').readyState>=2&&Math.abs(document.querySelector('[data-comedy-video]').duration-144.34)<1,{},{timeout:45000});
 const firstTime=await page.locator('[data-comedy-video]').evaluate(v=>v.currentTime);
 await page.waitForFunction(t=>document.querySelector('[data-comedy-video]').currentTime>t+2,firstTime,{timeout:20000});
 results.trailer=await page.evaluate(()=>({id:document.body.dataset.comedyProgramme,title:document.body.dataset.comedyProgrammeTitle,file:document.body.dataset.comedyStreamFile,currentTime:document.querySelector('[data-comedy-video]').currentTime,readyState:document.querySelector('[data-comedy-video]').readyState,videoWidth:document.querySelector('[data-comedy-video]').videoWidth,streamUid:document.querySelector('[data-comedy-video]').dataset.streamUid,duration:document.querySelector('[data-comedy-video]').duration}));
 assert.equal(results.trailer.file,'The Midnight Gospel _ Official Trailer _ Netflix.mp4');assert.ok(results.trailer.videoWidth>0);
 await page.screenshot({path:path.join(out,'midnight-gospel-playback.png')});
 await page.evaluate(()=>{const c=window.IAMProgrammeCatalogue;const t=performance.now();window.IAMBroadcastClock.nowMs=()=>Date.parse(c.comedyEpochUtc)+(c.comedyBroadcastSlots[0].durationSeconds+144.34-8)*1000+performance.now()-t;});
 await page.waitForFunction(()=>document.body.dataset.comedyProgramme==='comedy-big-lez-show-2'&&document.querySelector('[data-comedy-video]').readyState>=2&&Math.abs(document.querySelector('[data-comedy-video]').duration-2969.65)<1,{},{timeout:45000});
 results.afterTrailer=await page.evaluate(()=>({id:document.body.dataset.comedyProgramme,file:document.body.dataset.comedyStreamFile,time:document.querySelector('[data-comedy-video]').currentTime}));
 await close(page);console.log('Live show → trailer → next show playback passed.');
 const mobile=await context.newPage();await mobile.setViewportSize({width:390,height:844});
 await mobile.goto(base+'program.html?mode=comedy',{waitUntil:'domcontentloaded'});await mobile.waitForFunction(()=>document.body.dataset.programGuideState==='ready');
 results.mobile=await mobile.evaluate(()=>({mode:window.IAMProgrammeGuide.getState().activeMode,overflow:document.documentElement.scrollWidth-innerWidth}));
 assert.equal(results.mobile.mode,'comedy');assert.ok(results.mobile.overflow<=1);
 await mobile.locator('[data-program-panel]').evaluate(el=>el.scrollIntoView({block:'start'}));
 await mobile.screenshot({path:path.join(out,'comedy-programme-mobile.png')});await close(mobile);
 const voice=await context.newPage();const statuses=[];
 // Enable the existing microphone-free QA control in this browser only.
 // The production endpoint selection and server code remain unchanged.
 await voice.route('**/realtime-voice-assistant.js*',async route=>{
   const response=await route.fetch();let body=await response.text();
   const gate='window.location.hostname === "staging.universalmind.tv" && params.get("qa") === "realtime-voice"';
   assert.equal(body.split(gate).length,2);
   body=body.replace(gate,'params.get("qa") === "realtime-voice"');
   await route.fulfill({response,body});
 });
 voice.on('response',r=>{if(r.url().includes('/realtime-client-secret')||r.url().startsWith('https://api.openai.com/'))statuses.push({url:r.url().split('?')[0],status:r.status()});});
 await voice.goto(base+'index.html?qa=realtime-voice&voice_test=comedy-programming',{waitUntil:'domcontentloaded'});
 await voice.waitForSelector('[data-voice-qa]',{state:'attached'});
 await voice.evaluate(()=>window.IAMTelevisionRoom.preparePresentationEntry());
 await voice.locator('[data-voice-qa]').evaluate(button=>button.click());console.log('Universal One production QA requested without microphone.');
 await voice.waitForFunction(()=>document.querySelector('[data-voice-status]')?.textContent==='Staging voice check complete',{},{timeout:240000});
 const transcript=await voice.locator('[data-voice-transcript]').innerText();
 assert.match(transcript,/Midnight Gospel/i);assert.match(transcript,/trailer/i);assert.match(transcript,/between|after each|every.*video/i);assert.match(transcript,/Pendleton Ward/i);assert.match(transcript,/Duncan Trussell/i);
 assert.ok(statuses.some(s=>s.url==='https://iam-citizen-needs-inference.universalmind.workers.dev/realtime-client-secret'&&s.status===200));
 results.voice={qaControlEnabledOnlyInBrowser:true,statuses,transcript,status:await voice.locator('[data-voice-status]').textContent()};
 assert.ok(statuses.some(s=>s.url.includes('/realtime-client-secret')&&s.status===200));
 assert.ok(statuses.some(s=>s.url.startsWith('https://api.openai.com/')&&s.status>=200&&s.status<300));
 await voice.locator('[data-voice-captions]').evaluate(button=>button.click());
 await voice.locator('[data-voice-transcript]').waitFor({state:'visible'});
 results.voice.visibleInInterface=true;
 await voice.screenshot({path:path.join(out,'universal-one-comedy-response.png')});await close(voice);
 results.passed=true;console.log('Universal One live request, OpenAI response and interface transcript passed.');
} finally {
 for(const page of context.pages())await close(page);
 await context.close();await browser.close();await server.close();
 fs.writeFileSync(path.join(out,'browser-results.json'),JSON.stringify(results,null,2)+'\n');
}
