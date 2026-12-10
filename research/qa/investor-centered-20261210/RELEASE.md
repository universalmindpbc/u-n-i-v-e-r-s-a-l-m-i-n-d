# Investor portal visual correction — 10 December 2026

Staging: https://staging.universalmind.tv/invest/

Website source commit: `8cedc960a34e31db2dfeb83cdb22527f7fed2d2a`.
Previous staging release: `bf05947af28593b2a22f8fd3e7361ebf6277ee85`.

## Requested correction

The supplied entrance screenshot now determines the main composition: centred Universal Mind label, centred two-line headline and corporate descriptor, white horizontal rule, and four outlined destination buttons in a two-by-two grid below the content. The duplicate top navigation, mobile menu and separate next-chapter links were removed. A single persistent destination navigation serves desktop and mobile.

The main experience is black, white and neutral grey. Photography was removed from the HTML. The splash rain is hidden and stopped after entry. The standalone private-access page has no canvas or imagery. The original splash retains its flower, name, invest button and original rain renderer. The main expand control remains visible only outside fullscreen.

All populated page copy is unchanged. The combined US$555,000 target, equal-participation vision, 11.1% equity release cap and both access routes remain intact. The invitation backend and request endpoint are unchanged.

## Existing website favicon

The investor entry and standalone invitation page now use the exact icon declarations from the Universal Mind homepage:

- `/vogue/iam/favicon.png?v=iam-favicon-3` for favicon and shortcut icon.
- `/vogue/iam/apple-touch-icon.png?v=iam-favicon-3` for the Apple touch icon.

Both shared files were retrieved from the production and staging websites and compared byte for byte. Matching hashes are recorded in `favicon-source.json`. No replacement favicon was created or uploaded.

## Verification

- Scoped preflight and JavaScript syntax passed.
- Text extraction confirmed that all five populated pages retain the same copy after excluding relocated navigation.
- Server-side invitation logic was compared byte for byte; the request endpoint has no changes.
- Dedicated background Chromium launched with process-level `--mute-audio`.
- Five viewport sizes: 1440×1000, 1920×1080, 390×844, 320×740 and 844×390. All five destinations fit horizontally, headings are centred, content stays above the single navigation, and the navigation retains two columns.
- Main rain is hidden with its renderer paused; there are no main-experience images or photographic asset requests.
- Browser Back, content disclosure, pathway selection, required form fields, invitation error handling and keyboard access tabs passed. The existing request endpoint returned its CSRF response successfully. No synthetic access request or outbound email was sent for this visual-only change.
- Fullscreen icon state was verified using a simulated API. Native fullscreen was not invoked. Reduced motion and a rejected fullscreen request were checked.
- Rendered desktop/mobile screenshots were visually inspected. No JavaScript runtime errors occurred. The host's external analytics beacon remains blocked by the existing self-only CSP.
- All 17 deployed investor files match the committed source bytes. Non-investor manifest entries remained unchanged. The staging homepage, Informatics and investor pages returned successfully.

The browser and contexts were closed after verification. No private invitations or documents were changed. Production was not modified; no DNS changes were made.
