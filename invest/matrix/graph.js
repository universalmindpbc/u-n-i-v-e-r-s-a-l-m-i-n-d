// Matrix uses the same nodes, labels, gestures, physics and sector drill-down as Strategic participation.
class MatrixNetwork extends customElements.get("um-participation") {
  connectedCallback() {}
  disconnectedCallback() {
    this.mode="closed";
    cancelAnimationFrame(this.frame);
    this.observer?.disconnect();
    this.controller?.abort();
  }
  updateScroll() {}
  openProfile(id) {
    this.showConnections(id);
  }
  visitProfile(id){
    this.onProfile(id,{filter:this.filter,query:this.query,search:this.querySelector('input').value,
      camera:{...this.camera},sector:this.selectedSector,paused:this.paused,trail:this.trail.slice()});
  }
  animate(){
    if(this.trail?.length){cancelAnimationFrame(this.frame);this.frame=null;return}
    super.animate();
  }
  leaveFocus(all=false){
    if(!this.trail.length)return;
    this.trail.pop();
    if(all)this.trail=[];
    if(this.trail.length){this.paintConnections();return}
    this.removeAttribute("data-exploring");
    this.querySelector("[data-results]").textContent=this.resultCount+" participant"+(this.resultCount===1?"":"s");
    this.focusView.hidden=true;
    this.focusView.replaceChildren();
    this.querySelector("[data-network]").hidden=false;
    this.svg.focus({preventScroll:true});
    this.lastSize=null;this.draw();this.animate();
  }
  showConnections(id){
    const item=this.items.find(x=>x.id===id);
    if(!item)return;
    this.hideSearch?.();
    const index=this.trail.findIndex(x=>x.id===id);
    if(index>=0)this.trail.length=index+1;
    else this.trail.push({id,filter:"All"});
    this.paintConnections();
  }
  paintConnections(){
    const current=this.trail.at(-1);
    const item=this.items.find(x=>x.id===current.id);
    const edges=this.relations(current.id);
    const view=this.focusView;
    this.animate();
    this.setAttribute("data-exploring","");
    this.querySelector("[data-results]").textContent="Relationships";
    this.querySelector("[data-network]").hidden=true;
    view.hidden=false;
    view.replaceChildren();
    const make=(tag,parent,text,style)=>{
      const element=document.createElement(tag);
      if(style)element.className=style;
      if(text)element.textContent=text;
      parent.append(element);return element;
    };
    function action(parent,text,click,style){
      const button=make("button",parent,text,style);button.type="button";
      button.addEventListener("click",click);return button;
    }
    const bar=make("div",view,"","relationBar");
    const back=action(bar,"All participants",()=>this.leaveFocus(true),"actionLink");
    if(this.trail.length>1){
      const parent=this.items.find(x=>x.id===this.trail.at(-2).id);
      action(bar,"Back to "+parent.short,()=>this.leaveFocus(),"actionLink");
    }
    const buttons=make("div",bar,"","filters");
    const types=[...new Set(edges.flatMap(edge=>edge.links.map(l=>l.type)))];
    if(!types.includes(current.filter))current.filter="All";
    const visible=edge=>current.filter==="All"||edge.links.some(l=>l.type===current.filter);
    if(types.length>1)for(const filter of ["All",...types]){
      const b=action(buttons,filter,()=>{
        current.filter=filter;this.paintConnections();
        view.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
      });
      b.setAttribute("aria-pressed",String(filter===current.filter));
    }
    const rows=edges.filter(visible);
    const canvas=make("div",view,"","relationScene");
    const hub=make("div",canvas,"","relationHub");
    make("small",hub,rows.length+" connection"+(rows.length===1?"":"s"),"compact");
    make("h2",hub,item.short);
    action(hub,"Open profile",()=>this.visitProfile(item.id),"actionLink");
    const nodes=make("div",canvas,"","relationNodes");
    if(!rows.length)make("p",nodes,"No connections recorded for this profile.","compact");
    rows.forEach((row,i)=>{
      const branch=make("div",nodes,"","relationBranch");
      const links=row.links.filter(l=>current.filter==="All"||l.type===current.filter);
      const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
      svg.setAttribute("viewBox","0 0 100 100");svg.setAttribute("preserveAspectRatio","none");
      svg.setAttribute("aria-hidden","true");
      const start=50+(rows.length-1-2*i)*50;
      const d="M0 "+start+" C42 "+start+" 58 50 100 50";
      for(const layer of ["routeWire","matrix-pulse"]){
        const path=document.createElementNS(svg.namespaceURI,"path");
        path.setAttribute("d",d);path.setAttribute("class",layer);path.setAttribute("pathLength","100");
        path.setAttribute("vector-effect","non-scaling-stroke");
        if(links.every(l=>l.type==="Shared inboxes"))path.setAttribute("stroke-dasharray","4 5");
        svg.append(path);
      }
      branch.append(svg);
      const node=row.id?action(branch,"",()=>this.showConnections(row.id),"relatedNode"):make("div",branch,"","relatedNode");
      make("strong",node,row.name);make("small",node,links.map(l=>l.text).join(" · "));
      if(row.id)node.title="Explore "+row.name;
    });
    view.scrollTop=0;back.focus({preventScroll:true});
  }
  addEdge(a,b) {
    super.addEdge(a,b);
    const edge=this.edges.at(-1);
    const pulse=edge.element.cloneNode(false);
    pulse.setAttribute("class","matrix-pulse");
    pulse.setAttribute("pathLength","100");
    pulse.style.animationDelay=-(this.edges.length*.419%4)+"s";
    edge.element.after(pulse);
    edge.pulse=pulse;
  }
  draw() {
    if(this.trail?.length)return;
    super.draw();
    for(const {a,b,pulse} of this.edges){
      pulse.setAttribute("visibility",a.visible&&b.visible?"visible":"hidden");
      if(!a.visible||!b.visible)continue;
      pulse.setAttribute("x1",a.x);pulse.setAttribute("y1",a.screenY);
      pulse.setAttribute("x2",b.x);pulse.setAttribute("y2",b.screenY);
    }
  }
  motionControl(){
    super.motionControl();
    const b=this.querySelector("[data-network-motion]");
    b.title=b.textContent;
    b.setAttribute("aria-label",b.textContent);
    b.innerHTML='<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7"><path d="'+(this.paused?'M6 4v16l13-8z':'M8 5v14m8-14v14')+'"/></svg>';
    this.toggleAttribute("data-still",this.paused);
  }
  applyFilters(){
    super.applyFilters();
    const toggle=this.querySelector("[data-find-map]");
    const filtered=this.query||this.filter!=="All";
    toggle.classList.toggle("filtered",Boolean(filtered));
    toggle.querySelector("span").textContent=filtered?(this.filter==="All"?"Search":this.filter)+" · "+this.resultCount:"Search & filter";
    const hits=this.querySelector("[data-hits]");
    hits.replaceChildren();
    if(this.query)for(const item of this.items.filter(i=>this.matching(i))){
      const b=document.createElement("button");
      b.type="button";b.textContent=item.name;b.addEventListener("click",()=>this.openProfile(item.id));hits.append(b);
    }
  }
  setupTools(search){
    const bar=this.querySelector(".mapBar"),toggle=bar.querySelector("[data-find-map]");
    const panel=this.querySelector("#mapSearch"),utility=this.querySelector(".network-utility");
    bar.insertBefore(utility.querySelector(".network-controls"),toggle);
    panel.append(utility.querySelector(".network-instructions"),this.querySelector(".network-explanation"));
    utility.remove();
    const show=flag=>{
      if(flag&&this.trail.length)this.leaveFocus(true);
      panel.hidden=!flag;toggle.setAttribute("aria-expanded",String(flag));
      if(flag){this.clearSector();this.highlight(null);search.focus();search.select()}
    };
    this.hideSearch=()=>show(false);
    toggle.addEventListener("click",()=>show(panel.hidden));
    this.addEventListener("pointerdown",e=>{
      if(!panel.hidden&&!panel.contains(e.target)&&!toggle.contains(e.target))show(false);
    });
    search.addEventListener("keydown",e=>{
      if(e.key==="Enter"){
        e.preventDefault();
        if(this.query&&this.resultCount===1)this.querySelector("[data-hits] button").click();
        else{show(false);this.svg.focus({preventScroll:true})}
      }
    });
    this.addEventListener("focusin",e=>{
      if(!panel.hidden&&!panel.contains(e.target)&&!toggle.contains(e.target))show(false);
    });
    document.addEventListener("keydown",e=>{
      if(e.key==="Escape"){
        e.preventDefault();e.stopPropagation();
        if(!panel.hidden){show(false);toggle.focus()}
        else if(this.trail.length)this.leaveFocus();
        else if(this.selectedSector){this.clearSector();this.highlight(null);this.svg.focus({preventScroll:true})}
        else bar.querySelector("[data-leave-map]").click();
      }else if(e.key==="/"&&e.target!==search&&!e.metaKey&&!e.ctrlKey&&!e.altKey){
        e.preventDefault();show(true);
      }
    },{capture:true,signal:this.controller.signal});
  }
  mount(items,sectors,labels,open,restore,relations) {
    this.relations=relations;this.trail=[];
    this.focusView=document.createElement("section");this.focusView.hidden=true;
    this.focusView.setAttribute("aria-label","Participant relationships");
    this.focusView.className="relationView";this.append(this.focusView);
    this.items=items;this.data={items,sectors};this.onProfile=open;
    this.query=restore?.query||"";this.filter=restore?.filter||"All";
    this.mode="network";this.dialog={open:false};this.rows=[];
    this.paused=restore?.paused??matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.controller=new AbortController();
    const filters=this.querySelector(".filters");
    for(const label of labels){
      const b=document.createElement("button"),n=document.createElement("small");
      b.type="button";b.dataset.filter=label;n.dataset.count=label;b.append(label,n);filters.append(b);
      b.addEventListener("click",()=>{this.filter=label;this.applyFilters()});
    }
    const search=this.querySelector("input");
    search.value=restore?.search||"";
    search.addEventListener("input",()=>{this.query=this.normal(search.value.trim());this.applyFilters()});
    this.querySelector("[data-empty] button").addEventListener("click",()=>{
      this.query=search.value="";this.filter="All";this.applyFilters();search.focus();
    });
    this.buildNetwork();
    this.setupTools(search);
    this.applyFilters();
    if(restore?.camera){this.camera=restore.camera;this.draw()}
    if(restore?.sector){
      const n=this.nodes.find(n=>n.type==="sector"&&n.id===restore.sector);
      if(n)this.activate(n,n.element);
    }
    if(restore?.trail?.length){this.trail=restore.trail;this.paintConnections()}
    this.observer=new ResizeObserver(()=>{this.lastSize=null;this.draw()});
    this.observer.observe(this.svg);
    document.addEventListener("visibilitychange",()=>this.animate(),{signal:this.controller.signal});
  }
}
customElements.define("um-matrix-network",MatrixNetwork);
