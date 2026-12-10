# Main header flower — 10 December 2026

Source: df2f80adcb0a1e76141e0e3c6ad2880b1766d522
Staging: https://staging.universalmind.tv/invest/#home

Ben requested the existing Universal Mind flower immediately left of the animated main-page wordmark. The header now uses the original entry-flower.png at 28×28 px, with a 12 px gap and the existing I AM reference's three-second rotation. The reduced-motion rule disables rotation. Only the main masthead receives the new flower. Splash markup and typography remain identical to signed-off commit 26c1d6c7364a1d25d037f9d1dea0aae9d551338d. All page content, wordmark logic, authentication and shared favicon are retained.

Existing preflight passed. Dedicated muted headless Chromium verified desktop and mobile widths 1440, 390 and 320 px; correct image loaded; logo sits left of text and clears visible navigation/controls; rotation advances; reduced motion disables animation; main wordmark still cycles languages; all four navigation destinations work. Splash wording, serif font stack, weight and responsive sizes pass exact assertions. Fullscreen was simulated, never invoked natively. No runtime errors. Automated browser closed.

A first layout assertion incorrectly compared the text position against hidden desktop fullscreen controls with a zero bounding box. The assertion now checks only controls with a visible bounding box. No website change was required for that test correction.

All 17 investor files match the committed deployed source byte for byte. HTTP stylesheet bytes match as well. Other deployment-manifest entries remain unchanged. Staging homepage, Informatics and investor pages load. Production was not modified.
