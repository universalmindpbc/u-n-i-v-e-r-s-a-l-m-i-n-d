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
    this.onProfile(id,{filter:this.filter,query:this.query,search:this.querySelector('input').value,camera:{...this.camera},sector:this.selectedSector,paused:this.paused});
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
      panel.hidden=!flag;toggle.setAttribute("aria-expanded",String(flag));
      if(flag){this.clearSector();this.highlight(null);search.focus();search.select()}
    };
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
        else if(this.selectedSector){this.clearSector();this.highlight(null);this.svg.focus({preventScroll:true})}
        else bar.querySelector("[data-leave-map]").click();
      }else if(e.key==="/"&&e.target!==search&&!e.metaKey&&!e.ctrlKey&&!e.altKey){
        e.preventDefault();show(true);
      }
    },{capture:true,signal:this.controller.signal});
  }
  mount(items,sectors,labels,open,restore) {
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
    this.observer=new ResizeObserver(()=>{this.lastSize=null;this.draw()});
    this.observer.observe(this.svg);
    document.addEventListener("visibilitychange",()=>this.animate(),{signal:this.controller.signal});
  }
}
customElements.define("um-matrix-network",MatrixNetwork);
