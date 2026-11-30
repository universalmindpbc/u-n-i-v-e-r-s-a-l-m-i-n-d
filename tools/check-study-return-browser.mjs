import {chromium} from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import fs from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
const out=new URL('../research/qa/study-handoff-20261201',import.meta.url).pathname;
const label=process.env.QA_MOBILE==='1'?'mobile':'desktop';
import assert from 'node:assert/strict';
const mode=process.argv[2]||'proof',origin='https://staging.universalmind.tv';
// This task tests the user-selected study film, not the random Music Television entry.
const browser=await chromium.launch({headless:true,executablePath:'/Users/benkorbel/Library/Caches/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-mac-arm64/chrome-headless-shell',args:['--mute-audio','--disable-dev-shm-usage','--um-study-handoff-qa']});
const processLines=execFileSync('/bin/ps',['-axo','pid=,command='],{encoding:'utf8'}).split('\n').filter(line=>line.includes('--um-study-handoff-qa')&&line.includes('chrome-headless-shell --'));assert.ok(processLines.length>0&&processLines.every(line=>line.includes('--mute-audio')));console.log('Dedicated Chromium process audio disabled');
const ordinary=mode==='ordinary',api=ordinary?'api/study.php':'api/study-ending-test.php';
const report={mode,url:origin+'/vogue/iam/'+(ordinary?'study.php?preview=1':'study-ending-test.php'),checks:[],errors:[],endedRequests:0,ordinaryRequests:0};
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
 await page.goto(report.url,{waitUntil:'domcontentloaded'});
 async function state(){return page.evaluate(async url=>await(await fetch(url)).json(),api);}
 async function scan(bpm){
  await page.locator('[data-action="scan"]').click();
  const iframe=page.locator('.study-scan iframe');await iframe.waitFor();
  const frame=await(await iframe.elementHandle()).contentFrame();await frame.waitForSelector('[data-heart-rate-accept]');
  assert.equal(await frame.evaluate(()=>window.__qa.camera),0);
  if(!ordinary)assert.ok(frame.url().includes('ending_test=1'));
  await frame.waitForFunction(()=>performance.getEntriesByType('resource').some(r=>r.name.includes('/study/shen-bridge.js?v=')));
  await frame.evaluate(async value=>{const moduleUrl=performance.getEntriesByType('resource').find(r=>r.name.includes('/study/shen-bridge.js?v=')).name;const {saveStudyScan}=await import(moduleUrl);await saveStudyScan({measurement_duration_seconds:10,heart_rate_bpm:value});},bpm);
  await page.locator('[data-question="happiness"]').first().waitFor();
 }
 async function answer(q,v){
  await page.locator(`[data-question="${q}"]`).first().waitFor();
  if(q==='text')await page.locator('#self-report').fill(v);else {const radio=page.getByRole('radio',{name:`${v*10}%`,exact:true});await radio.locator('..').click();assert.equal(await radio.isChecked(),true);}
  await page.locator('[data-form="answer"] [type="submit"]').click();
 }
 if(ordinary){
  await page.getByRole('heading',{name:'Welcome.',exact:true}).waitFor();
  for(const box of await page.locator('[data-form="consent"] input').all())await box.check();
  await page.locator('[data-form="consent"] [type="submit"]').click();
  await page.getByRole('heading',{name:'Your Heart Check',exact:true}).waitFor();
  await scan(70);
  for(const [q,v]of [['happiness',5],['stress',8],['connection',4],['text','Isolated ordinary preview fixture.']])await answer(q,v);
 }
 await page.locator('.study-exposure iframe').waitFor();
 const player=await(await page.locator('.study-exposure iframe').elementHandle()).contentFrame();
 await page.waitForFunction(()=>window.__qa.messages.some(e=>['study-prepared','study-error'].includes(e.type)),{},{timeout:120000});
 assert.ok(await page.evaluate(()=>window.__qa.messages.some(e=>e.type==='study-prepared')),JSON.stringify(await page.evaluate(()=>window.__qa.messages)));
 await player.locator('[data-television-play]:not([disabled])').waitFor();
 assert.equal(await page.locator('.study-proof-skip, [data-action="proofEnding"], [data-action="proofAfter"]').count(),0);
 assert.equal(await player.evaluate(()=>typeof window.IAMStudyExperience.previewFinal30),'undefined');
 const before=await player.evaluate(()=>{const v=document.querySelector('.adaptive-television-local-video');window.__qa.realEnded=0;v.addEventListener('ended',()=>window.__qa.realEnded++);return {time:v.currentTime,duration:v.duration,paused:v.paused,seeking:v.seeking,ready:v.readyState};});
 const beforeState=await state();
 if(ordinary){assert.equal(before.time,0);assert.equal(beforeState.ending_test,false);record('Ordinary participant preview starts at zero with no proof controls',before);}
 else{
  assert.ok(before.duration>488&&before.duration<489);assert.ok(Math.abs(before.duration-before.time-10)<0.25);assert.equal(before.paused,true);assert.equal(before.seeking,false);assert.ok(before.ready>=2);
  assert.equal(beforeState.ending_test,true);assert.equal(beforeState.participant.sessions[0].before_vitals,null);assert.equal(beforeState.participant.sessions[0].before_report,null);
  record('Separate ending page buffers actual final 10 seconds before native Play; no skip controls or fabricated baseline',before);
 }
 await page.screenshot({path:out+'/'+label+'-home.png',animations:'disabled'});
 await player.locator('[data-television-play]').click();
 await player.waitForFunction(time=>{const v=document.querySelector('.adaptive-television-local-video');return !v.paused&&v.currentTime>time+0.5;},before.time,{timeout:45000});
 const playback=await player.evaluate(()=>{const v=document.querySelector('.adaptive-television-local-video');return {time:v.currentTime,duration:v.duration,timer:document.querySelector('.adaptive-television-timecode')?.textContent,locked:document.documentElement.hasAttribute('data-study-navigation-locked')};});
 assert.equal(playback.locked,true);
 await page.screenshot({path:out+'/'+label+'-playing.png',animations:'disabled'});
 record('Native Play starts real video and bottom-left timer; navigation locked',playback);
 if(!ordinary){
  await page.getByRole('heading',{name:'Are you ready for an after-check?',exact:true}).waitFor({timeout:65000});
  assert.ok(await player.evaluate(()=>window.__qa.realEnded>=1),'Real HTMLMediaElement ended event required');
  await player.evaluate(()=>{parent.postMessage({type:'study-error',message:'QA late stopped-player error'},location.origin);parent.postMessage({type:'study-paused'},location.origin);});
  await page.waitForTimeout(300);
  const after=await state(),s=after.participant.sessions[0];
  assert.equal(s.state,'after_vitals');assert.ok(!s.preview_exposure_skipped);assert.ok(s.exposure_seconds>7&&s.exposure_seconds<14);
  if(mode==='retry')assert.ok(report.endedRequests>=3);
  assert.equal(await page.locator('.study-exposure').isVisible(),false);
  assert.equal(await player.evaluate(()=>document.querySelector('.adaptive-television-local-video').paused),true);
  assert.equal(await page.evaluate(()=>window.__qa.exitFullscreen),0);
  await page.screenshot({path:out+'/'+label+'-after.png',animations:'disabled'});
  record('Natural video end opens after-check; no forced completion or fullscreen exit',{observedExposure:s.exposure_seconds,endedRequests:report.endedRequests});
  await scan(63);record('After-check opens real Heart Check UI and saves a synthetic reading in isolated test storage');
  for(const [q,v]of [['happiness',8],['stress',4],['connection',7],['text','Isolated ending proof fixture.']])await answer(q,v);
  await page.getByRole('button',{name:'See your results',exact:true}).waitFor();
  await page.getByRole('button',{name:'See your results',exact:true}).click();
  await page.getByRole('heading',{name:'Your results',exact:true}).waitFor();
  assert.equal((await state()).participant.sessions[0].state,'complete');
  await player.waitForFunction(()=>!document.documentElement.hasAttribute('data-study-navigation-locked'));
  await page.screenshot({path:out+'/'+label+'-results.png',animations:'disabled'});
  record('After surveys, reward display, results and navigation unlock complete');


  // Use the actual completed-study wallet control, then verify top-level ownership.
  if(process.env.QA_MOBILE==='1')await player.locator('[data-reaction-wallet-trigger]').tap();
  else await player.locator('[data-reaction-wallet-trigger]').click();
  await page.waitForURL(url=>!url.pathname.includes('study'),{timeout:45000});
  await page.waitForFunction(()=>document.querySelector('[data-reaction-wallet-trigger]')?.getAttribute('aria-expanded')==='true');
  assert.equal(await page.locator('#study-app, .study-exposure').count(),0);
  assert.equal(await page.evaluate(()=>crossOriginIsolated),false);
  await page.waitForFunction(()=>document.body.dataset.adaptiveSelectionSource==='no_checkin_random');
  await page.waitForTimeout(2800);
  record('Completed-study wallet leaves research document and opens the ordinary app',{url:page.url()});
  await page.locator('[data-program-open]').first().click();
  await page.locator('[data-program-panel][aria-hidden="false"]').waitFor();
  await page.waitForTimeout(1500);
  await page.waitForFunction(()=>document.querySelectorAll('[data-program-channel-rail] img').length>=5);
  async function images(selector){
    await page.waitForFunction(selector=>{const imgs=[...document.querySelectorAll(selector)];return imgs.length>0&&imgs.every(i=>i.complete&&i.naturalWidth>0);},selector,{timeout:45000});
    return page.locator(selector).evaluateAll(nodes=>nodes.map(n=>({src:n.currentSrc,width:n.naturalWidth})));
  }
  record('Program thumbnails decoded after study completion',{images:await images('[data-program-channel-rail] img')});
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
  if(process.env.QA_MOBILE!=='1'){
   const destinations=[['about','about.html'],['program','program.html'],['technology-needs','technology-citizen-needs.html'],['technology-recommendations','technology-inference-engine.html'],['science','science.html'],['research-rct','research.html'],['research-computer-vision','light.html'],['privacy-first','privacy-first.html'],['business-model','business-model.html'],['traction','traction.html'],['impact','impact.html'],['check-in','vogue-self-report.html'],['our-team','our-team.html'],['shop-james-bondage-health','shop.html']];
   for(const [id,source] of destinations){
    console.log('Opening menu destination',id);
    await page.evaluate(()=>window.IAMTelevisionRoom.returnToProgramme());
    await page.waitForTimeout(600);
    await page.locator('.global-nav-trigger').click();
    await page.locator('[data-global-nav][aria-hidden="false"]').waitFor();
    const more=['business-model','traction','impact','check-in','our-team','shop-james-bondage-health'].includes(id);
    if(more)await page.locator('[data-nav-more]').click();
    const group=id.startsWith('technology-')?'technology':id.startsWith('research-')?'research':id.startsWith('shop-')?'shop':null;
    if(group)await page.locator(`[data-nav-item="${group}"]`).click();
    const link=page.locator(`[data-nav-item="${id}"], [data-nav-subitem="${id}"]`);
    await link.click();
    await page.waitForFunction(source=>{const frame=document.querySelector('[data-television-page-frame]');try{return frame?.contentDocument?.readyState==='complete'&&new URL(frame.contentWindow.location.href).pathname.endsWith('/'+source);}catch{return false;}},source,{timeout:30000});
    const f=await(await page.locator('[data-television-page-frame]').elementHandle()).contentFrame();
    if(id==='program'){
     await f.waitForFunction(()=>{const imgs=[...document.querySelectorAll('[data-program-channel-rail] img')];return imgs.length>=5&&imgs.every(i=>i.complete&&i.naturalWidth>0);},null,{timeout:45000});
     record('Global menu Program thumbnails decoded',{images:await f.locator('[data-program-channel-rail] img').count()});
    }
    const info=await f.evaluate(()=>({title:document.title,excerpt:document.body.innerText.slice(0,150),url:location.href}));
    assert.ok(info.excerpt.length>5);assert.ok(!page.url().includes('study'));
    record('Global navigation loaded '+id,info);
    await page.waitForTimeout(600);
    await page.screenshot({path:out+'/'+label+'-nav-'+id+'.png'});
   }
  }
  await page.evaluate(()=>window.IAMTelevisionRoom.returnToProgramme());
  await page.waitForTimeout(500);
  await page.locator('.global-nav-trigger').click();
  await page.locator('[data-nav-item="home"]').click();
  await page.waitForFunction(()=>location.pathname==='/iam/tv/'&&!document.body.classList.contains('television-page-view-open'));
  assert.equal(await page.locator('#study-app, .study-exposure').count(),0);
  record('Global TV link returns to the app without study results',{url:page.url()});
  record('External and deliberate study links retain their destinations',{links:await page.locator('[data-nav-subitem="research-informatics"], [data-nav-subitem="research-participate"], a[href^="mailto:"]').evaluateAll(nodes=>nodes.map(n=>({text:n.textContent.trim(),href:n.href,target:n.target})))});
  assert.deepEqual(report.errors,[]);
  report.passed=true;
 }
} catch(error){report.failure=error.message;throw error;}
finally {
 if(page){await page.screenshot({path:out+'/'+label+'-last.png'}).catch(()=>{});for(const frame of page.frames())await frame.evaluate(()=>document.querySelectorAll('video,audio').forEach(v=>v.pause())).catch(()=>{});}
 await fs.writeFile(out+'/'+label+'.json',JSON.stringify(report,null,2));
 await browser.close();
}
