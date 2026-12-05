# Brain entrainment · Learning 002

Reviewed 5 December 2026. Scope: the 50 records in sound topic i. Four cards appear per page, with outcome filters, optional design/search controls, top and bottom pagination, expandable methods, and original source links. Existing 528 Hz module content is retained.

The 7–10 Hz target and 7.38 Hz / 111.011 Hz configuration appear only in collapsed context. The broader studies do not establish that configuration's efficacy. Electromagnetic studies are not folded into acoustic effect estimates.

## Source and calculation coverage

{
  "totalRecords": 50,
  "fullText": 12,
  "abstract": 31,
  "recordOnly": 7,
  "quantitativeRecords": 17,
  "outcomeComparisons": 36
}

All numerical comparisons retain units, comparison type, statistical context and field-level source location in the public JSON and CSV. Missing figures are explicit. Study classification does not infer masking from randomisation.

## Consequential source distinctions

- Padmanabhan: headline follows the authors' reported percentage; baseline-adjusted comparison with music alone has p = 0.053. Both audio groups and the statistician were masked; the no-intervention group was not.
- Opartpunyasarn: the published anxiety-change estimate does not reconcile with the table's displayed baseline/follow-up means. Retained in points, without a calculated percentage. Music-only anxiety comparison is not significant.
- Casciaro: reported HRV percentages use the larger endpoint as denominator. The card explicitly distinguishes that calculation from baseline-relative change.
- Chen: depression values are medians, with a non-significant between-group comparison. Daily-function results retain concurrent rehabilitation.
- Kim H.C.: clinicians and assessors were masked; participant masking was incomplete. Deeper anaesthesia endpoint results are not significant.
- Gantt and the Sound Mind Warrior conference report describe the same military trial; linked and not counted as independent replication.
- Tani: morphine use decreased; pain ratings did not differ.
- Le Scouarnec: adherence was below the prescribed schedule; the STAI change was not significant.

## Verification

`tools/check-learning.py` validates exact register coverage, percentage arithmetic, comparison provenance, source-access totals, CSV row coverage, and four initial visible cards. `verify-explorer.mjs` traverses all 50 records, exercises combined filters, search, reset, empty results, pagination, metric switching, three reading backgrounds and library navigation at 1440, 390 and 320 pixels.

Browser QA uses a dedicated headless Chromium process with --mute-audio, before navigation. No native fullscreen or user desktop control. Every media element is paused before the test context closes. Source inspection and this QA do not establish subjective audio quality.

Full JSON and lossless CSV export reconstruction is recorded in export-roundtrip.json. Production is outside this release's authorization.
