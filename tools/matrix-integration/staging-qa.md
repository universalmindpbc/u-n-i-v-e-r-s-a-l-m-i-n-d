# Matrix staging verification · 21 December 2026 Sydney

Panthur staged website source `31b84e85bcc6793fb01aa31358550e080080a0c1` with private release `f01f666915c489962545bbd710d1495f5b25873e`. All eight changed investor source hashes matched the staging manifest. The three delivered graph assets matched the commit byte for byte. No production release.

## Universal Mind

- Eleven local tests passed. A muted, headless Chromium session completed 18 staging checks successfully. The OAuth consent check failed as described below. Original invitation configuration restored byte for byte.
- [Network](https://staging.universalmind.tv/invest/matrix/?view=network) opened directly and from the tab. 130 participants, six sectors, one centre, 136 edges and 136 motion paths. Measured 1470 × 868 inside 1470 × 922, 1470 × 750 inside 1470 × 804, 1440 × 886 inside 1440 × 940 and 390 × 796 inside 390 × 844. Zero clipped nodes on entry. Tested drag, zoom, fit, sector list, search, filter, pause, resume, profile return with camera retained, touch exit and Escape. The graph depicts category alignment. A line alone does not verify a personal introduction.
- [Pipeline](https://staging.universalmind.tv/invest/matrix/?view=pipeline) and [Directory](https://staging.universalmind.tv/invest/matrix/?view=directory) ranked the USD midpoint of both measures from highest to lowest across 78 artists. Missing estimates came last. Annual estimates use saved show counts where available, otherwise a labelled touring scenario. No personal wealth calculation.
- Checked the shared footer, eight tab descriptions, three visible Zen controls, task navigation and exit. Universal One answered three local CRM questions and displayed a successful OpenAI response to the funding question.
- Verified three equal US$185,000 targets, the Theory of Change link, six shortlists, regions, patterns, 20 ranked grant circles, the [staff evidence register](https://staging.universalmind.tv/invest/matrix/?view=funding), five research stages and a single [investor funnel](https://staging.universalmind.tv/invest/room.php?section=06#research-tracks). Separate access tests passed. No study result, gate approval or investor disclosure was created.

## Server schedules on staging

- [Grants](https://staging.universalmind.tv/invest/matrix/?view=grants) shows the automatic check and four source statuses. The 05:02 Sydney run reached all four sources. Six current review notes remained available. Daily grantwatch schedule restored to 21:00 UTC. The Australian fallback reads the public MRFF calendar. This is a limited search. Review eligibility with each funder.
- Researchsync checked both public catalogues at 05:08 Sydney and returned zero eligible publications. Daily schedule restored to 20:30 UTC. The check covers up to 100 results per source, using Synapse DOI metadata via DataCite and DeSci public records. Matching imports to staff review were tested with fixtures. Live import of an eligible publication remains unverified. Restricted data and automatic investor publication are excluded.

## Re-Model

The [Re-Model staging CRM](https://rmu.universalmind.tv/clients/) uses a separate database role and schemas on Matrix staging Neon. Verified 166 profiles and 105 workflows including revisions against the original records. Original D1 rows retained. Tested record creation, revision update and stale-write rejection in a rolled-back database test. No live user record was edited in the browser.

An authenticated staging session confirmed Neon storage, 166 prospects, 46 shared links and an OpenAI reply rendered by Ask Re-Model. Temporary reviewer access was retired. Final staging version `28ff934d-ec6e-4100-9fae-a442bcecdf27` served the login page and denied anonymous state access with HTTP 401. The three adapter source files matched the project copy. The scoped patch matches the tested changes with one context line.

## Outstanding

MCP discovery and the four tool descriptions passed. At 18:17:07 UTC on 20 December, Panthur ModSecurity returned HTTP 406 to the standard OAuth consent GET before PHP. No access code was issued. Host review, successful consent, token exchange, authorised tool use, refresh and revocation testing, and Jo’s authorisation remain outstanding.
