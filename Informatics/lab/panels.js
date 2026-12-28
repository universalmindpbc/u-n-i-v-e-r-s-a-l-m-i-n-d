import {nearestPatch,spectrum,cheekLabel,summarise,readPairs} from './optical.js'
import {harmonyAt,radiusFor} from './phrasing.js'
import {momentSummary,questionBox} from './questions.js'
import {alpha,atlasPaths,position,note,sequenceSummary} from './atlas.js'
import {icon} from './icons.js'
import {ids,lanes,sim,isSim,clock,group,windowStats,sample,numeric,songTime,beatTime,atlasAt,melodyAt,readSession,addRows,fresh} from './session.js'
import {bands,difference,clamp} from './spectra.js'
import {signature,fmt,timeline} from './charts.js'
export function save(filename,text,type='application/json'){
  const url=URL.createObjectURL(new Blob([text],{type}))
  const a=document.createElement('a')
  a.href=url;a.download=filename;a.click()
  setTimeout(()=>URL.revokeObjectURL(url),30000)
}
export async function readFile(file,max=48){
  if(!file||file.size>max*1024**2)throw Error('Select a file under '+max+' MiB.')
  return file.text()
}
const link=(url,title)=>'<a href="'+url+'" target="_blank" rel="noopener noreferrer">'+title+'</a>'
export function panels(api){
  const {$,all,state:z,show,close,seek,zoom,render,load,val,unit,source,label}=api
  const tabs=active=>'<div class="choice"><button id="blueprint" aria-pressed="'+!active+'">How it works</button><button id="roadmap" aria-pressed="'+active+'">Horizon 3</button></div>'
  function about(road=false){
    const branch='<svg class="branch" viewBox="0 0 600 26" preserveAspectRatio="none" aria-hidden="true"><path d="M300 0v26M100 26V13h400v13"/></svg>'
    const groups=[['Physiology','brain','#9bd9ed','EEG','ECG','rPPG','HRV · Blood pressure','Oxytocin inference','Cortisol inference'],['Optics','aperture','#9ddfbd','RGB','Measured HSI','Estimated HSI','Facial markers','Spectral curves'],['Musicology','beats','#fbcf8c','64-beat grid','Harmony · Melody','Scale · Structure','Music Atlas','Fibonacci M9 P24','Alpha · Beta · Gamma']]
    const diagram='<div class="flow"><strong>CRIMSON</strong>Experiment timeline'+branch+'<ul>'+
      groups.map(([name,ic,col,...items])=>'<li style="--tint:'+col+'">'+icon(ic)+'<strong>'+name+'</strong>'+items.map(n=>'<span>'+n+'</span>').join('')+'</li>').join('')+
      '</ul>'+branch.replace('class="branch"','class="branch" style="transform:rotate(180deg)"')+
      '<div class="node">Audience experience</div><div class="node">Universal One</div><div class="node">MCP</div></div>'
    const roadmap='<p>Can a cell’s own fluorescence help predict its gene expression? Our first proposed target is <b>OXTR</b>. The research team plans to test one target at a time.</p>'+
      '<div class="line road">'+[['OXTR','DRD2','NMDAR','SLC6A4'],['CD38','IL-6','DOCK2','NR3C1']].map(([k,...a],i)=>'<div class="box"><small>'+(i?'Parallel pathway':'First pathway')+'</small><h3>'+k+'</h3>'+a.map(n=>'<div class="node">'+n+'</div>').join('')+'</div>').join('')+'</div>'+
      '<small>These are research priorities. The lines group candidate targets. NMDAR denotes a receptor family. A specific transcript remains to be selected. IL6 is the gene encoding IL-6.</small>'+
      '<div class="box"><h3>Proposed collaboration with UNSW Fabi Lab</h3>'+
      '<p>We intend to explore this work with '+link('https://www.cgfi.unsw.edu.au/fabio-zanini','Fabio Zanini')+' and the '+link('https://fabilab.org/pages/people.html','Fabi Lab team')+' at UNSW. The collaboration is proposed.</p>'+
      '<p>'+link('https://pubmed.ncbi.nlm.nih.gov/40628527/','Spectral-Seq (SpectralSeq)')+', originally '+link('https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE254034','Hyper-Seq (HyperSeq)')+', paired single-cell autofluorescence with RNA measurements in a breast cancer cell line. That study provides a precedent for pairing optics and gene expression.</p></div>'+
      '<p>Our wet lab question is whether optical markers predict RNA abundance in independent samples. Inferring transcription rates requires additional evidence. Any link to facial reflectance needs separate validation. Crimson cannot read genes, inflammation or hormone levels from a face.</p>'
    show('Crimson Lab','Universal Informatics',tabs(road)+(road?roadmap:
      '<p>Choose one moment in a listening session. Compare what the sensors recorded, how light changed and what happened in the music with what the listener felt.</p>'+diagram+
      '<small>Crimson opens with illustrative data. Connect devices or import a session to review your own readings. Oxytocin and cortisol are research hypotheses linked to Immersion Value and Psychological Safety scores. Neither score measures a hormone. Ask Universal One about a marker by right-clicking or double-clicking a signal. On touch screens, select the time and tap Universal One. Local MCP supports example group queries.</small>'+
      '<details><summary>Reading the timeline</summary><p>The main clock starts 30 seconds before the music. Select a channel for detail. Drag to scrub, Shift-drag to pan when zoomed, or use the arrow keys. Mark frisson records a personal event. A shared time does not establish a cause.</p></details>'))
    $('#blueprint').onclick=()=>about(false);$('#roadmap').onclick=()=>about(true)
  }
  function clockPanel(){
    show('Go to a moment','Experiment clock','<form class="stack" id="jump"><div class="row"><select id="origin" aria-label="Time reference"><option>Track</option><option>Session</option></select><input id="time" aria-label="Minutes and seconds" value="'+clock(songTime(z.s,z.t)??z.t,true)+'" required pattern="[0-9]{1,2}:[0-5][0-9]([.][0-9]{1,3})?"><button class="primary">Go</button></div><small id="timeError">Use minutes and seconds. Track 03:40 corresponds to session 04:10 during uninterrupted playback.</small></form>')
    $('#origin').selectedIndex=songTime(z.s,z.t)===null?1:0
    $('#jump').onsubmit=e=>{
      e.preventDefault()
      const [m,s]=$('#time').value.split(':').map(Number),track=!$('#origin').selectedIndex
      let target=m*60+s+(track?z.s.offset:0)
      if(track&&z.s.map.length){
        const hit=z.s.map.find(([t,u,rate],i)=>rate>0&&u<=m*60+s&&t+(m*60+s-u)/rate<(z.s.map[i+1]?.[0]??z.s.musicEnd))
        target=hit?hit[0]+(m*60+s-hit[1])/hit[2]:Infinity
      }
      if(target>600||track&&target>=z.s.musicEnd){$('#timeError').textContent='This time is outside the available recording.';return}
      close();seek(target)
    }
  }
  function channels(){
    const options=isSim(z.s)?ids:Object.keys(lanes)
    show('Visible channels','Timeline','<small>HR and HRV share the compact cardiac row. Expanded shows the raw ECG on its own.</small><div class="stack">'+options.map(k=>'<label><input type="checkbox" value="'+k+'" '+(z.visible.includes(k)?'checked':'')+'>'+label(k)+' <small>'+source(k)+'</small></label>').join('')+'</div><button class="primary" id="apply">Apply</button>')
    $('#apply').onclick=()=>{const selected=all('#content input:checked').map(el=>el.value);if(selected.length){z.visible=selected;close();render()}}
  }
  function harmonyPanel(s,target){
    const h=harmonyAt(s,target)
    if(!h)return ''
    const {now,major,minor,unknown,pair,frames,first,texture}=h
    const radius=radiusFor(z.span)
    const share=major+minor?Math.round(100*major/(major+minor))+'% major':'No classified chords'
    const chords=frames.map((f,i)=>'<span class="'+(!f?'':f.major?'major':'minor')+'" title="Track '+clock(first+i*2)+' · '+(f?.chord||'Uncertain')+'">'+(f?f.chord.split(' ')[0]+(f.major?'':'m'):'—')+'</span>').join('')
    return '<div class="box" id="harmony"><div class="split"><h3>'+(now?.chord||'Chord uncertain')+' · '+texture+'</h3><small>Track '+clock(first)+' – '+clock(first+2*frames.length)+'</small></div>'+
      '<div class="harmony-frames" aria-label="Two seconds per chord estimate">'+chords+'</div>'+
      '<small>'+share+' · '+major+' major, '+minor+' minor, '+unknown+' uncertain · 2 s per frame</small>'+
      (pair?'<small>'+pair.from+' to '+pair.to+' · '+pair.steps+' semitones up · root frequency ratio '+fmt(pair.ratio,3)+' to 1</small>':'')+
      '<div class="cue-line"><strong class="anticipate">Melodic anticipation</strong><small>'+(now?.outside==null?'Insufficient pitch evidence':Math.round(now.outside*100)+'% of pitches outside the triad')+'</small></div>'+
      '<div class="cue-line"><strong class="resolve">Harmonic resolve</strong><small>'+(now?.arrival==null?'Insufficient chord evidence':now.arrival?h.prior.chord+' to '+now.chord+' · candidate':'No matching change')+'</small></div>'+
      '<details><summary>What the two curves test</summary>'+
      '<p>These musical cues are hypotheses. Compare them with the independent frisson markers. A curve alone cannot tell us what a listener felt.</p>'+
      '<p>Coral tracks the share of pitch estimates outside the current triad. Green marks a change from a major chord to a chord rooted a fourth above it. A change of key or a passing note can give the same cues.</p>'+
      '<p>Each colour is scaled to its own visible peak. '+(radius?'The overview averages nearby frames within '+radius+' seconds on either side. Zoom below one minute to inspect individual frames.':'The line joins neighbouring frame centres.')+' The numbers here refer to the selected two-second frame. The major share excludes uncertain frames. Root ratios use equal temperament within one octave.</p>'+
      '<p>For local recordings we compare quarter-second slices. Three strong chord tones together suggest a block chord. Successive tones suggest an arpeggio. A repeating three-tone order adds evidence of repetition. Overtones and dense mixes can mislead this estimate.</p>'+
      (isSim(s)?'<p>This example uses a silent scale exercise and illustrative harmony.</p>':'')+'</details></div>'
  }
  function musicPanel(absolute=null,focus=null){
    const {s,t}=z
    const current=atlasAt(s,t),a=absolute?position(absolute):current
    const sim=isSim(s),bpm=sim?120:s.music?.bpm
    const target=a&&current?beatTime(s,t,a.absolute):t
    const melody=melodyAt(s,target),time=songTime(s,target)
    const notes=melody.notes.filter((v,i,arr)=>v!==null&&v!==arr[i-1])
    const low=Math.min(...notes),high=Math.max(...notes)
    const melodyPlot='<div class="melody">'+notes.slice(0,10).map(n=>'<span><b style="bottom:'+(8+63*(n-low)/Math.max(1,high-low))+'%">'+note(n)+'</b></span>').join('')+'</div>'
    const sequence=a?'<div class="split"><h3>Grid '+a.block+' · beat '+a.beat+' of 64 · bar '+a.bar+' of 16</h3><span class="tag">'+fmt(bpm,1)+' BPM · 4/4</span></div>'+
      '<div class="grid64">'+Array.from({length:64},(_,i)=>{
        const beat=position((a.block-1)*64+i+1),tt=beatTime(s,t,beat.absolute)
        return '<button data-abs="'+beat.absolute+'" '+(tt===null?'disabled':'')+' aria-pressed="'+(beat.beat===a.beat)+'" aria-label="Beat '+beat.beat+', '+sequenceSummary(beat)+'">'+beat.beat+'<small>'+beat.beta+'</small></button>'
      }).join('')+'</div><small>Beat number above, Beta value in gold. Select a beat to compare its place in the music and the Fibonacci sequence.</small>'+
      '<div class="box"><h3>Fibonacci M9 P24 · position '+a.clock+'</h3>'+
      '<div class="paths">'+atlasPaths(a)+'</div><small>Alpha '+a.alpha+' at position '+a.clock+' · '+(a.gamma===null?'The ring marks the last Gamma position, '+a.from+'. The next one is '+a.to+'.':'Gamma value '+a.gamma+' at position '+a.clock+'.')+'</small>'+
      '<small>Beta '+a.beta+' spans Gamma positions '+a.from+' to '+a.to+'. The three inner Alpha values are '+alpha.slice(a.interval*4+1,a.interval*4+4).join(' + ')+'. Their sum modulo 9 gives '+a.beta+'.</small></div>':
      '<p>No timed beat reference here. Select a point in the track to locate a beat.</p>'
    const harmony=harmonyPanel(s,target)
    show('Music Atlas',(sim?'Example data':'Local estimate')+(time===null?'':' · Track '+clock(time,true)),
      '<div class="split"><h3>Melody · '+melody.note+' · '+melody.scale+'</h3><span class="tag">'+melody.pattern+'</span></div>'+
      (focus==='atlas'?sequence+harmony:harmony+sequence)+(notes.length?melodyPlot:'')+
      '<details><summary>How the alignment works</summary><p>One beat advances one Alpha position, starting at 1 and continuing through each 64-beat boundary. Gamma marks every fourth position. Beta doubles modulo 9 through 1, 2, 4, 8, 7, 5. Starting at 4 gives the rotation above. A filled node marks the current step. A ring marks the last Gamma position between nodes.</p><p>The Music Atlas compares doubled phrases of 4, 8, 16, 32, 64 and 128 bars. This experimental overlay uses beats. The proposed biological relationship remains a hypothesis.</p><p>Pitch is the height of a sound. Melody follows changes of note. A scale describes the note collection. An arpeggio plays chord tones in sequence. The sample is a silent C major exercise. Local audio estimates can confuse simultaneous notes, key and tempo.</p></details>'+
      '<button id="selectBeat" class="primary">Inspect this moment</button>',true)
    for(const btn of all('[data-abs]'))btn.onclick=()=>{const scroll=$('#modal').scrollTop;musicPanel(+btn.dataset.abs,focus);$('#modal').scrollTop=scroll}
    $('#selectBeat').onclick=()=>{close();seek(target);inspect()}
  }
  function channel(k){
    if(['pitch','atlas','beats'].includes(k)){musicPanel(null,k);return}
    const spectral=['measured','estimated'].includes(k)
    const companion=z.view==='stack'?({hr:'hrv',bp:'dbp',value:'safety'})[k]:null
    show(label(k),(isSim(z.s)?'Example · ':'')+source(k),
      '<p>'+lanes[k][5]+'</p>'+(companion?'<p><b>'+label(companion)+'</b> · '+lanes[companion][5]+'</p>':'')+'<canvas id="signal" style="height:140px"></canvas>'+
      (spectral?'<h3>Same moment · spectral signature</h3><canvas class="signature"></canvas><div class="split"><small>Lab in mint · RGB estimate in blue · 31 comparison bands</small><span class="tag" id="bandLabel"></span></div><input id="band" type="range" min="0" max="30" value="'+z.band+'" aria-label="Wavelength"><small id="errors"></small>':'')+
      (companion?'<h3>'+label(companion)+' · '+unit(companion)+'</h3><canvas id="second" style="height:100px"></canvas>':'')+
      '<div class="split"><button id="magnify">Zoom to 10 seconds</button><button id="detail" class="primary">Inspect moment</button></div>')
    timeline($('#signal'),z.s,k,clamp(z.t-15,0,570),30)
    if(companion)timeline($('#second'),z.s,companion,clamp(z.t-15,0,570),30)
    if(spectral){
      const a=sample(z.s,'measured',z.t),b=sample(z.s,'estimated',z.t)
      const d=isSim(z.s)&&a&&b?difference(a,b):null
      $('#errors').textContent=d?'Shared bands '+d.n+' · RMSE '+fmt(d.rmse,3)+' · spectral angle '+fmt(d.angle,2)+'°':(a&&b?'Calibration and alignment required for comparison.':'A paired reading is unavailable.')
      $('#band').oninput=e=>{
        z.band=+e.target.value;if(z.s.optical)z.s.optical.selection.band=z.band
        $('#bandLabel').textContent=bands[z.band]+' nm'
        signature($('.signature'),[[a,'#88dfce'],[b,'#78bffc']],bands,z.band);render()
      }
      $('#band').oninput({target:$('#band')})
    }
    $('#magnify').onclick=()=>{close();z.view='stack';zoom(10);render()}
    $('#detail').onclick=()=>inspect(k)
  }
  const windowControl=()=>'<label>Window ± <input id="radius" type="number" min="1" max="120" value="'+z.radius+'" style="width:74px"> s</label>'
  function cheekReview(s,t){
    const o=s.optical,selection=o.selection
    let state
    const draw=()=>{
      const {side,window,band}=selection
      const at=nearestPatch(o,t)
      const frame=window==='cursor'?at?.[side]:o.snapshots[window][side]
      const curve=frame?.rgb?(frame.curve||spectrum(frame.rgb,o.model)):null
      const ref=o.snapshots.opening[side].curve
      const shift=curve&&ref?curve[band]-ref[band]:null
      const when=window==='cursor'?(at?clock(at.t,true):'No frame within 260 ms'):window==='opening'?'00:00–00:30':'09:30–10:00'
      const quality=window==='cursor'?'':frame.valid+' valid · '+frame.excluded+' excluded · '+o.snapshots[window].missing+' missed'
      $('#cheekValue').textContent=when+' · '+bands[band]+' nm · '+(curve?fmt(curve[band],4)+' relative'+(shift==null?'':' · change from opening '+fmt(shift,4)):frame?.reason||'Unavailable')+(quality?' · '+quality:'')
      const pair=window==='cursor'&&at?o.reference?.pairs.find(p=>p.t===at.t&&p.side===side):null
      const diff=pair?difference(curve,pair.measured):null
      $('#paired').textContent=!o.reference?'':window!=='cursor'?'Select At cursor for paired readings.':!pair?'No aligned reference at this time.':
        'Lab in blue · '+(pair.measured[band]==null?'Band unavailable':'measured '+fmt(pair.measured[band],4)+' · RGB minus lab '+fmt(curve[band]-pair.measured[band],4)+' · calibrated '+fmt(pair.predicted[band],4))+
        ' · '+diff.n+' bands · RMSE '+fmt(diff.rmse,4)+' · time error '+fmt(pair.delta_sec*1000,1)+' ms'
      signature($('#cheekCurve'),[[ref,'#ffd293'],[curve,'#70e0c4'],[pair?.measured,'#78bffc']],bands,band)
      state={pair:pair?{...pair,calibration:o.reference.model}:null,sessionId:o.sessionId,model:o.model,profile:o.profile,window,side,bandNm:bands[band],observed:window==='cursor'?at?.t:null,curve,changeFromOpening:shift,reason:frame?.reason||null}
    }
    for(const k of ['side','window','band']){
      const el=$('#cheek-'+k)
      el.value=String(selection[k])
      el.oninput=()=>{selection[k]=k==='band'?+el.value:el.value;draw()}
    }
    const file=$('#paired-file'),status=$('#reference-state')
    if(o.reference)status.textContent=o.reference.pairs.length+' aligned pairs'
    file.onchange=async()=>{
      try{
        const report=JSON.parse(await readFile(file.files[0],20))
        if(!file.isConnected)return
        o.reference=readPairs(o,report)
        status.textContent=o.reference.pairs.length+' aligned pairs'
        draw()
      }catch(e){
        if(!file.isConnected)return
        delete o.reference
        status.textContent=e instanceof SyntaxError?'Invalid report.':e.message
        draw()
      }finally{file.value=''}
    }
    draw()
    return ()=>state
  }
  function inspect(focus){
    const {t,s}=z,song=songTime(s,t)
    if(s.optical)z.band=s.optical.selection.band
    const frame=song==null?null:s.music?.frames?.[Math.floor(song/2)]
    const atlas=atlasAt(s,t)
    const melody=melodyAt(s,t)
    const music=frame&&Number.isFinite(frame.level)?'<small id="musicFrame"></small>':''
    const tap=s.marks.slice().sort((a,b)=>Math.abs(a-t)-Math.abs(b-t))[0]
    show('Session '+clock(t,true),(isSim(s)?'Example · ':'')+s.id,
      '<div class="split"><p>'+(song!=null?'Track <b>'+clock(song,true)+'</b>':'Outside track playback')+(tap!=null?'<br>Nearest marker '+clock(tap,true)+' · '+fmt(Math.abs(t-tap),2)+' s '+(tap<t?'earlier':tap>t?'later':'apart'):'')+'</p>'+windowControl()+'</div>'+
      (atlas?'<button id="musicDetail">Beat '+atlas.beat+' / 64 · Beta '+atlas.beta+' · '+melody.note+' · '+melody.scale+'</button>':'')+music+(z.pin?'<small>A · '+z.pin.id+' · '+z.pin.source+' · '+z.pin.band+' nm at '+clock(z.pin.t,true)+' · B is the current selection</small>':'')+
      (s.optical?'<div class="box"><h3>Cheek spectra · RGB estimates</h3><small id="cheekModel">'+cheekLabel(s.optical.model)+' · 31 bands</small><div class="row"><select id="cheek-side" aria-label="Cheek"><option value="left">Left cheek</option><option value="right">Right cheek</option></select><select id="cheek-window" aria-label="Snapshot"><option value="cursor">At cursor</option><option value="opening">Opening</option><option value="closing">Closing</option></select></div><small>Opening in gold · selected reading in mint</small><canvas id="cheekCurve" class="signature"></canvas><input id="cheek-band" type="range" min="0" max="30" aria-label="Cheek wavelength"><small id="cheekValue"></small><small id="paired"></small><details><summary>Laboratory comparison</summary><p>Load the aligned report from this session. Choose At cursor to inspect a pair.</p><label class="file">Open comparison report<input type="file" id="paired-file" hidden accept=".json"></label><small id="reference-state" role="status"></small></details></div>':'')+
      '<table><thead><tr><th>Channel</th><th>At cursor</th><th>Mean</th><th>Valid</th>'+(z.pin?'<th>A</th>':'')+'</tr></thead><tbody id="readings"></tbody></table>'+
      '<small>Window means sample 41 evenly spaced positions per channel. Signed waveforms can average near zero. Spectra show <span id="reading-band">'+bands[z.band]+'</span> nm.</small>'+
      '<div class="row"><button id="pin">'+(z.pin?'Clear A':'Pin as A')+'</button><button id="region">Zoom to window</button>'+(isSim(s)?'<button id="compare">Compare 100</button>':'')+'<button id="report">Save moment</button>'+(s.source==='ready'?'':'<button class="primary" id="askTime">Ask Universal One</button>')+'</div>')
    const selectedPatch=s.optical?cheekReview(s,t):null
    if($('#askTime'))$('#askTime').onclick=()=>ask(focus)
    if($('#musicDetail'))$('#musicDetail').onclick=()=>musicPanel()
    if(music)$('#musicFrame').textContent='Local music estimate · '+(s.music.bpm?fmt(s.music.bpm,1)+' BPM · ':'')+(frame.chord||'Harmony uncertain')+' · '+fmt(frame.level,1)+' dBFS'
    let result
    function run(){
      $('#reading-band').textContent=bands[z.band]
      z.radius=clamp(+$('#radius').value,1,120)
      const rows=z.visible.filter(k=>!['atlas','beats','pitch'].includes(k)).map(k=>[k,numeric(s,k,t,z.band),windowStats(s,k,t,z.radius,z.band)])
      $('#readings').innerHTML=rows.map(([k,v,st])=>'<tr style="color:'+(k===focus?lanes[k][3]:'inherit')+'"><td>'+label(k)+' <small>'+unit(k)+'</small></td><td>'+fmt(v,3)+'</td><td>'+fmt(st.mean,3)+'</td><td>'+st.valid+'/41</td>'+(z.pin?'<td>'+fmt(z.pin.values[k],3)+'</td>':'')+'</tr>').join('')
      result={schema:'crimson/moment-v1',session:s.id,source:s.source,sessionSec:t,trackSec:song,nearestMark:tap,radiusSec:z.radius,bandNm:bands[z.band],atlas,melody,harmony:harmonyAt(s,t),readings:rows.map(([k,v,stats])=>({channel:k,unit:lanes[k][2],value:v,stats})),pin:z.pin}
    }
    if(s.optical)$('#cheek-band').addEventListener('input',()=>{z.band=s.optical.selection.band;run();render()})
    run();$('#radius').onchange=run
    $('#pin').onclick=()=>{
      z.pin=z.pin?null:{id:s.id,t,source:s.source,band:bands[z.band],values:Object.fromEntries(z.visible.map(k=>[k,numeric(s,k,t,z.band)]))}
      close();api.status(z.pin?'Moment A pinned. Select a second time.':'Pin cleared.')
    }
    $('#report').onclick=()=>save('crimson-moment.json',JSON.stringify({...result,cheek:selectedPatch?.()}))
    $('#region').onclick=()=>{close();z.view='stack';zoom(2*z.radius);render()}
    if($('#compare'))$('#compare').onclick=compare
  }
  function compare(){
    show('Compare 100 listeners','Example data · one visit per listener',
      '<div class="split"><select id="align" aria-label="Alignment"><option value="song">Same time · '+clock(z.t)+'</option><option value="tap">First frisson marker</option><option value="heart">Heart rate peak within 15 s</option><option value="shuffle">Time-shift control</option></select>'+windowControl()+'</div>'+
      '<table><thead><tr><th>Channel</th><th>Mean</th><th>SD</th><th>Included</th><th>Excluded</th></tr></thead><tbody id="results"></tbody></table>'+
      '<p>Each listener contributes one window mean. Exclude missing alignment events and windows with fewer than 33 valid positions out of 41. A peak selected from heart rate biases the heart rate comparison.</p><small>Fixed synthetic cohort · visit 1 · '+bands[z.band]+' nm · descriptive only</small><button id="summary">Export group summary</button>')
    const run=()=>{
      z.radius=clamp(+$('#radius').value,1,120)
      const align=$('#align').value,rows=group(z.t,align,z.radius,z.band)
      $('#results').innerHTML=Object.entries(rows).map(([k,v])=>'<tr><td>'+label(k)+' <small>'+unit(k)+'</small></td><td>'+fmt(v.mean,3)+'</td><td>'+fmt(v.sd,3)+'</td><td>'+v.included+'</td><td>'+v.excluded+'</td></tr>').join('')
      $('#summary').onclick=()=>save('crimson-cohort.json',JSON.stringify({schema:'crimson/group-v1',source:'simulation',n:100,sessionSec:z.t,alignment:align,radius:z.radius,nm:bands[z.band],rows}))
    }
    $('#align').onchange=$('#radius').onchange=run;run()
  }
  function marks(){
    const s=z.s
    show('Markers','Experiment timeline','<div class="stack" id="events"></div><button id="add">Mark frisson at '+clock(z.t,true)+'</button>')
    const items=[...s.marks.map(t=>({t,label:'Frisson'})),...s.annotations].sort((a,b)=>a.t-b.t)
    for(let {t,label} of items){
      const b=document.createElement('button')
      b.textContent=label+' · '+clock(t,true)+(songTime(s,t)!==null?' · Track '+clock(songTime(s,t),true):'')
      b.onclick=()=>{close();seek(t)}
      $('#events').append(b)
    }
    $('#add').onclick=()=>{close();api.mark()}
  }
  function library(){
    show('Session library','Crimson Lab',
      '<div class="box"><h3>Explore generated examples</h3><div class="row"><select id="person" aria-label="Example listener">'+Array.from({length:100},(_,i)=>'<option value="'+(i+1)+'">Listener '+(i+1)+'</option>').join('')+'</select><select id="visit" aria-label="Visit"><option value="1">Visit 1</option><option value="2">Visit 2</option></select><button id="demo">Open example</button></div></div>'+
      '<div class="box"><h3>Private research</h3><p>Files stay in this tab. Export your session before closing it. Loading a new session replaces the active local session.</p>'+
      (z.local?'<button id="return">Return to local session</button><details id="discard"><summary>Discard local session</summary><p>Remove this session from the tab, including the saved cube in memory. Exported files remain on disk.</p><button id="discard-local">Confirm discard</button></details>':'')+
      '<div class="row"><button id="begin" class="primary">Connect devices</button><label class="file">Open session<input hidden type="file" id="file" accept=".json"></label></div><details><summary>Import a timed signal</summary><div class="stack"><small>Use CSV with a header, seconds from experiment start and a value in the selected unit. HSI requires 31 relative values from 400 to 700 nm in 10 nm steps. This replaces that channel in the local session.</small>'+
      '<div class="row"><select id="key" aria-label="Signal">'+Object.keys(lanes).filter(k=>k!=='response'&&k!=='atlas').map(k=>'<option value="'+k+'">'+lanes[k][0]+' · '+lanes[k][2]+'</option>').join('')+'</select><label class="file">Load CSV<input hidden type="file" id="csv" accept=".csv"></label></div></div></details><small id="fileError" class="error"></small></div>')
    $('#person').value=z.s.p||1;$('#visit').value=z.s.visit||1
    $('#demo').onclick=()=>load(sim(+$('#person').value,+$('#visit').value),isSim(z.s)?z.t:250)
    $('#begin').onclick=()=>$('#new').click()
    if($('#discard-local'))$('#discard-local').onclick=()=>{z.local=null;z.pin=null;load(sim(),250)}
    if($('#return'))$('#return').onclick=()=>load(z.local,z.t)
    for(const el of [$('#file'),$('#csv')])el.onchange=async()=>{
      try{
        const text=await readFile(el.files[0])
        if(!el.isConnected)return
        if(el.id==='file')load(readSession(JSON.parse(text)))
        else{
          const k=$('#key').value,hsi=['estimated','measured'].includes(k)
          const rows=text.trim().split(/\r?\n/).slice(1).map(l=>{
            const cells=l.split(',').map(v=>v.trim()===''?null:Number(v))
            if(cells.length!==(hsi?32:2))throw Error('Check the number of columns.')
            return [cells[0],hsi?cells.slice(1):cells[1]]
          })
          const s=z.local||fresh();addRows(s,k,rows);s.source='import';load(s,rows[0][0])
        }
      }catch(e){if(el.isConnected)$('#fileError').textContent=e instanceof SyntaxError?'Invalid JSON.':e.message}
    }
  }
  function output(){
    const s=z.s
    summarise(s)
    show('Research export',isSim(s)?'Example data':'Private session',
      '<p>Save time-aligned values and markers to this device. No camera images, audio or credentials enter these files. Keep research files in protected storage.</p><div class="row"><button id="json">Session JSON</button><button id="table">1 Hz CSV</button><button id="moment">Inspect and save moment</button></div><small>CSV is a one-second review sample at '+bands[z.band]+' nm. Use the source-rate JSON for imported signals. Empty cells mark gaps.</small>')
    $('#json').onclick=()=>save('crimson-session.json',JSON.stringify({schema:'crimson/session-v1',...s,optical:s.optical?{...s.optical,reference:undefined}:undefined,cursor:z.t,cube:undefined,units:Object.fromEntries(Object.keys(lanes).map(k=>[k,lanes[k][2]])),generator:isSim(s)?'crimson-demo-v1':undefined}))
    $('#table').onclick=()=>save('crimson-review.csv',['source,session_s,track_s,'+z.visible.map(k=>k+'_'+lanes[k][2].replace(/[^a-z0-9]/gi,'')).join(','),...Array.from({length:600},(_,t)=>[s.source,t,songTime(s,t),...z.visible.map(k=>numeric(s,k,t,z.band))].join(','))].join('\n'),'text/csv')
    $('#moment').onclick=()=>inspect()
  }
  function ask(focus){
    if(z.s.source==='ready')return
    questionBox(api,momentSummary(z.s,z.t,z.visible,z.band,z.radius,focus),close)
  }
  return {about,clock:clockPanel,library,marks,channels,channel,inspect,group:compare,export:output,ask}
}
