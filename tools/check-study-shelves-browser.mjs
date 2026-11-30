import {chromium} from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import fs from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
const out=new URL('../research/qa/study-handoff-20261201',import.meta.url).pathname;
const label='desktop-pointer';
import assert from 'node:assert/strict';
const mode=process.argv[2]||'proof',origin='https://staging.universalmind.tv';
// This task tests the user-selected study film, not the random Music Television entry.
const browser=await chromium.launch({headless:true,executablePath:'/Users/benkorbel/Library/Caches/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-mac-arm64/chrome-headless-shell',args:['--mute-audio','--disable-dev-shm-usage','--um-study-handoff-qa']});
const processLines=execFileSync('/bin/ps',['-axo','pid=,command='],{encoding:'utf8'}).split('\n').filter(line=>line.includes('--um-study-handoff-qa')&&line.includes('chrome-headless-shell --'));assert.ok(processLines.length>0&&processLines.every(line=>line.includes('--mute-audio')));console.log('Dedicated Chromium process audio disabled');
const ordinary=mode==='ordinary',api=ordinary?'api/study.php':'api/study-ending-test.php';
const report={mode:'app-return',url:origin+'/vogue/iam/index.html?study_return=wallet',checks:[],errors:[],endedRequests:0,ordinaryRequests:0};
const record=(text,details)=>{report.checks.push({text,...details});console.log(text,details?JSON.stringify(details):'');};
let page;
try {
 page=await browser.newPage({viewport:process.env.QA_MOBILE==='1'?{width:390,height:844}:{width:1440,height:900},isMobile:process.env.QA_MOBILE==='1',hasTouch:process.env.QA_MOBILE==='1'});
 page.on('pageerror',e=>report.errors.push(e.message));
 page.on('response',async response=>{if(/\/api\/study(?:-ending-test)?\.php$/.test(response.url())){try{const body=await response.json();console.log('API',response.request().method(),response.url().split('/').at(-1),JSON.stringify({status:response.status(),ending:body.ending_test,id:body.participant?.id,sessions:body.participant?.sessions?.map(s=>({state:s.state})),stream:body.config?.stream_uid,error:body.error}));}catch{}}});
 await page.addInitScript(()=>{
  window.__qa={camera:0,fullscreen:0,exitFullscreen:0,messages:[]};window.addEventListener('message',e=>{if(e.data?.type?.startsWith('study-'))window.__qa.messages.push({type:e.data.type,message:e.data.message});});
  if(navigator.mediaDevices)navigator.mediaDevices.getUserMedia=async()=>{window.__qa.camera++;throw new Error('Camera disabled in automated QA');};
  Element.prototype.requestFullscreen=async()=>{window.__qa.fullscreen++;};
  Element.prototype.webkitRequestFullscreen=Element.prototype.requestFullscreen;HTMLVideoElement.prototype.webkitEnterFullscreen=Element.prototype.requestFullscreen;
  Document.prototype.exitFullscreen=async()=>{window.__qa.exitFullscreen++;};
 });
 await page.route('**/'+api,async route=>{
  let body;try{body=route.request().postDataJSON();}catch{}
  if(body?.action==='exposure.tick'){
   if(body.ended){
    report.endedRequests++;
    if(mode==='retry'&&report.endedRequests===1){await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({ok:true,state:'experience',exposure_seconds:0})});return;}
    if(mode==='retry'&&report.endedRequests===2){await route.fetch();await route.abort('failed');return;}
   }else report.ordinaryRequests++;
   if(mode==='retry'&&report.ordinaryRequests===1&&!body.ended){const response=await route.fetch();await new Promise(r=>setTimeout(r,3500));await route.fulfill({response});return;}
  }
  await route.continue();
 });
 await page.goto(origin+'/vogue/iam/index.html?study_return=wallet',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>document.body.dataset.adaptiveSelectionSource==='no_checkin_random'&&document.querySelector('[data-reaction-wallet-trigger]')?.getAttribute('aria-expanded')==='true');
 await page.waitForTimeout(2800);
  await page.locator('[data-program-open]').first().click();
  await page.locator('[data-program-panel][aria-hidden="false"]').waitFor();
  await page.waitForTimeout(1500);
  await page.waitForFunction(()=>document.querySelectorAll('[data-program-channel-rail] img').length>=5);
  async function images(selector){
    await page.waitForFunction(selector=>{const imgs=[...document.querySelectorAll(selector)];return imgs.length>0&&imgs.every(i=>i.complete&&i.naturalWidth>0);},selector,{timeout:45000});
    return page.locator(selector).evaluateAll(nodes=>nodes.map(n=>({src:n.currentSrc,width:n.naturalWidth})));
  }
  record('Program thumbnails decoded on app-return entry',{images:await images('[data-program-channel-rail] img')});
  await page.screenshot({path:out+'/'+label+'-program.png'});
  await page.locator('[data-enter-live]').click();
  await page.waitForFunction(()=>document.body.dataset.broadcastTrackId&&[...document.querySelectorAll('video[data-music-track-id]')].some(v=>!v.paused&&v.currentTime>0));
  const tvURL=page.url();
  await page.waitForTimeout(1600);
  await page.locator('[data-reaction-wallet-trigger]').press('Enter');
  await page.locator('[data-sex-ed-link]').click();
  await page.locator('[data-sex-ed-shelf][aria-hidden="false"]').waitFor();
  record('All Sex-ed thumbnails decoded',{images:await images('[data-sex-ed-shelf] img')});
  await page.waitForTimeout(1200);
  assert.equal(await page.locator('[data-sex-ed-shelf]').getAttribute('aria-hidden'),'false');
  await page.screenshot({path:out+'/'+label+'-sex-ed.png'});
  await page.locator('[data-sex-ed-shelf-close]').last().click();
  await page.locator('[data-wallet-category="video"]').click();
  await page.locator('[data-video-mode="fashion"]').click();
  await page.locator('[data-fashion-shelf][aria-hidden="false"]').waitFor();
  record('All Fashion thumbnails decoded',{images:await images('[data-fashion-shelf] img')});
  await page.waitForTimeout(1200);
  await page.screenshot({path:out+'/'+label+'-fashion.png'});
  await page.locator('[data-fashion-shelf-close]').last().click();
  await page.locator('[data-wallet-panel][aria-hidden="false"] [data-wallet-home]').first().click();
  for(let n=0;n<3;n++){
   await page.locator('[data-reaction-wallet-trigger]').press('Enter');
   await page.waitForTimeout(1600);
   await page.locator('[data-wallet-category="video"]').click();
   await page.locator('[data-wallet-panel][aria-hidden="false"] [data-wallet-home]').first().click();
   assert.equal(await page.locator('#study-app, .study-exposure').count(),0);
   assert.ok(!page.url().includes('study'));
  }
  record('Repeated wallet flower and wallet-home actions remain in TV',{url:page.url(),initialTV:tvURL});
  await page.screenshot({path:out+'/'+label+'-wallet-tv.png'});
  report.passed=true;
} catch(error){report.failure=error.message;throw error;}
finally {
 if(page){await page.screenshot({path:out+'/'+label+'-last.png'}).catch(()=>{});for(const frame of page.frames())await frame.evaluate(()=>document.querySelectorAll('video,audio').forEach(v=>v.pause())).catch(()=>{});}
 await fs.writeFile(out+'/'+label+'.json',JSON.stringify(report,null,2));
 await browser.close();
}
