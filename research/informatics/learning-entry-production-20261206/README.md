# Learning navigation production release

The approved Language research callout now opens the mantra Learning module in the existing lightbox. Both LLM/wiki entry routes lead to the shared reading guide, which links to all four Learning modules and describes the collection as a snapshot of the larger research repository.

Production matches approved staging commit `fbe9181946346221a840571cb5bd48d62faa44cb`. The asset query version was refreshed after the original URLs returned stale CDN responses. The JavaScript, CSS, design and research content remained unchanged. Ben reaffirmed the instruction to publish the staged version, and the existing Panthur script uploaded the remaining single HTML file.

Production verification passed at widths of 1440, 390 and 320 pixels: Language contents and chapter callouts, 24 study credentials, brain and chart controls, closing and Escape, focus and scroll restoration, shared film state, both wiki journeys, four Learning destinations, EMDR regression and no horizontal overflow or JavaScript errors. All eight staging and production HTTP asset checks passed. Research discovery and complete-export integrity checks also passed.

Browser verification used separate headless Chromium with `--mute-audio` asserted before navigation. Native fullscreen was disabled, and all automated pages were paused and closed. The deployment manifests and compact QA records accompany this release; the production tag is recorded in `release.json`.
