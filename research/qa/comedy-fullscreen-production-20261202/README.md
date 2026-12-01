# Approved Comedy and fullscreen production release — 2 December 2026

Ben explicitly requested production publication after approving staging. The website source is exactly the approved staging commit `1a5946dd642e8a12f972f5ac320702305aca941d`. No website or Worker source changed during promotion.

## Published scope

The established `./deploy-panthurlive.sh iam-navigation` workflow published the 16 website files changed since production `7746a50df9b442ac7234db63833cd78625995a69`. The release-list preparation commit contains operational scope metadata only. The final release commit records the manifest, verification scripts and evidence. The annotated production tag identifies that completed record.

Comedy alternates each scheduled show or episode video with The Midnight Gospel official trailer, including the cycle wrap. The approved fullscreen change removes rendered bounds from inactive retained media and preserves playback position when returning to a channel. The top-right fullscreen button no longer creates an inactive player as a side effect.

The existing Universal One Worker version `c9748fd8-9bdc-4719-89f1-21e7814cb493` was promoted to 100% production traffic without rebuilding. Its prior production version was `20005ca3-1eeb-4238-9d0f-d9903c3a7939`. Deployment IDs and traffic confirmation are in `deployment.json`.

## Production verification

- All 16 published routes/assets passed HTTP 200 and byte comparison against the approved source. Legacy TV and programme routes redirect to their verified canonical documents.
- The Comedy guide loads its thumbnail on desktop and mobile. Mobile horizontal overflow is zero.
- Controlled browser time exercised the actual show → trailer → next show handoff. The trailer decoded, advanced, matched Stream UID `34acf7465e8ca30e8d7e2e4d39ca9f67`, and reported 144.2 seconds. The following show attached and advanced.
- Universal One called the production Worker endpoint successfully (HTTP 200), connected to OpenAI Realtime (HTTP 201), and displayed its response. The response confirms the alternating trailer sequence and names Pendleton Ward and Duncan Trussell. The existing microphone-free QA control was enabled only in the automated browser by removing its staging-host gate. Production endpoint selection remained unchanged. Its existing interface label reads “Staging voice check complete”; the recorded request URL establishes that this check used production.
- All 15 fullscreen-routing browser states passed with no page errors: fresh random music; Music → Comedy; Stella; M8; return to retained music; Music → Sex Ed; Sex Ed → Comedy; live music; Fashion mix; next Fashion broadcast; shelf preview return; radio; radio → Comedy; mobile Comedy; completed study → app → Comedy.
- At each state, the real site fullscreen button was clicked against a stubbed native API. No extra player was created; the largest rendered video was playing and advanced; hidden paused loaded videos had zero area. Retained music resumed its saved source and position.
- The completed-study browser fixture returned through the wallet to `https://universalmind.tv/iam/tv/`, with no study shell remaining. Study writes were blocked; no participant data or reward was submitted.
- Local release checks passed: all 38 Comedy boundaries across four rotations and all 23 fullscreen-routing tests. The approved staging record separately contains the 42-test deployment gate.
- All 38 canonical Comedy records in the existing Notion programme database matched the approved sequence and durations. Only their Deployment and Review Status properties changed to Production and Approved. Verification is in `notion-production-verification.json`.

## Verification boundaries

Both browser suites used separate headless Chromium processes with `--mute-audio`, verified in launch arguments and OS process listings before navigation. They ran sequentially. Microphone and camera access were blocked. Native browser/macOS fullscreen was never invoked. Every automated media/voice session was stopped and each browser closed.

These checks verify production source, routing, rendered media state, decoded playback and the real OpenAI response. They do not reproduce Safari’s native Live Text badge or assess subjective audio quality. The release promotes the exact staging version Ben approved.

## Evidence and links

- `browser-results.json`: source parity, Comedy playback, guide, mobile and Universal One results.
- `fullscreen/browser-results.json`: all 15 pathway states and media bounds.
- PNG files: production guide, trailer, voice response and representative channel paths.
- Production TV: https://universalmind.tv/iam/tv/
- Production Comedy programme: https://universalmind.tv/iam/program/?mode=comedy#program-panel
- Approved staging: https://staging.universalmind.tv/iam/tv/
- Notion programme: https://app.notion.com/p/0a66cd9779e74fc0ae8f21f9a848a692
