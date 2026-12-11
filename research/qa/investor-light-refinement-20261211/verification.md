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
