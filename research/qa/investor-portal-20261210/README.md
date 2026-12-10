# Investor portal — staging verification, 10 December 2026

## Scope and architecture

Standalone investor surface in `invest/`, using relative asset and destination links. The intended production address is `invest.universalmind.tv`; no DNS, production host, main branch or production upload changed. The permanent proof is `https://staging.universalmind.tv/invest/`.

The existing Panthur staging wrapper and FTP transport now have an `investor` scope. It is restricted to the existing staging account, rejects uncommitted portal source, uploads the private directory denial first and the entrance HTML last, and preserves all unrelated manifest entries. The existing I AM runtime, research data, route rules and media files are untouched. An isolated sparse checkout based on `a861f658955318ee7e7bbb33c52877227fa4b8b8` protected unrelated shared-checkout changes.

## Experience and funding

Four principal destinations: The Company, The Science, The Opportunity and Investor Access. Three participation pathways: government, impact and capital. Original monochrome canvas rain dissolves through supplied microscopy, supplied portrait and NASA/Unsplash Earth imagery. Pause and reduced-motion behaviour are implemented. No audio, video generation or paid media tools are used.

The latest user instruction supersedes the original A$500,000 allocation: proposed raise **US$555,000**, **11.1% maximum share release**, with funding and share release tied to the proposed three-phase RCT, progress on the provisional-patent research and demonstrated media-partnership traction. Tranche amounts, the replacement spending allocation and a company valuation are not inferred. Scientific, patent, partnership and funding claims retain their qualification.

## Verified on staging

- Source preflight, JavaScript syntax, PHP source parsing and shell syntax passed. The deployed PHP executed successfully.
- Dedicated headless Chromium launched with `--mute-audio`; no user browser or native fullscreen used. All automated browser sessions closed.
- Four destinations, keyboard focus, modal isolation, Escape, menu, browser history and direct chapter links passed.
- Funding-pathway selection updates the enquiry email. No message was sent.
- Canvas and still-image pause, reduced-motion static state and live microscopy/humanity crossfades passed.
- Responsive layouts passed at 320, 390, 768 and 1440 pixels without horizontal overflow. Revised funding copy and styles passed at 320, 390 and 1440 pixels.
- Invitation entry and sign-out passed in a real browser. A same-origin referrer policy preserves the Origin check while avoiding external referrer disclosure.
- CSRF, wrong-origin, expired/invalid/oversized codes, session rotation, rate limiting, document-list isolation, direct private files, traversal, missing documents, sign-out and live revocation passed.
- Cookies are Secure, HttpOnly and SameSite Strict, scoped to the portal. The session lasts at most one hour and is checked against the current invitation record on every request.
- All ten uploaded portal files were read back through Panthur FTP and matched the committed source. The cache-versioned browser stylesheet also matched. The hosting layer adds email protection and sometimes an analytics beacon to HTTP HTML. The restrictive portal CSP intentionally blocks that external beacon; no other runtime or resource failures were observed.
- Existing staging homepage, I AM About (including its redirect) and Informatics research HTML remained byte-for-byte unchanged.
- All synthetic invitations were revoked. No confidential documents or patent materials were uploaded. The final invitation configuration is empty.

## Access operations

`./deploy-panthur-staging.sh investor` deploys the committed portal source only.

`INVESTOR_CONFIG_FILE=/private/path/invitations.json ./deploy-panthur-staging.sh investor-configure` applies private invitation records through the same staging transport. The configuration requires `host: staging.universalmind.tv` and an `invites` object. Each key is SHA-256 of a cryptographically random 32-byte token represented as 64 lowercase hexadecimal characters. Each record has an integer Unix expiry, one pathway (`government`, `impact` or `capital`) and a document allowlist. Never commit the plaintext tokens, private configuration or documents. Removing an invitation revokes active sessions. No active invitations remain after QA.

The PHP gate permits only invitation-specific PDF identifiers and resolves files inside the denied `.private/documents/` directory. Successful private-PDF delivery was not exercised because no documents were uploaded; missing and unauthorised requests returned 404. This release establishes the access gate and empty room.

## Source preservation and limits

The complete original conversation returned by the reader, original HTML/SVG conceptual mockups, six screenshots and twelve supplied reference images are preserved in a private local source archive outside this repository and deployment. The latest funding correction is retained verbatim. A native message-history import and direct access to the saved ChatGPT image collection were not available. The user-supplied attachments restored the visuals.

Portrait and microscopy are supplied staging references; their source labels are retained and production reuse rights remain unverified. NASA Earth source: https://unsplash.com/photos/view-of-earth-and-satellite-yZygONrUBe8 under the Unsplash License. Imagery is illustrative and does not establish results, partnerships or endorsements. Source archive and confidential planning content are excluded from GitHub.

Production has not been modified.
