import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {chromium} from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
const output=fileURLToPath(new URL('./',import.meta.url));
const scenario=process.env.QA_SCENARIO||'impact';
const label=process.env.QA_LABEL||'baseline';
const result={label,scenario,errors:[],navigations:[],checks:[]};
const profile=await fs.mkdtemp('/private/tmp/um-impact-fashion-muted-');
let context;
const phase=name=>{result.phase=name;console.log(name);};
try{
 context=await chromium.launchPersistentContext(profile,{headless:true,viewport:process.env.QA_MOBILE==='1'?{width:390,height:844}:{width:1470,height:956},args:['--mute-audio']});
 const processes=execFileSync('ps',['-axo','command'],{encoding:'utf8'}).split('\n').filter(l=>l.includes('--user-data-dir='+profile));
 assert.ok(processes.length&&processes.every(l=>l.includes('--mute-audio')));result.mutedProcessConfirmed=true;
 await context.addInitScript(()=>{
   Element.prototype.requestFullscreen=function(){return Promise.resolve();};
   Element.prototype.webkitRequestFullscreen=Element.prototype.requestFullscreen;
   HTMLVideoElement.prototype.webkitEnterFullscreen=Element.prototype.requestFullscreen;
   document.exitFullscreen=async()=>{};document.webkitExitFullscreen=document.exitFullscreen;
 });
 const page=await context.newPage();page.setDefaultTimeout(30000);
 page.on('pageerror',e=>result.errors.push(e.message));
 page.on('request',r=>{if(r.isNavigationRequest()&&r.frame()===page.mainFrame())result.navigations.push(r.url());});
 phase('random visitor entry');
 await page.goto('https://staging.universalmind.tv/vogue/iam/index.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>document.body.dataset.adaptiveSelectionSource==='no_checkin_random');
 result.selectionSource=await page.locator('body').getAttribute('data-adaptive-selection-source');
 await page.locator('[data-adaptive-play]').click();
 await page.locator('body.television-room-open').waitFor({state:'attached',timeout:60000});
 await page.waitForFunction(()=>!!document.querySelector('video[data-music-track-id]:not([data-stream-standby])')?.currentTime);
 const musicState=()=>page.evaluate(()=>{const m=[...document.querySelectorAll('video[data-music-track-id]')].find(v=>!v.hasAttribute('data-stream-standby')&&!v.paused);return m&&{track:m.dataset.musicTrackId,time:m.currentTime,paused:m.paused,ready:m.readyState};});
 if(scenario==='impact'){
   phase('Impact navigation from active TV');
   await page.locator('.global-nav-trigger').click();
   await page.locator('[data-nav-more]').click();
   await page.locator('[data-nav-item="impact"]').click();
   const frame=await (await page.locator('[data-television-page-frame]').elementHandle()).contentFrame();
   await frame.locator('#impact-introduction').waitFor();
   const frameStart=frame.url(), navCount=result.navigations.length;
   await frame.evaluate(()=>{window.__qaImpactDocument=crypto.randomUUID();});
   const identity=await frame.evaluate(()=>window.__qaImpactDocument);
   const musicBefore=await musicState();
   for(const [selector,target] of [
     ['.impact-text-link[href*="theory-of-change"]','theory-of-change'],
     ['.impact-pagination a[href*="impact-measurement"]','impact-measurement'],
     ['.impact-text-link[href*="impact-funnel"]','impact-funnel'],
     ['.impact-pagination a[href*="impact-introduction"]','impact-introduction'],
   ]){
     phase('scroll '+target);
     await frame.locator(selector).click();
     await frame.waitForFunction(id=>{const e=document.getElementById(id);return e&&Math.abs(e.getBoundingClientRect().top)<5;},target,{timeout:15000});
     assert.equal(await frame.evaluate(()=>window.__qaImpactDocument),identity,'Same Impact document stays mounted');
     assert.equal(result.navigations.length,navCount,'No top-level navigation');
     const music=await musicState();assert.equal(music.track,musicBefore.track);assert.ok(music.time>musicBefore.time);
     result.checks.push({target,frame:frame.url(),music});
   }
   result.frameStart=frameStart;
   await page.screenshot({path:output+label+'-impact.png'});
 }else{
   phase('Safety Cushion programme');
   await page.evaluate(async()=>{await window.IAMBroadcastClock.ready;const channel=window.IAMBroadcastClock.channels('videos').find(c=>c.editorialId==='safety-cushion'||/safety cushion/i.test(c.name));if(!channel)throw Error('Safety Cushion missing');window.__qaMusicChannel=channel.id;await window.IAMMusicChannels.joinBroadcast(channel.id);});
   await page.locator('[data-reaction-wallet-trigger]').click();
   await page.waitForTimeout(1500);
   await page.locator('[data-wallet-category="video"]').click();
   await page.locator('[data-video-mode="fashion"]').click();
   const fashionChannel=await page.evaluate(()=>window.IAMBroadcastClock.channels('fashion').filter(c=>c.available).sort((a,b)=>window.IAMBroadcastClock.stateAt(b.id).remainingSeconds-window.IAMBroadcastClock.stateAt(a.id).remainingSeconds)[0].id);
   await page.locator(`[data-fashion-card][data-fashion-channel-id="${fashionChannel}"]`).click();
   await page.locator('[data-broadcast-join]').click();
   await page.waitForFunction(()=>window.IAMMusicChannels.getState().fashionBroadcast.mode==='shared'&&[...document.querySelectorAll('.adaptive-television-fashion-video')].some(v=>!v.paused&&v.readyState>=2));
   phase('Fashion playing');
   if(process.env.QA_EMDR==='1'){
     await page.locator('[data-wallet-panel="video-mix"] [data-wallet-home]').click();
     await page.waitForTimeout(500);
     await page.locator('[data-wallet-category="video"]').click();
     await page.locator('[data-video-mode="emdr"]').click();
     await page.locator('[data-emdr-preset="m8"]').click();
     await page.waitForFunction(()=>window.IAMEMDR?.active&&document.body.classList.contains('television-emdr-gif-active'));
     await page.waitForTimeout(4000);
     result.emdr=true;
   }
   const blends=(process.env.QA_BLENDS||'50').split(',').map(Number);
   for(const blend of blends){
     await page.locator('[data-video-crossfader]').evaluate((e,value)=>{e.value=String(value);e.dispatchEvent(new Event('input',{bubbles:true}));},blend);
     await page.waitForFunction(value=>Number(document.querySelector('[data-video-crossfader]').value)===value,blend);
     if(blend<100)await page.waitForFunction(()=>[...document.querySelectorAll('.adaptive-television-fashion-video')].some(v=>!v.paused&&v.readyState>=2));
     // Advance only the music clock near its real schedule boundary. Fashion retains real time.
     await page.evaluate(()=>{
       if(!window.__qaStateAt){window.__qaStateAt=window.IAMBroadcastClock.stateAt.bind(window.IAMBroadcastClock);window.__qaMusicOffset=0;window.IAMBroadcastClock.stateAt=(id,at)=>window.__qaStateAt(id,at??(window.IAMBroadcastClock.nowMs()+(id===window.__qaMusicChannel?window.__qaMusicOffset:0)));}
       const s=window.IAMBroadcastClock.stateAt(window.__qaMusicChannel);window.__qaMusicOffset+=Math.max(0,s.remainingSeconds-18)*1000;
       const fashion=[...document.querySelectorAll('.adaptive-television-fashion-video')].find(v=>!v.paused&&v.readyState>=2)||window.__qaFashion;window.__qaFashion=fashion;window.__qaFashionEvents=[];
       for(const type of ['pause','emptied','loadstart','ended'])fashion.addEventListener(type,()=>window.__qaFashionEvents.push({type,at:performance.now(),time:fashion.currentTime}));
     });
     await page.evaluate(()=>window.IAMMusicChannels.synchronizeBroadcast(true));
     const before=await page.evaluate(()=>({music:window.IAMMusicChannels.getState().broadcast.trackId,fashion:window.IAMMusicChannels.getState().fashionBroadcast,src:window.__qaFashion.currentSrc,time:window.__qaFashion.currentTime,blend:document.querySelector('[data-video-crossfader]').value}));
     phase('music rollover at '+blend+'% music');
     await page.waitForFunction(id=>document.body.dataset.broadcastTrackId!==id&&document.body.dataset.broadcastHandoffState==='complete',before.music,{timeout:70000});
     await page.waitForTimeout(1600);
     const after=await page.evaluate(()=>({music:window.IAMMusicChannels.getState().broadcast.trackId,fashion:window.IAMMusicChannels.getState().fashionBroadcast,src:window.__qaFashion.currentSrc,time:window.__qaFashion.currentTime,connected:window.__qaFashion.isConnected,paused:window.__qaFashion.paused,blend:document.querySelector('[data-video-crossfader]').value,opacity:document.querySelector('[data-video-crossfader]').closest('body')?.querySelector('.adaptive-television-player')?.style.getPropertyValue('--fashion-video-opacity'),events:window.__qaFashionEvents,handoff:document.body.dataset.broadcastHandoffState,emdr:!!window.IAMEMDR?.active,gif:document.body.classList.contains('television-emdr-gif-active')}));
     result.checks.push({before,after});
     if(result.emdr){assert.equal(after.emdr,true);assert.equal(after.gif,true);}
     assert.notEqual(after.music,before.music,'Music advances to a different scheduled video');
     assert.equal(Number(after.blend),blend,'Crossfader retains its selected position');
     assert.equal(after.fashion.channelId,before.fashion.channelId);assert.equal(after.fashion.runwayId,before.fashion.runwayId);
     if(blend<100){assert.equal(after.src,before.src);assert.equal(after.connected,true);assert.equal(after.paused,false);assert.ok(after.time>before.time);assert.deepEqual(after.events,[],'Fashion is never paused or reloaded during the music handoff');}
   }
   await page.screenshot({path:output+label+'-fashion.png'});
 }
 assert.deepEqual(result.errors,[]);result.passed=true;
}catch(error){result.failure=error.stack;process.exitCode=1;if(context){const p=context.pages().at(-1);result.failureFrames=p.frames().map(f=>f.url());result.failureState=await p.evaluate(()=>({url:location.href,classes:document.body.className,data:{...document.body.dataset}})).catch(()=>null);await p.screenshot({path:output+label+'-'+scenario+'-failure.png'}).catch(()=>{});}}
finally{
 if(context){for(const page of context.pages())for(const frame of page.frames())await frame.evaluate(()=>document.querySelectorAll('video,audio').forEach(m=>m.pause())).catch(()=>{});await context.close();}
 await fs.rm(profile,{recursive:true,force:true});
 await fs.writeFile(output+label+'-'+scenario+'.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
}
