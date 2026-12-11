# Private investor room — staging verification, 11 December 2026

Source candidate: `535cdfad3903dc4fa3091e785d22191ae110ee74`.
Private release: `6defec94931c4464e4c1ce59912f6be4e14e4401`.
Production remains `4b2b2eb6d75ea786645b403afa4340a188018933`.

## Scope

Refined the private index, corporate disclosure, financial landing and four-chapter commercial document. The approved circular mark composition is the default, with revised positions and optical sizing. Original assets, documentary content and permission checks are retained. Protected SVG files now travel through the same configured private-release upload filter. The public portal HTML, CSS and JavaScript are unchanged from the previous staging release.

## Verification

- Local PHP: eight sections, 37 catalogue entries, original document hashes, restricted/expired/revoked invitations, CSRF, unknown email denial and persistent rate limits passed.
- Staging: real approved-email entry; all eight navigation routes; both feature links use one canonical destination; three financial graphics and seven supporting links retained.
- All five population settings and fixed allocation calculations passed. Corporate disclosure expands using the keyboard; all five PDFs match their original hashes; document viewer opens and closes.
- Laptop 1470 × 956, desktop 1920 × 1080 and phone 390 × 844 at 100% scale: revised pages, successive chapter positions and all eight marks render without horizontal overflow. Position and size assertions passed.
- Chromium and WebKit simulated fullscreen entry/exit/Escape events retain the active section, scroll, model value and PDF iframe. Native fullscreen and the user's desktop were not operated.
- Sign-out denies private content and PDFs; raw private source and asset routes remain inaccessible.
- No application JavaScript errors. Existing policy blocks injected third-party analytics and the original SVG's redundant inline color attribute; its explicit vector colors render correctly. Policy was not weakened.
- Early runs encountered intermittent navigation 403 responses; subsequent full live runs and both engine runs passed without authentication changes. No root cause is claimed.

Screenshots and detailed logs are retained in the private local investor-data-room/light-refinement/staging review folder. Final visual approval remains pending. No production deployment.

## Final diagram and sign-in amendments

Final deployed source: `1f569fb1fd93f32a0bd9e2ad7dabec616de709e1`.
Private release: `1f86a86595b59924cc118f749118932ffab25698`.

- Both requested diagrams now share six sector symbols, a camera symbol, four gene symbols and the original brand flower. The supplied vector source remains byte-for-byte intact; only its rendered presentation is amended. The accessible organisation name and existing scientific qualifications remain.
- Final live checks passed at all three viewport sizes. Six distribution icons, five flowchart icons, four gene symbols and the central flower are present. All section navigation, five calculator settings, document hashes/viewer, closed disclosures and sign-out denial passed again. Raw helper and asset routes remain inaccessible.
- The intermittent sign-in loss was reproduced by delaying the initial session response: entry completed first, then a later navigation returned 403. The portal now awaits its initial session check before starting a sign-in request. The identical delayed-response test passes on deployed staging, with no local script override. Server-side permissions and authentication policy are unchanged.
- The public portal's visible layout and wording remain unchanged; its only final edits are the session-check ordering and script cache version. This supersedes the earlier note about its JavaScript being unchanged.
- The preserved source SVG's redundant inline color attribute is omitted from the rendered variant, removing that policy warning. Injected external analytics remains blocked by the existing policy. No application JavaScript errors were recorded.
- Final visual screenshots are indexed in the private local `light-refinement/REVIEW.md`. Production remains unchanged; visual review is pending.

## All-section refinement and focused chapter navigation

Deployed source: `ba229e57d27fd13437363c2541aae7728dc88d56`.
Private release: `4db41aa088f34c7a5f14b44f12dbde103aa0bb35`.

- Ben approved extending the established corporate, financial and commercial-document scale to all eight sections. Shared type, content widths, original graphics, document indexes, timelines and native supporting pages now follow that system. Supporting indexes remain closed until opened. The original document catalogue and technical source assets are preserved.
- Ben's latest navigation amendment replaces the earlier natural-scrolling commercial chapters with one active chapter, four minimal right-side dots and deliberate single-chapter scroll transitions. Expanded detail scrolls within the active chapter; continuing wheel momentum cannot skip chapters. Keyboard controls and deep links remain available.
- The visible tagline and the separate preliminary-stage budget now use Ben's latest confirmed wording and amount. Existing clinical research calculations remain separate. Original clinical and genomic prose was split into shorter paragraphs with an identical normalized-text check.
- Live source hashes match the committed room scripts and stylesheet. The unchanged public portal HTML, stylesheet and script also match the candidate. Both approved email identities entered through the real staging sign-in flow without an email code.
- Chromium and WebKit live chapter tests passed: one visible topic, four controls, keyboard/deep-link navigation, expanded details, all five original licensing settings, retained calculator values, chapter state and reading position. Chromium wheel tests confirm one deliberate advance with no momentum skipping.
- All eight sections and every native supporting page passed laptop 1470 x 956, desktop 1920 x 1080 and phone 390 x 844 layout checks at 100% scale, with no page-level horizontal overflow. Closed indexes open via keyboard; scroll cues open their target indexes. All 11 timeline nodes, parallel research tracks, register tabs, equity controls and the original animation's reduced-motion fallback passed.
- Every original document response matched its recorded hash. The document viewer, Escape dismissal and unauthenticated document/private-fragment denial passed. Local PHP checks also cover section/catalogue rendering, invitation scope, expiry/revocation, CSRF and rate limits.
- Chromium and WebKit simulated fullscreen event and top-layer checks passed across all eight sections, the commercial model and an open PDF. Route, document identity, current chapter, reading position and model values persist. Native Safari/macOS fullscreen was not operated or verified during this update.
- No application JavaScript errors were recorded. The existing staging deployment method and server-side access controls are unchanged. Production has not been modified.

Evidence is retained privately under `light-refinement/chapters-staging/results.json`, `light-refinement/all-staging/results.json` and `light-refinement/staging/fullscreen-preserve-live.json`. Screenshots are indexed in `light-refinement/ALL-SECTIONS-REVIEW.md`. ECD visual review remains pending.

## Review corrections: research, resource directory and milestone navigation

Deployed source: `8e3c6ddb3479456bbe96c453719d7ea8e63fa27f`.
Private release: `dd62340256cddbc2bca36091d285956be582d1b4`.

- Unified the requested study destinations and amended the two research summaries. Two legacy authenticated methodology URLs redirect to the existing full study after permission checks. Original research files are retained.
- Replaced the long ethics extract with four requested external resources. Removed only the requested financial amount sentence; pending-resolution and verification wording remain.
- Corrected explicit spaces in all eleven journey headings. Milestones now uses three independent chapters and minimal right-side controls. The dated journey and both parallel research tracks are retained.
- The shared chapter controller accepts scrolling from content and empty margins, advances at the end of a chapter, and limits momentum to one topic. Horizontal swipes also advance topics, while the mobile timeline retains its own horizontal scrolling. Calculator controls are excluded from chapter gestures.
- PHP 8.3 checks passed for eight sections and the 37-entry catalogue, including both redirects. Original document hashes, invitation scope, expiry/revocation, CSRF and rate-limit checks passed.
- Live Chromium and WebKit checks passed at 1470 x 956, 1920 x 1080 and 390 x 844: four resource links, research destinations, three milestone chapters, eleven spaced titles, all seven research stages, keyboard/deep links, scroll cue, independent content scrolling, momentum guard, state retention and route cleanup. Chromium used real wheel input; WebKit used dispatched wheel events.
- All four commercial chapters, five original licensing settings, fixed allocation, retained model state and the previously approved preliminary-stage budget passed live regression checks. The public research destination returned 200 and contains the requested molecular-research content.
- All eight live section routes passed simulated fullscreen-event and top-layer continuity checks in both engines. Route, document identity, active chapter, reading position and open PDF iframe persist. Native browser/macOS fullscreen was not operated.
- Live room JavaScript and CSS hashes match the candidate. Unchanged public portal HTML, JavaScript and CSS also match. Every original private document response matches its catalogue hash. Anonymous document/fragment/raw-private-source access is denied. Both approved email identities entered through the normal staging sign-in flow; sign-out denies access.
- No application JavaScript errors were recorded. Production remains unchanged. Final visual approval is pending.

Evidence: private local `light-refinement/review-corrections-staging/results.json`, `light-refinement/chapters-staging/results.json`, and `light-refinement/staging/fullscreen-preserve-live.json`. The linked inventory and desktop screenshots are indexed in `light-refinement/REVIEW-CORRECTIONS.md`.
