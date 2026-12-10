import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {chromium,webkit} from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
const root='/Users/benkorbel/.codex/worktrees/investor-creative-master-20261210/universal light';
const out=new URL('.',import.meta.url).pathname, local=process.argv.includes('--candidate');
const base='https://invest.universalmind.tv/';
const reports=[];
for(const engine of ['webkit','chromium']){
 const driver=engine==='webkit'?webkit:chromium;
 const server=await driver.launchServer({headless:true,executablePath:engine==='webkit'?'/Users/benkorbel/Library/Caches/ms-playwright/webkit-2336/pw_run.sh':'/Users/benkorbel/Library/Caches/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-mac-arm64/chrome-headless-shell',args:engine==='chromium'?['--mute-audio']:[]});
 const browser=await driver.connect(server.wsEndpoint()), checks=[], errors=[];
 const ok=(name,value)=>{assert(value,engine+': '+name);checks.push(name)};
 try{
  if(engine==='chromium')ok('Process audio disabled',server.process().spawnargs.includes('--mute-audio'));
  const context=await browser.newContext({viewport:{width:1920,height:1080}});
  await context.addInitScript(()=>{
   window.__fs=null;window.__exitCalls=0;window.__enterCalls=0;
   Object.defineProperty(document,'fullscreenElement',{get:()=>window.__fs==='standard'?document.documentElement:null});
   Object.defineProperty(document,'webkitFullscreenElement',{get:()=>window.__fs==='webkit'?document.documentElement:null});
   Element.prototype.requestFullscreen=Element.prototype.webkitRequestFullscreen=()=>{window.__enterCalls++;return Promise.reject(new Error('Native fullscreen disabled in automated layout QA'));};
   document.exitFullscreen=document.webkitExitFullscreen=()=>{window.__exitCalls++;return Promise.resolve()};
   HTMLMediaElement.prototype.play=()=>{throw new Error('No playback in form QA')};
  });
  await context.route('**/*',async route=>{
   const r=route.request(),url=new URL(r.url());
   if(r.resourceType()==='media')return route.abort();
   if(local && url.origin==='https://staging.universalmind.tv' && ['/invest/','/invest/portal.js','/invest/creative.css'].includes(url.pathname)){
    const name=url.pathname==='/invest/'?'index.html':url.pathname.split('/').at(-1);
    return route.fulfill({path:root+'/invest/'+name,contentType:name.endsWith('.js')?'text/javascript':name.endsWith('.css')?'text/css':'text/html'});
   }
   return route.continue();
  });
  const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
  let navigationCount=0;page.on('framenavigated',f=>{if(f===page.mainFrame())navigationCount++});
  ok('Access page loads',(await page.goto(base+'#access',{waitUntil:'networkidle'})).status()===200);
  if(!local){
   for(const name of ['portal.js','creative.css']){
    const asset=await page.locator(name.endsWith('.js')?'script[src^="'+name+'"]':'link[href^="'+name+'"]').getAttribute(name.endsWith('.js')?'src':'href');
    const response=await context.request.get(base+asset);
    ok('Served '+name+' matches committed candidate',response.status()===200&&await response.text()===await fs.readFile(root+'/invest/'+name,'utf8'));
   }
  }
  const mode=async value=>page.evaluate(value=>{window.__fs=value;document.dispatchEvent(new Event(value==='webkit'?'webkitfullscreenchange':'fullscreenchange'));},value);
  const field=id=>page.locator('#'+id);
  const isSafari=engine==='webkit';
  ok('Normal mode retains native inputs',await field('request-email').evaluate(e=>e.tagName==='INPUT'&&e.type==='email'&&e.autocomplete==='email'));
  const normalSize=await field('request-email').boundingBox();
  await field('request-name').fill('Review');await field('request-email').fill('review@example.com');await field('request-organisation').fill('Example organisation');
  for(const fsMode of ['standard','webkit']){
   await mode(fsMode);
   ok(fsMode+' field type is scoped by browser',await field('request-email').evaluate((e,isSafari)=>e.tagName===(isSafari?'TEXTAREA':'INPUT'),isSafari));
   ok(fsMode+' label still targets email control',await page.locator('#request-form').getByLabel('Email',{exact:true}).count()===1);
   ok(fsMode+' existing values retained',await field('request-name').inputValue()==='Review'&&await field('request-email').inputValue()==='review@example.com');
   const currentSize=await field('request-email').boundingBox();
   ok(fsMode+' field dimensions preserved',Math.abs(currentSize.height-normalSize.height)<.5&&Math.abs(currentSize.width-normalSize.width)<.5);
   await mode(null);
  }
  await mode('standard');
  if(isSafari){
   await field('request-email').fill('not-an-email');
   ok('Email syntax validation retained',await field('request-email').evaluate(e=>!e.validity.valid&&!!e.validationMessage));
   await field('request-email').fill('review@example.com');
   ok('Corrected email clears custom validity',await field('request-email').evaluate(e=>e.validity.valid));
   await field('request-organisation').fill('Line one\nLine two');
   ok('Multiline paste remains single-line',await field('request-organisation').inputValue()==='Line oneLine two');
   await field('request-name').fill('林 明');
   await field('request-name').evaluate(e=>{e.value='林\n明';e.dispatchEvent(new InputEvent('input',{bubbles:true,isComposing:true}))});
   ok('IME composition is not interrupted',await field('request-name').inputValue()==='林\n明');
   await field('request-name').evaluate(e=>e.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true})));
   ok('Composition ends in a valid single-line value',await field('request-name').inputValue()==='林明');
  }
  await field('request-name').fill('Review');await field('request-email').fill('review@example.com');await field('request-organisation').fill('Example organisation');
  await page.locator('a[href="#company"]').click();await page.locator('.primary-nav a[href="#access"]').click();
  ok('Navigation preserves values and closed data room',await field('request-email').inputValue()==='review@example.com'&&!(await page.locator('.room-contents').getAttribute('open')));
  await page.getByRole('tab',{name:'Invitation sign-in'}).click();
  ok('Invitation field also supports fullscreen editing',await field('signin-email').evaluate((e,isSafari)=>e.tagName===(isSafari?'TEXTAREA':'INPUT'),isSafari));
  await field('signin-email').fill('invite@example.com');await mode(null);
  ok('Exit restores invitation email input and value',await field('signin-email').evaluate(e=>e.type==='email'&&e.autocomplete==='email'&&e.value==='invite@example.com'));
  await page.getByRole('tab',{name:'Request access',exact:true}).click();await mode('standard');
  let count=0,payload=null;
  const beforeSubmitNavigation=navigationCount;
  const mockRequest=async route=>{
   if(route.request().method()==='GET')return route.fulfill({contentType:'application/json',body:JSON.stringify({csrf:'qa-csrf'})});
   count++;payload=route.request().postDataJSON();
   return route.fulfill({status:201,contentType:'application/json',body:JSON.stringify({ok:true,reference:'UM-012345ABCD'})});
  };
  await page.route('**/request.php',mockRequest);
  await field('request-submit').click();ok('Missing consent blocks sending',count===0);
  await page.locator('input[name="consent"]').check();await page.locator('input[name="pathway"][value="impact"]').check();
  await field('request-email').fill('invalid');await field('request-email').press('Enter');ok('Enter cannot submit malformed email',count===0);
  await field('request-email').fill('review@example.com');await field('request-email').press('Enter');
  await page.waitForFunction(()=>document.querySelector('#request-status').textContent.includes('UM-012345ABCD'));
  ok('Enter submits once without leaving route',count===1&&navigationCount===beforeSubmitNavigation);
  ok('POST keys and values match original contract',payload.name==='Review'&&payload.email==='review@example.com'&&payload.organisation==='Example organisation'&&payload.pathway==='impact'&&payload.consent==='yes'&&payload.csrf==='qa-csrf'&&payload.website==='');
  ok('No programmatic fullscreen exits or re-entry loops',await page.evaluate(()=>window.__fs==='standard'&&window.__exitCalls===0&&window.__enterCalls===0));
  await page.unroute('**/request.php',mockRequest);
  const tokenResponse=await context.request.get(base+'request.php'),token=await tokenResponse.json();
  ok('Production endpoint issues private CSRF token',tokenResponse.status()===200&&typeof token.csrf==='string'&&(tokenResponse.headers()['cache-control']||'').includes('no-store'));
  const headers={'Origin':'https://invest.universalmind.tv','Content-Type':'application/json'},input={...payload,csrf:token.csrf};
  ok('Invalid CSRF rejected',(await context.request.post(base+'request.php',{headers,data:{...input,csrf:'invalid'}})).status()===403);
  ok('Cross-origin submission rejected',(await context.request.post(base+'request.php',{headers:{...headers,Origin:'https://example.com'},data:input})).status()===403);
  ok('Missing consent rejected server-side',(await context.request.post(base+'request.php',{headers,data:{...input,consent:''}})).status()===422);
  ok('Honeypot rejects bot submission',(await context.request.post(base+'request.php',{headers,data:{...input,website:'https://example.com'}})).status()===422);
  for(const path of ['.private/requests/access-requests.jsonl','.private/invitations.json'])ok('Private file denied: '+path,[403,404].includes((await context.request.get(base+path)).status()));
  await mode(null);
  ok('Original email input and AutoFill restored with value',await field('request-email').evaluate(e=>e.tagName==='INPUT'&&e.type==='email'&&e.autocomplete==='email'&&e.value==='review@example.com'));
  for(let i=0;i<3;i++){await mode('standard');await mode(null)}
  ok('Repeated transitions create no duplicate fields',await page.locator('#request-email').count()===1&&await field('request-email').inputValue()==='review@example.com');
  await mode('standard');await field('request-organisation').focus();await page.screenshot({path:out+engine+'-desktop.png'});
  await page.setViewportSize({width:390,height:844});
  await mode(null);const mobileNormal=await field('request-email').boundingBox();await mode('standard');
  const mobileFullscreen=await field('request-email').boundingBox();
  ok('Narrow desktop window field dimensions preserved',Math.abs(mobileNormal.height-mobileFullscreen.height)<.5&&Math.abs(mobileNormal.width-mobileFullscreen.width)<.5);
  await field('request-organisation').scrollIntoViewIfNeeded();
  ok('Mobile width has no horizontal overflow',await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.screenshot({path:out+engine+'-mobile.png'});
  ok('No page errors',errors.length===0);
  reports.push({engine,scope:'Simulated fullscreen state for integration; not native Safari AutoFill verification',checks,errors});
 } finally{await browser.close();await server.close()}
}
await fs.writeFile(out+(local?'candidate-checks.json':'production-checks.json'),JSON.stringify({at:new Date().toISOString(),local,reports},null,2));
console.log(JSON.stringify(reports.map(r=>({engine:r.engine,passed:r.checks.length})),null,2));
