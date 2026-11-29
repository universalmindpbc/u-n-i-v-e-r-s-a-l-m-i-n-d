import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
const {PNG}=createRequire(import.meta.url)('/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/lib/utilsBundle.js');
import {chromium,webkit} from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
const root=fileURLToPath(new URL('../../../',import.meta.url)).replace(/\/$/,'');
const output=fileURLToPath(new URL('./',import.meta.url));
const browserName=process.env.QA_BROWSER || 'chromium';
const candidate=process.env.SHEN_LOCAL_CANDIDATE==='1';
const label=process.env.QA_LABEL || ((candidate?'candidate':'staging')+'-'+browserName);
const scenario=process.env.QA_SCENARIO || 'complete-fullscreen';
const resultMode=process.env.QA_RESULT_MODE || 'delayed';
const profile=await fs.mkdtemp('/private/tmp/um-shen-completion-muted-');
const origin='https://universalmind.tv';
const result={label,browserName,scenario,candidate,syntheticFinalResult:true,resultMode,nativeFullscreen:false,errors:[],api:[],navigations:[]};
let context;
try{
 if(browserName==='webkit')context=await webkit.launchPersistentContext(profile,{headless:true,viewport:{width:834,height:1194}});
 else context=await chromium.launchPersistentContext(profile,{headless:true,viewport:{width:1440,height:1000},args:['--mute-audio','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
 if(browserName==='chromium'){
 const lines=execFileSync('ps',['-axo','command'],{encoding:'utf8'}).split('\n').filter(l=>l.includes('--user-data-dir='+profile));
 assert.ok(lines.length&&lines.every(l=>l.includes('--mute-audio')));
 result.mutedProcessConfirmed=true;
 }else result.playback='blocked at media API, audio API and network';
 await context.addInitScript(({scenario,browserName})=>{
   let fullscreen=false;
   const trace=(name,details={})=>{const events=JSON.parse(sessionStorage.getItem('qaTrace')||'[]');events.push({name,at:Date.now(),...details});sessionStorage.setItem('qaTrace',JSON.stringify(events));};
   window.__qaTrace=trace;
   addEventListener('DOMContentLoaded',()=>{
     const reading=document.querySelector('[data-heart-rate-result]');
     if(!reading)return;
     let visible=false;
     new MutationObserver(()=>{
       if(!reading.hidden&&!visible){visible=true;trace('result-visible',{bpm:reading.textContent,record:sessionStorage.getItem('iamCurrentCheckinHeartRateV1')});}
       if(reading.hidden&&visible){visible=false;trace('result-hidden');}
     }).observe(reading,{subtree:true,attributes:true,childList:true,characterData:true});
   });
   const snapshot=()=>({fullscreen,liveTracks:(window.__qaStreams||[]).flatMap(s=>s.getTracks()).filter(t=>t.readyState==='live').length});
   Object.defineProperty(document,'fullscreenElement',{configurable:true,get:()=>fullscreen?document.documentElement:null});
   Element.prototype.requestFullscreen=function(){fullscreen=true;trace('fullscreen-enter');document.dispatchEvent(new Event('fullscreenchange'));return Promise.resolve();};
   Element.prototype.webkitRequestFullscreen=Element.prototype.requestFullscreen;
   HTMLVideoElement.prototype.webkitEnterFullscreen=Element.prototype.requestFullscreen;
   document.exitFullscreen=()=>new Promise(resolve=>{trace('fullscreen-exit-request');setTimeout(()=>{fullscreen=false;trace('fullscreen-exit-finished',snapshot());document.dispatchEvent(new Event('fullscreenchange'));resolve();},400);});
   document.webkitExitFullscreen=document.exitFullscreen;
   if(browserName==='webkit'){
     Object.defineProperty(document,'fullscreenElement',{configurable:true,get:()=>null});
     Object.defineProperty(document,'webkitFullscreenElement',{configurable:true,get:()=>fullscreen?document.documentElement:null});
     document.exitFullscreen=undefined;
     document.webkitExitFullscreen=()=>{trace('fullscreen-exit-request');setTimeout(()=>{fullscreen=false;trace('fullscreen-exit-finished',snapshot());document.dispatchEvent(new Event('webkitfullscreenchange'));},400);};
     HTMLMediaElement.prototype.play=function(){return Promise.resolve();};
     window.AudioContext=undefined;window.webkitAudioContext=undefined;
     navigator.mediaDevices.getUserMedia=async()=>{
       const track={kind:'video',readyState:'live',stop(){this.readyState='ended';}};
       return {getTracks:()=>[track],getVideoTracks:()=>[track],getAudioTracks:()=>[]};
     };
   }
   const gum=navigator.mediaDevices?.getUserMedia?.bind(navigator.mediaDevices);
   if(gum)navigator.mediaDevices.getUserMedia=async constraints=>{
      trace('camera-request');
      if(scenario==='camera-denied')throw new DOMException('QA camera permission denied','NotAllowedError');
      const stream=await gum(constraints);(window.__qaStreams||=[]).push(stream);
      stream.getTracks().forEach(track=>{const stop=track.stop.bind(track);track.stop=()=>{stop();trace('camera-stopped',{state:track.readyState});};});return stream;
   };
   addEventListener('pagehide',()=>trace('pagehide',{path:location.pathname,fullscreen,liveTracks:(window.__qaStreams||[]).flatMap(s=>s.getTracks()).filter(t=>t.readyState==='live').length}));
 },{scenario,browserName});
 await context.route('**/*',async route=>{
   const url=new URL(route.request().url());
   if(process.env.QA_HANDOFF_FAILURE==='1'&&url.pathname.endsWith('/heart-check-handoff.php'))return route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({error:'qa_handoff_unavailable'})});
   if(browserName==='webkit'){
     if(url.pathname==='/vogue/iam/research/deepar-bright-glasses.js')return route.fulfill({contentType:'text/javascript',body:'export async function createDeepARBrightGlasses(){return null;}'});
     if(url.pathname==='/vogue/iam/research/vendor/shenai-sdk/index.mjs')return route.fulfill({contentType:'text/javascript',body:`
       export const InitializationResult={OK:0},MeasurementPreset={QUICK_HR_MODE:10},OnboardingMode={HIDDEN:0},PrecisionMode={STRICT:0},UiVersion={V3:3};
       export default async function(config){config.onWasmLoadingProgress(100);let ready=false;return {
         initialize(token,id,settings,done){window.__qaComplete=()=>{window.__qaTrace('measurement-finished');settings.eventCallback('USER_FLOW_FINISHED');settings.eventCallback('MEASUREMENT_FINISHED');setTimeout(()=>{ready=true;window.__qaTrace('result-ready');},350);};done(0);},
         setMediaStream(){},setMeasurementPreset(){},getMeasurementPreset(){return 10;},
         getMeasurementResults(){return ready?{heart_rate_bpm:74}:null;},
         async deinitialize(){window.__qaTrace('sdk-deinitialize',{ready});await new Promise(resolve=>setTimeout(resolve,200));}
       };}`});
     if(route.request().resourceType()==='media'||/\.(m3u8|mp4|mp3|aac|m4a|wav|ts)(\?|$)|cloudflarestream\.com|radio\.co|somafm\.com/.test(url.href))return route.abort();
   }
   if(url.pathname==='/vogue/iam/research/vendor/shenai-sdk/index.mjs'&&!url.searchParams.has('qaOriginal')){
      const response=await route.fetch();
      return route.fulfill({response,body:`import create from './index.mjs?qaOriginal=1';export * from './index.mjs?qaOriginal=1';
      export default async function(...args){
        const sdk=await create(...args);let settings,synthetic=false,ready=false;
        const initialize=sdk.initialize.bind(sdk),results=sdk.getMeasurementResults.bind(sdk),deinitialize=sdk.deinitialize.bind(sdk);
        sdk.initialize=(token,id,config,callback)=>{settings=config;return initialize(token,id,config,callback);};
        sdk.getMeasurementResults=()=>synthetic?(ready?{heart_rate_bpm:74}:null):results();
        sdk.deinitialize=(...args)=>{window.__qaTrace('sdk-deinitialize',{ready});return deinitialize(...args);};
        window.__qaComplete=()=>{synthetic=true;window.__qaTrace('measurement-finished');settings.eventCallback('MEASUREMENT_FINISHED');settings.eventCallback('USER_FLOW_FINISHED');if((window.__qaResultMode||'${resultMode}')!=='missing')setTimeout(()=>{ready=true;window.__qaTrace('result-ready');},350);};
        return sdk;
      }`});
   }
   if(candidate){
     const files={
       '/vogue/iam/research/shen-heart-rate.js':'i  a m/research/shen-heart-rate.js',
       '/vogue/iam/adaptive-environment-television.js':'i  a m/adaptive-environment-television.js',
       '/vogue/iam/adaptive-environment.js':'i  a m/adaptive-environment.js',
       '/vogue/iam/programme-guide.js':'i  a m/programme-guide.js',
       '/vogue/iam/global-navigation.js':'i  a m/global-navigation.js',
       '/vogue/iam/global-navigation.css':'i  a m/global-navigation.css',
       '/vogue/iam/adaptive-environment-television.css':'i  a m/adaptive-environment-television.css',
       '/vogue/iam/research/heart-check-navigation.js':'i  a m/research/heart-check-navigation.js',
       '/vogue/iam/research/heart-check-context.js':'i  a m/research/heart-check-context.js',
     };
     if(files[url.pathname])return route.fulfill({contentType:url.pathname.endsWith('.css')?'text/css':'text/javascript',body:await fs.readFile(root+'/'+files[url.pathname])});
   }
   return route.continue();
 });
 const page=await context.newPage();page.setDefaultTimeout(20000);
 const phase=name=>{result.phase=name;console.log('QA phase: '+name);};
 phase('portal');
 page.on('pageerror',e=>result.errors.push(e.message));
 page.on('request',r=>{if(r.isNavigationRequest()&&r.frame()===page.mainFrame())result.navigations.push({path:new URL(r.url()).pathname,at:Date.now()});});
 page.on('response',r=>{if(/shen-token|heart-check-handoff|citizen-needs-inference|adaptive-music-video-selection|deepar-license/.test(r.url()))result.api.push({path:new URL(r.url()).pathname,status:r.status()});});
 await page.goto(origin+'/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>!!window.UniversalMindEntry);
 await page.evaluate(()=>window.UniversalMindEntry.openDestination('/iam/check-in/','Check in'));
 const frame=page.frameLocator('.um-experience-frame');
 await page.waitForFunction(()=>{const child=document.querySelector('.um-experience-frame')?.contentWindow;return !!(child?.IAMCheckInPipeline&&child?.HeartCheckNavigation);});
 await frame.locator('[data-iam-start]').click();
 await frame.locator('[data-iam-input]').fill('calm and curious');
 await frame.locator('[data-iam-input]').press('Enter');
 await page.waitForURL('**/heart-check.php?**');
 await page.locator('[data-heart-rate-accept]').waitFor();
 phase('offer');
 assert.equal(await page.evaluate(()=>crossOriginIsolated),true);
 await page.evaluate(()=>sessionStorage.setItem('qaTrace','[]'));
 if(scenario==='skip-fullscreen'){
   await page.evaluate(()=>document.documentElement.requestFullscreen());
   await page.locator('[data-heart-rate-skip]').click();
 }else{
   await page.locator('[data-heart-rate-accept]').click();
   if(scenario==='camera-denied'){
     await page.locator('[data-shen-status] a').waitFor();
     await page.evaluate(()=>document.documentElement.requestFullscreen());
     await page.locator('[data-shen-status] a').click();
   }else{
     await page.locator('[data-shen-stage][data-state="measurement"]').waitFor({timeout:180000});
     phase('sdk-ready');
     result.sdk=await page.locator('[data-shen-stage]').evaluate(el=>({...el.dataset}));
     if(scenario==='complete-fullscreen')await page.locator('[data-heart-check-fullscreen]').click();
     await page.evaluate(()=>window.__qaComplete());
     if(resultMode==='missing') {
       await page.locator('[data-shen-status]').waitFor({state:'visible'});
       assert.ok(page.url().includes('heart-check.php'));
       assert.equal(await page.locator('[data-shen-status] a').count(),2);
       assert.equal(await page.evaluate(()=>sessionStorage.getItem('iamCurrentCheckinHeartRateV1')),null);
       assert.equal(await page.evaluate(()=>(window.__qaStreams||[]).flatMap(s=>s.getTracks()).filter(t=>t.readyState==='live').length),0);
       await page.screenshot({path:output+label+'-missing-result.png'});
       result.recovery=await page.locator('[data-shen-status]').innerText();
       result.missingTrace=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('qaTrace')||'[]'));
       // Retry exercises the actual startup and SDK boundary again before a second completion.
       await Promise.all([page.waitForEvent('load'),page.locator('[data-shen-status] a').first().click()]);
       await page.locator('[data-heart-rate-accept]').click();
       await page.locator('[data-shen-stage][data-state="measurement"]').waitFor({timeout:90000});
       result.retryStarted=true;
       await page.evaluate(()=>{sessionStorage.setItem('qaTrace','[]');window.__qaResultMode='delayed';window.__qaComplete();});
     }
     await page.locator('[data-heart-rate-result]').waitFor({state:'visible'});
     assert.equal(await page.locator('[data-heart-rate-result-value]').innerText(),'74');
     await page.screenshot({path:output+label+'-result.png'});
     await page.waitForTimeout(2400);
     assert.ok(page.url().includes('heart-check.php'),'Result remains on screen for reading');
     assert.equal(await page.locator('[data-heart-rate-result]').isVisible(),true);
   }
 }
 phase('completion-dispatched');
 await page.waitForURL('**/iam/tv/**',{timeout:90000});
 phase('tv');
 await page.waitForFunction(()=>document.body.dataset.adaptiveSelectionState==='ready',{timeout:90000});
 await page.locator('.brand-name').waitFor({state:'visible'});
 await page.locator('[data-adaptive-play]').waitFor({state:'visible'});

 result.tv=await page.evaluate(()=>({url:location.href,state:document.body.dataset.adaptiveSelectionState,source:document.body.dataset.adaptiveSelectionSource,checkin:sessionStorage.getItem('iamLatestCheckinValue'),rendered:[...document.querySelectorAll('.site-shell,.brand-name,[data-adaptive-play]')].map(e=>({tag:e.tagName,rect:{width:e.getBoundingClientRect().width,height:e.getBoundingClientRect().height},visibility:getComputedStyle(e).visibility,opacity:getComputedStyle(e).opacity}))}));
 result.trace=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('qaTrace')||'[]'));
 const screenshot=await page.screenshot({path:output+label+'-'+scenario+'-tv.png'});
 const pixels=PNG.sync.read(screenshot);let nonWhite=0;
 for(let i=0;i<pixels.data.length;i+=4)if(Math.min(pixels.data[i],pixels.data[i+1],pixels.data[i+2])<245)nonWhite++;
 result.tv.nonWhitePixelRatio=nonWhite/(pixels.width*pixels.height);
 assert.ok(result.tv.nonWhitePixelRatio>.1,'TV screenshot contains visible rendered content');
 const departure=result.trace.find(e=>e.name==='pagehide'&&e.path.endsWith('/heart-check.php')) || (browserName==='webkit'&&result.trace.findLast(e=>e.name==='fullscreen-exit-finished'));
 // WebKit may fork session storage before pagehide during a COOP process swap.
 // Its pre-navigation exit observation records the same fullscreen/track state.
 assert.ok(departure,'Scan departure recorded');
 assert.equal(departure.fullscreen,false,'Scan exits fullscreen before the TV navigation');
 assert.equal(departure.liveTracks,0,'Camera is stopped before the TV navigation');
 if(scenario.startsWith('complete')){
   const ready=result.trace.find(e=>e.name==='result-ready');
   const teardown=result.trace.find(e=>e.name==='sdk-deinitialize');
   const visible=result.trace.find(e=>e.name==='result-visible');
   assert.ok(ready&&teardown&&visible,'Result availability, teardown and visible result all observed');
   assert.ok(teardown.at>=ready.at,'SDK remains alive until final result exists');
   assert.equal(JSON.parse(visible.record).heart_rate_bpm,74,'BPM is retained before rendering');
   const exit=result.trace.find(e=>e.name==='fullscreen-exit-request');
   assert.ok((exit?.at||departure.at)-visible.at>=3000,'Full three-second result display before navigation begins');
   assert.equal(result.trace.some(e=>e.name==='result-hidden'),false,'Result remains visible until page departure');
 }
 const tvNavigations=result.navigations.filter(e=>e.path==='/iam/tv/');
 assert.equal(tvNavigations.length,1,'TV loads once without a reload');
 if(scenario!=='complete-windowed'){
   const exit=result.trace.find(e=>e.name==='fullscreen-exit-finished');
   assert.ok(exit,'Completed-scan exit awaited');
   assert.ok(tvNavigations[0].at-exit.at>=450,'Settling interval precedes TV navigation');
 }
 assert.ok(!result.navigations.some(e=>e.path==='/vogue/iam/index.html'),'Canonical TV route avoids a redirect');
 assert.equal(result.errors.length,0);
 assert.ok(result.tv.rendered.every(e=>e.rect.width>0&&e.rect.height>0&&e.visibility==='visible'&&Number(e.opacity)>0));
 for(const endpoint of ['citizen-needs-inference','adaptive-music-video-selection'])assert.equal(result.api.filter(e=>e.path.includes(endpoint)&&e.status===200).length,1);
 if(scenario.startsWith('complete')){
   assert.equal(new URL(result.tv.url).searchParams.get('selection_source'),'heart_check_inference');
   assert.equal(result.api.filter(e=>e.path.includes('heart-check-handoff')&&e.status===(process.env.QA_HANDOFF_FAILURE==='1'?503:202)).length,1);
 }

 phase('technology');
 await fs.writeFile(output+label+'-progress.json',JSON.stringify(result,null,2));
 result.tv.heartRate=await page.evaluate(()=>sessionStorage.getItem('iamCurrentCheckinHeartRateV1'));
 console.log('TV record: '+result.tv.heartRate);
 await fs.writeFile(output+label+'-progress.json',JSON.stringify(result,null,2));
 await page.locator('[data-adaptive-play]').click();
 await page.locator('body.television-room-open').waitFor({state:'attached'});
 phase('room-entered');
 result.programCursor=await page.locator('.adaptive-television-home-program-button').evaluate(e=>getComputedStyle(e).cursor);
 assert.equal(result.programCursor,'pointer');
 await page.mouse.move(30,70);
 await page.locator('.global-nav-trigger').click();
 await page.locator('[data-global-nav]').waitFor({state:'visible'});
 phase('menu-open');
 const secondary=['business-model','traction','impact','check-in','our-team','shop','contact'];
 for(const item of secondary)assert.equal(await page.locator(`[data-nav-item="${item}"]`).isVisible(),false);
 const more=page.locator('[data-nav-more]');
 await more.waitFor({state:'visible'});
 await more.focus();await more.press('Enter');
 await page.waitForFunction(()=>document.querySelector('[data-nav-more]').getAttribute('aria-expanded')==='true',{},{timeout:3000});
 for(const item of secondary)assert.equal(await page.locator(`[data-nav-item="${item}"]`).isVisible(),true);
 await page.screenshot({path:output+label+'-expanded-menu.png'});
 await more.press('Space');
 assert.equal(await more.getAttribute('aria-expanded'),'false');
 for(const item of secondary)assert.equal(await page.locator(`[data-nav-item="${item}"]`).isVisible(),false);
 await page.screenshot({path:output+label+'-compact-menu.png'});
 result.compactMenu={hidden:secondary,keyboardToggle:true};
 await page.locator('[data-nav-item="technology"]').first().click();
 phase('technology-submenu');
 await page.locator('[data-nav-subitem="technology-needs"]').first().click();
 phase('technology-loading');
 await page.locator('[data-global-nav]').waitFor({state:'hidden'});
 const technology=page.frameLocator('[data-television-page-frame]');
 await technology.locator('[data-tensor-open]').first().waitFor({state:'visible'});
 await page.waitForTimeout(1200);
 result.technology=await technology.locator('body').evaluate(()=>({url:location.href,heart:sessionStorage.getItem('iamCurrentCheckinHeartRateV1'),visible:!document.querySelector('[data-checkin-heart-rate]').hidden,checkin:document.querySelector('[data-checkin-value]').textContent}));
 await page.locator('.global-nav-trigger').hover();await page.waitForTimeout(500);
 result.rollover=await page.locator('.global-nav-trigger').evaluate(e=>{const a=e.getBoundingClientRect(),b=e.querySelector('.global-nav-trigger__label').getBoundingClientRect();return {width:a.width,labelX:b.x};});
 assert.ok(result.rollover.width<=90&&result.rollover.labelX<150,'Explore stays beside the flower');
 await page.screenshot({path:output+label+'-technology.png'});
 await technology.locator('[data-tensor-open]').first().click();
 await page.waitForTimeout(1000);
 result.framework={url:page.url(),frames:page.frames().map(f=>f.url()),body:await page.locator('body').getAttribute('class')};
 await page.screenshot({path:output+label+'-framework.png'});
 assert.equal(result.technology.visible,true,'Completed scan BPM is visible in Technology');
 assert.equal(await technology.locator('[data-checkin-heart-rate]').innerText(),'Heart Rate · 74 BPM');
 await technology.locator('.radar-frame.is-kernel-open').waitFor({timeout:3000});

 await technology.locator('[data-tensor-close]').first().click();
 await technology.locator('.radar-frame.is-kernel-open').waitFor({state:'detached'});
 assert.ok(page.url().includes('/iam/technology/'),'Framework closes back to Technology');
 phase('program');
 await page.locator('.global-nav-trigger').click();
 await page.locator('[data-nav-item="program"]').click();
 await page.locator('[data-global-nav]').waitFor({state:'hidden'});
 const program=page.frameLocator('[data-television-page-frame]');
 await program.locator('button[data-program-mode="videos"]').click();
 await program.locator('.program-channel-card[data-room="safety-cushion"]').click();
 result.program={channel:await program.locator('.program-channel-card[data-room="safety-cushion"]').getAttribute('data-channel-id'),beforeNavigations:result.navigations.length};
 if(browserName==='webkit')await page.evaluate(()=>{window.IAMMusicChannels.joinBroadcast=async channelId=>{window.__qaJoinedChannel=channelId;return true;};});
 await program.locator('[data-enter-live]').click();
 await page.waitForFunction(()=>!document.body.classList.contains('television-page-view-open'),{},{timeout:120000});
 result.program.after=await page.evaluate(()=>({url:location.href,roomOpen:document.body.classList.contains('television-room-open'),joined:window.__qaJoinedChannel,state:window.IAMMusicChannels.getState(),heart:sessionStorage.getItem('iamCurrentCheckinHeartRateV1'),checkin:sessionStorage.getItem('iamLatestCheckinValue')}));
 assert.equal(result.navigations.length,result.program.beforeNavigations,'Enter live keeps the current top-level document');
 assert.equal(new URL(result.program.after.url).pathname,'/iam/tv/');
 assert.equal(result.program.after.roomOpen,true);
 assert.equal(result.program.after.checkin,result.tv.checkin);
 if(browserName==='webkit')assert.equal(result.program.after.joined,result.program.channel);
 else assert.equal(result.program.after.state.broadcast.channelId,result.program.channel);
 assert.equal(result.program.after.heart,result.tv.heartRate);
 await page.screenshot({path:output+label+'-program-return.png'});
 assert.deepEqual(result.errors,[]);
 result.passed=true;
}catch(error){result.failure=error.stack;console.log(error.stack);process.exitCode=1;if(context?.pages().length)await context.pages().at(-1).screenshot({path:output+label+'-failure.png'}).catch(()=>{});}
finally{
 await fs.writeFile(output+label+'-'+scenario+'.json',JSON.stringify(result,null,2)+'\n');
 if(context){for(const page of context.pages())for(const frame of page.frames())await Promise.race([frame.evaluate(()=>{document.querySelectorAll('video,audio').forEach(m=>m.pause());window.__qaStreams?.forEach(s=>s.getTracks().forEach(t=>t.stop()));}).catch(()=>{}),new Promise(r=>setTimeout(r,1000))]);await context.close();}
 await fs.rm(profile,{recursive:true,force:true});
 await fs.writeFile(output+label+'-'+scenario+'.json',JSON.stringify(result,null,2)+'\n');
 console.log(JSON.stringify({label,scenario,browserName,passed:result.passed,failure:result.failure,tv:result.tv,trace:result.trace,api:result.api},null,2));
}
