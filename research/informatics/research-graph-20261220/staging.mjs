import {chromium} from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {createGraph,inventory,vocabulary} from '../../../cloudflare/informatics-graph.js';
import {researchFacets} from '../../../Informatics/universal-one-context.js';
import {cases} from '../../../tools/research-graph-cases.mjs';
const base='https://staging.universalmind.tv/informatics/';
const proof=base+'research/?collection=all&view=search&topic=language%3Amasked-context&physiology=Heart+rate+%26+autonomic';
const api='https://informatics-universal-one-staging.universalmind.workers.dev';
const server=await chromium.launchServer({headless:true,executablePath:'/Users/benkorbel/Library/Caches/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-mac-arm64/chrome-headless-shell',args:['--mute-audio','--disable-background-networking','--autoplay-policy=user-gesture-required']});
const report={proof,mute:server.process().spawnargs.includes('--mute-audio'),checks:[],errors:[]};
const browser=await chromium.connect(server.wsEndpoint());
const digest=x=>createHash('sha256').update(x).digest('hex');
let page;
const save=()=>fs.writeFileSync(new URL('./staging.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
try{
 assert(report.mute);
 for(const width of [390,1440]){
  const c=await browser.newContext({viewport:{width,height:width===390?844:975},permissions:[]});
  try{
   await c.route('**/*',async r=>{
    const req=r.request();
    if(req.resourceType()==='media'||/\.(mp4|mp3|wav|m3u8|m4s|ts|webm)(\?|$)/.test(req.url()))return r.abort();
    if(req.url()===api+'/research'&&req.method()==='POST'){
     const data=req.postDataJSON();
     report.request=data.context.library;
     assert.equal(width,1440);
     assert.deepEqual(report.request.filters.topic,['language:masked-context']);
     assert.deepEqual(report.request.filters.physiology,['Heart rate & autonomic']);
     assert.equal(report.request.view,'search');
     if(report.modelRequested)throw new Error('Duplicate request');
     report.modelRequested=true;save();
     return r.continue({headers:{...req.headers(),'X-Research-QA-Max-USD':'2.25'}});
    }
    return r.continue();
   });
   if(width===390){
    const h=await c.request.get(api+'/health',{headers:{Origin:new URL(base).origin}});
    assert(h.ok(),String(h.status()));
    report.health=(await h.json()).graph;
    assert.equal(report.health?.version,inventory.version);
    for(const name of ['universal-one.js?v=graph-1','universal-one-context.js?v=graph-1']){
     const file=await c.request.get(base+name);
     assert(file.ok());
     assert.equal(digest(await file.body()),digest(fs.readFileSync('Informatics/'+name.split('?')[0])));
    }
   }
   page=await c.newPage();page.on('pageerror',e=>report.errors.push(e.message.slice(0,150)));
   page.setDefaultTimeout(30000);
   const response=await page.goto(proof,{waitUntil:'domcontentloaded',timeout:60000});
   console.log('Loaded',width,response.status(),page.url());
   const reader=page.frameLocator('#research-frame');
   await reader.locator('#result-count').filter({hasText:/^6 papers/}).waitFor({timeout:60000});
   const frame=page.frames().find(f=>f.url().includes('library.html'));
   assert(frame);
   const count=await reader.locator('#result-count').innerText();
   const controls=await frame.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,[...document.getElementById(k).options].map(o=>o.value).filter(Boolean)])),researchFacets);
   for(const k of researchFacets){
    const missing=controls[k].filter(v=>!Object.hasOwn(vocabulary[k],v));
    assert.deepEqual(missing,[],k+' unrepresented');
   }
   const entry={width,count,options:Object.fromEntries(researchFacets.map(k=>[k,controls[k].length]))};
   report.checks.push(entry);
   const launch=page.locator('.uo .iam-realtime-voice__summon');
   await launch.click();
   await page.locator('#uo-question').waitFor({state:'visible'});
   const bounds=await page.locator('#uo-panel').boundingBox();
   assert(bounds.x>=-1&&bounds.x+bounds.width<=width+1,JSON.stringify(bounds));
   entry.panelWidth=bounds.width;
   console.log('Reader and chat',entry);save();
   if(width===390){
    await page.locator('.uo-close').click();
    await reader.locator('#trust-toggle').click();
    await reader.locator('#trust-options input[type=checkbox]').first().check();
    const current=await frame.evaluate(()=>window.UniversalResearchContext());
    assert.equal(current.filters.trust.length,1);
    const actual=await reader.locator('#result-count').innerText();
    assert.equal(parseInt(actual),createGraph(current).info.total);
    entry.changedTrust=actual;
    await reader.locator('#trust-toggle').click();
    // Exercise the live reader and all selection combinations without model calls.
    const tested=await frame.evaluate(input=>{
     const $=id=>document.getElementById(id);
     const results=[];
     for(const {id,library:l} of input){
      const link=document.querySelector('[data-collection="'+l.collection+'"]');
      if(link?.getAttribute('aria-pressed')!=='true')link?.click();
      for(const k of Object.keys(window.UniversalResearchContext().filters))window.ResearchMultiSelect.set(k,l.filters[k]||[]);
      $('query').value=l.query||'';$('include-related').checked=!!l.includeRelated;$('sort').value=l.sort||'genomics';
      $('sort').dispatchEvent(new Event('change',{bubbles:true}));
      results.push({id,count:Number($('result-count').textContent.match(/[\d,]+/)[0].replaceAll(',','')),ids:[...document.querySelectorAll('#results [data-id]')].map(n=>n.dataset.id)});
     }
     return results;
    },cases);
    for(const result of tested){
     const expected=createGraph(cases[result.id-1].library);
     assert.equal(result.count,expected.rows.length,'reader case '+result.id);
     assert.deepEqual(result.ids,expected.rows.slice(0,15).map(p=>p.id),'order '+result.id);
    }
    entry.liveSelections=tested.length;save();continue;
   }
   if(process.argv.includes('--reader-only'))continue;
   const question='How many records are in my selection? Using the supplied evidence, compare the breathing tasks in Vickhoff (2013) and Bernardi (2001) in two short sentences, citing both records.';
   const started=Date.now();
   const waiting=page.waitForResponse(r=>r.url()===api+'/research'&&r.request().method()==='POST',{timeout:155000});
   await page.locator('#uo-question').fill(question);
   await page.locator('.uo-compose [data-send]').click();
   const res=await waiting, reply=await res.json();report.http=res.status();report.elapsedMs=Date.now()-started;
   if(!res.ok()){report.error=reply.error;save();throw new Error(reply.error);}
   report.response={answer:reply.answer,model:reply.model,provider:reply.providerResponses.map(r=>r.status),sources:reply.sources.map(s=>s.id),usage:reply.usage,graph:reply.retrieval?.graph};
   console.log('Answer',JSON.stringify(report.response).slice(0,1300));save();
   assert(report.response.provider.includes('completed'));
   assert.equal(reply.retrieval.graph.total,6);
   assert(reply.sources.every(s=>createGraph(cases[0].library).lookup(s.id)));
   assert(report.response.sources.includes('pmid-23847555')&&report.response.sources.includes('pmid-11751348'));
   const article=page.locator('.uo-message[data-role=assistant]').last();
   await article.locator('.uo-graph-scope').waitFor();
   assert.match(await article.innerText(),/6 records in your search/i);
   assert.match(await article.locator('.uo-answer').innerText(),/breath|respirat/i);
   await article.locator('.uo-sources summary').click();
   assert.equal(await article.locator('.uo-source').count(),reply.sources.length);
   assert.equal(await article.locator('.uo-source a[href^="https"]').count(),reply.sources.length);
   report.rendered=true;save();
  }finally{
   if(page&&!page.isClosed())for(const f of page.frames())await f.evaluate(()=>document.querySelectorAll('audio,video').forEach(el=>el.pause())).catch(()=>{});
   await c.close();
  }
 }
 assert.deepEqual(report.errors,[]);
 report.passed=true;
}finally{save();await browser.close();await server.close();}
