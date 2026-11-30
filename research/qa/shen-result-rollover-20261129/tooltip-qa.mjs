import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {chromium} from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
const root=fileURLToPath(new URL('../../../',import.meta.url));
const candidate=process.env.SHEN_LOCAL_CANDIDATE==='1';
const label=process.env.QA_LABEL || (candidate?'candidate':'baseline');
const output=new URL('./',import.meta.url);
const profile=await fs.mkdtemp('/private/tmp/um-rollover-muted-');
const result={label,candidate,viewports:[],errors:[]};let context;
try {
 context=await chromium.launchPersistentContext(profile,{headless:true,viewport:{width:1470,height:956},args:['--mute-audio']});
 const processes=execFileSync('ps',['-axo','command'],{encoding:'utf8'}).split('\n').filter(l=>l.includes('--user-data-dir='+profile));
 assert.ok(processes.length && processes.every(l=>l.includes('--mute-audio')));result.mutedProcessConfirmed=true;
 await context.addInitScript(()=>{
   Element.prototype.requestFullscreen=function(){window.__qaFullscreenRequestsSuppressed=(window.__qaFullscreenRequestsSuppressed||0)+1;return Promise.resolve();};
   Element.prototype.webkitRequestFullscreen=Element.prototype.requestFullscreen;
   HTMLVideoElement.prototype.webkitEnterFullscreen=Element.prototype.requestFullscreen;
   Object.defineProperty(document,'fullscreenElement',{configurable:true,get:()=>null});
   Object.defineProperty(document,'webkitFullscreenElement',{configurable:true,get:()=>null});
   document.exitFullscreen=async()=>{};document.webkitExitFullscreen=document.exitFullscreen;
 });
 if(candidate)await context.route('**/adaptive-environment-television.css?*',r=>r.fulfill({contentType:'text/css',path:root+'i  a m/adaptive-environment-television.css'}));
 const page=await context.newPage();page.setDefaultTimeout(30000);page.on('pageerror',e=>result.errors.push(e.message));
 await page.goto('https://staging.universalmind.tv/vogue/iam/index.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>document.body.dataset.adaptiveSelectionSource==='no_checkin_random');
 result.selection=await page.locator('body').evaluate(e=>({...e.dataset}));
 await page.locator('[data-adaptive-play]').click();
 await page.locator('body.television-room-open').waitFor({state:'attached'});
 await page.locator('.global-nav-trigger').click();
 await page.locator('[data-nav-item="technology"]').first().click();
 await page.locator('[data-nav-subitem="technology-needs"]').first().click();
 await page.locator('[data-global-nav]').waitFor({state:'hidden'});
 await page.frameLocator('[data-television-page-frame]').locator('[data-tensor-open]').first().waitFor();
 for(const viewport of [{width:1470,height:956},{width:1440,height:1000},{width:834,height:1194}]) {
   await page.setViewportSize(viewport);
   await page.locator('.global-nav-trigger').hover();await page.waitForTimeout(1000);
   const geometry=await page.locator('.global-nav-trigger').evaluate(e=>{
     const label=e.querySelector('.global-nav-trigger__label');const a=e.getBoundingClientRect(),b=label.getBoundingClientRect();
     return {trigger:{x:a.x,y:a.y,width:a.width,height:a.height},label:{x:b.x,y:b.y,width:b.width,height:b.height},opacity:getComputedStyle(label).opacity};
   });
   result.viewports.push({viewport,...geometry});
   await page.screenshot({path:fileURLToPath(new URL(`${label}-${viewport.width}.png`,output))});
   assert.ok(geometry.trigger.width<=90,'Explore hit area stays aligned with the flower');
   assert.ok(geometry.label.x<150,'Explore rollover stays beside the top-left flower');
   assert.ok(Math.abs((geometry.trigger.y+geometry.trigger.height/2)-(geometry.label.y+geometry.label.height/2))<2,'Explore label is vertically centred on the flower');
   assert.equal(Number(geometry.opacity),1);
 }
 result.fullscreenRequestsSuppressed=await page.evaluate(()=>window.__qaFullscreenRequestsSuppressed||0);
 assert.deepEqual(result.errors,[]);result.passed=true;
} catch(error) {result.failure=error.stack;process.exitCode=1;}
finally {
 if(context){for(const page of context.pages())for(const frame of page.frames())await frame.evaluate(()=>document.querySelectorAll('audio,video').forEach(m=>m.pause())).catch(()=>{});await context.close();}
 await fs.rm(profile,{recursive:true,force:true});
 await fs.writeFile(new URL(label+'-tooltip.json',output),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
}
