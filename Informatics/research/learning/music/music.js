(() => {
  const buttons = [...document.querySelectorAll('[data-biology]')];
  buttons.forEach(button => button.addEventListener('click', () => {
    buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    document.querySelectorAll('[data-biology-panel]').forEach(panel => {
      panel.hidden = panel.dataset.biologyPanel !== button.dataset.biology;
    });
  }));
})();
(() => {
  const buttons = [...document.querySelectorAll('[data-research-category]')];
  const cards = [...document.querySelectorAll('[data-research-groups]')];
  buttons.forEach(button => button.addEventListener('click', () => {
    const category = button.dataset.researchCategory;
    buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    let count = 0;
    cards.forEach(card => {
      card.hidden = category !== 'all' && !card.dataset.researchGroups.split(' ').includes(category);
      if (!card.hidden) count++;
    });
    document.querySelector('#music-research-count').textContent =
      button.textContent + ' · ' + count + (document.querySelector('#music-research-count').dataset.unit==='source' ? (count === 1 ? ' source' : ' sources') : (count === 1 ? ' study' : ' studies'));
  }));
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#study-"]');
    if (link && document.getElementById(link.hash.slice(1))?.hidden) {
      buttons.find(button => button.dataset.researchCategory === 'all')?.click();
    }
  });
  // Pause the decorative clip when its section leaves the viewport.
  const frame = document.querySelector('#needs-frame');
  if (!frame) return;
  let visible = false;
  const notify = () => frame.contentWindow?.postMessage(
    {type:'music:needs-visibility', visible:visible && !document.hidden}, location.origin);
  new IntersectionObserver(entries => {visible = entries[0].isIntersecting; notify();}).observe(frame);
  frame.addEventListener('load', notify);
  document.addEventListener('visibilitychange', notify);
  window.addEventListener('pagehide', () => {visible = false; notify();});
})();

// One clock carries light from the hub to the hexagon, then between musical nodes.
(() => {
  const figure = document.querySelector('.network-figure');
  if (!figure) return;
  const button = figure.querySelector('.network-motion');
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const hub = figure.querySelector('.hub-halo');
  const hexagon = figure.querySelector('.hex-aura');
  const halos = [...figure.querySelectorAll('[data-network-node]')];
  const routes = [...figure.querySelectorAll('[data-network-route]')].map(element => {
    const points = element.dataset.networkRoute.split(' ').map(point => point.split(',').map(Number));
    const lengths = points.slice(1).map((point,i) => Math.hypot(point[0]-points[i][0],point[1]-points[i][1]));
    return {element,points,lengths,total:lengths.reduce((a,b)=>a+b,0),window:element.dataset.window.split(',').map(Number)};
  });
  let visible = false, paused = preference.matches, chosen = false, clock = 0, previous = null, frame = null;
  const pulse = (phase,centre,width) => Math.max(0,1-Math.abs(phase-centre)/width)**2;
  function draw(phase) {
    routes.forEach(route => {
      const [start,end] = route.window;
      const progress = (phase-start)/(end-start);
      if (progress < 0 || progress > 1) {route.element.setAttribute('opacity','0');return;}
      // Gentle acceleration and deceleration make each arrival readable.
      let distance = (.5-.5*Math.cos(progress*Math.PI))*route.total;
      let segment = 0;
      while (segment < route.lengths.length-1 && distance > route.lengths[segment]) distance -= route.lengths[segment++];
      const fraction = distance/route.lengths[segment];
      const [a,b] = [route.points[segment],route.points[segment+1]];
      route.element.setAttribute('transform',`translate(${a[0]+(b[0]-a[0])*fraction} ${a[1]+(b[1]-a[1])*fraction})`);
      route.element.setAttribute('opacity',String(Math.min(1,progress*8,(1-progress)*10)));
    });
    const breath = pulse(phase,.08,.12);
    hub.setAttribute('r',String(46+24*breath));
    hub.setAttribute('opacity',String(.18+.32*breath));
    hexagon.setAttribute('opacity',String(.3*pulse(phase,.29,.15)));
    halos.forEach(halo => {
      const arrival = {lyrics:.98,melody:.72,rhythm:.86}[halo.dataset.networkNode];
      const strength = Math.max(pulse(phase,.56,.08),pulse(phase,arrival,.07));
      halo.setAttribute('r',String(22+20*strength));
      halo.setAttribute('opacity',String(.10+.15*strength));
    });
  }
  function tick(now) {
    if (previous !== null) clock += Math.min(now-previous,80);
    previous = now;
    draw((clock%9600)/9600);
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    const playing = visible && !paused && !document.hidden;
    figure.dataset.networkPlaying = String(playing);
    figure.dataset.networkPaused = String(paused);
    button.setAttribute('aria-pressed',String(paused));
    button.setAttribute('aria-label',paused?'Play diagram animation':'Pause diagram animation');
    button.querySelector('span').textContent = paused?'Play animation':'Pause animation';
    if (playing && frame === null) {previous=null;frame=requestAnimationFrame(tick);}
    else if (!playing && frame !== null) {cancelAnimationFrame(frame);frame=null;previous=null;}
  }
  button.hidden = false;
  button.addEventListener('click',() => {chosen=true;paused=!paused;sync();});
  preference.addEventListener('change',() => {
    if (!chosen) {
      paused=preference.matches;
      if (paused) {clock=0;draw(0);}
    }
    sync();
  });
  new IntersectionObserver(entries => {visible=entries[0].isIntersecting;sync();},{threshold:.15}).observe(figure);
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('pagehide',() => {visible=false;sync();});
  sync();
})();
