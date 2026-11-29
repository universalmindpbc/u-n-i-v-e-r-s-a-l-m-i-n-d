import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const source = fs.readFileSync(new URL('../i  a m/research/heart-check-context.js', import.meta.url), 'utf8');
const navigationSource = fs.readFileSync(new URL('../i  a m/research/heart-check-navigation.js', import.meta.url), 'utf8');

function navigationBrowser({ fullscreen = true, prefixed = false } = {}) {
  const events = new Map(), timers = new Map(), trace = [], storage = new Map(), recovery = [];
  let timerId = 0, finishExit;
  const element = () => ({ style: {}, addEventListener() {}, setAttribute() {}, append() {}, isConnected: false });
  const doc = {
    fullscreenElement: fullscreen ? {} : null,
    addEventListener: (name, callback) => events.set(name, callback),
    removeEventListener: name => events.delete(name),
    querySelectorAll: () => [{pause: () => trace.push('pause')}],
    querySelector: () => null, createElement: element, body: {append: node => recovery.push(node)},
  };
  const exit = () => {
    trace.push('exit-request');
    if (prefixed) return;
    return new Promise(resolve => { finishExit = resolve; });
  };
  doc[prefixed ? 'webkitExitFullscreen' : 'exitFullscreen'] = exit;
  const owner = { document: doc, frames: {length: 0}, location: {assign: href => trace.push(['navigate', href])} };
  const context = {
    URL, Date, JSON, Promise, document: doc, top: owner,
    location: new URL('https://staging.universalmind.tv/iam/check-in/'),
    setTimeout: (callback, delay) => { timers.set(++timerId, {callback, delay}); return timerId; },
    clearTimeout: id => timers.delete(id),
    sessionStorage: {setItem: (key, value) => storage.set(key, value)},
  };
  context.window = context;
  vm.runInNewContext(navigationSource, context);
  return {
    api: context.HeartCheckNavigation, trace, storage, recovery,
    finishExit() {
      doc.fullscreenElement = null;
      trace.push('exit-finished');
      finishExit?.();
      events.get(prefixed ? 'webkitfullscreenchange' : 'fullscreenchange')?.();
    },
    tick(delay) { for (const [id, timer] of timers) if (timer.delay === delay) { timers.delete(id); timer.callback(); } },
  };
}

const scanUrl = 'https://staging.universalmind.tv/vogue/iam/heart-check.php?offer=heart-rate&selection_source=checkin';

test('scan navigation waits for fullscreen exit and its settling interval, without loading an iframe', async () => {
  const result = navigationBrowser();
  const pending = result.api.navigate(scanUrl);
  assert.equal(result.api.navigate(scanUrl), pending);
  assert.deepEqual(result.trace, ['exit-request']);
  result.finishExit();
  await new Promise(setImmediate);
  assert.deepEqual(result.trace, ['exit-request', 'exit-finished']);
  result.tick(500);
  assert.equal(await pending, true);
  assert.deepEqual(result.trace, ['exit-request', 'exit-finished', 'pause', ['navigate', scanUrl]]);
  assert.equal(JSON.parse(result.storage.values().next().value).fullscreen, true);
});

test('prefixed Safari exit waits for fullscreenchange when the API returns no promise', async () => {
  const result = navigationBrowser({ prefixed: true });
  const pending = result.api.navigate(scanUrl);
  await Promise.resolve();
  assert.deepEqual(result.trace, ['exit-request']);
  result.finishExit();
  await new Promise(setImmediate);
  result.tick(500);
  assert.equal(await pending, true);
});

test('a failed fullscreen exit keeps the document and exposes a retry', async () => {
  const result = navigationBrowser();
  const pending = result.api.navigate(scanUrl);
  result.tick(5000);
  assert.equal(await pending, false);
  assert.deepEqual(result.trace, ['exit-request']);
  assert.equal(result.recovery.length, 1);
});

test('windowed entry navigates directly and external destinations are rejected', async () => {
  const result = navigationBrowser({ fullscreen: false });
  assert.equal(await result.api.navigate('https://example.com/vogue/iam/heart-check.php'), false);
  assert.deepEqual(result.trace, []);
  assert.equal(await result.api.navigate(scanUrl), true);
  assert.deepEqual(result.trace, ['pause', ['navigate', scanUrl]]);
});

test('completed scans and skipped scans wait for fullscreen exit before canonical TV entry', async () => {
  for (const prefixed of [false, true]) {
    for (const source of ['heart_check_inference', 'checkin']) {
      const result = navigationBrowser({ prefixed });
      const target = 'https://staging.universalmind.tv/iam/tv/?selection_source=' + source;
      const pending = result.api.navigate(target);
      assert.equal(result.api.navigate(target), pending);
      assert.deepEqual(result.trace, ['exit-request']);
      result.finishExit();
      await new Promise(setImmediate);
      assert.equal(result.trace.some(Array.isArray), false);
      result.tick(500);
      assert.equal(await pending, true);
      assert.deepEqual(result.trace, ['exit-request', 'exit-finished', 'pause', ['navigate', target]]);
      assert.equal(result.storage.size, 0, 'TV navigation does not create a new scan fullscreen intent');
    }
  }
});

test('failed fullscreen exit retains the completed-scan page with a TV retry', async () => {
  const result = navigationBrowser();
  const pending = result.api.navigate('https://staging.universalmind.tv/iam/tv/?selection_source=heart_check_inference');
  result.tick(5000);
  assert.equal(await pending, false);
  assert.deepEqual(result.trace, ['exit-request']);
  assert.match(result.recovery[0].textContent, /continue to TV/);
});

function browser({ embedded = false, isolated = true, fullscreen = false, storageBlocked = false, storage = new Map() } = {}) {
  const events = {}, buttons = {}, navigations = [], requests = [];
  const button = { hidden: true, addEventListener: (name, fn) => { buttons[name] = fn; } };
  const document = {
    fullscreenElement: null, querySelector: () => button,
    addEventListener: (name, fn) => { events[name] = fn; },
    documentElement: { requestFullscreen() { requests.push('fullscreen'); document.fullscreenElement = this; return Promise.resolve(); } },
  };
  const location = { href: 'https://staging.universalmind.tv/vogue/iam/heart-check.php?offer=heart-rate&selection_source=checkin', replace: href => navigations.push(href) };
  const parent = { document: { fullscreenElement: fullscreen ? {} : null, addEventListener() {} }, location };
  parent.parent = parent;
  const context = { document, location, Date, JSON, HeartCheckNavigation: { navigate: href => { navigations.push(href); } }, sessionStorage: {
    getItem: k => { if (storageBlocked) throw Error('unavailable'); return storage.get(k) || null; },
    setItem: (k, v) => { if (storageBlocked) throw Error('unavailable'); storage.set(k, v); },
    removeItem: k => storage.delete(k),
  }, crossOriginIsolated: isolated };
  context.window = context;
  context.parent = context.top = embedded ? parent : context;
  vm.runInNewContext(source, context);
  return { context, document, events, buttons, button, navigations, requests, storage };
}

test('fresh embedded scan promotes once with the complete check-in handoff', () => {
  const first = browser({ embedded: true, isolated: false, fullscreen: true });
  assert.deepEqual(first.navigations, [first.context.location.href]);
  assert.equal(first.context.HeartCheckContext.redirecting, true);
  assert.equal(first.requests.length, 0);
  first.storage.set('iam.heartCheck.fullscreenIntent.v1', JSON.stringify({href:first.context.location.href, at:Date.now(), fullscreen:true}));
  const loaded = browser({ storage: first.storage });
  loaded.events.DOMContentLoaded();
  assert.equal(loaded.navigations.length, 0);
  assert.equal(loaded.button.hidden, true);
  loaded.context.HeartCheckContext.afterCamera();
  assert.equal(loaded.button.hidden, false);
  assert.equal(loaded.requests.length, 0);
});

test('fullscreen restoration requires a fresh click after camera permission', async () => {
  const result = browser();
  result.events.DOMContentLoaded();
  result.document.fullscreenElement = {};
  result.context.HeartCheckContext.beforeCamera();
  result.document.fullscreenElement = null;
  result.context.HeartCheckContext.afterCamera();
  assert.equal(result.button.hidden, false);
  assert.equal(result.requests.length, 0);
  await result.buttons.click();
  assert.equal(result.requests.length, 1);
  assert.equal(result.button.hidden, true);
  result.document.fullscreenElement = null;
  result.context.HeartCheckContext.beforeNavigation();
  assert.equal(result.button.hidden, true, 'Fullscreen cannot be resumed during departure');
});

test('isolated embedding and standalone scans do not navigate or force fullscreen', () => {
  for (const embedded of [true, false]) {
    const result = browser({ embedded });
    result.events.DOMContentLoaded();
    result.context.HeartCheckContext.beforeCamera();
    result.context.HeartCheckContext.afterCamera();
    assert.equal(result.navigations.length, 0);
    assert.equal(result.requests.length, 0);
    assert.equal(result.button.hidden, true);
  }
});

test('unavailable storage does not prevent first-visit isolation recovery', () => {
  const result = browser({ embedded: true, isolated: false, storageBlocked: true });
  assert.equal(result.navigations.length, 1);
});

test('ordinary check-in routes and legacy study scans stay distinct', () => {
  for (const path of ['../i  a m/vogue-self-report.html', '../iam/check-in/index.html', '../i  a m/check-in-research.php']) {
    const page = fs.readFileSync(new URL(path, import.meta.url), 'utf8');
    assert.match(page, /heart-check\.php\?offer=heart-rate/);
    assert.doesNotMatch(page, /research\.php\?offer=heart-rate/);
  }
  const legacy = fs.readFileSync(new URL('../i  a m/research.php', import.meta.url), 'utf8');
  assert.match(legacy, /\$_GET\['study'\]/);
  assert.match(legacy, /require __DIR__ \. '\/heart-check\.php'/);
  const scan = fs.readFileSync(new URL('../i  a m/heart-check.php', import.meta.url), 'utf8');
  assert.match(scan, /Cross-Origin-Opener-Policy: same-origin/);
  assert.match(scan, /Cross-Origin-Embedder-Policy: require-corp/);
  const controller = fs.readFileSync(new URL('../i  a m/research/shen-heart-rate.js', import.meta.url), 'utf8');
  assert.ok(controller.indexOf('if (!window.crossOriginIsolated') < controller.indexOf('const acquiredStream = await acquireSharedVideoStream()'));
});
