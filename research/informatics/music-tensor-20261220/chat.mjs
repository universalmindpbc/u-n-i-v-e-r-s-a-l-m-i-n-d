import {chromium} from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const base='https://staging.universalmind.tv/informatics/';
const api='https://informatics-universal-one-staging.universalmind.workers.dev';
const server=await chromium.launchServer({headless:true,executablePath:'/Users/benkorbel/Library/Caches/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-mac-arm64/chrome-headless-shell',args:['--mute-audio','--disable-background-networking','--autoplay-policy=user-gesture-required']});
const hrv=process.argv.includes('--hrv');
const report={mute:server.process().spawnargs.includes('--mute-audio'),errors:[]};
const browser=await chromium.connect(server.wsEndpoint());
let page;
const save=()=>fs.writeFileSync(new URL(hrv?'./chat-hrv.json':'./chat.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
try{
 assert(report.mute);
 const width=390,entry=report;
  const c=await browser.newContext({viewport:{width,height:width===390?844:975},permissions:[]});
  try{
   await c.addInitScript(()=>{
    Object.defineProperty(HTMLMediaElement.prototype,'play',{value:async function(){this.pause()}});
    for(const key of ['requestFullscreen','webkitRequestFullscreen'])Object.defineProperty(Element.prototype,key,{value:undefined});
    if(navigator.mediaDevices)Object.defineProperty(navigator.mediaDevices,'getUserMedia',{value:async()=>{throw Error('Silent browser QA')}});
   });
   await c.route('**/*',async r=>{
    const req=r.request();
    if(req.resourceType()==='media'||/\.(mp4|mp3|wav|m3u8|m4s|ts|webm)(\?|$)/.test(req.url()))return r.abort();
    if(req.method()==='POST'&&req.url().startsWith(api)&&req.url()!==api+'/research'){
     if(req.url()===api+'/quantum/command'){
      report.commandSent=true;save();
      return r.continue({headers:{...req.headers(),'X-Research-QA-Max-USD':'1.65'}});
     }
     report.errors.push('Unexpected write blocked');return r.abort();
    }
    if(req.url()===api+'/research'&&req.method()==='POST'){
     report.sent=true;report.area=req.postDataJSON().context.area;
     if(entry.modelRequested)throw new Error('Duplicate request');
     entry.modelRequested=true;save();
     return r.continue({headers:{...req.headers(),'X-Research-QA-Max-USD':width===390?'1.65':'2.25'}});
    }
    return r.continue();
   });
   page=await c.newPage();
   report.url=base+'?area=quantum&entry=research';
   await page.goto(report.url,{waitUntil:'domcontentloaded',timeout:60000});
   await page.waitForFunction(()=>window.UniversalOneQuantum?.available(),null,{timeout:60000});
   report.portalUI=true;
   await page.locator('.uo .iam-realtime-voice__summon').click();
   const question='Using the I AM JSON Music Tensor Kernel, count all catalogue items by media type and give the approved total. How many Sound publications are indexed for both music and anxiety? Does the Music Atlas phrase rotation match M9 Beta, and does that prove any listener benefit? Cite the catalogue index and Atlas in under 160 words.'.replace('are indexed for both music and anxiety',hrv?'mention both music and HRV':'are indexed for both music and anxiety');
   report.question=question;
   const started=Date.now();
   const waiting=page.waitForResponse(r=>r.url()===api+'/research'&&r.request().method()==='POST',{timeout:155000});
   await page.locator('#uo-question').fill(question);
   await page.locator('.uo-compose [data-send]').click();
   const res=await waiting, reply=await res.json();report.http=res.status();report.elapsedMs=Date.now()-started;
   if(!res.ok()){report.error=reply.error;save();throw new Error(reply.error);}
   entry.response={answer:reply.answer,model:reply.model,provider:reply.providerResponses.map(r=>r.status),sources:reply.sources.map(s=>s.id),usage:reply.usage,graph:reply.retrieval?.graph};
   console.log('Answer',JSON.stringify(entry.response).slice(0,1300));save();
   assert(entry.response.provider.includes('completed'));
   assert(reply.sources.some(x=>x.kind==='atlas'));
   assert.equal(report.area,'quantum');assert(report.commandSent);
   const index=reply.sources.find(s=>s.kind==='music-tensor');
   assert(index);assert.equal(index.url,api+'/api/v1/inventory');
   const linked=await c.request.get(index.url);assert.equal(linked.status(),200);
   const detail=(await linked.json()).musicTensor;
   assert.equal(detail.version,index.sha256);
   assert.equal(detail.indexed,68);
   assert.deepEqual(detail.musicAtlas.phraseRotation,[4,8,7,5,1,2]);
   report.index=detail.version;
   for(const value of [/\b68\b/,/\b25\b/,/\b13\b/,/\b30\b/,/\b45\b/,hrv?/\b7\b|\bseven\b/i:/\b18\b|\beighteen\b/i,/M9/i,/\b(no|not|untested|cannot|doesn.t)\b/i])assert.match(reply.answer,value);
   assert.match(reply.answer,/4\D{1,10}8\D{1,10}7\D{1,10}5\D{1,10}1\D{1,10}2/);
   if(hrv)assert.match(reply.answer.replace(/4\D{1,10}8\D{1,10}7\D{1,10}5\D{1,10}1\D{1,10}2/g,''),/\b(7|seven)\b/i);
   const article=page.locator('.uo-message[data-role=assistant]').last();
   await article.locator('.uo-answer').filter({hasText:/68/}).waitFor();
   report.rendered=true;
   await article.locator('.uo-sources summary').click();
   report.visibleSources=await article.locator('.uo-source a[href^="https"]').count();
   assert(report.visibleSources>=2);
  }finally{
   if(page&&!page.isClosed())for(const f of page.frames())await f.evaluate(()=>document.querySelectorAll('audio,video').forEach(el=>el.pause())).catch(()=>{});
   await c.close();
  }
 assert.deepEqual(report.errors,[]);
 report.passed=true;
}finally{save();await browser.close();await server.close();}
