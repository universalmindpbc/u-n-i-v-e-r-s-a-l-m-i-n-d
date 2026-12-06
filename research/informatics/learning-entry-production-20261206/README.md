# Learning entry release and cache refresh

Ben explicitly approved the mantra lightbox and wiki links on 6 December 2026. The exact approved staging source `b2ea7d7d818c6f7fcf6830828e33889e4f2dd852` was uploaded to production through the existing Panthur deployment, with four changed website files. Discovery and complete-export checks passed.

Production verification then found stale JavaScript and CSS cached under the original version query, `20261206-learning-entry-3`. Fresh asset requests matched the approved files. Production verification is incomplete, and the production branch and release tag have not advanced.

The cache fix changes only the two asset query versions in `Informatics/library.html` to `20261206-learning-entry-4`. No design, research, JavaScript or CSS content changed. This additional source change returned to staging under AGENTS.md and awaits production approval.

The staging fix passed exact asset parity, both wiki journeys, the Language contents and chapter callouts, 24 study credentials, brain and chart controls, closing and Escape, focus and scroll restoration, shared film state, EMDR regression, and widths of 1440, 390 and 320 pixels. QA uses separate headless Chromium with `--mute-audio` asserted before navigation. Native fullscreen is disabled; all pages were paused and closed.

The production manifest records the actual approved-source upload. The staging manifest records the subsequent cache-version fix. The release remains open until approval, the single-file production upload, live verification, and the final GitHub production record.
