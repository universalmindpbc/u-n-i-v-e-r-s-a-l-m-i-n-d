'use strict';
// Adapter only: the widget, WebRTC engine and real microphone analyser are
// the unchanged Universal Informatics modules in one-software/.
(() => {
 const colours=['blue','charcoal','green'],names={blue:'Blue',charcoal:'Charcoal',green:'Military green'};
 const query=new URLSearchParams(location.search),view=query.get('view')||'defence';
 let saved;try{saved=localStorage.getItem('universal-one-colour');}catch{}
 let colour=colours.includes(saved)?saved:colours.includes(query.get('one'))?query.get('one'):colours.includes(document.documentElement.dataset.oneDefaultColour)?document.documentElement.dataset.oneDefaultColour:'green';
 let identity=null,root=null,blocked=false;
 const endpoint=route=>`one.php?route=${encodeURIComponent(route)}&view=${encodeURIComponent(view)}`;
 function clearAccess(){
  blocked=true;window.UniversalOneResearch?.close();
  if(window.UniversalOneConversation)window.UniversalOneConversation.length=0;
  root?.querySelector('.uo-log')?.replaceChildren();
  if(root?.querySelector('textarea'))root.querySelector('textarea').value='';
  if(root){root.querySelectorAll('.uo-status,.uo-dock-status').forEach(el=>el.textContent='Access changed. Refresh this page to continue.');root.querySelectorAll('button,textarea').forEach(el=>el.disabled=true);}
 }
 async function access(signal){
  const response=await fetch(endpoint('status'),{credentials:'same-origin',cache:'no-store',signal});
  if(!response.ok){clearAccess();throw Error('Refresh this page and sign in again.');}
  const next=await response.json();
  if(identity&&identity.scope!==next.scope){clearAccess();throw Error('Access changed. Refresh this page to continue.');}
  identity=next;return next;
 }
 window.UniversalOneTransport=async(path,body,signal)=>{
  if(blocked)throw Error('Refresh this page to continue.');
  if(!['/research','/voice-session','/transcribe','/speech'].includes(path))throw Error('This assistant operation is unavailable.');
  const session=await access(signal),form=body instanceof FormData;
  const headers={'X-One-CSRF':session.csrf,'X-One-Scope':session.scope};
  if(!form)headers['Content-Type']='application/json';
  const payload=form?body:path==='/research'?{question:body.question,history:body.history}:body;
  const response=await fetch(endpoint(path.slice(1)),{method:'POST',credentials:'same-origin',cache:'no-store',headers,body:form?payload:JSON.stringify(payload),signal});
  if([401,403,409].includes(response.status))clearAccess();
  return response;
 };
 document.addEventListener('DOMContentLoaded',()=>{
  root=document.querySelector('.uo');if(!root)return;
  root.setAttribute('aria-label','Universal One assistant');
  root.querySelector('.uo-header p').textContent='Your guide to Universal Mind';
  root.querySelector('.uo-welcome').textContent='Ask about Universal Light, the research or strategic participation.';
  root.querySelector('textarea').placeholder='Ask Universal One…';
  const portalCopy=()=>{const welcome=root.querySelector('.uo-welcome');if(welcome&&welcome.textContent!=='Ask about Universal Light, the research or strategic participation.')welcome.textContent='Ask about Universal Light, the research or strategic participation.';root.querySelector('textarea').placeholder='Ask Universal One…';};
  new MutationObserver(portalCopy).observe(root.querySelector('.uo-panel'),{subtree:true,childList:true,attributes:true,attributeFilter:['hidden']});
  root.querySelector('[data-mode="voice"]').textContent='Voice chat';
  root.querySelector('.iam-realtime-voice__summon').setAttribute('aria-label','Open Universal One');
  root.querySelector('.iam-realtime-voice__invitation span').textContent='Ask Universal One';
  const field=document.createElement('fieldset');field.className='one-colours';
  const legend=document.createElement('legend');legend.textContent='Appearance';field.append(legend);
  for(const value of colours){const button=document.createElement('button');button.type='button';button.dataset.colour=value;button.textContent=names[value];button.onclick=()=>setColour(value,true);field.append(button);}
  root.querySelector('.uo-header').append(field);
  function setColour(value,persist){colour=value;root.dataset.colour=value;field.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.colour===value)));if(persist)try{localStorage.setItem('universal-one-colour',value);}catch{}}
  setColour(colour,false);
  const caption=document.createElement('p');caption.className='one-access';caption.textContent='AI assistant · Uses the information shared with your invitation.';root.querySelector('.uo-compose').append(caption);
  access().then(s=>{caption.textContent=s.visibility==='private'?'AI assistant · Uses the information shared with your invitation.':'AI assistant · Public information only.';}).catch(()=>{});
  const timer=setInterval(()=>{if(!blocked&&(root.dataset.mode==='voice'||!root.querySelector('.uo-panel').hidden))access().catch(()=>clearAccess());},15000);
  window.addEventListener('pagehide',()=>{clearInterval(timer);window.UniversalOneResearch?.stop();});
  window.addEventListener('pageshow',event=>{if(event.persisted)access().catch(()=>clearAccess());});
 });
})();
