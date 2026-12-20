# Matrix daily grant review

This is an internal job on the staging Matrix Neon branch. The Panthur site remains the only website. There is no device schedule, chat app, e-mail, push, grant application or contact change.

Use the staging branch and matrix database only. Apply the private grant-watch.sql before schema.sql. Deploy the committed index.mjs at the root of the Node 24 function archive as grantwatch. Set WATCH_DB as a write-only secret for the isolated um_grants role. The job does not use the default database identity. Only the Neon schedule daily-grant-review calls /daily, once at 21:00 UTC (07:00 or 08:00 Sydney). No user credentials are involved.

The job compares the Australian NHMRC calendar including MRFF calls, HaDEA calls listing, Wellcome funding schemes and up to 100 posted or forecast US Grants.gov search results for mental health. Public titles, listing dates and status form a screening list. This is limited coverage. A new match means first seen by this search. It does not verify eligibility, scientific fit, award size or the publication date. Verify terms with the funder. Day one preserves hand-checked entries. Later reviews show up to four changes, with one per matching source first, then other high-ranking matches. Missing listings alone never imply closure.

The Grants view reads the latest seven daily reviews. Failed fetches remain visible as partial or failed checks. Operators can inspect grant_watch.scans.failures and checked_at to diagnose coverage. No automatic retries through personal accounts. A repeated invocation exits after a complete scan. Incomplete scans retry only missing sources on repeat delivery. Network errors and timeouts get one retry within the run. Disable the Neon schedule to pause searches while preserving the review history.

Run node --test tools/matrix-grant-watch/review.test.mjs. Verify that the latest scan and review use the same date, that the trigger has a future UTC run time, and that the Matrix Grants view shows the same review.
Apply deliveries.sql to record scheduled feed results separately from the editable daily brief.
If the NHMRC calendar is unavailable, the Australian slot checks the federal MRFF calendar for dated GrantConnect calls. The receipt names the source actually used.
The regional cache reads only the fixed Health Department calendar. It retains public titles, dates, status and GrantConnect IDs for one hour on Panthur if direct calendar checks fail.
