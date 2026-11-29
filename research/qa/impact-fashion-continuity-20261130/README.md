# Impact and Fashion continuity — staging verification

Date: 30 November 2026 (Australia/Sydney)

Website source: `31523fa28` (parent approved batch: `ece793e45`).
Environment: https://staging.universalmind.tv
Production remained at `2f712d4873539ebf678d88a36d6881d79a28950f`.

## Changes

- Impact fragment links previously resolved against `<base href="/vogue/iam/">`, replacing the embedded document with the TV entry. They now resolve against the current Impact document and scroll locally. This covers both calls to action, chapter pagination and the skip link.
- `switchMusicTrack` previously called `setVideoBlend(100)`, which changed the selected mix and released the Fashion stream at each music change. It now reapplies the current mix after attaching the incoming music video, leaving the runway video and Fashion broadcast selection intact. Both buffered and fallback attachment paths share this behavior.
- Asset content hashes updated in all four TV entry documents and both Impact documents. The existing Panthur scoped release published exactly eight committed website files.
- Added nine behavioral regression checks to the existing staging preflight. Updated the existing Fashion/EMDR source check to include the already-approved seventh Neo preset, and included that check in the scoped preflight.

## Before/after evidence

`baseline-impact.json`: Theory of Change click failed to reach its section after replacing the embedded document.

`baseline-fashion.json`: at a Safety Cushion music transition, the mix changed from 50 to 100 (music-only), the Fashion stream emitted `emptied`, its time became zero, and playback paused. This is the reported failure, reproduced before deployment.

`staging-impact.json` and `staging-mobile-impact.json`: both calls to action plus the measurement/introduction pagination links scroll to the expected sections at 1470×956 and 390×844. The embedded document identity remains the same, no top-level navigation occurs, and the same music video's playback time advances through each click.

`staging-fashion.json`: four real streamed music transitions in Safety Cushion. Fashion shares of 50%, 100% and 73% retain the same runway video/source, selected Fashion channel and crossfader; playback time advances, with no pause, emptied, loadstart or ended events. The music-only endpoint also retains its mix and Fashion channel selection. Hidden Fashion at music-only is permitted to release/rejoin and is excluded from the visible-stream continuity assertion.

`staging-emdr-fashion.json`: two more real streamed music transitions with the M8 EMDR GIF layer active, at 50% and 100% Fashion. The same runway source keeps playing, the mix remains selected, and both EMDR active/GIF presentation states persist. The screenshot confirms the runway and M8 visual layer remain rendered.

The browser harness advances only the music clock to 18 seconds before its existing schedule boundary to make repeated handoffs practical. The original broadcast scheduler, buffering, stream decoding and handoff code execute; no fabricated media frames or synthetic ended events are used. Fashion retains its real clock. Safety Cushion is chosen through the application's channel API after a normal random visitor entry, and Fashion is chosen through wallet controls. Every entry URL has no fixed track parameters and asserts `no_checkin_random`.

## Checks and limits

- 42 unit checks pass: existing heart-check completion/context and embedded Program behavior, plus nine Fashion handoff checks. The new checks cover buffered and fallback attachment at 0, 27, 50 and 100 percent music, plus changing the mix during buffering.
- Portal route/map checks pass.
- Fashion/EMDR source and content-hash checks pass. Its original six-preset assertion was stale before this task; parent source already included Neo. Only test expectations were corrected.
- `http-qa.json`: eight deployed source files, both exact versioned browser asset URLs and canonical TV/Impact routes match local committed source. Cloudflare email-obfuscation output is normalized for HTML comparison.
- Browser results report zero uncaught page exceptions in the tested journeys. The unrelated broadcast-interactions endpoint returned 404 before and after this task; this release makes no change to that endpoint.
- The broad `check-adaptive-music-handoff.mjs` asset inventory was not completed in this sparse checkout because its required logo/media assets are absent locally. Its failure was an absent checkout asset, not a browser failure. No broad-suite pass is claimed.
- Playback QA ran only in dedicated headless Chromium processes. `--mute-audio` was confirmed in each process command before navigation. Native fullscreen APIs were suppressed before navigation. All automated media were paused and all contexts/profile directories closed and removed in finally blocks.
- No physical Safari/camera test and no subjective listening test were performed for this change. Browser coverage is Chromium at explicit viewport sizes. This task does not alter the earlier approved Shen result flow.

## Reproduction

From the repository root:

```sh
node --test tools/check-heart-check-context.test.mjs tools/check-heart-check-completion.test.mjs tools/check-program-embedded.test.mjs tools/check-fashion-track-continuity.test.mjs
node tools/check-fashion-emdr-gif-mix.mjs
QA_LABEL=staging node research/qa/impact-fashion-continuity-20261130/journey-qa.mjs
QA_LABEL=staging-mobile QA_MOBILE=1 node research/qa/impact-fashion-continuity-20261130/journey-qa.mjs
QA_LABEL=staging QA_SCENARIO=fashion QA_BLENDS=50,0,27,100 node research/qa/impact-fashion-continuity-20261130/journey-qa.mjs
QA_LABEL=staging-emdr QA_SCENARIO=fashion QA_EMDR=1 QA_BLENDS=50,0 node research/qa/impact-fashion-continuity-20261130/journey-qa.mjs
python3 research/qa/impact-fashion-continuity-20261130/http-qa.py
```

Run browser commands sequentially. They manage their own muted process and teardown. The final audit/manifest commit records the verified staging source on `origin/staging`; production awaits proof of these additional fixes under the repository workflow.
