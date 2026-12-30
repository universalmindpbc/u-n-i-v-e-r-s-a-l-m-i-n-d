# Universal Mind — Permanent Website Development Rules

These instructions are permanent and apply to every website update in this repository.

## The workflow

This project has one development and publishing workflow:

Develop locally → record the exact candidate in Git → deploy it to `https://staging.universalmind.tv` → verify it → record the completed staging deployment on GitHub → Ben proofs it → deploy the same approved version to production only after Ben explicitly approves → record the production release on GitHub.

This workflow must not change unless Ben explicitly instructs otherwise.

## GitHub record is mandatory

GitHub is the permanent audit trail for staging and production. Creating and pushing the GitHub record is part of completing every deployment; it is not an optional follow-up and Ben must not need to request it separately.

- `staging` records the exact source successfully deployed and verified on the staging website.
- `main` records the exact source successfully deployed and verified on the production website.
- Every production deployment also receives an annotated `production-YYYY-MM-DD-HHMM` tag.
- The final response for a staging update must include the staging commit identifier.
- The final response for a production update must include the production commit and tag.
- A deployment is not complete if its required commit, push, or tag fails.

GitHub records versions and enables rollback. It does not replace the existing Panthur deployment scripts and must not be turned into a different automatic hosting system.

## One thread, one scoped record

Each thread must record only the files that belong to its own completed task.

- Inspect the working tree before staging files.
- Never use `git add -A` or otherwise include unrelated work without explicit confirmation.
- Never overwrite, discard, commit, or deploy another thread's unfinished changes.
- Never deploy uncommitted or untracked website files.
- If the shared working tree contains unrelated changes, use a clean isolated Git worktree for the exact task commit or wait until an exact deployment can be made safely.
- Never commit secrets, passwords, tokens, temporary credential files, or private environment configuration.

## Every staging website update

For every request to modify the website:

1. Make the requested changes locally.
2. Test the code locally where appropriate.
3. Identify and stage only the files belonging to the current task.
4. Create a descriptive local commit on `staging` containing the exact intended website source.
5. Deploy that exact committed source with the existing `./deploy-panthur-staging.sh` workflow.
6. Verify the precise changed page and user journey on `https://staging.universalmind.tv`.
7. If the change involves GPT or the OpenAI API, verify the complete live request and response workflow on staging.
8. Commit any resulting staging deployment-manifest update as deployment metadata.
9. Push the completed staging commits to `origin/staging`.
10. Confirm that the remote `staging` branch contains the commits.
11. Return the exact staging page URL and staging commit identifier.
12. Wait for Ben's explicit approval before modifying production.

If deployment, verification, commit, or push fails, repair the existing workflow and continue. Do not call the update complete until all required steps succeed.

## Permanent staging website

The permanent proofing website is:

`https://staging.universalmind.tv`

This is the only website used for previews and proofing.

- Do not use localhost as Ben's proofing handoff.
- Do not use temporary preview links.
- Do not use a different hosting provider.
- Do not create temporary deployments.
- Do not return the production website as a preview.
- Always provide the exact staging URL after every completed website update.

## Music-test proof URLs

Generic testing must exercise the real visitor experience instead of forcing the same song through the URL.

- Use `https://staging.universalmind.tv/vogue/iam/index.html` without `track`, `musicVideo`, `selected_track_id`, `video`, or `local_video_file` parameters for ordinary staging proof.
- Never hard-code `madonna-frozen`, `Madonna - Frozen`, or another spelling of Madonna's "Frozen" into a generic browser-test, screenshot, automation, or proof URL.
- When no check-in exists, allow the site's random no-check-in selection to run. Verify `data-adaptive-selection-source="no_checkin_random"` and, when repeat behavior is relevant, verify that the next fresh visit does not immediately repeat the same song.
- When check-in behavior is in scope, perform and verify the real check-in-to-selection journey. Do not bypass it with a track-selection query parameter.
- A deterministic `selected_track_id` is allowed only when Ben explicitly requests that exact media item or the task specifically tests that item's asset, metadata, cue, schedule, beat grid, or playback. State why the fixed track is necessary.
- For unrelated deterministic media testing, choose a task-relevant item and rotate away from the previous generic test track. Do not reuse Madonna's "Frozen" by habit.
- Remove track-selection parameters from the URL handed to Ben unless he explicitly asked to proof a particular track.

## Non-disruptive browser, fullscreen, and media QA

This is a safety boundary. It overrides any general instruction to perform live browser verification when the available browser cannot meet these conditions.

- Keep ordinary browser QA hidden or in the background. Do not focus, operate, or take over Ben's Chrome, Safari, macOS desktop, or display.
- Do not use the Codex in-app browser for media playback. It may be used only for non-playback DOM, layout, network, and screenshot checks. Never click a control that starts media, call `play()`, enter a room when entry starts playback, enable a microphone, or navigate it to a route known or likely to autoplay.
- Test fullscreen layout with explicit viewport dimensions and targeted DOM or screenshot checks. Never invoke native browser or macOS fullscreen without Ben's explicit approval immediately before the test.
- Silent playback, volume, routing, streaming, or mix QA is allowed only in a separate Playwright Chromium process launched with process-level audio disabled before navigation, including Chromium's `--mute-audio`. Headless or background operation alone is not proof of silence.
- If the dedicated muted browser cannot be positively confirmed, do not start playback. Use non-playback HTTP, source, DOM, or API checks, or ask Ben first.
- Silent technical media QA may verify requests, readiness, decoding, HLS or Stream state, `currentTime` advancement, controls, routing, configured mix values, layout, and relevant console errors.
- Any test that could send audible output to Ben's speakers requires his explicit approval immediately beforehand and must use only one audible tab or session.
- Silent checks cannot establish subjective sound quality. Pause and close every automated media tab immediately after verification. Never leave parallel threads playing media.

## Production

Production must never be modified unless Ben clearly instructs the agent to publish or deploy to production.

A positive comment such as "looks good", "thanks", "nice", "great", or "awesome" does not authorize production deployment.

Only explicit instructions such as "Deploy to production", "Publish this version", "Push this live", or "Make this the live website" authorize production deployment.

After explicit approval:

1. Use the exact staging version that Ben approved. Any additional source change must return to staging for proofing.
2. Deploy that version with the existing `./deploy-panthurlive.sh` workflow.
3. Verify the production website and the precise changed user journey.
4. Fast-forward `main` to the deployed staging commit.
5. Create an annotated `production-YYYY-MM-DD-HHMM` tag.
6. Push `main`, `staging`, and the production tag to GitHub.
7. Confirm the remote branch and tag references.
8. Return the production URL, commit identifier, and production tag.

Production is not complete if deployment, verification, commit, push, or tagging fails.

## Never change the deployment method

The configured Panthur staging and production deployment scripts remain the only website publishing method.

- Do not introduce Vercel, Netlify, Cloudflare Pages, localhost previews, temporary URLs, GitHub Actions deployment, or another hosting platform.
- If deployment fails, repair the existing deployment process rather than replacing it.

## GPT verification

When a change involves GPT or the OpenAI API, verify the complete workflow on staging:

- the request is sent;
- the server processes it;
- OpenAI responds successfully; and
- the response appears correctly in the interface.

Only then state that GPT functionality has been verified.

## Required final response

Every completed website update must finish with exactly four sections.

### Updated

Brief summary of what changed, including the GitHub commit identifier.

### Verified

Exactly what was tested and confirmation that the GitHub record was pushed.

### Proof Here

`https://staging.universalmind.tv`

Include the exact page URL when relevant.

### Production

`Production has not been modified.`

After an explicitly authorized production deployment, replace that sentence with the verified production URL, commit identifier, and production tag.

## Primary objective

The goal of this repository is rapid creative iteration. Reducing friction for Ben is more important than changing deployment methods, and consistency is more important than cleverness.

## Informatics editorial language

- Use **Phi Ratio** for φ in all public Informatics copy. Preserve this terminology in future research and website revisions.
- Introduce the proposed relationship between Atlas sequences and biological functions as a research hypothesis, with bioinformatics and in silico modelling as the planned investigation. The initial investigation is specific to OXTR; wider studies provide supporting context, rather than a claim of universal biological applicability.
- Keep About compact. Open First Principles Genomics and the full publication register in lightboxes within the active experience. Preserve the page, fullscreen state and music; internal research links must not navigate the top-level experience away.

## Complete public datasets and experiment records

Every published experiment needs an immutable JSON and CSV revision in `Informatics/quantum/experiments/`, registered by `tools/register-informatics-experiment.py`. Retain the question, phase, inputs, model and method versions, settings, measurements, units, counts, uncertainty, provider references and interpretation. Earlier revisions remain available. Exclude credentials and private participant data.

After changing published data, run `python3 tools/export-informatics.py` and verify JSON/CSV equivalence. Commit the source data and generated exports together. The existing Panthur Informatics deployment checks the complete-export manifest and experiment registry before uploading. The full dataset downloads on Connect include new experiments as well as all published Atlas data. An agent completes publication only after this export check passes.

## First-load link and brand QA

For every new page and every change to navigation, open the actual incoming link and inspect the destination before any extra click or tap. Check direct entry, in-site navigation, Back and Forward in a normal desktop window, a fullscreen-sized viewport and a phone viewport. Keep native fullscreen off. Capture the first settled header, inspect focus in the page and embedded documents, and confirm that no brand mark or HTML link acquires an unsolicited white outline or box. Treat a box that disappears after a click as a failed check. Fix the focus transfer at its source. Verify keyboard navigation with Tab and Escape and keep intentional keyboard focus visible. Repeat on staging before handoff.

## Nature publication credits

Always make Nature visible in Informatics publication credits. Keep the exact journal title. For a verified Nature Portfolio journal without Nature in its name, add “ · Nature Portfolio” next to the journal. Expand abbreviated Nature journal names. Check the visible credit under the relevant Learning filter and in Research results. Verify the publication family before applying this label.
