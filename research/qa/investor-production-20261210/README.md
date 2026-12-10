# Investor portal production release — 10 December 2026

Ben explicitly authorised publication at https://invest.universalmind.tv/ after approving the investor staging experience and its Theory of Change amendment. Approved-investor login scenarios and downloadable data-room assets remain deferred to 11 December at Ben's request.

## Published source and hosting

Website candidate: 846a725a9ff0263df44da1a9239da0aa9428adc7. Approved HTML, CSS, JavaScript, copy, navigation, animation and player source are byte-identical to e839b96ae3c78a83844287754a611d9a828d94cb. Release preparation adds the production film host allowlist, shared byte-identical favicon paths and an HTTP-to-HTTPS redirect. The redirect was verified on permanent staging before promotion.

Panthur cPanel created invest.universalmind.tv with document root /home1/univers6/public_html/invest. Cloudflare has a single new proxied A record for invest pointing to the existing Panthur origin. cPanel automatically installed the existing Cloudflare Origin certificate. The existing zone encryption setting was preserved.

Publication used ./deploy-panthurlive.sh investor and investor-configure with the existing production FTP account and the explicit INVESTOR_PRODUCTION_HOST guard. The FTP alias certificate did not match ftp.universalmind.tv; the same Panthur script now also accepts the certificate-valid sh00023.pa.smartservers.com.au hostname for that exact production account/root/manifest. TLS validation remained enabled. Eight deployment boundary checks pass.

## Verification

- All 27 deployed files match committed source SHA-256 hashes; unrelated production manifest entries are unchanged.
- The production private configuration matches the prepared file exactly: zero invitations, zero downloadable documents, public film enabled, and no temporary Stream API token.
- Twenty-four production visitor checks pass: splash and entry, chapter navigation and defaults, combined funding target, Theory of Change link, Impact preselection, eight data-room categories, invitation sign-in UI, direct film playback, private-file denials, cross-origin rejection, method rejection and shared icons. No JavaScript errors occurred.
- HTTP redirects 301 to the identical HTTPS route; HTTPS returns 200 with certificate verification success.
- Authoritative Cloudflare DNS, public resolvers 1.1.1.1 and 8.8.8.8, and default dig resolve the new hostname. macOS application DNS retained an earlier NXDOMAIN result during QA. Isolated verification pinned the authoritative Cloudflare edge answer, retaining certificate validation and the real production URL. No system DNS setting changed.
- Playback ran only in separate Chromium with process-level --mute-audio. Native fullscreen was suppressed before entry. The film was paused and unloaded, and the automated browser closed. No native Safari fullscreen test was performed in this release.
- The production desktop screenshot is retained in the task workspace; its SHA-256 is recorded in hosting-verification.json.

The production manifest and this audit are release metadata. The annotated production tag identifies the final metadata commit; that commit preserves the verified website candidate exactly. Main and staging are promoted together with the annotated tag, with remote branch and peeled-tag references verified at handoff.
