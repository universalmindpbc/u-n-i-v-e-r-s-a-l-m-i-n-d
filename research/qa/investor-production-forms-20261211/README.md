# Approved investor form production release — 11 December 2026

Production: https://invest.universalmind.tv/#access

Approved staging candidate: `90fb452d144fa44bcbff9f773cdd1211adde12cc`

Ben confirmed the Safari change worked and explicitly requested publication of the latest updates. The existing Panthur investor production workflow deployed that exact committed website source. No website source changed during this release.

## Published scope

- Subtle form focus treatment, retaining a visible focus boundary.
- Live request form connected to the existing protected endpoint and nominated notification address, bk@universalmind.tv.
- Safari desktop fullscreen editors avoid contact AutoFill popovers, preserve validation and form data, and restore normal AutoFill-enabled inputs outside fullscreen.

Private invitations, approved-investor permissions and downloadable assets were not modified. Invitation sign-in remains at its previously agreed implementation stage.

## Verification

- Existing investor preflight, whitespace checks, exact approved staging source and fast-forward ancestry passed before production upload.
- Production form: 37 WebKit and 33 Chromium checks passed. Covered field transitions, labels, value retention, validation, composition, paste, narrow-window layout, successful mocked submission and real endpoint rejection paths.
- Twelve public visitor checks passed: entrance, homepage, Opportunity target, Theory of Change link, Impact pathway preselection, data-room disclosure/return state and active request-form wiring.
- Anonymous private-file access remains denied. CSRF, origin, consent and honeypot rejection paths were exercised against production without storing a valid request.
- Eight production public assets match approved source; only the three expected production manifest entries changed. Existing Cloudflare analytics insertion was excluded from HTML comparison. Unrelated manifest entries are unchanged.
- Desktop production screenshot visually inspected. No JavaScript errors. All background browser sessions closed; Chromium used process-level --mute-audio and media playback was blocked.
- Native fullscreen was not invoked during release QA. Automated tests simulate fullscreen state; Ben's own Safari proof supplied the native confirmation and production approval.

## Email verification boundary

Successful browser submissions were mocked during release checks. The staging delivery to bk@universalmind.tv was already confirmed by Ben. Automatic approval review rejected an additional production test email because that specific send lacked explicit approval. The live-send branch was removed before verification ran. No production test email was sent, and new production inbox delivery is not claimed as verified.

## Release record

The release commit adds production manifest and QA metadata only. Main and staging advance together with an annotated production tag, with remote branch and dereferenced tag confirmation before handoff.
