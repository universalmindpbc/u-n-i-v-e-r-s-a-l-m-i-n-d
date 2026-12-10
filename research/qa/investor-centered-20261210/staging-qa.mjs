import fs from 'node:fs';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {chromium} from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
const base='https://staging.universalmind.tv/invest/';
const out=new URL('./qa/',import.meta.url);fs.mkdirSync(out,{recursive:true});
const result={checks:[],layouts:[],errors:[],nativeFullscreenInvoked:false,audioDisabled:true};
const server=await chromium.launchServer({headless:true,executablePath:'/Users/benkorbel/Library/Caches/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-mac-arm64/chrome-headless-shell',args:['--mute-audio']});assert(server.process().spawnargs.includes('--mute-audio'));
const browser=await chromium.connect(server.wsEndpoint());
const check=text=>{result.checks.push(text);console.log('PASS '+text)};
try{
 const context=await browser.newContext({viewport:{width:1440,height:1000}});
 await context.addInitScript(()=>{let owner=null;Object.defineProperty(document,'fullscreenElement',{get:()=>owner,configurable:true});Element.prototype.requestFullscreen=function(){owner=this;document.dispatchEvent(new Event('fullscreenchange'));return Promise.resolve()};document.exitFullscreen=()=>{owner=null;document.dispatchEvent(new Event('fullscreenchange'));return Promise.resolve()};});
 const page=await context.newPage();const requests=[];page.on('pageerror',err=>result.errors.push(err.message));page.on('request',req=>requests.push(req.url()));
 await page.goto(base,{waitUntil:'networkidle'});
 assert.equal(await page.locator('#entry').isVisible(),true);assert.equal(await page.locator('#entry button').innerText(),'invest');assert.equal(await page.locator('#entry img').count(),1);assert.equal(await page.locator('[data-rain-canvas]').getAttribute('data-rain-status'),'running');
 assert(!await page.locator('#entry').innerText().then(x=>x.includes('human potential')));
 await page.screenshot({path:fileURLToPath(new URL('splash-desktop.png',out))});
 check('Original splash still has the flower, name, invest button and working rain');
 assert.equal(await page.locator('link[rel="icon"]').getAttribute('href'),'/vogue/iam/favicon.png?v=iam-favicon-3');assert.equal(await page.locator('link[rel="apple-touch-icon"]').getAttribute('href'),'/vogue/iam/apple-touch-icon.png?v=iam-favicon-3');
 await page.click('#enter');await page.waitForTimeout(200);
 assert(await page.locator('#fullscreen').isHidden());
 assert(await page.locator('.world').isHidden());assert.equal(await page.locator('[data-rain-canvas]').getAttribute('data-rain-status'),'paused');assert.equal(await page.locator('#experience img').count(),0);assert.equal(await page.locator('nav').count(),1);assert.equal(await page.locator('nav a').count(),4);
 check('Main experience has no rain or images and exactly one four-destination navigation');
 await page.evaluate(()=>document.exitFullscreen());assert(await page.locator('#fullscreen').isVisible());await page.click('#fullscreen');assert(await page.locator('#fullscreen').isHidden());
 check('Expand control hides in simulated fullscreen and returns on exit');
 for(const [width,height] of [[1440,1000],[1920,1080],[390,844],[320,740],[844,390]]){
  await page.setViewportSize({width,height});
  for(const route of ['home','company','science','opportunity','access']){
   if(route==='home')await page.click('.brand');else await page.locator('.chapter-index a[href="#'+route+'"]').click();
   const layout=await page.evaluate(()=>{const content=document.querySelector('#content'),nav=document.querySelector('.chapter-index'),active=document.querySelector('[data-page]:not([hidden])'),heading=active.querySelector('h1');const rect=heading.getBoundingClientRect(),c=content.getBoundingClientRect(),n=nav.getBoundingClientRect();return{route:active.id,width:innerWidth,height:innerHeight,bodyWidth:document.body.scrollWidth,activeWidth:active.scrollWidth,contentWidth:content.clientWidth,contentBottom:c.bottom,navTop:n.top,navBottom:n.bottom,headingOffset:Math.abs((rect.left+rect.right)/2-(c.left+c.right)/2),mainImages:document.querySelectorAll('#experience img').length,navColumns:getComputedStyle(nav).gridTemplateColumns.split(' ').length,rain:getComputedStyle(document.querySelector('.world')).display,fullscreen:document.fullscreenElement===document.documentElement};});
   assert(layout.bodyWidth<=width);assert(layout.activeWidth<=layout.contentWidth+1);assert(layout.contentBottom<=layout.navTop+1);assert(layout.navBottom<height);assert.equal(layout.navColumns,2);assert.equal(layout.mainImages,0);assert.equal(layout.rain,'none');assert.equal(layout.fullscreen,true);assert(layout.headingOffset<2,JSON.stringify(layout));
   if(route!=='home')assert.equal(await page.locator('.chapter-index a[aria-current="page"]').count(),1);
   result.layouts.push(layout);
   if((width===1440||width===390)&&['home','company','science','opportunity','access'].includes(route))await page.screenshot({path:fileURLToPath(new URL(`${width}-${route}.png`,out))});
  }
 }
 check('All destinations fit at five desktop, mobile and landscape sizes; centred headings and one two-column navigation verified');
 await page.setViewportSize({width:1440,height:1000});await page.click('.chapter-index a[href="#company"]');await page.click('.chapter-index a[href="#science"]');await page.goBack();await page.waitForSelector('#company:not([hidden])');assert.equal(await page.evaluate(()=>document.fullscreenElement===document.documentElement),true);
 await page.locator('#company details').nth(1).locator('summary').click();assert(await page.locator('#company details').nth(1).getAttribute('open')!==null);
 await page.click('.chapter-index a[href="#opportunity"]');await page.click('[data-participate="government"]');assert(await page.locator('input[value="government"]').isChecked());await page.click('#request-submit');assert.equal(await page.evaluate(()=>document.querySelector('#request-name').validity.valueMissing),true);
 await page.click('#sign-in-tab');await page.waitForSelector('#invitation');await page.fill('#invitation','0'.repeat(64));await page.click('#private-view button[type="submit"]');await page.waitForFunction(()=>document.querySelector('#private-view [role="alert"]')?.textContent.includes('not recognised'));await page.click('#request-tab');await page.keyboard.press('ArrowRight');assert(await page.locator('#sign-in-panel').isVisible());
 check('Browser Back, content details, funding-pathway selection, required fields and invitation error handling remain functional');
 const token=await context.request.get(base+'request.php');assert.equal(token.status(),200);assert.match((await token.json()).csrf,/^[a-f0-9]{64}$/);
 const standalone=await context.newPage();await standalone.goto(base+'room.php');assert.equal(await standalone.locator('canvas,img').count(),0);assert.equal(await standalone.locator('link[rel="icon"]').getAttribute('href'),'/vogue/iam/favicon.png?v=iam-favicon-3');await standalone.close();
 check('Existing request endpoint responds; standalone invitation page is monochrome and uses the shared favicon');
 assert(!requests.some(url=>/portrait-|neural-field|neurons\.jpg|humanity\.jpg|microscopy\.jpg/.test(url)));assert.deepEqual(result.errors,[]);
 check('No photographic requests or JavaScript runtime errors');
 await context.close();
 const reduced=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});await reduced.addInitScript(()=>{Element.prototype.requestFullscreen=()=>Promise.reject(new Error('Fullscreen unavailable'));});const quiet=await reduced.newPage();await quiet.goto(base);assert.equal(await quiet.locator('[data-rain-canvas]').getAttribute('data-rain-status'),'static');await quiet.click('#enter');assert(await quiet.locator('#experience').isVisible());assert(await quiet.locator('.world').isHidden());await quiet.goBack();await quiet.waitForSelector('#entry:not([hidden])');assert.equal(await quiet.locator('[data-rain-canvas]').getAttribute('data-rain-status'),'static');await reduced.close();
 check('Reduced-motion splash and rejected fullscreen request retain a working main experience');
}finally{fs.writeFileSync(new URL('results.json',out),JSON.stringify(result,null,2));await browser.close();await server.close();}
