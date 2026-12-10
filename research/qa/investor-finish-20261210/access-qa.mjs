import fs from 'node:fs';
import assert from 'node:assert/strict';
import {chromium} from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
const token=fs.readFileSync(process.env.INVESTOR_QA_TOKEN_FILE,'utf8').trim();
const invitation=fs.readFileSync(process.env.INVESTOR_QA_INVITATION_FILE,'utf8').trim();
const base='https://staging.universalmind.tv',endpoint=base+'/invest/request.php';
const results={checks:[],outboundNotificationsSuppressed:true};
const server=await chromium.launchServer({headless:true,executablePath:'/Users/benkorbel/Library/Caches/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-mac-arm64/chrome-headless-shell',args:['--mute-audio']});assert(server.process().spawnargs.includes('--mute-audio'));
const browser=await chromium.connect(server.wsEndpoint());
const check=text=>{results.checks.push(text);console.log('PASS '+text)};
try{
 const ctx=await browser.newContext({viewport:{width:1440,height:1000}});
 await ctx.addInitScript(()=>{let owner=null;Object.defineProperty(document,'fullscreenElement',{get:()=>owner,configurable:true});Element.prototype.requestFullscreen=function(){owner=this;document.dispatchEvent(new Event('fullscreenchange'));return Promise.resolve()};Element.prototype.webkitRequestFullscreen=Element.prototype.requestFullscreen;});
 await ctx.route(endpoint,route=>route.continue({headers:{...route.request().headers(),'X-Investor-QA':token}}));
 const page=await ctx.newPage();await page.goto(base+'/invest/',{waitUntil:'networkidle'});await page.click('#enter');await page.locator('.desktop-nav a[href="#access"]').click();
 const payload={name:'Investor staging verification',email:'qa@example.invalid',organisation:'Quality assurance',pathway:'impact',message:'Synthetic staging request; no real contact or documents.',consent:'yes',website:''};
 await page.fill('#request-name',payload.name);await page.fill('#request-email',payload.email);await page.fill('#request-organisation',payload.organisation);await page.locator('input[name="pathway"][value="impact"]').check();await page.fill('#request-message',payload.message);await page.locator('input[name="consent"]').check();
 const receipt=page.waitForResponse(r=>r.url()===endpoint&&r.request().method()==='POST');await page.click('#request-submit');const response=await receipt;assert.equal(response.status(),201);const result=await response.json();assert.equal(result.ok,true);assert.match(result.reference,/^UM-[A-F0-9]{10}$/);assert.deepEqual(Object.keys(result).sort(),['ok','reference']);results.requestReference=result.reference;
 await page.waitForSelector('#request-status[data-state="success"]');assert.equal(await page.inputValue('#request-email'),'');assert.equal(await page.evaluate(()=>document.fullscreenElement===document.documentElement),true);check('Real browser Request access submits successfully, returns a receipt and clears contact fields');
 const getToken=async()=> (await (await ctx.request.get(endpoint)).json()).csrf;
 const csrf=await getToken();
 const post=(body,origin=base,qa=token)=>ctx.request.post(endpoint,{headers:{Origin:origin,'X-Investor-QA':qa,'Content-Type':'application/json'},data:body});
 let api=await post({...payload,csrf});assert.equal(api.status(),200);assert.equal((await api.json()).reference,result.reference);check('Duplicate submission returns the same receipt without a duplicate request');
 for(const [name,body,origin,expected] of [
  ['Missing consent',{...payload,consent:'',csrf},base,422],
  ['Invalid email',{...payload,email:'invalid',csrf},base,422],
  ['Invalid pathway',{...payload,pathway:'administrator',csrf},base,422],
  ['Honeypot',{...payload,website:'https://example.invalid',csrf},base,422],
  ['Invalid CSRF',{...payload,csrf:'bad'},base,403],
  ['Cross-origin request',{...payload,csrf},'https://example.invalid',403],
  ['Oversized request',{...payload,csrf,extra:'x'.repeat(9000)},base,413]
 ]){api=await post(body,origin);assert.equal(api.status(),expected,name);check(name+' rejected');}
 api=await post({...payload,csrf},base,'0'.repeat(64));assert.equal(api.status(),422);check('A forged QA header cannot enable the reserved test address');
 for(let n=2;n<=5;n++){api=await post({...payload,csrf,message:'Synthetic distinct staging request '+n});assert.equal(api.status(),201);}
 api=await post({...payload,csrf,message:'Synthetic rate-limited request'});assert.equal(api.status(),429);check('Persistent request rate limit blocks a sixth distinct request');
 const cookieBefore=(await ctx.cookies()).find(c=>c.name==='UM_INVESTOR');
 await page.click('#sign-in-tab');await page.waitForSelector('#invitation');await page.fill('#invitation',invitation);await page.click('#private-view button[type="submit"]');await page.waitForSelector('#private-view .private-exit');assert.equal(await page.locator('#private-view h2').innerText(),'Private data room');assert.equal(await page.locator('#private-view .private-caption').innerText(),'Impact');assert.equal(await page.locator('#private-view .document-list a').count(),0);
 const cookieAfter=(await ctx.cookies()).find(c=>c.name==='UM_INVESTOR');assert.notEqual(cookieBefore.value,cookieAfter.value);assert(cookieAfter.secure&&cookieAfter.httpOnly&&cookieAfter.sameSite==='Strict');assert.equal(await page.evaluate(()=>document.fullscreenElement===document.documentElement),true);check('Invitation access rotates a secure session and preserves fullscreen ownership');
 await page.click('#private-view .private-exit button');await page.waitForSelector('#invitation');check('Sign out returns to invitation sign-in');
 for(const path of ['/invest/.private/invitations.json','/invest/.private/requests/qa-access-requests.jsonl']){api=await ctx.request.get(base+path);assert([403,404].includes(api.status()));}api=await ctx.request.get(base+'/invest/room.php?document=unlisted');assert.equal(api.status(),404);check('Private invitations, access-request records and unlisted documents cannot be read publicly');
 await ctx.close();
}finally{fs.writeFileSync(new URL('./qa/access-results.json',import.meta.url),JSON.stringify(results,null,2));await browser.close();await server.close();}
