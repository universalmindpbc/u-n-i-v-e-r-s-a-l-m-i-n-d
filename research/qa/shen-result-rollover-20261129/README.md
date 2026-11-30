# Shen final result and Explore rollover — 29 November 2026

Final source candidate: `73b67cc6a`, including result/rollover correction `274d0b902` (based on verified staging `376257f6f24aff86ae819a63e798f3537578a494`).
Environment: https://staging.universalmind.tv. Production was not changed.

## Defects and corrections

- The old completion handler read the result synchronously inside the SDK completion event. A null result immediately released the SDK and navigated to TV, omitting both the result display and the session BPM record. A new regression test fails against that handler. The correction yields out of the callback, waits up to five seconds for a valid final result, and stores it before teardown. It accepts synchronous or promise-returning getters. It does not substitute a live/partial BPM.
- A valid final reading remains visible for at least three seconds and stays visible during the network handoff and guarded navigation. Duplicate events produce one completion. Missing, rejected or hung results expose retry/continue controls with no automatic successful handoff and no invented reading.
- Candidate QA found that creating a second SDK instance inside the same document produced `function signature mismatch`. Retry now starts a fresh Heart Check document through the existing fullscreen-aware navigation after resource cleanup. The corrected candidate passed a missing-result → retry → final result → TV → Technology journey.
- Embedded informational pages expanded the flower trigger to 40vw (588px at 1470px viewport width). The tooltip was anchored beyond that invisible width, at x=624px. The trigger now retains the flower's 64–90px dimensions. The candidate tooltip appeared at x=100px and BPM was visible in Citizen Needs.

## Verification scope

- The permanent completion/context/program suite covers delayed and unavailable results, promise rejection/hang, late resolution after timeout, duplicate callbacks, the full result hold, cleanup failure, optional inference failure, retry, study completion, skipped scans, camera errors, fullscreen exit ordering and embedded Program switching. 33 checks passed.
- Chromium browser checks use the real installed Shen SDK 3.1.9, real initialization/token/cleanup and DeepAR boundaries, a fake video-only camera, and controlled final result events/readings. Result availability is delayed until 350ms after completion events; duplicate events are also dispatched. No physiological BPM accuracy or physical-camera measurement is claimed.
- WebKit checks block media playback, audio APIs, media network traffic and real camera access. They use an SDK test double and reversed duplicate completion events. They verify layout, session continuity and navigation; they are not a real Safari camera test.
- The journey harness simulates fullscreen event/exit timing. The initial standalone rollover harness allowed the application to request fullscreen inside its headless Chromium process, which blocked viewport resizing; that harness failure is retained. The corrected rollover harness replaces fullscreen APIs before navigation and tests explicit viewport sizes. No user browser, macOS fullscreen or desktop interaction was used.
- Every Chromium process is headless and launched with `--mute-audio`; process arguments are checked before navigation. All media is paused, camera tracks stopped and browser contexts closed after each run. Ben's browser and desktop are untouched.
- Normal music selection uses the actual check-in journey or the unparameterized visitor URL. No track is forced. The Safety Cushion channel is chosen through Program to check the previously reported switching regression.
- Repeated browser runs reached the existing six-token-requests/ten-minute limit. The server returned 429 and the recovery UI appeared. That test also exposed an early rejected token promise during WASM loading; the final source attaches a rejection handler immediately and reports the failure through the recovery UI after cleanup. Controlled 429 tests do not issue real token requests.
- HTTP verification compares all seven deployed source files (dynamic PHP via script version and isolation/no-store headers), the exact versioned asset URLs and the three relevant canonical routes.

## Evidence

JSON and logs record each named run. Baseline failures and the rejected in-place retry candidate remain recorded alongside passing runs. Selected screenshots preserve the baseline rollover, final reading, Technology BPM/hover and missing-result recovery; other repeat screenshots are reproducible from the retained test scripts.

The official SDK documentation distinguishes final results from live readings and instructs reading results before resetting the measurement:
https://developer.shen.ai/video-measurement/results
https://developer.shen.ai/getting-started/initialization

A physical-camera scan in Safari remains unverified. Controlled timing tests cover the failure path found in the controller; they do not establish that the exact timing of Ben's earlier scan was reproduced.

## Final staging result

All six verification records listed in `verification-summary.json` passed. The final deployed source is `73b67cc6ab64874f7496ff46ab69b1c3bde6d8c5`. The live result hold measured 3,029ms before fullscreen-exit navigation began. The final missing-result retry completed with the real SDK initialized twice in separate documents, no page errors, BPM retained in Technology, and Framework/Program regressions checked. The controlled 429 test reached TV through its recovery link without an unhandled rejection or a fabricated BPM.
