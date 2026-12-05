import {chromium} from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
const root=path.resolve(import.meta.dirname,'../../..'),out=import.meta.dirname,live=true,origin='https://universalmind.tv',results=[];
const server=await chromium.launchServer({headless:true,args:['--mute-audio','--autoplay-policy=user-gesture-required']});assert(server.process().spawnargs.includes('--mute-audio'));const browser=await chromium.connect(server.wsEndpoint());
try{
 for(const width of [1440,390,320]){
  const c=await browser.newContext({viewport:{width,height:1000},reducedMotion:'reduce'});
  if(!live)await c.route(origin+'/informatics/**',async route=>{const u=new URL(route.request().url());let local;if(['library.js','library.html','library-learning.js'].includes(path.basename(u.pathname)))local=path.join(root,'Informatics',path.basename(u.pathname));else if(u.pathname.includes('/research/learning/')&&(u.searchParams.has('embedded')||!u.pathname.endsWith('/')))local=path.join(root,u.pathname.replace('/informatics/','/Informatics/'),u.pathname.endsWith('/')?'index.html':'');if(!local)return route.fallback();try{await route.fulfill({body:await fs.readFile(local),contentType:local.endsWith('.js')?'text/javascript':local.endsWith('.css')?'text/css':'text/html'});}catch{await route.fallback();}});
  const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(origin+'/informatics/research/?collection=sound&chapter=1',{waitUntil:'domcontentloaded'});await p.locator('#research-frame').waitFor();let f=await(await p.locator('#research-frame').elementHandle()).contentFrame();await f.locator('#topic-iii .research-learning-card').waitFor();
  await p.evaluate(()=>window.__qaDocument=document);
  for(const id of ['i','ii','iii']){const card=f.locator(`#topic-${id} .research-learning-card`);assert.equal(await card.count(),1);assert(await card.evaluate(el=>!!(el.compareDocumentPosition(el.closest('.topic').querySelector('.paper'))&Node.DOCUMENT_POSITION_FOLLOWING)));assert.equal(await card.getAttribute('href'),`/informatics/research/learning/${id==='ii'?'528-hz':'brain-entrainment'}/`);await card.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));await p.screenshot({path:path.join(out,`${live?'live':'candidate'}-callout-${id}-${width}.png`)});assert.equal(await card.evaluate(el=>el.getBoundingClientRect().width>innerWidth),false);}
  for(const id of ['i','iii']){
   await f.locator(`#topic-${id} .research-learning-card`).click();await p.waitForURL(origin+'/informatics/research/learning/brain-entrainment/');let learning=await(await p.locator('#connect-frame').elementHandle()).contentFrame();await learning.locator('.evidence-tiles').waitFor();assert(await p.evaluate(()=>window.__qaDocument===document));
   await p.goBack();await p.waitForURL(/\/informatics\/research\/\?collection=sound&chapter=1/);f=await(await p.locator('#research-frame').elementHandle()).contentFrame();await f.locator('#topic-iii .research-learning-card').waitFor();
  }
  assert.deepEqual(errors,[]);results.push({width,threeCallouts:true,bothNewLinksOpenModule:true,persistentDocument:true,noCardOverflow:true,errors});
  for(const page of c.pages())for(const frame of page.frames())await frame.evaluate(()=>document.querySelectorAll('video,audio').forEach(v=>v.pause())).catch(()=>{});await c.close();console.log('PASS',width);
 }
}finally{await browser.close();await server.close();await fs.writeFile(path.join(out,`${live?'live':'candidate'}-callout-checks.json`),JSON.stringify(results,null,2));}
console.log(JSON.stringify({passed:true,views:results.length,processAudioMuted:true}));
