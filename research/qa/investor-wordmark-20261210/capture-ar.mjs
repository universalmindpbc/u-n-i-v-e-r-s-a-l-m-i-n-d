import {chromium} from '/Users/benkorbel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const server=await chromium.launchServer({headless:true,executablePath:'/Users/benkorbel/Library/Caches/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-mac-arm64/chrome-headless-shell',args:['--mute-audio']});
assert(server.process().spawnargs.includes('--mute-audio'));
const browser=await chromium.connect(server.wsEndpoint());
try {
 const page=await browser.newPage({viewport:{width:1440,height:1000}});
 await page.goto('https://staging.universalmind.tv/invest/#home',{waitUntil:'networkidle'});
 await page.waitForFunction(()=>document.querySelector('.brand .is-visible')?.lang==='ar',{timeout:24000});
 await page.waitForTimeout(2200);
 await page.setViewportSize({width:1441,height:1000});await page.setViewportSize({width:1440,height:1000});await page.waitForTimeout(400);
 assert(await page.locator('#home-title').isVisible());assert(await page.locator('.hero-flower').isVisible());
 await page.screenshot({path:fileURLToPath(new URL('./qa/desktop-ar.png',import.meta.url)),fullPage:true});
 console.log('Arabic screenshot captured after settled transition and complete repaint.');
} finally {await browser.close();await server.close();}
