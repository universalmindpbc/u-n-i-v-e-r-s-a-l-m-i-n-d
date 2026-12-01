# Safari fullscreen Live Text investigation — 1 December 2026

## Findings and evidence

Ben reports a circular control offering “Copy All”, intermittently across TV channels. His paired screenshots show it in webpage fullscreen and absent after exit. He then confirmed that Safari View → Enter Full Screen avoids it, while the portal's top-right arrow triggers it. This is user-observed Safari evidence, not an automated Safari reproduction.

The icon and action are consistent with Safari Live Text. WebKit issue 283671 describes Live Text activating over paused video inside an element in fullscreen, while windowed video avoids the same input interference. That report remains NEW when checked. It is supporting evidence for the mechanism, not proof that Ben's exact Safari build has the identical underlying defect.

The arrow handler in `i  a m/adaptive-environment-television.js` calls `requestViewingFullscreen(localVideo || mountPlayer())`. That function requests element fullscreen on `.site-shell` (or the parent document root in study embedding), via `requestFullscreen({ navigationUI: "hide" })`, then the prefixed fallback, with native video fullscreen as the final fallback. Safari's menu enlarges the application window through a different path. A webpage has no standard API that invokes Safari's View menu command.

The shared helper explains why multiple channels can expose the issue. The triggering media element is not yet identified. It may be the visible video or a paused, retained video underneath it. A moving foreground does not prove that every underlying media layer is playing or released.

## Prior remedies recovered from Git

| Date | Commit | Change | Remaining gap |
| --- | --- | --- | --- |
| 28 July 2026 | 6f6167037 | Added selection, dragging and touch-callout CSS to broadcast video. | These styles are not an explicit browser image-analysis opt-out. The test only searched for CSS declarations. |
| 12 August 2026 | d1a892ca7 | Extended those styles to `.site-shell:fullscreen`, the prefixed selector and a fullscreen body class. | The same CSS approach at a wider ancestor did not establish control over Safari's native recognition UI. |
| 31 August 2026 | 91fc84e4a | Added a canvas mirror and clipped the source video for the JBH editorial foreground. | This applies to one foreground layer, not the complete TV renderer. Comedy, music, fashion and other video layers still include native video elements. |

The current source retains all three approaches. The Comedy video also has its own selection-suppression CSS. This is not evidence of a lost stylesheet. I recovered three substantive approaches, not six separately verified fixes.

The retained JBH browser test checks a ready canvas, dimensions, clipping and advancing source playback. Those checks are useful renderer checks, but neither they nor the CSS string checks prove absence of Safari's native badge across channels. Chromium and automated WebKit are not substitutes for macOS Safari's Live Text integration.

## Recommended strategy for discussion

1. Use Ben's menu-versus-arrow comparison as the control. In a separately approved Safari session, record the exact Safari/macOS versions, fullscreen element, and the visible and retained video layers before and after each entry path. Exercise the same video frame, channel and EMDR state.
2. Identify the media owner before changing rendering: remove one inactive retained video source at a time in a diagnostic build, preserving its resume metadata. Also compare playing, paused, buffering, channel switch and preview-close transitions. Avoid arbitrary CSS or selector patches to browser-owned controls.
3. Evaluate two complete product options. A Safari-specific arrow that guides visitors to Safari's menu avoids the implicated webpage-fullscreen path and has the smallest rendering risk, but it changes the one-click experience. If one-click element fullscreen is essential, prototype a shared Safari fullscreen presentation layer that paints eligible video pictures onto canvas while retaining decoding/audio separately. Validate that retained native sources cannot still trigger analysis; do not assume the existing one-layer workaround is sufficient.
4. Apply any chosen approach through the shared TV/fullscreen controller, covering music, Parties, radio visuals, Comedy, Fashion, Sex Ed, EMDR and study-to-TV handoff. Keep cross-channel tests for repeat entry/exit, paused/text frames, buffering, previews and return navigation. Validate frame rate, CPU/GPU cost, battery, colour, crop, captions and audio continuity before rollout.
5. Prove the selected approach in real Safari across repeated entry/exit cycles before describing the badge as fixed. Browser upgrades remain a regression boundary. If native image analysis remains unavoidable, document a minimal WebKit reproduction with the existing bug report; Ben's Safari menu remains the observed workaround.

No fullscreen implementation changed in this release. No native fullscreen, Safari takeover, microphone or audible QA was performed.

## Sources

- [WebKit bug 283671](https://bugs.webkit.org/show_bug.cgi?id=283671)
- [Apple: Use apps in full screen on Mac](https://support.apple.com/guide/mac-help/use-apps-in-full-screen-mchl9c21d2be/mac)
- [Mozilla: Fullscreen API guide](https://developer.mozilla.org/en-US/docs/Web/API/Fullscreen_API/Guide)
- Repository history and current controller/CSS, inspected against base commit 7746a50df9b442ac7234db63833cd78625995a69.
