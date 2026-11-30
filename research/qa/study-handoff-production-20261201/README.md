# Completed-study app handoff — approved production release

Approved staging source: `fddc286c1f904c84d9b505cba731cda20e232ae5`, including website commits `e2d0290e6` and `e10ee092f`. Ben explicitly requested production publication on 1 December 2026. The existing `./deploy-panthurlive.sh iam-navigation` workflow published the twelve committed files listed in `tools/iam-navigation-release-files.txt`. No website source changed after approval.

## Production verification

- All twelve deployed files passed HTTP checks. Ten static responses matched the approved source byte for byte. The study page loaded the updated app script with its research isolation policy intact. The ordinary study API reported preview and ending-test modes disabled. All twelve production manifest hashes match the approved local source.
- Both staging-only ending-test endpoints return HTTP 404 on production.
- Dedicated muted Chromium verified the actual deployed study wallet control leaving the research document for `/iam/tv/`, opening the ordinary wallet, and removing the study document and cross-origin isolation from the app.
- Program: five thumbnails decoded. Sex-ed: sixteen thumbnails decoded. Fashion: three thumbnails decoded. Enter Live advanced actual scheduled TV playback. Three further wallet-flower/category/home cycles stayed in TV with no study results restored.
- Desktop global navigation loaded About, Program, both Technology pages, Science, RCT, Computer Vision, Privacy First, Business Model, Traction, Impact, Check In, Our Team and Shop. Global Program decoded all five thumbnails. TV returned to the ordinary app. Informatics, Participate and Contact retained their intended destinations.
- Desktop 1440 × 900 passed 22 checks; phone-size 390 × 844 passed five checks. Both successful runs reported zero uncaught page errors and zero attempted study writes. The first phone fixture restoration timed out; a fresh isolated browser passed without any website source change. Its diagnostic log is retained.
- Browser reports and screenshots are included beside this file. `desktop.json` and `mobile.json` record each completed run; `http.json` and `source-audit.json` record deployment parity.

## Test boundaries

Production study state was supplied by a browser-only completed-participant fixture. Every study POST was blocked; no attempted study writes occurred. No real participant, response, reward, payment, measurement or completion record was created or changed by these checks. The actual natural-end/after-check/completion path had already passed on the isolated staging endpoint and was approved by Ben; see the preceding staging QA record.

Chromium process arguments included `--mute-audio`, positively checked before navigation. Native fullscreen APIs and camera access were disabled in the test browser. Desktop and phone-size runs were sequential; each paused media and closed its browser afterward. This verifies deployed routing, technical playback, images and layout, not audible quality, physical mobile hardware or native Safari fullscreen.

## Evidence

- [Desktop Program](desktop-program.png)
- [Desktop Sex-ed](desktop-sex-ed.png)
- [Desktop Fashion](desktop-fashion.png)
- [Phone Program](mobile-program.png)
- [Phone Sex-ed](mobile-sex-ed.png)
- [Phone Fashion](mobile-fashion.png)
- Global navigation screenshots: `desktop-nav-*.png`.

The release commit records the deployment manifest, QA script and evidence only; deployed website bytes remain identical to the approved staging version.
