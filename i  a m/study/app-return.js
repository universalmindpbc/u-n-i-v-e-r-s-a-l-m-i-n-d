// A completed study hands navigation back to the canonical top-level app.
// Only the requested control travels in the URL; research data stays in its API.
export function completionDestination(target,base){
 const home=new URL('index.html',base);
 const entries=[
  ['[data-nav-open], .brand','navigation'],
  ['[data-program-open]','program'],
  ['[data-sex-ed-link]','sex-ed'],
  ['[data-reaction-wallet], [data-wallet-home]','wallet'],
  ['[data-television-live-pill], [data-community-globe-overlay]','community'],
  ['.iam-realtime-voice','voice'],
 ];
 for(const [selector,entry] of entries){
  if(!target.closest?.(selector))continue;
  if(entry==='navigation')home.searchParams.set('nav','home');
  else home.searchParams.set('study_return',entry);
  return home.href;
 }
 const link=target.closest?.('a[href]');
 if(link){const url=new URL(link.getAttribute('href'),base);if(url.origin===home.origin)return url.href;}
 return null;
}

async function resumeAppControl(){
 if(window.parent!==window)return;
 const url=new URL(location.href),entry=url.searchParams.get('study_return');
 const controls={wallet:'[data-reaction-wallet-trigger]',program:'[data-program-open]',
  'sex-ed':'[data-sex-ed-link]',community:'[data-television-live-pill]',voice:'.iam-realtime-voice__summon'};
 if(!Object.hasOwn(controls,entry))return;
 if(document.readyState==='loading')await new Promise(resolve=>document.addEventListener('DOMContentLoaded',resolve,{once:true}));
 const control=document.querySelector(controls[entry]);
 if(!control||!window.IAMTelevisionRoom)return;
 url.searchParams.delete('study_return');history.replaceState(history.state,'',url);
 window.IAMTelevisionRoom.preparePresentationEntry();
 // Microphone access still starts from a direct click in the destination page.
 if(entry==='voice')control.focus({preventScroll:true});
 else control.click();
}
if(typeof window!=='undefined')void resumeAppControl();
