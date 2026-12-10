# Safari fullscreen form workaround candidate — 11 December 2026

Environment: https://staging.universalmind.tv/invest/#access

Source commit: `f29074ef9551700bd783761eb3b92797ae0910c5`

## Change

Desktop Safari uses native one-line textarea editors for the four contact fields only while DOM fullscreen is active. This avoids requesting Safari's contact AutoFill interface from those input controls. Original input elements, types and AutoFill hints return on fullscreen exit. Names, labels, required constraints, maximum lengths, email validation and request payload keys remain consistent. Enter submits the form; composition is preserved and pasted line breaks are removed to match single-line input behaviour.

Tradeoff: contact AutoFill suggestions are unavailable in these Safari fullscreen editors. Manual entry and paste remain available. Normal Safari and Chrome retain their existing AutoFill controls. No browser preferences are changed. There is no forced fullscreen re-entry, no hidden password-field trick, and no change to approval or private document access.

## Verification

- Existing investor preflight and whitespace checks passed.
- Final deployed staging: 30 WebKit and 26 Chromium checks passed, with no page errors.
- Tests cover values through both fullscreen event variants, label association, exact field dimensions, email validation, paste sanitisation, IME handling, navigation, invitation field transitions, consent, Enter submission, payload integrity, repeated transitions and narrow-window layout.
- Submission endpoint was mocked during this round. No additional email was sent. The previously confirmed real delivery is documented in `../investor-request-email-20261211/README.md`.
- Versioned JavaScript and CSS loaded by the page match committed source. The HTML also matches after excluding Cloudflare's existing analytics insertion. The production script and stylesheet remain identical to `origin/main`.
- Automated fullscreen checks use controlled DOM state. They do not establish native Safari AutoFill behaviour.
- All background browsers closed after verification; media playback was blocked and Chromium used process-level `--mute-audio`.

## Native Safari QA and outstanding check

Ben explicitly authorised a silent native Safari fullscreen test. A separate test window was used; his four existing audio tabs were untouched. Contact AutoFill controls and the suggestions menu were visible in the baseline. Synthetic typing in the original fullscreen fields did not consistently reproduce the spontaneous exit Ben observed. These baseline observations are not proof of a fix.

The isolated baseline test window was closed, discarding only test entries. The Mac locked before the final deployed candidate's native Safari test began. The tool reported that manual unlock is required. An unlock request is pending with Ben. No unlock attempt or browser setting change was made.

Native Safari verification of the candidate remains pending. Do not mark the original bug resolved or promote this candidate until that test and Ben's staging proof are complete.

## Publishing boundary

Staging only, through the existing Panthur investor deployment scope. Production and its GitHub main/tag references were not modified.

## User proof and publication approval

On 11 December 2026 Ben confirmed that the change worked and explicitly requested production publication. This resolves the pending user proof for candidate `90fb452d144fa44bcbff9f773cdd1211adde12cc`. The agent's native Safari retest was not performed; the confirmation came from Ben's actual Safari use. Production release evidence is in `../investor-production-forms-20261211/README.md`.
