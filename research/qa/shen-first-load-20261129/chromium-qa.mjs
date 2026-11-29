import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import fs from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {chromium} from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
const root=fileURLToPath(new URL('../../../',import.meta.url)).replace(/\/$/,'');
const origin='https://staging.universalmind.tv';
const mode='after';
const candidate=process.env.SHEN_LOCAL_CANDIDATE==='1';
const profile=await fs.mkdtemp('/private/tmp/um-shen-muted-');
let context;
const result={mode, candidate, errors:[], api:[]};
try {
 context=await chromium.launchPersistentContext(profile,{headless:true,viewport:{width:1440,height:1000},args:['--mute-audio','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
 const processLines=execFileSync('ps',['-axo','command'],{encoding:'utf8'}).split('\n').filter(l=>l.includes('--user-data-dir='+profile));
 assert.ok(processLines.length>0&&processLines.every(l=>l.includes('--mute-audio')));
 result.mutedProcessConfirmed=true;
 await context.addInitScript(()=>{
  // Model asynchronous fullscreen exit without invoking native fullscreen.
  let fullscreen=false;
  Object.defineProperty(document,'fullscreenElement',{configurable:true,get:()=>fullscreen?document.documentElement:null});
  Element.prototype.requestFullscreen=function(){window.__fullscreenRequests=(window.__fullscreenRequests||0)+1;fullscreen=true;document.dispatchEvent(new Event('fullscreenchange'));return Promise.resolve();};
  Element.prototype.webkitRequestFullscreen=Element.prototype.requestFullscreen;
  document.exitFullscreen=()=>new Promise(resolve=>{
    sessionStorage.setItem('qaExitRequested',String(Date.now()));
    setTimeout(()=>{fullscreen=false;sessionStorage.setItem('qaExitFinished',String(Date.now()));document.dispatchEvent(new Event('fullscreenchange'));resolve();},350);
  });
  document.webkitExitFullscreen=document.exitFullscreen;
  const gum=navigator.mediaDevices?.getUserMedia?.bind(navigator.mediaDevices);
  if(gum)navigator.mediaDevices.getUserMedia=async constraints=>{window.__cameraRequests=(window.__cameraRequests||0)+1;const stream=await gum(constraints);(window.__qaStreams||=[]).push(stream);return stream;};
 });
 if(candidate)await context.route('**/*',async route=>{
   const url=new URL(route.request().url());
   const files={
     '/iam/check-in/':'iam/check-in/index.html',
     '/vogue/iam/vogue-self-report.html':'i  a m/vogue-self-report.html',
     '/vogue/iam/globe.js':'i  a m/globe.js',
     '/vogue/iam/research/heart-check-navigation.js':'i  a m/research/heart-check-navigation.js',
     '/vogue/iam/research/heart-check-context.js':'i  a m/research/heart-check-context.js',
   };
   if(files[url.pathname])return route.fulfill({status:200,contentType:url.pathname.endsWith('.js')?'text/javascript':'text/html',body:await fs.readFile(root+'/'+files[url.pathname])});
   if(url.pathname==='/vogue/iam/heart-check.php'){
     const response=await route.fetch();let body=await response.text();
     body=body.replace('<script src="research/heart-check-context.js','<script src="research/heart-check-navigation.js"></script><script src="research/heart-check-context.js');
     return route.fulfill({response,body});
   }
   return route.continue();
 });
 const page=await context.newPage();
 const scanRequests=[];
 page.on('request',request=>{if(request.isNavigationRequest()&&new URL(request.url()).pathname.endsWith('/heart-check.php'))scanRequests.push({mainFrame:request.frame()===page.mainFrame(),at:Date.now()});});
 page.on('pageerror',e=>result.errors.push(e.message.slice(0,400)));
 page.on('response',r=>{if(/shen-token|citizen-needs-inference|adaptive-music-video-selection|deepar-license/.test(r.url()))result.api.push({path:new URL(r.url()).pathname,status:r.status()});});
 page.setDefaultTimeout(60000);
 await page.goto(origin+'/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>!!window.UniversalMindEntry);
 if(mode==='before'){
  await page.evaluate(()=>window.UniversalMindEntry.openDestination('/vogue/iam/research.php?offer=heart-rate&selection_source=checkin','Heart Check'));
  const frame=page.frameLocator('.um-experience-frame');
  await frame.locator('[data-heart-rate-accept]').waitFor();
  result.embedded=await frame.locator('body').evaluate(()=>({isolated:window.crossOriginIsolated,sharedArrayBuffer:typeof SharedArrayBuffer,topLevel:top===window}));
  assert.equal(result.embedded.isolated,false);
  await page.goto(origin+'/vogue/iam/research.php?offer=heart-rate&selection_source=checkin',{waitUntil:'domcontentloaded'});
  result.direct=await page.evaluate(()=>({isolated:crossOriginIsolated,sharedArrayBuffer:typeof SharedArrayBuffer,topLevel:top===window}));
  assert.equal(result.direct.isolated,true);
 }else{
  // Exercise the real entry-shell and check-in form; password state is irrelevant to isolation.
  await page.evaluate(()=>{
    window.UniversalMindEntry.openDestination('/iam/check-in/','Check in');
  });
  const frame=page.frameLocator('.um-experience-frame');
  await frame.locator('[data-iam-start]').click();
  await frame.locator('[data-iam-input]').fill('calm and curious');
  await frame.locator('[data-iam-input]').press('Enter');
  await page.waitForURL('**/heart-check.php?**');
  await page.locator('[data-heart-rate-accept]').waitFor();
  result.cold=await page.evaluate(()=>({url:location.href,isolated:crossOriginIsolated,sharedArrayBuffer:typeof SharedArrayBuffer,topLevel:top===window,frames:document.querySelectorAll('iframe').length,pendingCheckIn:sessionStorage.getItem('iamLatestCheckinValue')}));
  assert.equal(result.cold.isolated,true);assert.equal(result.cold.topLevel,true);
  result.navigation=await page.evaluate(()=>({exitRequested:Number(sessionStorage.getItem('qaExitRequested')),exitFinished:Number(sessionStorage.getItem('qaExitFinished')),cameraRequests:window.__cameraRequests||0}));
  result.navigation.scanRequests=scanRequests.slice();
  assert.equal(scanRequests.length,1,'Scan loads once, directly in the top-level page');
  assert.equal(scanRequests[0].mainFrame,true);
  assert.ok(result.navigation.exitFinished>result.navigation.exitRequested);
  assert.ok(scanRequests[0].at-result.navigation.exitFinished>=450,'Fullscreen finishes before the isolation navigation');
  assert.equal(result.navigation.cameraRequests,0,'Camera starts only after the scan action');
  await page.locator('[data-heart-rate-accept]').click();
  await page.locator('[data-shen-stage][data-state="measurement"]').waitFor({state:'visible',timeout:180000});
  result.scan=await page.evaluate(()=>({stage:{...document.querySelector('[data-shen-stage]').dataset},cameraRequests:window.__cameraRequests,fullscreenButton:!document.querySelector('[data-heart-check-fullscreen]').hidden,fullscreenRequests:window.__fullscreenRequests||0}));
  assert.equal(result.scan.stage.shenMeasurementPreset,'quick-hr-mode');
  assert.equal(result.scan.fullscreenButton,true);
  assert.equal(result.scan.fullscreenRequests,0);
  await page.locator('[data-heart-check-fullscreen]').click();
  assert.equal(await page.evaluate(()=>window.__fullscreenRequests),1);
  await page.screenshot({path:root+'/research/qa/shen-first-load-20261129/scan-desktop.png'});
  await page.evaluate(()=>{document.querySelectorAll('video,audio').forEach(m=>m.pause());window.__qaStreams?.forEach(s=>s.getTracks().forEach(t=>t.stop()));});
  await page.goto(origin+'/vogue/iam/heart-check.php?offer=heart-rate&selection_source=checkin',{waitUntil:'domcontentloaded'});
  result.repeat=await page.evaluate(()=>({isolated:crossOriginIsolated,topLevel:top===window}));
  await page.locator('[data-heart-rate-skip]').click();
  await page.waitForURL('**/iam/tv/**');
  await page.waitForFunction(()=>document.documentElement.dataset.adaptiveSelectionSource||document.body.dataset.adaptiveSelectionSource,{timeout:90000}).catch(()=>{});
  result.tv=await page.evaluate(()=>({url:location.href,html:{...document.documentElement.dataset},body:{...document.body.dataset},status:document.querySelector('[data-iam-display]')?.textContent}));
  assert.equal(result.tv.body.adaptiveSelectionSource,'checkin');
  assert.equal(result.tv.body.adaptiveSelectionState,'ready');
  assert.equal(result.errors.length,0);
  for(const endpoint of ['shen-token','deepar-license','citizen-needs-inference','adaptive-music-video-selection'])assert.ok(result.api.some(r=>r.path.includes(endpoint)&&r.status===200));
 }
 await fs.writeFile(root+'/research/qa/shen-first-load-20261129/'+(candidate?'candidate':'staging')+'.json',JSON.stringify(result,null,2)+'\n');
 console.log(JSON.stringify(result,null,2));
} catch(error){result.failure=error.stack;await fs.writeFile(root+'/research/qa/shen-first-load-20261129/'+(candidate?'candidate':'staging')+'.json',JSON.stringify(result,null,2)+'\n');console.error(error);process.exitCode=1;}
finally{if(context){for(const page of context.pages()){for(const frame of page.frames()){await frame.evaluate(()=>{document.querySelectorAll('video,audio').forEach(m=>m.pause());window.__qaStreams?.forEach(s=>s.getTracks().forEach(t=>t.stop()));}).catch(()=>{});}}await context.close();}await fs.rm(profile,{recursive:true,force:true});}
