import {chromium} from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const server=await chromium.launchServer({headless:true,executablePath:'/Users/benkorbel/Library/Caches/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-mac-arm64/chrome-headless-shell',args:['--mute-audio','--disable-background-networking','--autoplay-policy=user-gesture-required']});
const browser=await chromium.connect(server.wsEndpoint());
const url='https://staging.universalmind.tv/informatics/connect/';
const report={url,mute:server.process().spawnargs.includes('--mute-audio'),errors:[],checks:[],assets:{}};
const hash=b=>createHash('sha256').update(b).digest('hex');
const save=()=>fs.writeFileSync(new URL('./connect.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
try{
 assert(report.mute);
 for(const width of [390,1440]){
  const c=await browser.newContext({viewport:{width,height:width===390?844:958},permissions:[]});
  const page=await c.newPage();
  try{
   const entry={width,calls:[]};report.checks.push(entry);save();
   await c.addInitScript(()=>{
    Object.defineProperty(HTMLMediaElement.prototype,'play',{value:async function(){this.pause()}});
    for(const k of ['requestFullscreen','webkitRequestFullscreen'])Object.defineProperty(Element.prototype,k,{value:undefined});
    if(navigator.mediaDevices)Object.defineProperty(navigator.mediaDevices,'getUserMedia',{value:async()=>{throw Error('Silent QA')}});
   });
   await c.route('**/*',r=>r.request().resourceType()==='media'||/\.(mp4|mp3|wav|m3u8|m4s|webm)(\?|$)/.test(r.request().url())?r.abort():r.continue());
   page.on('pageerror',e=>report.errors.push(e.message.slice(0,120)));
   page.on('response',r=>{
    if(r.url().endsWith('/mcp')&&r.request().method()==='POST'){
     const body=r.request().postDataJSON();entry.calls.push([body.params?.name||body.method,r.status()]);
    }
   });
   page.setDefaultTimeout(38000);
   const res=await page.goto(url,{waitUntil:'domcontentloaded'});assert.equal(res.status(),200);
   const f=page.frameLocator('#connect-frame');
   await f.locator('#inventory').filter({hasText:/1,?621/}).waitFor();
   const frame=page.frames().find(fr=>fr.url().includes('connect.html'));
   const asset=await frame.evaluate(()=>[location.href,[...document.scripts].find(s=>s.src.includes('connect.js')).src]);
   for(const [i,file] of ['connect.html','connect.js'].entries()){
    const response=await c.request.get(asset[i]);
    assert.equal(response.status(),200);
    const data=await response.body();
    assert.equal(hash(data),hash(fs.readFileSync('Informatics/'+file)),file);
    report.assets[file]={url:asset[i],sha256:hash(data)};
   }
   assert.equal(await f.locator('.provider-card').count(),9);
   await f.locator('.provider-card button').first().click();
   assert.match(await f.locator('#guide-prompt').inputValue(),/graph_patterns/);
   assert.match(await f.locator('#guide-endpoint').textContent(),/staging\.universalmind\.workers\.dev\/mcp$/);
   await f.locator('#guide-close').click();
   await f.locator('#test-mcp').click();
   await f.locator('#mcp-result').filter({hasText:/Research graph verified/}).waitFor();
   entry.result=await f.locator('#mcp-result').innerText();console.log(entry.result);
   assert(entry.calls.some(([name,status])=>name==='graph_search'&&status===200));
   assert.equal(await f.locator('#tool-list code').count(),15);
   await f.locator('summary').filter({hasText:'Try a research query'}).click();
   await f.locator('#api-query-input').fill('music gene expression');
   await f.locator('#api-query button').click();
   await f.locator('#api-results a').first().waitFor();
   entry.search=await f.locator('#api-result-status').innerText();
   const link=await f.locator('#api-results a').first().getAttribute('href');
   const response=await c.request.get(link);assert.equal(response.status(),200);
   const record=(await response.json()).record;
   assert.equal(record.title,await f.locator('#api-results a').first().innerText());
   assert.equal(record.id,record.research.citation.id);entry.source=record.id;
   entry.layout=await frame.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth}));
   assert(entry.layout.scroll<=entry.layout.width+1);save();
  }finally{
   for(const f of page.frames())await f.evaluate(()=>document.querySelectorAll('video,audio').forEach(m=>m.pause())).catch(()=>{});
   await c.close();
  }
 }
 assert.deepEqual(report.errors,[]);report.passed=true;
}finally{save();await browser.close();await server.close()}
