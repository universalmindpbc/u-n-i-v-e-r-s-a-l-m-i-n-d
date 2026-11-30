import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';

// Exercise the real controller with SDK/camera boundaries replaced by test doubles.
const source = fs.readFileSync(new URL('../i  a m/research/shen-heart-rate.js', import.meta.url), 'utf8')
  .replace(/^import[\s\S]*?from "[^"]+";\n/gm, '')
  .replaceAll('import.meta.url', '"https://staging.universalmind.tv/vogue/iam/research/shen-heart-rate.js"');
const flush = () => new Promise(setImmediate);
function controller({ deinitializeFails = false, handoffAccepted = true, measuredBpm = 74, resultGetter } = {}) {
  const trace = [], nodes = new Map(), timers = new Map(), storage = new Map();
  let timerId = 0, finishSdk, finishOverlay;
  const element = () => ({ dataset: {}, hidden: false, children: [], events: {}, classList: { add() {} },
    setAttribute() {}, removeAttribute() {}, focus() {}, addEventListener(name, callback) { this.events[name] = callback; },
    append(...children) { this.children.push(...children); }, replaceChildren(...children) { this.children = children; },
  });
  const document = {
    querySelector(selector) { if (!nodes.has(selector)) nodes.set(selector, element()); return nodes.get(selector); },
    querySelectorAll: () => [], createElement: element, createTextNode: value => ({ textContent: value }),
  };
  const track = { readyState: 'live', stop() { this.readyState = 'ended'; trace.push('camera-stopped'); } };
  const context = vm.createContext({ document, console, URL, URLSearchParams, Date, Promise, Number,
    location: new URL('https://staging.universalmind.tv/vogue/iam/heart-check.php?offer=heart-rate&selection_source=checkin'),
    sessionStorage: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) },
    studyMode: false, studyMeasurementSeconds: 10, warmHeartCheckAssets() {},
    setTimeout(callback, delay) { timers.set(++timerId, {callback, delay}); return timerId; },
    clearTimeout: id => timers.delete(id), clearInterval() {}, cancelAnimationFrame() {}, addEventListener() {},
    HeartCheckContext: {beforeNavigation: () => trace.push('navigation-start')},
    HeartCheckNavigation: {navigate: async href => { trace.push(['navigate', href]); return true; }},
    handoffHeartCheckToHomepage: async rate => { trace.push(['handoff', rate]); return {accepted: handoffAccepted}; },
    testStream: {getTracks: () => [track]},
    testSdk: {getMeasurementResults: () => resultGetter ? resultGetter() : ({heart_rate_bpm: measuredBpm}), deinitialize() {
      trace.push('sdk-release-start');
      if (deinitializeFails) throw Error('Test teardown failure');
      return new Promise(resolve => {finishSdk = () => {trace.push('sdk-release-finished');resolve();};});
    }},
    testOverlay: {cleanup() {trace.push('overlay-release-start');return new Promise(resolve => {finishOverlay = () => {trace.push('overlay-release-finished');resolve();};});}},
  });
  context.window = context;
  vm.runInContext(source, context);
  vm.runInContext('shenaiSDK = testSdk; sharedCameraStream = testStream; deepARSession = testOverlay;', context);
  return {trace, nodes, track, storage, context,
    run: expression => vm.runInContext(expression, context),
    finishSdk: () => finishSdk?.(), finishOverlay: () => finishOverlay?.(),
    tick(delay) {for(const [id,timer] of timers) if(timer.delay===delay){timers.delete(id);timer.callback();}},
  };
}

test('completed-scan callback awaits SDK and camera cleanup, submits one handoff, then uses guarded TV navigation', async () => {
  const result = controller();
  const finished = result.run('finishAndContinue()');
  await result.run('finishAndContinue()');
  assert.deepEqual(result.trace, []);
  result.tick(0); await flush();
  assert.deepEqual(result.trace, ['sdk-release-start']);
  result.finishSdk(); await flush();
  assert.deepEqual(result.trace, ['sdk-release-start','sdk-release-finished','camera-stopped','overlay-release-start']);
  assert.equal(result.track.readyState, 'ended');
  result.finishOverlay(); await flush();
  assert.equal(result.trace.some(Array.isArray), false);
  result.tick(3000);
  await finished;
  assert.deepEqual(result.trace.slice(-3), [['handoff',74],'navigation-start',['navigate','https://staging.universalmind.tv/iam/tv/?selection_source=heart_check_inference']]);
  assert.equal(JSON.parse(result.storage.get('iamCurrentCheckinHeartRateV1')).heart_rate_bpm, 74);
});

test('SDK teardown failure still stops the camera and completes the handoff', async () => {
  const result = controller({deinitializeFails: true});
  const finished = result.run('finishAndContinue()');
  result.tick(0); await flush();
  assert.equal(result.track.readyState, 'ended');
  result.finishOverlay(); await flush(); result.tick(3000); await finished;
  assert.equal(result.trace.filter(Array.isArray).at(-1)[0], 'navigate');
});

for (const route of ['skip', 'error']) test(`${route} departure releases resources and uses the same guarded navigation`, async () => {
  const result = controller();
  if(route==='skip')result.nodes.get('[data-heart-rate-skip]').events.click();
  else {
    result.run('showStatus("Camera unavailable", {allowContinue: true})');
    const link=result.nodes.get('[data-shen-status]').children.at(-1);
    let prevented=false;
    link.events.click({preventDefault(){prevented=true;}});
    assert.equal(prevented,true);
  }
  const departure=result.run('leavingHeartCheck');
  result.finishSdk(); await flush(); result.finishOverlay(); await departure;
  assert.equal(result.track.readyState,'ended');
  assert.deepEqual(result.trace.at(-1),['navigate','https://staging.universalmind.tv/iam/tv/?selection_source=checkin']);
});

for (const handoffAccepted of [false, true]) test(`completed measurement remains visible when inference handoff acceptance is ${handoffAccepted}`, async () => {
  const result = controller({handoffAccepted});
  const finished = result.run('finishAndContinue()');
  result.tick(0); await flush();
  result.finishSdk(); await flush(); result.finishOverlay(); await flush();
  result.tick(3000); await finished;
  assert.equal(JSON.parse(result.storage.get('iamCurrentCheckinHeartRateV1') || 'null')?.heart_rate_bpm, 74);
  assert.equal(result.trace.filter(Array.isArray).at(-1)[0], 'navigate');
});

test('invalid or absent measurement never creates a BPM display record', async () => {
  const result = controller({measuredBpm: null});
  const finished = result.run('finishAndContinue()');
  result.tick(0); await flush();
  result.tick(5000); await flush();
  result.finishSdk(); await flush(); result.finishOverlay(); await finished;
  assert.equal(result.storage.has('iamCurrentCheckinHeartRateV1'), false);
  assert.equal(result.trace.some(Array.isArray), false, 'Missing result never navigates automatically');
  assert.equal(result.nodes.get('[data-shen-status]').hidden, false);
  assert.deepEqual(result.nodes.get('[data-shen-status]').children.filter(e => e.href).map(e => e.textContent), ['Try Heart Check again.', 'Continue without measuring.']);
});

// A native completion event can arrive before its result becomes readable.
test('completion waits for callback return and a final result before releasing the SDK', async () => {
  let ready = false;
  const result = controller({resultGetter: () => ready ? {heart_rate_bpm: 81} : null});
  const finished = result.run('finishAndContinue()');
  assert.equal(result.trace.includes('sdk-release-start'), false, 'No teardown inside the SDK completion callback');
  result.tick(0); await flush();
  assert.equal(result.trace.includes('sdk-release-start'), false, 'Keep SDK alive while the result is unavailable');
  ready = true;
  result.tick(100); await flush();
  assert.equal(result.trace.includes('sdk-release-start'), true);
  assert.equal(JSON.parse(result.storage.get('iamCurrentCheckinHeartRateV1')).heart_rate_bpm, 81);
  result.finishSdk(); await flush(); result.finishOverlay(); await flush(); result.tick(3000); await finished;
});

for (const kind of ['resolved-promise', 'throw', 'hung-promise']) test(`final result getter: ${kind}`, async () => {
  const result = controller({resultGetter: () => {
    if (kind === 'throw') throw new Error('SDK read failed');
    if (kind === 'hung-promise') return new Promise(() => {});
    return Promise.resolve({heart_rate_bpm: 79.4});
  }});
  const finished = result.run('finishAndContinue()');
  result.tick(0); await flush();
  if (kind === 'hung-promise') {result.tick(5000); await flush();}
  result.finishSdk(); await flush(); result.finishOverlay(); await flush();
  if (kind === 'resolved-promise') {
    assert.equal(result.nodes.get('[data-heart-rate-result-value]').textContent, '79');
    assert.equal(result.nodes.get('[data-heart-rate-result]').hidden, false);
    assert.equal(result.trace.some(Array.isArray), false, 'No navigation before the full result hold');
    result.tick(2999); await flush();
    assert.equal(result.trace.some(Array.isArray), false);
    result.tick(3000);
  }
  await finished;
  if (kind !== 'resolved-promise') {
    assert.equal(result.nodes.get('[data-shen-status]').hidden, false);
    assert.equal(result.trace.some(Array.isArray), false);
  }
  assert.equal(result.track.readyState, 'ended');
});

test('result remains visible through navigation and a duplicate completion event', async () => {
  const result = controller();
  const finished = result.run('finishAndContinue()');
  result.tick(0); await flush(); result.finishSdk(); await flush(); result.finishOverlay(); await flush();
  const reading = result.nodes.get('[data-heart-rate-result]');
  assert.equal(reading.hidden, false);
  await result.run('finishAndContinue()');
  assert.equal(result.trace.filter(e => e === 'sdk-release-start').length, 1);
  result.tick(3000); await finished;
  assert.equal(reading.hidden, false);
  assert.equal(result.nodes.get('[data-heart-rate-result-value]').textContent, '74');
  assert.equal(result.trace.filter(e => Array.isArray(e) && e[0] === 'handoff').length, 1);
});

test('retry restarts Heart Check through guarded navigation after cleanup', async () => {
  const result = controller();
  result.run('showStatus("Final reading unavailable", {allowRetry: true, allowContinue: true})');
  const retry = result.nodes.get('[data-shen-status]').children.find(e => e.textContent === 'Try Heart Check again.');
  let prevented = false;
  retry.events.click({preventDefault(){prevented=true;}});
  assert.equal(prevented,true);
  const departure = result.run('leavingHeartCheck');
  result.finishSdk(); await flush(); result.finishOverlay(); await departure;
  assert.equal(result.track.readyState,'ended');
  assert.deepEqual(result.trace.at(-1),['navigate',result.context.location.href]);
});

test('a result arriving after timeout cannot create a reading or navigate', async () => {
  let resolveResult;
  const result = controller({resultGetter: () => new Promise(resolve => {resolveResult=resolve;})});
  const finished = result.run('finishAndContinue()');
  result.tick(0); await flush(); result.tick(5000); await flush();
  result.finishSdk(); await flush(); result.finishOverlay(); await finished;
  resolveResult({heart_rate_bpm:82}); await flush();
  assert.equal(result.storage.has('iamCurrentCheckinHeartRateV1'),false);
  assert.equal(result.trace.some(Array.isArray),false);
});

test('study completion awaits its final result and retains the study save path', async () => {
  const result = controller();
  result.context.studyMode=true;
  result.context.studyValues=values=>values;
  result.context.saveStudyScan=async values=>result.trace.push(['study-save',values.heart_rate_bpm]);
  const finished=result.run('finishAndContinue()');
  result.tick(0); await flush(); result.finishSdk(); await flush(); result.finishOverlay(); await finished;
  assert.deepEqual(result.trace.at(-1),['study-save',74]);
  assert.equal(result.storage.has('iamCurrentCheckinHeartRateV1'),false);
  assert.equal(result.trace.some(e=>Array.isArray(e)&&e[0]==='navigate'),false);
});

test('an early token rejection waits for SDK creation and shows recovery without an unhandled rejection', async () => {
  const result=controller();
  let resolveSdk;
  Object.assign(result.context, {
    SharedArrayBuffer, crossOriginIsolated:true,
    navigator:{mediaDevices:{getUserMedia:async()=>({getTracks:()=>[result.track],getVideoTracks:()=>[result.track],getAudioTracks:()=>[]})}},
    createDeepARBrightGlasses:async()=>null,
    CreateShenaiSDK:()=>new Promise(resolve=>{resolveSdk=resolve;}),
    fetch:async()=>({ok:false,json:async()=>({error:'Please wait before starting another heart-rate check.'})}),
  });
  result.context.HeartCheckContext.beforeCamera=()=>{};
  result.context.HeartCheckContext.afterCamera=()=>{};
  result.run('shenaiSDK=null; deepARSession=null; sharedCameraStream=null;');
  const starting=result.run('beginShenMeasurement()');
  await flush(); await flush();
  resolveSdk(result.context.testSdk); await flush();
  result.finishSdk(); await starting;
  assert.equal(result.track.readyState,'ended');
  assert.equal(result.nodes.get('[data-shen-status]').hidden,false);
  assert.equal(result.nodes.get('[data-shen-status]').children[0].textContent,'Please wait before starting another heart-rate check.');
  assert.equal(result.trace.some(Array.isArray),false);
});
