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
- Set the lightbox to 77% black opacity with a transparent modal backdrop, following Ben's visibility adjustment after proofing the initial 96% version. Hide the underlying login and wiki controls while retaining the rain canvas.

The original video, transparent phone frame, adaptive 1080p limit, minimal controls and existing login behavior remain intact.

## Verification

`verify.mjs` runs seven sequential scenarios: desktop, mobile, prefixed WebKit, denied fullscreen, delayed standard entry, delayed WebKit entry, and pre-existing fullscreen. It checks click activation, the document target, native HLS invocation order, fullscreen toggle dispatch, delayed cleanup, retained login input and focus, countdown progression, rounded-corner clearance, backdrop opacity, and complete media teardown.

Real Stream playback runs only in dedicated headless Chromium processes with `--mute-audio` positively confirmed in the process arguments before navigation. Desktop and mobile playback advance with a decreasing countdown and no playback bar. WebKit media methods are replaced and Stream requests blocked; WebKit provides layout and prefixed API-path checks only. Fullscreen methods are stubbed in every browser before navigation. Layout is checked at explicit 1470 × 956, 1920 × 1080 and 390 × 844 viewports. Every browser context is paused and closed in teardown.

Candidate tests replace only the root HTML response at the permanent staging origin with the candidate source. Published tests use the actual staging response. All seven scenarios pass on both the candidate and published staging page. Desktop and mobile screenshots were inspected after publication.

The initial fullscreen release, source commit `1fb357b3ab78bb66049e67c8c046858f8528556d`, was deployed with `./deploy-panthur-staging.sh redirects`; all existing preflight checks passed and the script exited successfully. The existing staging manifest had no resulting diff. That release matched its committed source byte for byte, SHA-256 `64fc3ffcffd6d62f693490729666e5bd8a86d5b83f51aaec8547a53bd9d9b375`. Production's root page remains identical to the pre-deployment baseline, SHA-256 `837bf8922cfdf386b7863884bc4c811248b12750b5715446598d465625bd0342`.

Native Safari fullscreen and subjective sound quality are outside these automated checks. Ben can proof the native Safari interaction at the permanent staging URL. No native fullscreen, personal browser operation, or audible test is performed.

Reference: [Fullscreen API specification](https://fullscreen.spec.whatwg.org/), [requestFullscreen documentation](https://developer.mozilla.org/en-US/docs/Web/API/Element/requestFullscreen).

## Rain visibility follow-up

Ben confirmed that native Safari fullscreen, the close icon and the countdown work, and requested more visible digital rain. The only additional website source change is the backdrop alpha, from `0.96` to `0.77`: 77% black opacity lets 23% of the underlying rain through. Fullscreen, playback, phone layout and countdown code remain identical to the proofed version.

All seven existing candidate checks pass with the updated backdrop expectation. The refreshed desktop candidate screenshot confirms clearly visible rain around the phone. Earlier 96% evidence remains in Git at `92fbb7c873addc6c8c3221c4d9fbedb70d48039f`; current candidate evidence reflects the 77% version.

The 77% version was deployed from `ec0c957e9f6b87d5022539138dca5fc1b7d70053` through the same staging script; preflight and upload completed successfully. All seven published staging scenarios pass. The published page matches the committed source exactly, SHA-256 `19e2fbb75bf5efe2385ebc362599d4270575bf3c14a8ca0aadaf1f53fd4b4eba`, and the production checksum remains unchanged. The published desktop screenshot was inspected: rain is visibly stronger around the phone. Current deployment and browser evidence is recorded in `deployment-verification.json` and `staging-verification.json`.
