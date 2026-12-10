# Investor access request activation — 11 December 2026

Environment: https://staging.universalmind.tv/invest/#access

Source commit: `e87d06241dfc68715f0f9c2660ddb8b7c1cd3eb2`

## Change

Connect the approved Request access form to its existing protected PHP endpoint, sending notifications to bk@universalmind.tv. Display an in-place receipt with a reference. Prevent repeated submissions while pending; preserve entered data on failure. Invitation sign-in remains in preview pending the separate private-access handover.

## Verification

- Existing investor preflight and whitespace checks passed.
- Final live staging: 25 WebKit and 26 Chromium checks passed. No JavaScript errors. Desktop and mobile layout checked.
- Verified CSRF, origin, consent and honeypot rejection; private request logs denied to anonymous HTTP access.
- Mocked success, server rejection, network failure and repeated-click behaviour; all preserve the active page.
- One actual request, UM-C6107C4C39, returned HTTP 201. The server recorded mail acceptance. Ben supplied an inbox screenshot at 08:27 Sydney time confirming delivery to bk@universalmind.tv with all submitted fields.
- No second live email sent during final regression checks. The reusable check script requires --send-email-test and no existing test receipt before sending mail.
- Served index, script and stylesheet match committed source. Production script and stylesheet still match the prior approved main commit.
- Background browser processes closed after checks. Media playback disabled; Chromium launched with --mute-audio. No native fullscreen or user desktop operation occurred.

## Safari finding

Ben reproduced fullscreen exits while typing in both Email and Organisation. The first email-only autocomplete=off mitigation failed and was removed. Apple documents that Safari ignores that attribute, leaving AutoFill control to browser settings: https://developer.apple.com/documentation/safari-developer-tools/autofill

Ben then temporarily disabled both contact-information and other-form AutoFill, refreshed staging and entered fullscreen. He confirmed typing stays fullscreen in that condition. This identifies Safari AutoFill as the trigger. The website has no form-triggered fullscreen exit call; standard accessible fields and native AutoFill hints are retained. A reliable website-level prevention remains unavailable and is not claimed as fixed.

Automated fullscreen checks simulate standard and prefixed DOM states only. They verify application behaviour, not native Safari suggestion UI.

## Publishing boundary

Staging only. The production website and its main/tag records were not modified. No private request data or credentials are included in this record. The mail receipt is a deliberately labelled test.

## Subsequent investigation

A Safari-specific fullscreen editor candidate is now on staging. See `../investor-safari-fullscreen-20261211/README.md` for its exact source, tradeoff, automated checks and pending native Safari test. The earlier finding above records the state before this candidate.
