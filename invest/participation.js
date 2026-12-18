(()=>{'use strict';const NS='http://www.w3.org/2000/svg',el=(tag,attrs={})=>{const e=document.createElementNS(NS,tag);for(const[k,v]of Object.entries(attrs))e.setAttribute(k,v);return e;};
class Participation extends HTMLElement{
connectedCallback(){this.data=JSON.parse(this.querySelector('[data-participation-data]').content.textContent);this.items=this.data.items;this.filter='All';this.query='';this.mode='directory';this.reduced=matchMedia('(prefers-reduced-motion: reduce)');this.paused=this.reduced.matches;this.rows=[...this.querySelectorAll('tbody tr')];this.dialog=this.querySelector('[data-profile-dialog]');this.originFocus=null;this.querySelectorAll('[data-profile]').forEach(b=>b.addEventListener('click',()=>this.openProfile(b.dataset.profile,b)));this.querySelectorAll('[data-filter]').forEach(b=>b.addEventListener('click',()=>{this.filter=b.dataset.filter;this.applyFilters();}));this.querySelector('[data-search]').addEventListener('input',e=>{this.query=this.normal(e.target.value);this.applyFilters();});this.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>this.setMode(b.dataset.view)));this.querySelector('[data-close]').addEventListener('click',()=>this.dialog.close());this.dialog.addEventListener('close',()=>{this.originFocus?.focus({preventScroll:true});this.animate();});this.dialog.addEventListener('click',e=>{if(e.target===this.dialog){const r=this.dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)this.dialog.close();}});this.querySelector('[data-page-scroll]').addEventListener('click',()=>window.scrollBy({top:innerHeight*.65,behavior:this.reduced.matches?'instant':'smooth'}));this.updateScroll=()=>{this.querySelector('[data-page-scroll]').hidden=scrollY+innerHeight>=document.documentElement.scrollHeight-10;};window.addEventListener('scroll',this.updateScroll,{passive:true});window.addEventListener('resize',()=>{this.updateScroll();if(this.mode==='network')this.draw();},{passive:true});this.reduced.addEventListener('change',()=>{this.paused=this.reduced.matches;this.motionControl();this.animate();});document.addEventListener('visibilitychange',()=>this.animate());window.addEventListener('pagehide',()=>cancelAnimationFrame(this.frame));this.buildNetwork();this.buildInvitation();this.applyFilters();this.updateScroll();}
buildInvitation(){
const matrix=document.getElementById('matrix-launch');
if(matrix){this.querySelector('.participation-switch').append(matrix);matrix.hidden=false;}
 const invite=document.createElement('button');invite.type='button';invite.className='network-invitation';invite.setAttribute('aria-label','Explore the living network. ' + this.items.length + ' prospective participants across six strategic fields.');
 const copy=document.createElement('span');copy.className='network-invitation-copy';copy.innerHTML='<span class="eyebrow">Explore the ecosystem</span><strong>Enter the living network.</strong><span>' + this.items.length + ' prospective participants. Six strategic fields.</span><span class="network-invitation-action">Drag. Discover. Connect the possibilities. <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg></span>';
 const preview=this.svg.cloneNode(true);preview.removeAttribute('data-network-svg');preview.removeAttribute('tabindex');preview.removeAttribute('role');preview.removeAttribute('aria-label');preview.setAttribute('aria-hidden','true');preview.classList.add('network-invitation-preview');preview.querySelectorAll('text,title').forEach(e=>e.remove());preview.querySelectorAll('*').forEach(e=>{for(const a of [...e.attributes])if(a.name.startsWith('data-'))e.removeAttribute(a.name);});preview.querySelectorAll('.network-node').forEach(e=>{e.classList.remove('network-node');e.classList.add('invitation-node');});preview.querySelectorAll('.network-edge').forEach(e=>{e.classList.remove('network-edge');e.classList.add('invitation-edge');});preview.querySelectorAll('[tabindex]').forEach(e=>{e.removeAttribute('tabindex');e.removeAttribute('role');e.removeAttribute('aria-label');});preview.querySelectorAll('[id]').forEach(e=>{const id=e.id;e.id='preview-'+id;preview.querySelectorAll('[fill="url(#'+id+')"]').forEach(n=>n.setAttribute('fill','url(#preview-'+id+')'));});
 invite.append(copy,preview);this.querySelector('.participation-intro').after(invite);invite.addEventListener('click',()=>{this.setMode('network');this.svg.focus({preventScroll:true});});
}
normal(value){return value.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[^\p{Letter}\p{Number}]/gu,'');}
matching(item,filter=this.filter){
 const group=filter==='All'||item.category===filter||(filter==='Artists'&&item.artist);
 return group&&(!this.query||this.normal(item.name).includes(this.query)||this.normal(item.short).includes(this.query));
}
applyFilters(){const visible=this.items.filter(i=>this.matching(i)),ids=new Set(visible.map(i=>i.id));this.rows.forEach(r=>r.hidden=!ids.has(r.dataset.id));this.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===this.filter)));this.querySelectorAll('[data-count]').forEach(s=>{const f=s.dataset.count;s.textContent=this.items.filter(i=>this.matching(i,f)).length;});this.querySelector('[data-empty]').hidden=visible.length>0;this.querySelector('[data-results]').textContent=visible.length+(visible.length===1?' participant':' participants');this.querySelector('[data-network-count]').textContent=visible.length+(visible.length===1?' prospective participant':' prospective participants');this.resultCount=visible.length;this.nodes.forEach(n=>{n.visible=n.type==='center'||(n.type==='sector'?visible.some(i=>i.sector===n.id):ids.has(n.id));n.element.hidden=!n.visible;n.element.setAttribute('visibility',n.visible?'visible':'hidden');n.element.setAttribute('tabindex',n.visible?'0':'-1');});this.edges.forEach(e=>e.element.setAttribute('visibility',e.a.visible&&e.b.visible?'visible':'hidden'));this.reset();this.updateScroll();}
setMode(mode){this.mode=mode;this.dataset.mode=mode;document.body.classList.toggle('participation-network-active',mode==='network');this.querySelector('[data-page-scroll]').setAttribute('aria-label',mode==='network'?'Scroll to selected participants':'Scroll to more participants');this.querySelector('[data-directory]').hidden=mode!=='directory';this.querySelector('[data-network]').hidden=mode!=='network';this.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===mode)));window.scrollTo({top:0,behavior:'instant'});this.updateScroll();if(mode==='network'){this.draw();}this.animate();}
openProfile(id,origin){const item=this.items.find(i=>i.id===id);if(!item)return;this.originFocus=origin||document.activeElement;this.querySelector('#profile-name').textContent=item.name;for(const[key,val]of Object.entries({category:item.category,route:item.route,alignment:item.alignment,support:item.support}))this.querySelector('[data-profile-'+key+']').textContent=val;this.querySelector('[data-profile-mark]').src=item.flower?'assets/entry-flower.png':'experience-art.php?view=participation&id='+encodeURIComponent(item.id);const link=this.querySelector('[data-profile-source]');if(item.source)link.href=item.source;else link.removeAttribute('href');link.hidden=!item.source;this.dialog.showModal();this.dialog.scrollTop=0;cancelAnimationFrame(this.frame);this.frame=null;}
buildNetwork(){this.svg=this.querySelector('[data-network-svg]');this.world=this.querySelector('[data-world]');const utility=document.createElement('div');utility.className='network-utility';this.querySelector('.network-stage').after(utility);utility.append(this.querySelector('.network-instructions'),this.querySelector('.network-controls'));this.nodes=[];this.edges=[];this.camera={x:0,y:0,k:1};const groups=this.data.sectors,positions={research:[600,178],technology:[935,189],capital:[968,387],music:[600,417],philanthropy:[232,387],defence:[265,189]};this.addNode({id:'universal-mind',type:'center',x:600,y:287,label:'Universal Mind'});for(const[id,pos]of Object.entries(positions)){const sector=this.addNode({id,type:'sector',x:pos[0],y:pos[1],label:groups[id]});this.addEdge(this.nodes[0],sector);const items=this.items.filter(i=>i.sector===id),angle=Math.atan2(pos[1]-287,pos[0]-600);items.forEach((item,i)=>{const t=items.length===1?.5:i/(items.length-1);const theta=angle+((t-.5)*2.35),radius=items.length>9?(i%2===0?122:91):105;let x=pos[0]+Math.cos(theta)*radius,y=pos[1]+Math.sin(theta)*radius;
 // Four nested arcs leave space between the individual music nodes at overview scale.
 if(id==='music'){
  const row=i%4, size=Math.ceil((items.length-row)/4);
  const phase=((Math.floor(i/4)+.5)/size-.5)*2.78+(row%2?-.017:.017);
  x=600+Math.sin(phase)*(246+row*46);
  y=448+row*24+Math.cos(phase)*(46+row*17);
 }
 const leaf=this.addNode({id:item.id,type:'leaf',x,y,label:item.short,sector:id,item});this.addEdge(sector,leaf);});}this.motionControl();this.querySelector('[data-network-motion]').addEventListener('click',()=>{this.paused=!this.paused;this.motionControl();this.animate();});this.querySelector('[data-fit]').addEventListener('click',()=>this.reset());this.querySelectorAll('[data-zoom]').forEach(b=>b.addEventListener('click',()=>this.zoom(b.dataset.zoom==='in'?1.25:.8,{x:600,y:330})));this.querySelector('[data-clear-sector]').addEventListener('click',()=>{this.clearSector();this.highlight(null);});this.wireGestures();this.settleLabels();this.draw();}
addNode(config){const n={...config,hx:config.x,hy:config.y,vx:0,vy:0,visible:true};const g=el('g',{class:'network-node '+n.type,tabindex:'0',role:'button','aria-label':n.type==='leaf'?n.item.name+', '+n.item.route:n.type==='center'?'Universal Mind. Reset network view.':n.label+'. Explore this category.','data-node':n.id});const hit=el('circle',{class:'node-hit',r:n.type==='center'?52:n.type==='sector'?26:(n.sector==='music'?10:15)});g.append(hit);if(n.type==='center'){g.append(el('circle',{r:49}));g.append(el('image',{href:'assets/entry-flower.png',x:-31,y:-31,width:62,height:62}));}else{if(n.type==='sector')g.append(el('circle',{r:25,fill:'url(#sector-halo)'}));g.append(el('circle',{class:'core',r:n.type==='sector'?4.3:2.6}));const t=el('text',{'text-anchor':'middle',y:n.type==='sector'?-17:(n.y<180?-12:17)});t.textContent=n.label;g.append(t);}const title=el('title');title.textContent=n.type==='leaf'?n.item.name:n.label;g.append(title);n.element=g;this.querySelector('[data-nodes]').append(g);g.addEventListener('pointerenter',()=>{if(!this.gesture)this.highlight(n);});g.addEventListener('pointerleave',()=>{if(!this.gesture&&!this.selectedSector)this.highlight(null);});g.addEventListener('focus',()=>this.highlight(n));g.addEventListener('blur',()=>{if(!this.selectedSector)this.highlight(null);});g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();this.activate(n,g);}if(e.key==='Escape'){this.clearSector();this.highlight(null);}});g.addEventListener('click',e=>{if(this.suppressClick){e.preventDefault();return;}this.activate(n,g);});this.nodes.push(n);return n;}
addEdge(a,b){const line=el('line',{class:'network-edge'});this.querySelector('[data-edges]').append(line);this.edges.push({a,b,length:Math.hypot(a.x-b.x,a.y-b.y),element:line});}
activate(n,g){if(n.type==='leaf')this.openProfile(n.id,g);else if(n.type==='center')this.reset();else{this.selectedSector=n.id;this.highlight(n);const box=this.querySelector('[data-sector-selection]');box.hidden=false;this.querySelector('[data-sector-title]').textContent=n.label;const list=this.querySelector('[data-sector-list]');list.replaceChildren();this.items.filter(i=>i.sector===n.id&&this.matching(i)).forEach(i=>{const li=document.createElement('li'),b=document.createElement('button');b.textContent=i.name;b.addEventListener('click',()=>this.openProfile(i.id,b));li.append(b);list.append(li);});this.updateScroll();}}
clearSector(){this.selectedSector=null;this.querySelector('[data-sector-selection]').hidden=true;this.updateScroll();}
highlight(n){this.highlighted=n;const linked=new Set(n?[n.id]:[]);this.edges.forEach(e=>{const active=!!n&&(e.a===n||e.b===n||(n.type==='leaf'&&e.a.id===n.sector&&e.b.type==='center'));e.element.classList.toggle('active',active);e.element.classList.toggle('dimmed',!!n&&!active);if(active){linked.add(e.a.id);linked.add(e.b.id);}});this.nodes.forEach(x=>{x.element.classList.toggle('active',linked.has(x.id));x.element.classList.toggle('dimmed',!!n&&!linked.has(x.id));});if(this.mode==='network')this.draw();}
motionControl(){const b=this.querySelector('[data-network-motion]');b.textContent=this.paused?'Play motion':'Pause motion';b.setAttribute('aria-pressed',String(this.paused));}
reset(){this.camera={x:0,y:0,k:1};this.nodes.forEach(n=>{n.x=n.hx;n.y=n.hy;n.vx=n.vy=0;n.pinned=false;});this.clearSector();this.highlight(null);this.draw();this.animate();}
point(e){const pt=this.svg.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;return pt.matrixTransform(this.svg.getScreenCTM().inverse());}
worldPoint(p){return{x:(p.x-this.camera.x)/this.camera.k,y:330+((p.y-this.camera.y)/this.camera.k-330)/(this.vertical||1)};}
zoom(f,p){const old=this.camera.k,k=Math.max(.55,Math.min(3.5,old*f));this.camera.x=p.x-(p.x-this.camera.x)*k/old;this.camera.y=p.y-(p.y-this.camera.y)*k/old;this.camera.k=k;this.draw();}
wireGestures(){const active=new Map();let pinch=null;this.svg.addEventListener('wheel',e=>{e.preventDefault();this.zoom(Math.exp(-e.deltaY*.0014),this.point(e));},{passive:false});this.svg.addEventListener('pointerdown',e=>{if(e.button&&e.button!==0)return;const p=this.point(e);active.set(e.pointerId,p);this.svg.setPointerCapture(e.pointerId);const node=this.nodes.find(n=>n.id===e.target.closest('[data-node]')?.dataset.node);this.gesture={node:node?.type!=='center'?node:null,selected:node,start:p,last:p,moved:false};if(active.size===2){const[a,b]=[...active.values()];pinch={distance:Math.hypot(a.x-b.x,a.y-b.y),center:{x:(a.x+b.x)/2,y:(a.y+b.y)/2}};this.gesture.node=null;}});this.svg.addEventListener('pointermove',e=>{if(!active.has(e.pointerId)||!this.gesture)return;const p=this.point(e);active.set(e.pointerId,p);if(active.size===2){const[a,b]=[...active.values()],d=Math.hypot(a.x-b.x,a.y-b.y),center={x:(a.x+b.x)/2,y:(a.y+b.y)/2};if(pinch&&pinch.distance){this.zoom(d/pinch.distance,center);this.camera.x+=center.x-pinch.center.x;this.camera.y+=center.y-pinch.center.y;}pinch={distance:d,center};this.gesture.moved=true;this.draw();return;}const gesture=this.gesture,dx=p.x-gesture.last.x,dy=p.y-gesture.last.y;if(Math.hypot(p.x-gesture.start.x,p.y-gesture.start.y)>4)gesture.moved=true;if(gesture.moved){if(gesture.node){const q=this.worldPoint(p);gesture.node.x=q.x;gesture.node.y=q.y;gesture.node.vx=gesture.node.vy=0;gesture.node.pinned=true;}else{this.camera.x+=dx;this.camera.y+=dy;}this.draw();}gesture.last=p;});const finish=e=>{const selected=this.gesture?.selected,activate=e.type==='pointerup'&&active.size===1&&!this.gesture?.moved&&selected;active.delete(e.pointerId);if(activate){this.activate(selected,selected.element);this.suppressClick=true;setTimeout(()=>this.suppressClick=false,80);}if(this.gesture?.moved){this.suppressClick=true;setTimeout(()=>this.suppressClick=false,80);}if(active.size===0){this.gesture=null;pinch=null;this.animate();}else{const p=[...active.values()][0];this.gesture={node:null,start:p,last:p,moved:true};pinch=null;}};this.svg.addEventListener('pointerup',finish);this.svg.addEventListener('pointercancel',finish);this.svg.addEventListener('keydown',e=>{if(e.target!==this.svg)return;const delta={ArrowUp:[0,35],ArrowDown:[0,-35],ArrowLeft:[35,0],ArrowRight:[-35,0]}[e.key];if(delta){e.preventDefault();this.camera.x+=delta[0];this.camera.y+=delta[1];this.draw();}else if(e.key==='+'||e.key==='='){e.preventDefault();this.zoom(1.2,{x:600,y:330});}else if(e.key==='-'){e.preventDefault();this.zoom(.8,{x:600,y:330});}else if(e.key==='0'){e.preventDefault();this.reset();}});}
settleLabels(){
 const texts=this.nodes.filter(n=>n.type!=='center');
 const ctx=document.createElement('canvas').getContext('2d');
 ctx.font='100px Arial, Helvetica, sans-serif';
 for(const n of texts)n.emWidth=ctx.measureText(n.label).width/100;
 for(const n of texts){const text=n.element.querySelector('text');n.labelY=Number(text.getAttribute('y'));n.labelWidth=n.label.length*(n.type==='sector'?9.2:7.2)+12;}
 const stable=texts.filter(n=>n.sector!=='music');
 for(let pass=0;pass<120;pass++){
  let collisions=0;
  for(let i=0;i<stable.length;i++)for(let j=i+1;j<stable.length;j++){
   const a=stable[i],b=stable[j],dx=b.x-a.x,dy=(b.y+b.labelY)-(a.y+a.labelY),ox=(a.labelWidth+b.labelWidth)/2-Math.abs(dx),oy=25-Math.abs(dy);
   if(ox>0&&oy>0){collisions++;const ax=a.type==='leaf'?1:0,bx=b.type==='leaf'?1:0,sum=ax+bx;if(!sum)continue;const alongX=ox<oy*1.5,force=(alongX?ox:oy)+1,sign=Math.sign(alongX?dx:dy)||((i+j)%2?1:-1);if(alongX){a.x-=sign*force*ax/sum*.55;b.x+=sign*force*bx/sum*.55;}else{a.y-=sign*force*ax/sum*.55;b.y+=sign*force*bx/sum*.55;}}
  }
  for(const n of stable){n.x=Math.max(n.labelWidth/2+12,Math.min(1188-n.labelWidth/2,n.x));n.y=Math.max(28-n.labelY,Math.min(630-n.labelY,n.y));}
  if(!collisions)break;
 }
 for(const n of this.nodes){n.hx=n.x;n.hy=n.y;}
 for(const e of this.edges)e.length=Math.hypot(e.a.x-e.b.x,e.a.y-e.b.y);
}
step(now){const moving=this.nodes.filter(n=>n.visible&&n.type!=='center'&&!n.pinned&&n!==this.gesture?.node);for(const n of moving){const phase=this.nodes.indexOf(n)*1.71;n.vx+=(n.hx+Math.sin(now*.00035+phase)*3-n.x)*.007;n.vy+=(n.hy+Math.cos(now*.0003+phase)*3-n.y)*.007;}for(const e of this.edges){if(!e.a.visible||!e.b.visible)continue;const dx=e.b.x-e.a.x,dy=e.b.y-e.a.y,d=Math.hypot(dx,dy)||1,force=(d-e.length)*.0009;if(moving.includes(e.b)){e.b.vx-=dx/d*force;e.b.vy-=dy/d*force;}if(moving.includes(e.a)){e.a.vx+=dx/d*force;e.a.vy+=dy/d*force;}}for(let i=0;i<moving.length;i++)for(let j=i+1;j<moving.length;j++){const a=moving[i],b=moving[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1;const min=a.sector==='music'&&b.sector==='music'?19:31;if(d<min){const f=(min-d)*.008;a.vx-=dx/d*f;a.vy-=dy/d*f;b.vx+=dx/d*f;b.vy+=dy/d*f;}}for(const n of moving){n.vx*=.83;n.vy*=.83;n.x+=n.vx;n.y+=n.vy;}this.draw();}
draw(){
 const matrix=this.svg.getScreenCTM(),scale=matrix?.a||1,effectiveScale=scale*this.camera.k,compact=scale<.6;
 // Use the available portrait height while keeping the logo circular and the type unscaled.
 this.vertical=compact?Math.max(1,Math.min(2.35,this.svg.clientHeight/(660*scale)*.92)):1;
 const mobileY={research:-25,technology:17,capital:19,music:-12,philanthropy:19,defence:17};
 const scaleFactor=Math.max(effectiveScale,.15);
 const single=this.resultCount===1;
 const sizeKey=[scaleFactor,single,compact].join('/');
 const resized=this.lastSize!==sizeKey;
 this.lastSize=sizeKey;
 this.world.setAttribute('transform',`translate(${this.camera.x} ${this.camera.y}) scale(${this.camera.k})`);
 for(const n of this.nodes){
  n.screenY=330+(n.y-330)*this.vertical;
  if(resized&&n.type!=='center'){
   const isSector=n.type==='sector';
   const baseRadius=isSector?26:n.sector==='music'?10:15;
   const hit=isSector?Math.max(baseRadius,13/scaleFactor):single?24/scaleFactor:baseRadius;
   n.element.querySelector('.node-hit').setAttribute('r',String(hit));
   const radius=isSector?Math.max(4.3,3.2/scaleFactor):Math.max(2.6,(single?4.5:1.5)/scaleFactor);
   n.element.querySelector('.core').setAttribute('r',String(radius));
  }
  n.element.setAttribute('transform',`translate(${n.x.toFixed(2)} ${n.screenY.toFixed(2)})`);
 }
 // Measure once at unit scale. Keep the sector headings and the focused name visible.
 const occupied=[{x:546,y:this.nodes[0].screenY-54,w:108,h:108}];
 const labels=this.nodes.filter(n=>n.type!=='center'&&n.visible);
 labels.sort((a,b)=>(a===this.highlighted?-1:b===this.highlighted?1:Number(b.type==='sector')-Number(a.type==='sector')));
 const overlaps=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
 for(const n of labels){
  const sector=n.type==='sector',focus=n===this.highlighted;
  const text=n.element.querySelector('text');
  if(!sector&&!focus&&compact&&effectiveScale<.8&&!this.query){text.style.display='none';continue;}
  const font=(sector?(scale<.28?12:compact?13:15):12)/scaleFactor;
  const w=n.emWidth*font+8/scaleFactor,h=font*1.35;
  const dy=sector?((compact?mobileY[n.id]:-14)/scaleFactor):(n.y<170?-9:16)/scaleFactor;
  const x=Math.max(w/2,Math.min(1200-w/2,n.x));
  let y=n.screenY+dy;
  const box={x:x-w/2,y:y-font,w,h};
  if(!single&&!focus&&!sector&&(occupied.some(b=>overlaps(box,b))||labels.some(m=>m!==n&&m.x>box.x-3&&m.x<box.x+w+3&&m.screenY>box.y-3&&m.screenY<box.y+h+3))){
   text.style.display='none';continue;
  }
  occupied.push(box);
  text.setAttribute('font-size',String(font));
  text.setAttribute('x',String(x-n.x));
  text.setAttribute('y',String(y-n.screenY));
  text.style.display='';
 }
 const hint=this.querySelector('.network-instructions'),message=compact?'Tap a field or name · Pinch to zoom':'Drag to explore · Scroll or pinch to zoom · Select a participant';
 if(hint.textContent!==message)hint.textContent=message;
 for(const e of this.edges){e.element.setAttribute('x1',e.a.x);e.element.setAttribute('y1',e.a.screenY);e.element.setAttribute('x2',e.b.x);e.element.setAttribute('y2',e.b.screenY);}
}
animate(){cancelAnimationFrame(this.frame);this.frame=null;if(this.mode!=='network'||this.paused||document.hidden||this.dialog.open)return;const tick=t=>{this.step(t);this.frame=requestAnimationFrame(tick);};this.frame=requestAnimationFrame(tick);}
}
customElements.define('um-participation',Participation);
})();
