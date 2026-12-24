'use strict';
(() => {
  const edits = new Set(['update_opportunity', 'save_grant', 'propose_evidence']);
  const fields = {owner:'Lead', action:'Next action', date:'Due date', stage:'Stage', done:'Completed',
    amount:'Proposed USD', include:'Include in plan', committed:'Committed USD', received:'Received USD',
    via:'Introduction via', shows:'Shows per year', phaseAmounts:'Phase allocations · committed / received USD',
    held:'On hold', bucket:'Funding source', instrument:'Terms', url:'Source', link:'Evidence link'};
  function review(title, call) {
    const d = document.createElement('dialog');
    d.className = 'grantEditor matrixReview';
    d.setAttribute('aria-labelledby','matrix-change-title');
    d.innerHTML = '<form method="dialog" class="grantForm"><p class="kicker full">Review before saving</p>'+
      '<h2 id="matrix-change-title" class="full"></h2><div class="rail full"><button class="actionLink" value="cancel" autofocus>Cancel</button>'+
      '<button class="solid" value="save">Save change</button></div></form>';
    d.querySelector('h2').textContent = title;
    const form = d.firstChild;
    const args = call.arguments;
    for (const [key, val] of Object.entries(args.patch || args)) {
      const row = document.createElement('p'), label = document.createElement('small');
      row.className = 'full';
      label.textContent = (key==='amount' && call.name==='save_grant' ? 'Award' : fields[key]) || key[0].toUpperCase()+key.slice(1);
      let value = val;
      if (key==='stage' && Number.isInteger(val)) value = ['Research','Introduction','Meeting','Proposal'][val];
      if (key==='phaseAmounts') value = val.map(([c,r],i)=>(i===4?'Vision':'Phase '+i)+' · '+c+' / '+r).join('   ');
      if (typeof val==='boolean') value = val?'Yes':'No';
      if (key==='finding') value = Object.entries(val).map(([k,v])=>k+' · '+v).join(' / ');
      row.append(label,document.createElement('br'),String(value===''?'Clear field':value));
      form.insertBefore(row, form.lastChild);
    }
    document.querySelector('#um-matrix-studio').append(d);
    return new Promise(resolve=>{
      d.onclose=()=>{ d.remove(); resolve(d.returnValue==='save'); };
      d.showModal();
    });
  }
  window.matrixAssistant = async (question,token,afterSave) => {
    const results=[];
    let id=0;
    const post=async (route,data)=>{
      const r=await fetch('matrix/assistant.php'+route,{method:'POST',cache:'no-store',
        headers:{'Content-Type':'application/json','X-Matrix-Token':token},body:JSON.stringify(data)});
      if (r.status===403) throw Error('Sign in to Matrix again.');
      const body=await r.json();
      if(!r.ok||body.error) throw Error(body.message||'Check Matrix before trying again.');
      return body;
    };
    const rpc=async (method,params)=>{
      const {result}=await post('?rpc',{id:++id,jsonrpc:'2.0',method,params});
      if (result.isError) throw Error(result.content[0].text);
      return result.structuredContent;
    };
    const reply=answer=>({answer,local:true,sources:[]});
    for (let step=0;step<6;step++) {
      const {answer,call}=await post('',{question,results});
      if(!call)return reply(answer);
      const {name,arguments:args}=call;
      if (edits.has(name)) {
        let title='Submit research evidence for review';
        if (name==='update_opportunity'||(name==='save_grant'&&args.id)) {
          const matches=results.flatMap(r=>r.name==='fetch'&&name==='update_opportunity'?[r.data]:
            r.name==='list_grants'&&name==='save_grant'?r.data.results:[]);
          const current=matches.find(x=>x.id===args.id&&x.revision===args.revision);
          if(!current)return reply('I need the current record before making that change. Please confirm the full name.');
          title=current.title+' · '+args.id;
        } else if (name==='save_grant') title='Add grant';
        if (!await review(title,call))return reply('Cancelled. No changes made.');
        const saved=await rpc('tools/call',call);
        afterSave(name,saved);
        return reply(name==='propose_evidence'?'Evidence submitted for review.':'Saved · '+(saved.title||saved.saved.title)+'.');
      }
      if(!['search','fetch','priorities','funding_plan','list_grants','research_gates'].includes(name))throw Error('Unknown Matrix tool.');
      const data=await rpc('tools/call',call);
      if (data.results?.length>20) return reply('More than 20 records match. Please narrow the search by name or funding source.');
      results.push({name,data});
      if(JSON.stringify(results).length>18000)return reply('Please narrow the question to one record or research phase.');
    }
    return reply('Please ask about one record at a time. No changes made.');
  };
})();
