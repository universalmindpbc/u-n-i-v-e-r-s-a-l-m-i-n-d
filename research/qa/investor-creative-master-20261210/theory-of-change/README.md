# Investor Theory of Change amendment and flower motion — 10 December 2026

Source candidate: `df8feaf14ed56499fe16d1c21d9c044f99cb0b7f`.
Staging: https://staging.universalmind.tv/invest/

## Approved amendment

Read the updated Creative Master and the Opportunity / Investor Access pages, including both embedded approved desktop SVG references. The connector file-download service was unavailable; both visuals were inspected in signed-in Notion instead.

- Master: https://app.notion.com/p/4327b9c99c5681a6859df90724752573
- Opportunity: https://app.notion.com/p/4327b9c99c5681079372f1f8d220c232
- Investor Access: https://app.notion.com/p/4327b9c99c5681ca919cfcccc8cfe6d1

Added Theory of Change immediately above the Impact Request access link, preserving the existing typography and arrow treatment. The new link uses the exact approved URL, a separate tab, noopener/noreferrer and an accessible new-tab indication. The original investor route stays open; participation preselection still works for all three pathways.

Added 08 / Impact & evaluation after Team & partnerships in the shared category list, visible in both access states. Supporting Theory of Change, measurement, outcome-indicator and evaluation documents remain proposed: no supporting files, clinical-validation claims or document links were created. Existing permission controls and private storage are unchanged. The full email invitation/document delivery implementation remains pending, as recorded in the prior release. Existing financial verification requirements remain in place.

## Safari flower report

Ben reported the flower stopping in Safari fullscreen, particularly during menu changes. Replaced the header flower's CSS-only animation with a single elapsed-time requestAnimationFrame loop. The original three-second revolution, image, size and placement remain. Angle persists across navigation; standard and WebKit fullscreen events resume the loop. Hidden pages, page lifecycle and reduced-motion preferences pause or resume it explicitly. The splash is unchanged.

## Verification

- Investor preflight and git diff whitespace checks passed.
- Exact HTML comparison confirms only the two approved additions and cache versions changed.
- 24 live amendment/journey checks passed, including destination content, tab isolation, all participation preselection, both eight-category states, mobile overflow and denied private-file requests.
- 31 flower checks passed in each of Chromium and WebKit on staging. Two passes through all five interior routes in normal and simulated fullscreen lifecycle states; constant angular progress and changing flower pixels verified, along with visibility/page lifecycle and reduced motion.
- Native Safari fullscreen was not invoked. Fullscreen states used explicit viewport sizes and simulated lifecycle events, so native Safari fullscreen remains a user visual-review item.
- Browser checks were isolated and headless. Chromium process-level --mute-audio was verified. Flower tests disabled media play entirely; no native fullscreen or audible playback occurred. Browsers were closed after checks.
- All 25 deployed investor files match the committed source. Unrelated deployment-manifest entries are unchanged.
- Desktop screenshots captured and visually reviewed: Opportunity 1920×1080; both Access states 1920×1200. The taller Access captures include the existing footer without cropping. Screenshots remain in this chat's private artifact directory.

Production was not modified.
