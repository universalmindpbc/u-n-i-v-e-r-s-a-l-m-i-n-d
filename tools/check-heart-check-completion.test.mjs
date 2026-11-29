import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';

// Exercise the real controller with SDK/camera boundaries replaced by test doubles.
const source = fs.readFileSync(new URL('../i  a m/research/shen-heart-rate.js', import.meta.url), 'utf8')
  .replace(/^import[\s\S]*?from "[^"]+";\n/gm, '')
  .replaceAll('import.meta.url', '"https://staging.universalmind.tv/vogue/iam/research/shen-heart-rate.js"');
const flush = () => new Promise(setImmediate);
function controller({ deinitializeFails = false, handoffAccepted = true, measuredBpm = 74 } = {}) {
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
    testSdk: {getMeasurementResults: () => ({heart_rate_bpm: measuredBpm}), deinitialize() {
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
  assert.deepEqual(result.trace, ['sdk-release-start']);
  result.finishSdk(); await flush();
  assert.deepEqual(result.trace, ['sdk-release-start','sdk-release-finished','camera-stopped','overlay-release-start']);
  assert.equal(result.track.readyState, 'ended');
  result.finishOverlay(); await flush();
  assert.equal(result.trace.some(Array.isArray), false);
  result.tick(2200);
  await finished;
  assert.deepEqual(result.trace.slice(-3), [['handoff',74],'navigation-start',['navigate','https://staging.universalmind.tv/iam/tv/?selection_source=heart_check_inference']]);
  assert.equal(JSON.parse(result.storage.get('iamCurrentCheckinHeartRateV1')).heart_rate_bpm, 74);
});

test('SDK teardown failure still stops the camera and completes the handoff', async () => {
  const result = controller({deinitializeFails: true});
  const finished = result.run('finishAndContinue()');
  await flush();
  assert.equal(result.track.readyState, 'ended');
  result.finishOverlay(); await flush(); result.tick(2200); await finished;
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
  result.finishSdk(); await flush(); result.finishOverlay(); await flush();
  result.tick(2200); await finished;
  assert.equal(JSON.parse(result.storage.get('iamCurrentCheckinHeartRateV1') || 'null')?.heart_rate_bpm, 74);
  assert.equal(result.trace.filter(Array.isArray).at(-1)[0], 'navigate');
});

test('invalid or absent measurement never creates a BPM display record', async () => {
  const result = controller({measuredBpm: null});
  const finished = result.run('finishAndContinue()');
  result.finishSdk(); await flush(); result.finishOverlay(); await finished;
  assert.equal(result.storage.has('iamCurrentCheckinHeartRateV1'), false);
});
