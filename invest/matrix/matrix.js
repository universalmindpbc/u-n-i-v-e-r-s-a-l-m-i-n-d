'use strict';
  (() => {
    const root = document.getElementById("um-matrix-studio");
    const $ = selector => root.querySelector(selector);
    const work=$(".work"), studio=$(".studio");
    const labels=["All","Government","Impact","Capital","Artists"];
    const screens=["Pipeline","Network","Directory","Plan","Broadcast","Task Force","Patterns"];
    const stages=["Research","Introduction","Meeting","Proposal"];
    const icons = {
      back:'<path d="M20 12H4m6-6-6 6 6 6"/>',
      up:'<path d="M5 19 19 5M5 5h14v14"/>',
      next:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
      zen:'<path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/><circle cx="12" cy="12" r="2"/>',
      close:'<path d="M5 5 19 19M19 5 5 19"/>',
      mail:'<rect x="2" y="4.5" width="20" height="15" rx="2"/><path d="m2.8 6 9.2 7L21.2 6"/>',
      search:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
      grid:'<g fill="currentColor" stroke="none">'+Array.from({length:9},(_,i)=>'<circle cx="'+(5+i%3*7)+'" cy="'+(5+Math.floor(i/3)*7)+'" r="1.6"/>').join("")+'</g>',
      pause:'<path d="M8 5v14m8-14v14"/>',
      play:'<path d="M6 4v16l13-8z"/>',
      link:'<path d="M8 15 16 7M8 9l-2 2a5 5 0 0 0 7 7l2-2m1-3 2-2a5 5 0 0 0-7-7L9 6"/>'
    };
    const icon=(name,size=16)=>'<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[name]+'</svg>';
    const draw=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join("");
    const participant=i=>'<span class="person">'+mark(i)+'<span>'+roster[i].name+'</span></span>';
    const button=(act,title,cls="",attrs="")=>'<button type="button" class="cursor-interaction '+cls+'" data-go="'+act+'" '+attrs+'>'+title+'</button>';
    const pressed=on=>'aria-pressed="'+on+'"';
    const fmt=value=>'$'+value.toLocaleString("en-US");
    const detail=(label,value)=>'<div class="keyrow"><dt>'+label+'</dt><dd>'+value+'</dd></div>';
    const safe=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
    const settings={accent:"#c2a5ff",spacing:54,motion:true,art:"Wave"};

    const flower="assets/entry-flower.png";
    const roster=[], state={screen:0,profile:false,id:0,group:0,zen:false,search:"",branch:0,page:0,focus:0,actions:false,circle:-1};
    const sectors={music:"Music & culture",technology:"Technology",philanthropy:"Philanthropy",research:"Scientific research",capital:"Strategic capital",defence:"Defence"};
    const names=["Unassigned","Jo","Ben"];
    const roles=["Research sponsorship","Performance","Investment"];
    let token="",busy=false;
    const normal=v=>v.normalize("NFD").replace(/\p{Diacritic}/gu,"").toLowerCase().replace(/[^\p{Letter}\p{Number}]/gu,"");
    const mark=(i,size=26)=>{
      const r=roster[i];
      if(r.brand)return '<img class="stake-logo" alt="" width="'+size+'" height="'+size+'" src="experience-art.php?view=participation&amp;id='+encodeURIComponent(r.key)+'">';
      return '<img class="artist-mark" src="assets/entry-flower.png" alt="" width="'+size+'" height="'+size+'">';
    };
    function load({items,artists,edits,csrf,research={}}){
      // Look up research independently of the editable workflow. Do not export it to Broadcast.
      const evidence=new Map(Object.entries(research.artists||{}).map(([name,value])=>[normal(name),value]));
      const addrKeys=new Map();
      for(const addresses of [...artists.map(a=>a.addresses.map(r=>r[0])),...Object.values(research.organisations||{}).map(org=>org.contacts.map(c=>c.email))]){
        for(const email of new Set(addresses.filter(Boolean).map(e=>e.toLowerCase())))addrKeys.set(email,(addrKeys.get(email)||0)+1);
      }
      const suppressed=new Set(artists.flatMap(a=>a.addresses.filter(row=>a.stop||row[2]).map(row=>row[0].toLowerCase())));
      token=csrf;
      const contacts=new Map(artists.map(a=>[normal(a.name),a]));
      function add(d,a){
        const key=d?.id||'rm-'+a.key, raw=d?.short||a.name;
        const intel=(a?evidence.get(normal(a.name)):research.organisations?.[key])||{};
        const sources=(intel.contacts||[]).map(c=>({...c,stop:a?.stop||suppressed.has(c.email.toLowerCase())}));
        const sourced=new Set(sources.map(c=>c.email.toLowerCase()));
        const addresses=(a?.addresses||[]).filter(([address])=>!sourced.has(address.toLowerCase()));
        const team=a?.roles||[], contact=team[0]||sources[0]?.name||addresses[0]?.[0]||"To confirm";
        const r={key,raw,intel,sources,checked:research.checked,brand:d?.brand,group:d?labels.indexOf(d.category):4,role:a?"Artist":d.category,
          name:safe(raw),sector:sectors[d?.sector||"music"],org:safe(d?.name||raw),artist:!!a,addresses:addresses.map(([email,role,stop])=>[email,role,stop||suppressed.has(email.toLowerCase()),addrKeys.get(email.toLowerCase())]),team,stop:!!a?.stop,
          contact:safe(contact.replace(/^(Live|Management) · /,"")),who:a?"Re-Model":"Universal Mind",
          route:safe(d?.route||"Participation to explore"),alignment:safe(d?.alignment||"Music & culture"),
          terms:normal([raw,d?.name,d?.alignment,d?.category,d?.route,a?.name,...team,...addresses.flat(),...sources.flatMap(c=>[c.name,c.email,c.role]),...(intel.facts||[]).flatMap(f=>[f.label,f.value])].join(" ")),
          stage:0,amount:0,action:"",owner:"Unassigned",date:"",done:false,include:false,held:false,revision:0,...edits[key]};
        roster.push(r);
      }
      for(const d of items){
        const id=normal(d.short),a=contacts.get(id);
        add(d,a);
        contacts.delete(id);
      }
      for(const a of contacts.values())add(null,a);
      if(!roster.length)throw Error("Empty register");
    }
    function matchesGroup(d,i){return !i||d.group===i||(i===4&&d.artist)}
    function ids(){
      const term=normal(state.search);
      return roster.map((_,i)=>i).filter(i=>{
        const r=roster[i];
        return matchesGroup(r,state.group)&&(!term||r.terms.includes(term)||normal(r.sector+r.owner+stages[r.stage]).includes(term));
      });
    }
    const query=()=>state.search, groups=()=>state.group;
    const due=r=>r.done?"Done":r.date?new Intl.DateTimeFormat("en-AU",{day:"numeric",month:"short"}).format(new Date(r.date+"T12:00:00")):"—";
    const amount=r=>r.amount?"US"+fmt(r.amount):"Unpriced";
    const nextStep=r=>'<div><p class="kicker">Next action &nbsp; / &nbsp; '+r.owner+'</p><p class="next">'+(r.stop?"Do not contact":safe(r.action)||(r.artist?"Review representation and remit.":"Review strategic fit."))+'</p></div>';
    function source(url,title="Source"){
      if(!/^https:\/\//i.test(url))return "";
      return '<a class="evidenceLink" href="'+safe(url)+'" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">'+safe(title)+' '+icon("up",12)+'</a>';
    }
    function routeCard(c){
      return '<article class="researchRow"><div class="researchTop"><h4>'+safe(c.name)+'</h4>'+source(c.url,c.email?"Source":"View route")+'</div>'+
        '<p class="researchMeta">'+safe(c.role)+'</p>'+
        (c.email?'<p class="publishedMail" dir="ltr">'+safe(c.email)+'</p>':"")+
        (c.stop?'<p class="warning">Do not email</p>':"")+
        (c.shared>1?'<p class="researchMeta">Shared inbox · '+c.shared+' profiles</p>':"")+
        '<p class="researchNote">'+safe(c.note)+'</p>'+(c.evidence?source(c.evidence,"Representation history"):"")+'</article>';
    }
    function evidenceCard(f){
      return '<article class="researchRow"><div class="researchTop"><p class="researchMeta">'+safe(f.label)+'</p>'+source(f.url,f.confidence)+'</div>'+
        '<h4>'+safe(f.value)+'</h4><p class="researchNote">'+safe(f.note)+'</p></article>';
    }
    const feeRange=(intel,qty=1)=>{
      const code=intel.currency||"USD",symbol=({GBP:"£",USD:"US$",EUR:"€"})[code];
      return intel.fee.map(value=>symbol+(value*qty).toLocaleString("en-US")).join(" – ")+(intel.open?"+":"");
    };
    function booking(intel){
      const available=!!intel.fee;
      const note=available?(intel.feeNote||"Third-party event estimate. Confirm format, territory, production and travel costs with the agent."):"No reliable performance range found. Request a current quote.";
      const perShow=evidenceCard({label:intel.feeType||"Per show · Booking estimate",value:available?feeRange(intel):"Quote required",
        confidence:intel.feeSource||"Booking guide",url:intel.feeURL||"",note});
      return perShow+'<article class="researchRow scenario"><p class="researchMeta">Annual gross bookings · Scenario</p>'+
        (available?"":'<label>Your fee assumption · US$<input type="number" min="1" max="100000000" step="1" inputmode="numeric" placeholder="Per show" data-fee></label>')+
        '<label>Shows per year<input type="number" min="1" max="366" step="1" inputmode="numeric" placeholder="Enter count" data-shows></label>'+
        '<output data-forecast aria-live="polite">Enter a show count to model annual gross.</output>'+
        '<p class="researchNote">Fee × shows per year, before costs and splits. Personal earnings and investment capacity remain unknown.</p>'+'</article>';
    }
    function financialDetails(r){
      return '<section class="infoBlock financial" id="profile-finance" tabindex="-1"><h3 class="kicker">Financial intelligence</h3>'+
        '<p class="researchMeta">'+(r.checked?'Reviewed '+safe(r.checked)+' · ':'')+'Separate from proposed funding</p>'+
        (r.artist?booking(r.intel):"")+(r.intel.facts||[]).map(evidenceCard).join("")+
        (r.intel.note?'<p class="researchNote guidance">'+safe(r.intel.note)+'</p>':"")+'</section>';
    }
    function contactDetails(r){
      const credits=r.team.map(t=>'<p class="lede">'+safe(t)+'</p>').join("");
      const list=r.addresses.map(([address,role,stop,shared])=>'<div class="address"><span class="compact">'+(stop||r.stop?'Do not email':safe(role)+' · Verify first'+(shared>1?' · Shared across profiles':''))+'</span><span>'+safe(address)+'</span></div>').join("");
      return '<section class="infoBlock" id="profile-contacts" tabindex="-1"><h3 class="kicker">Contacts &nbsp; / &nbsp; '+(r.sources.length?'Published routes':r.who)+'</h3><h2 class="minor">'+r.org+'</h2>'+
        (r.stop?'<p class="warning">Do not contact</p>':"") +
        (r.sources.length?'<p class="researchMeta">Sources checked '+safe(r.checked)+' · Delivery untested</p>'+r.sources.map(routeCard).join(""):"")+
        (credits||list?'<h3 class="kicker imported">Re-Model · Imported</h3>'+credits+list:"")+(!list&&!r.sources.some(c=>c.email)?'<p class="lede">No email address on file.</p>':"")+
        '<div class="trail">'+(!r.stop?button("compose",icon("mail")+" Preview email","solid"):"")+button("task","Next actions "+icon("up"),"thin")+'</div></section>';
    }
    const options=(arr,chosen)=>arr.map((v,i)=>'<option '+(chosen===v?'selected':'')+'>'+v+'</option>').join("");
    function profile(){
      const i=state.id,r=roster[i];
      const segment=r.artist?'<div class="filters roles">'+roles.map((role,n)=>button("role-"+n,role,"",pressed(state.focus===n))).join("")+'</div>':"";
      const intro='<div class="rail fbar">'+button("return",icon("back")+" "+screens[state.screen],"thin")+'<span class="kicker">'+labels[r.group]+' &nbsp; / &nbsp; '+r.sector+'</span></div>'+
        '<div class="proTitle">'+mark(i,56)+'<div><h2 class="sectionTitle">'+r.name+'</h2><p class="lede">'+r.alignment+'</p></div></div>';
      const context=state.focus===1?"Performance fees are separate from research funding.":state.focus===2?"Investment interest is unconfirmed.":"Proposed study and PhD · Interest unconfirmed.";
      const jumps='<nav class="profileJumps" aria-label="Profile sections"><a href="#profile-finance">Financial intelligence ↓</a><a href="#profile-contacts">Contacts ↓</a></nav>';
      return intro+jumps+segment+'<div class="detailGrid"><div><section class="infoBlock"><h3 class="kicker">Funding opportunity</h3><h2 class="minor">'+(r.artist?roles[state.focus]:r.route)+'</h2>'+
        '<p class="lede">'+context+'</p>'+(state.focus===0?
        '<form class="editor"><label>Stage<select name="stage">'+options(stages,stages[r.stage])+'</select></label><label>Lead<select name="owner">'+options(names,r.owner)+'</select></label>'+
        '<label>Proposed USD<input type="number" min="0" max="100000000" name="amount" value="'+(r.amount||"")+'" placeholder="Unpriced"></label><label>Due date<input type="date" name="date" value="'+safe(r.date)+'"></label>'+
        '<label class="full">Next action<input maxlength="150" name="action" value="'+safe(r.action)+'" placeholder="Add a next action"></label><button type="submit" class="solid">Save changes</button></form>':"")+
        '</section>'+financialDetails(r)+'</div>'+contactDetails(r)+'</div>';
    }
    function plan(){
      const target=555000,total=roster.reduce((sum,r)=>sum+(r.include?r.amount:0),0);
      const list=roster.map((r,i)=>r.amount?'<label class="planline"><input type="checkbox" class="box" data-field="include" data-index="'+i+'" '+(r.include?'checked':'')+'>'+participant(i)+'<span>'+fmt(r.amount)+'</span></label>':"").join("");
      return '<div class="rail section"><div><h2 class="sectionTitle">Funding plan.</h2><p class="lede">Three-phase study and proposed PhD</p></div><span class="kicker">Scenario &nbsp; / &nbsp; USD</span></div>'+
        '<dl class="chartRow"><div><dt>Overall target</dt><dd>'+fmt(target)+'</dd></div><div><dt>Selected opportunities</dt><dd class="violet">'+fmt(total)+'</dd></div><div><dt>Remaining in scenario</dt><dd>'+fmt(Math.max(0,target-total))+'</dd></div></dl>'+
        '<div class="detailGrid"><section><h3 class="kicker">Include in scenario</h3>'+(list||'<p class="next">Set a proposed amount in a participant profile to model its contribution.</p>'+button("screen-2","Open directory "+icon("next"),"actionLink"))+
        '</section><section><h3 class="kicker">Share of target</h3><h2 class="sectionTitle">'+(total/target*100).toFixed(1)+'%</h2><div class="track"><span data-percent="'+Math.min(100,total/target*100)+'"></span></div><dl>'+
        labels.slice(1).map((l,j)=>detail(l,fmt(roster.reduce((sum,r)=>sum+(r.group===j+1&&r.include?r.amount:0),0)))).join("")+'</dl></section></div>';
    }
    function mail(){
      const i=state.id,r=roster[i];
      return '<div class="rail section"><div><h2 class="sectionTitle">Broadcast.</h2><p class="lede">Universal Mind · Research funding</p></div><span class="kicker">Draft preview &nbsp; / &nbsp; Sending off</span></div>'+
        '<div class="mailSplit"><section class="mailList">'+roster.map((d,n)=>button("pick-"+n,mark(n,23)+'<span>'+d.name+'<small>'+(d.stop?'Do not contact':d.held?'On hold':d.who)+'</small></span>',"mailItem",pressed(i===n))).join("")+'</section>'+
        '<section aria-live="polite"><div class="mailhead"><span>To</span><span>'+r.name+'</span></div>'+
        (r.stop?'<p class="next">Do not contact. Drafts are disabled.</p>':
        '<div class="mailhead"><span>Subject</span><span>Universal Mind / Research partnership</span></div>'+
        '<div class="message"><p>Hello,</p><p>I’m writing on behalf of Universal Mind about a proposed three-phase study into music and mental health.</p><p>Is there someone on your team I can speak with about supporting the research?</p><p>Warm regards,<br>Jo<br>Re-Model</p></div>'+
        '<div class="rail"><span class="subtle">'+(r.held?"On hold":"Draft")+'</span>'+button("hold",r.held?"Return to drafts":"Hold draft","thin")+'</div>')+'</section></div>';
    }
    function filterBar(){
      const category=labels.map((label,i)=>button("cat-"+i,label+'<small>'+roster.filter(d=>matchesGroup(d,i)).length+'</small>',"",pressed(i===groups()))).join("");
      return '<div class="rail fbar "><div class="filters" role="group" aria-label="Participation">'+category+'</div><label class="finder">'+icon("search",15)+'<input autocomplete="off" maxlength="180" aria-label="Search participants or contacts" type="search" placeholder="Search names or email" data-type="search" value="'+safe(query())+'"></label></div>';
    }
    const noResults=()=>'<div class="empty">No matches. '+button("reset","Clear filters","actionLink")+'</div>';
    function pipeline(){
      const matches=ids();
      if(!matches.length)return noResults();
      if(!matches.includes(state.id))state.id=matches[0];
      const r=roster[state.id],i=state.id;
      let rows=matches.map(n=>{
        const d=roster[n];
        return button("pick-"+n,participant(n)+'<span>'+stages[d.stage]+'</span><span>'+(due(d))+'</span>',"line",pressed(n===i));
      }).join("");
      const pager=state.zen?'<div class="pager">'+button("prev",icon("back"),"",'aria-label="Previous participant"')+'<span class="compact">'+(matches.indexOf(i)+1)+' / '+matches.length+'</span>'+button("next",icon("next"),"",'aria-label="Next participant"')+'</div>':"";
      return '<div class="split">'+(state.zen?"":'<div class="list"><div class="line tHead"><span>Participant</span><span>Stage</span><span>Due</span></div>'+rows+'</div>')+
        '<article class="side" aria-live="polite"><div class="rail"><p class="kicker"><span class="violet">'+labels[r.group]+'</span> &nbsp; / &nbsp; '+r.sector+'</p>'+pager+'</div>'+
        '<h2>'+r.name+'</h2><p class="lede">'+r.contact+' · '+r.who+'</p>'+
        '<dl class="facts"><div><dt>Participation</dt><dd>'+r.route+'</dd></div><div><dt>Proposed amount</dt><dd>'+amount(r)+'</dd></div></dl>'+
        nextStep(r,i)+'<div class="trail">'+button("profile-"+i,"View profile "+icon("up",15),"solid")+(r.stop?"":button("compose",icon("mail",17)+" Preview email","thin"))+'</div></article></div>';
    }
    function directory(){
      if(!ids().length)return noResults();
      return '<div class="list directory"><div class="allrow tHead"><span>Participant</span><span>Contact</span><span>Participation</span><span></span></div>'+
        ids().map(i=>{
          const r=roster[i];
          const summary='<span>'+r.contact+'<small>'+r.who+'</small></span><span>'+labels[r.group]+'<small>'+r.route+(r.artist?' · Performance':'')+'</small></span>';
          return button("profile-"+i,participant(i)+summary+icon("up",15),"allrow");
        }).join("")+'</div>';
    }

    // Proposed circles only. No appointments are implied by an activity owner.
    const circles=[
      ["Research","Protocol design and scientific review"],
      ["Clinical study","Study coordination and participant care"],
      ["Fundraising","Grants, investment and sponsorship"],
      ["Partnerships","Artist and institutional relationships"],
      ["Technology","Platform and measurement development"],
      ["Governance","Oversight and accountability"]
    ];
    function holacracy(){
      const nodes=circles.map(([title],i)=>{
        const a=Math.PI/3*i-Math.PI/2;
        const x=200+121*Math.cos(a),y=200+121*Math.sin(a);
        return '<g transform="translate('+x+' '+y+')" class="'+(i===state.circle?'selected':'')+'">'+
        '<circle r="65" class="rim"/><circle r="52" stroke-dasharray="1 5" stroke-opacity=".6"/></g>';
      }).join("");
      const tabs=circles.map(([title],i)=>button("circle-"+i,'<span>'+title+'</span><small>Unassigned</small>',"circle",pressed(i===state.circle))).join("");
      const active=circles[state.circle];
      return '<div class="halo"><div class="wheel"><svg viewBox="0 0 400 400" aria-hidden="true" fill="none" stroke="currentColor" stroke-width=".9">'+
        '<circle cx="200" cy="200" r="198" stroke-opacity=".32"/><circle cx="200" cy="200" r="192" stroke-dasharray="1 6"/>'+
        '<circle cx="200" cy="200" r="121" stroke-opacity=".36"/>'+nodes+'<circle cx="200" cy="200" r="50"/>'+
        '<circle class="orbit" cx="200" cy="200" r="192" stroke-dasharray="32 1175" stroke-width="2"/></svg><img alt="Universal Mind" src="'+flower+'">'+tabs+'</div></div>'+
        '<p class="teamnote subtle" aria-live="polite">'+(active?active[0]+' · '+active[1]:"Select a circle to explore its proposed remit.")+'</p>';
    }
    function tasks(){
      const head='<div class="rail section"><div><h2 class="sectionTitle">Task Force.</h2><p class="lede">'+(state.actions?"Fundraising follow-up":"Prospective team · Illustrative roles")+'</p></div>'+
       '<div class="filters">'+button("team","Holacracy","",pressed(!state.actions))+button("actions","Next actions","",pressed(state.actions))+'</div></div>';
      if(!state.actions)return head+holacracy();
      const tasks=roster.map((r,i)=>r.action?'<div class="task"><input type="checkbox" data-index="'+i+'" data-field="done" aria-label="Complete task for '+r.name+'" class="box" '+(r.done?'checked':'')+'>'+
        button("profile-"+i,'<span class="'+(r.done?'complete':'')+'">'+safe(r.action)+'<span class="compact">'+r.name+'</span></span>')+'<span>'+r.owner+'</span><span>'+due(r)+'</span>'+button("profile-"+i,icon("up"),"thin",'aria-label="Open profile"')+'</div>':"").join("");
      return head+(tasks||'<p class="next">No actions assigned yet.</p><p class="lede">Open a profile to add a next action, lead and due date.</p>'+button("screen-2","Open directory "+icon("next"),"actionLink"));
    }
    const reduce=window.matchMedia("(prefers-reduced-motion: reduce)");
    let stopped=false;
    function network(){
      const active=state.branch;
      const narrow=root.clientWidth<530;
      const centre=[50,53], branches=[null,[50,24],[narrow?19:25,55],[narrow?81:75,55]];
      const leaves=narrow?[[15,32],[17,84],[85,32],[22,9],[83,84],[78,9]]:[[11,27],[16,83],[89,27],[29,8],[84,83],[71,8]];
      let lines="",nodes="";
      const loc=(p,alpha=1)=>'data-x="'+p[0]+'" data-y="'+p[1]+'" data-alpha="'+alpha+'"';
      const list=roster.map((r,i)=>i).filter(i=>matchesGroup(roster[i],active));
      const pages=Math.ceil(list.length/6);
      const page=list.slice(state.page*6,state.page*6+6);
      const pager=button("page-"+((state.page+pages-1)%pages),icon("back"),"quiet",'aria-label="Previous profiles"')+
        '<span class="compact">'+(state.page+1)+' / '+pages+'</span>'+button("page-"+((state.page+1)%pages),icon("next"),"quiet",'aria-label="Next profiles"');
      branches.push([50,80]);
      function line(p,q,alpha,k){
        const d="M"+p.join(" ")+"Q"+((p[0]+q[0])/2)+" "+((p[1]+q[1])/2+(k%2===1?3:-3))+" "+q.join(" ");
        let s='<path d="'+d+'" stroke="var(--accent)" stroke-width=".9" fill="none" opacity="'+(.62*alpha)+'" vector-effect="non-scaling-stroke"/>';
        if(!stopped&&settings.motion&&!reduce.matches&&alpha===1)s+='<path d="'+d+'" pathLength="100" fill="none" stroke="var(--accent)" stroke-width="1.65" stroke-linecap="round" vector-effect="non-scaling-stroke" stroke-dasharray="3 97"><animate attributeName="stroke-dashoffset" from="0" to="-100" dur="'+(4+k*.25)+'s" begin="-'+(k*.72)+'s" repeatCount="indefinite"/></path>';
        return s;
      }
      for(let j=1;j<=4;j++){
        const alpha=(!active||j===active)?1:.46;
        lines+=line(centre,branches[j],alpha,j);
        nodes+=button("branch-"+j,'<i></i><span>'+labels[j]+'</span>',"node branch",loc(branches[j],alpha)+' '+pressed(active===j));
      }
      page.forEach((i,n)=>{ const r=roster[i];
        const alpha=(!active||active===r.group)?1:.46;
        lines+=line(branches[r.group],leaves[n],alpha,i+1);
        nodes+=button("profile-"+i,mark(i,narrow?20:26)+'<span>'+r.name+'</span>',"node",loc(leaves[n],alpha));
      });
      return '<div class="rail" ><span class="kicker">'+(active?labels[active]:'Participation')+' &nbsp; / &nbsp; '+list.length+' profiles</span>'+
        '<div class="cluster">'+pager+(active?button("branch-0","Show all","thin"):"")+(settings.motion&&!reduce.matches?button("motion",icon(stopped?"play":"pause",15)+(stopped?"Resume motion":"Pause motion"),"quiet"):"")+'</div></div>'+
        '<section class="netarea" aria-label="Prospective participation network"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'+lines+'</svg>'+nodes+
        button("branch-0",'<img data-central alt="" width="'+(narrow?36:46)+'" height="'+(narrow?36:46)+'">',"node hub",loc(centre)+' aria-label="Universal Mind · Show all groups"')+'</section>';
    }

    const selectedPatterns=()=>window.MatrixPatterns.segments(ids().map(i=>roster[i]),
      new Intl.DateTimeFormat('sv-SE',{timeZone:'Australia/Sydney'}).format(new Date()),stages);
    function patterns(){
      const s=selectedPatterns();
      if(!s.all.length)return noResults();
      const group=(name,members)=>'<details class="patternGroup"><summary>'+safe(name)+'<b>'+members.length+'</b></summary>'+
        members.map(r=>button('profile-'+roster.indexOf(r),r.name+'<small>'+safe(r.owner)+' · '+stages[r.stage]+'</small>','patternMember')).join('')+'</details>';
      const column=(label,groups)=>'<section><h3 class="kicker">'+label+'</h3>'+groups.map(([name,members])=>group(name,members)).join('')+'</section>';
      return '<section class="matrixPatterns"><h2 class="sectionTitle">Patterns.</h2><p class="lede">'+s.active.length+' of '+s.all.length+' selected profiles after excluding holds and contact stops.</p>'+
       '<div class="detailGrid">'+column('Follow-up',[['Due today or overdue',s.due],['No lead assigned',s.unassigned],['No open next action',s.missing],['Shared contact route',s.shares]])+
       column('Sector and stage',s.pairs)+column('Lead',s.byOwner)+column('Shared routes',s.routes.map(([,members],i)=>['Route '+(i+1),members]))+'</div>'+
       '<p class="next">Profiles can appear in several groups. A shared inbox alone does not confirm an introduction.</p></section>';
    }
    window.matrixLocalAnswer=async question=>{
      const answer=window.MatrixPatterns.answer(question,selectedPatterns());
      if(!answer)return null;
      const ok=await fetch(endpoint+'?route=status',{cache:'no-store'}).then(r=>r.ok?r.json():null);
      if(!ok?.active){clear();throw Error('Matrix access has ended.')}
      return {answer,sources:[],local:true};
    };
    window.addEventListener("pagehide",()=>{delete window.matrixLocalAnswer;window.UniversalOneResearch?.resetAccess()});
    function render(){
      const s=state.screen;
      studio.classList.toggle("zen",state.zen);
      studio.classList.toggle("inside",state.profile||s!==0);
      $(".tabs nav").innerHTML=screens.map((label,i)=>button("screen-"+i,label,"",i===s?'aria-current="page"':"")).join("");
      const zen=$(".tabs .quiet");
      zen.innerHTML=icon("zen",17)+(state.zen?"Exit Zen":"Zen mode");
      zen.setAttribute("aria-pressed",String(state.zen));
      work.innerHTML=state.profile?profile():s===0||s===2||s===6?filterBar()+'<div data-body>'+(s===6?patterns():s===0?pipeline():directory())+'</div>':s===1?network():s===3?plan():s===4?mail():tasks();
      if($("[data-central]"))$("[data-central]").src=flower;
      const bar=$('[data-percent]');
      if(bar)bar.style.width=bar.dataset.percent+"%";
      for(const node of work.querySelectorAll("[data-x]")){
        node.style.left=node.dataset.x+"%"; node.style.top=node.dataset.y+"%";node.style.opacity=node.dataset.alpha;
      }
      resizeCanvas();
    }
    const status=$("#feedback"),endpoint="matrix/data.php";
    async function save(i,patch){
      if(busy)return;
      busy=true;
      const r=roster[i];
      status.textContent="Saving…";
      work.inert=true;
      try{
        const res=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json","X-Matrix-Token":token},body:JSON.stringify({id:r.key,revision:r.revision,patch})});
        if(res.status===403){location.replace("matrix/");return}
        if(!res.ok)throw Error(res.status===409?"This record changed. Refresh to see the latest version.":"Unable to save. Please try again.");
        Object.assign(r,(await res.json()).saved);
        status.textContent="Saved";
        render();
      }catch(err){status.textContent=err.message; if(!state.profile)render()}
      finally{busy=false;work.inert=false;}
    }
    root.addEventListener("submit",e=>{
      if(!e.target.matches(".editor"))return;
      e.preventDefault();
      const fields=Object.fromEntries(new FormData(e.target)),r=roster[state.id];
      save(state.id,{...fields,stage:stages.indexOf(fields.stage),amount:Number(fields.amount),done:r.action===fields.action&&r.done,include:!!Number(fields.amount)&&r.include});
    });
    const setScreen=i=>{state.profile=false;state.screen=i;state.branch=0;state.focus=0;state.page=0;state.actions=false};
    root.addEventListener("click",e=>{
      const jump=e.target.closest(".profileJumps a");
      if(jump){
        e.preventDefault();
        const section=$(jump.hash);
        section.scrollIntoView({block:"start"});
        section.focus({preventScroll:true});
        return;
      }
      const trigger=e.target.closest("button[data-go]");
      if(!trigger||busy)return;
      status.textContent="";
      const [action,index]=trigger.dataset.go.split("-"),i=Number(index);
      let focus=trigger.dataset.go;
      const scroll=$(".split .list,.mailList,.directory")?.scrollTop;
      if(action==="screen")setScreen(i);
      else if(action==="zen")state.zen=!state.zen;
      else if(action==="cat")state.group=i;
      else if(action==="pick"){
        state.id=i;state.focus=0;
        if(root.clientWidth<720&&state.screen===0){state.profile=true;focus="return"}
      }
      else if(action==="profile"){state.id=i;state.profile=true;state.focus=0;focus="return"}
      else if(action==="return"){state.profile=false;focus="profile-"+state.id}
      else if(action==="compose"){setScreen(4);focus="pick-"+state.id}
      else if(action==="task"){setScreen(5);state.actions=true}
      else if(action==="actions"||action==="team")state.actions=action==="actions";
      else if(action==="circle")state.circle=state.circle===i?-1:i;
      else if(action==="hold")return save(state.id,{held:!roster[state.id].held});
      else if(action==="role")state.focus=i;
      else if(action==="branch"){state.branch=i===state.branch?0:i;state.page=0}
      else if(action==="motion")stopped=!stopped;
      else if(action==="reset"){state.group=0;state.search=""}
      else if(action==="page")state.page=i;
      else if(action==="next"||action==="prev"){
        const p=ids();state.id=p[(p.indexOf(state.id)+(action==="prev"?-1:1)+p.length)%p.length];
      }
      render();
      const target=$('[data-go="'+focus+'"]');
      if(scroll&&action==="pick"&&!state.profile)$(".split .list,.mailList").scrollTop=scroll;
      if(action==="profile"||action==="screen"||state.profile&&action==="pick")window.scrollTo(0,0);
      if(["return","compose","screen"].includes(action))$(".list [aria-pressed=true],.mailList [aria-pressed=true],.directory [data-go='profile-"+state.id+"']")?.scrollIntoView({block:"nearest"});
      target?.focus({preventScroll:true});
    });
    root.addEventListener("input",e=>{
      if(e.target.matches("[data-shows],[data-fee]")){
        const count=$("[data-shows]").valueAsNumber, fee=$("[data-fee]"), output=$("[data-forecast]");
        if(!Number.isInteger(count)||count<1||count>366)output.textContent="Enter a whole number from 1 to 366.";
        else if(fee)output.textContent=fee.value&&fee.validity.valid?"US"+fmt(fee.valueAsNumber*count)+" · Your assumption":"Enter a whole-dollar estimate up to US$100m.";
        else output.textContent=feeRange(roster[state.id].intel,count);
        return;
      }
      if(e.target.dataset.type!=="search")return;
      state.search=e.target.value;
      $("[data-body]").innerHTML=state.screen===6?patterns():state.screen===2?directory():pipeline();
    });
    root.addEventListener("change",e=>{
      const {field,index}=e.target.dataset;
      if(field)save(Number(index),{[field]:e.target.checked});
    });
    root.addEventListener("keydown",e=>{
      if(e.key==="Escape"&&(state.profile||state.zen)){if(state.profile)state.profile=false;else state.zen=false;render()}
    });
    function clear(){delete window.matrixLocalAnswer;window.UniversalOneResearch?.resetAccess();studio.replaceChildren();roster.length=0;location.replace("matrix/")}
    window.addEventListener("pageshow",e=>{if(e.persisted)clear()});
    window.addEventListener("storage",e=>{if(e.key==="investor-access-change")clear()});
    async function check(){
      try{
        const response=await fetch(endpoint+"?route=status",{cache:"no-store"});
        if(!response.ok||(await response.json()).active!==true)clear();
      }catch{clear()}
    }
    setInterval(check,60000);
    document.addEventListener("visibilitychange",()=>{if(!document.hidden)check()});
    // Perforated surface drawn from moving rows of light.
    const canvas=$(".wave"),ctx=canvas.getContext("2d");
    let w=0,h=0,D=1,raf=0,visible=true,last=0,t=0;
    function wave(phase){
      if(!w||!h||!ctx)return;
      ctx.clearRect(0,0,w,h);
      const pi=Math.PI,rows=w<320?24:38,cols=Math.max(56,Math.round(w/3.45));
      const accent=settings.accent.match(/[a-f0-9]{2}/ig)?.map(n=>parseInt(n,16))||[194,165,255];
      const channel=accent.map(c=>Math.max(20,c-45));
      const colors=[0,.2,.4,.6,.8,1].map(m=>"rgb("+channel.map(c=>Math.round(c+(252-c)*m)).join(",")+")");
      for(let j=0;j<=rows;j++){
        const v=j/rows,a=v*2-1;
        const phi=phase*.32;
        const pts=[];
        for(let k=0;k<=cols;k++){
          const u=k/cols;
          const env=Math.pow(Math.sin(pi*u),.83);
          const x=w*(u+.028*a*env*Math.sin(u*6+phi));
          const bend=Math.sin(u*10.4-1.08*a+phi-1.2);
          const curl=Math.sin(u*5.5+a*1.8-phi-.4);
          const y=h*(.51+env*(.215*bend+.103*curl+.12*a+.04*Math.cos(19*u+a*1.6+phi))+.035*Math.sin(4*u+phi));
          const crest=Math.pow((1+Math.cos(11*u-2*v+phase*.4))/2,3);
          const glint=Math.pow(Math.max(0,Math.cos(u*9+v*1.9-phase*.66)),14);
          const intensity=env*(.38+.28*crest+.29*glint+.17*Math.cos(a*2+6*u));
          const bright=Math.max(.02,Math.min(.97,intensity));
          if(settings.art==="Threads"){pts.push([x,y]);continue}
          const size=.34+.80*bright;
          ctx.globalAlpha=bright;
          ctx.fillStyle=colors[Math.min(5,Math.round((glint*.58+crest*.3)*5))];
          ctx.beginPath();ctx.arc(x,y,size,0,2*pi);ctx.fill();
        }
        if(pts.length){
          const gradient=ctx.createLinearGradient(0,0,w,0);
          gradient.addColorStop(0,"transparent");gradient.addColorStop(.38,settings.accent);gradient.addColorStop(.63,"#edebf6");gradient.addColorStop(.84,settings.accent);gradient.addColorStop(1,"transparent");
          ctx.strokeStyle=gradient;ctx.lineWidth=.68;ctx.globalAlpha=.44+.16*Math.sin(phase*.6+v*8);
          ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();
        }
      }
      ctx.globalAlpha=1;
    }
    function paint(now){
      if(!visible||document.hidden||reduce.matches||!settings.motion||stopped){raf=0;return}
      if(now-last>55){
        t+=Math.min(.12,(now-last)*.001);last=now;
        if(w>0)wave(t);
      }
      raf=requestAnimationFrame(paint);
    }
    function resizeCanvas(){
      D=Math.min(window.devicePixelRatio||1,2);
      w=canvas.clientWidth;h=canvas.clientHeight;
      if(ctx&&w&&h){canvas.width=Math.round(w*D);canvas.height=Math.round(h*D);ctx.setTransform(D,0,0,D,0,0);wave(t)}
      if(!raf)raf=requestAnimationFrame(paint);
    }
    let compact=root.clientWidth<530;
    new ResizeObserver(()=>{
      if(compact!==(root.clientWidth<530)&&$(".netarea")){compact=!compact;render()}
      else resizeCanvas();
    }).observe(root);
    if(window.IntersectionObserver)new IntersectionObserver(entries=>{
      visible=entries[0].isIntersecting;if(visible)resizeCanvas();
    }).observe(root);
    document.addEventListener("visibilitychange",resizeCanvas);
    reduce.addEventListener?.("change",render);
    function applyDesign(){
      root.style.setProperty("--accent",settings.accent);
      root.style.setProperty("--rh",settings.spacing+"px");
      render();
    }

    fetch(endpoint,{cache:"no-store"}).then(async response=>{
      if(response.status===403){clear();return}
      if(!response.ok)throw Error();
      load(await response.json());
      status.textContent="";
      applyDesign();
    }).catch(()=>{status.textContent="The register is unavailable. Refresh to try again."});
  })();
