import {fileURLToPath} from 'node:url';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {chromium} from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
const out=new URL('./qa/',import.meta.url);fs.mkdirSync(out,{recursive:true});
const results={checks:[],browserErrors:[],consoleErrors:[],requestsFailed:[]};
const server=await chromium.launchServer({headless:true,executablePath:'/Users/benkorbel/Library/Caches/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-mac-arm64/chrome-headless-shell',args:['--mute-audio']});
assert(server.process().spawnargs.includes('--mute-audio'));
const browser=await chromium.connect(server.wsEndpoint());
const check=(name)=>{results.checks.push(name);console.log('PASS '+name)};
async function context(options={}){
 const ctx=await browser.newContext({viewport:{width:1440,height:1000},...options});
 await ctx.addInitScript(()=>{
  let owner=null;window.qaFullscreenRequests=0;
  Object.defineProperty(document,'fullscreenElement',{configurable:true,get:()=>owner});
  Element.prototype.requestFullscreen=function(){window.qaFullscreenRequests++;owner=this;document.dispatchEvent(new Event('fullscreenchange'));return Promise.resolve()};
  Element.prototype.webkitRequestFullscreen=Element.prototype.requestFullscreen;
  document.exitFullscreen=()=>{owner=null;document.dispatchEvent(new Event('fullscreenchange'));return Promise.resolve()};
  document.webkitExitFullscreen=document.exitFullscreen;
 });
 return ctx;
}
function watch(page){page.on('pageerror',e=>results.browserErrors.push(e.message));page.on('console',m=>{if(m.type()==='error')results.consoleErrors.push(m.text())});page.on('requestfailed',r=>results.requestsFailed.push({url:r.url(),error:r.failure()?.errorText}));}
async function rain(page,moving=true){
 const get=()=>page.locator('canvas').evaluate(c=>({image:c.toDataURL(),r:JSON.stringify(c.getBoundingClientRect()),width:innerWidth,height:innerHeight,status:c.dataset.rainStatus}));
 const before=await get();await page.waitForTimeout(300);const after=await get();
 assert.equal(before.image===after.image,!moving,'rain motion state');
 const r=JSON.parse(after.r);assert(r.x<=0&&r.y<=0&&r.width>=after.width&&r.height>=after.height,'rain covers viewport');
}
try{
 let ctx=await context(),page=await ctx.newPage();watch(page);
 const response=await page.goto('https://staging.universalmind.tv/invest/',{waitUntil:'networkidle'});assert.equal(response.status(),200);
 await page.waitForFunction(()=>document.querySelector('canvas')?.dataset.rainStatus==='running');await rain(page);
 assert.equal(await page.locator('#entry h1').innerText(),'Invest in\nhuman potential.');
 assert.match(await page.locator('#entry .corporate-descriptor').innerText(),/A PUBLIC BENEFIT CORPORATION/i);
 await page.screenshot({path:fileURLToPath(new URL('desktop-entrance.png',out))});check('Desktop entrance: approved headline, descriptor and original rain cover the viewport');
 await page.click('#enter');assert.equal(await page.evaluate(()=>window.qaFullscreenRequests),1);assert.equal(await page.evaluate(()=>document.fullscreenElement===document.documentElement),true);assert.equal(await page.locator('#experience').isVisible(),true);await rain(page);
 await page.screenshot({path:fileURLToPath(new URL('desktop-home.png',out))});check('Enter requests document fullscreen synchronously; simulated fullscreen retains the rain');
 for(const id of ['company','science','opportunity','access']){
  await page.click('.destinations a[href="#'+id+'"]');await page.waitForSelector('#'+id+'[open]');
  assert.equal(await page.locator('#experience').evaluate(e=>getComputedStyle(e).visibility),'hidden');
  assert.equal(await page.locator('#'+id).evaluate(e=>getComputedStyle(e).backgroundColor),'rgba(0, 0, 0, 0)');
  await rain(page);assert.equal(await page.evaluate(()=>document.fullscreenElement===document.documentElement),true);
  assert.equal(await page.locator('#'+id).evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);
  if(id==='company'||id==='opportunity')await page.screenshot({path:fileURLToPath(new URL('desktop-'+id+'.png',out))});
  await page.click('#motion');await rain(page,false);await page.click('#motion');
  await page.keyboard.press('Escape');assert.equal(await page.locator('#experience').isVisible(),true);
 }
 check('All four destinations: transparent full-viewport chapters, live original rain, pause and Escape, no fullscreen loss');
 await page.click('.destinations a[href="#access"]');await page.click('#open-data-room');await page.waitForSelector('#private-view input[name="invitation"]');
 assert.match(page.url(),/#data-room$/);await page.fill('#invitation','a'.repeat(64));await page.click('#private-view button[type="submit"]');await page.waitForSelector('#private-view #access-error');
 assert.equal(await page.locator('#access-error').textContent(),'password not recognised');assert.equal(await page.evaluate(()=>document.fullscreenElement===document.documentElement),true);await rain(page);
 check('Private password gate and invalid-password response work inside the rain experience without navigation');
 await ctx.close();
 for(const [width,height] of [[390,844],[320,740],[844,390]]){
  ctx=await context({viewport:{width,height}});page=await ctx.newPage();watch(page);await page.goto('https://staging.universalmind.tv/invest/',{waitUntil:'networkidle'});await rain(page);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);await page.click('#enter');
  for(const id of ['company','science','opportunity','access']){await page.click('.destinations a[href="#'+id+'"]');assert.equal(await page.locator('#'+id).evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);await page.keyboard.press('Escape');}
  await page.screenshot({path:fileURLToPath(new URL('home-'+width+'x'+height+'.png',out))});await ctx.close();
 }
 check('390×844, 320×740 and 844×390 layouts: all destinations accessible without horizontal overflow');
 ctx=await context({reducedMotion:'reduce'});page=await ctx.newPage();watch(page);await page.goto('https://staging.universalmind.tv/invest/',{waitUntil:'networkidle'});await rain(page,false);await page.click('#enter');await rain(page,false);assert.equal(await page.locator('.cinematic-stills').evaluate(e=>getComputedStyle(e).display),'none');await ctx.close();check('Reduced motion: static original rain and no crossfades');
 ctx=await context();page=await ctx.newPage();watch(page);await page.goto('https://staging.universalmind.tv/invest/room.php',{waitUntil:'networkidle'});await rain(page);assert.equal(await page.locator('[data-private-view] input').count(),2);await ctx.close();check('Standalone private-access page loads with original rain');
 assert.deepEqual(results.browserErrors,[]);check('No JavaScript runtime errors');
}finally{fs.writeFileSync(new URL('results.json',out),JSON.stringify(results,null,2));await browser.close();await server.close();}
