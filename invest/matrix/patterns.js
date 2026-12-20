'use strict';
// Matrix is already invitation and password gated. Compute from the displayed
// roster in memory only. Never put contacts or the derived sets in AI history.
(() => {
  const groups = (rows, get) => {
    const byKey = new Map();
    for (const row of rows) {
      for (const key of new Set(get(row).filter(Boolean))) {
        if (!byKey.has(key)) byKey.set(key, []);
        byKey.get(key).push(row);
      }
    }
    return [...byKey].sort((a,b)=>b[1].length-a[1].length || a[0].localeCompare(b[0]));
  };
  function segments(rows,today,stages) {
    const active=rows.filter(r=>!r.stop&&!r.held);
    const due=active.filter(r=>!r.done&&r.date&&r.date<=today);
    const unassigned=active.filter(r=>r.owner==='Unassigned');
    const missing=active.filter(r=>!r.action?.trim()||r.done);
    const routes=groups(active,r=>[
      ...r.addresses.filter(a=>!a[2]).map(a=>a[0]),
      ...r.sources.filter(s=>!s.stop).map(s=>s.email)
    ].map(email=>email?.trim().toLowerCase())).filter(([,members])=>members.length>1);
    const shares=[...new Set(routes.flatMap(([,members])=>members))];
    const pairs=groups(active,r=>[(r.sector||'Other')+' · '+stages[r.stage]]);
    return {all:rows,active,due,unassigned,missing,routes,shares,pairs,
      byOwner:groups(active,r=>[r.owner]),byStage:groups(active,r=>[stages[r.stage]]),
      bySector:groups(active,r=>[r.sector||'Other'])};
  }
  function answer(question,s){
    const text=question.toLowerCase();
    if(!/\b(patterns?|matrix|pipeline|unassigned|overdue|due|prospects?|crm|leads?|next actions?|contact routes?|shared addresses|shared emails?|shared connections?|on hold|follow[ -]?ups?|shared (?:contacts?|routes?|inboxes)|owners?|sectors?|stages?)\b/.test(text))return null;
    if(/\b(email|address|phone|send|delete|edit|invite|export|update|assign|remove|message)\b/.test(text))return 'Patterns is read-only. Open an authorised profile in Matrix to review individual contact details or make changes.';
    const list=groups=>groups.slice(0,4).map(([key,items])=>key+' ('+items.length+')').join(', ')||'None';
    const scope=s.all.length+' records in the current selection. '+s.active.length+' remain after excluding holds and contact stops.';
    if(!s.active.length)return scope;
    const pieces=[];
    if(/shared|connection|overlap|network/.test(text))pieces.push(s.shares.length+' profiles share '+s.routes.length+' contact routes. A shared inbox alone does not confirm an introduction.');
    if(/due|follow[ -]?up/.test(text))pieces.push(s.due.length+' open follow-ups are due today or overdue.');
    if(/next action/.test(text))pieces.push(s.missing.length+' have no open next action.');
    if(/owner|unassigned|assigned|leads?/.test(text))pieces.push('By owner — '+list(s.byOwner)+'.');
    if(/stage/.test(text))pieces.push('By stage — '+list(s.byStage)+'.');
    if(/sector/.test(text))pieces.push('By sector — '+list(s.bySector)+'.');
    if(!pieces.length)pieces.push('Largest sector and stage groups — '+list(s.pairs)+'.',s.due.length+' follow-ups are due, '+s.unassigned.length+' have no lead and '+s.shares.length+' share a contact route.');
    return [scope,...pieces,'Open Patterns to inspect the underlying profiles.'].join(' ');
  }
  window.MatrixPatterns={segments,answer};
})();
