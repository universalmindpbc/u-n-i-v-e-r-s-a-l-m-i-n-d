import {chromium} from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const server=await chromium.launchServer({headless:true,executablePath:'/Users/benkorbel/Library/Caches/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-mac-arm64/chrome-headless-shell',args:['--mute-audio','--disable-background-networking','--autoplay-policy=user-gesture-required']});
const report={mute:server.process().spawnargs.includes('--mute-audio')};
const browser=await chromium.connect(server.wsEndpoint());
const c=await browser.newContext({viewport:{width:1440,height:970},permissions:[]});
const page=await c.newPage();
let step='start';
try{
 assert(report.mute);
 await c.addInitScript(()=>{
  Object.defineProperty(HTMLMediaElement.prototype,'play',{value:async function(){this.pause()}});
  Object.defineProperty(navigator.mediaDevices,'getUserMedia',{value:async()=>{throw Error('No microphone in QA')}});
  for(const k of ['requestFullscreen','webkitRequestFullscreen'])Object.defineProperty(Element.prototype,k,{value:undefined});
 });
 await c.route('**/*',r=>r.request().resourceType()==='media'||/\.(mp4|mp3|wav|m3u8|m4s|webm)(\?|$)/.test(r.request().url())?r.abort():r.continue());
 page.setDefaultTimeout(21000);

 const question='Use the I AM guide to check our music Tensor Kernel. How many items does the JSON catalogue index in total, including all videos, DJ sets and radio stations? How many are approved? Do these labels measure listener outcomes?';
 const api='https://informatics-universal-one-staging.universalmind.workers.dev/iam-question';
 await c.route(api,async r=>r.request().method()==='POST'?r.continue({headers:{...r.request().headers(),'X-Research-QA-Max-USD':'2.25'}}):r.continue());
 await c.addInitScript(question=>{
  // Replace only the built-in prompt for the site's no-microphone staging check.
  const send=RTCDataChannel.prototype.send;
  RTCDataChannel.prototype.send=function(s){
   const msg=JSON.parse(s);
   if(msg.item?.content?.[0]?.type==='input_text'){msg.item.content[0].text=question;s=JSON.stringify(msg)}
   return send.call(this,s)
  };
 },question);
 page.on('response',r=>{if(/realtime-client-secret|realtime\/calls|iam-question/.test(r.url()))console.log(new URL(r.url()).pathname,r.status())});
 step='page';
 await page.goto('https://staging.universalmind.tv/vogue/iam/index.html?qa=realtime-voice',{waitUntil:'domcontentloaded'});
 step='staging check';
 await page.locator('[data-voice-qa]').evaluate(e=>e.click());
 step='research response';
 const res=await page.waitForResponse(r=>r.url()===api&&r.request().method()==='POST',{timeout:70000});
 const obj=await res.json();
 assert.equal(res.status(),200);report.http=res.status();
 report.model=obj.model;report.answer=obj.answer;report.question=res.request().postDataJSON().question;
 assert.match(obj.answer,/68|sixty.eight/i);assert.match(obj.answer,/45|forty.five/i);step='captions';
 await page.waitForFunction(()=>/68|sixty.eight/i.test(document.querySelector('[data-voice-transcript]')?.textContent||''),null,{timeout:45000});
 await page.waitForTimeout(1800);
 report.passed=true;
 report.captions=await page.locator('[data-voice-transcript]').textContent();
 await page.locator('[data-voice-end]').evaluate(e=>e.click()).catch(()=>{});
 fs.writeFileSync(new URL('./portal.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
console.log(report);
}catch(e){ console.error(step,e.name,e.message.split('\n')[0].slice(0,100));process.exitCode=1 }
finally{for(const f of page.frames())await f.evaluate(()=>document.querySelectorAll('video,audio').forEach(m=>m.pause())).catch(()=>{});await c.close();await browser.close();await server.close()}
