# Approved I AM production release — 1 December 2026

Ben explicitly requested publishing the approved staging version, including the I AM portal work from the preceding days and the splash page.

Approved staging commit: `a2c45c479e82bda79b432b0d640c91dadca52d08`. Previous production record: `78021bd1f0fcbcc0a1b42c49d758bc50976478d6`. Release tag: `production-2026-12-01-0528`.

## Scope and deployment

Before publication, all 48 files in `tools/iam-navigation-release-files.txt`, eight exact browser asset URLs and two canonical routes already matched approved staging on production. These include the recent Shen completion, navigation, Impact and Fashion changes. No I AM portal source differs between the previous production record and the approved staging commit.

The remaining website change is the root splash page: “watch the film”, the phone-framed Cloudflare Stream video, immediate desktop fullscreen request, minimal player, countdown, corrected focus behavior and 77% black backdrop with visible digital rain. The existing `./deploy-panthurlive.sh redirects` Panthur workflow published that approved source and completed successfully. Its existing production-manifest update is included as release metadata. No website source was edited after approval.

## Verification

- All 42 existing behavioral checks pass, along with directory source, portal navigation and Fashion/EMDR source checks.
- Before publication, 59 staging comparisons verified the 48 portal files plus the splash, eight browser asset URLs and two canonical routes. Production's 58 existing portal comparisons passed before the splash update.
- After publication, all 59 production comparisons pass. Static assets match the approved source; HTML email-protection markup is normalized where necessary, and the dynamic PHP page is checked via its required headers and approved Shen script token.
- Seven live film scenarios pass: desktop, mobile, WebKit API path, rejected fullscreen, delayed standard entry, delayed WebKit entry and pre-existing fullscreen. Real Cloudflare playback advances on desktop/mobile, the countdown decreases, no playback bar appears, the 77% backdrop is present, and closing unloads playback and restores focus and typed login input.
- The live portal journey uses the ordinary URL and verifies `no_checkin_random` selection. Four Impact chapter transitions keep the same document mounted while music continues playing.
- Browser checks run sequentially in dedicated hidden sessions. Chromium process arguments include `--mute-audio`, positively checked before navigation. WebKit playback is blocked. Native fullscreen APIs are simulated, and every browser context and media session is stopped and closed in teardown. This verification does not assess subjective sound quality or operate Ben's personal browser.

Source and runtime evidence are in the adjacent JSON records, logs and screenshots. The prior production record retains the more extensive Shen and Fashion rollover verification. The current release introduces no changes to those portal modules.

After verification, the production evidence and deployment metadata are committed on staging; main is fast-forwarded to that exact record. Both branches and the annotated production tag are pushed and their remote references confirmed. The website source remains identical to the version Ben approved.
