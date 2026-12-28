import {icon} from './icons.js'
import {ids,lanes,sim,isSim,clock,group,windowStats,sample,numeric,songTime,readSession,addRows,fresh} from './session.js'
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
    const groups=[['Physiology','brain','#9bd9ed','EEG','ECG','rPPG','HRV','Immersion'],['Optics','aperture','#9ddfbd','RGB','Measured HSI','Estimated HSI','Facial markers','Spectral curves'],['Musicology','beats','#fbcf8c','Beats','Harmony','Pitch','Structure','Music Atlas']]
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
      '<small>The demo uses simulated signals. Universal One can discuss the simulation. A local MCP tool supports simulated group queries. Access to real research data is planned.</small>'+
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
    show('Visible channels','Timeline','<div class="stack">'+options.map(k=>'<label><input type="checkbox" value="'+k+'" '+(z.visible.includes(k)?'checked':'')+'>'+label(k)+' <small>'+source(k)+'</small></label>').join('')+'</div><button class="primary" id="apply">Apply</button>')
    $('#apply').onclick=()=>{const selected=all('#content input:checked').map(el=>el.value);if(selected.length){z.visible=selected;close();render()}}
  }
  function channel(k){
    const spectral=['measured','estimated'].includes(k)
    show(label(k),(isSim(z.s)?'Simulated · ':'')+source(k),
      '<p>'+lanes[k][5]+'</p><canvas id="signal" style="height:140px"></canvas>'+
      (spectral?'<h3>Same moment · spectral signature</h3><canvas class="signature"></canvas><div class="split"><small>Lab in mint · RGB estimate in blue</small><span class="tag" id="bandLabel"></span></div><input id="band" type="range" min="0" max="30" value="'+z.band+'" aria-label="Wavelength"><small id="errors"></small>':'')+
      (k==='beats'&&isSim(z.s)?'<p>The simulation uses a 120 BPM pulse and four beats per bar. Each 64-beat grid occupies 16 bars. Four grids form a 64-bar Music Atlas cycle.</p>':'')+
      '<div class="split"><button id="magnify">Zoom to 10 seconds</button><button id="detail" class="primary">Inspect moment</button></div>')
    timeline($('#signal'),z.s,k,clamp(z.t-15,0,570),30)
    if(spectral){
      const a=sample(z.s,'measured',z.t),b=sample(z.s,'estimated',z.t)
      const d=a&&b?difference(a,b):null
      $('#errors').textContent=d?'Shared bands '+d.n+' · RMSE '+fmt(d.rmse,3)+' · spectral angle '+fmt(d.angle,2)+'°':'A paired reading is unavailable.'
      $('#band').oninput=e=>{
        z.band=+e.target.value;$('#bandLabel').textContent=bands[z.band]+' nm'
        signature($('.signature'),[[a,'#88dfce'],[b,'#78bffc']],bands,z.band);render()
      }
      $('#band').oninput({target:$('#band')})
    }
    $('#magnify').onclick=()=>{close();z.view='stack';zoom(10);render()}
    $('#detail').onclick=()=>inspect(k)
  }
  const windowControl=()=>'<label>Window ± <input id="radius" type="number" min="1" max="120" value="'+z.radius+'" style="width:74px"> s</label>'
  function inspect(focus){
    const {t,s}=z,song=songTime(s,t)
    const frame=song==null?null:s.music?.frames?.[Math.floor(song/2)]
    const music=frame&&Number.isFinite(frame.level)?'<small id="musicFrame"></small>':''
    const tap=s.marks.slice().sort((a,b)=>Math.abs(a-t)-Math.abs(b-t))[0]
    show('Session '+clock(t,true),(isSim(s)?'Simulated · ':'')+s.id,
      '<div class="split"><p>'+(song!=null?'Track <b>'+clock(song,true)+'</b>':'Outside track playback')+(tap!=null?'<br>Nearest marker '+clock(tap,true)+' · '+fmt(Math.abs(t-tap),2)+' s '+(tap<t?'earlier':tap>t?'later':'apart'):'')+'</p>'+windowControl()+'</div>'+
      music+(z.pin?'<small>A · '+z.pin.id+' · '+z.pin.source+' · '+z.pin.band+' nm at '+clock(z.pin.t,true)+' · B is the current selection</small>':'')+
      '<table><thead><tr><th>Channel</th><th>At cursor</th><th>Mean</th><th>Valid</th>'+(z.pin?'<th>A</th>':'')+'</tr></thead><tbody id="readings"></tbody></table>'+
      '<small>Window means sample 41 evenly spaced positions per channel. Signed waveforms can average near zero. Spectra show '+bands[z.band]+' nm.</small>'+
      '<div class="row"><button id="pin">'+(z.pin?'Clear A':'Pin as A')+'</button><button id="region">Zoom to window</button>'+(isSim(s)?'<button id="compare">Compare 100</button>':'')+'<button id="report">Save moment</button></div>')
    if(music)$('#musicFrame').textContent='Local music estimate · '+(s.music.bpm?fmt(s.music.bpm,1)+' BPM · ':'')+(frame.chord||'Harmony uncertain')+' · '+fmt(frame.level,1)+' dBFS'
    let result
    function run(){
      z.radius=clamp(+$('#radius').value,1,120)
      const rows=z.visible.map(k=>[k,numeric(s,k,t,z.band),windowStats(s,k,t,z.radius,z.band)])
      $('#readings').innerHTML=rows.map(([k,v,st])=>'<tr style="color:'+(k===focus?lanes[k][3]:'inherit')+'"><td>'+label(k)+' <small>'+unit(k)+'</small></td><td>'+fmt(v,3)+'</td><td>'+fmt(st.mean,3)+'</td><td>'+st.valid+'/41</td>'+(z.pin?'<td>'+fmt(z.pin.values[k],3)+'</td>':'')+'</tr>').join('')
      result={schema:'crimson/moment-v1',session:s.id,source:s.source,sessionSec:t,trackSec:song,nearestMark:tap,radiusSec:z.radius,bandNm:bands[z.band],readings:rows.map(([k,v,stats])=>({channel:k,unit:unit(k),value:v,stats})),pin:z.pin}
    }
    run();$('#radius').onchange=run
    $('#pin').onclick=()=>{
      z.pin=z.pin?null:{id:s.id,t,source:s.source,band:bands[z.band],values:Object.fromEntries(z.visible.map(k=>[k,numeric(s,k,t,z.band)]))}
      close();api.status(z.pin?'Moment A pinned. Select a second time.':'Pin cleared.')
    }
    $('#report').onclick=()=>save('crimson-moment.json',JSON.stringify(result))
    $('#region').onclick=()=>{close();z.view='stack';zoom(2*z.radius);render()}
    if($('#compare'))$('#compare').onclick=compare
  }
  function compare(){
    show('Compare 100 listeners','Simulation · one visit per listener',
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
      '<div class="box"><h3>Explore the simulation</h3><div class="row"><select id="person" aria-label="Simulated participant">'+Array.from({length:100},(_,i)=>'<option value="'+(i+1)+'">Listener '+(i+1)+'</option>').join('')+'</select><select id="visit" aria-label="Visit"><option value="1">Visit 1</option><option value="2">Visit 2</option></select><button id="demo">Open simulation</button></div></div>'+
      '<div class="box"><h3>Private research</h3><p>Files stay in this tab. Export your session before closing it. Loading a new session replaces the active local session.</p>'+
      (z.local?'<button id="return">Return to local session</button>':'')+
      '<div class="row"><button id="begin" class="primary">New experiment</button><label class="file">Open session<input hidden type="file" id="file" accept=".json"></label></div><details><summary>Import a timed signal</summary><div class="stack"><small>Use CSV with a header, seconds from experiment start and a value in the selected unit. HSI requires 31 relative values from 400 to 700 nm in 10 nm steps. This replaces that channel in the local session.</small>'+
      '<div class="row"><select id="key" aria-label="Signal">'+Object.keys(lanes).filter(k=>k!=='response').map(k=>'<option value="'+k+'">'+lanes[k][0]+' · '+lanes[k][2]+'</option>').join('')+'</select><label class="file">Load CSV<input hidden type="file" id="csv" accept=".csv"></label></div></div></details><small id="fileError" class="error"></small></div>')
    $('#person').value=z.s.p||1;$('#visit').value=z.s.visit||1
    $('#demo').onclick=()=>load(sim(+$('#person').value,+$('#visit').value),z.t)
    $('#begin').onclick=()=>$('#new').click()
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
    show('Research export',isSim(s)?'Simulation':'Private session',
      '<p>Save time-aligned values and markers to this device. No camera images, audio or credentials enter these files. Keep research files in protected storage.</p><div class="row"><button id="json">Session JSON</button><button id="table">1 Hz CSV</button><button id="moment">Inspect and save moment</button></div><small>CSV is a one-second review sample at '+bands[z.band]+' nm. Use the source-rate JSON for imported signals. Empty cells mark gaps.</small>')
    $('#json').onclick=()=>save('crimson-session.json',JSON.stringify({schema:'crimson/session-v1',...s,units:Object.fromEntries(Object.keys(lanes).map(k=>[k,unit(k)])),generator:isSim(s)?'crimson-demo-v1':undefined}))
    $('#table').onclick=()=>save('crimson-review.csv',['source,session_s,track_s,'+z.visible.map(k=>k+'_'+unit(k).replace(/[^a-z0-9]/gi,'')).join(','),...Array.from({length:600},(_,t)=>[s.source,t,songTime(s,t),...z.visible.map(k=>numeric(s,k,t,z.band))].join(','))].join('\n'),'text/csv')
    $('#moment').onclick=()=>inspect()
  }
  function ask(){
    if(!isSim(z.s))return
    const t=z.t,track=songTime(z.s,t)
    const g=group(t,'song',z.radius,z.band)
    const compact=Object.entries(g).map(([k,v])=>k+' '+fmt(v.mean,3)+' '+unit(k)+' n='+v.included).join(', ')
    const prompt='Crimson Lab simulation only. At session '+clock(t)+(track!=null?', track '+clock(track):'')+' the 100 simulated listeners have these group means over ±'+z.radius+' seconds: '+compact+'. '
    show('Universal One','Simulated cohort only',
      '<p>'+prompt+'</p><div class="stack"><textarea id="question" aria-label="Research question" rows="3" maxlength="900">What can I learn from this moment and which signals need a closer look?</textarea><small>Only this simulated summary and your question go to Universal One for AI analysis. Keep personal information out of your question.</small><button id="send" class="primary">Ask Universal One</button></div><p id="answer" role="status"></p>')
    const btn=$('#send'),answer=$('#answer')
    btn.onclick=async()=>{
      if(!$('#question').value.trim())return
      btn.disabled=true;answer.textContent='Analysing the simulated moment…'
      const endpoint=location.hostname==='staging.universalmind.tv'?'https://informatics-universal-one-staging.universalmind.workers.dev':'https://informatics-universal-one.universalmind.workers.dev'
      try{
        const resp=await fetch(endpoint+'/research',{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json'},body:JSON.stringify({question:prompt+'Answer briefly in plain language. Explicitly state that the values are simulated. No causal or clinical claims. '+$('#question').value.trim(),history:[],context:{area:'vision',title:'Crimson Lab'}}),signal:AbortSignal.timeout(90000)})
        const body=await resp.json()
        if(!resp.ok||!body.answer)throw Error()
        answer.textContent=body.answer
        for(const src of body.sources||[]){
          if(!/^https:\/\//.test(src.url))continue
          const a=document.createElement('a')
          a.href=src.url;a.rel='noopener noreferrer';a.target='_blank';a.textContent=(src.label||'')+' '+(src.title||'Research source')
          answer.append(document.createElement('br'),a)
        }
      }catch{answer.textContent='Universal One is unavailable. Your simulated comparison remains available locally.'}
      finally{btn.disabled=false}
    }
  }
  return {about,clock:clockPanel,library,marks,channels,channel,inspect,group:compare,export:output,ask}
}
