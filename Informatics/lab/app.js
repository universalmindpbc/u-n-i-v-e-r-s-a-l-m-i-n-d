import {journal} from './journal.js?v=a4c4fc494a48'
import {hasCues,harmonyAt} from './phrasing.js'
import {note,midi,atlasPaths,sequenceSummary} from './atlas.js'
import {icons,icon,sigil} from './icons.js'
import {sim,isSim,sample,clock,lanes,ids,numeric,songTime,atlasAt,melodyAt} from './session.js'
import {clamp} from './spectra.js'
import {timeline,overview,flight,step,fmt} from './charts.js'
import {panels} from './panels.js'
import {openLens} from './lens.js'
import {experiment} from './experiment.js?v=c619f6649bdb'

const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s))
const modal=$('#modal'), display=$('#display')
const state={optics:'both',s:sim(),t:250,view:'stack',start:0,span:600,band:18,visible:ids.slice(),radius:5,pin:null,local:null,live:false,playing:false}
const ranges=[600,300,120,60,30,10,5,2]
let timer,stopModal,lastFrame=0,animation=0,playStart=0,playTime=0
const status=msg=>{
  clearTimeout(timer)
  $('#toast').textContent=msg;$('#toast').hidden=false
  timer=setTimeout(()=>$('#toast').hidden=true,3100)
}
function pause(){
  state.playing=false;cancelAnimationFrame(animation)
  $('#play').innerHTML=icon('play');$('#play').ariaLabel='Play timeline'
}
function clearModal(){const fn=stopModal;stopModal=null;fn?.()}
function show(title,overline,html,wide=false,cleanup=null){
  clearModal()
  // Never leave dictation or a voice conversation running behind a Lab dialog.
  if(!modal.open && window.UniversalOneResearch?.getState().open)window.UniversalOneResearch.close()
  if(!state.live)pause()
  $('#title').textContent=title;$('#overline').textContent=overline
  $('#content').innerHTML=html
  icons($('#content'))
  modal.classList.toggle('wide',wide)
  stopModal=cleanup
  if(!modal.open)modal.showModal()
  modal.scrollTop=0
}
function close(){if(state.live){state.endRecording();return}clearModal();modal.close()}
modal.addEventListener('cancel',e=>{e.preventDefault();close()})
modal.addEventListener('click',e=>{
  const r=modal.getBoundingClientRect()
  if(e.target===modal&&(e.clientX<r.left||e.clientY<r.top||e.clientX>r.right||e.clientY>r.bottom))close()
})
$('#close').onclick=close
function unit(k){
  if(k==='response'&&!isSim(state.s))return 'tap'
  if(k==='pitch')return state.s.source==='ready'?'Scale':melodyAt(state.s,state.t).scale
  if(k==='atlas')return 'Beta'
  if(k==='beats')return 'of 64'
  if(['measured','estimated'].includes(k))return (400+10*state.band)+' nm'
  return lanes[k][2]
}
function val(k,t=state.t){
  const v=numeric(state.s,k,t,state.band)
  if(k==='pitch')return note(midi(v))
  if(k==='beats')return Number.isFinite(v)?v+' / 64':'—'
  if(k==='atlas'){
    const a=atlasAt(state.s,t)
    return a?'α'+a.alpha+' β'+a.beta+' γ'+(a.gamma??'–'):'—'
  }
  return fmt(v,['ecg','measured','estimated'].includes(k)?3:['hr','beats','response','pitch'].includes(k)?0:1)
}
function label(k){
  if(k==='response'&&!isSim(state.s))return 'Self-report'
  if(k==='measured'&&isSim(state.s))return 'Lab HSI'
  return lanes[k][0]
}
function source(k){
  if(isSim(state.s)||state.s.source==='ready')return lanes[k][1]
  if(k==='response')return 'Frisson markers'
  if(state.s.source==='import')return 'Local import'
  return state.s.data[k]?.length?lanes[k][1]:'No source'
}
const api={$,all,state,show,close,status,render,draw,update,seek,load,mark,unit,val,label,source,zoom,pause}
api.startGuided=fit=>experiment(api,'cheeks',fit)
api.startShen=fit=>experiment(api,'shen',fit)
api.openCube=()=>openLens(api,state.s.cube)
api.importSignal=k=>{p.library();$('#key').value=k;$('#key').closest('details').open=true;$('#key').focus()}
const p=panels(api)
function load(s,t=s.cursor??250){
  pause();if(isSim(state.s)!==isSim(s))state.pin=null;state.s=s;state.t=t;state.span=600;state.start=0
  if(s.optical)state.band=s.optical.selection.band
  if(!isSim(s))state.local=s
  state.optics='both'
  state.visible=isSim(s)?ids.slice():[...new Set([...Object.keys(s.data),'response'])]
  if(!isSim(s)&&s.music?.bpm)state.visible.push('atlas')
  if(!state.visible.includes('pitch')&&hasCues(s))state.visible.push('pitch')
  close();render()
}
function render(){
  const {s,view,visible}=state
  display.dataset.view=view
  const ready=s.source==='ready'
  document.body.classList.toggle('ready',ready)
  $('#mode').textContent=ready?'Ready':isSim(s)?'Illustrative data':state.live?'Recording':s.source==='import'?'Imported':'Local only'
  $('#who').textContent=s.id
  $('#group').hidden=!isSim(s)
  $('#example').hidden=isSim(s)
  $('#cubeEntry').hidden=!s.cube
  $('#ask').hidden=ready
  for(const id of ['mark','marks','export'])$('#'+id).hidden=ready
  for(const id of ['play','back','next','inspect','clock','range'])$('#'+id).disabled=ready
  $('#flight').hidden=view!=='deck'
  $('#marks span').textContent=s.marks.length+' marker'+(s.marks.length===1?'':'s')
  $('#caption').textContent=ready?'Select a source to start, or explore an example.':isSim(s)?'':'Local session'
  all('[data-view][aria-pressed]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===view))
  const compact=view==='stack'
  const paired={hr:'hrv',bp:'dbp',value:'safety',measured:'estimated'}
  const groups=[]
  for(const k of [...new Set([...ids,...visible])].filter(k=>visible.includes(k))){
    if(compact&&k==='ecg'&&visible.includes('hr')&&visible.includes('hrv')&&(isSim(s)||ready))continue
    if(groups.some(g=>g.includes(k)))continue
    groups.push(compact&&visible.includes(paired[k])?[k,paired[k]]:[k])
  }
  const names={hr:['Heart rate','HRV'],bp:['Blood pressure','Systolic · diastolic'],value:['Oxytocin','Cortisol'],measured:['Hyperspectral','Lab · RGB']}
  $('#lanes').innerHTML=groups.map(keys=>{
    const [k,j]=keys, pair=keys.length>1
    const hsi=pair&&k==='measured'
    const cap=pair?names[k][0]:label(k)
    const sub=pair?names[k][1]:source(k)
    const duet=pair&&k!=='bp'&&!hsi
    const cues=k==='pitch'&&compact&&!ready&&hasCues(s)
    const caption=cues?'<strong class="anticipate">Anticipation</strong><strong class="resolve">Resolve</strong><small>Hypotheses</small>':duet?'<strong style="color:'+lanes[k][3]+'">'+cap+'</strong><strong style="color:'+lanes[j][3]+'">'+sub+'</strong>':'<strong>'+cap+'</strong><small>'+sub+'</small>'
    const select=hsi&&!ready?'<div class="optical" aria-label="Spectral channels">'+['lab','rgb','both'].map((m,i)=>'<button aria-pressed="'+(zMode(m))+'" data-optics="'+m+'">'+['Lab','RGB','Both'][i]+'</button>').join('')+'</div>':''
    return '<div class="lane '+(pair?'pair ':'')+(hsi?'spectral':'')+'" style="--tint:'+lanes[k][3]+'" data-lane="'+k+'">'+
      '<div class="lane-name"><button class="label" title="Explore '+cap+'">'+icon(lanes[k][4])+'<div>'+(hsi?'<strong>'+cap+'</strong>':caption)+(pair&&k==='value'?'<small>Inference</small>':'')+'</div></button>'+select+'</div>'+
      '<div class="graph">'+keys.map(a=>'<canvas data-key="'+a+'" aria-label="'+label(a)+' signal"></canvas>').join('')+'</div>'+
      '<button class="read" aria-label="Inspect '+cap+'">'+keys.map(a=>'<span data-value="'+a+'" style="--tint:'+lanes[a][3]+'"><b></b><small></small></span>').join('')+'</button></div>'
  }).join('')
  function zMode(m){return state.optics===m}
  all('.lane').forEach(el=>{
    const k=el.dataset.lane
    el.querySelector('.label').onclick=()=>p.channel(k)
    el.querySelector('.read').onclick=()=>p.inspect(k)
    if(k==='atlas'&&compact&&!ready){
      const phases=document.createElement('button')
      phases.id='phasePaths'
      phases.className='paths'
      phases.title='Explore all three sequences at the selected beat'
      phases.onclick=()=>p.channel(k)
      el.querySelector('.graph').replaceChildren(phases)
      return
    }
    if(k==='pitch'&&el.querySelector('.anticipate')){
      const canvas=el.querySelector('canvas')
      canvas.dataset.cues='true'
      canvas.setAttribute('aria-label','Melodic anticipation and harmonic resolve hypotheses')
    }
    if(ready){
      const setup=document.createElement('button')
      setup.className='source-action'
      setup.textContent=({eeg:'Brainwave activity',ecg:'ECG recording',hr:'Shen AI · Polar · Watch',hrv:'RR analysis',bp:'Blood pressure',dbp:'Blood pressure',value:'Immersion Value & Safety',safety:'Immersion Safety',measured:'Create a spectral cube',estimated:'Create a spectral cube',response:'Mark with Space',beats:'Choose music',pitch:'Anticipation & resolve',atlas:'Alpha · Beta · Gamma'})[k]||'Import signal'
      setup.onclick=()=>['estimated','measured'].includes(k)?openLens(api):['hr','response','beats','pitch','atlas'].includes(k)?experiment(api):api.importSignal(k)
      el.querySelector('.graph').append(setup)
    }else for(const canvas of el.querySelectorAll('canvas'))bindGraph(canvas,canvas.dataset.key)
  })
  for(const btn of all('button[data-optics]'))btn.onclick=()=>{state.optics=btn.dataset.optics;render()}
  display.dataset.optics=state.optics
  $('#lanes').style.minHeight=groups.length*44+'px'
  $('#flight').innerHTML=['eeg','hr','beats','measured','estimated','response'].map(k=>'<button class="tile" data-k="'+k+'" style="--tint:'+lanes[k][3]+'"><div><b>'+label(k)+'</b><small>'+source(k)+'</small></div><strong></strong><canvas></canvas></button>').join('')
  all('.tile').forEach(el=>el.onclick=()=>p.channel(el.dataset.k))
  draw()
}
function draw(){
  const {s,start,span}=state
  const ticks=$('#ticks')
  if(state.view!=='deck'){
    const interval=step(ticks.clientWidth,span)
    ticks.replaceChildren()
    for(let x=Math.ceil(start/interval)*interval;x<start+span;x+=interval){
      const pos=(x-start)/span
      if(pos*ticks.clientWidth<18||(1-pos)*ticks.clientWidth<18)continue
      const label=document.createElement('span')
      label.style.left=pos*100+'%'
      label.textContent=clock(x,span<5)
      ticks.append(label)
    }
    all('.graph canvas').forEach(el=>timeline(el,s,el.dataset.key,start,span,el.parentElement.children.length===2,el.dataset.cues==='true'))
  }
  $('#range').textContent=span>=60?span/60+' min':span+' s'
  $('#out').disabled=span===600||state.live||s.source==='ready'
  $('#in').disabled=span===2||state.live||s.source==='ready'
  update()
}
function update(){
  const {s,t,start,span,band}=state
  const song=songTime(s,t)
  $('#when').textContent=clock(t,true)
  $('#secondary').textContent=s.source==='ready'?'Session time':song!=null?'Track '+clock(song):t<30?'Opening':t>=570?'Closing':'No playback'
  const over=$('#overview')
  overview(over,s,t,start,span)
  over.setAttribute('aria-valuenow',t.toFixed(2))
  if(state.view==='deck'){
    all('.tile').forEach(el=>{
      const k=el.dataset.k
      el.querySelector('strong').textContent=val(k)+' '+unit(k)
      flight(el.querySelector('canvas'),s,k,t,band)
    })
    return
  }
  const x=(t-start)/span*100
  $('.needle').style.left=x+'%'
  $('.needle span').textContent=clock(t,span<=10)
  const tap=s.marks.filter(m=>m>=start&&m<=start+span).sort((a,b)=>Math.abs(t-a)-Math.abs(t-b))[0]
  $('.tapline').hidden=tap==null
  $('.tapline').style.left=((tap-start)/span*100)+'%'
  all('#ticks span').forEach(el=>el.hidden=Math.abs(parseFloat(el.style.left)-x)*$('#ticks').clientWidth/100<57)
  const atlas=atlasAt(s,t),paths=$('#phasePaths')
  if(paths&&paths.dataset.clock!==String(atlas?.clock??0)){
    paths.dataset.clock=atlas?.clock??0
    paths.innerHTML=atlasPaths(atlas)
    paths.setAttribute('aria-label',atlas?'Explore beat '+atlas.beat+', '+sequenceSummary(atlas):'Explore Music Atlas')
  }
  all('[data-value]').forEach(el=>{
    const k=el.dataset.value
    el.querySelector('b').textContent=val(k)
    const pair=el.closest('.pair')
    const short={measured:'Lab',estimated:'RGB',value:'Value',safety:'Safety',bp:'SYS',dbp:'DIA'}
    el.querySelector('small').textContent=k==='beats'?(atlas?'Bar '+atlas.bar+' / 16':'Beat'):k==='atlas'?(atlas?'Pos '+atlas.clock+' / 24':'M9 P24'):pair&&short[k]?short[k]:unit(k)
  })
  const melody=$('[data-lane="pitch"] .label small')
  if(melody&&!$('.anticipate'))melody.textContent=s.source==='ready'?'Notes · scale':melodyAt(s,t).pattern.replace('Mixed arpeggio candidate','Arpeggio').replace(' candidate','?')
  const beat=$('[data-lane="beats"] .label small')
  if(beat)beat.textContent=atlas?'64 beats · grid '+atlas.block:'Music Atlas'
  const seq=$('[data-lane="atlas"] .label small')
  if(seq)seq.textContent=paths?'M9 P24 · cursor':'M9 P24 · α β γ'
  const bp=$('[data-lane="bp"].pair .label small')
  if(bp)bp.textContent='SYS / DIA · mmHg'
}
function seek(t,fromPlay=false){
  if(state.live||!Number.isFinite(t))return
  if(!fromPlay)pause()
  state.t=clamp(t,0,600)
  if(state.t<state.start||state.t>state.start+state.span){
    state.start=clamp(state.t-state.span/2,0,600-state.span)
    draw()
  }else update()
}
function zoom(span,center=state.t){
  if(state.live)return
  state.span=clamp(span,2,600)
  state.start=clamp(center-state.span/2,0,600-state.span)
  state.t=clamp(state.t,state.start,state.start+state.span);draw()
}
function bindGraph(canvas,k){
  let drag=null
  const pos=e=>{
    const r=canvas.getBoundingClientRect()
    return clamp((e.clientX-r.left)/r.width)
  }
  function move(e){
    const f=pos(e)
    if(drag){
      if(drag.shift){
        state.start=clamp(drag.start+(drag.x-f)*state.span,0,600-state.span)
        state.t=clamp(state.t,state.start,state.start+state.span);draw()
      }else seek(k?state.start+f*state.span:f*600)
    }else if(k&&e.pointerType==='mouse'){
      const hover=$('.hover'),time=state.start+f*state.span
      hover.style.cssText='display:block;left:'+f*100+'%'
      const tip=document.createElement('em')
      tip.textContent=clock(time,true)+'   '+Array.from(canvas.parentElement.children).filter(el=>el.clientHeight).map(el=>{
        const a=el.dataset.key
        if(el.dataset.cues){
          const h=harmonyAt(state.s,time)
          if(!h?.now)return 'Chord uncertain'
          return h.now.chord+(h.now.arrival?' · Resolve candidate':'')+(h.now.outside!=null?' · '+Math.round(100*h.now.outside)+'% outside triad':'')
        }
        return val(a,time)+(['pitch','beats','atlas'].includes(a)?'':' '+unit(a))
      }).join('   ·   ')
      tip.style.top=(e.clientY-$('#cross').getBoundingClientRect().top-42)+'px'
      if(f>.68)tip.style.transform='translate(calc(-100% - 6px),-100%)'
      hover.replaceChildren(tip)
    }
  }
  canvas.onpointerdown=e=>{
    if(state.live||state.s.source==='ready'||e.button!==0)return
    pause();$('.hover').style.display='none'
    canvas.setPointerCapture(e.pointerId)
    drag={shift:k&&e.shiftKey,x:pos(e),start:state.start}
    move(e)
  }
  canvas.onpointermove=move
  canvas.onpointerup=canvas.onpointercancel=()=>{drag=null}
  canvas.onpointerleave=()=>$('.hover').style.display='none'
  function askAt(e){
    if(state.live||state.s.source==='ready')return
    e.preventDefault()
    if(e.type!=='contextmenu'||e.clientX||e.clientY){
      const span=k?state.span:600
      const time=(k?state.start:0)+pos(e)*span
      // Mouse events round fractional pixels. Keep the precise event time when its marker is hit.
      const tolerance=span/Math.max(1,canvas.clientWidth)
      const match=state.s.marks.reduce((best,x)=>Math.abs(x-time)<Math.abs(best-time)?x:best,Infinity)
      seek(Math.abs(match-time)<=tolerance?match:time)
    }
    $('.hover').style.display='none'
    p.ask(k)
  }
  canvas.ondblclick=askAt
  canvas.oncontextmenu=askAt
}
function play(){
  if(state.live||state.s.source==='ready')return
  if(state.playing){pause();return}
  if(state.t>=600)seek(0)
  playStart=performance.now();playTime=state.t;state.playing=true
  $('#play').innerHTML=icon('pause');$('#play').ariaLabel='Pause timeline'
  function tick(now){
    if(!state.playing)return
    if(now-lastFrame>=33){
      seek(playTime+(now-playStart)/1000,true)
      lastFrame=now
      if(state.t>=600){pause();return}
    }
    animation=requestAnimationFrame(tick)
  }
  animation=requestAnimationFrame(tick)
}
function mark(t=state.t){
  state.s.marks.push(t);state.s.marks.sort((a,b)=>a-b)
  $('#marks span').textContent=state.s.marks.length+' marker'+(state.s.marks.length===1?'':'s')
  status('Frisson marked at '+clock(t,true));draw()
}
icons();sigil()
bindGraph($('#overview'))
for(const b of all('#views button'))b.onclick=()=>{state.view=b.dataset.view;render()}
// Keep the Lab's opt-in timeline summary separate from the shared conversation.
// If the assistant assets fail to load, the original footer action remains available.
const conversationHeader=$('.uo .uo-header')
if(conversationHeader){
  const ask=$('#ask')
  ask.textContent='Ask about this moment'
  conversationHeader.append(ask)
  $('.uo .iam-realtime-voice__summon').setAttribute('aria-label','Universal One · Ask a research question')
}
for(const key of ['about','inspect','channels','clock','library','marks','group','ask','export'])$('#'+key).onclick=()=>p[key]()
$('#journal').onclick=()=>journal(api)
$('#units').onclick=p.clock
$('#lens').onclick=()=>openLens(api)
$('#new').onclick=()=>experiment(api)
$('#example').onclick=()=>load(sim(),250)
$('#cubeEntry').onclick=api.openCube
$('#mark').onclick=()=>mark()
$('#play').onclick=play
$('#next').onclick=()=>seek(state.t+5)
$('#back').onclick=()=>seek(state.t-5)
$('#range').onclick=()=>zoom(600)
$('#in').onclick=()=>zoom(ranges.find(r=>r<state.span)??2)
$('#out').onclick=()=>zoom(ranges.filter(r=>r>state.span).at(-1)??600)
document.addEventListener('keydown',e=>{
  if(e.target.closest('.uo')||state.s.source==='ready'||modal.open||e.altKey||e.ctrlKey||e.metaKey||state.live)return
  if(e.code==='Space'&&!e.repeat&&!(e.target.matches('button')&&e.target.matches(':focus-visible'))){e.preventDefault();mark()}
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();seek(state.t+(e.key==='ArrowLeft'?-1:1)*(e.shiftKey?5:.1))}
  if(e.key==='+'||e.key==='=')$('#in').click()
  if(e.key==='-')$('#out').click()
})
let resize
window.addEventListener('resize',()=>{clearTimeout(resize);resize=setTimeout(draw,90)})
window.addEventListener('pagehide',()=>{pause();clearModal()})
render()
function logLink(){
  if(location.hash==='#research-log'&&!state.live&&!modal.open)journal(api)
}
window.addEventListener('hashchange',logLink)
logLink()
if(location.hash==='#shen')experiment(api,'shen')
const nav=$('#navigation'),destinations=$('#destinations')
function toggleMenu(open,last=false){
  destinations.hidden=!open;nav.setAttribute('aria-expanded',open)
  if(open)destinations.querySelector(last?':scope > a:last-child':'a')?.focus()
}
nav.onclick=()=>toggleMenu(destinations.hidden)
nav.addEventListener('keydown',e=>{
  if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();toggleMenu(true,e.key==='ArrowUp')}
})
nav.addEventListener('keydown',e=>{if(e.key==='Escape')nav.classList.add('dismiss-tip')})
for(const event of ['blur','pointerleave'])nav.addEventListener(event,()=>nav.classList.remove('dismiss-tip'))
destinations.addEventListener('keydown',e=>{
  const links=all('#destinations a'),i=links.indexOf(document.activeElement)
  if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){
    e.preventDefault()
    links[e.key==='Home'?0:e.key==='End'?links.length-1:(i+(e.key==='ArrowDown'?1:-1)+links.length)%links.length].focus()
  }
})
destinations.onclick=e=>{if(e.target.closest('[aria-current]'))e.preventDefault();toggleMenu(false)}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!destinations.hidden){toggleMenu(false);nav.focus()}})
for(const event of ['pointerdown','focusin'])document.addEventListener(event,e=>{if(!e.target.closest('#navigation,#destinations'))toggleMenu(false)})

if(parent!==window&&new URLSearchParams(location.search).get('shell')==='1'){
  window.addEventListener('message',event=>{
    if(event.origin!==location.origin||event.source!==parent||event.data!=='crimson:connect'||!event.ports[0])return
    const port=event.ports[0]
    $('#home').hidden=false
    $('#home').onclick=()=>port.postMessage('home')
    destinations.addEventListener('click',e=>{
      const a=e.target.closest('a[href]')
      if(!a||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
      if(window.PortalRoutes.resolve(a.href)?.portal!=='informatics')return
      e.preventDefault()
      port.postMessage({type:'navigate',href:a.href})
    })
    port.onmessage=({data})=>{
      if(data==='resume')draw()
      if(data!=='leave')return
      pause()
      if(modal.open)close()
      toggleMenu(false)
    }
    port.postMessage('ready')
  })
}
