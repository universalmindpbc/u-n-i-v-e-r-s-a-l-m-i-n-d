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
 await context.addInitScript(()=>{let owner=null;Object.defineProperty(document,'fullscreenElement',{get:()=>owner,configurable:true});Element.prototype.requestFullscreen=function(){owner=this;document.dispatchEvent(new Event('fullscreenchange'));return Promise.resolve()};});
 const page=await context.newPage();page.on('pageerror',e=>result.errors.push(e.message));
 await page.goto(base,{waitUntil:'networkidle'});assert(await page.locator('#entry').isVisible());assert.equal(await page.locator('#entry button').innerText(),'invest');await page.click('#enter');
 assert.equal(await page.locator('.brand').innerText(),'universal mind');assert.equal(await page.locator('footer').count(),0);assert.equal(await page.locator('.home-copy .eyebrow,.chapter-heading .eyebrow').count(),0);assert.equal(await page.locator('.hero-flower').getAttribute('src'),'assets/entry-flower.png');assert.equal(await page.locator('link[rel="icon"]').getAttribute('href'),'/vogue/iam/favicon.png?v=iam-favicon-3');
 check('One correct header brand; repeated labels, footer address and padlock removed; existing flower and favicon preserved');
 for(const [width,height] of [[1440,1000],[390,844],[320,740],[844,390]]){
  await page.setViewportSize({width,height});
  for(const route of ['home','company','science','opportunity','access']){
   if(route==='home')await page.click('.brand');else{if(await page.locator('#menu-toggle').isVisible())await page.click('#menu-toggle');await page.locator('.primary-nav a[href="#'+route+'"]').click();}
   const state=await page.evaluate(()=>{const content=document.querySelector('#content'),active=document.querySelector('[data-page]:not([hidden])'),header=document.querySelector('.masthead'),text=document.body.innerText,rect=content.getBoundingClientRect(),flower=document.querySelector('.hero-flower');return{page:active.id,width:innerWidth,height:innerHeight,brandCount:(text.match(/universal mind/gi)||[]).length,slash:text.includes('universal/mind'),domain:text.includes('invest.universalmind.tv'),bodyWidth:document.body.scrollWidth,pageWidth:active.scrollWidth,contentWidth:content.clientWidth,contentBottom:rect.bottom,contentTop:rect.top,headerBottom:header.getBoundingClientRect().bottom,flowerLoaded:flower.complete&&flower.naturalWidth>0,rain:getComputedStyle(document.querySelector('.world')).display,fullscreen:document.fullscreenElement===document.documentElement};});
   assert.equal(state.brandCount,1,JSON.stringify(state));assert(!state.slash&&!state.domain);assert(state.bodyWidth<=width&&state.pageWidth<=state.contentWidth+1);assert(Math.abs(state.contentBottom-height)<2);assert(state.contentTop>=state.headerBottom-1);assert.equal(state.rain,'none');assert(state.fullscreen&&state.flowerLoaded);result.layouts.push(state);
   if([1440,390].includes(width)&&['home','company'].includes(route)){await page.waitForTimeout(200);await page.screenshot({path:fileURLToPath(new URL(`${width}-${route}.png`,out))});}
  }
 }
 check('Each of five pages displays Universal Mind once across desktop, mobile and landscape; removed footer space is reclaimed');
 await page.setViewportSize({width:390,height:844});await page.click('#menu-toggle');await page.keyboard.press('Escape');assert.equal(await page.locator('#menu-toggle').getAttribute('aria-expanded'),'false');await page.click('#sign-in-tab');await page.waitForSelector('#invitation');assert.equal((await page.locator('body').innerText()).match(/universal mind/gi).length,1);await page.click('#request-tab');assert(await page.locator('#request-form').isVisible());
 const standalone=await context.newPage();await standalone.goto(base+'room.php',{waitUntil:'networkidle'});assert.equal(await standalone.locator('.brand').innerText(),'universal mind');assert.equal((await standalone.locator('body').innerText()).match(/universal mind/gi).length,1);await standalone.close();
 check('Mobile menu and both access panels remain available; standalone invitation page uses the same corrected brand');
 assert.deepEqual(result.errors,[]);check('No JavaScript runtime errors');await context.close();
}finally{fs.writeFileSync(new URL('results.json',out),JSON.stringify(result,null,2));await browser.close();await server.close();}
