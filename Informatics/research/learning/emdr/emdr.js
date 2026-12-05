'use strict';
(() => {
 const root=document.querySelector('.emdr-module'),dataElement=document.getElementById('emdr-data');
 if(!root||!dataElement)return;
 const data=JSON.parse(dataElement.textContent),ns='http://www.w3.org/2000/svg';
 const node=(tag,attrs,parent)=>{const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);parent.append(e);return e;};
 const copy=(host,eyebrow,title,text,source)=>{
  host.replaceChildren();
  if(eyebrow){const p=document.createElement('p');p.className='eyebrow';p.textContent=eyebrow;host.append(p);}
  const h=document.createElement('h3');h.textContent=title;const p=document.createElement('p');p.textContent=text;host.append(h,p);
  if(source){const p=document.createElement('p'),a=document.createElement('a');a.href=data.sources[source[0]];a.textContent=source[1];a.target='_blank';a.rel='noopener noreferrer';p.append(a);host.append(p);}
 };
 root.querySelectorAll('[data-phase]').forEach(b=>b.addEventListener('click',()=>{
  const i=Number(b.dataset.phase),phase=data.phases[i];root.querySelectorAll('[data-phase]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
  copy(document.getElementById('phase-detail'),'Phase '+(i+1),phase.title,phase.text);
 }));
 const stage=document.getElementById('movement-stage'),target=document.getElementById('movement-target'),path=document.getElementById('movement-path'),stops=document.getElementById('movement-stops'),play=document.getElementById('motion-play'),step=document.getElementById('motion-step'),position=document.getElementById('motion-position'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const motions={
  bilateral:{points:[[150,170],[570,170]],title:'Shift. Fixate. Shift again.',text:'The target changes position abruptly. A viewer may respond with a saccade, then fixate at the new point. This diagram illustrates the pattern; it does not measure an individual’s eye movements.',label:'Illustrative target jumping between two fixation points'},
  pursuit:{points:[[150,170],[255,170],[360,170],[465,170],[570,170]],title:'A continuous path to follow.',text:'A smoothly travelling target can elicit smooth pursuit. Tracking may also contain corrective saccades. The target’s motion and the eye’s measured motion are different things.',label:'Illustrative target moving continuously along a horizontal path'},
  hexagonal:{points:[[530,170],[445,300],[275,300],[190,170],[275,40],[445,40]],title:'Six positions. A wider visual path.',text:'The target jumps between six vertices. Universal Mind explores this multidirectional design as a research hypothesis. This illustration does not demonstrate greater clinical benefit than bilateral movement.',label:'Illustrative target jumping around six hexagonal positions'}
 };
 let mode='bilateral',index=0,raf=0,start=0,lastIndex=-1;
 const place=(x,y)=>{target.setAttribute('cx',x);target.setAttribute('cy',y);};
 const paintPosition=()=>{const points=motions[mode].points;place(...points[index]);position.textContent=`Position ${index+1} of ${points.length}`;};
 function stop(){cancelAnimationFrame(raf);raf=0;play.setAttribute('aria-pressed','false');play.textContent='Animate diagram';step.disabled=false;}
 function frame(time){
  if(!start)start=time;const elapsed=time-start;if(elapsed>=12000){stop();paintPosition();return;}
  if(mode==='pursuit'){place(150+420*(.5-.5*Math.cos(elapsed/1100)),170);}
  else {index=Math.floor(elapsed/1100)%motions[mode].points.length;if(index!==lastIndex){paintPosition();lastIndex=index;}}
  raf=requestAnimationFrame(frame);
 }
 function setMode(next){stop();mode=next;index=0;const m=motions[mode];
  root.querySelectorAll('[data-motion]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.motion===mode)));
  stops.replaceChildren();for(const p of m.points)node('circle',{cx:p[0],cy:p[1],r:9},stops);
  path.setAttribute('d','M'+m.points.map(p=>p.join(' ')).join('L')+(mode==='hexagonal'?'Z':''));stage.setAttribute('aria-label',m.label);paintPosition();copy(document.getElementById('motion-description'),'',m.title,m.text);
 }
 root.querySelectorAll('[data-motion]').forEach(b=>b.addEventListener('click',()=>setMode(b.dataset.motion)));
 step.addEventListener('click',()=>{stop();index=(index+1)%motions[mode].points.length;paintPosition();});
 play.addEventListener('click',()=>{if(raf){stop();return;}if(reduced.matches)return;start=0;lastIndex=-1;play.textContent='Pause diagram';play.setAttribute('aria-pressed','true');step.disabled=true;raf=requestAnimationFrame(frame);});
 function motionPreference(){stop();play.disabled=reduced.matches;play.title=reduced.matches?'Reduced motion is enabled. Use Next position.':'';}
 reduced.addEventListener('change',motionPreference);motionPreference();
 new IntersectionObserver(entries=>{if(!entries[0].isIntersecting)stop();},{threshold:.1}).observe(stage);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});window.addEventListener('pagehide',stop);
 const gStage=document.getElementById('geometry-stage'),slider=document.getElementById('geometry-angle'),control=document.getElementById('geometry-control'),gValue=document.getElementById('geometry-value');let geometry='retina';
 const geometryCopy={
  retina:['Biological observation','A mosaic in the retina.','Photoreceptors sample incoming light. Dense cone mosaics can show approximately hexagonal local packing. Real retinas vary by location and cell type; they are not perfect geometric tilings.',['retina','The photoreceptor mosaic · 1998']],
  cortex:['Theoretical model','Overlapping grids. Emerging patterns.','Paik and Ringach proposed that interference between ON- and OFF-centre retinal mosaics can seed cortical orientation maps, and compared the model with cortical data. This is an explanatory model, not a measurement showing that a moving hexagon activates a therapeutic pathway.',['cortex','Retinal origin of orientation maps · 2011']],
  space:['Human fMRI observation','Sixfold coding of visual space.','Nau and colleagues found a gaze-direction-dependent sixfold signal in human entorhinal cortex during controlled visual tracking. The finding concerns a population-level fMRI pattern; it does not establish that natural eye movements always trace hexagons or test an EMDR treatment.',['space','Hexadirectional coding of visual space · 2018']]
 };
 function lattice(parent,color,radius,rotation=0){const g=node('g',{transform:`rotate(${rotation} 280 200)`},parent);for(let row=-7;row<=7;row++)for(let col=-9;col<=9;col++)node('circle',{cx:280+col*30+(row%2)*15,cy:200+row*26,r:radius,fill:'none',stroke:color,'stroke-width':1.2,opacity:.6},g);}
 function drawGeometry(){
  gStage.replaceChildren();const defs=node('defs',{},gStage),clip=node('clipPath',{id:'emdr-lattice-clip'},defs);node('rect',{x:15,y:12,width:530,height:370,rx:18},clip);const g=node('g',{'clip-path':'url(#emdr-lattice-clip)'},gStage);
  if(geometry==='retina'){lattice(g,'var(--blue)',12);node('path',{d:'M280 200L310 200 325 226 310 252 280 252 265 226Z',fill:'var(--blue)','fill-opacity':.12,stroke:'var(--accent)','stroke-width':2.5},g);}
  else if(geometry==='cortex'){lattice(g,'var(--blue)',4);lattice(g,'#c87674',4,Number(slider.value));}
  else{
   for(let radius=55;radius<=165;radius+=55)node('circle',{cx:280,cy:200,r:radius,fill:'none',stroke:'var(--line)','stroke-width':1},g);
   let points=[];for(let i=0;i<6;i++){const a=i*Math.PI/3,x=280+155*Math.cos(a),y=200+155*Math.sin(a);points.push([x,y]);node('path',{d:`M280 200L${x} ${y}`,stroke:'var(--accent)','stroke-width':1.5},g);node('circle',{cx:x,cy:y,r:10,fill:'var(--blue)'},g);}
   node('path',{d:'M'+points.map(p=>p.join(' ')).join('L')+'Z',fill:'none',stroke:'var(--blue)','stroke-dasharray':'5 6'},g);
   const label=node('text',{x:280,y:391,'text-anchor':'middle',fill:'var(--muted)','font-size':13},gStage);label.textContent='SIX DIRECTIONS · 60° APART · SCHEMATIC';
  }
  control.hidden=geometry!=='cortex';gValue.textContent=slider.value+'°';gStage.setAttribute('aria-label',{retina:'Idealised hexagonal cell packing',cortex:'Two idealised lattices with adjustable rotation',space:'Schematic of six directions sixty degrees apart'}[geometry]);
 }
 root.querySelectorAll('[data-geometry]').forEach(b=>b.addEventListener('click',()=>{geometry=b.dataset.geometry;root.querySelectorAll('[data-geometry]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));copy(document.getElementById('geometry-description'),...geometryCopy[geometry]);drawGeometry();}));
 slider.addEventListener('input',drawGeometry);drawGeometry();
 root.querySelectorAll('[data-gene-family]').forEach(b=>b.addEventListener('click',()=>{root.querySelectorAll('[data-gene-family]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));root.querySelectorAll('[data-gene-panel]').forEach(p=>p.hidden=p.dataset.genePanel!==b.dataset.geneFamily);}));
 root.querySelectorAll('[data-gene-panel]').forEach((p,i)=>p.hidden=i!==0);
 const filter=document.getElementById('topic-filter');filter.addEventListener('change',()=>{let count=0;root.querySelectorAll('[data-topic]').forEach(t=>{t.hidden=filter.value!=='all'&&filter.value!==t.dataset.topic;if(!t.hidden){count++;if(filter.value!=='all')t.open=true;}});document.getElementById('topic-status').textContent=filter.value==='all'?`Showing all ${count} topics`:`Showing ${filter.selectedOptions[0].textContent}`;});
})();
