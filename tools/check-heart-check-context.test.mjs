import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const source = fs.readFileSync(new URL('../i  a m/research/heart-check-context.js', import.meta.url), 'utf8');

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
  const context = { document, location, Date, JSON, sessionStorage: {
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
