// Only the selected 12 × 12 neighbourhoods enter the local worker.
export const researchMarkup=`<details id="patchReview" hidden>
  <summary>HyperSpy &amp; MambaHSI</summary>
  <small>12 × 12 pixels around each point · On this device</small>
  <div role="status" id="patchStatus"></div>
  <table hidden><thead><tr><th scope="col">Analysis</th><th scope="col">Selected</th><th scope="col">Pinned</th></tr></thead>
  <tbody><tr><th scope="row">Pattern fit</th><td></td><td></td></tr>
  <tr><th scope="row">Error score</th><td></td><td></td></tr></tbody></table>
  <small><strong>HyperSpy</strong> found three common patterns in the measured Minho images. Pattern fit shows how much of the variation across these pixels those patterns explain.</small>
  <small id="patchScope"></small>
  <small>Experimental. Camera accuracy is unverified. Neither result measures oxytocin or gene activity.</small>
</details>`

function extract(cube,[px,py]){
  const {width:w,height:h,data}=cube
  const x=Math.max(0,Math.min(w-12,Math.floor(w*px/400)-6))
  const y=Math.max(0,Math.min(h-12,Math.floor(h*py/300)-6))
  const values=new Float32Array(144*31)
  for(let i=0;i<12;i++){
    const k=31*((y+i)*w+x)
    values.set(data.subarray(k,k+12*31),i*12*31)
  }
  return values
}

export function patchReview(root,selection){
  const table=root.querySelector('table'),status=root.querySelector('#patchStatus')
  const scope=root.querySelector('#patchScope')
  let worker,seq=0,last='',timer
  function clear(){
    clearTimeout(timer)
    seq++
    table.hidden=true
    status.textContent=scope.textContent=last=''
    worker?.terminate()
    worker=null
  }
  function fail(){
    clear()
    status.textContent='Analysis unavailable. Reopen this section to retry.'
  }
  function show({data}){
    if(data.id!==seq)return
    if(!data.rows)return fail()
    const rows=data.rows,available=rows[0].score!==null
    for(const row of table.rows)row.cells[2].hidden=rows.length<2
    table.rows[2].hidden=!available
    rows.forEach(({coverage,score},i)=>{
      table.rows[1].cells[i+1].textContent=coverage===null?'Uniform':(coverage*100).toFixed(1)+'%'
      table.rows[2].cells[i+1].textContent=score===null?'':score.toFixed(3)
    })
    status.textContent=''
    scope.textContent=available
      ?'MambaHSI gives a score from 0 to 1. Higher scores flag patches more like those with above-median estimation error in the Minho daylight test.'
      :'MambaHSI is trained for Minho RGB31 estimates only.'
    table.hidden=false
  }
  function update(){
    const {cube,point,pin}=selection()
    root.hidden=!cube
    if(!cube||!root.open)return clear()
    const key=[...point,...(pin||[])].join(',')
    if(key===last)return
    last=key
    const id=++seq
    clearTimeout(timer)
    table.hidden=true
    scope.textContent=''
    if(cube.width<12||cube.height<12||cube.wavelengths.length!==31||
       !cube.wavelengths.every((nm,i)=>nm===400+10*i)||cube.units==='counts'){
      status.textContent='Use a cube with at least 12 × 12 pixels and 31 normalised bands from 400 to 700 nm.'
      return
    }
    status.textContent='Analysing…'
    timer=setTimeout(()=>{
      const patches=(pin?[point,pin]:[point]).map(pt=>extract(cube,pt))
      if(patches.some(p=>!p.every(x=>x>=0&&x<=1))){
        status.textContent='This region has values outside the 0 to 1 range.'
        return
      }
      try{
        if(!worker){
          worker=new Worker(new URL('./patch-worker.js',import.meta.url),{type:'module'})
          worker.onmessage=show
          worker.onerror=fail
        }
        const model=cube.source==='estimated'&&cube.units==='relative'?cube.model:null
        worker.postMessage({id,patches,model},patches.map(p=>p.buffer))
      }catch{fail()}
    },60)
  }
  root.ontoggle=update
  return {update,reset(){root.open=false;root.hidden=!selection().cube;clear()},close(){root.ontoggle=null;clear()}}
}
