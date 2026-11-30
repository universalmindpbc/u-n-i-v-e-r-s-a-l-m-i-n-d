import {completionDestination} from './app-return.js?v=study-return-1';
// Keep the native animated controls on screen, without allowing a research detour.
const lockedRoots='[data-nav-open], [data-global-nav-host], [data-reaction-wallet], .iam-realtime-voice, [data-television-live-pill], [data-community-globe-overlay]';
const chromeRoots='.brand, .global-nav-trigger, [data-global-nav-host], [data-reaction-wallet], .iam-realtime-voice, [data-television-live-pill], [data-community-globe-overlay], [data-study-completion-background]';
let locked=true,checkout=false;
const priorInert=new Map(),concealed=new Set();
const send=(open)=>parent.postMessage({type:'study-navigation',open},location.origin);
function syncLock(){
 for(const root of document.querySelectorAll(lockedRoots)){
  if(!priorInert.has(root))priorInert.set(root,root.inert);
  root.inert=locked||priorInert.get(root);
 }
}
function showChrome(){
 if(!document.querySelector('[data-study-completion-background]')){
  const backdrop=document.createElement('div'),image=document.createElement('img');
  backdrop.setAttribute('data-study-completion-background','');backdrop.setAttribute('aria-hidden','true');
  image.crossOrigin='anonymous';image.alt='';image.src=parent.document.querySelector('.study-backdrop img').src;
  backdrop.append(image);document.body.prepend(backdrop);
 }
 const roots=[...document.querySelectorAll(chromeRoots)];
 function visit(element){
  if(roots.includes(element))return;
  if(roots.some(root=>element.contains(root))){for(const child of element.children)visit(child);return;}
  if(!['SCRIPT','STYLE','LINK'].includes(element.tagName)){element.setAttribute('data-study-concealed','');concealed.add(element);}
 }
 for(const child of document.body.children)visit(child);
}
export function lockNavigation(){
 document.documentElement.setAttribute('data-study-navigation-locked','');syncLock();
 new MutationObserver(()=>{if(locked)syncLock();}).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class','aria-expanded','data-wallet-view']});
 for(const name of ['click','pointerdown','pointerover','pointerenter','mouseover','mouseenter','pointermove','mousemove','keydown','focusin'])document.addEventListener(name,event=>{
  if((locked||(checkout&&name!=='click'&&name!=='keydown'))&&event.target.closest?.(lockedRoots)){event.preventDefault();event.stopImmediatePropagation();}
 },true);
 // Leave the research document before the regular app handles any entry click.
 // Its COEP policy and checkout observer must never own ordinary TV navigation.
 window.addEventListener('click',event=>{
  if(!checkout)return;
  const destination=completionDestination(event.target,document.baseURI);
  if(!destination)return;
  event.preventDefault();event.stopImmediatePropagation();
  void parent.IAMStudyShell.leaveForApp(destination);
 },true);
}
export function unlockNavigation(){
 locked=false;checkout=true;syncLock();
 document.documentElement.removeAttribute('data-study-navigation-locked');
 document.documentElement.setAttribute('data-study-checkout-chrome','');
 showChrome();send(false);
}
