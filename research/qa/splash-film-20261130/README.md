# Splash film — 30 November 2026

Adds “watch the film” beneath the password entry button. A white SVG play icon opens a full-viewport native dialog with the final I AM teaser, preserving its portrait composition. The player has custom play/pause, seek, volume, mute, close and optional fullscreen controls. Closing destroys the HLS session, unloads the media and restores focus and the typed password.

Cloudflare Stream upload: `da48a54da635c4b751951d6bc2064ae3`, ready, 71.08 seconds. The original 2160 × 3840 MP4 remains untouched. Stream provides 1080 × 1920 and smaller adaptive renditions. No media request occurs until the visitor opens the film. There is no embedded third-party player UI.

Candidate verification uses the exact candidate HTML at the permanent staging origin via a route override. Published verification runs against the real staging response. Both run sequential desktop and mobile journeys in dedicated headless Chromium processes with `--mute-audio` positively confirmed before navigation. Native fullscreen calls are stubbed before navigation; only explicit viewport layout and control dispatch are tested. All media are paused and browser contexts closed in teardown. This does not assess subjective sound quality or native operating-system fullscreen.

Evidence: candidate/staging verification JSON, desktop/mobile screenshots, and the compact upload record. No credentials are included.
