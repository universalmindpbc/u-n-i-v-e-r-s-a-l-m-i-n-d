# Splash film — 30 November 2026

Adds “watch the film” beneath the password entry button, with a white SVG play icon. A full-viewport black lightbox plays the final I AM teaser inside Ben’s supplied transparent iPhone PNG. The original 350 × 350 PNG is embedded unchanged; CSS aligns its visible 147 × 304 frame with the video screen. The complete portrait film remains visible with black space above and below inside the taller phone screen.

Playback begins on opening. There is no playback bar, seek slider, volume UI or third-party player branding. A small countdown sits at the bottom-left inside the phone. Close and optional fullscreen buttons sit outside the phone. A fallback play button appears only if the browser requires another tap, playback is paused after switching tabs, or the film has ended. Closing unloads the stream and restores the typed password and keyboard focus.

Cloudflare Stream upload: `da48a54da635c4b751951d6bc2064ae3`, ready, 71.08 seconds. The original 2160 × 3840 MP4 remains untouched. Stream provides 1080 × 1920 and smaller adaptive renditions. No media request occurs until the visitor opens the film.

Candidate verification uses the exact candidate HTML at the permanent staging origin via a route override. Published verification runs against the real staging response. Both run sequential desktop and mobile journeys in dedicated headless Chromium processes with `--mute-audio` positively confirmed before navigation. Native fullscreen calls are stubbed before navigation; only explicit viewport layout and control dispatch are tested. All media are paused and browser contexts closed in teardown. This does not assess subjective sound quality or native operating-system fullscreen.

Evidence: candidate/staging verification JSON, desktop/mobile screenshots, the original supplied phone frame and the compact upload record. No credentials are included.

The final candidate incorporates the current `origin/staging` release `78021bd1f0fcbcc0a1b42c49d758bc50976478d6`. Existing login, retained directory shell, crawler metadata, and AI wiki link are preserved; the website diff against that release consists solely of the film addition in `index.html`. Published evidence below is regenerated after this integration.

The existing redirects preflight contained an outdated exact-source assertion for the Sex-Ed shelf: the current approved Program implementation targets `(television || window)` so the shelf opens in the retained television frame. The assertion now checks that current implementation; no Program runtime code changes.

Additional preflight repairs retain the checks while matching the approved Program channel targets and compact flower control from releases `b8dda10d4` and `274d0b902`. The tracked-file privacy check now permits 16 MiB of Git output, since the current file list exceeds Node’s default 1 MiB buffer. No privacy assertions are removed.

The Shop navigation checks now include the closing container of the approved “more” menu from `b8dda10d4`, while retaining the Shop-before-Contact order and the full Shop submenu assertions.
