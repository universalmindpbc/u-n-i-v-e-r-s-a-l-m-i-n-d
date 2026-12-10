# Investor portal production release - 11 December 2026

Ben explicitly approved production publication after reviewing the completed staging version.

Approved candidate: `4148d48fd56a9c6d3827815aa2a611564a732ee4`

Production: https://invest.universalmind.tv/

## Published scope

- Approved Global participation section and discreet scroll cue.
- Private data room starts closed on each Investor Access entry.
- Film header matches the existing multilingual brand, typography and spinning flower.
- Film expand control hides in fullscreen while the close control remains available.

The existing Panthur production investor workflow published this exact committed source. No website source changed during release. Private configuration, investor invitations and downloadable documents were not modified.

## Verification

- Existing investor preflight and whitespace checks passed.
- 49 production visitor checks for approved copy, Global participation composition, keyboard/mobile scroll cue, charts, pathway preselection, navigation defaults, responsive widths and anonymous private-file denials.
- 17 Investor Access checks for collapsed entry/return, manual and keyboard expansion, eight categories, invitation sign-in availability and pathway preselection.
- 19 film checks for brand markup, light Helvetica Neue with bold mind, flower motion, language cycle, expand/close visibility, mobile layout, reduced motion and paused/unloaded close state.
- Eight public assets match the approved source exactly, excluding the existing analytics injection in HTML. All five changed production manifest entries match approved source hashes; unrelated entries are unchanged.
- Production desktop screenshots for Global participation and film were visually inspected. Desktop and mobile screenshots were captured in the task workspace.
- Browser QA ran only in separate headless Chromium with process-level --mute-audio confirmed. Native fullscreen was suppressed. Standard and Safari-prefixed fullscreen state was simulated through DOM getters/events; no physical Safari fullscreen test was performed.
- Film decoding and advancing playback time were verified silently. Media was paused/unloaded and every automated browser session closed after checks. No JavaScript errors.

## Release record

The final commit contains production manifest and verification metadata only, preserving the approved website source. Main and staging advance together with an annotated production tag; remote branch and peeled-tag references are checked before handoff.
