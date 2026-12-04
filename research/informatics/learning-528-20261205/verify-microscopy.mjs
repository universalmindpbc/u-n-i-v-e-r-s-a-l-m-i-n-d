import {chromium} from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
const root=path.resolve(import.meta.dirname,'../../..'),live=process.argv.includes('--live'),origin='https://staging.universalmind.tv',out=import.meta.dirname;
const server=await chromium.launchServer({headless:true,args:['--mute-audio','--autoplay-policy=user-gesture-required']});assert(server.process().spawnargs.includes('--mute-audio'));
const browser=await chromium.connect(server.wsEndpoint());const results=[];
try{
for(const [width,motion] of [[1440,'no-preference'],[390,'reduce'],[320,'reduce']]){
const c=await browser.newContext({viewport:{width,height:1000},reducedMotion:motion});
if(!live)await c.route(origin+'/informatics/**',async route=>{let rel=decodeURIComponent(new URL(route.request().url()).pathname).replace('/informatics/','');if(rel.endsWith('/'))rel+='index.html';try{const file=path.join(root,'Informatics',rel);await route.fulfill({body:await fs.readFile(file),contentType:({'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json'})[path.extname(file)]||'application/octet-stream'});}catch{await route.fallback();}});
const page=await c.newPage();await page.goto(origin+'/informatics/research/learning/528-hz/',{waitUntil:'networkidle'});
const delivery=await page.locator('#delivery').innerText();assert(delivery.includes('Universal Mind uses isochronic tones'));assert(!/binaural/i.test(delivery));assert.equal(await page.locator('.isochronic').count(),1);
await page.locator('.micro-screen').scrollIntoViewIfNeeded();await page.waitForFunction(()=>document.querySelector('.micro-screen').dataset.ready==='true',null,{timeout:45000});
const f=page.frames().find(f=>f.url().includes('860593ea633f94341a2da5e39b8835ce/iframe'));assert(f);
await f.waitForFunction(()=>{const v=document.querySelector('video');return v&&v.readyState>=2&&v.videoWidth>0;},null,{timeout:30000});
if(motion==='reduce'){assert(await f.locator('video').evaluate(v=>v.paused));await page.locator('#micro-toggle').click();}
await f.waitForFunction(()=>{const v=document.querySelector('video');return !v.paused&&v.currentTime>.5;},null,{timeout:15000});
assert(await f.locator('video').evaluate(v=>v.muted));assert.match(await page.locator('#micro-toggle').innerText(),/Pause film/);
await page.locator('#micro-toggle').click();await f.waitForFunction(()=>document.querySelector('video').paused);assert.match(await page.locator('#micro-toggle').innerText(),/Play film/);
if(width===1440){await page.locator('#micro-toggle').click();await f.locator('video').evaluate(v=>{v.currentTime=v.duration-.6;});await f.waitForFunction(()=>document.querySelector('video').currentTime<3,null,{timeout:7000});await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));console.log('offscreen',await page.locator('.micro-screen').boundingBox());await page.waitForFunction(()=>document.querySelector('.micro-screen').dataset.inView==='false',null,{timeout:5000});console.log('visibility',await page.locator('.micro-screen').getAttribute('data-in-view'));await f.waitForFunction(()=>document.querySelector('video').paused,null,{timeout:5000});await page.locator('.micro-screen').scrollIntoViewIfNeeded();await f.waitForFunction(()=>!document.querySelector('video').paused);await page.locator('#micro-toggle').click();}
await page.locator('#microdroplets').screenshot({path:path.join(out,`${live?'live':'candidate'}-microscopy-${width}.png`)});
assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
const media=await f.locator('video').evaluate(v=>({duration:v.duration,width:v.videoWidth,height:v.videoHeight,muted:v.muted,paused:v.paused}));results.push({width,reducedMotion:motion==='reduce',passed:true,media});
for(const p of c.pages())for(const frame of p.frames())await frame.evaluate(()=>document.querySelectorAll('video,audio').forEach(v=>v.pause())).catch(()=>{});await c.close();
}
}finally{await browser.close();await server.close();await fs.writeFile(path.join(out,`${live?'live':'candidate'}-microscopy.json`),JSON.stringify(results,null,2));}
console.log(JSON.stringify(results));
