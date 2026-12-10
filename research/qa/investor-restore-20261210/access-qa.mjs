import fs from 'node:fs';
import assert from 'node:assert/strict';
import {chromium} from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
const server=await chromium.launchServer({headless:true,executablePath:'/Users/benkorbel/Library/Caches/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-mac-arm64/chrome-headless-shell',args:['--mute-audio']});assert(server.process().spawnargs.includes('--mute-audio'));
const browser=await chromium.connect(server.wsEndpoint());
const result={};
try{
 const ctx=await browser.newContext({viewport:{width:1440,height:1000}});
 await ctx.addInitScript(()=>{let owner=null;Object.defineProperty(document,'fullscreenElement',{get:()=>owner,configurable:true});Element.prototype.requestFullscreen=function(){owner=this;document.dispatchEvent(new Event('fullscreenchange'));return Promise.resolve()};Element.prototype.webkitRequestFullscreen=Element.prototype.requestFullscreen;});
 const page=await ctx.newPage();await page.goto('https://staging.universalmind.tv/invest/',{waitUntil:'networkidle'});await page.click('#enter');await page.click('.destinations a[href="#access"]');await page.click('#open-data-room');await page.waitForSelector('#invitation');
 const before=(await ctx.cookies()).find(c=>c.name==='UM_INVESTOR');
 await page.fill('#invitation',fs.readFileSync(process.env.INVESTOR_QA_TOKEN_FILE,'utf8').trim());await page.click('#private-view button[type="submit"]');
 await page.waitForSelector('#private-view .private-exit');assert.equal(await page.locator('#private-view h2').innerText(),'Private data room');assert.equal(await page.locator('#private-view .private-caption').innerText(),'Impact');assert.equal(await page.locator('#private-view .document-list a').count(),0);
 const after=(await ctx.cookies()).find(c=>c.name==='UM_INVESTOR');assert.notEqual(before.value,after.value);assert(after.secure&&after.httpOnly&&after.sameSite==='Strict');assert.equal(await page.evaluate(()=>document.fullscreenElement===document.documentElement),true);assert.match(page.url(),/#data-room$/);
 result.authenticatedAccess=true;result.rotatedSecureSession=true;result.fullscreenOwnerPreserved=true;result.confidentialDocumentsExposed=0;
 await page.click('#private-view .private-exit button');await page.waitForSelector('#invitation');result.logout=true;
 const forbidden=await ctx.request.get('https://staging.universalmind.tv/invest/.private/invitations.json');assert([403,404].includes(forbidden.status()));result.privateConfigurationBlocked=forbidden.status();
 const missing=await ctx.request.get('https://staging.universalmind.tv/invest/room.php?document=unlisted');assert.equal(missing.status(),404);result.unlistedDocumentsBlocked=404;
 await ctx.close();
}finally{fs.writeFileSync(new URL('./qa/access-results.json',import.meta.url),JSON.stringify(result,null,2));await browser.close();await server.close();}
console.log('PASS authenticated access, rotated secure session, in-experience logout, and private-file restrictions');
