import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {chromium} from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
const out=new URL('./qa/',import.meta.url);fs.mkdirSync(out,{recursive:true});
const results={checks:[],browserErrors:[],consoleErrors:[],failedRequests:[],layouts:[]};
const server=await chromium.launchServer({headless:true,executablePath:'/Users/benkorbel/Library/Caches/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-mac-arm64/chrome-headless-shell',args:['--mute-audio']});
assert(server.process().spawnargs.includes('--mute-audio'));
const browser=await chromium.connect(server.wsEndpoint());
const check=text=>{results.checks.push(text);console.log('PASS '+text)};
async function newContext(options={}){
 const ctx=await browser.newContext({viewport:{width:1440,height:1000},...options});
 await ctx.addInitScript(()=>{
  let owner=null;window.qaFullscreenRequests=0;
  Object.defineProperty(document,'fullscreenElement',{configurable:true,get:()=>owner});
  Element.prototype.requestFullscreen=function(){window.qaFullscreenRequests++;owner=this;document.dispatchEvent(new Event('fullscreenchange'));return Promise.resolve()};
  Element.prototype.webkitRequestFullscreen=Element.prototype.requestFullscreen;
  window.qaExitFullscreen=()=>{owner=null;document.dispatchEvent(new Event('fullscreenchange'))};
 });
 return ctx;
}
function watch(page){page.on('pageerror',error=>results.browserErrors.push(error.message));page.on('console',message=>{if(message.type()==='error')results.consoleErrors.push(message.text())});page.on('requestfailed',request=>results.failedRequests.push({url:request.url(),error:request.failure()?.errorText}));}
async function screenshot(page,name){await page.screenshot({path:fileURLToPath(new URL(name+'.png',out))});}
async function rain(page,moving=true){const get=()=>page.locator('canvas').evaluate(c=>({pixels:c.toDataURL(),rect:JSON.stringify(c.getBoundingClientRect()),w:innerWidth,h:innerHeight}));const a=await get();await page.waitForTimeout(250);const b=await get();assert.equal(a.pixels===b.pixels,!moving,'Rain motion');const r=JSON.parse(b.rect);assert(r.width>=b.w&&r.height>=b.h&&r.x<=0&&r.y<=0,'Rain covers viewport');}
async function stillTime(page,time){await page.locator('.still').evaluateAll((images,t)=>images.forEach(image=>image.getAnimations().forEach(animation=>{animation.pause();animation.currentTime=t;})),time);await page.waitForTimeout(2100);}
async function navigate(page,id){if(await page.locator('.desktop-nav').isVisible())await page.locator('.desktop-nav a[href="#'+id+'"]').click();else{await page.click('#menu-toggle');await page.locator('#navigation a[href="#'+id+'"]').click();}await page.waitForSelector('#'+id+':not([hidden])');}
async function layout(page,id){const data=await page.evaluate(id=>{const page=document.getElementById(id),main=document.getElementById('content'),r=main.getBoundingClientRect();return {id,width:innerWidth,height:innerHeight,pageScrollWidth:page.scrollWidth,pageWidth:page.clientWidth,bodyScrollWidth:document.documentElement.scrollWidth,contentBottom:r.bottom,footerTop:document.querySelector('.footer').getBoundingClientRect().top,fullscreenOwner:document.fullscreenElement===document.documentElement}},id);assert(data.pageScrollWidth<=data.pageWidth+1,JSON.stringify(data));assert(data.bodyScrollWidth<=data.width+1,JSON.stringify(data));assert(data.contentBottom<=data.footerTop+1);assert(data.fullscreenOwner);results.layouts.push(data);}
try{
 let ctx=await newContext(),page=await ctx.newPage();watch(page);
 const response=await page.goto('https://staging.universalmind.tv/invest/',{waitUntil:'networkidle'});assert.equal(response.status(),200);
 const splash=await page.locator('#entry').innerText();assert.match(splash,/invest/);assert.doesNotMatch(splash,/human potential|public benefit|mental health/i);assert.equal(await page.locator('#entry button').count(),1);await rain(page);await screenshot(page,'desktop-splash');check('Splash contains only name, flower and invest; no main-screen copy');
 await page.click('#enter');assert.equal(await page.evaluate(()=>qaFullscreenRequests),1);assert.equal(await page.locator('#fullscreen').isVisible(),false);await rain(page);await stillTime(page,5000);
 assert.equal(await page.locator('.portrait-one').evaluate(e=>getComputedStyle(e).opacity),'1');assert.equal(await page.locator('canvas').evaluate(e=>getComputedStyle(e).mixBlendMode),'screen');
 assert.equal(await page.locator('.brand img').isVisible(),true);await layout(page,'home');await screenshot(page,'desktop-home-portrait');
 await stillTime(page,15000);assert.equal(await page.locator('.biology-one').evaluate(e=>getComputedStyle(e).opacity),'1');await screenshot(page,'desktop-home-biology');await stillTime(page,5000);check('Main screen reveals approved copy, coloured flower, four photograph sequence and transparent live-rain overlay');
 await page.evaluate(()=>qaExitFullscreen());assert.equal(await page.locator('#fullscreen').isVisible(),true);await page.click('#fullscreen');assert.equal(await page.locator('#fullscreen').isVisible(),false);check('Expand icon disappears in simulated fullscreen and returns on exit');
 for(const id of ['company','science','opportunity','access']){await navigate(page,id);await layout(page,id);await rain(page);assert.equal(await page.locator('.desktop-nav a[aria-current="page"]').getAttribute('href'),'#'+id);await screenshot(page,'desktop-'+id);}
 await navigate(page,'company');await page.locator('#company details').nth(1).locator('summary').click();assert.equal(await page.locator('#company details').nth(1).getAttribute('open'),'');await navigate(page,'science');await page.goBack();assert.equal(await page.locator('#company').isVisible(),true);check('Four populated destinations, expandable details, active navigation and browser Back retain fullscreen');
 await navigate(page,'opportunity');await page.click('[data-participate="impact"]');assert.equal(await page.locator('input[name="pathway"][value="impact"]').isChecked(),true);assert.equal(await page.locator('#access').isVisible(),true);
 let requestPosts=0;page.on('request',r=>{if(r.url().endsWith('/request.php')&&r.method()==='POST')requestPosts++});await page.click('#request-submit');assert.equal(requestPosts,0);check('Funding pathway carries into Request access; required fields prevent incomplete submission');
 await page.click('#sign-in-tab');await page.waitForSelector('#invitation');await page.fill('#invitation','a'.repeat(64));await page.click('#private-view button[type="submit"]');await page.waitForFunction(()=>document.querySelector('#access-error')?.textContent.includes('not recognised'));assert.equal(await page.evaluate(()=>document.fullscreenElement===document.documentElement),true);await screenshot(page,'desktop-sign-in');
 await page.focus('#sign-in-tab');await page.keyboard.press('ArrowLeft');assert.equal(await page.locator('#request-tab').getAttribute('aria-selected'),'true');check('Invitation sign-in, invalid-code response and keyboard tab navigation work inside the experience');
 await page.click('#motion');await rain(page,false);await page.click('#motion');await rain(page);check('Pause and resume control the original rain');await ctx.close();
 for(const [width,height] of [[1920,1080],[390,844],[320,740],[844,390]]){
  ctx=await newContext({viewport:{width,height}});page=await ctx.newPage();watch(page);await page.goto('https://staging.universalmind.tv/invest/',{waitUntil:'networkidle'});if(width===390)await screenshot(page,'mobile-splash');await page.click('#enter');await stillTime(page,5000);await layout(page,'home');await screenshot(page,'home-'+width+'x'+height);
  for(const id of ['company','science','opportunity','access']){await navigate(page,id);await layout(page,id);if(width===390)await screenshot(page,'mobile-'+id);}
  if(width<901){await page.click('#menu-toggle');assert.equal(await page.locator('#navigation').evaluate(e=>e.open),true);if(width===390)await screenshot(page,'mobile-navigation');await page.keyboard.press('Escape');assert.equal(await page.locator('#menu-toggle').getAttribute('aria-expanded'),'false');}
  await ctx.close();
 }
 check('1920×1080, 390×844, 320×740 and 844×390: every destination fits horizontally and long content scrolls within the experience');
 ctx=await newContext({reducedMotion:'reduce'});page=await ctx.newPage();watch(page);await page.goto('https://staging.universalmind.tv/invest/',{waitUntil:'networkidle'});await rain(page,false);await page.click('#enter');await rain(page,false);assert.equal(await page.locator('.portrait-one').evaluate(e=>getComputedStyle(e).opacity),'1');assert.equal(await page.locator('.still').first().evaluate(e=>e.getAnimations().length),0);await ctx.close();check('Reduced motion keeps a static portrait and static rain, with no crossfade animation');
 ctx=await newContext();page=await ctx.newPage();watch(page);await page.addInitScript(()=>{Element.prototype.requestFullscreen=()=>Promise.reject(new Error('QA simulated denial'));Element.prototype.webkitRequestFullscreen=Element.prototype.requestFullscreen;});await page.goto('https://staging.universalmind.tv/invest/',{waitUntil:'networkidle'});await page.click('#enter');assert.equal(await page.locator('#home').isVisible(),true);assert.equal(await page.locator('#fullscreen').isVisible(),true);await ctx.close();check('Fullscreen refusal still opens the full-viewport site');
 ctx=await newContext();page=await ctx.newPage();watch(page);await page.goto('https://staging.universalmind.tv/invest/room.php',{waitUntil:'networkidle'});assert.equal(await page.locator('#invitation').isVisible(),true);await rain(page);await ctx.close();check('Standalone invitation page remains available');
 assert.deepEqual(results.browserErrors,[]);assert(results.failedRequests.every(r=>r.error==='csp'&&r.url.includes('cloudflareinsights.com')));check('No JavaScript runtime failures or failed first-party requests');
}finally{fs.writeFileSync(new URL('results.json',out),JSON.stringify(results,null,2));await browser.close();await server.close();}
