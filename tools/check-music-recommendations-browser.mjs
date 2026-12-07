import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {chromium} from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const out=path.join(root,'research/informatics/music-recommendations-20261208');
const candidate=process.env.CANDIDATE==='1',mode=candidate?'candidate':'staging';
const origin='https://staging.universalmind.tv';
await fs.mkdir(out,{recursive:true});
const server=await chromium.launchServer({executablePath:'/Users/benkorbel/Library/Caches/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-mac-arm64/chrome-headless-shell',headless:true,args:['--mute-audio','--autoplay-policy=user-gesture-required']});
assert.ok(server.process().spawnargs.includes('--mute-audio'));
const browser=await chromium.connect(server.wsEndpoint());
const results=[],errors=[],http=[];
const sha=buffer=>createHash('sha256').update(buffer).digest('hex');
const normalize=buffer=>Buffer.from(buffer.toString().replace(/<script (?:defer|type="module") src="https:\/\/static\.cloudflareinsights\.com\/beacon\.min\.js[^>]*><\/script>\n?/g,''));
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function stop(page){for(const f of page.frames())await Promise.race([f.evaluate(()=>document.querySelectorAll('audio,video').forEach(v=>v.pause())).catch(()=>{}),wait(1200)]);}
async function inspect(frame,width,height){
 const section=frame.locator('#recommendations');
 await section.evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
 await wait(1100);
 await frame.locator('.recommendation-centre img').evaluate(img=>img.decode());
 const layout=await section.evaluate(el=>{
  const cards=[...el.querySelectorAll('.recommendation-node')];
  const rects=cards.map(n=>n.getBoundingClientRect());
  const nav=document.querySelector('.section-nav').getBoundingClientRect();
  const section=el.getBoundingClientRect(),footer=el.querySelector('.recommendation-footer').getBoundingClientRect();
  const fonts=cards.map(n=>({title:parseFloat(getComputedStyle(n.querySelector('h3')).fontSize),detail:n.querySelector('p')?parseFloat(getComputedStyle(n.querySelector('p')).fontSize):null}));
  const overlaps=[];
  rects.forEach((a,i)=>rects.slice(i+1).forEach((b,j)=>{if(a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top)overlaps.push([i,i+j+1]);}));
  const clipped=cards.filter(n=>[...n.querySelectorAll('h3,p,svg')].some(c=>{const a=n.getBoundingClientRect(),b=c.getBoundingClientRect();return b.top<a.top-1||b.bottom>a.bottom+1||b.left<a.left-1||b.right>a.right+1;})).map(n=>n.textContent);
  return {width:innerWidth,height:innerHeight,navBottom:nav.bottom,top:section.top,bottom:section.top+el.querySelector('.recommendation-panel').offsetHeight,footerBottom:footer.bottom,focus:document.documentElement.classList.contains('recommendation-focused'),overlaps,clipped,fonts,noOverflow:document.documentElement.scrollWidth<=innerWidth+1,headings:cards.map(n=>n.querySelector('h3').innerText.replace(/\n/g,' ')),placement:[...document.querySelectorAll('main.music-module>section')].map(n=>n.id)};
 });
 assert.equal(layout.noOverflow,true);
 assert.equal(layout.headings.length,9);
 assert.equal(await section.locator('.recommendation-node .recommendation-context').innerText(),'Local time · Location\nWeather · Temperature');
 assert.deepEqual(layout.overlaps,[]);
 if(layout.clipped.length){console.log(JSON.stringify(layout));await section.screenshot({path:path.join(out,"layout-check.png")});}
 assert.deepEqual(layout.clipped,[]);
 assert.ok(layout.placement.indexOf('recommendations')===layout.placement.indexOf('needs')-1);
 assert.deepEqual(layout.headings,['Self check-in','Music features','Story and meaning','Mental health','Trauma-informed music recommendations','Adaptive experience','Watch live music television together','Rewards','Referral pathways']);
 if(width>700){if(!layout.focus)console.log(JSON.stringify({layout,errors}));if(layout.bottom>layout.height)console.log(JSON.stringify(layout));assert.equal(layout.focus,true);assert.ok(Math.abs(layout.top)<2,'Diagram aligned with viewport top');assert.ok(layout.bottom<=layout.height+1,'Complete diagram fits viewport');assert.ok(layout.bottom>=layout.height-5,'Diagram uses full viewport height');assert.ok(layout.footerBottom<=layout.height,'Privacy line above fold');}
 return layout;
}
try{
 for(const [width,height] of [[1470,956],[1366,668],[1024,768],[390,844],[320,720]]){
  const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:2,reducedMotion:'reduce'});
  if(candidate)await context.route(origin+'/informatics/**',async route=>{
   let rel=decodeURIComponent(new URL(route.request().url()).pathname).replace('/informatics/','');
   if(!path.extname(rel))rel+=(rel.endsWith('/')?'':'/')+'index.html';
   const file=path.join(root,'Informatics',rel);
   try{await route.fulfill({body:await fs.readFile(file),contentType:{'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'}[path.extname(file)]});}catch{await route.continue();}
  });
  const page=await context.newPage();page.setDefaultTimeout(20000);page.on('pageerror',e=>errors.push(e.message));
  try{
   const assets=[];
   if(!candidate&&width===1470)page.on('response',response=>{
    const url=new URL(response.url());
    if(url.pathname.startsWith('/informatics/research/learning/music/')&&['/informatics/research/learning/music/','/informatics/research/learning/music/recommendations.css','/informatics/research/learning/music/recommendations.js'].includes(url.pathname))assets.push((async()=>{
     const body=await response.body();
     const name=url.pathname.endsWith('/')?'index.html':path.basename(url.pathname);
     const local=await fs.readFile(path.join(root,'Informatics/research/learning/music',name));
     const same=normalize(body).equals(local);
     if(!same)await fs.writeFile(path.join(out,`served-${name}.txt`),body);
     return {name,status:response.status(),servedSha256:sha(body),localSha256:sha(local),sourceMatches:same};
    })());
   });
   await page.goto(origin+'/informatics/research/learning/music/?embedded=1',{waitUntil:'domcontentloaded'});
   const layout=await inspect(page,width,height);results.push(layout);
   if(!candidate&&width===1470){http.push(...await Promise.all(assets));assert.equal(http.length,3);assert.ok(http.every(item=>item.sourceMatches),JSON.stringify(http));}
   assert.equal(await page.locator('#recommendations').getAttribute('data-recommendation-state'),'complete');
   if(width===1470||width===1366||width===390)await page.screenshot({path:path.join(out,`${mode}-${width}.png`)});
   if(width===1366){
    assert.equal(await page.locator('.recommendation-open,.recommendation-detail,.recommendation-view-controls').count(),0);
    assert.equal(await page.locator('.recommendation-panel').evaluate(el=>parseFloat(getComputedStyle(el).borderTopWidth)),0);
    assert.ok(await page.locator('.recommendation-node').first().evaluate(el=>parseFloat(getComputedStyle(el).borderTopWidth))>=1.5);
    results.push({noZoomPopup:true,noOuterBox:true,strongerGradientBorders:true,singleAutomaticView:true});
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.locator('.recommendation-replay').waitFor({state:'visible'});
    const footerFit=await page.locator('.recommendation-footer').evaluate(el=>{
     const box=el.getBoundingClientRect(),lastNode=Math.max(...[...document.querySelectorAll('.recommendation-node')].map(n=>n.getBoundingClientRect().bottom));
     return {top:box.top,bottom:box.bottom,height:innerHeight,lastNode};
    });
    assert.ok(footerFit.bottom<=footerFit.height&&footerFit.top>footerFit.lastNode,'Privacy and Replay fit below all nine nodes');
    results.push({privacyAndReplayAboveFold:true,...footerFit});
    await page.locator('.recommendation-replay').focus();await page.keyboard.press('Enter');
    assert.equal(await page.locator('#recommendations').getAttribute('data-recommendation-state'),'playing');
    const reveal=await page.locator('#recommendations').evaluate(el=>new Promise(resolve=>{
     const nodes=[...el.querySelectorAll('.recommendation-node')],order=[],seen=new Set(),currentPositions=new Set(),start=performance.now();
     const sample=()=>{
      currentPositions.add(getComputedStyle(el.querySelector('.recommendation-current')).transform);
      nodes.forEach((node,i)=>{if(!seen.has(i)&&Number(getComputedStyle(node).opacity)>.8){seen.add(i);order.push(i+1);}});
      if(el.dataset.recommendationState==='complete'||performance.now()-start>10000)resolve({order,state:el.dataset.recommendationState,currentPositions:currentPositions.size});else requestAnimationFrame(sample);
     };sample();
    }));
    assert.deepEqual(reveal.order,[1,2,3,4,5,6,7,8,9]);assert.equal(reveal.state,'complete');assert.ok(reveal.currentPositions>5,'Coloured pulse travels around the circle');
    await page.locator('.recommendation-centre h2').click();
    await page.screenshot({path:path.join(out,`${mode}-colour-complete.png`)});
    await page.locator('.recommendation-replay').click();await wait(1000);
    await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));await wait(150);
    assert.equal(await page.locator('#recommendations').getAttribute('data-recommendation-running'),'false');
    const paused=await page.locator('.recommendation-node').evaluateAll(ns=>ns.map(n=>getComputedStyle(n).opacity));await wait(350);
    assert.deepEqual(await page.locator('.recommendation-node').evaluateAll(ns=>ns.map(n=>getComputedStyle(n).opacity)),paused);
    await page.emulateMedia({reducedMotion:'reduce'});await inspect(page,width,height);
    assert.equal(await page.locator('#recommendations').getAttribute('data-recommendation-state'),'complete');
    // Existing study filters and needs framework remain usable.
    await page.locator('[data-research-category="gene-expression"]').click();assert.equal(await page.locator('.study-card:visible').count(),2);
    await page.locator('[data-research-category="all"]').click();assert.equal(await page.locator('.study-card:visible').count(),20);
    await page.locator('#needs').scrollIntoViewIfNeeded();
    const needs=page.frameLocator('#needs-frame');
    await needs.locator('.radar-toolbar [data-tensor-open]').click();assert.equal(await needs.locator('[data-tensor-overlay]').getAttribute('aria-hidden'),'false');
    await needs.locator('[data-tensor-close]').click();assert.equal(await needs.locator('[data-tensor-overlay]').getAttribute('aria-hidden'),'true');
    results.push({clockwiseReveal:reveal,keyboardReplay:true,offscreenPause:true,reducedMotion:true,researchFilter:true,needsFramework:true});
   }
  }finally{await stop(page);await context.close();}
 }
 {
  const context=await browser.newContext({viewport:{width:1366,height:768},deviceScaleFactor:2,reducedMotion:'reduce'});
  if(candidate)await context.route(origin+'/informatics/**',async route=>{
   const url=new URL(route.request().url());
   let rel=decodeURIComponent(url.pathname).replace('/informatics/','');
   if(rel==='research/learning/music/'&&!url.searchParams.has('embedded'))rel='index.html';
   if(!path.extname(rel))rel+=(rel.endsWith('/')?'':'/')+'index.html';
   const file=path.join(root,'Informatics',rel);
   try{await route.fulfill({body:await fs.readFile(file),contentType:{'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'}[path.extname(file)]});}catch{await route.continue();}
  });
  const page=await context.newPage();page.setDefaultTimeout(25000);
  try{
   await page.goto(origin+'/informatics/research/learning/music/',{waitUntil:'domcontentloaded'});
   const frame=page.frameLocator('#connect-frame');
   await frame.locator('#recommendations').waitFor();
   const initialHeader=await page.locator('#experience>header').boundingBox();
   const layout=await inspect(frame,1366,768);results.push({canonicalShell:true,...layout});
   await page.screenshot({path:path.join(out,`${mode}-canonical-1366.png`)});
   const foldedHeader=await page.locator('#experience>header').boundingBox();assert.ok(foldedHeader.y+foldedHeader.height<=1);
   assert.equal(await page.locator('#experience>header').evaluate(el=>el.inert),true);
   assert.ok((await page.locator('#connect-frame').boundingBox()).y<1);
   await frame.locator('#needs').evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));await wait(900);
   assert.ok((await page.locator('#experience>header').boundingBox()).height>=initialHeader.height-1);
   assert.equal(await page.locator('#experience').evaluate(el=>el.classList.contains('recommendation-shell-focus')),false);
   assert.equal(await page.locator('#experience>header').evaluate(el=>el.inert),false);
   await inspect(frame,1366,768);
   await frame.locator('#hypothesis').evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));await wait(900);
   assert.equal(await page.locator('#experience').evaluate(el=>el.classList.contains('recommendation-shell-focus')),false);
   await inspect(frame,1366,768);
   await page.evaluate(()=>document.dispatchEvent(new CustomEvent('atlas:navigate',{detail:'sound'})));await wait(900);
   assert.equal(await page.locator('#experience').evaluate(el=>el.classList.contains('recommendation-shell-focus')),false);
   results.push({mastheadRetreat:true,restoresScrollingUp:true,restoresScrollingDown:true,restoresNavigationAway:true});
   if(!candidate){
    const response=await page.goto(origin+'/learn',{waitUntil:'domcontentloaded'});
    await page.frameLocator('#connect-frame').locator('.music-library-card').waitFor();
    assert.equal(page.url(),origin+'/informatics/research/learning/');
    assert.equal(response.status(),200);
    results.push({learningShortcutBrowserJourney:true,finalURL:page.url()});
    const production=await page.goto('https://universalmind.tv/informatics/research/learning/music/?embedded=1',{waitUntil:'domcontentloaded'});
    const body=await production.body();
    const baseline=execFileSync('git',['show','dd3ebce92ef662c4b2f9fcc0819d7e7efce105e8:Informatics/research/learning/music/index.html'],{cwd:root});
    assert.equal(production.status(),200);
    assert.ok(normalize(body).equals(baseline),'Production matches baseline');
    await fs.writeFile(path.join(out,'staging-http.json'),JSON.stringify({assets:http,productionUnchanged:true,productionServedSha256:sha(body),baselineSha256:sha(baseline)},null,2)+'\n');
   }
  }finally{await stop(page);await context.close();}
 }
 assert.deepEqual(errors,[]);
 const report={passed:true,mode,processAudioMuted:true,nativeFullscreen:false,errors,results};
 await fs.writeFile(path.join(out,`${mode}-browser.json`),JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify(report));
}finally{await browser.close();await server.close();}
