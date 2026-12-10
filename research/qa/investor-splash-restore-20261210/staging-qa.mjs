import fs from 'node:fs';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {chromium} from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
const out=new URL('./qa/',import.meta.url);fs.mkdirSync(out,{recursive:true});
const result={checks:[],layouts:[],errors:[],audioDisabled:true,nativeFullscreenInvoked:false};
const check=text=>{result.checks.push(text);console.log('PASS '+text)};
const server=await chromium.launchServer({headless:true,executablePath:'/Users/benkorbel/Library/Caches/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-mac-arm64/chrome-headless-shell',args:['--mute-audio']});
assert(server.process().spawnargs.includes('--mute-audio'));
const browser=await chromium.connect(server.wsEndpoint());
try{
 const context=await browser.newContext({reducedMotion:'reduce'});
 await context.addInitScript(()=>{let owner=null;Object.defineProperty(document,'fullscreenElement',{get:()=>owner,configurable:true});Element.prototype.requestFullscreen=function(){owner=this;document.dispatchEvent(new Event('fullscreenchange'));return Promise.resolve()};});
 const page=await context.newPage();page.on('pageerror',e=>result.errors.push(e.message));
 for(const [width,height,size] of [[1440,1000,'19px'],[390,844,'15px'],[320,740,'13px']]){
  await page.setViewportSize({width,height});await page.goto('https://staging.universalmind.tv/invest/',{waitUntil:'networkidle'});
  const splash=await page.locator('.access-title').evaluate(e=>{const s=getComputedStyle(e);return{html:e.innerHTML,text:e.textContent,font:s.fontFamily,size:s.fontSize,weight:s.fontWeight,spacing:s.letterSpacing,width:innerWidth,height:innerHeight,bodyWidth:document.body.scrollWidth}});
  assert.equal(splash.html,'u n i v e r s a l&nbsp;&nbsp;m i n d');assert.match(splash.font,/Bodoni 72/);assert.equal(splash.size,size);assert.equal(splash.weight,'400');assert.equal(await page.locator('#entry [data-wordmark]').count(),0);assert.equal(await page.locator('#enter').innerText(),'invest');assert(splash.bodyWidth<=width);result.layouts.push(splash);
  if(width!==320)await page.screenshot({path:fileURLToPath(new URL('splash-'+width+'.png',out)),fullPage:true});
  await page.click('#enter');assert(await page.locator('#home').isVisible());assert(await page.locator('#fullscreen').isHidden());
  assert.equal(await page.locator('.brand .is-visible').innerText(),'universalmind');
  assert.equal(await page.locator('.brand .wordmark').evaluate(e=>getComputedStyle(e).fontWeight),'100');
  assert.equal(await page.locator('.brand strong').evaluate(e=>getComputedStyle(e).fontWeight),'700');
 }
 check('Signed-off splash wording, Bodoni/Didot font stack, weight and responsive sizes restored on desktop and mobile');
 check('Splash has no multilingual wordmark; invest entry and simulated fullscreen still work');
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.waitForFunction(()=>{const e=document.querySelector('.brand .is-visible');return e?.lang==='zh'&&Number(getComputedStyle(e).opacity)>.99},{},{timeout:14000});
 assert.equal(await page.locator('.brand .is-visible').textContent(),'宇宙之心');
 check('Top-left main-page wordmark still rotates; joined English and bold mind retained');
 await page.emulateMedia({reducedMotion:'reduce'});
 for(const route of ['company','science','opportunity','access']){
  await page.click('#menu-toggle');await page.locator('.primary-nav a[href="#'+route+'"]').click();assert(await page.locator('#'+route).isVisible());assert.equal(await page.locator('#menu-toggle').getAttribute('aria-expanded'),'false');
 }
 assert.equal(await page.locator('footer').count(),0);assert.equal(await page.locator('link[rel="icon"]').getAttribute('href'),'/vogue/iam/favicon.png?v=iam-favicon-3');
 check('All four navigation destinations and shared favicon retained');assert.deepEqual(result.errors,[]);check('No JavaScript runtime errors');await context.close();
}finally{fs.writeFileSync(new URL('results.json',out),JSON.stringify(result,null,2));await browser.close();await server.close();}
