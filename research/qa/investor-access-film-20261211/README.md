# Investor Access and brand film staging verification

Date: 11 December 2026

Source commit: `d0af17c9b100543cce482bfad23e2be9d9ef91ad`

Staging: https://staging.universalmind.tv/invest/

## Scope

- Private data room disclosure is closed on initial entry and each return to Investor Access. Manual expansion exposes all eight existing categories.
- Film header reuses the portal brand: existing flower, light Helvetica Neue, bold mind, and English/Mandarin/Arabic cycle. Both flower marks share the existing rotation lifecycle.
- Film expand control is hidden while standard or Safari-prefixed fullscreen state is active. Close remains available. Expand returns in normal browser mode.
- Existing approved copy, phone frame, funding pathways, and access controls remain unchanged.

## Verification

- Existing investor preflight and git diff whitespace checks passed.
- Access: 17 staging checks passed, including direct entry, desktop/mobile navigation, keyboard toggle, returning after expansion, invitation sign-in availability and Impact pathway preselection.
- Film: 19 staging checks passed, including matching brand markup, computed typography, flower movement, three-language cycle, expand/close visibility, mobile layout and reduced motion.
- Desktop viewport: 1920 x 1080. Mobile viewport: 390 x 844.
- Standard and Safari-prefixed fullscreen state was simulated through DOM getters and events. Native fullscreen was never invoked. This is not a physical Safari fullscreen test.
- Live film decoding and time advancement were verified in a separate Chromium process with process-level --mute-audio confirmed. Video was paused and unloaded on close. All automated browser sessions were closed after verification.
- No relevant JavaScript errors. Desktop and mobile screenshots were visually inspected.

## Deployment

Committed source was deployed with the existing Panthur staging investor workflow. Only the four changed investor manifest entries were updated. Production was not modified.

## Evidence

- access-checks.json
- film-checks.json
- desktop-investor-access.png
- mobile-investor-access.png
- desktop-film-windowed.png
- desktop-film-fullscreen-layout.png
- mobile-film-fullscreen-layout.png
