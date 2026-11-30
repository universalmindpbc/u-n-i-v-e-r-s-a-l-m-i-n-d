# Splash film refinement — 1 December 2026

Ben requested immediate desktop fullscreen from “watch the film”, a working fullscreen toggle, no focus circle around the close icon on opening, a countdown clear of the rounded phone corner, and a faint view of the digital rain through the lightbox.

## Implementation

Only `index.html` changes the website. The base is staging release `9b128155df22a3fad140f06db4b04368739ab650`.

- Request fullscreen on the document root, since HTML dialog elements are excluded from valid fullscreen targets. Use the standard API or the prefixed WebKit API.
- On desktop with a fine pointer, initiate playback and request fullscreen in the original click without awaiting either action. Native HLS playback is initiated first to retain Safari's user activation before fullscreen consumes it. Mobile opening retains the inline lightbox.
- Keep the modal above the fullscreen document by refreshing its modal top-layer position after entry. The video remains mounted and keeps its playback position.
- Track fullscreen ownership: closing the film releases fullscreen entered by this film, including a delayed entry after closing. A pre-existing fullscreen session survives closing the film.
- Focus the stage on opening; retain visible focus for keyboard navigation. The close icon has no resting circular background.
- Inset the countdown by 9% from the screen's left and 4.5% from its bottom, clear of the curved clipping region.
- Set the lightbox to 96% black opacity with a transparent modal backdrop. Hide the underlying login and wiki controls while retaining the rain canvas.

The original video, transparent phone frame, adaptive 1080p limit, minimal controls and existing login behavior remain intact.

## Verification

`verify.mjs` runs seven sequential scenarios: desktop, mobile, prefixed WebKit, denied fullscreen, delayed standard entry, delayed WebKit entry, and pre-existing fullscreen. It checks click activation, the document target, native HLS invocation order, fullscreen toggle dispatch, delayed cleanup, retained login input and focus, countdown progression, rounded-corner clearance, backdrop opacity, and complete media teardown.

Real Stream playback runs only in dedicated headless Chromium processes with `--mute-audio` positively confirmed in the process arguments before navigation. Desktop and mobile playback advance with a decreasing countdown and no playback bar. WebKit media methods are replaced and Stream requests blocked; WebKit provides layout and prefixed API-path checks only. Fullscreen methods are stubbed in every browser before navigation. Layout is checked at explicit 1470 × 956, 1920 × 1080 and 390 × 844 viewports. Every browser context is paused and closed in teardown.

Candidate tests replace only the root HTML response at the permanent staging origin with the candidate source. Published tests use the actual staging response. The seven candidate scenarios pass. Published evidence is added after deploying the committed candidate with the existing Panthur staging script.

Native Safari fullscreen and subjective sound quality are outside these automated checks. Ben can proof the native Safari interaction at the permanent staging URL. No native fullscreen, personal browser operation, or audible test is performed.

Reference: [Fullscreen API specification](https://fullscreen.spec.whatwg.org/), [requestFullscreen documentation](https://developer.mozilla.org/en-US/docs/Web/API/Element/requestFullscreen).
