import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {chromium} from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
const profile=await fs.mkdtemp('/private/tmp/um-navigation-muted-');
const candidate=process.env.SHEN_LOCAL_CANDIDATE==='1';
const output=new URL('./',import.meta.url).pathname;
const root=new URL('../../../',import.meta.url).pathname;
const result={candidate,muted:true,nativeFullscreen:false};
let context;
try {
 context=await chromium.launchPersistentContext(profile,{headless:true,viewport:{width:1440,height:1000},args:['--mute-audio']});
 const processes=execFileSync('ps',['-axo','command'],{encoding:'utf8'}).split('\n').filter(l=>l.includes('--user-data-dir='+profile));
 assert.ok(processes.length&&processes.every(l=>l.includes('--mute-audio')));
 await context.addInitScript(()=>{
   let full=false;
   Object.defineProperty(document,'fullscreenElement',{get:()=>full?document.documentElement:null});
   Element.prototype.requestFullscreen=()=>{full=true;return Promise.resolve();};
   Element.prototype.webkitRequestFullscreen=Element.prototype.requestFullscreen;
   document.exitFullscreen=()=>{full=false;return Promise.resolve();};document.webkitExitFullscreen=document.exitFullscreen;
 });
 if(candidate)await context.route('**/*',async route=>{
   const url=new URL(route.request().url());
   if(['/vogue/iam/global-navigation.js','/vogue/iam/global-navigation.css','/vogue/iam/adaptive-environment-television.css','/vogue/iam/adaptive-environment-television.js','/vogue/iam/adaptive-environment.js','/vogue/iam/programme-guide.js'].includes(url.pathname))return route.fulfill({contentType:url.pathname.endsWith('.css')?'text/css':'text/javascript',body:await fs.readFile(root+'i  a m/'+url.pathname.split('/').pop())});
   await route.continue();
 });
 const page=await context.newPage();page.setDefaultTimeout(20000);
 await page.goto('https://staging.universalmind.tv/vogue/iam/index.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>document.body.dataset.adaptiveSelectionSource==='no_checkin_random');
 result.selectionSource=await page.locator('body').getAttribute('data-adaptive-selection-source');
 assert.equal(result.selectionSource,'no_checkin_random');
 await page.locator('[data-adaptive-play]').click();
 await page.locator('body.television-room-open').waitFor({state:'attached'});
 await page.locator('.global-nav-trigger').click();
 await page.locator('[data-global-nav]').waitFor({state:'visible'});

 await page.locator('[data-nav-item="program"]').click();
 await page.locator('[data-global-nav]').waitFor({state:'hidden'});
 const program=page.frameLocator('[data-television-page-frame]');
 await program.locator('button[data-program-mode="videos"]').click();
 const card=program.locator('.program-channel-card[data-room="safety-cushion"]');
 await card.click();
 result.channel=await card.getAttribute('data-channel-id');
 result.before=await page.evaluate(()=>({url:location.href,checkin:sessionStorage.getItem('iamLatestCheckinValue')}));
 let navigations=0;page.on('request',r=>{if(r.isNavigationRequest()&&r.frame()===page.mainFrame())navigations++;});
 await program.locator('[data-enter-live]').click();
 await page.waitForFunction(()=>!document.body.classList.contains('television-page-view-open'),{},{timeout:120000});
 result.after=await page.evaluate(()=>({url:location.href,room:document.body.classList.contains('television-room-open'),checkin:sessionStorage.getItem('iamLatestCheckinValue'),state:window.IAMMusicChannels.getState()}));
 assert.equal(result.after.state.broadcast.channelId,result.channel);
 assert.equal(result.after.room,true);assert.equal(new URL(result.after.url).pathname,'/iam/tv/');
 assert.equal(result.after.checkin,result.before.checkin);assert.equal(navigations,0);
 const video=page.locator('[data-television-player-mount] video');
 result.videos=await page.locator('video').evaluateAll(videos=>videos.map(v=>({src:v.currentSrc,paused:v.paused,time:v.currentTime,ready:v.readyState})));
 const advancing=await page.evaluate(async()=>{const videos=[...document.querySelectorAll('video')].filter(v=>!v.paused&&v.readyState>=2);const times=videos.map(v=>v.currentTime);await new Promise(r=>setTimeout(r,1500));return videos.map((v,i)=>({advanced:v.currentTime-times[i],ready:v.readyState,paused:v.paused}));});
 result.playback=advancing;assert.ok(advancing.some(v=>v.advanced>0.5),'Muted playback advances after the channel switch');
 await page.screenshot({path:output+'programme-'+(candidate?'candidate':'staging')+'.png'});
 result.passed=true;
} catch(error){result.error=error.stack;process.exitCode=1;}
finally{if(context){for(const p of context.pages())for(const frame of p.frames())await Promise.race([frame.evaluate(()=>document.querySelectorAll('video,audio').forEach(m=>m.pause())).catch(()=>{}),new Promise(r=>setTimeout(r,1000))]);await context.close();}await fs.rm(profile,{recursive:true,force:true});await fs.writeFile(output+'programme-'+(candidate?'candidate':'staging')+'.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));}
