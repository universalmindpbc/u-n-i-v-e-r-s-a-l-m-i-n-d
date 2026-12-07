import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {chromium} from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
const root=process.cwd(),out=path.join(root,'research/informatics/music-production-20261207');
const origin='https://universalmind.tv',route='/informatics/research/learning/music/';
const candidate=process.env.CANDIDATE==='1',mode=candidate?'candidate':'production';
const source=await fs.readFile(path.join(root,'Informatics/research/learning/music/index.html'));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const server=await chromium.launchServer({executablePath:'/Users/benkorbel/Library/Caches/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-mac-arm64/chrome-headless-shell',headless:true,args:['--mute-audio','--autoplay-policy=user-gesture-required']});
assert.ok(server.process().spawnargs.includes('--mute-audio'));
const browser=await chromium.connect(server.wsEndpoint()),results=[],errors=[];
try {
 for(const width of [1366,390]) {
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'});
  if(candidate)await context.route(origin+route+'**',async r=>{
   const u=new URL(r.request().url());
   if(u.pathname===route||u.pathname===route+'index.html')await r.fulfill({body:source,contentType:'text/html'});
   else await r.continue();
  });
  const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
  try {
   const response=await page.goto(origin+route+'?embedded=1',{waitUntil:'domcontentloaded'});
   assert.equal(response.status(),200);
   // The edge inserts its analytics beacon for browsers; exclude only that addition.
   const served=(await response.text()).replace(/<script\b[^>]*\bsrc="https:\/\/static\.cloudflareinsights\.com\/beacon\.min\.js\/[^"\s]+"[^>]*><\/script>\n?/g,'');
   assert.equal(sha(served),sha(source));
   const figure=page.locator('.network-figure'),svg=page.locator('.music-network');
   await figure.scrollIntoViewIfNeeded();
   const geometry=await svg.evaluate(el=>{
    const g=el.querySelector('#music-network-hex');
    return {units:g.getAttribute('gradientUnits'),bounds:['x1','y1','x2','y2'].map(a=>g.getAttribute(a)),
     sides:[...el.querySelectorAll('.network-outline')].filter(l=>l.getAttribute('stroke')==='url(#music-network-hex)').map(l=>['x1','y1','x2','y2'].map(a=>Number(l.getAttribute(a)))),
     edges:el.querySelectorAll('.network-edges line').length,particles:el.querySelectorAll('.network-particle').length};
   });
   assert.equal(geometry.units,'userSpaceOnUse');
   assert.deepEqual(geometry.bounds,['357','326','543','542']);
   assert.equal(geometry.sides.length,6);
   assert.ok(geometry.sides.some(s=>JSON.stringify(s)==='[357,380,357,488]'));
   assert.ok(geometry.sides.some(s=>JSON.stringify(s)==='[543,380,543,488]'));
   assert.equal(geometry.edges,30);assert.equal(geometry.particles,15);
   assert.equal(await figure.getAttribute('data-network-playing'),'false');
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await figure.screenshot({path:path.join(out,`${mode}-${width}.png`)});
   await page.emulateMedia({reducedMotion:'no-preference'});
   await page.locator('[data-network-playing="true"]').waitFor();
   const moving=await svg.innerHTML();await page.waitForTimeout(350);
   assert.notEqual(await svg.innerHTML(),moving);
   await page.locator('.network-motion').click();
   assert.equal(await figure.getAttribute('data-network-playing'),'false');
   if(width===1366){
    await page.locator('[data-reading-background="black"]').click();
    await figure.scrollIntoViewIfNeeded();
    await figure.screenshot({path:path.join(out,`${mode}-dark.png`)});
   }
   if(!candidate&&width===1366){
    const canonical=await page.goto(origin+route,{waitUntil:'domcontentloaded'});
    assert.equal(canonical.status(),200);
    await page.frameLocator('#connect-frame').locator('#music-network-hex[gradientUnits="userSpaceOnUse"]').waitFor({state:'attached'});
   }
   results.push({width,completeHexagon:true,geometry,animationAndPause:true,noOverflow:true,sourceSha256:sha(source)});
  }finally{
   for(const frame of page.frames())await Promise.race([frame.evaluate(()=>document.querySelectorAll('video,audio').forEach(v=>v.pause())).catch(()=>{}),new Promise(r=>setTimeout(r,1000))]);
   await context.close();
  }
 }
 assert.deepEqual(errors,[]);
 const report={passed:true,mode,processAudioMuted:true,errors,results};
 await fs.writeFile(path.join(out,`${mode}-hexagon.json`),JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify(report));
}finally{await browser.close();await server.close();}
