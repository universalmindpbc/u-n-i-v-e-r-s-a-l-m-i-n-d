# Completed-study app handoff — staging verification

Website source: `e10ee092f` (includes handoff commit `e2d0290e6`). Deployed through the existing Panthur `iam-navigation` release, twelve committed website files. Production remains at the prior approved release; this task made no production writes.

## What changed

Completed study navigation now leaves the research document before opening the ordinary app. Wallet, Program, Sex-ed, community and global navigation retain their requested destination. Leaving stops the study synchronizer and player; Safari fullscreen exit settles before navigation. The results page no longer stays behind TV or reappears when the wallet closes.

The study retains its cross-origin isolation headers. Ordinary TV runs outside that research frame, allowing the normal Cloudflare thumbnails to load. A second regression discovered during repeated checks involved Program cards rendering before thumbnail metadata arrived. Their render signature now includes image identity, so placeholders refresh when the catalogue arrives without rebuilding for every changing preview timestamp.

## Proof link

https://staging.universalmind.tv/vogue/iam/study-ending-test.php

Press Play to watch the actual final ten seconds, then complete the after-check and questions. Open the wallet or navigation from the results. The browser leaves the study URL and enters the app. The shortcut uses the existing staging-only cookie and test store, has no fabricated baseline, and never contributes to the participant cohort. Ordinary participant duration requirements remain unchanged.

## Verified

- Desktop 1440 × 900 and phone-size 390 × 844: actual video playback reached its natural `ended` event; the after-check, questions, reward and completed results followed. The unlocked wallet navigated to `/iam/tv/`; no study DOM remained. Repeated wallet-flower, category and wallet-home interactions retained TV. Both complete runs passed with no uncaught page errors.
- Program: all five channel images decoded from wallet entry and the global menu. Sex-ed: all sixteen lesson images decoded. Fashion: all three channel images decoded. Enter Live started the scheduled TV programme. Further pointer interaction checks passed after the thumbnail loading fix.
- Global navigation: About, Program, both Technology pages, Science, RCT, Computer Vision, Privacy First, Business Model, Traction, Impact, Check In, Our Team and Shop loaded their intended page. TV returned to `/iam/tv/`. Technology, Research, Shop and More expanded correctly. A separate phone-size completed-study menu check opened About successfully.
- Informatics and the deliberate Participate destination returned HTTP 200. Participate reached its login entry; no new participant was enrolled. Contact retained its mailto destination; no message was sent.
- Playwright WebKit: Program and Sex-ed thumbnails decoded and screenshots were checked with playback disabled before navigation and media requests blocked.
- 55 Node regression tests passed; PHP 8.3 WASM study API tests passed, including isolation, real-end gating, duration enforcement, retry recovery and production rejection of the ending-test route. Fullscreen utility tests passed for standard and WebKit APIs, delayed events, failures and ordinary navigation. Portal route checks passed.
- Final HTTP verification covered all twelve deployed responses. Static bytes matched local committed source; PHP responses passed interface checks. Legacy index and Program redirects were verified through their canonical or embedded entry.

## Screenshots

- [Program, desktop](desktop-pointer-program.png)
- [Sex-ed, desktop](desktop-pointer-sex-ed.png)
- [Fashion, desktop](desktop-pointer-fashion.png)
- [Program, phone size](mobile-program.png)
- [Sex-ed, phone size](mobile-sex-ed.png)
- [Fashion, phone size](mobile-fashion.png)
- Global destination screenshots: `desktop-nav-*.png`.
- WebKit screenshots: `webkit-program.png`, `webkit-sex-ed.png`.

## Test boundaries

Media QA ran in a separate headless Chromium process with `--mute-audio` confirmed before navigation. Native fullscreen was stubbed; no desktop or personal browser was operated. All media was paused and browsers closed afterward. This verifies technical playback and routing, not audible quality or real Safari fullscreen transitions.

The camera remained disabled. The actual Heart Check UI and persistence path were exercised with a synthetic after-reading in isolated test storage. Real camera measurement quality was not tested. The ordinary app used its no-check-in random selection; Enter Live then used the real scheduled programme without a forced track query.

`desktop.json`, `mobile.json`, `desktop-pointer.json` and `webkit.json` record successful runs. Earlier diagnostic logs are retained for traceability; `before.json` ended at a test-selector issue and is not a completed baseline reproduction. The early desktop shelf-transition capture was replaced by the successful pointer screenshots. Phone test selectors were refined to use labels and the active wallet panel.
