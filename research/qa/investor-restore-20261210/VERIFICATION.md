# Investor portal approved-brief restoration

Verified: 2026-12-10T01:38:34.925123+00:00

Staging URL: https://staging.universalmind.tv/invest/
Source commit: 154d651f8ff4fc3e208d6269e035ade3fa83ef15
Base staging commit: 0f3fcea7d4bfdb794865732948d963b991f36df7
Production reference (unchanged): a861f658955318ee7e7bbb33c52877227fa4b8b8

## Requested correction

Restored the original approved headline and corporate descriptor, the four exact destination descriptions and captions, original pathway labels, and original research/financial qualifications. The direct funding revision remains US$555,000, an 11.1% share release cap, and the user's stage-gate sentence. No new marketing copy or budget split was introduced. The participation question is reused verbatim from the approved source.

The initial entrance uses the existing Universal Mind homepage flower, wordmark and Enter-control styling. Enter requests document-level fullscreen synchronously. The existing homepage rain drawing code is retained byte for byte and covers the entrance, every chapter and private access. The original approved Helvetica font stack is restored. Still-image dissolves run on a 40-second cycle; rain remains underneath throughout. Reduced motion and Pause stop motion. The private gate remains in the same document to preserve fullscreen ownership.

## Verification

- All 81 HTML text elements matched the approved chat source, direct funding revision or existing homepage controls; checked against approved-copy.json.
- Original homepage drawing function unchanged; reference-home-rain.js preserves the public source used.
- JavaScript syntax checks and scoped preflight passed.
- Desktop 1440×1000, mobile 390×844 and 320×740, landscape 844×390: full viewport rain, all four destinations, no horizontal overflow.
- Every destination retains moving rain; Pause freezes it; Escape returns to the entrance navigation. Reduced motion keeps the canvas static and disables stills.
- Native fullscreen was simulated with explicit viewports. No native browser/macOS fullscreen was invoked and no physical-device Safari claim is made.
- Separate headless Playwright Chromium process asserted --mute-audio before navigation. Every browser/context was closed in finally blocks.
- Live private gate, invalid password, successful short-lived test invitation, secure session rotation and logout passed without leaving the full-page experience. The original private configuration was restored byte for byte afterward; zero active invitations and zero documents remain.
- Direct private configuration access was denied; an unlisted document returned 404.
- No JavaScript runtime errors. Expected console entries: CSP blocked the hosting layer's external Cloudflare telemetry beacon, and the intentionally invalid password returned 403.
- All 12 deployed investor files match the committed source byte for byte via Panthur readback. Unrelated deployment-manifest entries are unchanged. Existing staging homepage and Informatics routes still respond successfully. The pre-existing /about/ route did not return successfully in the initial HTTP check and was outside this change.

## Boundaries

No production deployment, DNS change, paid generation, confidential document upload or invitation issuance to a real person. The intended production destination remains invest.universalmind.tv; /invest/ is the permanent staging proof path.

The recovered source conversation and conceptual mockups remain in the original private handoff archive. This record does not claim a native import of chat history or access to the saved ChatGPT image collection.
