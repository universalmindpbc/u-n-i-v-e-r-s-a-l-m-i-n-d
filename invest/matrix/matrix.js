'use strict';
  (() => {
    const root = document.getElementById("um-matrix-studio");
    const $ = selector => root.querySelector(selector);
    const work=$(".work"), studio=$(".studio");
    const labels=["All","People","Business","Government","Artists"];
    const screens=["Pipeline","Network","Directory","Funding","Broadcast","Task Force","Patterns","Strategy","Grants"];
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
    const roster=[], state={screen:7,lens:0,sort:"priority",profile:false,id:0,group:0,zen:false,search:"",branch:0,page:0,focus:0,actions:false,circle:-1};
    const sectors={music:"Music & culture",technology:"Technology",philanthropy:"Philanthropy",research:"Scientific research",capital:"Strategic capital",defence:"Defence"};
    const names=["Unassigned","Jo","Ben"];
    const roles=["Funding","Performance","Investment"];
    let fx,delivery=null,publications=[];
    let token="",busy=false,terms=[],links=[],reviews=[],assessments=null,evidence=null;
    const normal=v=>v.normalize("NFD").replace(/\p{Diacritic}/gu,"").toLowerCase().replace(/[^\p{Letter}\p{Number}]/gu,"");
    const mark=(i,size=26)=>{
      const r=roster[i];
      if(r.brand)return '<img class="stake-logo" alt="" width="'+size+'" height="'+size+'" src="experience-art.php?view=participation&amp;id='+encodeURIComponent(r.key)+'">';
      return '<img class="artist-mark" src="assets/entry-flower.png" alt="" width="'+size+'" height="'+size+'">';
    };
    function load({items,artists,edits,csrf,research={},briefs,...meta}){
      publications=meta.publications||[];delivery=meta.delivery;fx=meta.comparison;assessments=meta.assessments;evidence=meta.evidence;reviews=meta.reviews||[];savedGrants=meta.savedGrants;notes=reviews.flatMap(r=>r.notes);terms=meta.terms;links=meta.links;budget=meta.budget;
      // Look up research independently of the editable workflow. Do not export it to Broadcast.
      const artistEvidence=new Map(Object.entries(research.artists||{}).map(([name,value])=>[normal(name),value]));
      const addrKeys=new Map();
      for(const addresses of [...artists.map(a=>a.addresses.map(r=>r[0])),...Object.values(research.organisations||{}).map(org=>org.contacts.map(c=>c.email))]){
        for(const email of new Set(addresses.filter(Boolean).map(e=>e.toLowerCase())))addrKeys.set(email,(addrKeys.get(email)||0)+1);
      }
      const suppressed=new Set(artists.flatMap(a=>a.addresses.filter(row=>a.stop||row[2]).map(row=>row[0].toLowerCase())));
      token=csrf;
      const contacts=new Map(artists.map(a=>[normal(a.name),a]));
      function add(d,a){
        const key=d?.id||'rm-'+a.key, raw=d?.short||a.name;
        const intel=(a?artistEvidence.get(normal(a.name)):research.organisations?.[key])||{};
        const sources=(intel.contacts||[]).map(c=>({...c,stop:a?.stop||suppressed.has(c.email.toLowerCase())}));
        const sourced=new Set(sources.map(c=>c.email.toLowerCase()));
        const addresses=(a?.addresses||[]).filter(([address])=>!sourced.has(address.toLowerCase()));
        const team=a?.roles||[], contact=team[0]||sources[0]?.name||addresses[0]?.[0]||"To confirm";
        const r={key,raw,networkItem:d,brief:briefs[key]||{},fit:d?.alignment||"Review alignment",intel,sources,checked:research.checked,brand:d?.brand,group:d?labels.indexOf(d.category):4,role:a?"Artist":d.category,
          name:safe(raw),sector:sectors[d?.sector||"music"],org:safe(d?.name||raw),artist:!!a,addresses:addresses.map(([email,role,stop])=>[email,role,stop||suppressed.has(email.toLowerCase()),addrKeys.get(email.toLowerCase())]),team,stop:!!a?.stop,
          contact:safe(contact.replace(/^(Live|Management) · /,"")),who:a?"Re-Model":"Universal Mind",
          route:safe(d?.route||"Participation to explore"),alignment:safe(d?.alignment||"Music & culture"),
          terms:normal([raw,d?.name,d?.alignment,d?.category,d?.route,a?.name,...team,...addresses.flat(),...sources.flatMap(c=>[c.name,c.email,c.role]),...(intel.facts||[]).flatMap(f=>[f.label,f.value])].join(" ")),
          stage:0,amount:0,action:"",owner:"Unassigned",date:"",done:false,include:false,held:false,revision:0,...edits[key]};
        r.group=labels.indexOf(r.bucket);roster.push(r);
      }
      for(const d of items){
        const id=normal(d.short),a=contacts.get(id);
        add(d,a);
        contacts.delete(id);
      }
      for(const a of contacts.values())add(null,a);
      if(!roster.length)throw Error("Empty register");state.id=indexOf(roster.filter(eligible).sort((a,b)=>compare(a,b))[0]||roster[0]);
    }
    function matchesGroup(d,i){return !i||d.group===i||(i===4&&d.artist)}
    function ids(){
      const term=normal(state.search);
      return roster.map((_,i)=>i).filter(i=>{
        const r=roster[i];
        return matchesGroup(r,state.group)&&(!term||r.terms.includes(term)||normal([r.sector,r.owner,r.bucket,r.relationship,r.instrument,r.brief.kind||"",r.action,stages[r.stage]].join(" ")).includes(term));
      }).sort((a,b)=>compare(roster[a],roster[b],state.sort));
    }
    const query=()=>state.search, groups=()=>state.group;
    const due=r=>r.done?"Done":r.date?new Intl.DateTimeFormat("en-AU",{day:"numeric",month:"short"}).format(new Date(r.date+"T12:00:00")):"—";
    const amount=r=>r.amount?"US"+fmt(r.amount):"Unpriced";
    const nextStep=r=>'<div><p class="kicker">Next action &nbsp; / &nbsp; '+r.owner+'</p><p class="next">'+(r.stop?"Do not contact":safe(step(r)))+'</p></div>';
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
      return intro+jumps+'<div class="profileBrief"><p>'+safe(r.brief.why||r.fit)+' '+source(r.brief.url,"Evidence")+'</p><p class="opStep">'+safe(step(r))+'</p><div class="trail">'+button("map-"+i,"See connections "+icon("next"),"actionLink")+(eligible(r)?button("use-"+i,"Use suggested action","actionLink"):"")+'</div>'+introductions()+'</div>'+segment+'<div class="detailGrid"><div><section class="infoBlock"><h3 class="kicker">Funding opportunity</h3><h2 class="minor">'+(r.artist?roles[state.focus]:r.route)+'</h2>'+
        '<p class="lede">'+context+'</p>'+(state.focus!==1?
        '<form class="editor"><label>Stage<select name="stage">'+options(stages,stages[r.stage])+'</select></label><label>Lead<select name="owner">'+options(names,r.owner)+'</select></label>'+
        '<label>Proposed USD<input type="number" min="0" max="100000000" name="amount" value="'+(r.amount||"")+'" placeholder="Unpriced"></label>'+extraFields(r)+'<label>Due date<input type="date" name="date" value="'+safe(r.date)+'"></label>'+
        splitFields(r)+'<label class="full">Next action<textarea rows="3" maxlength="150" name="action" placeholder="Add a next action">'+safe(r.action)+'</textarea></label><button type="submit" class="solid">Save changes</button></form>':"")+
        '</section>'+financialDetails(r)+'</div>'+contactDetails(r)+'</div>';
    }
    const funding=()=>labels.slice(1,4),theory=()=>source("https://universalmind.tv/iam/impact/","Theory of Change");
    const today=()=>new Intl.DateTimeFormat("sv-SE",{timeZone:"Australia/Sydney"}).format(new Date());
    const eligible=r=>!r.stop&&!r.held;
    const activeDue=r=>eligible(r)&&!r.done&&r.date&&r.date<=today();
    const score=r=>(r.brief.priority||0)+[0,0,4,12,16][links.indexOf(r.relationship)]+[0,2,4,6][r.stage];
    const soon=r=>r.date&&!r.done?r.date:"9999";
    const step=r=>!eligible(r)?"Review the contact restriction.":r.action&&!r.done?r.action:r.done?"Review the outcome and set the next action.":r.brief.step||"Check the current remit and confirm a suitable introduction.";
    const indexOf=r=>roster.indexOf(r);
    const bookValue=r=>r.artist&&r.intel.fee?.length===2&&r.intel.fee.every(n=>Number.isFinite(n)&&n>0)
      ?(r.intel.fee[0]+r.intel.fee[1])/2:0;
    // Match Re-Model's 35 touring weeks, three shows a week, 20–25% major, others at 10%.
    const grossRange=r=>{
      if(!bookValue(r))return null;
      if(r.shows>0)return r.intel.fee.map(n=>n*r.shows);
      return [.2,.25].map(p=>Math.round(35*3*bookValue(r)*(p+(1-p)*.1)));
    };
    const ranked=(r,by)=>{
      const range=by==="annual"?grossRange(r):r.intel.fee;
      const rate=fx?.[r.intel.currency||"USD"];
      return bookValue(r)&&rate&&range?rate*(range[0]+range[1])/2:-1;
    };
    function financialHint(){
      const annual=state.sort==="annual";
      return '<p class="lede fine">Highest first by USD midpoint · ECB '+safe(fx.date)+'. Original currencies shown. '+
        (annual?'Gross bookings before costs. Saved show counts take priority. <details class="fine"><summary>How touring scenarios work</summary>Re-Model models 105 dates over 35 weeks, with 20–25% at the midpoint fee and other dates at 10% of it. Set shows per year in a profile to use its full fee range for that many shows. These are scenarios, not verified income.</details>':'Estimates are per show.')+'</p>';
    }
    const earn=r=>(r.intel.facts||[]).find(f=>f.label==="Historical earnings")?.value;
    const orderings={"priority":"Funding priority","amount":"Proposed USD","committed":"Committed USD","relationship":"Relationship","due":"Next due","fee":"Estimated fee","annual":"Annual gross estimate","earn":"Historical earnings","name":"Name A–Z"};
    function compare(a,b,by="priority"){
      const name=a.raw.localeCompare(b.raw);
      if(by==="name")return name;
      if(by==="due")return soon(a).localeCompare(soon(b))||name;
      if(by==="relationship")return links.indexOf(b.relationship)-links.indexOf(a.relationship)||name;
      if(by==="earn")return (parseFloat(earn(b)?.replace(/^US\$/,""))||0)-(parseFloat(earn(a)?.replace(/^US\$/,""))||0)||name;
      if(by==="annual"||by==="fee"){
        return ranked(b,by)-ranked(a,by)||name;
      }
      if(by!=="priority")return b[by]-a[by]||name;
      return Number(eligible(b))-Number(eligible(a))||score(b)-score(a)||name;
    }
    function metric(r){
      switch(state.sort){
        case "relationship":return r.relationship;
        case "amount":case "committed":return "US"+fmt(r[state.sort]);
        case "annual":return grossRange(r)?feeRange({...r.intel,fee:grossRange(r)})+'<small>'+(r.shows?r.shows+' shows · scenario':'Touring scenario')+'</small>':"—";
        case "fee":return bookValue(r)?feeRange(r.intel):"—";
        case "earn":return safe(earn(r)||"—");
        case "due":return due(r);
        default:return !eligible(r)?(r.stop?"Contact stop":"On hold"):r.brief.priority?"Review · "+r.bucket:r.bucket;
      }
    }
    function priorityLine(r,n,award){
      const i=indexOf(r),b=r.brief;
      return '<article class="opLine"><div class="opTitle"><span class="violet">'+String(n+1).padStart(2,"0")+'</span>'+
        button("profile-"+i,participant(i)+icon("up",14),"openProfile")+'<small>'+safe(r.bucket)+' · '+safe(r.instrument)+'</small></div>'+
        '<div><p>'+safe(b.why||r.fit)+'</p><p class="opStep">'+safe(step(r))+'</p></div><div class="opMeta">'+
        safe(r.owner)+' · '+(r.date?due(r):"No date")+'<br>'+safe(r.relationship)+'<br>'+(typeof award==='string'?safe(award):amount(r))+'</div></article>';
    }
    const grantLead=r=>r.brief.kind==="Philanthropy"||r.bucket==="Government"&&["Grant","Scholarship","Research sponsorship"].includes(r.instrument);
    const heat=r=>r.brief.closed||score(r)<50?2:score(r)>=85?0:1;
    const heatNames=["Check first","Explore","Monitor"];
    const grantRank=(a,b)=>heat(a)-heat(b)||score(b)-score(a)||a.raw.localeCompare(b.raw);
    const grantRows=()=>roster.filter(r=>eligible(r)&&grantLead(r)&&(!r.committed||r.action&&!r.done)).sort(grantRank);
    function grantFact(r){return r.intel.facts?.find(x=>x.label===r.brief.award?.[1]);}
    const grantAmount=r=>grantFact(r)?r.brief.award[0]:0;
    let grantSelection=null,showGrantList=false;
    function grantInfo(r){
      const b=r.brief, fact=grantFact(r),rank=grantRows().indexOf(r)+1;
      return '<div class="heat h'+heat(r)+'">'+String(rank).padStart(2,'0')+' / '+heatNames[heat(r)]+' · '+safe(r.bucket)+'</div><h4>'+r.name+'</h4>'+
        '<p class="grantAmount">'+(fact?safe(fact.value):"Award size to confirm")+'</p>'+
        '<p class="grantNote">'+(fact?safe(fact.label)+' · ':'')+(b.closed?'Past round · ':'')+safe(r.relationship)+'</p>'+
        '<p>'+safe(b.why||r.fit)+'</p><p class="opStep">'+safe(step(r))+'</p>'+
        '<div class="cluster">'+button('profile-'+indexOf(r),'Open profile '+icon("next"),'actionLink')+
        source(fact?.url||b.url||r.intel.facts?.find(f=>f.url)?.url||"","Check source")+'</div>';
    }
    let savedGrants=[],notes=[];
    function addFinding(f){
      const saved=savedGrants?.findIndex(row=>row.url===f.url&&normal(row.title)===normal(f.title))??-1;
      return saved>=0?button("savedgrant-"+saved,"View saved","actionLink"):
        button("addgrant-"+notes.indexOf(f),"Add","actionLink",'aria-label="Add '+safe(f.title)+'"');
    }
    function grantShelf(){
      if(!Array.isArray(savedGrants))return '<p role="status">Saved grants are unavailable. Refresh before adding a grant.</p>';
      if(!savedGrants.length)return "";
      return '<details class="savedGrants"><summary>Saved grants · '+savedGrants.length+'</summary>'+
        savedGrants.map((r,i)=>button("savedgrant-"+i,'<span>'+safe(r.title)+'<small>'+safe([r.funder,r.amount].filter(Boolean).join(" · "))+'</small></span><small>'+safe(r.stage)+(r.deadline?' · '+safe(r.deadline):'')+'</small>'+icon("next"),"savedEntry")).join("")+'</details>';
    }
    function grantEditor(note,existing){
      const d=document.createElement("dialog");d.className="grantEditor";
      d.setAttribute("aria-labelledby","grantTitle");
      const original=existing||{title:note?.title||"",url:note?.url||"",action:note?.action||""};
      const input=(key,label,limit,type="text",required=false)=>'<label>'+label+'<input type="'+type+'" name="'+key+'" maxlength="'+limit+'" '+(required?"required":"")+' value="'+safe(original[key]||"")+'"></label>';
      d.innerHTML='<form class="grantForm"><div class="rail full"><h2 id="grantTitle">'+(existing?"Edit grant":"Add grant")+'</h2><button type="button" data-cancel aria-label="Close">'+icon("close",21)+'</button></div>'+
        input("title","Grant title",220,"text",true)+input("url","Official source",1024,"url",true)+
        (existing?"":'<label class="full">Public grant description<textarea name="excerpt" rows="3" maxlength="7000" placeholder="Paste the eligibility, amount and closing date from the funder.">'+safe(note?[note.title,note.note,note.action].join("\n"):"")+'</textarea></label>'+
          '<div class="full rail"><button type="button" data-draft class="actionLink">Fill with AI '+icon("next")+'</button><small>Uses the text above. Check against the official source.</small></div>')+
        input("funder","Funder",150)+input("amount","Award and currency",100)+input("deadline","Closing date",10,"date")+
        '<label>Stage<select name="stage">'+options(["Review","Preparing","Submitted","Awarded","Closed"],original.stage||"Review")+'</select></label>'+
        '<label class="full">Eligibility<textarea name="eligibility" rows="2" maxlength="500">'+safe(original.eligibility||"")+'</textarea></label>'+
        '<label class="full">Next step<textarea name="action" rows="2" maxlength="300">'+safe(original.action||"")+'</textarea></label>'+
        '<div class="full rail"><output role="status"></output><button type="submit" class="solid">Save grant</button></div></form>';
      studio.append(d);
      const form=d.querySelector("form"),out=form.querySelector("output"),fill=form.querySelector("[data-draft]");
      const fields=form.elements,controller=new AbortController();
      let waiting=false;
      const request=async(drafting)=>{
        if(waiting)return;
        const body=Object.fromEntries(new FormData(form));
        const text=[body.title,body.excerpt].filter(Boolean).join("\n").trim();
        delete body.excerpt;
        if(drafting&&!text){out.textContent="Paste the public grant text first.";return}
        if(existing){body.id=existing.id;body.revision=existing.revision}
        waiting=true;out.textContent=drafting?"Preparing draft…":"Saving…";
        for(const field of fields)if(!field.hasAttribute("data-cancel")&&field.tagName!=="OUTPUT")field.disabled=true;
        try{
          const res=await fetch(endpoint+'?route=grant-'+(drafting?'draft':'save'),{method:"POST",signal:controller.signal,
            headers:{"Content-Type":"application/json","X-Matrix-Token":token},body:JSON.stringify(drafting?{text}:body)});
          if(res.status===403){clear();return}
          const value=await res.json();
          if(!res.ok)throw Error(value.message||(drafting?"Draft unavailable. Enter details manually.":"Unable to save this entry."));
          if(drafting){
            for(const key of ["title","funder","eligibility","amount","deadline","action"]){
              if(!fields[key].value.trim()&&value.draft[key])fields[key].value=value.draft[key];
            }
            out.textContent="AI draft ready. Review before saving.";
          }else{
            savedGrants=[value.saved,...savedGrants.filter(x=>x.id!==value.saved.id)].sort((a,b)=>(a.deadline||"9999").localeCompare(b.deadline||"9999"));
            d.close();render();$(".savedGrants").open=true;
            $(".savedGrants summary").focus({preventScroll:true});status.textContent="Grant saved.";
          }
        }catch(err){if(!controller.signal.aborted)out.textContent=err.message}
        finally{waiting=false;for(const field of fields)field.disabled=false}
      };
      form.addEventListener("submit",e=>{e.preventDefault();request(false)});
      form.querySelector("[data-cancel]").addEventListener("click",()=>d.close());
      d.addEventListener("close",()=>{controller.abort();d.remove()},{once:true});
      fill?.addEventListener("click",()=>request(true));
      d.showModal();if(note)request(true);
    }

    function agentHeader(){
      const line=delivery?.checked?("Last automatic check · "+delivery.checked+" Sydney"):"No completed automatic check recorded";
      const items=(delivery?.feeds||[]).map(d=>'<span class="'+(d.ok?"":"warning")+'">'+safe(d.name)+(d.ok?" · checked":" · unavailable")+'</span>').join("");
      return '<header class="agentHeader"><div class="rail"><div class="cluster"><h2 class="minor">Grant agent</h2>'+button("newgrant","Add grant "+icon("next"),"actionLink")+'</div><span class="compact">Runs daily · '+safe(line)+'</span></div><div class="agentFeeds">'+items+'</div></header>';
    }
    function sinceYesterday(){
      if(!reviews.length)return '<p class="watchLine">Daily grant check unavailable. Review dates at the source.</p>';
      const d=reviews[0],fresh=d.day===today(),n=d.notes.length;
      const when=x=>new Date(x.day+"T12:00:00").toLocaleDateString("en-AU",{day:"numeric",month:"short"});
      const stamp=x=>when(x)+" · "+x.checked+" Sydney";
      const status=d.status==="failed"?"Check failed":d.status==="partial"?"Partial check":d.status==="baseline"?"First review":n?n+" update"+(n>1?"s":""):"No material changes";
      const renderNote=f=>{
        const i=roster.findIndex(r=>r.key===f.profile&&eligible(r));
        if(f.profile&&i===-1)return "";
        return '<article><span class="compact">'+safe(f.kind)+'</span><h4>'+safe(f.title)+'</h4><p>'+safe(f.note)+'</p><p class="opStep">'+safe(f.action)+'</p><div class="cluster">'+source(f.url,"Official source")+addFinding(f)+(i>=0?button("profile-"+i,"Open profile "+icon("next"),"actionLink"):"")+'</div></article>';
      };
      const prev=reviews.slice(1).filter(x=>x.notes.length);
      const heading=fresh?"Since yesterday":"Last grant check";
      const first=d.notes[0];
      const lead=first?'<div class="latestGrant"><div><span class="compact">'+safe(heading)+' · '+safe(first.kind)+'</span><strong>'+safe(first.title)+'</strong><p>'+safe(first.action)+'</p></div>'+'<div class="cluster">'+source(first.url,"Official source")+addFinding(first)+'</div>'+'</div>':"";
      return lead+'<details class="watchLine"><summary><span>'+heading+'</span><small>'+safe(d.status==="baseline"?"First review · "+n+" items":status)+' · '+safe(stamp(d))+'</small></summary>'+
        '<p class="compact">'+(fresh?'':'No check recorded today. ')+(d.status==="failed"?"The search did not finish.":d.status==="partial"?"Some sources were unavailable.":safe(d.source_count)+" references in this review.")+' Review these findings before acting.</p>'+
        (n?'<div class="newsGrid">'+d.notes.map(renderNote).join("")+'</div>':'')+
        prev.map(x=>'<details><summary>Earlier review · '+safe(stamp(x))+'</summary><div class="newsGrid">'+x.notes.map(renderNote).join("")+'</div></details>').join("")+'</details>';
    }
    function grantUpdatesAnswer(){
      if(!reviews.length)return "No grant check is available.";
      const d=reviews[0];
      return "Grant check · "+d.day+" · "+d.status+". "+(d.notes.length?d.notes.map(f=>f.title+". "+f.note+" "+f.action).join(" "):d.status==="complete"?"No material changes.":"Check the official sources.");
    }

    function grantField(rows){
      if(!rows.length)return '<p class="lede">No active grant or philanthropy prospects.</p>';
      if(!rows.includes(grantSelection))grantSelection=rows[0];
      const pts=[[0,0]],dirs=[[.5,.866],[1,0],[.5,-.866],[-.5,-.866],[-1,0],[-.5,.866]];
      let layer=0;
      while(pts.length<rows.length){
        layer++;let x=-layer,y=0;
        for(const [dx,dy] of dirs)for(let n=0;n<layer;n++){pts.push([x,y]);x+=dx;y+=dy}
      }
      const used=pts.slice(0,rows.length), xs=used.map(p=>p[0]),ys=used.map(p=>p[1]);
      const w=86*(Math.max(...xs)-Math.min(...xs))+176,h=86*(Math.max(...ys)-Math.min(...ys))+176;
      const cx=88-86*Math.min(...xs),cy=88-86*Math.min(...ys);
      const flowers=pts.slice(0,rows.length).map(([x,y])=>'<circle cx="'+(cx+86*x)+'" cy="'+(cy+86*y)+'" r="86"/>').join("");
      const cells=rows.map((r,i)=>{
        const [x,y]=pts[i],a=grantAmount(r);
        const radius=a?Math.min(80,22+22*Math.log10(1+a/20000)):32;
        const label=String(i+1).padStart(2,'0'),n=indexOf(r);
        return '<g role="button" tabindex="0" class="bud h'+heat(r)+'" data-bud="'+n+'" aria-pressed="'+(r===grantSelection)+'" aria-label="'+safe(label+' '+r.raw+', '+heatNames[heat(r)]+', '+(grantFact(r)?.value||'amount unknown'))+'" transform="translate('+(cx+86*x)+' '+(cy+86*y)+')">'+
        '<circle r="'+radius+'" class="orb" '+(a?'':'stroke-dasharray="4 4"')+'/>'+
        '<circle r="26" class="core"/><text y="1">'+label+'</text><circle r="38" class="hit"/></g>';
      }).join("");
      return '<div class="grantHeader rail"><div><h3 class="minor">Ranked opportunities</h3><p class="compact">'+rows.length+' grant, scholarship and philanthropy prospects · reviewed '+safe(rows[0].checked)+'</p></div><div class="cluster">'+
        '<details class="legend"><summary>How to read this</summary><p>Start at 01. Colour combines mission fit, relationship and progress. Red includes closed rounds. Green marks the first leads to check. Larger circles show larger published Australian dollar amounts on a compressed scale. A dashed circle means we lack a comparable amount. Check the award basis and current round before acting. Select one circle for its next step.</p></details>'+
        button("grantlist",showGrantList?"Show circles":"Ranked list","actionLink")+'</div></div>'+
        '<div class="grantKey">'+heatNames.map((s,i)=>'<span class="heat h'+i+'">'+s+'</span>').join("")+'<small>Size shows the published amount in A$. Dashed circles need an amount.</small></div>'+
        (showGrantList?rows.map((r,i)=>priorityLine(r,i,grantFact(r)?.value||"Award size to confirm")).join(""):'<div class="grantCanvas"><svg role="group" aria-label="Grant priorities. Focus or select a numbered circle to read its details." viewBox="0 0 '+w+' '+h+'"><g class="petals">'+flowers+'</g>'+cells+'</svg><section class="grantInfo" aria-live="polite">'+grantInfo(grantSelection)+'</section></div>');
    }
    root.addEventListener("pointerover",e=>{if(e.pointerType==="mouse"&&e.target.closest(".legend"))e.target.closest(".legend").open=true});
    root.addEventListener("pointerout",e=>{const d=e.target.closest(".legend");if(d&&e.pointerType==="mouse"&&!d.contains(e.relatedTarget)&&!d.matches(":focus-within"))d.open=false});
    function chooseGrant(e){
      const node=e.target.closest("[data-bud]");if(!node)return;
      if(e.type==="keydown"){if(!["Enter"," "].includes(e.key))return;e.preventDefault()}
      const r=roster[Number(node.dataset.bud)];if(!r)return;
      if(grantSelection===r)return;
      grantSelection=r;
      root.querySelectorAll("[data-bud]").forEach(el=>el.setAttribute("aria-pressed",String(el===node)));
      $(".grantInfo").innerHTML=grantInfo(r);
    }
    for(const type of ["pointerover","focusin","click","keydown"])root.addEventListener(type,chooseGrant);
    function fundingAnswer(q){
      if(/\b(send|email|update|message|address|phone|assign|invite|delete|export|edit|remove)\b/i.test(q))return null;
      if(/grant/i.test(q)&&/new|update|yesterday|changed|latest/i.test(q))return grantUpdatesAnswer();
      if(/\b(grants?|scholarships?)\b/i.test(q)&&/\b(first|priorit\w*|next|which|today|top|matrix|recommend\w*)\b/i.test(q)){
        const rows=grantRows();
        return rows.length?"Check these first. Confirm eligibility and current dates before applying.\n\n"+rows.slice(0,3).map((r,i)=>(i+1)+". "+r.raw+" · "+heatNames[heat(r)]+". "+(r.brief.why||r.fit)+" "+step(r)).join("\n\n"):"There are no active grant prospects in Matrix.";
      }
      if(/\b(matrix|funding plan|fundraising)\b/i.test(q)&&/\b(balance|targets?|gap|committed|remaining|progress|raised)\b/i.test(q))
        return "US$555,000 target. "+funding().map(b=>b+" · US"+fmt(roster.filter(r=>r.bucket===b).reduce((s,r)=>s+r.committed,0))+" committed against US$185,000.").join(" ");
      return null;
    }
    const sections=["Today","Global participation","Grants","Impact & VC","DJs","Research sponsorship","People","Business","Government"];
    const regions=["AU","US","EU"];
    function strategy(){
      const f=state.lens,ordered=roster.filter(eligible).sort((a,b)=>compare(a,b));
      const active=ordered.filter(r=>r.committed===0||r.action&&!r.done);
      const dueNow=ordered.filter(activeDue).sort((a,b)=>compare(a,b,"due"));
      const menu=sections.slice(0,6).map((l,i)=>i===2?"":button("lens-"+i,l,"",pressed(i===f))).join("");
      const summary='<div class="rail intro"><h2 class="sectionTitle">Strategy<span class="violet">.</span></h2><div class="cluster">'+button("screen-6","View patterns","actionLink")+theory()+button("gates","Research stage gates "+icon("next"),"actionLink")+button("screen-3","Funding "+icon("next"),"actionLink")+'</div></div>'+
        '<div class="filters subnav" aria-label="Strategy views">'+menu+'</div>';
      if(f===1){
        let n=0;
        return summary+window.matrixGlobal.replaceAll("</article>",()=>button("region-"+n,"Review "+regions[n++]+" priorities "+icon("next"),"actionLink")+"</article>");
      }
      if(f===2)return agentHeader()+grantShelf()+sinceYesterday()+grantField(grantRows());
      const sources=funding().map((l,i)=>{
        const sum=roster.filter(r=>r.bucket===l).reduce((t,r)=>t+r.committed,0);
        return button("lens-"+(6+i),'<span>'+l+'</span><strong>US$185,000</strong><small>'+fmt(Math.max(0,185000-sum))+' to secure</small>',"target",pressed(f===6+i));
      }).join("");
      let list,heading,help;
      if(f===0){
        const picks=funding().map(l=>active.find(r=>r.bucket===l&&r.brief.priority&&!r.done&&!r.action)).filter(Boolean);
        const assigned=ordered.filter(r=>!r.done&&r.action&&!r.date);
        list=[...new Set([...dueNow,...assigned,...picks])];
        heading="Today in Sydney · "+new Intl.DateTimeFormat("en-AU",{dateStyle:"long",timeZone:"Australia/Sydney"}).format(new Date());
        help=dueNow.length?dueNow.length+" actions are due. Start with the earliest date.":"No actions are due. Start with an unassigned opportunity or review a follow-up.";
        help+=" Open a name to choose a lead and set the next action.";
      }else{
        const match=[null,null,r=>r.brief.kind==="Philanthropy"||r.bucket==="Government"&&["Grant","Scholarship","Research sponsorship"].includes(r.instrument),r=>r.brief.kind==="Capital",r=>r.brief.kind==="DJ",r=>/sponsorship|scholarship/i.test(r.instrument)||r.brief.kind==="Philanthropy"][f];
        list=active.filter(r=>f>=9?r.brief.focus?.split(" ").includes(regions[f-9]):f>=6?r.bucket===funding()[f-6]:match(r)).slice(0,10);
        heading=(f>=9?["Australia","United States","Europe"][f-9]:sections[f])+" · "+list.length+" priorities";
        help=f>=9?"These are strategic areas of work. A participant can support more than one region.":"Review these prospects before outreach. Check grant windows and eligibility in each profile.";
      }
      const group=(title,rows)=>rows.length?'<h3 class="kicker groupTitle">'+title+'</h3>'+rows.map(priorityLine).join(""):"";
      const queue=f===0?group("Due today or overdue",dueNow)+group("Saved actions without a due date",list.filter(r=>r.action&&!activeDue(r)))+group("Suggested next steps",list.filter(r=>!r.action&&!activeDue(r)))+group("Coming up",ordered.filter(r=>r.date>today()&&!r.done&&r.action).sort((a,b)=>compare(a,b,"due")).slice(0,3)):list.map(priorityLine).join("");
      return summary+'<div class="targets">'+sources+'</div><div class="briefTitle"><h3>'+heading+'</h3><p>'+safe(help)+'</p></div>'+
        (queue||'<p class="next">No active opportunities in this selection.</p>')+
        '<details class="basis"><summary>How these priorities work</summary><p>Research fit, documented activity and access inform the initial review order. Saved relationships and progress can lift a prospect. Holds and contact stops are excluded. Grant dates need verification. These are research priorities, not funding probabilities. Artist fees and historical earnings do not establish net worth or investment intent.</p></details>';
    }
    function plan(){
      const total=(rows,key)=>rows.reduce((sum,r)=>sum+r[key],0);
      const remaining=(rows)=>Math.max(0,185000-total(rows,"committed"));
      const cards=funding().map((label,i)=>{
        const rows=roster.filter(r=>r.bucket===label);
        const pledged=total(rows,"committed"),inHand=total(rows,"received"),scenario=rows.filter(r=>r.include&&eligible(r)).reduce((sum,r)=>sum+Math.max(0,r.amount-r.committed),0);
        return '<article><p class="kicker">'+label+'</p><h3>US$185,000</h3><progress aria-label="'+label+' committed" value="'+Math.min(185000,pledged)+'" max="185000"></progress><dl>'+
          detail("Proposed",fmt(total(rows,"amount")))+detail("Committed",fmt(pledged))+detail("Received",fmt(inHand))+detail("To secure",fmt(remaining(rows)))+
          detail("Scenario gap",fmt(Math.max(0,remaining(rows)-scenario)))+'</dl>'+button("lens-"+(6+i),"Review "+label+" "+icon("next"),"actionLink")+'</article>';
      }).join("");
      const rows=roster.filter(r=>r.amount||r.committed);
      return '<div class="rail intro"><div><p class="kicker">Funding · USD</p><h2 class="sectionTitle">US$555,000</h2></div><p class="lede">Three equal funding targets · '+fmt(total(roster,"received"))+' received</p></div>'+
        '<div class="targets planTargets">'+cards+'</div><p class="lede">Commitments include funds already received. Each source has its own target. Proposed shares are capped at 11.1% across the raise, subject to review.</p>'+funnel()+
        '<div class="rail section"><h3 class="minor">Model a scenario</h3>'+button("screen-2","Open directory "+icon("next"),"actionLink")+'</div>'+
        '<p class="lede">Select a proposal to see the gap if it succeeds. Only the amount above its existing commitment counts. Holds and contact stops are excluded from scenarios.</p>'+
        (rows.map(r=>'<div class="planline"><input class="box" type="checkbox" aria-label="Include '+r.name+'" data-field="include" data-index="'+indexOf(r)+'" '+(r.include?'checked ':'')+(!eligible(r)||!r.amount?'disabled':'')+'>'+button("profile-"+indexOf(r),r.name+" · "+r.bucket,"actionLink")+'<span>'+amount(r)+'</span></div>').join("")||'<p class="next">Set a proposed amount in a profile to start modelling.</p>')+
        '<div class="trail">'+button("lens-5","PhD &amp; scientific research sponsorship "+icon("next"),"actionLink")+theory()+'</div>';
    }
    const phaseName=i=>i===4?"Computer vision":gates[i][0];
    const phaseTitle=i=>i===4?"Optional · Computer vision":gates[i][0]+" · "+gates[i][1];
    function splitFields(r){
      return '<details class="phaseSplit full"><summary>Allocate by phase</summary><p>Assign part or all of the amounts above in USD. Include payments received in the committed amount.</p>'+
        '<div class="splitRow"><span>USD</span><span>Committed</span><span>Received</span></div>'+
        gates.map((g,i)=>'<div class="splitRow"><span>'+phaseName(i)+'</span>'+["committed","received"].map((key,j)=>
          '<input aria-label="'+phaseName(i)+' '+key+' USD" type="number" min="0" max="100000000" inputmode="numeric" data-part="'+i+'-'+j+'" value="'+(r.phaseAmounts?.[i]?.[j]||"")+'" placeholder="0">').join("")+'</div>').join("")+
        '<output role="status"></output></details>';
    }

    function extraFields(r){
      const select=(key,label,list)=>'<label>'+label+'<select name="'+key+'">'+options(list,r[key])+'</select></label>';
      const number=(key,label,max=100000000)=>'<label>'+label+'<input type="number" name="'+key+'" min="0" max="'+max+'" value="'+(r[key]||"")+'" placeholder="0"></label>';
      const choices=[["","No route recorded"],["Jo","Jo"],["Ben","Ben"],...roster.filter(d=>d!==r).sort((a,b)=>compare(a,b,"name")).map(d=>[d.key,d.raw])];
      return select("bucket","Funding source",funding())+select("instrument","Proposed terms",terms)+number("committed","Committed USD incl. received")+number("received","Received USD")+
        select("relationship","Relationship",links)+'<label>Introduction via<select name="via">'+choices.map(([k,v])=>'<option value="'+safe(k)+'" '+(k===r.via?'selected':'')+'>'+safe(v)+'</option>').join("")+'</select></label>'+
        (r.artist?number("shows","Shows per year · scenario",366):"");
    }

    // Local what-if model. No study data, approvals or payment instructions are persisted.
    let budget,phase=0,vision=false,passed=[false,false,false,false,false],counts=[0,0,0,0];
    const gates=[
      ["Phase 0","Prototyping","50–100","Phase 0 · Prototyping","Can we build a working, non-invasive prototype that uses cardiovascular signals to personalise music? Assess integration and technical feasibility. N = 50–100 is provisional. Doctoral preparation runs in parallel.","M2 12h4l3-8 5 16 3-8h5"],
      ["Phase 1","Validation","10","Phase 1 · Validation","Can we deliver the experience safely and collect reliable measurements? Review full workflow completion, safety and data quality before considering Phase 2.","M9 3h6M10 3v7L4 20h16l-6-10V3M7 15h10"],
      ["Phase 2","Efficacy","50","Phase 2 · Efficacy","Is there early evidence of a difference between the four groups? This pilot informs the larger trial. Review the agreed statistical and signal criteria with the research team before progressing.","M3 20V4m0 16h18M6 16l5-6 4 2 6-8"],
      ["Phase 3","Scalability & repeatability","100","Phase 3 · Scalability & repeatability","Does the effect hold in a larger group, and can we deliver the study consistently? The trial assesses efficacy. Wider adoption and independent replication require further evidence. N = 100 is a planning target, subject to a formal power calculation. Review the final evidence, safety and outcomes.","M5 3h14v18H5zM8 8h8m-8 4h5m-5 4h7"],
      ["Optional","Computer vision","Subset","Hyperspectral imaging · optional Phase 1 research","If hyperspectral imaging shows a signal above noise that supports accurate, repeatable inference of OXTR gene transcription, the team can review the next investment. We will look first to available funds within the US$555,000 target, then explore additional funding if needed.","M2 12Q12-3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0"]
    ];
    const ok=i=>i===4||Number.isInteger(counts[i])&&counts[i]>=[50,10,50,100][i]&&counts[i]<=10000;
    const recordTypes={protocol:"Study plan",registration:"Trial registration",synapse:"Synapse dataset",publication:"DeSci Publish or journal",proof:"Archive proof"};
    const recordStates={verified:"Verified",review:"In review",attention:"Needs attention"};
    const decisions={unlocked:"Unlocked",pending:"Pending",hold:"On hold"};
    const phaseRows=i=>(evidence||[]).filter(x=>Number(x.phase)===i);
    function resultLabel(key){
      return '<span class="phaseSignal '+key+'">'+MatrixInsights.labels[key]+'</span>';
    }
    function measured(phaseIndex){
      return MatrixInsights.performance(assessments,phaseIndex);
    }
    function evidencePanel(){
      const {measures,status:overall}=measured(phase);
      const performance=measures.map(({question,row,status})=>
        '<div class="resultLine"><span>'+question+'</span>'+resultLabel(status)+
        (row?'<p>'+safe(row.observed)+' · Target '+safe(row.target)+'</p><small>'+safe(row.reason)+' '+source(row.link,"Results · "+row.revision)+'</small>':"")+'</div>'
      ).join("");
      const pending=(assessments||[]).filter(r=>Number(r.phase)===phase&&!r.assessed);
      const entries=phaseRows(phase),decision=entries.find(r=>r.kind==="decision");
      const title=phase===0?"Prototype performance":phase===4?"Computer vision performance":phase===2?"Intervention efficacy":phase===1?"Validation and participant outcomes":"Repeatability and participant outcomes";
      const heading='<div class="phasePerformance"><h5>'+title+'</h5>'+performance+
        (phase===2&&measures.every(m=>m.row)&&overall==="unknown"?'<small>Compare both measures from the same study version for an overall result.</small>':'')+'</div>';
      if(!Array.isArray(evidence))return heading+'<p class="compact">Study links unavailable.</p>';
      const files=entries.filter(x=>x.kind!=="decision").map(x=>
        '<p class="evItem">'+source(x.link,(recordTypes[x.kind]||"Record")+" · "+x.revision)+'<small>'+safe(recordStates[x.status]||"Check review")+' · '+safe(x.day)+' · '+(Number(x.shared)?"Cleared for investors":"Internal")+'</small></p>').join("");
      const providers=[
        ["synapse","Sage Bionetworks · Synapse","https://www.synapse.org/Synapse:syn78380796"],
        ["desci","DeSci Publish · IPFS","https://universalmind.tv/informatics/read/provenance.html#desci"]
      ].map(([kind,title,url])=>{
        const scan=publications.find(x=>x.provider===kind);
        return '<div class="evItem">'+source(url,title)+
          (scan?'<small class="feedCheck">'+safe(scan.checked)+' Sydney · '+(scan.status==="complete"?Number(scan.eligible)+" public matches":scan.status==="partial"?"Partial check":"Feed unavailable")+'</small>':"")+
          source("https://universalmind.tv/informatics/read/archive/20261026/"+kind+"-verification.json.txt","Archive receipt")+'</div>';
      }).join("");
      const options=measures.map(m=>'<option value="'+m.key+'">'+m.question+'</option>').join("");
      const panelTitle=phase===0?"Prototype results":phase===4?"Computer vision results":"RCT results";
      return heading+'<details class="evPanel"><summary>'+panelTitle+' · evidence and review'+(pending.length?' ('+pending.length+' awaiting review)':'')+'</summary>'+
        '<p class="compact">Only reviewed outcomes set the colours. Funding · '+safe(decisions[decision?.status]||"No decision recorded")+'</p>'+
        pending.map(r=>'<p class="evItem">'+safe(MatrixInsights.measures[r.metric])+' · '+safe(MatrixInsights.labels[r.outcome])+' · '+source(r.link,"Version "+r.revision)+' · Awaiting review</p>').join("")+files+
        '<details class="evAdd"><summary>Add results or a study link</summary>'+
        '<p class="fine">Use aggregate findings only. Leave out participant details and private access codes.</p>'+
        '<form class="evForm"><label class="full">Outcome to assess<select name="metric"><option value="">Study link only</option>'+options+'</select></label>'+
        '<fieldset class="findingFields full" hidden disabled><label>Result<select name="outcome" required><option value="">Choose an outcome</option><option value="success">Success</option><option value="mixed">Mixed or inconclusive</option><option value="failure">Failure</option></select></label>'+
        '<label>Agreed target<input name="target" required maxlength="240"></label><label>Observed result<input name="observed" required maxlength="240"></label>'+
        '<label class="full">What does it mean?<input name="reason" required maxlength="300"></label></fieldset>'+
        '<label>Source<select name="kind">'+["publication","synapse","protocol","registration","proof"].map(k=>'<option value="'+k+'">'+recordTypes[k]+'</option>').join("")+'</select></label>'+
        '<label>Study record URL<input type="url" required name="link" maxlength="480" placeholder="https://" autocomplete="off"></label>'+
        '<label>Version<input required name="revision" pattern="[A-Za-z0-9._\\-]{1,32}" maxlength="32" placeholder="v1"></label>'+
        '<button type="submit" class="solid">Save for review</button><output role="status"></output></form></details>'+
        '<details class="evAdd"><summary>Synapse and DeSci source checks</summary>'+providers+'</details></details>';
    }

    async function submitEvidence(form){
      if(busy)return;
      const output=form.querySelector("output");
      const {metric,kind,link,revision,...fields}=Object.fromEntries(new FormData(form));
      const data={phase,kind,link,revision,...(metric?{finding:{metric,...fields}}:{})};
      busy=true;output.textContent="Saving…";form.querySelector("button").disabled=true;
      try{
        const res=await fetch(endpoint+"?route=evidence",{method:"POST",headers:{"Content-Type":"application/json","X-Matrix-Token":token},body:JSON.stringify(data)});
        if(res.status===403){clear();return}
        const reply=await res.json();
        if(!res.ok||!Array.isArray(reply.evidence)){output.textContent=reply.message||"Check the source, version and assessment fields.";return}
        assessments=reply.assessments;
        evidence=reply.evidence;render();
        $(".evPanel").open=true;
        status.textContent="Saved for review";
        $(".evPanel").scrollIntoView({block:"nearest"});
      }catch{output.textContent="Unable to confirm the record. Check the link, type and version, then try again."}
      finally{busy=false;form.querySelector("button").disabled=false;}
    }
    function funnel(){
      const costs=budget.usd,price=i=>"US"+fmt(costs[i]);
      const eligibleGate=i=>i===0||i===1||i===4&&vision||i===2&&passed[1]||i===3&&passed[1]&&passed[2];

      const selected=gates[phase], amount=costs.slice(1,vision?5:4).reduce((a,b)=>a+b,0);
      const next=phase===1?2:phase===2?3:null;
      const gate=(g,i)=>button("gate-"+i,'<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="'+g[5]+'"/></svg><small>'+g[0]+'</small><strong>'+g[1]+'</strong><span>'+(i===4?'Phase 1 subset':'N = '+g[2])+'</span><b>'+price(i)+'</b>'+resultLabel(measured(i).status),"fundGate g"+i,pressed(i===phase));
      return '<section class="funnel" aria-label="Research funding stage gates"><div class="rail"><div><p class="kicker">Research budget · planning scenario</p><h3 class="minor">Research stage gates</h3></div>'+
        '<label class="optionCam"><input class="box" type="checkbox" data-vision '+(vision?'checked':'')+'>Include optional computer vision</label></div>'+
        '<p class="lede">Select a phase to explore its budget and review criteria. The funnel widens as the clinical study progresses. Phase 0 is separate corporate research.</p>'+
        '<div class="gateScroll"><div class="gateFlow">'+gates.slice(0,4).map(gate).join("")+'</div></div>'+
        '<div class="gateInfo">'+gate(gates[4],4)+'<div class="gateText" aria-live="polite"><h4>'+selected[3]+' · '+price(phase)+'</h4>'+evidencePanel()+'<p>'+selected[4]+'</p>'+
        (phase===4&&!vision?'<p>Include the option above to model its cost.</p>':!eligibleGate(phase)?'<p>Review Phase '+(phase-1)+' first. Count and milestone review are both required.</p>':
        '<div class="cluster">'+(phase===4?'':'<label>Participants in scenario <input data-count type="number" min="0" max="10000" step="1" value="'+counts[phase]+'"></label>')+
        '<label><input type="checkbox" class="box" data-pass '+(passed[phase]?'checked ':'')+(ok(phase)?'':'disabled')+'>'+(phase===4?'Model a reliable signal':'Model successful review')+'</label></div>'+
        '<p class="outcome">'+(passed[phase]?(next?'Next proposed release · '+price(next)+' for Phase '+next:phase===4?'Further funding review · amount to confirm':phase===0?'Prototype review complete in this scenario. Clinical funding has its own approvals.':'Final review in this scenario.'):(next?'A successful review opens '+price(next)+' for Phase '+next+'.':'Awaiting review in this scenario.'))+'</p>')+'</div></div>'+
        '<div class="rail"><div><p class="kicker">Clinical research'+(vision?' + computer vision':'')+'</p><h3 class="minor">US'+fmt(amount)+'</h3></div><div><p class="kicker">Including Phase 0</p><h3 class="minor">US'+fmt(amount+costs[0])+' of US$555,000</h3></div>'+button("resetgates","Reset scenario","thin")+'</div>'+
        '<p class="lede fine">Illustrative estimates within the raise. Clinical release requires funding, ethics, protocol and milestone approvals. This simulation saves no decisions. '+safe(budget.source)+' · '+safe(budget.date)+' · US$'+Number(budget.rate).toFixed(6)+' per A$1. Phase 0 is budgeted in USD.</p></section>';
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
      const sorter='<label class="sorter">Sort by <select data-sort>'+Object.entries(orderings).map(([v,l])=>'<option value="'+v+'" '+(state.sort===v?'selected':'')+'>'+l+'</option>').join("")+'</select></label>';
      return '<div class="rail fbar "><div class="filters" role="group" aria-label="Participation">'+category+'</div>'+(state.screen===6?"":sorter)+'<label class="finder">'+icon("search",15)+'<input autocomplete="off" maxlength="180" aria-label="Search participants or contacts" type="search" placeholder="Search names or email" data-type="search" value="'+safe(query())+'"></label></div>'+(["annual","fee"].includes(state.sort)?financialHint():"");
    }
    const noResults=()=>'<div class="empty">No matches. '+button("reset","Clear filters","actionLink")+'</div>';
    function pipeline(){
      const matches=ids();
      if(!matches.length)return noResults();
      if(!matches.includes(state.id))state.id=matches[0];
      const r=roster[state.id],i=state.id;
      let rows=matches.map(n=>{
        const d=roster[n];
        return button("pick-"+n,participant(n)+'<span>'+metric(d)+'<small>'+stages[d.stage]+'</small>'+'</span><span>'+(due(d))+'</span>',"line",pressed(n===i));
      }).join("");
      const pager=state.zen?'<div class="pager">'+button("prev",icon("back"),"",'aria-label="Previous participant"')+'<span class="compact">'+(matches.indexOf(i)+1)+' / '+matches.length+'</span>'+button("next",icon("next"),"",'aria-label="Next participant"')+'</div>':"";
      return '<div class="split">'+(state.zen?"":'<div class="list"><div class="line tHead"><span>Participant</span><span>'+orderings[state.sort]+'</span><span>Due</span></div>'+rows+'</div>')+
        '<article class="side" aria-live="polite"><div class="rail"><p class="kicker"><span class="violet">'+labels[r.group]+'</span> &nbsp; / &nbsp; '+r.sector+'</p>'+pager+'</div>'+
        '<h2>'+r.name+'</h2><p class="lede">'+r.contact+' · '+r.who+'</p>'+
        '<dl class="facts"><div><dt>Participation</dt><dd>'+r.route+'</dd></div><div><dt>Proposed amount</dt><dd>'+amount(r)+'</dd></div></dl>'+
        nextStep(r,i)+'<div class="trail">'+button("profile-"+i,"View profile "+icon("up",15),"solid")+(r.stop?"":button("compose",icon("mail",17)+" Preview email","thin"))+'</div></article></div>';
    }
    function directory(){
      if(!ids().length)return noResults();
      return '<div class="list directory"><div class="allrow tHead"><span>Participant</span><span>'+orderings[state.sort]+'</span><span>Participation</span><span></span></div>'+
        ids().map(i=>{
          const r=roster[i];
          const summary='<span>'+metric(r)+'<small>'+r.contact+'</small></span><span>'+labels[r.group]+'<small>'+r.route+(r.artist?' · Performance':'')+'</small></span>';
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
    function related(id){
      return MatrixInsights.connections(roster,roster.find(r=>r.key===id),eligible);
    }
    function introductions(){
      const list=related(roster[state.id].key);
      return list.length?'<details class="matrixRoutes"><summary>Introductions · '+list.length+'</summary><div class="routeList">'+list.map(c=>{
        const note=safe(c.name+" · "+c.links.map(l=>l.text).join(" · "));
        return c.id?button("profile-"+roster.findIndex(r=>r.key===c.id),note+" "+icon("up",14),"actionLink"):"<p>"+note+"</p>";
      }).join("")+'</div></details>':"";
    }
    let graphState=null, graphOrigin={screen:7,lens:0,profile:false};
    function exitGraph(){
      Object.assign(state,graphOrigin);
      graphState=null;
      render();
      $(".tabs [data-go=screen-1]").focus({preventScroll:true});
      window.scrollTo(0,0);
    }
    function network(){
      return `<um-matrix-network data-mode="network">
        <div class="mapBar">
          <button type="button" data-leave-map aria-label="Back to Matrix" title="Back to Matrix (Esc)">${icon("back",19)}Matrix</button>
          <span data-results role="status"></span>
          <button type="button" data-find-map aria-label="Search and filter participants" aria-expanded="false" aria-controls="mapSearch" title="Search and filter participants (/)">${icon("search",18)}<span>Search &amp; filter</span></button>
        </div>
        <div id="mapSearch" hidden>
          <label class="finder">${icon("search",17)}<input type="search" placeholder="Search participants" aria-label="Search participants" maxlength="160"></label>
          <div class="filters" role="group" aria-label="Participation"></div>
          <div data-empty hidden>No matches. <button type="button" class="actionLink">Clear filters</button></div>
          <div data-hits></div>
        </div>
        <section class="participation-network" data-network aria-label="Interactive prospective strategic ecosystem"><span data-network-count hidden></span><div class="network-stage"><svg data-network-svg viewBox="0 0 1200 660" role="group" aria-label="Interactive participant network. Drag nodes or the canvas, scroll to zoom, or select a participant to explore relationships." tabindex="0"><defs><radialGradient id="sector-halo"><stop offset="0" stop-color="#b398ff" stop-opacity=".52"/><stop offset=".35" stop-color="#9454ff" stop-opacity=".2"/><stop offset="1" stop-color="#9454ff" stop-opacity="0"/></radialGradient></defs><g data-world><g data-edges></g><g data-nodes></g></g></svg><div class="network-controls" role="group" aria-label="Network controls"><button data-zoom="in" title="Zoom in" aria-label="Zoom in"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 8h12M8 2v12" stroke="currentColor"/></svg></button><button data-zoom="out" title="Zoom out" aria-label="Zoom out"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 8h12" stroke="currentColor"/></svg></button><button data-fit title="Fit whole graph" aria-label="Fit whole graph">${icon("zen",19)}</button><button data-network-motion aria-pressed="false">Pause motion</button></div></div><p class="network-instructions">Drag to explore · Scroll or pinch to zoom · Select a participant</p><p class="network-explanation">Connections show prospective alignment with Universal Mind and shared categories.</p><div class="network-sector-selection" data-sector-selection hidden><div><h2 data-sector-title></h2><button data-clear-sector aria-label="Clear sector selection">Show all</button></div><ul data-sector-list></ul></div></section>
      </um-matrix-network>`;
    }
    function mountGraph(){
      const graph=$("um-matrix-network");
      if(!graph)return;
      const items=roster.map(r=>({...r.networkItem,id:r.key,short:r.raw,name:r.networkItem?.name||r.raw,route:r.networkItem?.route||r.instrument,
        sector:r.networkItem?.sector||"music",category:r.bucket,artist:r.artist}));
      graph.mount(items,sectors,labels,(id,view)=>{
        graphState=view;state.id=roster.findIndex(r=>r.key===id);state.focus=0;state.profile=true;
        render();$(".proTitle h2").setAttribute("tabindex","-1");$(".proTitle h2").focus({preventScroll:true});window.scrollTo(0,0);
      },graphState,related);
      graph.querySelector("[data-leave-map]").addEventListener("click",exitGraph);
      if(!graph.trail.length)graph.svg.focus({preventScroll:true});
    }

    const selectedPatterns=()=>window.MatrixPatterns.segments(ids().map(i=>roster[i]),
      new Intl.DateTimeFormat('sv-SE',{timeZone:'Australia/Sydney'}).format(new Date()),stages);
    function patterns(){
      const s=selectedPatterns();
      if(!s.all.length)return noResults();
      const group=(name,members)=>'<details class="patternGroup"><summary>'+safe(name)+'<b>'+members.length+'</b></summary>'+
        members.map(r=>button('profile-'+roster.indexOf(r),r.name+'<small>'+safe(r.owner)+' · '+stages[r.stage]+'</small>','patternMember')).join('')+'</details>';
      const column=(label,groups)=>'<section><h3 class="kicker">'+label+'</h3>'+groups.map(([name,members])=>group(name,members)).join('')+'</section>';
      return '<section class="matrixPatterns">'+button("screen-7","Back to Strategy","actionLink")+'<h2 class="sectionTitle">Patterns.</h2><p class="lede">'+s.active.length+' of '+s.all.length+' selected profiles after excluding holds and contact stops.</p>'+
       '<div class="detailGrid">'+column('Follow-up',[['Due today or overdue',s.due],['No lead assigned',s.unassigned],['No open next action',s.missing],['Shared contact route',s.shares]])+
       column('Sector and stage',s.pairs)+column('Lead',s.byOwner)+column('Shared routes',s.routes.map(([,members],i)=>['Route '+(i+1),members]))+'</div>'+
       '<p class="next">Profiles can appear in several groups. A shared inbox alone does not confirm an introduction.</p></section>';
    }
    function assistantSaved(name,result){
      if(name==='update_opportunity'){
        const row=roster.find(r=>r.key===result.id);
        if(row){Object.assign(row,result.saved,{revision:result.revision});row.group=labels.indexOf(row.bucket);}
      }else if(name==='save_grant'&&Array.isArray(savedGrants)){
        savedGrants=[result.saved,...savedGrants.filter(g=>g.id!==result.saved.id)]
          .sort((a,b)=>(a.deadline||'9999').localeCompare(b.deadline||'9999'));
      }else if(name==='propose_evidence'){
        fetch(endpoint,{cache:'no-store'}).then(r=>r.ok?r.json():null).then(data=>{
          if(data){assessments=data.assessments;evidence=data.evidence;render();}
        }).catch(()=>{status.textContent='Refresh to see the latest evidence.'});
      }
      render();
    }
    window.matrixLocalAnswer=async question=>{
      const explicit=/^\s*(?:hey\s+)?matrix\s*[,:\u2014-]/i.test(question);
      const edit=/\b(?:set|edit|update|assign|move|mark|save|change|add|record|submit|log|schedule|reschedule|put)\b/i.test(question)&&
        /\b(?:matrix|record|grant|stage|proposal|pipeline|follow[- ]?up|owner|next action|due date|commitment|committed|received|evidence|opportunity|on hold|lead)\b/i.test(question);
      if(explicit||edit)return window.matrixAssistant(question,token,assistantSaved);
      const answer=fundingAnswer(question)||window.MatrixPatterns.answer(question,selectedPatterns());
      if(!answer)return /\b(?:matrix|crm|saved grants?|next action|follow[- ]?up|due date)\b/i.test(question)
        ?window.matrixAssistant(question,token,assistantSaved):null;
      const ok=await fetch(endpoint+'?route=status',{cache:'no-store'}).then(r=>r.ok?r.json():null);
      if(!ok?.active){clear();throw Error('Matrix access has ended.')}
      return {answer,sources:[],local:true};
    };
    window.addEventListener("pagehide",()=>{delete window.matrixLocalAnswer;window.UniversalOneResearch?.resetAccess()});
    const guide=[
      "See where each conversation stands, who is responsible and when to follow up.",
      "Explore all six sectors. Select a name to see its relationships and open the profile.",
      "Search everyone in the CRM and compare profiles, funding amounts and contact details.",
      "See how much we need, what is committed and what each research phase costs.",
      "Preview a personalised email for a contact. Sending is disabled.",
      "See team roles and follow-up tasks, who owns them and when they are due.",
      "Look for shared contacts, overdue actions and gaps in the current selection.",
      "Start with Today. See who to approach next, why they fit and what to do.",
      "See the grant agent’s daily findings, deadlines and ranked opportunities."
    ];
    const tabBar=$(".tabs");
    const tip=document.createElement("div");
    tip.className="tabHelp";tip.id="matrix-tab-help";tip.hidden=true;tip.setAttribute("role","tooltip");
    tabBar.append(tip);
    let dismiss, touchTab=false;
    function hideHelp(){
      clearTimeout(dismiss);tip.hidden=true;
      tabBar.querySelector("[aria-describedby=matrix-tab-help]")?.removeAttribute("aria-describedby");
    }
    function describe(el){
      if(!el)return;
      const idx=Number(el.dataset.go.split("-")[1]);
      hideHelp();tip.textContent=guide[idx];tip.hidden=false;
      el.setAttribute("aria-describedby",tip.id);
      tip.style.left=Math.max(0,Math.min(el.offsetLeft,tabBar.clientWidth-tip.offsetWidth))+"px";
    }
    const tabOf=e=>e.target.closest("nav [data-go^=screen]");
    tabBar.addEventListener("pointerover",e=>{if(e.pointerType==="mouse")describe(tabOf(e))});
    tabBar.addEventListener("pointerout",e=>{if(e.pointerType==="mouse"&&tabOf(e)&&!tabOf(e).contains(e.relatedTarget))hideHelp()});
    tabBar.addEventListener("focusin",e=>{if(e.target.matches(":focus-visible"))describe(tabOf(e))});
    tabBar.addEventListener("focusout",hideHelp);
    root.addEventListener("pointerdown",e=>{hideHelp();touchTab=e.pointerType==="touch"&&!!tabOf(e)});
    root.addEventListener("keydown",e=>{touchTab=false;if(e.key==="Escape")hideHelp()});
    // Standalone reading surface. Leave the live view mounted to preserve unsaved edits and scroll.
    function quietMode(){
      const d=document.createElement("dialog");
      d.className="quietRoom";
      // Universal One follows the active dialog. Redraw only this panel, never its siblings.
      const panel=document.createElement("div");panel.className="quietPanel";d.append(panel);
      d.setAttribute("aria-label","Zen dashboard");
      const s=state.screen, current=roster[state.id];
      const grants=s===7&&state.lens===2;
      const selected=Array.from(work.querySelectorAll(".opLine [data-go^=profile]"),n=>roster[Number(n.dataset.go.split("-")[1])]);
      const list=state.profile?[current]:s===3?gates:grants?grantRows():s===7&&selected.length?[...new Set(selected)]:s===5?roster.filter(r=>r.action&&!r.done&&eligible(r)).sort((a,b)=>compare(a,b,"due")):ids().map(i=>roster[i]);
      let pos=Math.max(0,list.indexOf(grants?grantSelection:current));
      if(!state.profile&&s===3)pos=phase;
      const graph=$("um-matrix-network"),resume=graph&&!graph.paused;
      if(resume){graph.paused=true;graph.animate()}
      let overview=true, destination=null;
      const dueNext=roster.filter(r=>eligible(r)&&r.action&&!r.done&&r.date).sort((a,b)=>compare(a,b,"due"))[0];
      const priority=dueNext||roster.filter(eligible).sort((a,b)=>compare(a,b,"priority"))[0];
      const plan=MatrixInsights.capital(roster,budget.usd);
      let selectedPhase=plan.focus.index,fullRaise=false;
      const total=(key,rows=roster)=>rows.reduce((v,r)=>v+r[key],0);
      const meter=(name,committed,received,target)=>
        '<div class="zenMeter"><progress aria-label="'+name+' committed" value="'+Math.min(committed,target)+'" max="'+target+'"></progress>'+
        '<progress aria-label="'+name+' received" value="'+Math.min(received,target)+'" max="'+target+'"></progress></div>';
      const showSnapshot=()=>{
        const item=fullRaise?{target:555000,committed:total("committed"),received:total("received")}:plan.stages[selectedPhase];
        const {target,committed,received}=item;
        const gap=Math.max(0,target-committed);
        const title=fullRaise?"Full raise":phaseTitle(selectedPhase);
        const subject=fullRaise?"Raise":selectedPhase===0?"Prototype":phaseName(selectedPhase);
        const headline=received>=target?subject+" funded":!gap?"Target reached":
          'US'+fmt(gap)+' <span>'+(plan.unassigned&&!fullRaise?'remaining':'to secure')+'</span>';
        const note=received>=target?"US"+fmt(target)+" target met.":
          !gap?"US"+fmt(committed-received)+" awaiting payment.":
          !fullRaise&&plan.unassigned?"US"+fmt(plan.unassigned)+" in general commitments remains unallocated.":
          !fullRaise&&selectedPhase===0?"One benefactor can fund the prototype, or several can share it.":
          !fullRaise&&selectedPhase===plan.focus.index&&selectedPhase>0?phaseName(selectedPhase-1)+" funded.":"";
        const tabs=gates.map((_,i)=>{
          const status=measured(i).status;
          const signal=["success","mixed","failure"].includes(status)?resultLabel(status):"";
          return '<button data-phase="'+i+'" '+pressed(!fullRaise&&i===selectedPhase)+'>'+phaseName(i)+signal+'</button>';
        }).join("");
        const shares=fullRaise?'<div class="quietShares">'+funding().map(name=>{
          const rows=roster.filter(r=>r.bucket===name);
          const amount=total("committed",rows);
          return '<div><span>'+name+'</span>'+meter(name,amount,total("received",rows),185000)+
            '<small>'+fmt(amount)+' of $185,000</small></div>';
        }).join("")+'</div>':"";
        const outcome=fullRaise?"":'<button data-outcome>Research outcome '+resultLabel(measured(selectedPhase).status)+' '+icon("up",15)+'</button>';
        const priorityRow=priority?'<div class="quietPriority"><div><p class="kicker">'+(dueNext?'Next follow-up · '+safe(priority.date):'Next priority')+'</p><h3>'+priority.name+'</h3></div>'+
          '<p>'+safe(step(priority))+'</p><button class="actionLink" data-priority>Open next step '+icon("next")+'</button></div>':"";
        return '<section class="quietSummary" aria-label="Funding dashboard">'+
          '<div class="zenPhases" role="group" aria-label="Funding view">'+tabs+
            '<button data-raise '+pressed(fullRaise)+'>Full raise · US$555,000</button></div>'+
          '<div class="zenGoal" aria-live="polite"><div><p class="kicker">'+title+'</p><h2>'+headline+'</h2></div><canvas aria-hidden="true"></canvas></div>'+
          meter(title,committed,received,target)+
          '<div class="zenTotals"><span>'+fmt(committed)+' committed'+(gap&&committed?' of '+fmt(target):'')+'</span><span>'+fmt(received)+' received</span></div>'+
          (note?'<p class="zenNote">'+note+'</p>':'')+shares+
          (!fullRaise?'<div class="zenLinks">'+outcome+(gap?'<button class="actionLink" data-benefactors>Explore benefactors '+icon("next")+'</button>':'')+'</div>':'')+
          priorityRow+'</section>';
      };
      // Draw a still frame of the Matrix masthead. The hairline alone measures progress.
      const sizeWave=new ResizeObserver(entries=>{
        for(const {target,contentRect:{width,height}} of entries){
          if(!target.isConnected||!width||!height)continue;
          const context=target.getContext("2d");
          if(!context)continue;
          target.width=Math.round(width*D);target.height=Math.round(height*D);
          context.scale(D,D);wave(2.4,context,width,height);
        }
      });

      const draw=()=>{
        const r=list[pos];
        const title=!r?"Nothing pending":Array.isArray(r)?safe(r[1]):r.name;
        const copy=!r?"":Array.isArray(r)?safe(r[4]):safe(r.action&&!r.done?r.action:step(r));
        const label=!r?"":Array.isArray(r)?r[0]+" · US"+fmt(budget.usd[pos]):safe(r.bucket)+(r.date&&!r.done?" · "+safe(r.date):"");
        const url=grants&&r&&!Array.isArray(r)?grantFact(r)?.url||r.brief.url:"";
        const action=!r?"":url?source(url,"Check eligibility"):'<button class="actionLink" type="button" data-zen-act>'+
          (Array.isArray(r)?"Review this phase":!eligible(r)?"View profile":r.action&&!r.done?"Review follow-up":"Plan next step")+' '+icon("next")+'</button>';
        sizeWave.disconnect();
        d.classList.toggle("showOverview",overview);
        const brand=overview?'<span class="zenBrand wordmark"><img src="'+flower+'" alt="" width="27" height="27"><span>universal<b>mind</b></span></span>':"";
        panel.innerHTML='<div class="quietHead"><button data-overview>'+(overview?icon("zen",17)+' Focus':'Zen dashboard')+'</button>'+brand+'<button type="button" class="quietExit" data-exit>Exit Zen</button></div>'+
          (overview?showSnapshot():'<article aria-live="polite"><p class="kicker">'+label+'</p><h2>'+title+'</h2><p class="quietAction">'+copy+'</p><div class="zenAct">'+action+'</div></article>'+
          (list.length>1?'<div class="quietNav"><button data-shift="-1" aria-label="Previous">'+icon("back",19)+'</button><span>'+(pos+1)+' / '+list.length+'</span><button data-shift="1" aria-label="Next">'+icon("next",19)+'</button></div>':""));
        if(overview)sizeWave.observe(panel.querySelector(".zenGoal canvas"));
      };
      function move(delta){if(overview||list.length<2)return;pos=(pos+list.length+delta)%list.length;draw();d.querySelector('[data-shift="'+delta+'"]').focus({preventScroll:true})}
      d.addEventListener("click",e=>{
        if(e.target.closest("[data-exit]"))d.close();
        if(e.target.closest("[data-overview]")){
          overview=!overview;draw();d.scrollTop=0;panel.querySelector("[data-overview]").focus({preventScroll:true});return;
        }
        const view=e.target.closest("[data-phase],[data-raise]");
        if(view){
          fullRaise=view.hasAttribute("data-raise");
          if(!fullRaise)selectedPhase=Number(view.dataset.phase);
          draw();panel.querySelector('.zenPhases [aria-pressed=true]').focus({preventScroll:true});return;
        }
        if(e.target.closest("[data-outcome],[data-benefactors]")){
          const research=!!e.target.closest("[data-outcome]");
          destination=()=>{
            if(research){phase=selectedPhase;setScreen(3)}
            else{setScreen(7);state.lens=6}
            render();
            const target=research?$(".fundGate[aria-pressed=true]"):$('[data-go="lens-6"]');
            target?.scrollIntoView({block:"center"});target?.focus({preventScroll:true});
          };
          d.close();return;
        }
        if(e.target.closest("[data-zen-act],[data-priority]")){
          const r=overview?priority:list[pos];
          destination=()=>{
            if(Array.isArray(r)){
              phase=pos;render();$(".gateInfo").scrollIntoView({block:"center"});
              $(".fundGate[aria-pressed=true]")?.focus({preventScroll:true});
            }else{
              if(!state.profile||current!==r){state.profile=true;state.id=indexOf(r);state.focus=0;render()}
              const target=$(".editor [name=action]")||$(".proTitle h2");
              if(target){
                if(target.name==="action"&&!target.value&&eligible(r))target.value=step(r).slice(0,150);
                target.scrollIntoView({block:"center"});target.focus({preventScroll:true});
              }
            }
          };
          d.close();return;
        }
        const nav=e.target.closest("[data-shift]");if(nav)move(+nav.dataset.shift);
      });

      d.addEventListener("keydown",e=>{
        e.stopPropagation();
        if(e.key==="ArrowRight"||e.key==="ArrowLeft"){e.preventDefault();move(e.key==="ArrowRight"?1:-1)}
      });
      const btn=$('.tabs .quiet');
      d.addEventListener("close",()=>{
        sizeWave.disconnect();d.remove();document.body.classList.remove("matrixQuiet");btn.setAttribute("aria-pressed","false");
        if(resume&&graph.isConnected){graph.paused=false;graph.animate()}
        resizeCanvas();destination?.();
      },{once:true});
      hideHelp();draw();studio.append(d);document.body.classList.add("matrixQuiet");
      btn.setAttribute("aria-pressed","true");d.showModal();d.focus({preventScroll:true});
    }

    function render(){
      hideHelp();
      const s=state.screen;
      if(!state.profile){
        const next=new URL(location.href);
        next.searchParams.delete("profile");next.hash="";
        next.searchParams.set("view",s===7&&state.lens===2?"grants":s===6?"strategy":screens[s].toLowerCase().replace(" ","-"));
        if(next.href!==location.href)history.replaceState(null,"",next);
      }
      document.body.classList.toggle("matrixExploring",s===1&&!state.profile);
      studio.classList.toggle("zen",state.zen);
      studio.classList.toggle("inside",state.profile||s!==0);
      $(".tabs nav").innerHTML=[7,8,0,1,2,3,4,5].map(i=>button("screen-"+i,screens[i],"",i===(s===7&&state.lens===2?8:s===6?7:s)?'aria-current="page"':"")).join("");
      const zen=$(".tabs .quiet");
      zen.innerHTML=icon("zen",19)+"Zen dashboard";
      zen.setAttribute("aria-pressed",String(state.zen));
      work.innerHTML=state.profile?profile():s===7?strategy():s===0||s===2||s===6?filterBar()+'<div data-body>'+(s===6?patterns():s===0?pipeline():directory())+'</div>':s===1?network():s===3?plan():s===4?mail():tasks();
      if(state.profile&&$("[data-shows]")&&roster[state.id].shows){$("[data-shows]").value=roster[state.id].shows;$("[data-shows]").dispatchEvent(new Event("input",{bubbles:true}));}
      if(s===1&&!state.profile)mountGraph();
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
        if(!res.ok)throw Error(res.status===422?"Review amounts and terms. Received cannot exceed committed. In-kind support and introductions carry no cash.":res.status===409?"This record changed. Refresh to see the latest version.":"Unable to save. Please try again.");
        Object.assign(r,(await res.json()).saved);r.group=labels.indexOf(r.bucket);
        status.textContent="Saved";
        render();
      }catch(err){status.textContent=err.message; if(!state.profile)render()}
      finally{busy=false;work.inert=false;}
    }
    root.addEventListener("submit",e=>{
      if(e.target.matches(".evForm")){e.preventDefault();submitEvidence(e.target);return}
      if(!e.target.matches(".editor"))return;
      e.preventDefault();
      const fields=Object.fromEntries(new FormData(e.target)),r=roster[state.id];
      for(const k of ["committed","received","shows"])if(k in fields)fields[k]=Number(fields[k]);
      const split=e.target.querySelector(".phaseSplit");
      const amounts=gates.map((_,i)=>[0,1].map(j=>Number(split.querySelector('[data-part="'+i+'-'+j+'"]').value)));
      const [pledged,paid]=[0,1].map(j=>amounts.reduce((v,pair)=>v+pair[j],0));
      if(r.phaseAmounts||pledged||paid){
        const error=amounts.some(([c,r])=>r>c)?"Each phase needs a commitment covering its receipts.":
          pledged>fields.committed||paid>fields.received?"Phase amounts exceed the profile totals above.":
          pledged-paid>fields.committed-fields.received?"Assign the payments already received against these commitments.":"";
        split.querySelector("output").textContent=error;
        if(error){split.open=true;split.querySelector("summary").focus();return}
        fields.phaseAmounts=amounts;
      }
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
      if((action==="screen"&&i===1||action==="map")&&state.screen!==1){
        graphOrigin={screen:state.screen,lens:state.lens,profile:state.profile,id:state.id,focus:state.focus,branch:state.branch,page:state.page,actions:state.actions};
      }
      if(action==="screen"){graphState=null;setScreen(i===8?7:i);state.lens=i===8?2:0;}
      else if(action==="lens"||action==="region"){setScreen(7);state.lens=action==="region"?9+i:i;window.scrollTo(0,0)}
      else if(["newgrant","addgrant","savedgrant"].includes(action)){
        if(!Array.isArray(savedGrants)){status.textContent="Refresh to load saved grants.";return}
        grantEditor(action==="addgrant"?notes[i]:null,action==="savedgrant"?savedGrants[i]:null);return
      }
      else if(action==="grantlist"){showGrantList=!showGrantList}
      else if(action==="map"){graphState={trail:[{id:roster[i].key,filter:"All"}]};setScreen(1);state.id=i;window.scrollTo(0,0)}
      else if(action==="use"){
        const field=$(".editor [name=action]");
        if(!field){state.focus=0;render();return}
        if(!field.value){field.value=step(roster[i]).slice(0,150)}
        field.focus();return;
      }
      else if(action==="gates"){setScreen(3);render();$(".funnel").scrollIntoView({block:"start"});return}
      else if(action==="gate"){phase=i}
      else if(action==="resetgates"){phase=0;vision=false;passed.fill(false);counts.fill(0)}
      else if(action==="zen"){quietMode();return}
      else if(action==="cat"){state.group=i;state.id=ids()[0]??state.id;}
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
      if(action==="screen"&&i!==1&&touchTab){
        describe(target);dismiss=setTimeout(hideHelp,4300);
      }
      touchTab=false;
    });
    root.addEventListener("input",e=>{
      if(e.target.matches("[data-shows],[data-fee]")){
        const count=$("[data-shows]").valueAsNumber, fee=$("[data-fee]"), output=$("[data-forecast]");
        if(!Number.isInteger(count)||count<1||count>366)output.textContent="Enter a whole number from 1 to 366.";
        else if(fee)output.textContent=fee.value&&fee.validity.valid?"US"+fmt(fee.valueAsNumber*count)+" · Your assumption":"Enter a whole-dollar estimate up to US$100m.";
        else output.textContent=feeRange(roster[state.id].intel,count);
        return;
      }
      if(e.target.matches("[data-count]")){
        counts[phase]=Number(e.target.value);if($("[data-pass]"))$("[data-pass]").disabled=!ok(phase)||!e.target.validity.valid;
        return;
      }
      if(e.target.dataset.type!=="search")return;
      state.search=e.target.value;
      $("[data-body]").innerHTML=state.screen===6?patterns():state.screen===2?directory():pipeline();
    });
    root.addEventListener("change",e=>{
      if(e.target.matches(".evForm [name=metric]")){
        const {form,value}=e.target,group=form.querySelector(".findingFields"),kind=form.elements.kind;
        group.hidden=group.disabled=!value;
        for(const option of kind.options)option.disabled=!!value&&!["publication","synapse"].includes(option.value);
        if(kind.selectedOptions[0]?.disabled)kind.value="publication";
        return;
      }
      if(e.target.matches("[data-sort]")){state.sort=e.target.value;state.id=ids()[0]??state.id;render();$("[data-sort]").focus({preventScroll:true});return}
      if(e.target.matches("[data-count],[data-vision],[data-pass]")){
        if(e.target.matches("[data-count]")){
          counts[phase]=e.target.validity.valid?Number(e.target.value):0;
          if(!ok(phase)){passed[phase]=false;if(phase===1)passed[2]=false;if(phase===1||phase===2)passed[3]=false;}
        }
        if(e.target.matches("[data-vision]")){vision=e.target.checked;passed[4]=false;phase=4}
        if(e.target.matches("[data-pass]")){passed[phase]=e.target.checked&&ok(phase);if(!passed[phase]&&phase===1)passed[2]=false;if(!passed[2])passed[3]=false;}
        if(e.target.matches("[data-count]")&&ok(phase))return;
        const left=$(".gateScroll").scrollLeft;const panel=$(".evPanel"),open=panel?.open;$(".funnel").outerHTML=funnel();if(open)$(".evPanel")?.replaceWith(panel);$(".gateScroll").scrollLeft=left;return;
      }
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
    function wave(phase,ctx,w,h){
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
      if(document.body.classList.contains("matrixExploring")||document.body.classList.contains("matrixQuiet")||!visible||document.hidden||reduce.matches||!settings.motion||stopped){raf=0;return}
      if(now-last>55){
        t+=Math.min(.12,(now-last)*.001);last=now;
        if(w>0)wave(t,ctx,w,h);
      }
      raf=requestAnimationFrame(paint);
    }
    function resizeCanvas(){
      D=Math.min(window.devicePixelRatio||1,2);
      w=canvas.clientWidth;h=canvas.clientHeight;
      if(ctx&&w&&h){canvas.width=Math.round(w*D);canvas.height=Math.round(h*D);ctx.setTransform(D,0,0,D,0,0);wave(t,ctx,w,h)}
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
      const requested=new URLSearchParams(location.search).get("profile"), found=roster.findIndex(r=>r.key===requested);
      if(found>=0){state.id=found;state.profile=true;}
      else if(["network","pipeline","directory","strategy","broadcast","task-force"].includes(new URLSearchParams(location.search).get("view"))){
        const view=new URLSearchParams(location.search).get("view");
        state.screen={network:1,pipeline:0,directory:2,strategy:7,broadcast:4,"task-force":5}[view];
      }
      else if(location.hash==="#grants"||new URLSearchParams(location.search).get("view")==="grants")state.lens=2;
      else if(location.hash==="#plan"||new URLSearchParams(location.search).get("view")==="funding")state.screen=3;
      status.textContent="";
      const startZen=!state.profile&&new URLSearchParams(location.search).get("view")==="zen";
      applyDesign();
      if(startZen)quietMode();
    }).catch(()=>{status.textContent="The register is unavailable. Refresh to try again."});
  })();
