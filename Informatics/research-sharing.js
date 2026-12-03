(() => {
  const toolbar=document.querySelector('.reading-toolbar');if(!toolbar)return;
  const menu=document.createElement('details');menu.className='research-share';
  menu.innerHTML='<summary aria-label="Share research and AI formats"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V3m-4 4 4-4 4 4M5 12v8h14v-8"/></svg><span>Share / AI</span></summary><div class="research-share-panel"><button type="button" data-copy-link>Copy research link</button><button type="button" data-copy-text>Copy research for AI</button><a data-format="reading" target="_blank" rel="noopener">Read or print</a><a href="/informatics/read/" target="_blank" rel="noopener">LLM wiki / reading room</a><a data-format="json" download>Download JSON</a><a data-format="csv" download>Download CSV</a><a data-format="text" download>Download text</a><p role="status"></p></div>';
  toolbar.append(menu);
  function url(){const u=new URL('/informatics/research/',location.origin);for(const [k,v] of new URLSearchParams(location.search))if(!['embedded','v','adaptiveFrame','musicTelevisionFrame'].includes(k))u.searchParams.append(k,v);u.hash=location.hash;return u;}
  let manifest;
  async function selection(){manifest ||= await fetch('/informatics/exports/research/index-map.json').then(r=>{if(!r.ok)throw Error('Research formats are unavailable.');return r.json();});const current=url(),p=current.searchParams,record=manifest.records[p.get('record')];if(record)return record;if(p.get('view')==='search'||p.get('collection')==='all'||['query','topic','journal','category','physiology','target','gene','condition','community','age','kind','period','trust','jadad'].some(k=>p.has(k))){current.hash='';const variant=(key,value)=>{const u=new URL(current);u.searchParams.set(key,value);return u.href;};return {reading:variant('reading','1'),downloads:{json:variant('format','json'),csv:variant('format','csv'),text:variant('format','text')}};}const collection=manifest.collections.find(c=>c.id===p.get('collection'));return collection?.chapters.find(c=>String(c.number)===p.get('chapter'))||collection||manifest;}
  async function update(){try{const s=await selection();menu.querySelector('[data-format=reading]').href=s.reading;for(const f of ['json','csv','text'])menu.querySelector('[data-format='+f+']').href=s.downloads[f];}catch(e){menu.querySelector('[role=status]').textContent=e.message;}}
  async function copy(value,message){await navigator.clipboard.writeText(value);menu.querySelector('[role=status]').textContent=message;}
  menu.querySelector('[data-copy-link]').onclick=()=>copy(url().href,'Research link copied.').catch(()=>{menu.querySelector('[role=status]').textContent='Copy the page address from your browser.';});
  menu.querySelector('[data-copy-text]').onclick=async()=>{try{const s=await selection(),r=await fetch(s.downloads.text);if(!r.ok)throw Error('Text is unavailable.');await copy(await r.text(),'Research text copied.');}catch(e){menu.querySelector('[role=status]').textContent='Use Download text to save this research.';}};
  menu.addEventListener('toggle',()=>{if(menu.open)update();});
  document.addEventListener('click',e=>{if(menu.open&&!menu.contains(e.target))menu.open=false;});
  menu.addEventListener('keydown',e=>{if(e.key==='Escape'){menu.open=false;menu.querySelector('summary').focus();}});
  update();
})();
