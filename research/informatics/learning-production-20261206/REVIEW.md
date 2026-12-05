# Approved Learning production release — 6 December 2026

Ben explicitly authorised production publication. The existing Panthur deployment uploaded 39 changed assets from approved staging source `fcce27f53df441ff04a066aeb1c37df4e913bab7`. No website source changed during publication.

Production tag: `production-2026-12-06-0407`. The tag identifies the release commit with the deployment manifest and this verification record. Previous production: `85325b2fa2fc0bdf13af0fe781ba9a53b44862d1`.

## Published scope

- Brain-entrainment Learning module and research chapter callouts.
- Shared single masthead across the Learning library, 528 Hz and brain-entrainment pages.
- Approved alpha comparison and the removal of the reserved frequency-design explanation.

## Verification

- Staging and production: 13 files match the approved checkout; six current export parts respond with the expected lengths; canonical URL, twelve server-rendered study cards and environment crawl policy pass.
- Production Chromium at 1440, 390 and 320 px: five brainwave controls, pulse controls, alpha comparison, interactive brain/body atlas, 27 metric checks per viewport, Schumann and TMS controls, knowledge check, all three background modes and no horizontal overflow or JavaScript errors.
- Learning navigation retains the parent document through the library and both modules. All three research callouts render above their first publication; both new links open the brain-entrainment module and return successfully.
- Microscopy readiness and desktop playback/control operation passed in a separate Chromium process with process-level audio disabled before navigation. Native fullscreen was never invoked. All automated contexts and processes closed. These checks do not assess subjective sound quality.
- Visual inspection of the mobile module heading and desktop Schumann research callout passed.
- Production website files remain identical to the approved source; release-only changes contain the deployment manifest and audit evidence.

The callout runner initially met a detached-element error during the library redraw. An atomic locator scroll resolved the verification race; website source was unchanged and the rerun passed at all three sizes.

## URLs

- Staging: https://staging.universalmind.tv/informatics/research/learning/brain-entrainment/
- Production: https://universalmind.tv/informatics/research/learning/brain-entrainment/

Machine-readable results, screenshots, runners and compact logs accompany this record.
