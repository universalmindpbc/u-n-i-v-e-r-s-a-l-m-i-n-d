# Investor portal — Global participation staging proof

Date: 11 December 2026 (Australia/Sydney)

Source commit: `810626dec2bf0cb746ac239644d1a9b00d3bcae4`

Staging: https://staging.universalmind.tv/invest/#opportunity

## Approved scope

Implemented the Global participation amendment from the current Notion Opportunity page and its embedded 1920 × 1080 SVG reference:
https://app.notion.com/p/4327b9c99c5681079372f1f8d220c232

The approved reference was inspected through Notion in the background browser after the connector's attachment-download service was unavailable. Exact copy, three equal columns, AU–US–EU arcs, dashed lower arc, monochrome palette and typography are reproduced. The existing header is retained.

Ben's subsequent request adds a discreet down-chevron with a slow opacity pulse. The funding composition occupies at least the initial content viewport, keeping the next heading below the fold. Activation scrolls to the new section within Opportunity and transfers keyboard focus to its heading. Reduced motion disables the pulse and uses immediate scrolling. Normal scrolling remains available.

No navigation destination, investor identity, logo, financial term, public document or permission change was introduced. The US$555,000 target, existing allocation chart, Theory of Change link, request pathway preselection and eight private data categories remain intact. The existing funding section's copy is preserved.

## Verification

- Existing investor preflight and JavaScript syntax checks passed.
- `git diff --check` passed.
- Panthur staging deployment completed using `deploy-panthur-staging.sh investor`.
- Served HTML and stylesheet match committed source; the existing Cloudflare-inserted analytics tag is excluded from the browser HTML comparison.
- 49 browser checks passed; details in `staging-checks.json`.
- Desktop proof: 1920 × 1080. Mobile proof: 390 × 844, plus a complete section capture at the same 390px layout width.
- Widths 320, 390, 768, 1024, 1440 and 1920 have no horizontal overflow; the secondary section starts below the initial viewport.
- Pointer/keyboard scroll interaction, mobile menu, reduced motion, chart selection/reset and all three participation preselection paths passed.
- Anonymous requests for private invitation configuration and document downloads remain denied.
- No JavaScript page errors.
- Dedicated headless Chromium launched with `--mute-audio`; native fullscreen suppressed; no media started; all automated contexts closed afterward.
- Browser emulation does not establish physical-device Safari behavior.

## Screenshots

- `desktop-funding-pathways.png` — complete initial view with scroll cue.
- `desktop-global-participation.png` — approved secondary composition.
- `mobile-global-participation.png` — mobile viewport after cue activation.
- `mobile-global-participation-full.png` — complete mobile section at 390px width.

## Release boundary

Staging only. Production was not modified. Creative approval remains pending for the final staging candidate.
