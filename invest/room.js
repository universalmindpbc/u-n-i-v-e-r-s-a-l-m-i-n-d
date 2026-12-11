(() => {
 'use strict';
 const main=document.querySelector('#room-main'),reduced=matchMedia('(prefers-reduced-motion:reduce)');
 let cleanup=()=>{},navigation=0;
 const embedded=(()=>{try{return window.parent!==window && window.frameElement?.id==='private-room-frame' && parent.location.origin===location.origin;}catch{return false;}})();
 const notifyParent=type=>{if(embedded)parent.postMessage({type},location.origin);};
 const fullscreen=()=>{const doc=embedded?parent.document:document;return Boolean(doc.fullscreenElement||doc.webkitFullscreenElement);};
 if(embedded && document.body.dataset.authenticated!=='true')notifyParent('um:room:expired');
 document.querySelector('.room-masthead .brand')?.addEventListener('click',event=>{if(embedded){event.preventDefault();notifyParent('um:room:close');}});
 addEventListener('message',event=>{if(embedded&&event.origin===location.origin&&event.source===parent&&event.data?.type==='um:room:fullscreen')syncFullscreen();});
  // Safari's contact AutoFill popover can dismiss DOM fullscreen. In that mode
  // only, use native one-line textareas: no contact popover, same labels, values,
  // validation and POST fields. Restore the original inputs and AutoFill on exit.
  const desktopSafari = /Macintosh/.test(navigator.userAgent) &&
    /Version\/[\d.]+.*Safari\//.test(navigator.userAgent) && navigator.maxTouchPoints < 2;
  const fullscreenFields = desktopSafari ? [...document.querySelectorAll('.room-signin input:not([type=hidden]):not([type=password])')].map(input => {
    const editor = document.createElement('textarea');
    for (const {name, value} of input.attributes) {
      if (!['type', 'autocomplete'].includes(name)) editor.setAttribute(name, value);
    }
    editor.classList.add('fullscreen-field');
    editor.rows = 1;
    editor.wrap = 'off';
    editor.autocomplete = 'off';
    editor.setAttribute('aria-multiline', 'false');
    editor.spellcheck = false;
    if (input.type === 'email') {
      editor.inputMode = 'email';
      editor.autocapitalize = 'none';
    }
    const syncValue = () => {
      const start = editor.selectionStart, end = editor.selectionEnd;
      input.value = editor.value.replace(/[\r\n]/g, '');
      if (editor.value !== input.value) {
        editor.value = input.value;
        editor.setSelectionRange(Math.min(start, editor.value.length), Math.min(end, editor.value.length));
      }
      editor.setCustomValidity(input.validity.valid ? '' : input.validationMessage);
    };
    editor.addEventListener('input', event => { if (!event.isComposing) syncValue(); });
    editor.addEventListener('compositionend', syncValue);
    editor.addEventListener('keydown', event => {
      if (event.key === 'Enter' && !event.isComposing) {
        event.preventDefault();
        syncValue();
        editor.form?.requestSubmit();
      }
    });
    return {input, editor, syncValue};
  }) : [];
  function syncFullscreenFields() {
    const active = fullscreen();
    for (const {input, editor, syncValue} of fullscreenFields) {
      const from = active ? input : editor, to = active ? editor : input;
      if (!from.isConnected) continue;
      const focused = document.activeElement === from;
      const start = from.selectionStart, end = from.selectionEnd;
      if (active) { editor.value = input.value; syncValue(); }
      else syncValue();
      from.replaceWith(to);
      if (focused) {
        to.focus({preventScroll: true});
        if (start !== null && to.type !== 'email') to.setSelectionRange(start, end);
      }
    }
  }

 const fullButton=document.querySelector('[data-fullscreen]');
 function syncFullscreen(){syncFullscreenFields();fullButton.hidden=fullscreen();}
 fullButton?.addEventListener('click',async()=>{try{const target=embedded?parent.document.documentElement:document.documentElement;await(target.requestFullscreen||target.webkitRequestFullscreen)?.call(target);}catch{}syncFullscreen();});
 document.addEventListener('fullscreenchange',syncFullscreen);document.addEventListener('webkitfullscreenchange',syncFullscreen);syncFullscreen();
 // Existing multilingual identity and page-timeline flower movement.
 const mark=document.querySelector('[data-wordmark]'),flower=document.querySelector('.brand-flower');
 let language=0,timers=[],frame=0,last=null,angle=0;
 function showLanguage(index){[...mark.children].forEach((x,i)=>x.classList.toggle('is-visible',i===index));}
 function stopIdentity(){timers.forEach(clearTimeout);timers=[];cancelAnimationFrame(frame);frame=0;last=null;}
 function rotate(t){if(last!==null)angle=(angle+(t-last)*.12)%360;last=t;flower.style.transform=`rotate(${angle}deg)`;frame=requestAnimationFrame(rotate);}
 function cycle(first=false){if(first)showLanguage(language);else timers.push(setTimeout(()=>showLanguage(language),1000));timers.push(setTimeout(()=>showLanguage(-1),7600));timers.push(setTimeout(()=>{language=(language+1)%3;cycle();},9000));}
 function identity(){stopIdentity();if(document.hidden)return;showLanguage(language);if(!reduced.matches){cycle(true);frame=requestAnimationFrame(rotate);}}
 reduced.addEventListener('change',identity);document.addEventListener('visibilitychange',identity);window.addEventListener('pagehide',stopIdentity);window.addEventListener('pageshow',identity);document.addEventListener('fullscreenchange',identity);document.addEventListener('webkitfullscreenchange',identity);identity();
 async function navigate(href,push=true){const url=new URL(href,location.href);if(url.origin!==location.origin)return;const serial=++navigation;main.setAttribute('aria-busy','true');try{const request=new URL(url);request.searchParams.set('fragment','1');const response=await fetch(request,{credentials:'same-origin',cache:'no-store',headers:{'X-Requested-With':'data-room'}});if(serial!==navigation)return;if(!response.ok){if(response.status===403){if(embedded)notifyParent('um:room:expired');else location.href='./#access?view=sign-in';return;}throw Error('The document is temporarily unavailable.');}const html=await response.text();if(serial!==navigation)return;cleanup();main.innerHTML=html;if(push)history.pushState({},'',url);init();window.scrollTo({top:0,behavior:'instant'});main.querySelector('h1')?.focus({preventScroll:true});}catch(error){const status=document.createElement('p');status.className='viewer-error';status.setAttribute('role','alert');status.textContent=error.message;main.prepend(status);}finally{main.removeAttribute('aria-busy');}}
 document.addEventListener('click',event=>{const a=event.target.closest('a[data-room-link]');if(!a||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;event.preventDefault();navigate(a.href);});
 addEventListener('popstate',()=>navigate(location.href,false));
 document.addEventListener('click',event=>{const a=event.target.closest('.scroll-cue');if(!a||event.defaultPrevented)return;const target=document.querySelector(a.getAttribute('href'));if(!target)return;event.preventDefault();const disclosure=target.querySelector('.room-support-disclosure');if(disclosure)disclosure.open=true;(disclosure?.querySelector('summary')||target.querySelector('h2'))?.focus({preventScroll:true});target.scrollIntoView({behavior:reduced.matches?'instant':'smooth',block:'start'});});
 // Original journey selection and keyboard behaviour, reused with the approved default.
 function tabs(buttons,activate){buttons.forEach((b,i)=>{b.addEventListener('click',()=>activate(b));b.addEventListener('keydown',e=>{let n=null;if(['ArrowRight','ArrowDown'].includes(e.key))n=(i+1)%buttons.length;if(['ArrowLeft','ArrowUp'].includes(e.key))n=(i-1+buttons.length)%buttons.length;if(e.key==='Home')n=0;if(e.key==='End')n=buttons.length-1;if(n===null)return;e.preventDefault();activate(buttons[n]);buttons[n].focus({preventScroll:true});});});}
 // Keep one chapter visible, with independent reading space for its full content.
 function initChapters(article,chapters,labels,title,disposers){
  if(chapters.length<2)return;
  article.classList.add('room-chapter-deck');
  const abort=new AbortController(),signal=abort.signal;
  const viewport=document.createElement('div');viewport.className='light-chapter-viewport';
  const nav=document.createElement('nav');nav.className='light-chapter-control';nav.setAttribute('aria-label',title);
  const tablist=document.createElement('div');tablist.className='light-chapter-tabs';tablist.setAttribute('role','tablist');tablist.setAttribute('aria-orientation','vertical');tablist.setAttribute('aria-label',title);
  const panels=[],buttons=[];
  chapters.forEach((chapter,i)=>{
   const panel=document.createElement('div');panel.className='light-chapter-panel';panel.id=chapter.id+'-panel';panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby','light-chapter-tab-'+i);panel.tabIndex=0;panel.append(chapter);viewport.append(panel);panels.push(panel);
   const button=document.createElement('button');button.type='button';button.id='light-chapter-tab-'+i;button.setAttribute('role','tab');button.setAttribute('aria-controls',panel.id);button.dataset.chapter=chapter.id;
   button.setAttribute('aria-label','0'+(i+1)+' / '+labels[i]);button.title=labels[i];button.innerHTML='<span class="chapter-dot" aria-hidden="true"></span>';
   tablist.append(button);buttons.push(button);
  });
  nav.append(tablist);article.append(viewport,nav);document.body.classList.add('light-deck');
  let active=-1,lastWheel=0,wheelSum=0,wheelDirection=0,gestureUsed=false;
  const atEdge=(panel,direction)=>direction>0?panel.scrollTop+panel.clientHeight>=panel.scrollHeight-2:panel.scrollTop<=2;
  function show(index,{focus=false,edge='top',updateHash=true}={}){
   if(index<0||index>=panels.length||index===active)return;
   active=index;
   panels.forEach((panel,i)=>{panel.hidden=i!==index;buttons[i].setAttribute('aria-selected',String(i===index));buttons[i].tabIndex=i===index?0:-1;});
   panels[index].scrollTop=edge==='bottom'?panels[index].scrollHeight:0;
   if(updateHash){const url=new URL(location.href);url.hash=chapters[index].id;history.replaceState(history.state,'',url);}
   if(focus)buttons[index].focus({preventScroll:true});
  }
  buttons.forEach((button,i)=>{
   button.addEventListener('click',()=>show(i),{signal});
   button.addEventListener('keydown',event=>{
    const target={ArrowRight:Math.min(panels.length-1,i+1),ArrowDown:Math.min(panels.length-1,i+1),ArrowLeft:Math.max(0,i-1),ArrowUp:Math.max(0,i-1),Home:0,End:panels.length-1}[event.key];
    if(target===undefined)return;event.preventDefault();show(target,{focus:true});
   },{signal});
  });
  article.addEventListener('click',event=>{
   const link=event.target.closest('a[href^="#"]');
   if(!link)return;
   const index=chapters.findIndex(chapter=>chapter.id===link.hash.slice(1)||chapter.querySelector(link.hash));
   if(index<0)return;
   event.preventDefault();show(index);
  },{signal});
  // Read from any part of the room, including its intentional empty margins.
  document.addEventListener('wheel',event=>{
   if(event.ctrlKey||document.querySelector('#document-viewer[open]')||event.target.closest('input,select,textarea,[role=slider]'))return;
   const horizontal=Math.abs(event.deltaX)>Math.abs(event.deltaY),delta=horizontal?event.deltaX:event.deltaY;
   if(!delta)return;
   const rail=horizontal&&event.target.closest('.journey-track');
   if(rail&&rail.scrollWidth>rail.clientWidth+1){event.preventDefault();rail.scrollLeft+=delta;return;}
   const now=performance.now(),direction=Math.sign(delta),panel=panels[active];
   if(now-lastWheel>180||direction!==wheelDirection){gestureUsed=false;wheelSum=0;}
   lastWheel=now;wheelDirection=direction;
   event.preventDefault();
   if(gestureUsed)return;
   const distance=Math.abs(delta)*(event.deltaMode===1?16:event.deltaMode===2?panel.clientHeight:1);
   if(!horizontal&&!atEdge(panel,direction)){
    panel.scrollTop+=direction*distance;wheelSum=0;return;
   }
   wheelSum+=distance;
   if(wheelSum>=56){gestureUsed=true;show(active+direction,{edge:direction<0?'bottom':'top'});}
  },{passive:false,signal});
  viewport.addEventListener('keydown',event=>{
   if(event.target.closest('input,select,textarea,button,a,summary'))return;
   const direction=event.key==='PageDown'?1:event.key==='PageUp'?-1:0;
   if(direction&&atEdge(panels[active],direction)){event.preventDefault();show(active+direction,{edge:direction<0?'bottom':'top'});panels[active].focus({preventScroll:true});}
  },{signal});
  let touch=null;
  viewport.addEventListener('touchstart',event=>{if(event.touches.length!==1||event.target.closest('input,select,textarea,button,a,summary')){touch=null;return;}const t=event.touches[0],p=panels[active];touch={x:t.clientX,y:t.clientY,top:atEdge(p,-1),bottom:atEdge(p,1),index:active};},{passive:true,signal});
  viewport.addEventListener('touchend',event=>{if(!touch||event.changedTouches.length!==1||touch.index!==active)return;const t=event.changedTouches[0],dy=touch.y-t.clientY,dx=touch.x-t.clientX;if(Math.abs(dy)>80&&Math.abs(dy)>Math.abs(dx)*1.5&&((dy>0&&touch.bottom)||(dy<0&&touch.top)))show(active+Math.sign(dy),{edge:dy<0?'bottom':'top'});touch=null;},{passive:true,signal});
  const requested=()=>chapters.findIndex(chapter=>'#'+chapter.id===location.hash);
  addEventListener('hashchange',()=>{const i=requested();if(i>=0)show(i,{updateHash:false});},{signal});
  show(Math.max(0,requested()),{updateHash:false});
  disposers.push(()=>{abort.abort();document.body.classList.remove('light-deck');});
  return {panel:()=>panels[active],nextLabel:()=>labels[active+1],next:()=>show(active+1),restart:()=>{show(0);panels[0].scrollTop=0;}};
 }

 // A viewport-anchored cue remains discoverable while the full page stays readable.
 function initScrollControl(disposers,chapters){
  const abort=new AbortController(),signal=abort.signal;
  const control=document.createElement('button');control.type='button';control.className='room-scroll-control';
  control.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 9 7 7 7-7"/></svg><span></span>';
  document.body.append(control);
  const label=control.querySelector('span');let action=()=>{},frame=0;
  const behavior=()=>reduced.matches?'instant':'smooth';
  const support=main.querySelector('.supporting,.corporate-documents');
  function update(){
   frame=0;let text='',up=false;
   const panel=chapters?.panel();
   if(panel){
    if(panel.scrollTop+panel.clientHeight<panel.scrollHeight-3){text='Scroll for more';action=()=>panel.scrollBy({top:Math.max(160,panel.clientHeight*.75),behavior:behavior()});}
    else if(chapters.nextLabel()){text='Next: '+chapters.nextLabel();action=chapters.next;}
    else{text='Back to the first chapter';up=true;action=chapters.restart;}
   }else if(support&&scrollY<4&&support.getBoundingClientRect().top<innerHeight+200){
    text=support.matches('.corporate-documents')?'Corporate documentation':'Supporting documentation';
    action=()=>{const details=support.matches('details')?support:support.querySelector('details');if(details)details.open=true;support.scrollIntoView({block:'start',behavior:behavior()});};
   }else if(scrollY+innerHeight<document.documentElement.scrollHeight-3){
    text='Scroll for more';action=()=>scrollBy({top:Math.max(160,innerHeight*.75),behavior:behavior()});
   }else if(scrollY>3){text='Back to top';up=true;action=()=>scrollTo({top:0,behavior:behavior()});}
   else{
    const destination=main.querySelector('.strategic-opportunity,.featured-light,.room-back');
    text=destination?.matches('.strategic-opportunity,.featured-light')?'Explore Universal Light':destination?.textContent.trim().replace(/^←\s*/, '')||'All documentation';
    up=!destination?.matches('.strategic-opportunity,.featured-light');action=()=>destination?destination.click():navigate('room.php');
   }
   label.textContent=text;control.setAttribute('aria-label',text);control.dataset.direction=up?'up':'down';
   control.hidden=Boolean(document.querySelector('#document-viewer[open]'))||(document.body.dataset.roomLayout==='index'&&document.documentElement.scrollHeight<=innerHeight+3);
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(update);}
  control.addEventListener('click',()=>{action();schedule();},{signal});
  document.addEventListener('scroll',schedule,{capture:true,passive:true,signal});
  document.addEventListener('toggle',schedule,{capture:true,signal});
  addEventListener('resize',schedule,{signal});
  const observer=new MutationObserver(schedule);observer.observe(main,{subtree:true,attributes:true,attributeFilter:['hidden','open']});const viewer=document.querySelector('#document-viewer');if(viewer)observer.observe(viewer,{attributes:true,attributeFilter:['open']});
  const resize=new ResizeObserver(schedule);resize.observe(main);main.querySelectorAll('.light-chapter-panel,.light-chapter-panel > section').forEach(e=>resize.observe(e));
  update();disposers.push(()=>{abort.abort();observer.disconnect();resize.disconnect();cancelAnimationFrame(frame);control.remove();});
 }

 // Universal Light retains four chapters in one native scrolling document.
 function initNaturalLight(article,disposers){
  const chapters=[...article.querySelectorAll(':scope > .light-chapter')];
  const labels=['Technology','Distribution','Commercial model','Participation'];
  const abort=new AbortController(),signal=abort.signal;
  const nav=document.createElement('nav');nav.className='light-natural-nav';nav.setAttribute('aria-label','Universal Light chapters');
  const links=chapters.map((chapter,i)=>{const a=document.createElement('a');a.href='#'+chapter.id;a.setAttribute('aria-label','0'+(i+1)+' / '+labels[i]);a.title=labels[i];a.innerHTML='<span aria-hidden="true"></span>';nav.append(a);return a;});
  article.append(nav);
  nav.addEventListener('click',event=>{const a=event.target.closest('a');if(!a)return;event.preventDefault();const url=new URL(location.href);url.hash=a.hash;history.replaceState(history.state,'',url);document.getElementById(a.hash.slice(1))?.scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'});},{signal});
  const scrollToHash=()=>{const id=location.hash.slice(1),target=id&&document.getElementById(id);if(target&&article.contains(target))target.scrollIntoView({block:'start',behavior:'instant'});};
  let frame=0;
  const update=()=>{frame=0;let active=0;chapters.forEach((chapter,i)=>{if(chapter.getBoundingClientRect().top<innerHeight*.45)active=i;});links.forEach((link,i)=>{if(i===active)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');});};
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(update);};
  addEventListener('scroll',schedule,{passive:true,signal});addEventListener('resize',schedule,{signal});addEventListener('hashchange',scrollToHash,{signal});
  const observer=new IntersectionObserver(entries=>{entries.forEach(entry=>{if(entry.isIntersecting){entry.target.dataset.horizonVisible='true';observer.unobserve(entry.target);}});},{threshold:.15});
  article.querySelectorAll('.horizon-moment').forEach(el=>observer.observe(el));
  const first=requestAnimationFrame(()=>{scrollToHash();update();});
  disposers.push(()=>{abort.abort();observer.disconnect();cancelAnimationFrame(frame);cancelAnimationFrame(first);nav.remove();});
 }

 function init(){const disposers=[];let chapterNavigation;

 const layout=main.querySelector(':scope > .index-heading')?'index':main.querySelector(':scope > .corporate-content')?'corporate':main.querySelector(':scope > .native-document[data-item=light]')?'light':main.querySelector(':scope > .section-05')?'financial':main.querySelector(':scope > .native-document')?'document':main.querySelector('[data-room-section]')?'section-'+main.querySelector('[data-room-section]').dataset.roomSection:'';
 document.body.dataset.roomLayout=layout;
 document.body.classList.toggle('room-refined',Boolean(layout));
 const journey=main.querySelector('[data-journey-tabs]');if(journey){const buttons=[...journey.querySelectorAll('[data-journey-tab]')],panels=[...journey.querySelectorAll('[data-journey-panel]')];const activate=b=>{buttons.forEach(c=>{const active=c===b;c.classList.toggle('is-active',active);c.setAttribute('aria-selected',String(active));c.tabIndex=active?0:-1;});panels.forEach(p=>{const active=p.dataset.journeyPanel===b.dataset.journeyTab;p.classList.toggle('is-active',active);p.hidden=!active;});b.scrollIntoView({behavior:reduced.matches?'instant':'smooth',block:'nearest',inline:'center'});};tabs(buttons,activate);}
 const register=[...main.querySelectorAll('[data-register]')];if(register.length){const activateRegister=b=>{register.forEach(x=>{x.setAttribute('aria-selected',String(x===b));x.tabIndex=x===b?0:-1;});main.querySelectorAll('[data-register-panel]').forEach(p=>p.hidden=p.dataset.registerPanel!==b.dataset.register);};tabs(register,activateRegister);const requested=new URL(location.href).searchParams.get('tab');const active=register.find(b=>b.dataset.register===requested);if(active)activateRegister(active);}
 main.querySelectorAll('[data-track]').forEach(track=>{const buttons=[...track.querySelectorAll('[data-stage]')];tabs(buttons,b=>{buttons.forEach(x=>{x.setAttribute('aria-selected',String(x===b));x.tabIndex=x===b?0:-1;});track.querySelectorAll('[data-stage-copy]').forEach(x=>x.hidden=x.dataset.stageCopy!==b.dataset.stage);});});
 const slider=main.querySelector('#population-slider'),model=main.querySelector('[data-populations]');if(slider&&model){const populations=JSON.parse(model.dataset.populations),fees=JSON.parse(model.dataset.fees),share=Number(model.dataset.partnerShare);const money=x=>'US$'+x.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});const units=x=>x>=1e9?(x/1e9).toLocaleString('en-US',{maximumFractionDigits:3})+' billion':x>=1e6?(x/1e6).toLocaleString('en-US',{maximumFractionDigits:3})+' million':x.toLocaleString('en-US');const update=()=>{const i=Number(slider.value),p=populations[i],f=fees[i];const put=(id,v)=>main.querySelector('#'+id).textContent=v;put('population-total',p.toLocaleString('en-US'));put('monthly-fee',money(f));put('annual-fee',money(f*12));put('commercial-people',units(p*share)+' people');put('sponsored-people',units(Math.round(p*(1-share)))+' people');put('commercial-revenue','US$'+units(p*share*f*12));put('sponsored-value','US$'+units(Math.round(p*(1-share)*f*12)));slider.setAttribute('aria-valuetext',`${units(p)} people, ${money(f)} per person per month`);};slider.addEventListener('input',update);update();}
 const equity=main.querySelector('#equity-slider');if(equity){const update=()=>{const x=Number(equity.value);main.querySelector('#equity-value').textContent=x.toFixed(1)+'%';main.querySelector('#retained-equity').textContent=(100-x).toFixed(1)+'%';main.querySelector('.equity-release').style.strokeDasharray=`${x} 100`;main.querySelector('.equity-ring').setAttribute('aria-label',`Illustrative newly issued share release: ${x.toFixed(1)} percent`);};equity.addEventListener('input',update);update();}
 const section=main.querySelector('#recommendations');if(section){const button=section.querySelector('.recommendation-replay');let visible=false;const finish=()=>{section.dataset.recommendationState='complete';section.dataset.recommendationRunning='false';};function sync(){button.hidden=reduced.matches;if(reduced.matches){finish();return;}if(visible&&section.dataset.recommendationState==='ready')section.dataset.recommendationState='playing';section.dataset.recommendationRunning=String(visible&&!document.hidden);}
 section.dataset.recommendationState=reduced.matches?'complete':'ready';button.hidden=reduced.matches;[...section.querySelectorAll('.recommendation-connection')].at(-1)?.querySelector('.recommendation-arrow')?.addEventListener('animationend',finish);button.addEventListener('click',()=>{if(reduced.matches)return;section.dataset.recommendationState='ready';void section.offsetWidth;sync();});const observer=new IntersectionObserver(entries=>{visible=entries[0].intersectionRatio>=(innerWidth<=700?.05:.5);sync();},{threshold:[0,.05,.5]});observer.observe(section);reduced.addEventListener('change',sync);document.addEventListener('visibilitychange',sync);disposers.push(()=>{observer.disconnect();reduced.removeEventListener('change',sync);document.removeEventListener('visibilitychange',sync);});}
 main.querySelectorAll('.supporting').forEach(section=>{if(section.querySelector('.room-support-disclosure'))return;const heading=section.querySelector(':scope > h2');if(!heading)return;const details=document.createElement('details');details.className='room-support-disclosure';const summary=document.createElement('summary'),title=document.createElement('span'),count=document.createElement('span');title.textContent=heading.textContent;count.textContent=section.querySelectorAll('.doc-row').length+' documents ';const arrow=document.createElement('span');arrow.className='disclosure-arrow';arrow.setAttribute('aria-hidden','true');arrow.textContent='↗';count.append(arrow);summary.append(title,count);heading.remove();details.append(summary,...section.childNodes);section.append(details);});
 const light=main.querySelector('.native-document[data-item="light"]');
 if(light)initNaturalLight(light,disposers);
 if(layout==='section-06'){
  const heading=main.querySelector(':scope > .room-heading'),traction=main.querySelector('.milestone-top'),research=main.querySelector('.research-tracks'),deployment=main.querySelector('.deployment');
  if(heading&&traction&&research&&deployment){
   const deck=document.createElement('article');deck.className='milestone-deck';heading.before(deck);
   const first=document.createElement('section');first.id='milestones-traction';first.className='milestone-introduction';first.append(heading,traction);
   deployment.id='global-deployment';deck.append(first,research,deployment);
   chapterNavigation=initChapters(deck,[first,research,deployment],['Traction','Research & development','Global deployment'],'Milestones & deployment chapters',disposers);
   const frame=requestAnimationFrame(()=>{
    const rail=deck.querySelector('.journey-track'),selected=rail?.querySelector('[aria-selected="true"]');
    if(selected)rail.scrollLeft=selected.offsetLeft-(rail.clientWidth-selected.offsetWidth)/2;
   });
   disposers.push(()=>cancelAnimationFrame(frame));
  }
 }
 if(layout)initScrollControl(disposers,chapterNavigation);
 cleanup=()=>disposers.forEach(f=>f());
 }
 init();
 document.querySelector('[data-room-email]')?.addEventListener('submit',async event=>{event.preventDefault();const form=event.currentTarget,status=form.querySelector('[role=status]'),button=form.querySelector('button');if(!form.reportValidity()||button.disabled)return;button.disabled=true;status.textContent='Opening private access…';try{const t=await fetch('room.php?action=csrf',{credentials:'same-origin',cache:'no-store'});const token=await t.json();const r=await fetch('room.php',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'email',csrf:token.csrf,email:form.elements.email.value})});const data=await r.json();if(r.ok&&data.ok)location.replace('./#access?view=sign-in');else status.textContent=data.message||'Unable to continue. Please try again.';}catch{status.textContent='Unable to continue. Please try again.';}finally{button.disabled=false;}});
 document.querySelector('[data-room-logout]')?.addEventListener('submit',async event=>{if(!embedded)return;event.preventDefault();const form=event.currentTarget,button=form.querySelector('button');button.disabled=true;try{const response=await fetch('room.php',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(new FormData(form)))});const data=await response.json();if(!response.ok||!data.ok)throw Error();notifyParent('um:room:signed-out');}catch{button.disabled=false;button.textContent='Try sign out again';}});
 const dialog=document.querySelector('#document-viewer'),stage=dialog.querySelector('.viewer-stage');let opener=null,zoom=1,docURL='',mime='';let metadata={};try{metadata=JSON.parse(document.querySelector('#document-metadata')?.textContent||'{}');}catch{}
 function applyZoom(){const img=stage.querySelector('img');if(img){img.style.width=Math.round(stage.clientWidth*zoom)+'px';}const frame=stage.querySelector('iframe');if(frame)frame.src=docURL+'#zoom='+(zoom===1?'page-width':Math.round(zoom*100));}
 document.addEventListener('click',async e=>{const a=e.target.closest('[data-document]');if(!a)return;e.preventDefault();opener=a;zoom=1;const data=metadata[a.dataset.document];if(!data)return;mime=data.mime;docURL=a.href+'&inline=1';dialog.querySelector('#document-title').textContent=data.title;dialog.querySelector('#document-context').textContent=data.context;dialog.querySelector('#document-download').href=a.href;stage.replaceChildren();dialog.querySelectorAll('[data-zoom]').forEach(b=>b.hidden=false);dialog.showModal();document.body.style.overflow='hidden';if(mime==='application/pdf'){const f=document.createElement('iframe');f.title=data.title;f.src=docURL+'#zoom=page-width';stage.append(f);}else{const img=document.createElement('img');img.alt=data.title;img.src=docURL;img.addEventListener('load',applyZoom,{once:true});img.addEventListener('error',()=>{stage.textContent='Document unavailable. Please sign in again or contact the administrator.';},{once:true});stage.append(img);}});
 dialog.querySelector('[data-close-viewer]').addEventListener('click',()=>dialog.close());dialog.addEventListener('close',()=>{stage.replaceChildren();document.body.style.overflow='';opener?.focus({preventScroll:true});});dialog.querySelectorAll('[data-zoom]').forEach(b=>b.addEventListener('click',()=>{zoom=b.dataset.zoom==='reset'?1:Math.max(.25,Math.min(5,zoom*(b.dataset.zoom==='in'?1.25:.8)));applyZoom();}));
 let drag=null;stage.addEventListener('pointerdown',e=>{if(!e.target.matches('img')||e.button!==0)return;e.preventDefault();drag={x:e.clientX,y:e.clientY,left:stage.scrollLeft,top:stage.scrollTop};stage.setPointerCapture(e.pointerId);});stage.addEventListener('pointermove',e=>{if(drag){stage.scrollLeft=drag.left+drag.x-e.clientX;stage.scrollTop=drag.top+drag.y-e.clientY;}});stage.addEventListener('pointerup',()=>drag=null);stage.addEventListener('pointercancel',()=>drag=null);stage.addEventListener('keydown',e=>{if(mime==='application/pdf')return;const move={ArrowLeft:[-80,0],ArrowRight:[80,0],ArrowUp:[0,-80],ArrowDown:[0,80]}[e.key];if(move){e.preventDefault();stage.scrollBy(...move);}});
 addEventListener('pagehide',()=>{cleanup();stage.replaceChildren();});
})();
