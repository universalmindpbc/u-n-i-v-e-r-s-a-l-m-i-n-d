import {chromium} from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import fs from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
const out=new URL('../research/qa/study-handoff-production-20261201',import.meta.url).pathname;
const label=process.env.QA_MOBILE==='1'?'mobile':'desktop';
import assert from 'node:assert/strict';
const origin='https://universalmind.tv';
// Production QA: completed study state exists only in this browser; study writes are blocked.
const browser=await chromium.launch({headless:true,executablePath:'/Users/benkorbel/Library/Caches/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-mac-arm64/chrome-headless-shell',args:['--mute-audio','--disable-dev-shm-usage','--um-study-handoff-qa']});
const processLines=execFileSync('/bin/ps',['-axo','pid=,command='],{encoding:'utf8'}).split('\n').filter(line=>line.includes('--um-study-handoff-qa')&&line.includes('chrome-headless-shell --'));assert.ok(processLines.length>0&&processLines.every(line=>line.includes('--mute-audio')));console.log('Dedicated Chromium process audio disabled');

const report={mode:'production-browser-completed-fixture',url:origin+'/vogue/iam/study.php',checks:[],errors:[],blockedStudyWrites:[]};
const record=(text,details)=>{report.checks.push({text,...details});console.log(text,details?JSON.stringify(details):'');};
let page;
try {
 page=await browser.newPage({viewport:process.env.QA_MOBILE==='1'?{width:390,height:844}:{width:1440,height:900},isMobile:process.env.QA_MOBILE==='1',hasTouch:process.env.QA_MOBILE==='1'});
 page.on('pageerror',e=>report.errors.push(e.message));
 page.on('console',m=>{if(m.text().startsWith('QA study'))console.log(m.text());});
 await page.addInitScript(()=>{
  window.__qa={camera:0,fullscreen:0,exitFullscreen:0,messages:[]};window.addEventListener('message',e=>{if(e.data?.type?.startsWith('study-')){window.__qa.messages.push({type:e.data.type,message:e.data.message});console.log('QA study',e.data.type,e.data.message||'');}});
  if(navigator.mediaDevices)navigator.mediaDevices.getUserMedia=async()=>{window.__qa.camera++;throw new Error('Camera disabled in automated QA');};
  Element.prototype.requestFullscreen=async()=>{window.__qa.fullscreen++;};
  Element.prototype.webkitRequestFullscreen=Element.prototype.requestFullscreen;HTMLVideoElement.prototype.webkitEnterFullscreen=Element.prototype.requestFullscreen;
  Document.prototype.exitFullscreen=async()=>{window.__qa.exitFullscreen++;};
 });
 const completedState={csrf:'qa-browser-only',preview:false,preview_available:false,ending_test:false,owner:false,stakeholder:false,
  participant:{id:'QA-BROWSER-ONLY',consent:{participation:true},withdrawn:false,sessions:[1,2,3].map(number=>({id:'qa-'+number,number,state:'complete'})),reward:{status:'paid'}},
  config:{stream_uid:'895caf7ddb62713b142dbc32f6d32c08',video_title:'Study experience'},protocol:{}};
 await page.route('**/vogue/iam/api/study.php',async route=>{
  if(route.request().method()!=='GET'){report.blockedStudyWrites.push(route.request().method());await route.abort();return;}
  await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(completedState)});
 });
 await page.goto(report.url,{waitUntil:'domcontentloaded'});
 await page.getByRole('heading',{name:'Thank you.',exact:true}).waitFor();
 await page.locator('.study-exposure iframe').waitFor();
 const player=await(await page.locator('.study-exposure iframe').elementHandle()).contentFrame();
 await player.waitForFunction(()=>window.IAMStudyExperience&&!document.documentElement.hasAttribute('data-study-navigation-locked'),null,{timeout:120000});
 if(process.env.QA_MOBILE==='1')await player.locator('[data-reaction-wallet-trigger]').tap();
 else await player.locator('[data-reaction-wallet-trigger]').click();
 await page.waitForURL(url=>!url.pathname.includes('study'),{timeout:45000});
 assert.equal(await page.locator('#study-app,.study-exposure').count(),0);
 assert.equal(await page.evaluate(()=>crossOriginIsolated),false);
 record('Production completed-study wallet exits the research document',{fixture:'browser-only; no production study writes',url:page.url()});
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
  if(process.env.QA_MOBILE!=='1'){
  await page.evaluate(()=>window.IAMTelevisionRoom.returnToProgramme());
  await page.waitForTimeout(500);
  await page.locator('.global-nav-trigger').click();
  await page.locator('[data-nav-item="home"]').click();
  await page.waitForFunction(()=>location.pathname==='/iam/tv/'&&!document.body.classList.contains('television-page-view-open'));
  assert.equal(await page.locator('#study-app, .study-exposure').count(),0);
  record('Global TV link returns to the app without study results',{url:page.url()});
  record('External and deliberate study links retain their destinations',{links:await page.locator('[data-nav-subitem="research-informatics"], [data-nav-subitem="research-participate"], a[href^="mailto:"]').evaluateAll(nodes=>nodes.map(n=>({text:n.textContent.trim(),href:n.href,target:n.target})))});
  }
  assert.deepEqual(report.blockedStudyWrites,[]);
  assert.deepEqual(report.errors,[]);
  report.passed=true;
} catch(error){report.failure=error.message;if(page)report.diagnostics=await Promise.all(page.frames().map(async f=>({url:f.url(),state:await f.evaluate(()=>({messages:window.__qa?.messages,locked:document.documentElement.hasAttribute('data-study-navigation-locked'),api:!!window.IAMStudyExperience,ready:document.readyState,videos:[...document.querySelectorAll('video')].slice(0,3).map(v=>({ready:v.readyState,time:v.currentTime,network:v.networkState,error:v.error?.code}))})).catch(()=>null)})));throw error;}
finally {
 if(page){await page.screenshot({path:out+'/'+label+'-last.png'}).catch(()=>{});for(const frame of page.frames())await frame.evaluate(()=>document.querySelectorAll('video,audio').forEach(v=>v.pause())).catch(()=>{});}
 await fs.writeFile(out+'/'+label+'.json',JSON.stringify(report,null,2));
 await browser.close();
}
