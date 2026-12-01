import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const root = new URL('../', import.meta.url);
const read = name => fs.readFileSync(new URL('i%20%20a%20m/' + name, root), 'utf8');
const element = { addEventListener() {} };
let now = 0;
const window = { location: {search: ''}, dispatchEvent() {}, IAMBroadcastClock: { nowMs: () => now } };
const sandbox = {window, document: {querySelector: () => element}, URLSearchParams, CustomEvent: class {} };
for (const name of ['programme-catalogue-v1.js', 'cloudflare-stream-catalogue.js', 'comedy-channel-v1.js']) vm.runInNewContext(read(name), sandbox);
const catalogue = window.IAMProgrammeCatalogue;
const slots = Array.from(catalogue.comedyBroadcastSlots);
const epoch = Date.parse(catalogue.comedyEpochUtc);
const state = seconds => { now = epoch + seconds * 1000; return window.IAMComedyChannel.getState(); };
const sourceVideos = Array.from(catalogue.comedyProgrammes).filter(p => p.id !== 'comedy-midnight-gospel-trailer').flatMap(p => Array.from(p.segments));
assert.equal(slots.length, sourceVideos.length * 2);
assert.equal(slots.length, 38);
assert.deepEqual(slots.filter((_, i) => i % 2 === 0).map(s => [s.fileName, s.durationSeconds]), sourceVideos.map(s => [s.fileName, s.durationSeconds]));
let cursor = 0;
for (let i = 0; i < slots.length; i++) {
  const slot = slots[i];
  assert.equal(Boolean(slot.interstitial), Boolean(i % 2));
  if (i % 2) {
    assert.equal(slot.afterId, slots[i - 1].id);
    assert.equal(slot.durationSeconds, 144.34);
    assert.equal(slot.artist, 'Pendleton Ward & Duncan Trussell');
    assert.equal(slot.fileName, 'The Midnight Gospel _ Official Trailer _ Netflix.mp4');
  }
  for (const cycle of [0, 1, 7, 100]) {
    const start = cycle * catalogue.totalComedySeconds + cursor;
    assert.equal(state(start + .01).programme.id, slot.id);
    assert.equal(state(start + slot.durationSeconds - .01).programme.id, slot.id);
    assert.equal(state(start + slot.durationSeconds + .01).programme.id, slots[(i + 1) % slots.length].id);
    assert.ok(Math.abs(state(start + 10).segmentOffset - 10) < .002);
    if (i % 2) assert.match(window.IAMComedyChannel.programmeItems()[0].thumbnailUrl, /34acf7465e8ca30e8d7e2e4d39ca9f67/);
  }
  cursor = Math.round((cursor + slot.durationSeconds) * 100) / 100;
}
assert.equal(cursor, catalogue.totalComedySeconds);
assert.equal(state(120).programme.id, slots[0].id);
assert.equal(state(120).segmentOffset, 120);
console.log('Passed all 38 show/trailer boundaries across four rotations, intact source videos, wrap, thumbnail identity and direct clock entry.');
