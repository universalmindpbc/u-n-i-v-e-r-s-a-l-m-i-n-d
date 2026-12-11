# Investor viewport restoration — verified staging, 12 December 2026

Source candidate: `da4d0d1d0f9251982db9760e37880947faf9c8dd`.
Private release retained: `dd62340256cddbc2bca36091d285956be582d1b4`.
Staging: https://staging.universalmind.tv/invest/#access?view=sign-in
Production record remains `4b2b2eb6d75ea786645b403afa4340a188018933`.

## Design comparison

Retrieved and reviewed the Notion global creative amendment, the eight private section briefs, public-page designs, original approved index and corporate references, and the four commercial chapter references. The later scale amendment and subsequent requested content/navigation amendments take precedence over older visual reconstructions. Screenshots were compared for content width, hierarchy, spacing, initial viewport balance, below-fold discovery, control visibility and mobile reading order. Original Notion sources and private screenshots remain in the private local review folder.

## Change inventory

- Restored compact private landing-page hierarchy, graphic size and negative space, with a separate short-laptop treatment.
- Corrected the chapter container padding conflict that displaced the commercial content downward. All four chapter graphics/models fit the desktop reading area; long detail remains scrollable.
- Added a persistent, labelled private-page chevron. It reads longer content, opens supporting documentation, advances chapters and provides a return path.
- Added a persistent public-page chevron and protected its viewport clearance. Prevented fragment navigation from displacing the mobile masthead.
- Retained the three milestone chapters, right-side dots, timeline controls, eleven spaced headings and independent reading behavior.
- Restored the public Science design's initial third phase. Kept the funding chart's transparent bounds from blocking its legend controls.
- Retained and reverified the molecular-research wording and ethics-directory correction from the previous private release.
- Bumped the changed asset versions. Authentication, private originals and production were not modified.

## Deployed verification

- Local JavaScript syntax, diff checks and the established investor preflight passed. The committed candidate deployed with `./deploy-panthur-staging.sh investor` through the existing Panthur transport.
- Chromium private layout matrix: 381 measured states across 1920x1080, 1470x923, 1366x768, 768x1024, 390x844 and 320x568. WebKit: 125 measured states at 1470x923 and 390x844. All eight sections, the index, seven chapter views and thirteen native supporting pages were included. No horizontal overflow or unreachable viewport arrows were detected. Desktop landing statements clear the arrow area.
- Public layout matrix: 36 route/viewport captures at the same six sizes. Geometry checks confirm the masthead/content shell remains in the viewport, one reachable cue is present, and no horizontal overflow occurs.
- Public interaction journeys passed in Chromium and WebKit at 1920x1080, 1366x768, 390x844 and 320x568: arrows to the bottom and back, disclosures, all research phases and keyboard controls, all funding legends and chart segments, pathway-to-access selection, access tabs and mobile menu.
- Private interactions passed in both engines: all timeline headings, seven research stages, chapter dots, deep links, keyboard, wheel/momentum handling, simulated touch swipe, expanded reading, all five licensing settings, equity endpoints/intermediate value and rights-register tabs. Normal smooth scrolling through all seven long mobile landing pages reaches the bottom and returns to the top.
- Two approved identities completed the normal staging sign-in flow. Original responses for all 21 protected files match their catalogue checksums. Anonymous document, fragment and raw-private-source requests are denied. Sign-out revokes document access.
- Served HTML, JavaScript and CSS match the committed candidate. Generated room pages load the new versioned assets. Research destinations and retained review content pass regression checks.
- Fullscreen/top-layer event simulations in Chromium and WebKit preserve route, active chapter, scroll position, model values and the original open PDF iframe. The page cue hides behind the viewer and returns on close. Native browser/macOS fullscreen was not invoked; no claim of native fullscreen approval is made.
- No application JavaScript errors remain in the final runs. Browser checks were hidden, Chromium processes used `--mute-audio`, and automated browsers were closed. Media playback and access-request email delivery were outside this visual/navigation correction.

## Evidence

Detailed results and screenshots are retained privately in `investor-data-room/alignment-20261212`. The adjacent evidence index contains checksums of the final result files, without private document contents or screenshots. Final visual approval remains with Ben. Production has not been modified.
