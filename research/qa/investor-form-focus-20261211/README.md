# Investor form focus refinement - staging

Date: 11 December 2026

Source commit: `fbf72098f2fb5bab5ab1cf606ddb4c758511e439`

Proof: https://staging.universalmind.tv/invest/#access

## Scope

Investor Access text inputs and textareas use a one-pixel #888 active border within the existing field boundary. The offset white outline and white bottom edge are replaced for these fields only. Invitation email receives the same treatment. Existing typography, layout, copy, buttons, radio controls and access behavior are unchanged. The stylesheet URL was versioned for cache refresh.

## Verification

- Existing investor source preflight and whitespace checks pass.
- 21 checks in separate headless WebKit and 22 in muted headless Chromium pass.
- Request name, email, organisation, message and invitation email focus styling verified.
- Keyboard navigation, typing, visible focus, restoration on blur and unchanged field dimensions verified.
- Existing submit-button keyboard outline retained. Data room remains closed.
- Desktop 1920 x 1080 and mobile 390 x 844 checked; WebKit screenshots visually reviewed.
- Actual served stylesheet matches committed source; no JavaScript errors.
- Media playback and native fullscreen disabled. No forms submitted. All automated browser sessions closed.
- WebKit testing uses an isolated engine, not Ben's Safari or desktop.
- Only the two intended staging manifest entries changed and match committed source.

Deployment used the existing Panthur staging investor workflow. Production remains at the previously approved release and was not changed for this amendment.
