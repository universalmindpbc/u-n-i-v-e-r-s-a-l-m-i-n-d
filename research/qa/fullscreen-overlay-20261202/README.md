# Fullscreen overlay pathway fix — 2 December 2026

## Status

Staging candidate only. Website source commit: `0c5e5e96c405cf10f55dca01f249b62ffd82822f`. Based on the approved Comedy candidate `16743cab1e8d05f76b9ecbaa2e1c093138f460d3`. Production is unchanged. Ben's Comedy approval remains valid; this additional fullscreen change requires staging proof before a combined production release.

Proof: https://staging.universalmind.tv/vogue/iam/index.html

## Finding and evidence

Ben reported that Safari's View → Enter Full Screen path avoids the intermittent Copy All circle, while the site's top-right arrow can trigger it after navigating between channels. A fresh visit did not reproduce it on his later check.

The live pre-fix diagnostic reproduced a relevant application-state defect. After Music → Comedy, a paused, retained music video still occupied 1,770,209 square CSS pixels, larger than the current Comedy video's 1,411,200. After Music → Sex Ed, the retained music video occupied 4,829,832 square CSS pixels even with opacity zero and visibility hidden. Its decoded source and paused state remained available. See `before-navigation-diagnostic.json`.

WebKit's `WebFullScreenManager::updateMainVideoElement` scans the fullscreen element's descendant videos and chooses the largest rendered bounds. The inspected implementation excludes missing renderers and empty rectangles; it does not exclude opacity-hidden or occluded videos. It also observes pause/seeking events and can request text recognition on the selected paused video. This connects the measured navigation state to a plausible trigger for Ben's Safari symptom. It is not an actual Safari badge reproduction or proof of a unique cause.

Primary sources:

- [WebKit fullscreen manager](https://github.com/WebKit/WebKit/blob/main/Source/WebKit/WebProcess/FullScreen/WebFullScreenManager.cpp) — `updateMainVideoElement`, `setMainVideoElement`, `mainVideoElementTextRecognitionTimerFired`.
- [WebKit issue 283671](https://bugs.webkit.org/show_bug.cgi?id=283671) — native Live Text interference over paused video in element fullscreen.

## Change

Inactive TV media now has no rendered area before the fullscreen request and after channel changes. This covers the homepage background, paused music/Fashion/radio layers, inactive Comedy and Sex Ed worlds, inactive editorial and GIF video layers, and standby music handoff videos. The source elements and playback positions remain available for return navigation and buffered handoff.

The fullscreen button no longer creates a music player as a side effect. Its native-video fallback follows the active Comedy, Sex Ed, Fashion, radio, editorial or ethics presentation. Standard element fullscreen still uses the shared TV root; study embedding retains its parent owner.

Old CSS comments claiming Live Text suppression were corrected. Selection/drag suppression remains useful interaction styling, but it is not a Safari image-analysis opt-out.

## Why earlier remedies left a gap

The prior investigation recovered three substantive approaches: July selection/drag CSS (`6f6167037`), August fullscreen-ancestor CSS (`d1a892ca7`), and the August JBH-only canvas mirror (`91fc84e4a`). None removed all retained native video bounds after cross-channel navigation. Earlier string/layout tests also did not verify the native macOS Safari control. The current change addresses that retained-video trigger without replacing the shared renderer.

Prior investigation: `research/qa/comedy-restoration-20261201/safari-fullscreen-investigation.md`.

## Completed checks

- 23 fullscreen routing tests passed: standard, prefixed and native-video fallbacks across seven presentations, study parent ownership and absent media.
- Existing deployment gate: 42 tests passed, zero failures; Fashion/EMDR GIF mix checks passed. The adaptive music handoff check also passed before deployment.
- Five directly served changed assets/documents match committed source byte for byte. The sixth legacy entry redirects to the verified canonical TV document. See `deployed-parity.json` and `deployment-checks.txt`.
- All 15 recorded browser states passed, with no page errors: fresh random music; Music → Comedy; Stella; M8; return to the retained music position; Music → Sex Ed; Sex Ed → Comedy; live music; Fashion mix; next Fashion broadcast via the join control; shelf preview return; radio; radio → Comedy; mobile Comedy; completed study → main app → Comedy.
- At each state, the actual fullscreen button was clicked with the native API stubbed. No extra player was created, the largest rendered video was playing, its clock advanced, and loaded hidden paused videos had zero area.
- The first generic entry used the real no-check-in random selection. Later music/radio/Fashion joins used the actual live schedule. No song-selection query parameter was used.
- The final study fixture passed in the combined journey and in an isolated check. Background iframe polling was changed to a timer after the initial animation-frame-based test stalled despite navigation already being unlocked. Early screenshots taken during fades were replaced after decoded playback advanced.

Evidence: `browser-results.json`, `study-results.json`, `fullscreen-routing-tests.txt`. Screenshots include `comedy-stella.png`, `comedy-gif.png`, `music-to-sex-ed.png`, `music-to-fashion.png`, `fashion-to-radio.png`, `mobile-comedy.png`, and `completed-study-to-comedy.png`. Screenshots document Chromium layout, not Safari native UI. The radio capture includes its transient loading indicator while the visual stream is already advancing.

## Verification boundaries

All playback checks use a separate headless Playwright Chromium process with `--mute-audio`, positively checked in launch arguments and the operating-system process listing before navigation. Native fullscreen calls are replaced with state stubs. Viewports are 1470 × 960 and 390 × 844. Microphone/camera access is blocked. Every automated page is paused and closed in cleanup.

The study route uses a browser-only completed-session response fixture, with study writes blocked. No participant record, consent, measurement, reward or payment is submitted. This checks the completed-study-to-TV handoff; it does not rerun a full study session.

These checks establish source routing, decoded playback, media bounds, resumed music position and visual layout. They do not establish subjective sound quality or disappearance of Safari's native Live Text control. A brief Safari proof after channel changes remains the acceptance step. Fresh-load success alone is insufficient for this intermittent issue.

## Production dependency carried from the Comedy candidate

For a later explicitly authorized combined release, preserve the approved Comedy schedule and its Universal One Worker candidate: staging version `c9748fd8-9bdc-4719-89f1-21e7814cb493` (alias `realtime-staging`). The earlier release record identifies production Worker version `20005ca3-1eeb-4238-9d0f-d9903c3a7939`. No Worker source or deployment changed in this fullscreen task. Recheck current deployed versions before publishing.
