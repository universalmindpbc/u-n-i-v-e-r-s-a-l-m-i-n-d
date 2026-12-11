# Private data room refinement — stage one

Date: 11 December 2026. Staging only.
Source candidate: `ebc228324`.
Proof route: https://staging.universalmind.tv/invest/#access?view=sign-in

## Approved scope

Only the authenticated index and Corporate & governance adopt the revised shared typography, spacing and width tokens. The other seven sections retain their existing presentation pending Executive Creative Director approval. Public-facing files and private editorial source were not changed. Private release remains `fb1176df9f2f6e70c16f3f0635b25ce7d8ba0f5c`.

Read the latest Notion stylistic amendment, including its additional editorial-pacing feedback; inspected both embedded SVG reconstructions and retrieved the two exact approved PNGs and public homepage/Company reference images. The original PNGs establish composition. Public CSS and measured browser styles establish the header, flower, wordmark and typography family.

Index width is 54% with a 1040px maximum; corporate width is 68% with a 1344px maximum. Laptop and desktop headings are 34px and 38px. Body and editorial links use 16px; metadata uses 11–12px. The existing public header geometry, 28px flower, 14px light multilingual wordmark and 44px fullscreen target are preserved at desktop sizes. Documentation remains in natural vertical flow with all five original PDFs.

## Verification

- Existing investor portal preflight and PHP 8.3 template syntax check passed.
- Live staging screenshots and layout checks at 1470 × 956, 1920 × 1080, 768 × 1024 and 390 × 844: eight entries, five corporate document links, bounded content widths and no horizontal overflow.
- Candidate and deployed editorial text match at every checked size.
- Every corporate PDF matches its original recorded SHA-256. The PDF viewer opens and closes in place.
- Keyboard activation and heading focus pass. Both back-to-index controls work. Moving into any of the other seven sections removes the stage-one styling; returning to the index restores it.
- Chromium and WebKit retain the section, scroll, financial-model selection and open PDF iframe across simulated fullscreen transitions and Escape delivery. Native browser/macOS fullscreen was not invoked.
- WebKit at 1470 × 956 confirms the flower continues rotating across index/corporate navigation and the language cycle remains active.
- Sign-out denies document/fragment access. Anonymous routes and direct private-storage requests deny confidential content.
- Served public files, including the new stylesheet, match the committed source hashes.
- No JavaScript errors in the tested journeys. All automated browser sessions closed.

## Related checks

The website notification correction was verified end to end through the existing email forwarder: test `UM-CF9978A575`, sent 11 December at 14:05 Sydney time, arrived in the owner's destination inbox. The owner confirmed arrival and supplied a matching screenshot. Email forwarding settings remain unchanged.

Both approved review addresses were verified in Chromium and WebKit. The reported “creative preview” screen was the production URL; the owner received the correct staging link.

## Review boundary

Stage two awaits explicit approval of the index and corporate page. The new editorial-pacing feedback is recorded for the later seven-section propagation, including the Universal Light sequence. No outstanding source-asset blocker affects this two-page refinement. Existing financial, corporate and scientific verification qualifications remain unchanged. Production has not been modified.

Screenshots and detailed test output are retained with the private review artifacts outside the public repository.
