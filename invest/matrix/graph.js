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
    this.toggleAttribute("data-still",this.paused);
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
