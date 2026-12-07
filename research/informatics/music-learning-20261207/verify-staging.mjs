import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {chromium} from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
const out=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(out,'../../..'),base='https://staging.universalmind.tv';
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const assets=['research/learning/music/index.html','research/learning/music/music.js','research/learning/music/music.css','research/learning/index.html','library-learning.js','library-learning.css','library-data/learning/music.json','library-data/learning/music-studies.csv','library-data/learning/music-outcomes.csv','library-data/learning/index.json','exports/manifest.json'];
const verified=[];
for(const rel of assets){const res=await fetch(base+'/informatics/'+rel+'?embedded=1&qa=music-20261207');assert.equal(res.status,200,rel);const body=Buffer.from(await res.arrayBuffer());assert.equal(sha(body),sha(await fs.readFile(path.join(root,'Informatics',rel))),rel);verified.push(rel);}
const response=await fetch(base+'/informatics/research/learning/music/');assert.equal(response.status,200);const html=await response.text();assert.ok(html.includes('Music · Message'));assert.ok(html.includes('id="learning-readable"'));assert.ok(html.includes('study-koelsch2016'));assert.ok(response.headers.get('x-robots-tag')?.includes('noindex'));
const server=await chromium.launchServer({executablePath:'/Users/benkorbel/Library/Caches/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-mac-arm64/chrome-headless-shell',headless:true,args:['--mute-audio','--autoplay-policy=user-gesture-required']});assert.ok(server.process().spawnargs.includes('--mute-audio'));
const browser=await chromium.connect(server.wsEndpoint());const errors=[];
try{const context=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'});const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
await page.goto(base+'/informatics/research/learning/music/',{waitUntil:'domcontentloaded'});
const frame=page.frameLocator('#connect-frame');await frame.locator('#music-count').filter({hasText:'13 of 13'}).waitFor();assert.equal(await frame.locator('.music-study').count(),13);await page.screenshot({path:path.join(out,'staging-canonical-desktop.png')});
await frame.locator('footer a[href="/informatics/research/learning/"]').click();await frame.locator('.module-card').first().waitFor();assert.equal(await frame.locator('.module-card').first().getAttribute('href'),'/informatics/research/learning/music/');await frame.locator('.module-card').first().click();await frame.locator('#music-count').filter({hasText:'13 of 13'}).waitFor();assert.ok(page.url().includes('/learning/music/'));assert.equal(await page.evaluate(()=>document.fullscreenElement===null),true);assert.deepEqual(errors,[]);
const report={passed:true,sourceParity:verified,canonicalHTTP200:true,crawlableStudyText:true,stagingNoindex:true,persistentShell:true,learningFirst:true,returnNavigation:true,processAudioMuted:true,errors};await fs.writeFile(path.join(out,'staging-source-and-route.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
}finally{for(const c of browser.contexts()){for(const p of c.pages())for(const f of p.frames())await f.evaluate(()=>document.querySelectorAll('audio,video').forEach(x=>x.pause())).catch(()=>{});await c.close();}await browser.close();await server.close();}
