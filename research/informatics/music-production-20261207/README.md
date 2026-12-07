# Music production release — 7 December 2026

Ben signed off staging commit `24979d2e2017d3e137216ccd2f952123ea13fef5` and explicitly requested publication. The exact approved website source was deployed using the existing Panthur Informatics scope. No website source changed after approval.

The initial preflight stopped before uploading because the sparse checkout omitted the production deployment manifest. That existing manifest was restored from the previous production commit, then the same script completed 36 changed uploads. Discovery and export consistency checks passed.

Production verification covers desktop and mobile: the introductory biology panels, all 20 study cards and seven research categories, the original needs radar, framework flip and keyboard controls, decoded muted background video and offscreen suspension, Learning order, research lightbox and focus return, canonical Music route, return navigation, themes, and readable content without JavaScript. The full animation cycle exposes all 15 routes with stable labels, reduced-motion support, pause/resume and offscreen suspension. All six hexagon sides render.

The first two automated framework checks timed out waiting for automatic focus during the CSS transition. The final check waits for the close control to become visible and two animation frames before observing focus; all six desktop/mobile focus observations were true. No source changes were made to that component.

All 34 changed static files and research downloads match the approved local SHA-256 values, covering 475,890,906 bytes. Page parity uses the existing embedded or adaptive-frame representations to bypass the generated page wrappers. PHP and rewrite behavior are verified through the browser journeys. Desktop hexagon and mobile framework screenshots were visually inspected.

Browser runs use a separate headless Chromium process with `--mute-audio` verified before navigation. Contexts and processes close after each run. Native Safari and native fullscreen were not exercised. Production source, deployment metadata and this audit are recorded together on GitHub with an annotated release tag.
