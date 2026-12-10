# Investor branding cleanup — 10 December 2026

Staging: https://staging.universalmind.tv/invest/

Website source commit: `3c5307466803b1c07c1cf0c4818253f93085b18a`.
Previous staging release: `463abb9cc40c8f6cc209ca94889d57d1bc5ccd96`.

## Requested changes

- Corrected the header brand from `universal/mind` to `universal mind` on the main experience and standalone invitation page.
- Removed Universal Mind beneath the centred flower.
- Removed the numbered Universal Mind labels above the four section headings.
- Removed the footer address and padlock, including the reserved footer layout row.
- Replaced the second company-name mention in the Company paragraph with “Our technology” to retain one visible brand name per page.

The original centred flower, shared favicon, top navigation, type scale, funding figures and access functionality remain intact. All other populated copy is unchanged. The splash is unchanged.

## Verification

The scoped preflight and syntax checks passed. A text comparison limited the content edits to the requested branding cleanup.

A dedicated background Chromium process launched with `--mute-audio`. All five destinations were checked at 1440×1000, 390×844, 320×740 and 844×390. Each page displays Universal Mind once. No slash brand, footer domain, footer element or repeated section label remains. Content fills the space previously reserved for the footer, with no horizontal overflow. The centred flower and existing favicon remain available.

Desktop and mobile screenshots were inspected. Mobile menu dismissal and both access panels remain functional. The standalone invitation page also displays the corrected brand once. No JavaScript runtime errors occurred. Fullscreen state was simulated; native fullscreen was not invoked. No email, invitation or private-document mutation was required.

All 17 deployed investor files match committed source bytes. Non-investor manifest rows remain unchanged. The staging homepage, Informatics and investor page returned successfully. Deployment used the existing Panthur staging workflow. Production and DNS were not modified.
