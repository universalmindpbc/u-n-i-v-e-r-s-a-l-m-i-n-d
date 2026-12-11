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
 document.addEventListener('click',event=>{const a=event.target.closest('.scroll-cue');if(!a)return;const target=document.querySelector(a.getAttribute('href'));if(!target)return;event.preventDefault();target.querySelector('h2')?.focus({preventScroll:true});target.scrollIntoView({behavior:reduced.matches?'instant':'smooth',block:'start'});});
 // Original journey selection and keyboard behaviour, reused with the approved default.
 function tabs(buttons,activate){buttons.forEach((b,i)=>{b.addEventListener('click',()=>activate(b));b.addEventListener('keydown',e=>{let n=null;if(['ArrowRight','ArrowDown'].includes(e.key))n=(i+1)%buttons.length;if(['ArrowLeft','ArrowUp'].includes(e.key))n=(i-1+buttons.length)%buttons.length;if(e.key==='Home')n=0;if(e.key==='End')n=buttons.length-1;if(n===null)return;e.preventDefault();activate(buttons[n]);buttons[n].focus({preventScroll:true});});});}
 function init(){const disposers=[];
 const layout=main.querySelector(':scope > .index-heading')?'index':main.querySelector(':scope > .corporate-content')?'corporate':main.querySelector(':scope > .native-document[data-item=light]')?'light':main.querySelector(':scope > .section-05')?'financial':'';
 document.body.dataset.roomLayout=layout;
 document.body.classList.toggle('room-refined',Boolean(layout));
 const journey=main.querySelector('[data-journey-tabs]');if(journey){const buttons=[...journey.querySelectorAll('[data-journey-tab]')],panels=[...journey.querySelectorAll('[data-journey-panel]')];const activate=b=>{buttons.forEach(c=>{const active=c===b;c.classList.toggle('is-active',active);c.setAttribute('aria-selected',String(active));c.tabIndex=active?0:-1;});panels.forEach(p=>{const active=p.dataset.journeyPanel===b.dataset.journeyTab;p.classList.toggle('is-active',active);p.hidden=!active;});b.scrollIntoView({behavior:reduced.matches?'instant':'smooth',block:'nearest',inline:'center'});};tabs(buttons,activate);}
 const register=[...main.querySelectorAll('[data-register]')];if(register.length){const activateRegister=b=>{register.forEach(x=>{x.setAttribute('aria-selected',String(x===b));x.tabIndex=x===b?0:-1;});main.querySelectorAll('[data-register-panel]').forEach(p=>p.hidden=p.dataset.registerPanel!==b.dataset.register);};tabs(register,activateRegister);const requested=new URL(location.href).searchParams.get('tab');const active=register.find(b=>b.dataset.register===requested);if(active)activateRegister(active);}
 main.querySelectorAll('[data-track]').forEach(track=>{const buttons=[...track.querySelectorAll('[data-stage]')];tabs(buttons,b=>{buttons.forEach(x=>{x.setAttribute('aria-selected',String(x===b));x.tabIndex=x===b?0:-1;});track.querySelectorAll('[data-stage-copy]').forEach(x=>x.hidden=x.dataset.stageCopy!==b.dataset.stage);});});
 const slider=main.querySelector('#population-slider'),model=main.querySelector('[data-populations]');if(slider&&model){const populations=JSON.parse(model.dataset.populations),fees=JSON.parse(model.dataset.fees),share=Number(model.dataset.partnerShare);const money=x=>'US$'+x.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});const units=x=>x>=1e9?(x/1e9).toLocaleString('en-US',{maximumFractionDigits:3})+' billion':x>=1e6?(x/1e6).toLocaleString('en-US',{maximumFractionDigits:3})+' million':x.toLocaleString('en-US');const update=()=>{const i=Number(slider.value),p=populations[i],f=fees[i];const put=(id,v)=>main.querySelector('#'+id).textContent=v;put('population-total',p.toLocaleString('en-US'));put('monthly-fee',money(f));put('annual-fee',money(f*12));put('commercial-people',units(p*share)+' people');put('sponsored-people',units(Math.round(p*(1-share)))+' people');put('commercial-revenue','US$'+units(p*share*f*12));put('sponsored-value','US$'+units(Math.round(p*(1-share)*f*12)));slider.setAttribute('aria-valuetext',`${units(p)} people, ${money(f)} per person per month`);};slider.addEventListener('input',update);update();}
 const equity=main.querySelector('#equity-slider');if(equity){const update=()=>{const x=Number(equity.value);main.querySelector('#equity-value').textContent=x.toFixed(1)+'%';main.querySelector('#retained-equity').textContent=(100-x).toFixed(1)+'%';main.querySelector('.equity-release').style.strokeDasharray=`${x} 100`;main.querySelector('.equity-ring').setAttribute('aria-label',`Illustrative newly issued share release: ${x.toFixed(1)} percent`);};equity.addEventListener('input',update);update();}
 const section=main.querySelector('#recommendations');if(section){const button=section.querySelector('.recommendation-replay');let visible=false;const finish=()=>{section.dataset.recommendationState='complete';section.dataset.recommendationRunning='false';};function sync(){button.hidden=reduced.matches;if(reduced.matches){finish();return;}if(visible&&section.dataset.recommendationState==='ready')section.dataset.recommendationState='playing';section.dataset.recommendationRunning=String(visible&&!document.hidden);}
 section.dataset.recommendationState=reduced.matches?'complete':'ready';button.hidden=reduced.matches;[...section.querySelectorAll('.recommendation-connection')].at(-1)?.querySelector('.recommendation-arrow')?.addEventListener('animationend',finish);button.addEventListener('click',()=>{if(reduced.matches)return;section.dataset.recommendationState='ready';void section.offsetWidth;sync();});const observer=new IntersectionObserver(entries=>{visible=entries[0].intersectionRatio>=(innerWidth<=700?.05:.5);sync();},{threshold:[0,.05,.5]});observer.observe(section);reduced.addEventListener('change',sync);document.addEventListener('visibilitychange',sync);disposers.push(()=>{observer.disconnect();reduced.removeEventListener('change',sync);document.removeEventListener('visibilitychange',sync);});}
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
