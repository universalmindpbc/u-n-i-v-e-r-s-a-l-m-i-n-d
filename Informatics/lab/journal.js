import {save} from './panels.js'
import {icon} from './icons.js'
const steps=[
  ['Frisson','flag','When does someone feel a chill?',
   'A listener marks the moment. The report gives us a time to investigate. The sensation may begin a little earlier.',
   'Compare 30 seconds before the report, the chill itself and 30 seconds after it. Keep music and cooling separate.'],
  ['Physiological markers','pulse','What changes in the body?',
   'Line up heartbeats, breathing and tiny changes in sweat with the report. Check movement and timing before interpreting a change.',
   'Compare the same person during a chill and a similar passage without a chill. Check tears and startle separately.'],
  ['Spectral fingerprints','wave','Does a pattern repeat on the cheek?',
   'Look for changes in the light reflected by the skin. Track ordinary camera colour, estimated bands and measured spectra separately.',
   'Check if the pattern tells us more than lighting, movement and pulse alone. Test again with different people.'],
  ['Oxytocin pathway inference','layers','Does the pattern relate to oxytocin?',
   'First compare the timing with the Immersion SIX Value score. That score is an indirect clue. A match leaves two questions open.',
   'Study hormone release and OXTR transcription separately. Start with existing data before investing in blood tests or RNA sequencing.']
]
const types=['Plan','Observation','Comparison','Decision','Correction','Limitation']
const fields=[
  ['question','Research question',220],['source','Source and version',360],
  ['method','How we checked',600],['result','What we learned or planned',1000],
  ['limit','What remains uncertain',600],['next','Next step',420]
]
const columns=['id','at','author','stage','type','parent',...fields.map(f=>f[0])]
const fresh=()=>crypto.randomUUID().replaceAll('-','')
const csvCell=v=>'"'+String(v).replace(/^[\s]*[=+@-]/,"'$&").replaceAll('"','""')+'"'
const esc=v=>String(v).replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]))
const fmt=v=>new Date(v).toLocaleString('en-AU',{dateStyle:'medium',timeStyle:'short',timeZone:'Australia/Sydney'})
const guidance='Use group summaries only. Leave out names, personal readings, recordings and private links.'
const idOk=v=>typeof v==='string' && /^[a-f0-9]{32}$/.test(v)
const good=r=>r && idOk(r.id) && (r.parent===''||idOk(r.parent)) && Number.isInteger(r.stage) &&
  r.stage>=1 && r.stage<=4 && types.includes(r.type) && fields.every(([k,,n])=>
    typeof r[k]==='string' && r[k].trim() && r[k].length<=n && !/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(r[k]))
const snapshot=entries=>JSON.stringify({schema:'crimson.log.v1',stages:steps.map(s=>s[0]),timeZone:'UTC',entries},null,2)
const proposal=r=>save('crimson-proposal-'+r.id.slice(0,8)+'.json',JSON.stringify({schema:'crimson.proposal.v1',entry:r},null,2))
const button=(name,text,cls='')=>'<button type="button" data-do="'+name+'" class="'+cls+'">'+text+'</button>'

export function journal({show,$}){
  let stage=1, signed=false, active=true, rows=[], expiry, busy=false, review=null, draftId
  let published=new Set()
  const abort=new AbortController()
  const end=()=>{
    active=false
    abort.abort()
    clearTimeout(expiry)
    window.removeEventListener('crimson-locked',revoke)
    rows=[]; review=null
    $('#rd')?.remove()
    if(location.hash==='#research-log')history.replaceState(history.state,'',location.pathname+location.search)
  }
  function revoke(){
    if(!active)return
    signed=false; rows=[]; review=null; published.clear()
    clearTimeout(expiry)
    render()
    message('The private log is locked.')
  }
  show('Research log','Crimson Lab  /  Four stages','<section id="rd" aria-label="Crimson research log"></section>',true,end)
  const root=$('#rd'),find=s=>root.querySelector(s)
  function message(text){if(active)find('[role=status]').textContent=text}
  function top(){ $('#modal').scrollTop=0 }
  function render(){
    if(!active)return
    const [,,title,body,next]=steps[stage-1], current=rows.filter(r=>r.stage===stage)
    root.innerHTML='<div class="rd-steps" role="group" aria-label="Research stages">'+steps.map(([label,glyph],i)=>
      '<button data-stage="'+(i+1)+'" aria-pressed="'+(stage===i+1)+'"><span>0'+(i+1)+icon(glyph)+'</span>'+label+(i===0?"*":"")+'</button>'
    ).join('')+'</div>'+
    '<div class="rd-public"><small>* Frisson means musical chills, sometimes felt as goosebumps.</small><a target="_blank" rel="noopener" href="/informatics/read/crimson/">Public research journal ↗</a></div>'+
    '<section class="rd-focus"><h3>'+title+'</h3><p>'+body+'</p>'+
    (stage===4?'<dl><dt>Hormone</dt><dd>Was oxytocin released?</dd><dt>Receptor gene</dt><dd>Was the OXTR gene being copied into RNA?</dd></dl>':'')+
    '<div class="rd-next"><strong>Next step</strong><span>'+esc(current[0]?.next||next)+'</span></div></section>'+
    '<div class="rd-actions">'+(signed?
      '<b>Private log</b>'+button('create','New entry','primary')+button('import','Review proposal')+
      '<input hidden type="file" accept=".json,application/json" aria-label="Open proposal">'+button('logout','Sign out','quiet'):
      '<b>Private log</b>'+button('login','Owner sign in','primary')+button('create','Propose an entry'))+'</div>'+
    '<div id="rd-edit"></div><p role="status" aria-live="polite"></p>'+
    (signed?'<div class="rd-history"><div class="rd-actions"><b>Entries</b><select aria-label="Filter entries"><option value="stage">This stage</option><option value="all">All stages</option></select><input type="search" placeholder="Search the log" aria-label="Search the log"></div><div id="rd-list"></div></div>'+
      '<div class="rd-actions"><b>Full log</b>'+button('json','JSON')+button('csv','CSV')+button('text','Text summary')+'</div>':
      '<p class="rd-note">The owner can review the private record. Collaborators can prepare a proposal here and send the downloaded file to the owner for review.</p>')
    if(signed){
      find('.rd-history select').onchange=list
      find('[type=search]').oninput=list
      find('[type=file]').onchange=importProposal
      list()
    }
  }
  function list(){
    const term=find('[type=search]').value.toLowerCase().trim()
    const all=find('.rd-history select').value==='all'
    const selection=rows.filter(r=>(all||stage===r.stage)&&[steps[r.stage-1][0],...Object.values(r)].join(' ').toLowerCase().includes(term))
    find('#rd-list').innerHTML=selection.map((r,i)=>
      '<details'+(!i?' open':'')+'><summary><small>'+esc(steps[r.stage-1][0])+' · '+esc(r.type)+' · '+fmt(r.at)+' Sydney</small><b>'+esc(r.question)+'</b></summary>'+
      '<p>'+esc(r.result)+'</p><dl>'+fields.filter(([k])=>!['question','result'].includes(k)).map(([k,label])=>'<dt>'+label+'</dt><dd>'+esc(r[k])+'</dd>').join('')+
      '</dl><small>'+esc(r.author)+' · '+r.id.slice(0,8)+(r.parent?' · Follows '+r.parent.slice(0,8):'')+'</small><div class="rd-actions">'+button('follow-'+r.id,'Add follow-up')+button('save-'+r.id,'Export entry')+
      (published.has(r.id)?button('withdraw-'+r.id,'Withdraw public summary'):button('publish-'+r.id,'Publish to research journal'))+'</div></details>'
    ).join('')||'<p>No entries in this view.</p>'
  }
  async function request(action,body=''){
    const login=action==='login'||action==='logout'
    const response=await fetch(new URL(login?'research.php':'journal.php',import.meta.url),{
      method:'POST',credentials:'same-origin',redirect:'error',cache:'no-store',
      signal:abort.signal,headers:{'X-Crimson-Log':action,...(login?{'X-Crimson':action}:{})},body
    })
    if(response.status===401){
      if(signed)revoke()
      if(action==='list')return null
      throw Error(action==='login'?'Check your Lab password.':'Session expired. Sign in again.')
    }
    if(!response.ok)throw Error(({409:'This ID is already in use. Check the existing entry.',422:'Check the entry fields.',429:'Wait 15 minutes before trying again.'})[response.status]||'Unable to reach the private log. Check access and try again.')
    return response.json()
  }
  async function load(){
    const result=await request('list')
    if(!active || !result)return
    if(result.schema!=='crimson.log.v1'||!Array.isArray(result.entries)||!result.entries.every(good)||
        !(result.remaining>0))throw Error('Unable to verify the private record.')
    published=new Set(result.published||[])
    signed=true
    rows=result.entries.slice().reverse()
    clearTimeout(expiry)
    expiry=setTimeout(revoke,result.remaining*1000)
    if(rows.length)stage=rows[0].stage
    render()
  }
  async function run(fn){
    if(!active||busy)return
    busy=true
    root.setAttribute('aria-busy','true')
    try{await fn()}catch(e){message(e.message||'Please try again.')}
    finally{busy=false;root.removeAttribute('aria-busy')}
  }
  function login(){
    find('#rd-edit').innerHTML='<form method="post" action="./research.php"><label>Private Lab password<input required type="password" name="secret" maxlength="128" autocomplete="current-password"></label><div class="rd-actions"><button type="submit" class="primary">Sign in</button>'+button('cancel','Cancel')+'</div></form>'
    const form=find('form')
    form.onsubmit=e=>{
      e.preventDefault()
      run(async()=>{
        const password=form.elements.secret.value
        form.elements.secret.value=''
        await request('login',password)
        await load()
        if(!signed)message('Allow session cookies and sign in again.')
      })
    }
    form.elements.secret.focus()
  }
  async function importProposal(e){
    const file=e.target.files[0]
    e.target.value=''
    if(!file)return
    try{
      if(file.size>16384)throw Error()
      const doc=JSON.parse(await file.text())
      if(!active||!signed||busy)return
      if(doc.schema!=='crimson.proposal.v1'||!good(doc.entry)||doc.entry.parent!==''||doc.entry.type==='Correction')throw Error()
      if(rows.some(r=>r.id===doc.entry.id))return message('This proposal is already in the log.')
      stage=doc.entry.stage
      render()
      edit(null,doc.entry)
    }catch{message('Choose one valid Crimson proposal JSON file under 16 KB.')}
  }
  function edit(parent=null,entry=null){
    review=entry
    draftId=entry?.id||fresh()
    const formTitle=entry?'Review proposal':parent?'Follow-up to '+parent.id.slice(0,8):signed?'New entry':'Propose an entry'
    find('#rd-edit').innerHTML='<form><h3>'+formTitle+'</h3><small>'+guidance+'</small>'+
      '<label>Entry type<select name="type">'+types.filter(t=>parent||t!=='Correction').map(t=>'<option>'+t+'</option>').join('')+'</select></label>'+
      fields.map(([key,label,limit])=>'<label>'+label+'<textarea required rows="'+(key==='result'?3:2)+'" name="'+key+'" maxlength="'+limit+'"></textarea></label>').join('')+
      (entry?'<label class="rd-approve"><input type="checkbox" required> I reviewed the source and removed private details.</label>':'')+
      '<div class="rd-actions"><button type="submit" class="primary">'+(signed?'Save to private log':'Download proposal')+'</button>'+button('cancel','Cancel')+'</div></form>'
    const form=find('form')
    if(review)for(const k of ['type',...fields.map(f=>f[0])])form.elements[k].value=review[k]
    if(parent)form.elements.question.value=parent.question
    form.elements.question.focus()
    form.onsubmit=e=>{
      e.preventDefault()
      const r={id:draftId,parent:parent?.id||'',stage,type:form.elements.type.value}
      for(const [k] of fields)r[k]=form.elements[k].value.trim()
      if(!good(r))return message('Please complete every field.')
      if(!signed){
        proposal(r)
        message('Proposal downloaded. Nothing was sent to the Lab.')
        return
      }
      run(async()=>{
        const saved=await request('add',JSON.stringify(r))
        if(!active||!signed)return
        if(!good(saved.entry)||saved.entry.id!==r.id)throw Error('Reopen the log to check the saved entry.')
        rows=[saved.entry,...rows.filter(v=>v.id!==r.id)]
        review=null;render();top();message('Saved to the private log.')
      })
    }
  }
  function publish(row){
    const items=[['question','Public question',220],['progress','What we did or plan to do',1000],['limit','What remains uncertain',600],['next','Next step',420]]
    find('#rd-edit').innerHTML='<form method="dialog"><h3>Review public summary</h3>'+
      '<p>'+esc(steps[row.stage-1][0])+' · '+esc(row.type)+'</p><small>Only the stage, type, publication date and the four fields below appear in the public journal and its downloads. '+guidance+' Use one paragraph per field.</small>'+
      items.map(([key,label,limit])=>'<label>'+label+'<textarea required rows="3" name="'+key+'" maxlength="'+limit+'"></textarea></label>').join('')+
      '<label class="rd-approve"><input name="approved" type="checkbox" required> I reviewed this summary and approve it for public download.</label>'+
      '<div class="rd-actions"><button type="submit" class="primary">Publish public summary</button>'+button('cancel','Cancel')+'</div></form>'
    const form=find('form')
    form.elements.question.focus()
    form.onsubmit=e=>{
      e.preventDefault()
      if(!signed||!form.elements.approved.checked)return
      const data={id:row.id,approved:true}
      for(const [key] of items){
        const text=form.elements[key].value.trim()
        if(!text||/[<>@\\\x00-\x1f\x7f]|^[=+\-]|:\/\/|www\.|\/(?:Users|Volumes|private|home|var|tmp)\/|[0-9a-f]{24,}/i.test(text)){
          form.elements[key].focus()
          return message('Use one paragraph per field. Remove links, contact details, file paths and identifiers.')
        }
        data[key]=text
      }
      run(async()=>{
        await request('publish',JSON.stringify(data))
        if(!active||!signed)return
        published.add(row.id);render();top();message('Public summary added to the journal and downloads.')
      })
    }
  }
  function download(op){
    if(op==='json')save('crimson-log.json',snapshot(rows))
    if(op==='csv')save('crimson-log.csv','\uFEFF'+[columns,...rows.map(r=>columns.map(k=>r[k]))].map(line=>line.map(csvCell).join(',')).join('\r\n'),'text/csv;charset=utf-8')
    if(op==='text')save('crimson-summary.txt','CRIMSON LAB  /  PRIVATE RESEARCH\n\n'+steps.map(([name,,title,,next],i)=>{
      const r=rows.find(item=>item.stage===i+1)
      return (i+1)+'. '+name+'\n'+(r?[r.at+' · '+r.type,r.question,r.source,r.method,r.result,'Limit — '+r.limit,'Next — '+r.next].join('\n'):[title,'Plan — '+next].join('\n'))
    }).join('\n\n'),'text/plain;charset=utf-8')
  }
  root.onclick=e=>{
    const b=e.target.closest('button')
    if(!b||busy)return
    const op=b.dataset.do
    if(!op&&!b.dataset.stage)return
    if(op==='cancel'){review=null;render();return}
    if(find('form')&&op!=='logout'&&!confirm('Leave the form and discard these edits?'))return
    if(b.dataset.stage){stage=Number(b.dataset.stage);render();find('[data-stage="'+stage+'"]').focus();return}
    if(op==='login')login()
    if(op==='logout')run(async()=>{
      await request('logout')
      if('BroadcastChannel' in window){const channel=new BroadcastChannel('crimson-access');channel.postMessage('lock');channel.close()}
      revoke()
    })
    if(signed&&(op.startsWith('publish-')||op.startsWith('withdraw-'))){
      const row=rows.find(r=>r.id===op.split('-')[1])
      if(!row)return
      if(op.startsWith('publish-')){
        stage=row.stage;render();publish(row)
      }else if(confirm('Remove this summary from the public journal and all current downloads? The private record stays intact.')){
        run(async()=>{
          await request('withdraw',JSON.stringify({id:row.id,approved:true}))
          if(!active||!signed)return
          published.delete(row.id);render();message('Public summary withdrawn. Previous downloads remain with their recipients.')
        })
      }
      return
    }
    if(op==='create')edit()
    if(op==='import')find('[type=file]').click()
    if(['json','csv','text'].includes(op))download(op)
    if(op.startsWith('follow-')||op.startsWith('save-')){
      const row=rows.find(r=>r.id===op.split('-')[1])
      if(!row)return
      if(op.startsWith('save-'))save('crimson-entry-'+row.id.slice(0,8)+'.json',snapshot([row]))
      else{stage=row.stage;render();edit(row)}
    }
  }
  window.addEventListener('crimson-locked',revoke)
  render()
  run(load)
}
