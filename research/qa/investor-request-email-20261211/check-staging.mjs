import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {chromium,webkit} from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
const base='https://staging.universalmind.tv/invest/',out=new URL('.',import.meta.url).pathname;
const root='/Users/benkorbel/.codex/worktrees/investor-creative-master-20261210/universal light';
const reports=[];
for(const engine of ['webkit','chromium']){
 const driver=engine==='webkit'?webkit:chromium;
 const server=await driver.launchServer({headless:true,executablePath:engine==='webkit'?'/Users/benkorbel/Library/Caches/ms-playwright/webkit-2336/pw_run.sh':'/Users/benkorbel/Library/Caches/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-mac-arm64/chrome-headless-shell',args:engine==='chromium'?['--mute-audio']:[]});
 const browser=await driver.connect(server.wsEndpoint());const checks=[],errors=[];
 const ok=(name,value)=>{assert(value,engine+': '+name);checks.push(name)};
 try{
  if(engine==='chromium')ok('Chromium audio disabled before navigation',server.process().spawnargs.includes('--mute-audio'));
  const context=await browser.newContext({viewport:{width:1920,height:1080}});
  await context.addInitScript(()=>{
   window.__mode='none';window.__exitCalls=0;window.__enterCalls=0;
   Object.defineProperty(document,'fullscreenElement',{get:()=>window.__mode==='standard'?document.documentElement:null});
   Object.defineProperty(document,'webkitFullscreenElement',{get:()=>window.__mode==='webkit'?document.documentElement:null});
   Element.prototype.requestFullscreen=Element.prototype.webkitRequestFullscreen=()=>{window.__enterCalls++;return Promise.reject(new Error('Native fullscreen disabled for form QA'));};
   document.exitFullscreen=document.webkitExitFullscreen=()=>{window.__exitCalls++;return Promise.resolve();};
   HTMLMediaElement.prototype.play=function(){throw new Error('Playback disabled for form QA');};
  });
  await context.route('**/*',route=>route.request().resourceType()==='media'?route.abort():route.continue());
  const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
  let navCount=0;page.on('framenavigated',f=>{if(f===page.mainFrame())navCount++;});
  const response=await page.goto(base+'#access',{waitUntil:'networkidle'});
  ok('Staging Access loads',response.status()===200);
  ok('Request form is connected to protected endpoint',await page.locator('#request-form').getAttribute('action')==='request.php'&&!(await page.locator('#request-form').getAttribute('data-creative-preview')));
  const scriptURL=await page.locator('script[src^="portal.js"]').getAttribute('src');
  const served=await context.request.get(base+scriptURL);
  ok('Served request code matches committed source',await served.text()===await fs.readFile(root+'/invest/portal.js','utf8'));
  const mode=async value=>{await page.evaluate(value=>{window.__mode=value;document.dispatchEvent(new Event(value==='webkit'?'webkitfullscreenchange':'fullscreenchange'));},value);};
  const emailHints=()=>page.locator('#access input[type="email"]').evaluateAll(es=>es.map(e=>e.autocomplete));
  ok('Normal browser mode retains email AutoFill', (await emailHints()).every(v=>v==='email'));
  for(const value of ['standard','webkit']){
   await mode(value);
   ok(value+' fullscreen preserves native email hints', (await emailHints()).every(v=>v==='email'));
   await page.locator('#request-email').fill('review@example.com');
   await page.locator('#request-email').press('End');await page.keyboard.type('x');
   ok(value+' typing keeps route and fullscreen state',new URL(page.url()).hash==='#access'&&await page.evaluate(value=>window.__mode===value&&window.__exitCalls===0&&window.__enterCalls===0,value));
  }
  await mode('none');ok('Leaving fullscreen restores normal email AutoFill',(await emailHints()).every(v=>v==='email'));
  await mode('standard');
  let postCount=0,payload=null,mockStatus=201,mockBody={ok:true,reference:'UM-012345ABCD'},abort=false;
  const mock=async route=>{
   if(abort)return route.abort();
   if(route.request().method()==='GET')return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({csrf:'qa-csrf'})});
   postCount++;payload=route.request().postDataJSON();
   await new Promise(resolve=>setTimeout(resolve,300));
   return route.fulfill({status:mockStatus,contentType:'application/json',body:JSON.stringify(mockBody)});
  };
  await page.route('**/request.php',mock);
  await page.locator('#request-name').fill('Review');
  await page.locator('#request-email').fill('review@example.com');
  await page.locator('#request-organisation').fill('Example organisation');
  await page.locator('#request-message').fill('Form interaction verification.');
  await page.locator('input[name="pathway"][value="impact"]').check();
  await page.locator('#request-submit').click();
  ok('Consent is required before sending',postCount===0);
  await page.locator('input[name="consent"]').check();
  await page.locator('#request-submit').click();
  ok('Pending submission prevents repeated clicks',await page.locator('#request-submit').isDisabled());
  await page.locator('#request-form').evaluate(f=>f.requestSubmit());
  await page.waitForFunction(()=>document.querySelector('#request-status').textContent.includes('UM-012345ABCD'));
  ok('In-place success confirms receipt and reference',await page.locator('#request-status').innerText()==='Your request has been received. We will respond by email. Reference: UM-012345ABCD.');
  ok('Only one POST sent while pending',postCount===1);
  ok('Payload contains all form fields, consent, honeypot and CSRF',payload.csrf==='qa-csrf'&&payload.pathway==='impact'&&payload.consent==='yes'&&payload.organisation==='Example organisation'&&payload.website==='');
  ok('Submission preserves fullscreen and page without reload',navCount===1&&await page.evaluate(()=>window.__mode==='standard'&&window.__exitCalls===0&&window.__enterCalls===0));
  mockStatus=429;mockBody={ok:false,message:'Please wait before sending another request.'};
  await page.locator('#request-submit').click();await page.waitForFunction(()=>document.querySelector('#request-status').textContent.startsWith('Please wait'));
  ok('Server rejection is visible and fields remain available',await page.locator('#request-email').inputValue()==='review@example.com'&&!(await page.locator('#request-submit').isDisabled()));
  abort=true;await page.locator('#request-submit').click();await page.waitForFunction(()=>document.querySelector('#request-status').textContent.startsWith('Unable to send'));
  ok('Network failure offers retry and direct email', (await page.locator('#request-status').innerText()).includes('bk@universalmind.tv')&&!(await page.locator('#request-submit').isDisabled()));
  await page.unroute('**/request.php',mock);
  const tokenResponse=await context.request.get(base+'request.php');const token=await tokenResponse.json();
  ok('Live endpoint issues a private CSRF token',tokenResponse.status()===200&&typeof token.csrf==='string'&&(tokenResponse.headers()['cache-control']||'').includes('no-store'));
  const input={...payload,csrf:token.csrf};
  const headers={'Origin':'https://staging.universalmind.tv','Content-Type':'application/json'};
  ok('Invalid CSRF rejected', (await context.request.post(base+'request.php',{headers,data:{...input,csrf:'invalid'}})).status()===403);
  ok('Cross-origin submission rejected',(await context.request.post(base+'request.php',{headers:{...headers,Origin:'https://example.com'},data:input})).status()===403);
  ok('Missing consent rejected by server',(await context.request.post(base+'request.php',{headers,data:{...input,consent:''}})).status()===422);
  ok('Honeypot rejects bot submissions',(await context.request.post(base+'request.php',{headers,data:{...input,website:'https://example.com'}})).status()===422);
  ok('Anonymous request log remains private',[403,404].includes((await context.request.get(base+'.private/requests/access-requests.jsonl')).status()));
  if(engine==='chromium' && process.argv.includes('--send-email-test') && !await fs.stat(out+'test-receipt.json').then(()=>true).catch(()=>false)){
   const message='STAGING TEST: Investor access email delivery verification requested by Ben. This is an automated test, not an investment enquiry.';
   await page.locator('#request-name').fill('Staging verification');await page.locator('#request-email').fill('bk@universalmind.tv');await page.locator('#request-organisation').fill('Universal Mind — staging verification');await page.locator('#request-message').fill(message);
   const received=page.waitForResponse(r=>r.url()===base+'request.php'&&r.request().method()==='POST');
   await page.locator('#request-submit').click();const response=await received;const result=await response.json();
   ok('Real access test is accepted by the live staging endpoint',response.status()===201&&result.ok===true&&/^UM-[A-F0-9]{10}$/.test(result.reference));
   await page.waitForFunction(reference=>document.querySelector('#request-status').textContent.includes(reference),result.reference);
   ok('Real receipt displayed in the same fullscreen experience',new URL(page.url()).hash==='#access'&&navCount===1&&await page.evaluate(()=>window.__mode==='standard'&&window.__exitCalls===0));
   await fs.writeFile(out+'test-receipt.json',JSON.stringify({reference:result.reference,status:response.status(),recipient:'bk@universalmind.tv',source:'staging',message},null,2));
   await page.screenshot({path:out+'desktop-request-received.png'});
  }
  await page.setViewportSize({width:390,height:844});
  ok('Mobile form fits without horizontal overflow',await page.locator('#content').evaluate(e=>e.scrollWidth<=e.clientWidth));
  ok('No JavaScript errors',errors.length===0);
  reports.push({engine,checks,errors});console.log(JSON.stringify({engine,passed:checks.length}));
 }finally{for(const c of browser.contexts()){for(const p of c.pages())await p.locator('video,audio').evaluateAll(es=>es.forEach(e=>e.pause())).catch(()=>{});await c.close();}await browser.close();await server.close();}
}
await fs.writeFile(out+'staging-checks.json',JSON.stringify({base,sourceCommit:'e87d06241',reports,fullscreen:'Standard and Safari-prefixed DOM states simulated; native fullscreen disabled. Native Safari fullscreen exit persists in user proof; Ben confirmed typing stays fullscreen when Safari contact and other-form AutoFill are disabled. Ineffective page override removed.',media:'Playback disabled; all separate browser sessions closed. Prior labelled email test confirmed delivered by the inbox screenshot from Ben; no duplicate message sent during regression checks.'},null,2));
