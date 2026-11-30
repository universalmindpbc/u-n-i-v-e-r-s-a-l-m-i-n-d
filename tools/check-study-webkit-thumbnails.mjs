import {webkit} from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const out=new URL('../research/qa/study-handoff-20261201/',import.meta.url).pathname;
const browser=await webkit.launch({headless:true});
const report={engine:'Playwright WebKit',playback:'disabled before navigation; media requests blocked',checks:[]};
let page;
try{
 page=await browser.newPage({viewport:{width:1440,height:900}});
 await page.addInitScript(()=>{
  HTMLMediaElement.prototype.play=function(){return Promise.reject(new DOMException('Playback disabled for layout QA','NotAllowedError'));};
  Object.defineProperty(HTMLMediaElement.prototype,'autoplay',{get:()=>false,set:()=>{}});
  document.addEventListener('play',event=>event.target.pause(),true);
  Element.prototype.requestFullscreen=async()=>{};
  Element.prototype.webkitRequestFullscreen=async()=>{};
  HTMLVideoElement.prototype.webkitEnterFullscreen=()=>{};
  if(navigator.mediaDevices)navigator.mediaDevices.getUserMedia=async()=>{throw new Error('Camera and microphone disabled');};
 });
 await page.route('**/*',route=>{
  const r=route.request();
  if(r.resourceType()==='media'||/\.(?:mp4|m3u8|mp3|aac|m4s|ts)(?:\?|$)/i.test(r.url()))return route.abort();
  return route.continue();
 });
 for(const [entry,selector,count] of [['program','[data-program-channel-rail] img',5],['sex-ed','[data-sex-ed-shelf] img',16]]){
  await page.goto('https://staging.universalmind.tv/vogue/iam/index.html?study_return='+entry,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(({selector,count})=>{const imgs=[...document.querySelectorAll(selector)];return imgs.length>=count&&imgs.every(i=>i.complete&&i.naturalWidth>0);},{selector,count},{timeout:45000});
  assert.equal(await page.evaluate(()=>crossOriginIsolated),false);
  await page.waitForTimeout(2800);
  await page.screenshot({path:out+'webkit-'+entry+'.png'});
  const decoded=await page.locator(selector).count();
  report.checks.push({entry,decoded,url:page.url()});
  console.log(entry,decoded);
 }
 assert.ok(await page.evaluate(()=>[...document.querySelectorAll('video,audio')].every(v=>v.paused)));
 report.passed=true;
} catch(error){report.failure=error.message;throw error;}
finally{if(page)for(const frame of page.frames())await frame.evaluate(()=>document.querySelectorAll('video,audio').forEach(v=>v.pause())).catch(()=>{});await browser.close();await fs.writeFile(out+'webkit.json',JSON.stringify(report,null,2));}
