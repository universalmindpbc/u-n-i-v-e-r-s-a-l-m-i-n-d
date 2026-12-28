import {harmonyAt} from './phrasing.js'
import {isSim,clock,group,sample,numeric,songTime,atlasAt,melodyAt,lanes} from './session.js'
import {bands} from './spectra.js'
import {fmt} from './charts.js'

function name(k){
  return {value:'Immersion Value',safety:'Immersion Psychological Safety',hr:'Camera HR',pitch:'Pitch',bp:'Systolic BP',dbp:'Diastolic BP'}[k]||lanes[k][0]
}
export function momentSummary(s,t,visible,band,radius,focus){
  const example=isSim(s),track=songTime(s,t)
  const stamp='Session '+clock(t,true)+(track===null?'':' · Track '+clock(track,true))
  const lines=[stamp+(focus?' · '+name(focus):''),example?'Generated example, no human observations.':s.source==='import'?'Local session with imported readings.':'Local recording.']
  const atlas=atlasAt(s,t),melody=melodyAt(s,t)
  if(atlas&&visible.some(k=>['beats','atlas'].includes(k)))lines.push('Beat '+atlas.beat+' of 64, M9 P24 position '+atlas.clock+', Beta '+atlas.beta+(atlas.gamma==null?', between nodes.':', Gamma '+atlas.gamma+', Epsilon step '+atlas.epsilonStep+'.'))
  if(visible.includes('pitch')&&melody.note!=='—')lines.push('Melody '+melody.note+' · '+melody.scale+' · '+melody.pattern)
  const h=visible.includes('pitch')&&harmonyAt(s,t)
  if(h?.now)lines.push('Musical hypotheses only. '+h.now.chord+' · '+h.texture+
    (h.now.outside==null?'':' · pitches outside triad '+Math.round(h.now.outside*100)+'%')+
    (h.now.arrival?' · possible harmonic resolve':'')+
    '. Recent 2 s frames '+h.major+' major, '+h.minor+' minor, '+h.unknown+' uncertain.')
  const marks=s.marks.filter(x=>Math.abs(x-t)<=radius).map(x=>clock(x,true))
  if(marks.length)lines.push('Frisson markers within ±'+radius+' s at '+marks.slice(0,5).join(', ')+'.')
  for(const k of visible){
    if(['pitch','atlas','beats','response'].includes(k))continue
    if(['measured','estimated'].includes(k)){
      const a=sample(s,k,t)
      if(a)lines.push(name(k)+' · relative values 400–700 nm in 10 nm steps, selected '+bands[band]+' nm. '+a.map(v=>fmt(v,4)).join(', '))
    }else{
      const v=numeric(s,k,t,band)
      if(Number.isFinite(v))lines.push(name(k)+' '+fmt(v,3)+' '+lanes[k][2])
    }
  }
  if(example){
    const g=group(t,'song',radius,band)
    lines.push('Example group means, ±'+radius+' s, one visit per listener. n of 100 included, others excluded. Spectral means at '+bands[band]+' nm.')
    lines.push(Object.entries(g).filter(([k])=>visible.includes(k)).map(([k,v])=>name(k)+' '+fmt(v.mean,3)+' n='+v.included).join(', '))
  }
  return {stamp,example,summary:lines.join('\n')}
}
export function questionBox(api,{stamp,example=false,summary},back){
  const {$,show}=api
  const request=new AbortController()
  const rules='Interpret the supplied Crimson readings only. Label generated examples and distinguish measured and RGB-estimated spectra. Immersion scores are research inferences, never hormone measurements. No paired OXTR assays or autofluorescence reference is supplied. A single moment cannot establish statistical association. State gaps without guessing. No clinical or causal claims. Use concise plain language.'
  const prefix=rules+'\n'+summary+'\nQuestion: '
  const limit=Math.min(900,4000-prefix.length)
  show('Ask Universal One',stamp,
    '<div class="choice"><button id="analyse">Analyse this moment</button><button id="oxtr">OXTR association</button></div>'+
    '<textarea id="question" aria-label="Research question" rows="3" maxlength="'+Math.max(0,limit)+'" placeholder="Ask about this point in the timeline"></textarea>'+
    '<details '+(example?'':'open')+'><summary>Readings to share</summary><pre id="shared"></pre></details>'+
    '<small>Sending shares the displayed summary and your question with Universal One and OpenAI. Leave out identifying details. Images, audio, raw files and session IDs stay on this device.</small>'+
    (example?'':'<label><input type="checkbox" id="share"> I have permission to share these readings for AI analysis.</label>')+
    '<div class="row"><button id="send" class="primary" disabled>Ask Universal One</button><button id="resume">Back to analysis</button></div>'+
    '<small id="evidence">Testing an association with OXTR requires paired reference observations. An RGB spectrum alone cannot establish gene expression.</small>'+
    '<div id="answer" role="status"></div>',false,()=>request.abort())
  $('#shared').textContent=summary
  $('#resume').onclick=back
  const btn=$('#send'),answer=$('#answer'),q=$('#question'),share=$('#share')
  let busy=false
  function allow(){btn.disabled=busy||!q.value.trim()||q.value.length>limit||(!example&&!share.checked)}
  q.oninput=allow
  if(share)share.onchange=allow
  function prefill(text){q.value=text;q.focus();q.select();allow()}
  $('#analyse').onclick=()=>prefill('Please analyse this time marker. Which signals change together, and what remains uncertain?')
  $('#oxtr').onclick=()=>prefill('Can this spectral signature establish a statistical association with OXTR expression in Hyper-Seq or Spectral-Seq? What paired evidence is missing?')
  prefill('Please analyse this time marker.')
  btn.onclick=async()=>{
    allow()
    if(btn.disabled)return
    busy=true;allow();answer.textContent='Analysing this selection…'
    const endpoint=location.hostname==='staging.universalmind.tv'?'https://informatics-universal-one-staging.universalmind.workers.dev':'https://informatics-universal-one.universalmind.workers.dev'
    const timer=setTimeout(()=>request.abort(),90000)
    try{
      const resp=await fetch(endpoint+'/research',{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json'},body:JSON.stringify({question:prefix+q.value.trim(),history:[],context:{area:'vision',title:'Crimson Lab'}}),signal:request.signal})
      const body=await resp.json()
      if(!resp.ok||!body.answer)throw Error()
      answer.textContent=body.answer
      for(const src of body.sources||[]){
        if(!/^https:\/\//.test(src.url))continue
        const a=document.createElement('a')
        a.href=src.url;a.rel='noopener noreferrer';a.target='_blank';a.textContent=(src.label||'')+' '+(src.title||'Research source')
        answer.append(document.createElement('br'),a)
      }
    }catch{answer.textContent='Universal One is unavailable. Your readings remain in this tab.'}
    finally{clearTimeout(timer);busy=false;allow()}
  }
}
