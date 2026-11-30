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
   if(['/vogue/iam/global-navigation.js','/vogue/iam/global-navigation.css','/vogue/iam/adaptive-environment-television.css'].includes(url.pathname))return route.fulfill({contentType:url.pathname.endsWith('.css')?'text/css':'text/javascript',body:await fs.readFile(root+'i  a m/'+url.pathname.split('/').pop())});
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
 await page.evaluate(()=>{
  window.__navEvents=[];
  document.addEventListener('click',e=>window.__navEvents.push({type:'click',target:e.target.outerHTML?.slice(0,250)}),true);
  document.addEventListener('keydown',e=>window.__navEvents.push({type:'key',key:e.key,target:e.target.outerHTML?.slice(0,250)}),true);
 });
 const more=page.locator('[data-nav-more]');
 result.before=await page.locator('[data-global-nav]').evaluate(e=>({hidden:e.getAttribute('aria-hidden'),classes:e.className,button:e.querySelector('[data-nav-more]').outerHTML}));
 await more.focus();await more.press('Enter');
 result.after=await page.locator('[data-global-nav]').evaluate(e=>({hidden:e.getAttribute('aria-hidden'),classes:e.className,button:e.querySelector('[data-nav-more]').outerHTML,events:window.__navEvents}));
 await page.screenshot({path:output+'menu-diagnostic.png'});
 console.log(JSON.stringify(result,null,2));
 assert.equal(await more.getAttribute('aria-expanded'),'true');
 await more.press('Space');assert.equal(await more.getAttribute('aria-expanded'),'false');

 result.layouts=[];
 for(const viewport of [{width:1440,height:1000},{width:390,height:844}]){
   await page.setViewportSize(viewport);
   assert.equal(await page.locator('[data-nav-more-items]').isVisible(),false);
   await page.screenshot({path:output+'menu-'+(candidate?'candidate':'staging')+'-'+viewport.width+'-compact.png'});
   result.buttonLayout=await more.evaluate(el=>({rect:el.getBoundingClientRect().toJSON(),display:getComputedStyle(el).display,visibility:getComputedStyle(el).visibility,html:el.outerHTML,rules:[...document.styleSheets].flatMap(sheet=>{try{return [...sheet.cssRules].filter(rule=>rule.selectorText&&el.matches(rule.selectorText)).map(rule=>({sheet:sheet.href,rule:rule.cssText}));}catch{return [];}})}));
   console.log(JSON.stringify(result.buttonLayout,null,2));
   await more.click();
   assert.equal(await more.getAttribute('aria-expanded'),'true');
   const contact=page.locator('[data-nav-item="contact"]');await contact.scrollIntoViewIfNeeded();
   const layout=await contact.evaluate(el=>({bottom:el.getBoundingClientRect().bottom,width:innerWidth,height:innerHeight,overflow:document.documentElement.scrollWidth>innerWidth}));
   assert.equal(layout.overflow,false);assert.ok(layout.bottom<viewport.height);
   await page.screenshot({path:output+'menu-'+(candidate?'candidate':'staging')+'-'+viewport.width+'-expanded.png'});
   result.layouts.push(layout);
   await page.keyboard.press('Escape');
   await page.locator('[data-global-nav]').waitFor({state:'hidden'});
   await page.locator('.global-nav-trigger').click();
   await page.locator('[data-global-nav]').waitFor({state:'visible'});
   assert.equal(await more.getAttribute('aria-expanded'),'false');
 }
 await page.goto('https://staging.universalmind.tv/iam/technology/',{waitUntil:'domcontentloaded'});
 await page.locator('[data-tensor-open]').first().waitFor({state:'visible'});
 assert.equal(await page.locator('[data-checkin-heart-rate]').isHidden(),true);
 await page.locator('[data-tensor-open]').first().click();
 await page.locator('.radar-frame.is-kernel-open').waitFor({state:'visible'});
 assert.equal(new URL(page.url()).pathname,'/iam/technology/');
 result.emptySessionBpmHidden=true;result.standaloneFramework=true;
 result.passed=true;
} catch(error){result.error=error.stack;process.exitCode=1;}
finally{if(context){for(const p of context.pages())for(const frame of p.frames())await Promise.race([frame.evaluate(()=>document.querySelectorAll('video,audio').forEach(m=>m.pause())).catch(()=>{}),new Promise(r=>setTimeout(r,1000))]);await context.close();}await fs.rm(profile,{recursive:true,force:true});await fs.writeFile(output+'menu-qa.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));}
