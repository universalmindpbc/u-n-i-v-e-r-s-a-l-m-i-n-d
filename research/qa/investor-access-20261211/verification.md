# Investor access staging verification — 11 December 2026

Source candidate: 438e86041. Permanent staging: https://staging.universalmind.tv/invest/#access?view=sign-in

## Approved access policy

The owner explicitly selected entry by an approved email address alone. No password, email code or invitation-link confirmation is required. The address is self-reported, not verified ownership. Existing active-invitation and document-level permissions remain enforced on the server. Two owner review addresses have matching full permissions in private configuration. Configuration and activity logs are excluded from Git.

## Completed checks

- PHP runtime tests: email entry, JSON entry/sign-out, unknown email denial, section/document grants, expired and revoked invitations, CSRF/origin rejection, logout, path traversal, persistent rate limiting and activity records.
- Chromium on staging, launched headless with process audio muted: real email-entry journey, all eight sections, all 37 catalogue entries, original-file SHA-256 checks, all five revenue scenarios, embedded PDF viewer, return to public portal, sign-out and unauthorised denial. The top-level document never navigated during entry, private navigation or sign-out.
- WebKit on staging: the second approved address has full access; the existing Safari one-line field workaround and parent fullscreen control state pass explicit simulated-layout checks. Native Safari/macOS fullscreen was not invoked.
- Server audit verified both owner sign-ins, section visits and document-view events with the self-reported identity qualifier.
- Anonymous public/API/storage requests deny private content. Served public assets match the source candidate using a release-specific verification URL.
- Public desktop/mobile regressions passed: form editing, access tabs, closed company defaults, phase-one default, funding target, Theory of Change URL and participation preselection.
- Desktop/mobile screenshots saved in the private local review folder. No private screenshots, document content or prospective partner information included in this public Git record.
- Notification subject now uses a valid RFC 2047 encoded word and ASCII reference, with MIME headers. This addresses the observed outgoing-relay rejection of raw non-ASCII subject bytes. On 11 December 2026, corrected website test UM-CF9978A575 reached the owner’s destination inbox through the existing forwarder; the owner confirmed receipt and supplied the matching screenshot. No forwarding-setting change was needed.

## Scope

Staging only. Public production source and private production configuration were not modified. Fullscreen layout validation does not certify physical Safari native-fullscreen behaviour.

## Fullscreen state correction

Source candidate: d474caa2c. Staged through the existing Panthur investor deployment.

- Fullscreen transitions raise the existing room dialog above the fullscreen root without replacing its iframe. Queued layer-repair close events no longer unload the private document.
- Escape no longer navigates from the room back to Investor Access. The existing brand link remains the explicit return control.
- Browser layering reference: https://fullscreen.spec.whatwg.org/#fullscreen-an-element
- Original Escape regression reproduced on staging before the fix.
- Local candidate and deployed staging tested in silent background Chromium and WebKit at 1920 x 1080, with a 390 x 844 responsive check. Fullscreen calls were replaced by explicit state/event simulations plus a real top-layer overlay to test ordering. Native browser or macOS fullscreen was not invoked for this regression suite.
- All eight sections retained their URL, heading, document identity and scroll across enter/exit events, both standard and WebKit events, and Escape/cancel delivery. The open PDF retained its original viewer iframe. A non-default revenue-model selection and scrolled document position survived repeated transitions.
- Explicit return, reopen, sign-out, subsequent document denial and existing public navigation/forms passed. No JavaScript errors. Public files matched the committed candidate by SHA-256; anonymous private routes/storage remained denied.
- Initial deployed test recorded document identity before the initial deferred script finished loading; the corrected test waits for document load before recording state.
- Graphic sizes, approved copy, brand assets, access grants and production were not changed. Native Safari fullscreen remains an owner review check.
