# Investor subdomain production preparation — 10 December 2026

Ben explicitly authorised production publication at https://invest.universalmind.tv/ after approving staging e839b96ae. The logged-in scenarios and downloadable private data-room assets are deferred to tomorrow by Ben.

Prepared source: f6e9f0f1e. The approved HTML, CSS, navigation, animation and player source are unchanged. The film PHP host allowlist now includes invest.universalmind.tv. The existing Panthur script now permits the exact production account only with INVESTOR_PRODUCTION_HOST=invest.universalmind.tv; wrong hosts, roots, manifests and an unselected production target remain rejected. Six boundary checks passed.

The subdomain document root is planned as public_html/invest. The shared I AM favicon and touch icon are deployed byte-identically to invest/vogue/iam/ so existing absolute icon URLs work from that root. No new brand asset was created.

The exact candidate has been deployed to permanent staging and all 27 files verified against committed source. Twenty-four live checks passed, including splash/entry/navigation, chapter defaults, impact preselection, eight categories, direct film playback, private-file denials, foreign-origin rejection and the shared icons. Playback ran only in isolated Chromium with process-level --mute-audio; the successful check verified native fullscreen suppression before entry, paused/unloaded the film and closed the browser. Approved interface files remain byte-identical to e839b96ae.

The existing public film's allowed origins now include staging.universalmind.tv and invest.universalmind.tv. The prepared private production configuration has zero invitations, no documents, no staging QA tokens and no temporary Stream API token.

## Pending hosting access

DNS lookup found no invest.universalmind.tv record. Cloudflare remains signed in; the existing universalmind.tv origin is 116.90.59.224. Panthur cPanel at https://sh00023.pa.smartservers.com.au:2083/ needs an administrator sign-in to add the subdomain and its public_html/invest document root. The FTP deployment credential cannot administer domains.

No production website files or DNS records have been changed. No production tag has been created. After sign-in, complete domain/TLS setup, deploy this committed candidate and its empty-invitation private configuration through the existing Panthur script, add the scoped DNS record, verify the production journey and media, then fast-forward main and record the annotated production tag. The user's production authorisation remains active.
