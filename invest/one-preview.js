'use strict';
(() => {
 const colours=['blue','charcoal','green'],names={blue:'Blue',charcoal:'Charcoal',green:'Military green'};
 const query=new URLSearchParams(location.search);
 const page=location.pathname.split('/').pop();
 const view=page==='experience.php' && ['participation','defence'].includes(document.body.dataset.experience)
  ? document.body.dataset.experience : page==='room.php'?'room':'portal';
 let saved;try{saved=localStorage.getItem('universal-one-colour');}catch{}
 let colour=colours.includes(saved)?saved:colours.includes(query.get('one'))?query.get('one'):'green';
 let identity=null,root=null,caption=null,generation=0,pending=null;
 const signalKey='investor-access-change';
 const endpoint=route=>'one.php?route='+encodeURIComponent(route)+'&view='+encodeURIComponent(view);
 const changed=()=>new DOMException('Access changed. Please ask again.','AbortError');
 function showScope(){
  if(caption)caption.textContent=identity?.visibility==='private'?'AI assistant · Uses the information shared with your invitation.':
    identity?.visibility==='public'?'AI assistant · Public information only.':'Checking access…';
 }
 function clearAccess(){
  generation++;pending=null;identity=null;
  window.UniversalOneResearch?.resetAccess();showScope();
 }
 function access(){
  if(pending)return pending;
  const revision=generation;
  const request=(async()=>{
   await window.investorSessionReady;
   const response=await fetch(endpoint('status'),{credentials:'same-origin',cache:'no-store'});
   if(!response.ok)throw Error('Unable to confirm access. Please retry.');
   const next=await response.json();
   if(revision!==generation)throw changed();
   if(!['private','public'].includes(next.visibility)||!next.scope||!next.csrf)throw Error('Unable to confirm access.');
   if(identity&&identity.scope!==next.scope)clearAccess();
   identity=next;showScope();return next;
  })().catch(error=>{if(revision===generation)clearAccess();throw error;});
  pending=request;request.finally(()=>{if(pending===request)pending=null;}).catch(()=>{});
  return request;
 }
 function refresh(){access().catch(()=>{});}
 function invalidate(){clearAccess();refresh();}
 window.addEventListener('investor:access-changed',()=>{
  try{localStorage.setItem(signalKey,crypto.randomUUID());}catch{}
  invalidate();
 });
 window.addEventListener('storage',event=>{if(event.key===signalKey)invalidate();});
 window.UniversalOneTransport=async(path,body,signal)=>{
  if(!['/research','/voice-session','/transcribe','/speech'].includes(path))throw Error('This assistant operation is unavailable.');
  const revision=generation,session=await access(),form=body instanceof FormData;
  if(generation!==revision||signal?.aborted)throw changed();
  const headers={'X-One-CSRF':session.csrf,'X-One-Scope':session.scope};
  if(!form)headers['Content-Type']='application/json';
  const payload=form?body:path==='/research'?{question:body.question,history:body.history}:body;
  const response=await fetch(endpoint(path.slice(1)),{method:'POST',credentials:'same-origin',cache:'no-store',headers,body:form?payload:JSON.stringify(payload),signal});
  if([401,403,409].includes(response.status)){invalidate();throw changed();}
  const verified=await access();
  if(revision!==generation||session.scope!==verified.scope||signal?.aborted)throw changed();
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
  caption=document.createElement('p');caption.className='one-access';root.querySelector('.uo-compose').append(caption);showScope();refresh();
  const check=()=>{if(!document.hidden&&(root.dataset.mode==='voice'||!root.querySelector('.uo-panel').hidden))refresh();};
  setInterval(check,15000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
  window.addEventListener('focus',refresh);
  window.addEventListener('pagehide',clearAccess);
  window.addEventListener('pageshow',event=>{if(event.persisted)invalidate();});
 });
})();
