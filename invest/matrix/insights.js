'use strict';
(() => {
  const measures = {
    prototype:"Did the Universal Light prototype work as intended?",
    validation:"Did the study meet its validation criteria?",
    stress:"Did the intervention reduce stress?",
    connection:"Did participants feel more connected?",
    repeatability:"Did the effect repeat at a larger scale?",
    vision:"Did the inference meet its accuracy and reliability targets?"
  };
  const phases=[["prototype"],["validation","stress","connection"],["stress","connection"],["repeatability","stress","connection"],["vision"]];
  const labels={success:"Success",mixed:"Mixed or inconclusive",failure:"Failure",unknown:"Unassessed",offline:"Unavailable"};
  function performance(records,phase){
    const relevant=(records||[]).filter(r=>Number(r.phase)===phase&&r.assessed&&["success","mixed","failure"].includes(r.outcome));
    const measuresForPhase=phases[phase].map(key=>{
      const row=relevant.find(r=>r.metric===key);
      return {key,question:measures[key],row,status:row?.outcome||(Array.isArray(records)?"unknown":"offline")};
    });
    // The validation and replication gates answer their own questions. Efficacy needs both endpoints.
    let status=measuresForPhase[0].status;
    if(phase===2&&Array.isArray(records)){
      const [a,b]=measuresForPhase;
      status=!a.row||!b.row||a.row.link!==b.row.link||a.row.revision!==b.row.revision?"unknown":a.status===b.status?a.status:"mixed";
    }
    return {status,measures:measuresForPhase};
  }
  function connections(roster,origin,eligible){
    const result=[];
    if(!eligible(origin))return result;
    const addresses=r=>new Set([...r.addresses.filter(a=>!a[2]).map(a=>a[0]),...r.sources.filter(c=>!c.stop).map(c=>c.email)].filter(Boolean).map(s=>s.trim().toLowerCase()).filter(Boolean));
    const inboxes=addresses(origin);
    const affiliation=(a,b)=>a.brief.connections?.[b.key]||a.brief.connections?.[b.raw];
    if(["Jo","Ben"].includes(origin.via))result.push({name:origin.via,links:[{type:"Routes",text:origin.relationship}]});
    for(const other of roster){
      if(other===origin||!eligible(other))continue;
      const links=[];
      if(origin.via===other.key)links.push({type:"Routes",text:"Via · "+origin.relationship});
      if(other.via===origin.key)links.push({type:"Routes",text:"Onward · "+other.relationship});
      const note=affiliation(origin,other)||affiliation(other,origin);
      if(note)links.push({type:"Affiliations",text:note});
      if([...addresses(other)].some(a=>inboxes.has(a)))links.push({type:"Shared inboxes",text:"Shared inbox · check introduction"});
      if(links.length)result.push({id:other.key,name:other.raw,links});
    }
    const types=["Routes","Affiliations","Shared inboxes"];
    return result.sort((a,b)=>types.indexOf(a.links[0].type)-types.indexOf(b.links[0].type)||a.name.localeCompare(b.name));
  }
  function capital(roster,targets){
    const stages=targets.map((target,index)=>({index,target,committed:0,received:0}));
    let unassigned=0;
    for(const r of roster){
      unassigned+=r.committed||0;
      for(const stage of stages){
        const [commit,cash]=r.phaseAmounts?.[stage.index]||[0,0];
        stage.committed+=commit;stage.received+=cash;unassigned-=commit;
      }
    }
    for(const stage of stages){
      stage.gap=Math.max(0,stage.target-stage.committed);
      stage.paid=stage.received>=stage.target;
      stage.covered=stage.gap===0;
    }
    // A funding focus is a planning aid. Optional work and scientific decisions are independent.
    const core=stages.slice(0,4);
    const focus=core.find(s=>!s.paid)||core.at(-1);
    return {stages,focus,unassigned};
  }


  const api={capital,performance,measures,phases,labels,connections};
  if(typeof module!=="undefined")module.exports=api;
  else window.MatrixInsights=api;
})();
