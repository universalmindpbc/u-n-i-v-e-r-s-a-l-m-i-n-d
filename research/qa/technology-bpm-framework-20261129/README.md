# I AM navigation and BPM staging verification — 29 November 2026

Source deployed through the existing Panthur staging script: `a0f7cf909e6af62e6d7082aa003b1456b266d6e6`.
Environment: https://staging.universalmind.tv.
Production remains at `2f712d4873539ebf678d88a36d6881d79a28950f`.

## Changes and diagnosis

- A completed BPM display record depended on acceptance of the optional server handoff. A simulated HTTP 503 reproduced the missing reading. A valid completed measurement now stays in the current tab session independently of that handoff. The original visitor's network trace was unavailable; this verifies the reproduced failure condition.
- The TV parent intercepted Technology's local Framework fragment link and resolved it through the shared base URL as a home destination. Fragment controls now remain with the embedded page. Framework opens and closes inside Technology.
- Embedded Program retained its standalone markup flag and sent Enter Live to induction. Program now detects the existing parent TV and switches that player's channel, preserving check-in and measurement state.
- The default global menu hides Business Model, Traction, Impact, Check-in, Our Team, Shop and Contact behind an accessible SVG triple-plus button after Privacy First. Closing navigation restores its compact state. The existing TV link remains available.
- Wallet Program controls use a pointer cursor and visible keyboard focus.
- Staging QA caught a stale stylesheet cached at a future version URL by the candidate harness. The stylesheet reference was refreshed, and candidate asset interception now supplies local bytes without fetching future asset URLs from staging. Final HTTP QA checks the exact browser URLs as well as cache-busted file bodies.

## Verified

- 24 local regression tests passed: scan completion/cleanup, accepted and failed handoffs, invalid measurements, isolation/fullscreen sequencing, embedded Program modes, failed channel joins and standalone entry.
- Portal route checks passed: 14 legacy routes, 29 chapter checks and 3 ordered maps. JavaScript and shell syntax and Git whitespace checks passed.
- `http-qa.json`: all 47 deployed files, 7 exact browser asset URLs and 3 canonical routes match the committed source. The existing email-protection transform is reversed for comparison. The dynamic PHP page retains isolation headers and the expected script version.
- `staging-chromium-verified-complete-fullscreen.json`: fresh portal → check-in → Heart Check → TV → Technology → Framework open/close → Program Videos/Safety Cushion → existing TV. The BPM appears as 74, the check-in remains intact, Framework stays in Technology, and Enter Live causes no top-level document navigation. No page errors were recorded.
- The Chromium journey uses the real Shen SDK initialization with a fake camera, then injects a synthetic 74 BPM completion. Handoff returned 202; inference and selection returned 200; the inference and BPM appeared in Technology. Camera cleanup and simulated fullscreen-exit ordering passed, and TV rendered without a refresh.
- `staging-webkit-handoff-failure-complete-fullscreen.json`: the same navigation journey retains the synthetic BPM when the optional handoff returns 503. WebKit uses a mock SDK, blocks real camera and all media playback, and stubs only the final channel join. It verifies navigation and rendering, not WebKit decoding.
- `menu-qa.json`: keyboard Enter/Space expansion and collapse, reset on reopen, reachable final menu item and no horizontal overflow at 1440×1000 and 390×844. A fresh session hides absent BPM. Standalone Framework remains on Technology.
- `programme-staging.json`: a fresh visit uses `no_checkin_random`, then Program selects the live Safety Cushion channel without restarting check-in. Real video playback advanced 1.498 seconds over a 1.5 second observation, with readyState 4 and paused false.
- Browser screenshots of Technology, Framework and both menu layouts were inspected.

## Safety and limits

Every Chromium playback check used a separate headless process with `--mute-audio`, confirmed from process arguments before navigation. WebKit blocked playback APIs, audio APIs and media requests. All automated media were paused and browser contexts closed after verification. Ben's browser, display and native fullscreen were untouched.

The completion tests use synthetic measurement data. They verify application behavior and state retention; they do not validate a physiological reading or an actual Safari camera-permission dialog. The 390px run is a viewport check, not a physical phone test. No claim of subjective sound quality is made.

Early baseline/candidate JSON records and the first staging cache failure are retained as diagnostic evidence. The final successful records are the files named above. The source and staging deployment manifest are committed; the completed record is pushed to `origin/staging`. Production has not been modified.
