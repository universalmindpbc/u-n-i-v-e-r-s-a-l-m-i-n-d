import {chromium} from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const out=path.dirname(fileURLToPath(import.meta.url));
const index=JSON.parse(fs.readFileSync(path.join(process.env.QA_SOURCE_ROOT || process.cwd(),'Informatics/exports/research/index-map.json'),'utf8'));
const origin='https://staging.universalmind.tv';
const production='https://universalmind.tv';
const results=fs.existsSync(path.join(out,'browser-results.json'))?JSON.parse(fs.readFileSync(path.join(out,'browser-results.json'),'utf8')):[];
const browser=await chromium.launch({headless:true,args:['--mute-audio','--autoplay-policy=user-gesture-required']});
const context=await browser.newContext({viewport:{width:1365,height:900}});
async function pauseAndClose(page){
  for(const frame of page.frames())await frame.evaluate(()=>document.querySelectorAll('video,audio').forEach(media=>media.pause())).catch(()=>{});
  await page.close();
}
try {
  const chapters=index.collections.flatMap(book=>book.chapters.map(chapter=>({collection:book.id,...chapter})));
  let next=0;
  async function worker(){
    while(next<chapters.length){
      const chapter=chapters[next++];
      if(results.some(row=>row.collection===chapter.collection && row.chapter===chapter.number && !row.mobile))continue;
      const pathname='/informatics/research/?collection='+chapter.collection+'&chapter='+chapter.number;
      const expected=production+pathname;
      const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
      try {
        const response=await page.goto(origin+pathname,{waitUntil:'domcontentloaded',timeout:60000});
        assert.equal(response.status(),200);
        const html=await response.text();
        const initial=html.match(/<link rel="canonical" href="([^"]+)"/)[1].replaceAll('&amp;','&');
        assert.equal(initial,expected);
        const frame=page.frameLocator('#research-frame');
        await frame.locator('.chapter-reader .paper').first().waitFor({timeout:60000});
        await page.waitForFunction(expected=>document.querySelector('link[rel=canonical]')?.href===expected,expected,{timeout:10000});
        const actual=await page.locator('link[rel=canonical]').getAttribute('href');
        const iframe=await frame.locator('link[rel=canonical]').getAttribute('href');
        assert.equal(actual,expected);assert.equal(iframe,expected);
        const heading=await frame.locator('.chapter-opening h2').innerText();
        assert.equal(heading,chapter.title);
        const badges=await frame.locator('.paper .trust-score').count();
        assert.equal(errors.length,0,errors.join('\n'));
        results.push({collection:chapter.collection,chapter:chapter.number,initialCanonical:initial,renderedCanonical:actual,iframeCanonical:iframe,heading,trustBadges:badges,errors});
      } finally {await pauseAndClose(page);}
    }
  }
  await Promise.all([worker(),worker()]);
  for(const book of index.collections){
    const page=await context.newPage();await page.setViewportSize({width:390,height:900});
    try {
      const pathname='/informatics/research/?collection='+book.id+'&chapter=1';
      await page.goto(origin+pathname,{waitUntil:'load',timeout:60000});
      const frame=page.frameLocator('#research-frame');
      await frame.locator('.chapter-reader .paper').first().waitFor({timeout:60000});
      await frame.locator('.paper .trust-score').first().waitFor({timeout:20000});
      const loadedFrame=await (await page.$('#research-frame')).contentFrame();
      await loadedFrame.waitForLoadState('load');
      await loadedFrame.waitForFunction(()=>document.body.scrollWidth<=innerWidth+1,{},{timeout:15000});
      assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),production+pathname);
      assert.equal(await frame.locator('body').evaluate(body=>body.scrollWidth>innerWidth+1),false);
      await page.screenshot({path:path.join(out,book.id+'-mobile.png')});
      await frame.locator('.chapter-pagination a[data-chapter="2"]').click();
      const target=production+'/informatics/research/?collection='+book.id+'&chapter=2';
      await page.waitForFunction(expected=>document.querySelector('link[rel=canonical]')?.href===expected,target,{timeout:15000});
      results.push({collection:book.id,mobile:true,chapterNavigation:true,renderedCanonical:await page.locator('link[rel=canonical]').getAttribute('href')});
    } finally {await pauseAndClose(page);}
  }
  console.log(JSON.stringify({passed:true,chapters:chapters.length,mobileJourneys:index.collections.length,processAudioMuted:true}));
} finally {
  await browser.close();
  fs.writeFileSync(path.join(out,'browser-results.json'),JSON.stringify(results,null,2)+'\n');
}
