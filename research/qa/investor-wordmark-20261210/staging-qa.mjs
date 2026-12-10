import fs from 'node:fs';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {chromium} from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
const base='https://staging.universalmind.tv/invest/';
const out=new URL('./qa/',import.meta.url);fs.mkdirSync(out,{recursive:true});
const result={checks:[],languages:[],layouts:[],errors:[],nativeFullscreenInvoked:false,audioDisabled:true};
const server=await chromium.launchServer({headless:true,executablePath:'/Users/benkorbel/Library/Caches/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-mac-arm64/chrome-headless-shell',args:['--mute-audio']});
assert(server.process().spawnargs.includes('--mute-audio'));
const browser=await chromium.connect(server.wsEndpoint());
const check=text=>{result.checks.push(text);console.log('PASS '+text)};
const snapshot=page=>page.locator('.brand .wordmark').evaluate(mark=>{
 const active=mark.querySelector('.is-visible'),style=getComputedStyle(mark),rect=mark.getBoundingClientRect();
 return {lang:active?.lang,text:active?.textContent,dir:active?.dir,font:style.fontFamily,size:style.fontSize,weight:style.fontWeight,bold:getComputedStyle(mark.querySelector('strong')).fontWeight,width:rect.width,height:rect.height,x:rect.x,y:rect.y,opacity:active?getComputedStyle(active).opacity:null};
});
try {
 const context=await browser.newContext({viewport:{width:1440,height:1000}});
 await context.addInitScript(()=>{let owner=null;Object.defineProperty(document,'fullscreenElement',{get:()=>owner,configurable:true});Element.prototype.requestFullscreen=function(){owner=this;document.dispatchEvent(new Event('fullscreenchange'));return Promise.resolve()};});
 const page=await context.newPage();page.on('pageerror',e=>result.errors.push(e.message));
 await page.goto(base+'#home',{waitUntil:'networkidle'});
 for(const [lang,text,dir] of [['en','universalmind','ltr'],['zh','宇宙之心','ltr'],['ar','العقل الكلي','rtl'],['en','universalmind','ltr']]){
  await page.waitForFunction(lang=>{const e=document.querySelector('.brand .is-visible');return e?.lang===lang&&Number(getComputedStyle(e).opacity)>.99},lang,{timeout:14000});
  const state=await snapshot(page);assert.equal(state.text,text);assert.equal(state.dir,dir);assert.equal(state.size,'14px');assert.equal(state.weight,'100');assert.equal(state.bold,'700');assert.match(state.font,/Helvetica Neue/);
  result.languages.push(state);
  await page.screenshot({path:fileURLToPath(new URL('desktop-'+lang+'.png',out))});
  if(lang==='en'&&result.languages.length===1)await page.waitForTimeout(1000);
 }
 for(const state of result.languages)assert.equal(state.width,result.languages[0].width,'No wordmark width shift during rotation');
 check('Live English → Mandarin → Arabic → English cycle; exact existing names, correct direction, 100/700 weights, stable header width');
 assert.equal(await page.locator('.brand').getAttribute('aria-label'),'Universal Mind — home');
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.waitForTimeout(9500);
 assert.equal((await snapshot(page)).lang,'en');
 assert.equal(await page.locator('.brand .wordmark-language').first().evaluate(e=>getComputedStyle(e).transitionDuration),'0s');
 check('Changing reduced-motion preference stops rotation and retains the English wordmark');
 for(const [width,height,size] of [[1440,1000,'14px'],[390,844,'13px'],[320,740,'11px'],[844,390,'13px']]){
  await page.setViewportSize({width,height});
  for(const route of ['home','company','science','opportunity','access']){
   if(route==='home')await page.click('.brand');else{if(await page.locator('#menu-toggle').isVisible())await page.click('#menu-toggle');await page.locator('.primary-nav a[href="#'+route+'"]').click();}
   const state=await snapshot(page);assert.equal(state.size,size);assert.equal(state.text,'universalmind');
   const layout=await page.evaluate(()=>{const active=document.querySelector('[data-page]:not([hidden])'),content=document.querySelector('#content'),brand=document.querySelector('.brand').getBoundingClientRect(),controls=document.querySelector('.header-controls').getBoundingClientRect();return{route:active.id,width:innerWidth,height:innerHeight,bodyWidth:document.body.scrollWidth,pageWidth:active.scrollWidth,contentWidth:content.clientWidth,brandRight:brand.right,controlsLeft:controls.left,rain:getComputedStyle(document.querySelector('.world')).display,brandCount:[...document.querySelectorAll('[data-wordmark]')].filter(e=>e.checkVisibility()).length};});
   assert(layout.bodyWidth<=width&&layout.pageWidth<=layout.contentWidth+1);assert(layout.brandRight<layout.controlsLeft);assert.equal(layout.rain,'none');assert.equal(layout.brandCount,1);result.layouts.push({...layout,fontSize:state.size});
  }
  if(width===390){await page.click('.brand');await page.waitForTimeout(400);await page.screenshot({path:fileURLToPath(new URL('mobile-home.png',out))});}
 }
 check('All five destinations retain navigation and fit desktop, mobile and landscape; previous wordmark font sizes preserved');
 await page.setViewportSize({width:390,height:844});await page.goto(base,{waitUntil:'networkidle'});
 assert(await page.locator('#entry').isVisible());assert.equal(await page.locator('.access-title .is-visible').textContent(),'universalmind');
 assert.equal(await page.locator('.access-title .wordmark').evaluate(e=>getComputedStyle(e).fontSize),'15px');
 await page.click('#enter');assert(await page.locator('#home').isVisible());assert(await page.locator('#fullscreen').isHidden());
 assert.equal(await page.locator('.hero-flower').getAttribute('src'),'assets/entry-flower.png');assert.equal(await page.locator('footer').count(),0);
 assert.equal(await page.locator('link[rel="icon"]').getAttribute('href'),'/vogue/iam/favicon.png?v=iam-favicon-3');
 await page.click('#menu-toggle');await page.keyboard.press('Escape');assert.equal(await page.locator('#menu-toggle').getAttribute('aria-expanded'),'false');
 await page.click('#menu-toggle');await page.locator('.primary-nav a[href="#access"]').click();await page.click('#sign-in-tab');await page.waitForSelector('#invitation');await page.click('#request-tab');assert(await page.locator('#request-form').isVisible());
 check('Splash and enter journey, simulated fullscreen, flower, favicon, mobile menu and both access panels preserved');
 await page.goto(base+'room.php',{waitUntil:'networkidle'});assert.equal((await snapshot(page)).text,'universalmind');assert(await page.locator('#invitation').isVisible());
 check('Standalone invitation page carries the same wordmark and retains its sign-in form');
 assert.deepEqual(result.errors,[]);check('No JavaScript runtime errors');await context.close();
} finally {fs.writeFileSync(new URL('results.json',out),JSON.stringify(result,null,2));await browser.close();await server.close();}
