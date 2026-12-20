import {chromium} from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {createGraph,inventory,vocabulary} from '../../../cloudflare/informatics-graph.js';
import {researchFacets} from '../../../Informatics/universal-one-context.js';
import {cases} from '../../../tools/research-graph-cases.mjs';
const base='https://staging.universalmind.tv/informatics/';
const api='https://informatics-universal-one-staging.universalmind.workers.dev';
const server=await chromium.launchServer({headless:true,executablePath:'/Users/benkorbel/Library/Caches/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-mac-arm64/chrome-headless-shell',args:['--mute-audio','--disable-background-networking','--autoplay-policy=user-gesture-required']});
const report={mute:server.process().spawnargs.includes('--mute-audio'),errors:[]};
const browser=await chromium.connect(server.wsEndpoint());
const digest=x=>createHash('sha256').update(x).digest('hex');
let page;
const save=()=>fs.writeFileSync(new URL('./atlas-answer.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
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
    if(req.url()===api+'/research'&&req.method()==='POST'){
     report.sent=true;
     if(entry.modelRequested)throw new Error('Duplicate request');
     entry.modelRequested=true;save();
     return r.continue({headers:{...req.headers(),'X-Research-QA-Max-USD':width===390?'1.65':'2.25'}});
    }
    return r.continue();
   });
   page=await c.newPage();
   report.url=base+'connect/';
   await page.goto(report.url,{waitUntil:'domcontentloaded',timeout:60000});
   await page.locator('.uo .iam-realtime-voice__summon').click();
   const question='Using the Fibonacci Atlas, list the M numbers that share the Pisano period of M9. How many match, and does this establish a link with OXTR? Give a concise answer and cite the Atlas.';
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
   assert(/24/.test(reply.answer)&&/144/.test(reply.answer));
   const article=page.locator('.uo-message[data-role=assistant]').last();
   await article.locator('.uo-answer').filter({hasText:/144/}).waitFor();
   report.rendered=true;
   await article.locator('.uo-sources summary').click();
   assert(await article.locator('.uo-source a[href^="https"]').count()>0);
  }finally{
   if(page&&!page.isClosed())for(const f of page.frames())await f.evaluate(()=>document.querySelectorAll('audio,video').forEach(el=>el.pause())).catch(()=>{});
   await c.close();
  }
 assert.deepEqual(report.errors,[]);
 report.passed=true;
}finally{save();await browser.close();await server.close();}
