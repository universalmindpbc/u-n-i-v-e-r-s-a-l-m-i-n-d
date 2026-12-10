# Investor wordmark staging verification — 10 December 2026

Source commit: `003094ac2b7c19dfdc138daa8bbda7960a464c92`.
Proof: https://staging.universalmind.tv/invest/#home

## Requested change

Retain the current wordmark font sizes. Match the existing /iam/tv typography and language rotation. Render English as universalmind, with mind bold.

Reference inspected directly at https://universalmind.tv/iam/tv/ and its /vogue/iam/styles.css and script.js. The source uses Helvetica Neue weight 100, English universalmind, Mandarin 宇宙之心, Arabic العقل الكلي, a nine-second language cycle and two-second opacity/blur transitions. Investor English mind uses weight 700. Arabic uses right-to-left direction with joined lettering. These names occupy one stable position, with an accessible stable label. Reduced motion retains English without fades.

Applied consistently to the splash, main header and standalone invitation page. Existing font sizes, flower, page content, favicon, menus and private backend are retained. Source comparison confirms the complete main content, route/access logic and PHP backend are unchanged.

## Verification

- Existing investor preflight passed; JavaScript syntax valid.
- Dedicated headless Chromium was launched with --mute-audio before navigation and closed after checks.
- Live English → Mandarin → Arabic → English cycle passed with correct names, direction and weights; header width remains 131.3125 px at 1440 px viewport.
- Runtime reduced-motion change stops rotation and retains English.
- All five main destinations fit 1440×1000, 390×844, 320×740 and 844×390 viewports; font sizes remain 14, 13, 11 and 13 px respectively.
- Splash entry, mobile menu, Escape dismissal, both access panels and standalone invitation form passed. Fullscreen state was simulated; native fullscreen was not invoked.
- No JavaScript runtime errors. No real access request or invitation record was created.
- All 17 deployed investor files match the source byte for byte. Non-investor deployment-manifest entries remain unchanged. Staging homepage, Informatics and investor page load successfully.

Production was not modified. Browser checks use Chromium; native Safari rendering has not been tested in this update.
