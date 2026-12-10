# Investor portal — verified staging release, 10 December 2026

Staging: https://staging.universalmind.tv/invest/

Website source commit: `8969e3db65085f440411a99a44a12c346c751c6b`.
The preceding implementation commit is `036e581a018f2058beb5989dd46ce1d0b7eedfe2`.
Deployment used the existing Panthur staging investor workflow. All 17 deployed files matched the committed bytes, including PHP source checked through the staging transport. Non-investor deployment manifest rows remained unchanged. The existing homepage, Informatics and investor page returned successfully.

## Brief implemented

- Splash: original homepage rain, Universal Mind, coloured flower and white invest button only.
- Main experience: approved tagline and corporate descriptor, coloured flower, four populated destinations, desktop navigation and mobile menu.
- Four supplied portrait and microscopy references crossfade beneath the continuous original rain. Every transition overlaps for two seconds, including the loop boundary. Reduced motion preserves a static portrait and rain; pause/resume is available otherwise.
- US$555,000 is the combined Government / Impact / Capital target. Equal participation is presented as a vision. The 11.1% share release cap is separate from the combined funding total. No fixed thirds, converted allocation or new company valuation was introduced.
- Company copy comes from existing published material. Science uses the supplied PhD plan introduction and existing science page. Source and asset provenance are recorded separately.
- Request access and invitation sign-in both work inside the active experience. No confidential documents have been loaded.

## Verification

The local portal preflight and PHP syntax parser passed. A dedicated background Chromium process launched with `--mute-audio` performed browser checks. Browser processes and contexts were closed after each run.

Desktop 1440×1000 and 1920×1080, mobile 390×844 and 320×740, and landscape 844×390 were checked. All destinations fit horizontally, long content scrolls inside the experience, navigation and browser Back retain the active experience, required fields work, and mobile navigation and access tabs support keyboard operation. No JavaScript runtime failures or failed first-party requests occurred.

Fullscreen state, rejected fullscreen requests and icon visibility were tested with a simulated browser API and explicit viewports. Native fullscreen and physical Safari/iPhone operation were not exercised. The host-injected Cloudflare analytics beacon is blocked by the existing self-only content security policy; it is not required by the portal.

Request access was submitted through the real staging browser to the real PHP endpoint. Five synthetic requests were confirmed in private storage. Duplicate requests returned the same receipt. Missing consent, invalid email/pathway, honeypot, invalid CSRF, foreign origin and oversized requests were rejected. A sixth distinct request was rate limited. A forged QA header did not enable the reserved test address.

An expiring test invitation opened the Impact room, rotated the session cookie, retained fullscreen ownership and signed out successfully. Cookies were Secure, HttpOnly and SameSite=Strict. Private configuration and request logs were inaccessible over public HTTP, and unlisted documents returned 404.

The original private invitation configuration was restored byte for byte. Temporary test credentials, invitation and request records were removed. Outbound notifications were suppressed during synthetic testing and the notification log remained unchanged. Email delivery was not tested. The private data room remains empty pending individually approved documents and invitations.

## Production boundary

Production was not modified. Its GitHub `main` reference remained `a861f658955318ee7e7bbb33c52877227fa4b8b8` during verification. The intended production address remains invest.universalmind.tv; no DNS or production-domain change was made. Supplied references are recorded for staging proofing; production publication rights have not been verified. The full conversation archive and source PDF remain outside the website deployment.
