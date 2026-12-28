import {weights,bands,clamp,colour,estimate,linear,bell,readCube,readModel,region} from './spectra.js'
import {fmt,signature} from './charts.js'
import {readFile,save} from './panels.js'
export function stopCamera(stream){stream?.getTracks().forEach(track=>track.stop())}
export async function camera(){
  if(!navigator.mediaDevices?.getUserMedia)throw Error('A secure browser with camera access is required.')
  return navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:960},height:{ideal:720}},audio:false})
}
const W=400,H=300
// Synthetic illustration of a head lit from the left. No participant photographs.
function phantom(c){
  const frame=c.createImageData(W,H),p=frame.data
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const u=(x-200)/89,v=(y-142)/128,a=Math.abs(u)
    const s=Math.sqrt(Math.max(0,1-(u/(1-.23*Math.max(v,0)))**2-v*v))
    const neck=Math.abs(u)<.44&&v>.72,base=v>1.07+.12*u*u
    const i=(y*W+x)*4
    let l=.055+.025*Math.cos(x*.03)
    if(s>0){
      const nose=bell(u,0,.095)*bell(v,.07,.26)
      const eye=bell(a,.39,.16)*bell(v,-.125,.045)
      const arch=bell(a,.41,.21)*bell(v,-.255+.22*(a-.39)**2,.022)
      const mouth=bell(u,0,.23)*bell(v,.525-.2*u*u,.02)
      const cheek=bell(a,.49,.27)*bell(v,.15,.21)
      l=.13+.47*s-.16*u-.11*v+.19*cheek+.28*nose-.18*bell(a,.155,.05)*bell(v,.225,.02)
        -.42*arch-.26*eye-.17*bell(a,.39,.09)*bell(v,-.12,.07)-.31*mouth-.085*bell(u,0,.2)*bell(v,.51,.09)
        -.2*bell(a,.34,.28)*bell(v,-.11,.13)-.12*bell(v,.3,.03)*bell(u,0,.13)+.07*Math.cos(49*v+8*s+3*nose)
      if(v<-.65-.12*Math.cos(u*3))l*=.46
    }else if(neck||base)l=.25+.12*Math.cos(3*u)-.05*u
    p[i]=255*l;p[i+1]=198*l;p[i+2]=161*l+11;p[i+3]=255
  }
  c.putImageData(frame,0,0)
}
export function drawVideo(c,v){
  if(!v.videoWidth)return
  const scale=Math.max(W/v.videoWidth,H/v.videoHeight)
  c.save();c.translate(W,0);c.scale(-1,1)
  c.drawImage(v,(W-v.videoWidth*scale)/2,(H-v.videoHeight*scale)/2,v.videoWidth*scale,v.videoHeight*scale);c.restore()
}
const lut=Array.from({length:256},(_,i)=>linear(i/255))
export function rgbRegion(context,x=154,y=161,r=18){
  const data=context.getImageData(Math.round(x-r),Math.round(y-r),2*r,2*r).data
  let rgb=[0,0,0],n=0,clipped=0
  for(let i=0;i<data.length;i+=4){
    if(!data[i+3])continue
    for(let j=0;j<3;j++)rgb[j]+=lut[data[i+j]]
    if(Math.max(data[i],data[i+1],data[i+2])>=252||Math.max(data[i],data[i+1],data[i+2])<=6)clipped++
    n++
  }
  return {rgb:rgb.map(v=>v/n),clipped:clipped/n}
}
export function openLens(api){
  const {$,show,all}=api
  let active=true,stream,model=null,cube=null,animation,still=true,loop=0,mode='sample',rect=[200,144,93,129],point=[154,163],band=18,pin=null,curve,waves=bands,tracking=false,pending=false
  function stop(){
    stopCamera(stream);stream=null;cancelAnimationFrame(animation);still=true
    video.pause();video.srcObject=null
  }
  show('Spectral lens','Optics · on this device',
    '<div id="spectrum"><div class="stack"><div id="preview"><canvas id="image" width="400" height="300" aria-label="Select a region of the face" tabindex="0"></canvas><small id="source"></small><video playsinline muted></video></div>'+
    '<div class="split"><button id="camera" data-icon="camera">Use camera</button><button id="freeze" hidden>Freeze</button><button id="sample">Sample</button><label class="file">Open cube<input type="file" id="cube" accept=".json" hidden></label></div></div>'+
    '<div class="stack"><div class="split"><h3>False colour</h3><label><input type="checkbox" id="paint" checked>Overlay</label></div>'+
    '<label id="blendRow">Opacity <input type="range" id="blend" min="0" max="100" value="78"></label>'+
    '<div class="ramp"></div><div class="split"><small>Lower</small><span class="tag" id="wl"></span><small>Higher</small></div>'+
    '<input type="range" id="nm" aria-label="Wavelength" min="0" max="30" value="18">'+
    '<div class="choice" id="spots"><button data-x="-.49" aria-pressed="true">Left</button><button data-x=".49">Right</button><button data-x="0">Brow</button></div>'+
    '<h3>Region signature</h3><canvas class="signature"></canvas><small id="quality"></small>'+
    '<div class="row"><button id="pin">Pin curve</button><button id="curve">Save curve</button></div></div></div>'+
    '<p id="explain"></p><small id="notice" role="status"></small>'+
    '<details><summary>How the lens works</summary><p>Move the wavelength slider to colour the same face one band at a time. A bright point means a higher value on this display scale. Select a patch, pin its curve in gold, then select another patch to compare. Arrow keys move the patch.</p>'+
    '<p>The RGB model estimates 31 bands from three colours using a smooth spectral prior. Several spectra can produce the same colour. This educational overlay has no clinical interpretation. It contains no Hyper-Skin training records.</p>'+
    '<div class="row"><label class="file">Load local RGB31 model<input id="model" type="file" accept=".json" hidden></label><small id="modelName">Smooth prior · v1</small></div></details>',true,
    ()=>{active=false;stop();document.removeEventListener('visibilitychange',hidden)})
  const canvas=$('#image'),out=canvas.getContext('2d'),video=$('#preview video')
  const src=document.createElement('canvas');src.width=W;src.height=H
  const c=src.getContext('2d',{willReadFrequently:true})
  phantom(c)
  function notice(text){$('#notice').textContent=text}
  function hidden(){if(document.hidden&&stream)freeze()}
  document.addEventListener('visibilitychange',hidden)
  let spot=-.49
  function position(){
    if(spot===null)return
    const [x,y,w,h]=rect
    point=[x+spot*w,y+(spot===0?-.38:.15)*h]
  }
  function paint(){
    if(!active)return
    const [x,y,w,h]=rect
    const [px,py]=point
    const alpha=$('#paint').checked?+$('#blend').value/100:0
    if(cube){
      const {width,height,data,wavelengths}=cube,len=wavelengths.length
      const raw=out.createImageData(W,H),p=raw.data
      let max=-Infinity,min=Infinity
      for(let i=band;i<data.length;i+=len){max=Math.max(max,data[i]);min=Math.min(min,data[i])}
      for(let j=0;j<H;j++)for(let i=0;i<W;i++){
        const value=data[(Math.floor(j*height/H)*width+Math.floor(i*width/W))*len+band]
        const b=(value-min)/(max-min||1)
        const col=colour(b)
        for(let k=0;k<3;k++)p[(j*W+i)*4+k]=col[k]*alpha+255*b*(1-alpha)
        p[(j*W+i)*4+3]=255
      }
      out.putImageData(raw,0,0)
      curve=region(cube,Math.floor(px/W*width),Math.floor(py/H*height),Math.max(1,Math.round(14*width/W)))
      $('#quality').textContent='Region mean '+fmt(curve?.[band],4)+' · '+cube.units
    }else{
      const img=c.getImageData(0,0,W,H),p=img.data
      const {rgb,clipped}=rgbRegion(c,px,py,14)
      curve=estimate(rgb,model)
      // For the default linear model, evaluate only the selected row per pixel.
      const row=weights[band]
      if(alpha>0)for(let j=Math.max(0,Math.floor(y-h));j<Math.min(H,y+h);j++)for(let i=Math.max(0,Math.floor(x-w));i<Math.min(W,x+w);i++){
        const mask=clamp((1-((i-x)/w)**2-((j-y)/h)**2)*12)*alpha
        if(!mask)continue
        const idx=(j*W+i)*4,r=lut[p[idx]],g=lut[p[idx+1]],b=lut[p[idx+2]]
        const v=model?estimate([r,g,b],model)[band]:row[0]*r+row[1]*g+row[2]*b
        const col=colour(Math.sqrt(clamp(v)))
        for(let k=0;k<3;k++)p[idx+k]=p[idx+k]*(1-mask)+col[k]*mask
      }
      out.putImageData(img,0,0)
      out.beginPath();out.ellipse(x,y,w,h,0,0,Math.PI*2);out.strokeStyle='#ffffff85';out.setLineDash([3,4]);out.stroke();out.setLineDash([])
      $('#quality').textContent=fmt(curve[band],3)+' relative · '+fmt(100*clipped,0)+'% clipped pixels'
    }
    out.strokeStyle='#fff';out.lineWidth=1.3;out.strokeRect(px-14,py-14,28,28)
    out.strokeStyle='#121016ba';out.strokeRect(px-15,py-15,30,30)
    $('#wl').textContent=waves[band]+' nm'
    signature($('.signature'),[[pin,'#ffd293'],[curve,'#70e0c4']],waves,band)
  }
  function reset(){
    pin=null;$('#pin').textContent='Pin curve';waves=cube?.wavelengths||bands;band=Math.min(18,waves.length-1)
    $('#nm').max=waves.length-1;$('#nm').value=band
    $('#spots').hidden=!!cube;$('#freeze').hidden=!stream
    $('#source').textContent=cube?'Imported · '+cube.source:mode==='sample'?'Illustration · simulated':mode==='still'?'Frozen · RGB estimate':'Camera · RGB estimate'
    $('#explain').textContent=cube?'Source as labelled in your file. Each band uses its own display scale. The curve keeps the original units.':
      'Align your face with the oval. Choose a patch on screen to inspect its estimated spectrum. The camera runs locally without audio. Closing the lens stops it. No frames are saved.'
    notice(cube?'This standalone cube has no session timestamp.':mode==='camera'&&tracking?'Face guide follows supported detections. Check the patch position.':'The oval is a positioning guide. Left and right refer to the screen.')
    paint()
  }
  function freeze(){
    if(!stream)return
    stop();mode='still';$('#freeze').hidden=true;$('#source').textContent='Frozen · RGB estimate'
    notice('Camera off. This frame stays in memory until you leave the lens.');paint()
  }
  $('#freeze').onclick=freeze
  $('#sample').onclick=()=>{stop();cube=null;mode='sample';rect=[200,144,93,129];position();phantom(c);reset()}
  $('#camera').onclick=async()=>{
    if(stream)return
    const btn=$('#camera');btn.disabled=true
    try{
      const acquired=await camera()
      if(!active||document.hidden){stopCamera(acquired);return}
      stream=acquired;video.srcObject=stream;await video.play()
      if(!active||!stream)return
      cube=null;mode='camera';still=false
      let detector=null
      try{if('FaceDetector' in window)detector=new FaceDetector({fastMode:true,maxDetectedFaces:1})}catch{}
      tracking=!!detector;reset()
      function frame(now){
        if(!active||still)return
        if(now-loop>85){
          loop=now;drawVideo(c,video)
          if(detector&&!pending){
            pending=true
            detector.detect(src).then(faces=>{
              if(!faces.length||still)return
              const b=faces[0].boundingBox
              rect=[b.x+b.width*.5,b.y+b.height*.5,b.width*.51,b.height*.59];position()
            }).catch(()=>{detector=null}).finally(()=>pending=false)
          }
          paint()
        }
        animation=requestAnimationFrame(frame)
      }
      frame(performance.now())
    }catch{stop();if(active)notice('Camera unavailable. Check browser permission or use the sample.')}
    finally{btn.disabled=false}
  }
  for(let el of all('#spots button'))el.onclick=()=>{
    spot=+el.dataset.x;position()
    for(const b of all('#spots button'))b.setAttribute('aria-pressed',b===el)
    paint()
  }
  function manual(x,y){spot=null;point=[clamp(x,0,W-1),clamp(y,0,H-1)];all('#spots button').forEach(b=>b.setAttribute('aria-pressed',false));paint()}
  canvas.onpointerdown=e=>manual(e.offsetX*W/canvas.clientWidth,e.offsetY*H/canvas.clientHeight)
  canvas.onkeydown=e=>{
    if(e.key.startsWith('Arrow')){e.preventDefault();manual(point[0]+4*((e.key==='ArrowRight')-(e.key==='ArrowLeft')),point[1]+4*((e.key==='ArrowDown')-(e.key==='ArrowUp')))}
  }
  $('#nm').oninput=e=>{band=+e.target.value;paint()}
  $('#paint').onchange=$('#blend').oninput=paint
  $('#pin').onclick=()=>{pin=pin?null:curve.slice();$('#pin').textContent=pin?'Clear pin':'Pin curve';paint()}
  $('#curve').onclick=()=>save('crimson-curve.json',JSON.stringify({schema:'crimson/curve-v1',source:cube?.source||(mode==='sample'?'simulated':'estimated'),model:cube?null:model?.id||'linear-smooth-v1',wavelengths:waves,units:cube?.units||'relative',curve,pin,region:{x:point[0]/W,y:point[1]/H}}))
  for(const el of all('#model,#cube'))el.onchange=async()=>{
    try{
      const data=JSON.parse(await readFile(el.files[0],el.id==='cube'?48:1))
      if(!active)return
      if(el.id==='model'){model=readModel(data);$('#modelName').textContent='Imported · '+model.id}
      else{cube=readCube(data);stop();mode='import'}
      reset()
    }catch{if(active)notice('Invalid or oversized file. Check the Crimson file format.')}
  }
  reset()
}
