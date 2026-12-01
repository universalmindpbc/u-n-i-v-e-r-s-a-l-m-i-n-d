import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {chromium} from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
const root=path.resolve(import.meta.dirname,'..');
const out=path.join(root,'research/qa/comedy-fullscreen-production-20261202/fullscreen');fs.mkdirSync(out,{recursive:true});
const report={sourceCommit:execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(),checkedAt:new Date().toISOString(),nativeFullscreenInvoked:false,microphoneUsed:false,steps:[],errors:[]};
const server=await chromium.launchServer({executablePath:'/Users/benkorbel/Library/Caches/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-mac-arm64/chrome-headless-shell',headless:true,args:['--mute-audio','--autoplay-policy=no-user-gesture-required']});
assert(server.process().spawnargs.includes('--mute-audio'));
assert.match(execFileSync('ps',['-p',String(server.process().pid),'-o','args='],{encoding:'utf8'}),/--mute-audio/);
report.processAudioDisabled=true;
const browser=await chromium.connect(server.wsEndpoint());
const context=await browser.newContext({viewport:{width:1470,height:960}});
await context.addInitScript(()=>{
 window.__qaFullscreen={owner:null,calls:0};
 Object.defineProperty(document,'fullscreenElement',{get:()=>window.__qaFullscreen.owner,configurable:true});
 for(const name of ['requestFullscreen','webkitRequestFullscreen'])Element.prototype[name]=function(){window.__qaFullscreen.owner=this;window.__qaFullscreen.calls++;document.dispatchEvent(new Event('fullscreenchange'));return Promise.resolve();};
 Document.prototype.exitFullscreen=function(){window.__qaFullscreen.owner=null;document.dispatchEvent(new Event('fullscreenchange'));return Promise.resolve();};
 Document.prototype.webkitExitFullscreen=Document.prototype.exitFullscreen;
 HTMLVideoElement.prototype.webkitEnterFullscreen=function(){throw Error('Native video fullscreen blocked in QA');};
 if(navigator.mediaDevices)navigator.mediaDevices.getUserMedia=async()=>{throw Error('QA blocks microphone and camera');};
});
const base='https://universalmind.tv/vogue/iam/';
const inspect=()=>{
 const videos=[...document.querySelectorAll('.site-shell video')].map(v=>{
  const r=v.getBoundingClientRect();let opacity=1,hidden=false;
  for(let e=v;e;e=e.parentElement){const s=getComputedStyle(e);opacity*=Number(s.opacity);hidden ||= s.display==='none'||s.visibility==='hidden';}
  return {class:v.className,area:Math.round(r.width*r.height),paused:v.paused,ready:v.readyState,time:v.currentTime,loaded:!!v.currentSrc,opacity,hidden,streamFile:v.dataset.streamFile||null};
 });
 return {body:document.body.className,fullscreenCalls:window.__qaFullscreen.calls,videos,candidate:videos.reduce((a,v)=>v.area>(a?.area||0)?v:a,null)};
};
const finishPage=async page=>{await page.evaluate(()=>document.querySelectorAll('video,audio').forEach(v=>v.pause())).catch(()=>{});await page.close();};
async function verify(page,label,{screenshot=false}={}){
 await page.waitForFunction(()=>{
  let largest=null,area=0;for(const v of document.querySelectorAll('.site-shell video')){const r=v.getBoundingClientRect();if(r.width*r.height>area){area=r.width*r.height;largest=v;}}
  if(!largest||largest.paused||largest.readyState<2)return false;
  let opacity=1;for(let el=largest;el;el=el.parentElement){const style=getComputedStyle(el);if(style.display==='none'||style.visibility==='hidden')return false;opacity*=Number(style.opacity);}
  return opacity>0.5;
 },null,{timeout:60000});
 await page.evaluate(()=>document.exitFullscreen());
 const before=await page.evaluate(()=>document.querySelectorAll('video').length);
 await page.locator('[data-television-fullscreen]').evaluate(el=>el.click());
 assert.equal(await page.evaluate(()=>document.querySelectorAll('video').length),before,'Fullscreen creates no dormant player');
 const clock=await page.evaluate(()=>{let v=null,area=0;for(const item of document.querySelectorAll('.site-shell video')){const r=item.getBoundingClientRect();if(r.width*r.height>area){area=r.width*r.height;v=item;}}window.__qaCurrentVideo=v;return v?.currentTime;});
 await page.waitForFunction(time=>{const v=window.__qaCurrentVideo;return v&&!v.paused&&!v.seeking&&v.readyState>=2&&v.currentTime>time+.35;},clock,{timeout:60000,polling:100});
 const state=await page.evaluate(inspect);
 report.steps.push({label,...state});console.log(label,JSON.stringify(state.candidate));
 assert.ok(state.candidate&&!state.candidate.paused&&!state.candidate.hidden&&state.candidate.opacity>0,label+': playing current presentation owns the largest rendered video');
 for(const v of state.videos.filter(v=>v.loaded&&v.paused))assert.ok(v.area===0||(!v.hidden&&v.opacity>0),label+': no hidden paused video retains bounds: '+v.class);
 assert.ok(state.body.includes('television-is-fullscreen'));
 if(screenshot)await page.screenshot({path:path.join(out,label+'.png')});
}
async function load(page){
 page.on('pageerror',e=>report.errors.push(e.message));
 await page.goto(base+'index.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.IAMTelevisionRoom&&window.IAMComedyChannel&&window.IAMMusicChannels,null,{timeout:60000});
 await page.waitForFunction(()=>document.body.dataset.adaptiveSelectionSource==='no_checkin_random',null,{timeout:45000});
}
try{
 if(!process.env.QA_STUDY_ONLY){
 const page=await context.newPage();await load(page);
 await page.evaluate(()=>window.IAMTelevisionRoom.enterFromVoicePreflight());
 await verify(page,'fresh-music');
 const previous=await page.locator('.adaptive-television-local-video:not([data-stream-standby])').evaluate(v=>({time:v.currentTime,file:v.dataset.streamFile}));
 await page.evaluate(()=>window.IAMComedyChannel.joinBroadcast());await verify(page,'music-to-comedy',{screenshot:true});
 const held=await page.locator('.adaptive-television-local-video:not([data-stream-standby])').evaluate(v=>({time:v.currentTime,file:v.dataset.streamFile,area:v.getBoundingClientRect().width*v.getBoundingClientRect().height}));
 assert.equal(held.file,previous.file);assert.equal(held.area,0);assert.ok(held.time>=previous.time);
 await page.evaluate(()=>document.querySelector('[data-emdr-preset="stella"]').click());
 await page.waitForTimeout(1500);await verify(page,'comedy-stella',{screenshot:true});
 await page.evaluate(()=>document.querySelector('[data-emdr-preset="m8"]').click());
 await page.waitForFunction(()=>[...document.querySelectorAll('[data-emdr-gif-preset="m8"].is-active img')].filter(i=>i.complete&&i.naturalWidth>0).length>=6,null,{timeout:60000});
 await verify(page,'comedy-gif',{screenshot:true});
 await page.evaluate(()=>window.IAMEMDRGif.setActive(false));
 await page.evaluate(()=>window.IAMComedyChannel.close());await verify(page,'comedy-return-music');
 const resumed=await page.locator('.adaptive-television-local-video:not([data-stream-standby])').evaluate(v=>({time:v.currentTime,file:v.dataset.streamFile}));
 assert.equal(resumed.file,held.file);assert.ok(resumed.time>=held.time);
 await page.evaluate(()=>window.IAMSexEdProgramme.openEpisode('01'));await verify(page,'music-to-sex-ed',{screenshot:true});
 await page.evaluate(()=>window.IAMComedyChannel.joinBroadcast());await verify(page,'sex-ed-to-comedy');
 await page.evaluate(()=>window.IAMMusicChannels.joinBroadcast(window.IAMMusicChannels.programmeItems('videos')[0].broadcastChannelId));
 await verify(page,'comedy-to-live-music');
 await page.evaluate(()=>{const slider=document.querySelector('[data-video-crossfader]');slider.value='0';slider.dispatchEvent(new Event('input',{bubbles:true}));});
 await page.waitForFunction(()=>document.querySelector('.adaptive-television-player')?.dataset.videoBlend==='fashion',null,{timeout:60000});
 await page.waitForFunction(()=>{const v=document.querySelector('.adaptive-television-fashion-video.is-fashion-active');return v&&!v.paused&&v.readyState>=2&&getComputedStyle(v).opacity>.9;},null,{timeout:60000});
 await verify(page,'music-to-fashion',{screenshot:true});
 const fashionFile=await page.locator('.adaptive-television-fashion-video.is-fashion-active').getAttribute('data-stream-file');
 await page.evaluate(()=>document.querySelector('[data-fashion-runway-next]').click());
 await page.locator('[data-broadcast-join]').click();
 await page.waitForFunction(file=>{const v=document.querySelector('.adaptive-television-fashion-video.is-fashion-active');return v&&v.dataset.streamFile!==file&&!v.paused&&v.readyState>=2&&getComputedStyle(v).opacity>.9;},fashionFile,{timeout:60000});
 await verify(page,'fashion-next');
 await page.evaluate(()=>{document.querySelector('[data-fashion-shelf-toggle]').click();});
 await page.locator('[data-broadcast-entry-close]').first().evaluate(el=>el.click());
 await page.locator('[data-fashion-card]').first().hover();await page.waitForTimeout(1500);
 await page.locator('[data-fashion-shelf-close]').last().click();await verify(page,'fashion-preview-return');
 await page.evaluate(()=>window.IAMMusicChannels.joinBroadcast(window.IAMMusicChannels.programmeItems('radio')[0].broadcastChannelId));
 await verify(page,'fashion-to-radio',{screenshot:true});
 await page.evaluate(()=>window.IAMComedyChannel.joinBroadcast());await verify(page,'radio-to-comedy');
 await page.setViewportSize({width:390,height:844});await verify(page,'mobile-comedy',{screenshot:true});
 await finishPage(page);
 }

 console.log('Starting completed study route');
 const study=await context.newPage();console.log('Loading study fixture');
 study.on('pageerror',e=>console.log('Study error',e.message));
 await study.addInitScript(()=>window.addEventListener('message',e=>{if(e.data?.type?.startsWith('study-'))console.log('Study message',e.data.type,e.data.message||'');}));
 study.on('console',m=>{if(m.text().startsWith('Study message'))console.log(m.text());});
 const completedState={csrf:'qa-browser-only',preview:false,preview_available:false,ending_test:false,owner:false,stakeholder:false,participant:{id:'QA-BROWSER-ONLY',consent:{participation:true},withdrawn:false,sessions:[1,2,3].map(number=>({id:'qa-'+number,number,state:'complete'})),reward:{status:'paid'}},config:{stream_uid:'895caf7ddb62713b142dbc32f6d32c08',video_title:'Study experience'},protocol:{}};
 await study.route('**/vogue/iam/api/study.php',route=>route.request().method()==='GET'?route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(completedState)}):route.abort());
 await study.goto(base+'study.php',{waitUntil:'domcontentloaded'});
 await study.getByRole('heading',{name:'Thank you.',exact:true}).waitFor();
 await study.locator('.study-exposure iframe').waitFor();
 const frame=await(await study.locator('.study-exposure iframe').elementHandle()).contentFrame();
 await frame.waitForFunction(()=>window.IAMStudyExperience&&!document.documentElement.hasAttribute('data-study-navigation-locked'),null,{timeout:90000,polling:100});
 console.log('Study navigation unlocked');
 await frame.locator('[data-reaction-wallet-trigger]').click();
 await study.waitForURL(url=>!url.pathname.includes('study'),{timeout:45000});
 console.log('Study returned to',study.url());
 await study.waitForFunction(()=>window.IAMComedyChannel,null,{timeout:60000});
 await study.evaluate(()=>window.IAMComedyChannel.joinBroadcast());await verify(study,'completed-study-to-comedy',{screenshot:true});
 assert.equal(await study.locator('#study-app,.study-exposure').count(),0);
 await finishPage(study);
 report.passed=true;
}catch(error){report.failure=String(error);for(const p of context.pages()){console.log('Failure page',p.url(),await p.locator('body').innerText().catch(()=>''));for(const f of p.frames())console.log('Failure frame',f.url(),await f.evaluate(()=>({api:!!window.IAMStudyExperience,room:!!window.IAMTelevisionRoom,body:document.body.className,locked:document.documentElement.hasAttribute('data-study-navigation-locked')})).catch(()=>null));}throw error;}
finally{
 for(const page of context.pages())await finishPage(page);
 await context.close();await browser.close();await server.close();
 fs.writeFileSync(path.join(out,process.env.QA_STUDY_ONLY?'study-results.json':'browser-results.json'),JSON.stringify(report,null,2)+'\n');
}
