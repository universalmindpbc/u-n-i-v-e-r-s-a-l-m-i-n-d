# Comedy trailer restoration — staging verification

Verified on 1 December 2026. Website source: `5b429719fe626799be4a73014146d12e41989fcc`. A subsequent metadata commit records this evidence and the Panthur staging manifest without changing website source.

## Result

Comedy now repeats **show or episode video → The Midnight Gospel official trailer → next show or episode video**, including the end of the rotation. There are 19 existing source videos and 19 trailer slots. Existing compilation files remain complete. The individual Mike Nolan and Donny & Clarence episodes each have their own trailer interval.

The original official trailer asset is reused: `The Midnight Gospel _ Official Trailer _ Netflix.mp4`, Stream UID `34acf7465e8ca30e8d7e2e4d39ca9f67`. The schedule uses its catalogue duration of 144.34 seconds; the browser's HLS presentation reports 144.2 seconds.

The catalogue, broadcast schedule, Comedy player, programme guide, Notion exporter and Universal One guide agree on this sequence. No other channel's programme was changed.

Visual QA exposed an additional handoff defect: the programme label advanced while the previous video remained attached. The Comedy player now releases the preceding stream before attaching a different source. The final browser check verifies the actual trailer stream UID, decoded picture, duration and advancing playback, followed by the next show's source.

## Why the trailer and Notion listing disappeared

Commit `5dd9d65f23666872552b88168a0ea4ecbc990013` on 27 August 2026, “Restore direct-entry Comedy live wheel”, removed seven trailer interstitial slots when revising direct entry. That removed the trailer from the scheduled rotation. The initial restoration in this task placed one trailer per rotation; Ben corrected that interpretation. The final release implements the alternating sequence above.

The existing Notion exporter selected Videos, Parties and Radio and omitted Comedy. It now exports Comedy into the existing Universal Mind Programme database. The Comedy view contains 38 canonical rows, all marked Staging Candidate. All track IDs, sequence positions, durations and creators were checked against the export. Existing music records remain unchanged.

- [Universal Mind Programme database](https://app.notion.com/p/0a66cd9779e74fc0ae8f21f9a848a692)
- Comedy view: `4297b9c9-9c56-810b-b305-000cae833948`
- Data source: `450a7515-e2eb-4644-ad4d-d5b4af910f53`
- Evidence: `notion-verification.json`

## Verification

- Nine local check groups passed, including all 38 schedule boundaries across rotations 0, 1, 7 and 100, wrapping, direct clock entry, thumbnails, player contract, sound masking, navigation, catalogue and guide consistency. See `local-checks.json`.
- The existing Panthur deployment preflight passed all 42 tests. Fourteen committed website files were deployed through `./deploy-panthur-staging.sh iam-navigation`.
- All 14 deployed files passed byte parity using source-version queries. Legacy TV and programme routes resolve to their canonical IAM pages. The browser itself loaded the normal deployed cache references.
- A dedicated Playwright Chromium process was confirmed to have `--mute-audio` before navigation. Microphone and camera access were blocked, native fullscreen APIs were stubbed, and no foreground browser was operated.
- Desktop 1440 × 1000 and mobile 390 × 844 programme screenshots show the Comedy view and loaded thumbnail. Mobile horizontal overflow is zero.
- Controlled browser time exercised show → trailer → next show. The actual trailer stream decoded and advanced, and the following show attached correctly. See `browser-results.json`.
- Universal One's staging request returned HTTP 200; OpenAI's realtime connection returned HTTP 201; the programme answer appeared in the interface. The answer described a trailer after every scheduled show or episode video and named Pendleton Ward and Duncan Trussell. This was a silent, microphone-free check, not a subjective sound-quality assessment.
- All automated media and voice sessions were ended, and the QA browser was closed.

## Proof

- [Comedy programme on staging](https://staging.universalmind.tv/iam/program/?mode=comedy#program-panel)
- [TV on staging](https://staging.universalmind.tv/iam/tv/)
- `comedy-programme-desktop.png`
- `comedy-programme-mobile.png`
- `midnight-gospel-playback.png`
- `universal-one-comedy-response.png`

## Safari fullscreen investigation

See `safari-fullscreen-investigation.md` for the recovered history, evidence and proposed strategy. Three prior approaches were found: selection-suppression CSS, extending that CSS to fullscreen ancestors, and a canvas workaround limited to the JBH editorial foreground. Those checks did not establish control over Safari's native Live Text interface across all TV layers.

Ben's Safari menu-versus-arrow comparison points to the shared element-fullscreen path. The media element triggering recognition remains unconfirmed. No fullscreen implementation changed in this release and no real Safari/native fullscreen reproduction was attempted. The next diagnostic step is a separately approved real Safari comparison that identifies the visible or retained video responsible, followed by a shared-controller solution and repeated cross-channel verification.

## Deployment state and future production promotion

- Panthur staging website source: `5b429719fe626799be4a73014146d12e41989fcc`.
- Universal One staging Worker version: `c9748fd8-9bdc-4719-89f1-21e7814cb493`, existing preview alias `realtime-staging`. The guide bundled in that version is identical to the final source guide.
- Production Worker remains `20005ca3-1eeb-4238-9d0f-d9903c3a7939` at 100%; no production Worker deployment was performed.
- Production Git branch remains `7746a50df9b442ac7234db63833cd78625995a69` at verification.
- Production website has not been modified.

After explicit approval, promotion needs both the exact approved website source through the established Panthur live workflow and the exact approved staging Worker version. Preserve the required main/staging GitHub records and annotated production tag. Do not rebuild or introduce additional source changes during promotion.
