import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
const {PNG}=createRequire(import.meta.url)('/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/lib/utilsBundle.js');
import {chromium,webkit} from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
const root=fileURLToPath(new URL('../../../',import.meta.url)).replace(/\/$/,'');
const output=root+'/research/qa/shen-result-rollover-20261129/';
const browserName=process.env.QA_BROWSER || 'chromium';
const candidate=process.env.SHEN_LOCAL_CANDIDATE==='1';
const label=process.env.QA_LABEL || ((candidate?'candidate':'staging')+'-'+browserName);
const scenario=process.env.QA_SCENARIO || 'complete-fullscreen';
const resultMode=process.env.QA_RESULT_MODE || 'delayed';
const profile=await fs.mkdtemp('/private/tmp/um-shen-completion-muted-');
const origin='https://staging.universalmind.tv';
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
   if(url.pathname.endsWith('/shen-token.php'))return route.fulfill({status:429,contentType:'application/json',body:JSON.stringify({error:'Please wait before starting another heart-rate check.'})});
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
 await page.locator('[data-heart-rate-accept]').click();
 await page.locator('[data-shen-status]').waitFor({state:'visible',timeout:90000});
 result.recovery=await page.locator('[data-shen-status]').innerText();
 assert.ok(result.recovery.includes('Please wait before starting another heart-rate check.'));
 assert.equal(await page.evaluate(()=>(window.__qaStreams||[]).flatMap(s=>s.getTracks()).filter(t=>t.readyState==='live').length),0);
 assert.deepEqual(result.errors,[],'No unhandled token rejection during SDK startup');
 await page.locator('[data-shen-status] a').click();
 await page.waitForURL('**/iam/tv/**');
 await page.waitForFunction(()=>document.body.dataset.adaptiveSelectionState==='ready',{},{timeout:90000});
 await page.locator('[data-adaptive-play]').waitFor({state:'visible'});
 assert.equal(await page.evaluate(()=>sessionStorage.getItem('iamCurrentCheckinHeartRateV1')),null);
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
