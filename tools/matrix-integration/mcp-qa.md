# Matrix MCP on Universal Mind staging

24 December 2026, Sydney. Panthur staging source `1163cd14def114c3ee815c5bc245697d612f1979`. The private release is unchanged. All 14 changed site files matched the staging manifest. The three versioned JS and CSS responses loaded by the page matched the commit.

## In Matrix

Sign in to [Matrix on staging](https://staging.universalmind.tv/invest/matrix/?view=grants) with the staff invitation and unlock Matrix. Open Universal One in text mode. Start a question with “Matrix,” to route it to this workspace. Name one specific opportunity or saved grant for an edit. Check the record and fields in the review dialog. Cancel leaves the record unchanged. Save uses the same validators and revision checks as the CRM editor.

The first-party client submits JSON-RPC calls using a Matrix session, origin and CSRF checks. The model returns a structured proposal. It receives no CRM session, bearer token or database credentials. The external endpoint accepts only its own OAuth grants. Grants for reading cannot gain edit rights on refresh.

## Verification

- Seven existing Matrix tests and the investor preflight passed. PHP 8.3 parsing passed.
- The offline PHP tests used synthetic accounts, SQLite and an in-memory fixture for the funding store. Confirmed scope migration, consent, PKCE, single-use codes, refresh rotation, read-only write denial, loss of Matrix permissions and disconnect. Confirmed opportunity edits, date and allocation validation, current revisions and stale-write rejection. Use the existing PHP WASM runtime and set `INVESTOR_PRIVATE_DIR` to the matching private checkout for `node tools/matrix-checks/oauth.mjs`.
- A muted, headless browser exercised the signed-in experience. Staging exposed six read tools and three write tools. Confirmed rejection of signed-out, investor-only, missing CSRF and cookie-only external calls. Checked active search, fetch, priorities, funding, saved grants and staff research gates. A synthetic evidence request with an invalid source was rejected. No study result was added.
- Universal One received a successful OpenAI response for a temporary grant. Cancel left its revision unchanged. Save persisted the requested next action once, the stale revision was rejected and both the CRM and Universal One returned the new action. An independent staging database read confirmed revision 2. Tested the review controls at 1440 × 940 and 390 × 844. Temporary invitations were restored byte for byte and the isolated grant was removed.
- A fresh page load showed the new action in the grant editor. A separate, uniquely identified opportunity reached review after search and fetch. Cancelling left the original profile revision intact. No live fundraising profile was changed.

## Open item

The standard ChatGPT OAuth consent GET still returned HTTP 406 from ModSecurity on both hosts, including staging at 00:12:08 UTC on 24 December. Discovery succeeded. No end-to-end external connection has been verified. After host resolution, retest OAuth from a compatible workspace with the user's own Matrix account, explicitly approve editing and check a disposable record. Revocation is available from [connection management](https://staging.universalmind.tv/invest/matrix/consent.php?manage=1). This release is confined to Universal Mind staging.
