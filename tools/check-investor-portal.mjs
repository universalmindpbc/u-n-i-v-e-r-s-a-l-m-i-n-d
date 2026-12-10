import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const portal = path.join(root, 'invest');
const html = fs.readFileSync(path.join(portal, 'index.html'), 'utf8');
const js = fs.readFileSync(path.join(portal, 'portal.js'), 'utf8');
const css = fs.readFileSync(path.join(portal, 'portal.css'), 'utf8');
const php = fs.readFileSync(path.join(portal, 'room.php'), 'utf8');
const htaccess = fs.readFileSync(path.join(portal, '.htaccess'), 'utf8');
for (const id of ['company', 'science', 'opportunity', 'access']) assert.match(html, new RegExp(`id="${id}"`));
for (const match of html.matchAll(/(?:src|href)="([^"#?]+)(?:[?#][^"]*)?"/g)) {
  const ref = match[1];
  if (/^(https:|mailto:|\.\/)/.test(ref)) continue;
  assert.ok(fs.existsSync(path.join(portal, ref)), `Missing local reference: ${ref}`);
}
assert.doesNotMatch(html + js, /<video\b|<audio\b|new Audio\(|getUserMedia|requestFullscreen/);
assert.match(js, /prefers-reduced-motion/);
assert.match(css, /prefers-reduced-motion/);
assert.match(js, /visibilitychange/);
assert.match(js, /showModal/);
assert.match(php, /session_regenerate_id\(true\)/);
assert.match(php, /hash_equals/);
assert.match(php, /active_invite\(\$invites/);
assert.match(php, /'secure' => true, 'httponly' => true, 'samesite' => 'Strict'/);
assert.match(php, /\$documents\[\$id\]/);
assert.match(htaccess, /\\\.private/);
assert.match(fs.readFileSync(path.join(portal, 'private-deny.htaccess'), 'utf8'), /Require all denied/);
assert.match(html, /hypothesis/);
assert.match(html, /A\$500,000/);
assert.match(html, /A\$300,000/);
assert.match(html, /A\$200,000/);
execFileSync(process.execPath, ['--check', path.join(portal, 'portal.js')], { stdio: 'inherit' });
const forbidden = /\b(?:should|could|would|shouldn't|couldn't|wouldn't)\b/i;
assert.doesNotMatch(html + js + php, forbidden);
console.log('Investor portal: local references, four destinations, motion controls, private-access boundaries and JavaScript syntax passed.');
