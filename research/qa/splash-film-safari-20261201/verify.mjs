import { chromium, webkit } from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const out=fileURLToPath(new URL('./',import.meta.url));
const root=fileURLToPath(new URL('../../../',import.meta.url));
const candidate=process.env.QA_CANDIDATE==='1';
const label=candidate?'candidate':'staging';
const cases=[
 {name:'desktop',viewport:{width:1470,height:956},api:'standard',media:true},
 {name:'mobile',viewport:{width:390,height:844},api:'standard',media:true,mobile:true},
 {name:'webkit',viewport:{width:1470,height:956},api:'webkit',media:false,webkit:true},
 {name:'denied',viewport:{width:1470,height:956},api:'standard',media:false,reject:true},
 {name:'close-during-request',viewport:{width:1470,height:956},api:'standard',media:false,delay:true},
 {name:'webkit-close-during-request',viewport:{width:1470,height:956},api:'webkit',media:false,webkit:true,delay:true},
 {name:'existing-fullscreen',viewport:{width:1470,height:956},api:'standard',media:false,preexisting:true}
];
const report={label,nativeFullscreenTested:false,results:[]};
for(const config of cases){
 const item={name:config.name,checks:[],errors:[]};report.results.push(item);
 const profile=await fs.mkdtemp('/private/tmp/um-film-safari-qa-');let context;
 try{
  if(config.webkit){ context=await webkit.launchPersistentContext(profile,{headless:true,viewport:config.viewport}); }
  else {
   context=await chromium.launchPersistentContext(profile,{headless:true,viewport:config.viewport,isMobile:!!config.mobile,hasTouch:!!config.mobile,args:['--mute-audio']});
   const processes=execFileSync('ps',['-axo','command'],{encoding:'utf8'}).split('\n').filter(l=>l.includes('--user-data-dir='+profile));
   assert.ok(processes.length&&processes.every(l=>l.includes('--mute-audio')));item.mutedProcessConfirmed=true;
  }
  // Every fullscreen route is replaced before navigation. WebKit performs no media playback.
  await context.addInitScript((c)=>{
   const q=window.__filmQA={requests:[],exits:0,plays:0,active:null,preexisting:c.preexisting};
   const active=()=>q.active || (q.preexisting?document.documentElement:null);
   Object.defineProperty(document,'fullscreenElement',{configurable:true,get:()=>c.api==='standard'?active():null});
   Object.defineProperty(document,'webkitFullscreenElement',{configurable:true,get:()=>c.api==='webkit'?active():null});
   Object.defineProperty(document,'fullscreenEnabled',{configurable:true,get:()=>c.api==='standard'});
   Object.defineProperty(document,'webkitFullscreenEnabled',{configurable:true,get:()=>c.api==='webkit'});
   const changed=()=>document.dispatchEvent(new Event(c.api==='standard'?'fullscreenchange':'webkitfullscreenchange'));
   const request=function(){
    q.requests.push({tag:this.tagName,userActivation:navigator.userActivation?.isActive,plays:q.plays});
    if(this.tagName==='DIALOG')return Promise.reject(new TypeError('Dialog is not a valid fullscreen target'));
    if(c.reject)return Promise.reject(new DOMException('Test denial','NotAllowedError'));
    const result = new Promise(resolve=>{
     const finish=()=>{q.active=this;changed();resolve();};
     if(c.delay)q.finish=finish;else setTimeout(finish,10);
    });
    return c.api==='webkit'?undefined:result;
   };
   Object.defineProperty(Element.prototype,'requestFullscreen',{configurable:true,value:c.api==='standard'?request:undefined});
   Object.defineProperty(Element.prototype,'webkitRequestFullscreen',{configurable:true,value:c.api==='webkit'?request:undefined});
   Object.defineProperty(Element.prototype,'webkitRequestFullScreen',{configurable:true,value:undefined});
   const exit=()=>{q.exits++;q.active=null;q.preexisting=false;changed();return Promise.resolve();};
   document.exitFullscreen=exit;document.webkitExitFullscreen=exit;
   HTMLVideoElement.prototype.webkitEnterFullscreen=()=>{throw new Error('Native video fullscreen is forbidden in this test');};
   const originalPlay=HTMLMediaElement.prototype.play;
   HTMLMediaElement.prototype.play=function(){
    q.plays++;
    if(c.media)return originalPlay.call(this);
    this.__qaPlaying=true;
    for(const event of ['play','canplay','playing','timeupdate'])this.dispatchEvent(new Event(event));
    return Promise.resolve();
   };
   if(!c.media){
    HTMLMediaElement.prototype.canPlayType=()=> 'probably';
    HTMLMediaElement.prototype.load=function(){};
    HTMLMediaElement.prototype.pause=function(){this.__qaPlaying=false;this.dispatchEvent(new Event('pause'));};
    Object.defineProperty(HTMLMediaElement.prototype,'paused',{configurable:true,get(){return !this.__qaPlaying;}});
    Object.defineProperty(HTMLMediaElement.prototype,'duration',{configurable:true,get:()=>71.08});
    Object.defineProperty(HTMLMediaElement.prototype,'currentTime',{configurable:true,get(){return this.__qaTime??35;},set(t){this.__qaTime=t;}});
   }
  },config);
  if(!config.media)await context.route(/cloudflarestream\.com/,r=>r.abort());
  const page=await context.newPage();page.setDefaultTimeout(15000);
  page.on('pageerror',error=>item.errors.push(error.message));
  if(candidate)await page.route('https://staging.universalmind.tv/',r=>r.fulfill({path:root+'index.html',contentType:'text/html'}));
  await page.goto('https://staging.universalmind.tv/',{waitUntil:'networkidle'});
  const opener=page.locator('[data-film-open]'),video=page.locator('[data-film-video]'),dialog=page.locator('[data-film-dialog]');
  assert.equal(await video.getAttribute('src'),null);
  await page.locator('[data-access-password]').fill('retained-draft');
  await opener.click();
  await dialog.waitFor({state:'visible'});
  await page.waitForFunction(()=>getComputedStyle(document.querySelector('[data-film-dialog]')).opacity==='1');
  const initial=await page.evaluate(()=>({requests:window.__filmQA.requests,focus:document.activeElement.hasAttribute('data-film-focus'),outline:getComputedStyle(document.querySelector('[data-film-close]')).outlineStyle,background:getComputedStyle(document.querySelector('dialog')).backgroundColor,backdrop:getComputedStyle(document.querySelector('dialog'),'::backdrop').backgroundColor,splash:getComputedStyle(document.querySelector('.access-shell')).visibility}));
  const auto=!config.mobile&&!config.preexisting;
  assert.equal(initial.requests.length,auto?1:0);
  if(auto){assert.equal(initial.requests[0].tag,'HTML');assert.equal(initial.requests[0].userActivation,true);if(!config.media)assert.equal(initial.requests[0].plays,1);}
  assert.equal(initial.focus,true);assert.equal(initial.outline,'none');
  assert.equal(initial.background,'rgba(0, 0, 0, 0.96)');assert.equal(initial.backdrop,'rgba(0, 0, 0, 0)');assert.equal(initial.splash,'hidden');
  item.checks.push('Desktop fullscreen requested on HTML in the original click, after initiating native HLS playback; mobile keeps inline lightbox; no close-button focus ring; 96% black with transparent backdrop');
  if(config.media){
   await page.waitForFunction(()=>document.querySelector('[data-film-video]').currentTime>1,{},{timeout:60000});
   const t=await video.evaluate(v=>v.currentTime);await page.waitForTimeout(1200);assert.ok(await video.evaluate(v=>v.currentTime)>t);
   assert.equal(await video.evaluate(v=>v.controls),false);assert.equal(await page.getByRole('slider').count(),0);
   const count=await page.locator('[data-film-remaining]').textContent();await page.waitForTimeout(1100);assert.notEqual(await page.locator('[data-film-remaining]').textContent(),count);
   item.checks.push('Real muted Cloudflare playback advances and countdown decreases with no playback bar');
  }
  const geometry=async()=>page.evaluate(()=>{
   const screen=document.querySelector('.film-screen'),counter=document.querySelector('[data-film-remaining]');
   const b=screen.getBoundingClientRect(),t=counter.getBoundingClientRect();
   const rx=b.width*.178,ry=b.height*.084;
   const x=t.left-b.left,y=t.bottom-b.top;
   const safe=x>=rx || y<=b.height-ry || ((x-rx)/rx)**2+((y-(b.height-ry))/ry)**2<1;
   const phone=document.querySelector('[data-film-phone]').getBoundingClientRect();
   return {safe,leftInset:x,bottomInset:b.bottom-t.bottom,phoneInViewport:phone.top>=0&&phone.bottom<=innerHeight,viewport:{width:innerWidth,height:innerHeight}};
  });
  const g=await geometry();assert.equal(g.safe,true);assert.equal(g.phoneInViewport,true);item.geometry=[g];
  if(!config.mobile){await page.setViewportSize({width:1920,height:1080});await page.waitForTimeout(80);const g=await geometry();assert.equal(g.safe,true);assert.equal(g.phoneInViewport,true);item.geometry.push(g);}
  if(['desktop','mobile','webkit'].includes(config.name))await page.screenshot({path:out+label+'-'+config.name+'.png'});
  item.checks.push('Countdown rectangle remains inside curved screen at normal and fullscreen-sized viewports');
  if(config.name==='desktop'){await page.keyboard.press('Tab');assert.equal(await page.locator('[data-film-fullscreen]').evaluate(b=>b===document.activeElement),true);assert.equal(await page.locator('[data-film-fullscreen]').evaluate(b=>getComputedStyle(b).outlineWidth),'2px');item.checks.push('Keyboard navigation retains a visible focus indicator');}
  if(config.delay){
   await page.locator('[data-film-close]').click();await page.evaluate(()=>window.__filmQA.finish());
   await page.waitForFunction(()=>window.__filmQA.exits===1);assert.equal(await dialog.evaluate(d=>d.open),false);
   item.checks.push('Closing during a pending fullscreen request releases fullscreen after it resolves');
  } else {
   if(!config.reject&&!config.preexisting){
    const count=await page.evaluate(()=>window.__filmQA.requests.length);
    if(config.mobile){await page.getByRole('button',{name:'Enter fullscreen',exact:true}).click();await page.waitForFunction(()=>window.__filmQA.requests.length===1);}
    await page.getByRole('button',{name:'Exit fullscreen',exact:true}).click();
    await page.getByRole('button',{name:'Enter fullscreen',exact:true}).click();
    assert.ok(await page.evaluate(()=>window.__filmQA.requests.length)>count);
    assert.equal(await dialog.evaluate(d=>d.open),true);
    item.checks.push('Fullscreen control enters and exits via the supported API while the film stays open');
   }
   const beforeClose=await page.evaluate(()=>({exits:window.__filmQA.exits,active:!!window.__filmQA.active}));
   await page.locator('[data-film-close]').click();
   if(beforeClose.active&&!config.preexisting)assert.equal(await page.evaluate(()=>window.__filmQA.exits),beforeClose.exits+1);
   if(config.preexisting)assert.equal(await page.evaluate(()=>window.__filmQA.exits),0);
   if(config.reject)assert.equal(await page.evaluate(()=>window.__filmQA.exits),0);
   item.checks.push(config.preexisting?'Pre-existing fullscreen is preserved on close':'Close leaves a clean splash after successful or rejected fullscreen');
  }
  assert.equal(await video.getAttribute('src'),null);assert.equal(await video.evaluate(v=>v.paused),true);
  assert.equal(await page.locator('[data-access-password]').inputValue(),'retained-draft');
  assert.equal(await opener.evaluate(b=>b===document.activeElement),true);
  assert.equal(await page.locator('body').evaluate(b=>b.classList.contains('film-open')),false);
  assert.deepEqual(item.errors,[]);item.passed=true;
  console.log(label,config.name,'passed');
 }catch(error){item.failure=error.stack;console.error(config.name,error.message);process.exitCode=1;}
 finally{
  for(const page of context?.pages()||[])await page.evaluate(()=>document.querySelectorAll('video,audio').forEach(m=>m.pause())).catch(()=>{});
  await context?.close();await fs.rm(profile,{recursive:true,force:true});
  await fs.writeFile(out+label+'-verification.json',JSON.stringify(report,null,2)+'\n');
 }
}
