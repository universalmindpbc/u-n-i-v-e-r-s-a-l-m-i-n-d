# Research B journey

This B route reuses the canonical check-in at render time. It does not duplicate or modify the canonical check-in, inference or visitor files.

## Route

1. `check-in-research.php` renders `vogue-self-report.html` exactly as it currently exists and changes only its `data-iam-next-page` destination.
2. The completed check-in reaches `heart-check.php?offer=heart-rate`, preserving the selected song handoff.
3. `research.php` reuses the homepage `styles.css`, Chanel background asset, cover fallback, `background-video`, `scene-veil` and brand components.
4. The existing compact `induction-permission` component contains one clear camera prompt immediately before the deliberate camera action: a short explanation, one italic on-device/no-recording privacy line, a dominant `Scan my pulse` action and a smaller `Skip for now` action. It does not repeat the earlier induction/check-in wellness copy.
5. Accepting the prompt opens exactly one video-only raw camera stream, shows a Universal Mind flower and Loading presentation, then gives that same raw stream to Shen on `#mxcanvas` and to the official DeepAR Bright Glasses display layer. Shen remains the sole measurement engine and never receives DeepAR-rendered pixels.
6. Skipping continues to the selected song without requesting a Shen token or camera permission.
7. Completing the measurement reads the final BPM once, releases the camera, holds the Universal Mind flower/result for 2.2 seconds, submits one bounded first-party handoff, discards the value and navigates immediately to the canonical `index.html`. No Shen summary, duplicate loading phase or result-options screen is shown.

## Shen configuration

- Official Web SDK package: `@shenai/sdk` 3.1.9.
- SDK UI: visible and unmodified inside a portrait-cropped Universal Mind wrapper.
- SDK theme: unchanged because brand colour customization is locked on Starter.
- Measurement: `MeasurementPreset.QUICK_HR_MODE` — Shen's supported 10-second heart-rate-only preset. The active SDK preset is verified after initialization; an unexpected preset fails closed instead of beginning a longer scan.
- Precision: strict.
- Onboarding: hidden.
- Shen disclaimer, information and summary/result controls: disabled through supported SDK settings so the journey has one Universal Mind disclosure and no duplicate result screen.
- Shen signal-quality and deliberate start/stop controls: enabled.
- Visualization: Shen's native 3D face map and blood-flow overlay are both enabled at SDK initialization. The face map remains the visible alignment and signal-quality layer even when Starter / Quick HR does not expose a coloured blood-flow rendering.
- Both preload and embedded Shen logo controls are requested through supported SDK settings, including one runtime retry after initialization. If Starter remote configuration still renders SDK-owned branding, the wrapper does not cover or alter it.
- The proprietary canvas and runtime bytes are unchanged.
- The blood-flow overlay is Shen's rPPG visualization, not hyperspectral imaging.
- The glasses are the genuine compiled DeepAR Bright Glasses effect, not a task-owned vector approximation. Official DeepAR Web SDK 5.6.22 renders its complete, unmasked upper-camera frame so the tracked glasses geometry and required watermark are never clipped by a face or watermark aperture. Shen's unchanged canvas remains the sole hit target. Two display-only canvases copy Shen's actual live pixels each animation frame: the upper 76% is screen-composited over DeepAR while the lower 24% is copied normally for the waveform and feedback panel. The original Shen canvas remains above both with `pointer-events: auto` and visual opacity zero, preserving the SDK's own Start/camera hit testing without redrawing or reimplementing its interface. This removes the duplicate-camera oval shadows while retaining Shen's actual condition stars, Start, face map/blood flow, waveform and result pixels. If the live canvas copy fails, DeepAR is hidden and the untouched Shen canvas fails back to normal full-opacity rendering. The display layer is fixed-colour and has no BPM, HR-band, inferred-state or adaptive colour mapping.
- The browser makes one `getUserMedia` request only after Accept with `audio: false`. DeepAR's default camera is disabled and its `setVideoElement` input is an offscreen, muted `HTMLVideoElement` backed by the exact same raw `MediaStream` passed to Shen's `setMediaStream`. DeepAR output is display-only. No filtered canvas pixels, screenshot, recording or image are passed to Shen, uploaded or stored.
- DeepAR's free-plan watermark is intentionally left visible for this staging proof. The wrapper does not hide, crop or cover it.

## Credential boundary

`api/shen-token.php` reads `SHENAI_ADMIN_KEY` from the server environment and requests a single-device, one-measurement token with a 15-minute lifetime from Shen’s Admin API. The permanent credential is never returned to or committed in the browser source.

The environment owner must add `SHENAI_ADMIN_KEY` through the existing protected server-secret process. This source lane does not set it.

`api/deepar-license.php` reads the staging-only domain-bound `DEEPAR_WEB_KEY` from the same protected server-secret process and returns it only to a same-origin, no-store POST. The Web App key is consumed by the browser as DeepAR requires, but it is not committed in HTML, JavaScript, Git, logs or fixtures. It is bound only to `staging.universalmind.tv`; no wildcard or production domain is authorized.

## Web SDK package boundary

The proprietary Shen runtime is kept at `research/vendor/shenai-sdk/` and retains Shen’s licence notice. It comes directly from the official `@shenai/sdk@3.1.9` npm package available to the active Universal Mind Starter workspace.

The proprietary DeepAR runtime is kept at `research/vendor/deepar-5.6.22/` with its official licence notices and original package structure. It comes directly from the official `deepar@5.6.22` npm package. The compiled Bright Glasses effect is kept at `research/effects/bright-glasses/bright-glasses.deepar`; `PROVENANCE.md` records its official project/download URL and exact SHA-256. Neither runtime nor effect bytes are modified.

## Browser headers

`heart-check.php` sends the Web SDK’s required isolation headers itself:

- `Cross-Origin-Opener-Policy: same-origin`
- `Cross-Origin-Embedder-Policy: require-corp`
- `Permissions-Policy: camera=(self), microphone=()`

The route must remain a PHP response or receive equivalent server headers if it is later mapped to another route.

## Ephemeral result and homepage handoff

The Shen camera stream is processed live and is never recorded or stored by this journey. During the supported Quick HR measurement, a 4-second heart-rate value may be rendered ephemerally in the Universal Mind wrapper. On completion, the controller reads the final heart-rate value once in memory, releases Shen, shows the final BPM for exactly 2.2 seconds, then posts it with the current check-in to `api/heart-check-handoff.php`. The client waits at most 1.5 seconds for exact HTTP 202 JSON `{ "accepted": true }`, clears the value and navigates immediately. Timeout, network, malformed or unsafe responses degrade to the normal homepage pipeline without Heart Rate.

The first-party endpoint sets a single-use, short-lived opaque `Secure; HttpOnly; SameSite=Strict` cookie and never returns an id or raw BPM to JavaScript. The existing homepage pending-check-in pipeline remains canonical and is the journey's only `Tuning your experience` phase. Its first-party Worker consumes the opaque handoff, strips raw BPM before constructing its OpenAI request, and returns no raw BPM. No BPM, signal quality, timestamp, provider, photo, video, raw waveform, heartbeat array, HRV, Stress Index, pseudonymous biometric identifier or research record is stored in the browser, logged, placed in a URL or sent to ordinary analytics. Earlier prototype keys are removed if present.

Heart Rate never directly selects or writes a song, room, `band_intent`, `carrier_intent` or DSP value. Self-report and time, weather and approximate location remain the inference authority across Horizons 1, 2 and 3. Missing, declined, invalid or failed Heart Rate reconciliation remains safe and non-blocking.

## First-visit portal isolation

The ordinary portal uses nested documents to retain its fullscreen owner. Its top-level document has no shared-memory isolation, so a Shen iframe inside it has no `SharedArrayBuffer`, even when the scan response has both required headers. A direct reload loads the scan as the top-level document and changes that result; this is independent of cached SDK assets.

`heart-check-context.js` promotes an unisolated embedded scan to its same-origin top-level URL before camera access. Query parameters and the current tab's check-in state survive. An already isolated study iframe stays embedded. `research.php?study=1` retains study behavior; other legacy scan links redirect to `heart-check.php`.

The camera check verifies isolation first. A fullscreen intent is carried for at most one minute across this handoff. Once camera permission resolves, a visitor who was in fullscreen can use Resume full screen. This always requires an explicit click and never retries fullscreen automatically during a browser permission prompt.

## Fullscreen handoff ordering

The check-in now calls `HeartCheckNavigation.navigate` before loading the scan document. This waits for the fullscreen owner to exit, allows its animation to settle, pauses outgoing media, then navigates the top-level page directly. It avoids an intermediate Heart Check iframe and prevents the isolation process switch from overlapping the old fullscreen window teardown. Existing embedded scan links use the same ordered handoff as a fallback after DOM readiness.

A failed fullscreen exit keeps the existing document and exposes a retry link. Already isolated study frames retain their study owner. Automated tests model delayed standard and prefixed fullscreen exits; native Safari behavior remains part of user proofing.

### Completed scan departure

Normal scan completion, Skip, and Continue without measuring all call `leaveHeartCheck`. It awaits SDK/overlay release and explicitly stops any remaining camera tracks, then uses `HeartCheckNavigation` to exit fullscreen and settle before navigating directly to `/iam/tv/`. Completion keeps `selection_source=heart_check_inference`; skip/recovery keeps the existing selection context. The legacy index redirect is absent from this handoff.

The staging preflight runs `tools/check-heart-check-completion.test.mjs` alongside context/navigation regressions. Browser QA must exercise the real completion callback, including duplicate SDK completion events, then verify camera release, fullscreen exit ordering, one TV navigation, visible destination controls, and a nonblank destination screenshot. SDK startup followed by Skip does not cover completion. Automated SDK results and fullscreen transitions are synthetic; native Safari behavior remains a separate proof boundary.
