# Investor header navigation, flower and type scale — 10 December 2026

Staging: https://staging.universalmind.tv/invest/

Website source commit: `3eea4e1344df85f4a8bdea997cb9c3776daafd55`.
Previous staging release: `1a86d0b5b3307c5a5f660dad3b9c4e11650cbdb5`.

## Requested changes

- Removed the persistent bottom destination buttons and their layout row.
- Moved the single destination navigation into the header. Desktop uses compact text links. Mobile uses a header menu that closes after selection, Escape, outside interaction or a layout change.
- Restored the existing Universal Mind flower centrally above the main heading, using the original `assets/entry-flower.png`. The flower is the only colour on the main page. No new logo or favicon was created.
- Reduced the hero heading from a 62 px maximum to 44 px, and section headings from a 52 px maximum to 36 px. Reduced introductory text, funding figures and subsection labels. The main divider is now a thin rule.
- Preserved the centred composition, approved copy, combined funding target, share-release cap, both access routes and existing shared favicon declarations. The main experience still has no rain or photography. The original splash is unchanged.

## Verification

The scoped preflight and JavaScript syntax checks passed. Text comparison confirmed that all populated pages retain exactly the same copy. Request and invitation backend logic is unchanged; the standalone invitation template only received a cache-version update for its shared stylesheet and script.

A dedicated background Chromium process used `--mute-audio`. Seven viewport sizes were checked: 1440×1000, 1920×1080, 1024×768, 901×720, 390×844, 320×740 and 844×390. Every destination fits horizontally; content starts below the header and reaches the footer without a bottom navigation row. The original flower loads and is horizontally centred. The heading-size limits and header-only navigation were verified.

Mobile menu opening, first-link focus, Escape with focus return, outside dismissal, route selection and browser Back passed. Funding-pathway selection, required form fields, invitation form loading and keyboard access tabs passed. The existing request endpoint returned its CSRF response. No request email or new private invitation was created for this visual correction.

Fullscreen icon state and route preservation were checked using a simulated API; native fullscreen was not invoked. Reduced motion and a rejected fullscreen request retained a usable main experience. The main rain renderer remains paused. No photographic requests or JavaScript runtime errors occurred.

Desktop and mobile screenshots were inspected, including settled captures of the header and mobile menu. Browser processes were closed after verification.

All 17 deployed files matched committed source bytes. Non-investor staging manifest entries remained unchanged. The staging homepage, Informatics and investor pages returned successfully. Deployment used the existing Panthur investor workflow. Production and DNS were not modified.
