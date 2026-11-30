# Approved I AM production release — 30 November 2026

Ben explicitly approved the complete staged batch and requested publication in this chat.
Approved staging record: `d815f3705cb9654e0d114959addc1a0879811144`.
Previous production record: `2f712d4873539ebf678d88a36d6881d79a28950f`.

## Release scope

All 48 changed website files between those records are listed in `tools/iam-navigation-release-files.txt`. This cumulative list includes the earlier navigation/Technology/Program changes, Shen completion and result retention, Explore rollover alignment, and the latest Impact/Fashion fixes. Commit `fcd00a785` changes only that deployment file list; it introduces no website source changes.

The established `./deploy-panthurlive.sh iam-navigation` Panthur FTP workflow publishes the cumulative list. Production remains on the same hosting and deployment system. Shared workspace changes and private configuration are excluded.

## Verification method

- The approved source is checked with 42 behavioral unit tests, the Fashion/EMDR source checks and portal navigation checks.
- `http-staging.json` confirms all 48 files, eight exact browser asset URLs and canonical TV/Impact routes match staging before publication.
- `http-production.json` records the same comparison against production after publication. HTML email-protection markup is normalized; PHP is validated by dynamic response headers and its approved Shen asset token.
- `shen-navigation-qa.mjs` runs the complete production check-in and Shen SDK initialization with Chromium's fake camera. Its final BPM is a controlled test value of 74. It checks final-result retention, at least three seconds of visible BPM before departure, TV rendering, retained BPM in Technology, Framework open/close, compact navigation expansion and Program switching within the active TV session. It also checks successful inference, selection and handoff requests. This is a software integration test, not a physiological measurement.
- `impact-fashion-qa.mjs` verifies Impact scrolling without replacing the current document or stopping music, and Fashion continuity across streamed music transitions. Only the music clock is advanced to 18 seconds before a real schedule boundary. Fashion remains on its real clock; the actual stream decoder, buffer and handoff run.
- Every playback test launches a separate headless Chromium process with `--mute-audio`, positively checks its command line before navigation, and replaces native fullscreen APIs before navigation. Test camera streams, media elements, contexts and temporary browser profiles are stopped/closed/removed in teardown. Tests run sequentially. Ben's browsers and desktop are untouched.

No additional source changes are included after Ben's approval. The final release record includes the production manifest and completed verification evidence. `main`, `staging` and an annotated production tag are pushed together after verification, with their remote references checked.

## Completed results

All 42 unit checks and 58 production HTTP/source comparisons passed. The complete Shen/navigation journey, four Impact section transitions, two Fashion music handoffs and one EMDR/Fashion handoff passed on production. Final BPM remained visible for 3,031 ms before fullscreen-exit handling began. Fashion playback advanced through every tested music transition without a pause, source reload or mix reset. Physical Safari and subjective listening were not part of this muted production verification.

Annotated release tag: `production-2026-11-30-0536`. Website source remains identical to the approved staging record.
