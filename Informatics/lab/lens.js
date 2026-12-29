import {researchMarkup,patchReview} from './patch-review.js'
import {illuminate,reviewLights} from './illumination.js'
import {scanBytes,unpackScan} from './illumination-data.js'
import {pickerMarkup,bindPicker,privateId} from './research-access.js'
import {skinModel} from './minho.js'
import {questionBox} from './questions.js'
import {featuresFor,projectBand,weights,bands,clamp,colour,estimate,linear,bell,readCube,readModel,region,createCube,serializeCube,packPhotoCube,unpackPhotoCube} from './spectra.js'
import {fmt,signature} from './charts.js'
import {readFile,save} from './panels.js'
export function stopCamera(stream){stream?.getTracks().forEach(track=>track.stop())}
export async function camera(){
  if(!navigator.mediaDevices?.getUserMedia)throw Error('A secure browser with camera access is required.')
  return navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:960},height:{ideal:720}},audio:false})
}
const W=400,H=300
export function applyOverlay(img,alpha,rect=[200,144,93,129],band=18,model=null){
  const [x,y,w,h]=rect,p=img.data
      // Evaluate only the selected row per pixel.
      const row=model?.weights[band]||weights[band],features=new Float64Array(row.length)
      if(alpha>0)for(let j=Math.max(0,Math.floor(y-h));j<Math.min(H,y+h);j++)for(let i=Math.max(0,Math.floor(x-w));i<Math.min(W,x+w);i++){
        const mask=clamp((1-((i-x)/w)**2-((j-y)/h)**2)*12)*alpha
        if(!mask)continue
        const idx=(j*W+i)*4,r=lut[p[idx]],g=lut[p[idx+1]],b=lut[p[idx+2]]
        const v=model?projectBand(row,featuresFor(features,r,g,b)):row[0]*r+row[1]*g+row[2]*b
        const col=colour(Math.sqrt(clamp(v)))
        for(let k=0;k<3;k++)p[idx+k]=p[idx+k]*(1-mask)+col[k]*mask
      }

  return img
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
export function openLens(api,saved=null,selection=null){
  const {$,show,all}=api
  let photo=null,layerKey=null,unbind
  const modelName=()=>model===skinModel?'Minho · RGB31':model?.id===privateId?'Hyper-Skin · RGB31':model?'Imported · '+model.id:'Smooth prior · v1'
  let active=true,stream,model=skinModel,pinPoint=null,cube=null,animation,still=true,loop=0,mode='idle',rect=[200,144,93,129],point=[154,163],band=18,pin=null,curve,waves=bands,tracking=false,pending=false
  function stop(){
    stopCamera(stream);stream=null;cancelAnimationFrame(animation);still=true
    video.pause();video.srcObject=null
  }
  show('Hyperspectral analysis','Crimson Lab · Optics',
    '<div id="entry" class="stack"><p>Capture one camera frame and explore its estimated spectrum. Select a region to compare how it changes across 31 wavelengths, from 400 to 700 nm.</p>'+
    '<div class="cube-guide"><div class="rainbow"></div><strong>RGB camera</strong><strong>31 bands</strong><strong>Spectral signature</strong></div>'+
    pickerMarkup+'<fieldset class="stack" id="captureControls">'+
    '<div class="row"><button class="primary" id="camera" data-icon="camera">Capture RGB</button><label class="file">Choose a photo<input type="file" id="photo" accept="image/jpeg,image/png,image/webp" hidden></label></div>'+
    '<small>Open HyperSpy &amp; MambaHSI after creating a Minho cube. Processing stays in this tab. Capture RGB takes one frame. No Shen scan is needed.</small>'+
    '<button id="illumination"><span class="light-wheel" aria-hidden="true"></span>Spectral Illumination</button>'+
    '<small>Optional · Six light conditions, six estimated cubes from one cheek. No video saved.</small>'+
    '<button id="guided" data-icon="aperture">Guided cheek analysis</button><small>Follow both cheeks over time. The camera starts after consent.</small>'+
    '<button id="trial" data-icon="heart">Combine with Shen Heart Check</button><small>Optional continuous heart rate requires Shen authorisation and may use a scan.</small></fieldset></div>'+
    '<div id="spectrum" hidden><div class="stack"><div id="preview"><canvas id="image" width="400" height="300" aria-label="Select a region of the face" tabindex="0"></canvas><small id="source"></small><video playsinline muted></video></div>'+
    '<div id="bandViews" hidden aria-label="Select a wavelength"></div>'+
    '<button id="generate" class="primary" data-icon="layers">Create 31-band cube</button>'+
    '<div class="row"><button id="freeze" hidden>Freeze and stop</button><button id="saveCube" hidden>Save cube</button><button id="sample">Start again</button></div></div>'+
    '<div class="stack"><div class="split"><h3>Hyperspectral</h3><label><input type="checkbox" id="paint">False colour</label></div>'+
    '<label id="softRow" hidden><input type="checkbox" id="soft" checked>Smooth view</label>'+
    '<label id="blendRow">Opacity <input type="range" id="blend" min="0" max="100" value="78"></label>'+
    '<div class="ramp"></div><div class="split"><small>Lower</small><span class="tag" id="wl"></span><small>Higher</small></div>'+
    '<input type="range" id="nm" aria-label="Wavelength" min="0" max="30" value="18">'+
    '<div class="choice" id="spots"><button data-x="-.49" aria-pressed="true">Left</button><button data-x=".49">Right</button><button data-x="0">Brow</button></div>'+
    '<h3>Region signature</h3><canvas class="signature"></canvas><small id="quality"></small>'+
    '<div class="row"><button id="pin">Pin curve</button><button id="curve">Save curve</button><button id="askCube" data-icon="orb" hidden>Ask Universal One</button></div>'+researchMarkup+'</div></div>'+
    '<div class="row" id="cameraOptions"><label class="file">Open spectral cube<input type="file" id="cube" accept=".json,.crimson" hidden></label></div>'+
    '<p id="explain"></p><small id="notice" role="status"></small>'+
    '<details><summary>How the lens works</summary><p>Move the wavelength slider to colour the same face one band at a time. A bright point means a higher value on this display scale. Select a patch, pin its curve in gold, then select another patch to compare. Arrow keys move the patch.</p>'+
    '<p>Crimson estimates 31 bands from RGB. The public Minho model was fitted on 18 measured facial images with RGB derived under standard daylight. Five further images guided model choice and six were held out. Camera processing and lighting can change the result. This cannot identify a molecule or diagnose inflammation.</p>'+
    '<p>Adapted from <a href="https://doi.org/10.6084/m9.figshare.c.7163569" target="_blank" rel="noopener">UMINHO-HSFD</a> by A. E. Gomes, J. M. M. Linhares and S. M. C. Nascimento (2024), <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>. The browser receives the fitted coefficients only.</p>'+
    '<p>Private fit · <a href="https://openreview.net/forum?id=doV2nhGm1l" target="_blank" rel="noopener">Hyper-Skin</a>, Ng et al. (2023, 2024). Trained on 264 paired views from 44 people using RGB derived from measured spectra. Performance on ordinary webcams remains an open research question.</p>'+
    '<button type="button" id="usePrior">Use smooth prior · baseline</button>'+
    '<div class="row"><label class="file">Load local RGB31 model<input id="model" type="file" accept=".json" hidden></label><small id="modelName">Minho · RGB31</small></div></details>',true,
    ()=>{active=false;review.close();unbind?.();observer.disconnect();stop();document.removeEventListener('visibilitychange',hidden)})
  const review=patchReview($('#patchReview'),()=>({cube,point,pin:pinPoint}))
  const canvas=$('#image'),out=canvas.getContext('2d'),video=$('#preview video')
  const src=document.createElement('canvas');src.width=W;src.height=H
  const layer=document.createElement('canvas'),surface=layer.getContext('2d')
  const c=src.getContext('2d',{willReadFrequently:true})
  const backToLens=()=>openLens(api)
  $('#illumination').onclick=()=>{
    if(mode==='idle'&&!stream&&!$('#captureControls').disabled)illuminate(api,model,camera,backToLens)
  }
  $('#guided').onclick=()=>api.startGuided(model?.id===privateId?model:null)
  $('#trial').onclick=()=>api.startShen(model?.id===privateId?model:null)
  function selectBand(i){
    band=i;$('#nm').value=i
    for(const b of all('#bandViews button'))b.setAttribute('aria-pressed',Number(b.dataset.band)===band)
    paint()
  }
  function bandViews(){
    const box=$('#bandViews')
    box.hidden=!cube
    box.replaceChildren()
    if(!cube)return
    const {width,height,wavelengths:ws,data}=cube
    const n=ws.length
    for(const i of new Set([0,.2,.4,.6,.8,1].map(t=>Math.round(t*(n-1))))){
      const b=document.createElement('button'),thumb=document.createElement('canvas')
      thumb.width=60;thumb.height=45
      b.dataset.band=i;b.setAttribute('aria-label',ws[i]+' nm')
      b.setAttribute('aria-pressed',i===band)
      const ctx=thumb.getContext('2d'),image=ctx.createImageData(60,45)
      let lo=Infinity,hi=-Infinity
      for(let k=i;k<data.length;k+=n){lo=Math.min(lo,data[k]);hi=Math.max(hi,data[k])}
      for(let y=0;y<45;y++)for(let x=0;x<60;x++){
        const v=data[(Math.floor(y/45*height)*width+Math.floor(x/60*width))*n+i]
        const c=colour((v-lo)/(hi-lo||1)),j=4*(y*60+x)
        image.data.set(c,j);image.data[j+3]=255
      }
      ctx.putImageData(image,0,0)
      b.append(thumb,document.createTextNode(String(ws[i])))
      b.onclick=()=>selectBand(i);box.append(b)
    }
  }
  function notice(text){$('#notice').textContent=text}
  function hidden(){if(document.hidden&&stream)freeze()}
  document.addEventListener('visibilitychange',hidden)
  let spot=-.49
  function position(){
    if(spot===null)return
    const [x,y,w,h]=rect
    point=[clamp(x+spot*w,14,W-14),clamp(y+(spot===0?-.38:.15)*h,14,H-14)]
  }
  function drawBand(alpha){
    const {width,height,data,wavelengths}=cube,n=wavelengths.length
    const smooth=!$('#softRow').hidden&&$('#soft').checked
    const key=[band,alpha,smooth].join('/')
    if(key!==layerKey){
      layer.width=width;layer.height=height
      const raw=surface.createImageData(width,height),p=raw.data
      let max=-Infinity,min=Infinity
      for(let i=band;i<data.length;i+=n){max=Math.max(max,data[i]);min=Math.min(min,data[i])}
      // A small symmetric display filter reduces colour speckle. Never write into cube.data.
      for(let y=0,i=band,j=0;y<height;y++)for(let x=0;x<width;x++,i+=n,j+=4){
        let value=data[i]
        if(smooth&&x&&x<width-1&&y&&y<height-1){
          const row=width*n
          value=(4*value+2*(data[i-n]+data[i+n]+data[i-row]+data[i+row])+
            data[i-row-n]+data[i-row+n]+data[i+row-n]+data[i+row+n])/16
        }
        const b=(value-min)/(max-min||1),col=colour(b)
        for(let k=0;k<3;k++)p[j+k]=col[k]*alpha+255*b*(1-alpha)
        p[j+3]=255
      }
      surface.putImageData(raw,0,0)
      layerKey=key
    }
    out.imageSmoothingEnabled=true;out.imageSmoothingQuality='high'
    out.drawImage(layer,0,0,canvas.width,canvas.height)
  }
  function paint(){
    if(!active||mode==='idle')return
    const [x,y,w,h]=rect
    const [px,py]=point
    const alpha=$('#paint').checked?+$('#blend').value/100:0
    if(cube){
      const {width,height}=cube
      drawBand(alpha)
      curve=region(cube,Math.floor(px/W*width),Math.floor(py/H*height),Math.max(1,Math.round(14*width/W)))
      $('#quality').textContent='Region mean '+fmt(curve?.[band],4)+' · '+cube.units
    }else{
      const {rgb,clipped}=rgbRegion(c,px,py,14)
      curve=estimate(rgb,model)
      if(photo&&!alpha)out.drawImage(photo,0,0,canvas.width,canvas.height)
      else{
        const img=c.getImageData(0,0,W,H)
        applyOverlay(img,alpha,rect,band,model)
        if(photo){
          layer.width=W;layer.height=H;surface.putImageData(img,0,0)
          out.drawImage(layer,0,0,canvas.width,canvas.height)
        }else out.putImageData(img,0,0)
      }
      out.save();out.scale(canvas.width/W,canvas.height/H)
      out.beginPath();out.ellipse(x,y,w,h,0,0,Math.PI*2);out.strokeStyle='#ffffff85';out.setLineDash([3,4]);out.stroke();out.restore()
      $('#quality').textContent=fmt(curve[band],3)+' relative · '+fmt(100*clipped,0)+'% clipped pixels'
    }
    out.save();out.scale(canvas.width/W,canvas.height/H)
    out.strokeStyle='#fff';out.lineWidth=1.3;out.strokeRect(px-14,py-14,28,28)
    out.strokeStyle='#121016ba';out.strokeRect(px-15,py-15,30,30);out.restore()
    $('#wl').textContent=waves[band]+' nm'
    review.update()
    signature($('.signature'),[[pin,'#ffd293'],[curve,'#70e0c4']],waves,band)
  }
  function reset(){
    review.reset()
    layerKey=null
    const detail=!!photo||!!cube
    canvas.width=detail?800:W;canvas.height=detail?600:H
    $('#softRow').hidden=!cube||cube.width<400||cube.source!=='estimated'
    $('#method').disabled=!!cube||$('#method').getAttribute('aria-busy')==='true'
    $('#modelName').textContent=cube?.model?'Model · '+cube.model:modelName()

    pinPoint=null;pin=null;$('#pin').textContent='Pin curve';waves=cube?.wavelengths||bands;band=Math.min(18,waves.length-1)
    $('#nm').max=waves.length-1;$('#nm').value=band
    $('#spots').hidden=mode==='import';$('#freeze').hidden=!stream
    $('#generate').hidden=!!cube
    $('#generate').disabled=!!stream&&!video.videoWidth
    $('#saveCube').hidden=!cube||mode==='import'
    $('#askCube').hidden=$('#saveCube').hidden
    $('#model').disabled=!!cube||mode!=='idle'||$('#captureControls').disabled
    $('#usePrior').hidden=!!cube||mode!=='idle'
    $('#title').textContent=cube?(cube.source==='estimated'?'Estimated hyperspectral cube':'Spectral cube'):'Hyperspectral analysis'
    $('#overline').textContent=cube?cube.width+' × '+cube.height+' × '+cube.wavelengths.length+' bands':'Crimson Lab · Optics'
    bandViews()
    const idle=mode==='idle'
    $('#entry').hidden=!idle;$('#cameraOptions').hidden=!idle
    $('#spectrum').hidden=idle
    $('#modal').classList.toggle('wide',!idle)
    if(idle){
      $('#explain').textContent='The facial model estimates 31 bands from RGB. Only a calibrated spectral camera can supply measured spectra.'
      notice('');return
    }
    $('#source').textContent=(mode==='import'?'':modelName()+' · ')+(cube?(mode==='import'?'Imported · '+(cube.source==='simulated'?'Example':cube.source):'RGB inference · 31 bands'):mode==='still'?'Frozen · RGB estimate':'Camera · RGB estimate')
    $('#explain').textContent=cube?(mode==='import'?'Source as labelled in your file. Each band uses its own display scale. The curve keeps the original units.':'Select a region on the image. Pin its curve, then choose another region. Each preview uses its own colour range. The graph compares the estimated relative intensities.'):
      'Align your face with the oval. Choose a patch on screen to inspect its estimated spectrum. The camera runs locally without audio. Closing this window stops it. No frames are saved.'
    notice(cube?(mode==='import'?(cube.sessionSec!=null?'Captured at '+cube.sessionSec.toFixed(2)+' s.':'This standalone cube has no session timestamp.'):'The model estimates one possible spectrum per pixel from RGB. This cannot establish tissue chemistry. Save cube downloads a file that may identify a face. Keep it private.'):mode==='camera'&&tracking?'Face guide follows supported detections. Check the patch position.':'The oval is a positioning guide. Left and right refer to the screen.')
    if(!$('#softRow').hidden)$('#explain').textContent+=' Smooth view affects only the image. Curves and saved values retain the original estimates.'
    if(cube&&mode==='created'&&cube.data.length>4000000)notice('Save cube keeps all 31 bands in a .crimson file. Use Open spectral cube to review it. The file may identify a face. Keep it private.')
    paint()
  }
  function freeze(){
    if(!stream)return
    stop();mode='still';$('#freeze').hidden=true;$('#source').textContent=modelName()+' · Frozen · RGB estimate'
    notice('Camera off. This frame stays in memory until you close the preview.');paint()
  }
  $('#freeze').onclick=freeze
  function useCube(result){
    stop();photo=null;mode='created';cube=result;$('#paint').checked=true;$('#blend').value=100
    reset();$('#modal').scrollTop=0
  }
  $('#generate').onclick=async()=>{
    if(cube||mode==='idle')return
    if(stream){
      if(video.readyState<2)return
      drawVideo(c,video);freeze()
    }
    const pixels=photo?photo.getContext('2d').getImageData(0,0,photo.width,photo.height):c.getImageData(0,0,W,H)
    useCube(createCube(pixels,model,photo?1:2))
  }
  $('#askCube').onclick=()=>{
    if(!cube||!curve)return
    const snapshot=cube,selected=band,location=point.slice(),oldPin=pin?.slice(),oldPoint=pinPoint?.slice()
    const caption=cube.sessionSec!=null?'Session '+(Math.floor(cube.sessionSec/60)+'m '+(cube.sessionSec%60).toFixed(2)+'s'):'Selected region'
    const summary=[caption,'Model '+(cube.model||'unspecified'),'RGB-estimated spectrum. Relative intensity at 400–700 nm in 10 nm steps. Selected '+bands[band]+' nm.',curve.map(v=>fmt(v,4)).join(', '),pin?'Pinned region '+pin.map(v=>fmt(v,4)).join(', '):''].join('\n')
    questionBox(api,{stamp:caption,summary},()=>openLens(api,snapshot,{point:location,band:selected,pin:oldPin,pinPoint:oldPoint}))
  }
  $('#saveCube').onclick=()=>{
    if(!cube)return
    cube.review={point:point.slice(),band,pin:pinPoint}
    if(cube.data.length>4000000)save('crimson-estimated-cube.crimson',packPhotoCube(cube),'application/octet-stream')
    else save('crimson-estimated-cube.json',serializeCube(cube))
  }
  $('#photo').onchange=async e=>{
    const file=e.target.files[0]
    if(!file||$('#captureControls').disabled)return
    if(file.size>20*1024**2||!['image/jpeg','image/png','image/webp'].includes(file.type)){notice('Select a JPEG, PNG or WebP under 20 MiB.');return}
    const btn=$('#camera');btn.disabled=true;$('#illumination').disabled=true;$('#method').disabled=true
    try{
      const image=await createImageBitmap(file)
      if(!active||mode!=='idle'){image.close();return}
      // Sample directly from the original central crop. Never enlarge input for estimation.
      try{
        const size=Math.min(200,Math.floor(image.width/4),Math.floor(image.height/3))
        if(!size)throw Error('Photo too small')
        const crop=document.createElement('canvas')
        crop.width=size*4;crop.height=size*3
        const detail=crop.getContext('2d')
        detail.imageSmoothingQuality='high'
        const scale=Math.max(crop.width/image.width,crop.height/image.height)
        detail.fillStyle='#000';detail.fillRect(0,0,crop.width,crop.height)
        detail.drawImage(image,(crop.width-image.width*scale)/2,(crop.height-image.height*scale)/2,image.width*scale,image.height*scale)
        c.drawImage(crop,0,0,W,H)
        photo=crop
      }finally{image.close()}
      mode='still';still=true;reset()
      notice('The preview shows the central 4∶3 crop. Select Create 31-band cube to analyse it.')
    }catch{notice('This photo did not open. Try a JPEG or PNG.')}
    finally{btn.disabled=false;if(active){$('#illumination').disabled=false;$('#method').disabled=false}e.target.value=''}
  }
  $('#sample').onclick=()=>{stop();cube=null;photo=null;mode='idle';rect=[200,144,93,129];position();c.clearRect(0,0,W,H);out.clearRect(0,0,W,H);$('#paint').checked=false;reset()}
  $('#camera').onclick=async()=>{
    if(stream||mode!=='idle')return
    const btn=$('#camera');btn.disabled=true;$('#illumination').disabled=true;$('#method').disabled=true
    try{
      const acquired=await camera()
      if(!active||mode!=='idle'||document.hidden){stopCamera(acquired);return}
      stream=acquired;video.srcObject=stream;await video.play()
      if(!active||!stream)return
      cube=null;mode='camera';still=false
      let detector=null
      try{if('FaceDetector' in window)detector=new FaceDetector({fastMode:true,maxDetectedFaces:1})}catch{}
      tracking=!!detector;drawVideo(c,video);reset()
      function frame(now){
        if(!active||still)return
        if(now-loop>85){
          loop=now;drawVideo(c,video);if(video.readyState>=2)$('#generate').disabled=false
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
    }catch{stop();if(active)notice('Camera unavailable. Check browser permission or open a saved cube.')}
    finally{btn.disabled=false;if(active){$('#illumination').disabled=false;$('#method').disabled=false}}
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
  $('#nm').oninput=e=>selectBand(+e.target.value)
  $('#soft').onchange=$('#paint').onchange=$('#blend').oninput=paint
  const observer=new ResizeObserver(()=>{if(active&&still)paint()})
  observer.observe(canvas)
  let imported=null
  unbind=bindPicker($,(choice,fit)=>{
    if(model?.id===privateId&&!fit&&mode!=='idle'&&!cube){api.close();return}
    model=choice==='prior'?null:choice==='local'?imported:choice==='private'?fit:skinModel
    if(!cube)$('#modelName').textContent=choice==='private'&&!fit?'Hyper-Skin · Sign in':modelName()
  },!saved)
  $('#usePrior').onclick=()=>{
    const select=$('#method')
    if(!select.querySelector('[value=prior]'))select.add(new Option('Smooth prior · baseline','prior'))
    select.value='prior';select.onchange()
  }
  $('#pin').onclick=()=>{pinPoint=pin?null:point.slice();pin=pin?null:curve.slice();$('#pin').textContent=pin?'Clear pin':'Pin curve';paint()}
  $('#curve').onclick=()=>save('crimson-curve.json',JSON.stringify({schema:'crimson/curve-v1',source:cube?.source||'estimated',model:cube?(cube.model||null):model?.id||'linear-smooth-v1',wavelengths:waves,units:cube?.units||'relative',curve,pin,region:{x:point[0]/W,y:point[1]/H}}))
  for(const el of all('#model,#cube'))el.onchange=async()=>{
    try{
      const file=el.files[0],packed=el.id==='cube'&&/\.crimson$/i.test(file?.name)
      if(packed&&file.size>1024+480000*31*4)throw Error('Oversized photo cube.')
      if(packed&&file.size===scanBytes){
        const scan=unpackScan(await file.arrayBuffer())
        if(active)reviewLights(api,scan,backToLens)
        return
      }
      const data=packed?unpackPhotoCube(await file.arrayBuffer()):JSON.parse(await readFile(file,el.id==='cube'?48:1))
      if(!active)return
      if(el.id==='model'){
        model=imported=readModel(data)
        if(!$('#method option[value=local]'))$('#method').add(new Option('Imported model','local'))
        $('#method').value='local';$('#method').onchange()
      }
      else{cube=packed?data:readCube(data);photo=null;stop();mode='import';$('#paint').checked=true}
      reset()
      if(cube?.review){
        const saved=cube.review
        if(saved.pin){
          manual(...saved.pin)
          $('#pin').click()
        }
        manual(...saved.point)
        selectBand(saved.band)
      }
    }catch{if(active)notice('Invalid or oversized file. Check the Crimson file format.')}
  }
  if(saved){
    useCube(saved)
    if(selection){point=selection.point;pin=selection.pin;pinPoint=selection.pinPoint;$('#pin').textContent=pin?'Clear pin':'Pin curve';selectBand(selection.band)}
  }else reset()
}
