# Crimson Lab · Hyperspectral implementation checklist

Historical review of the earlier build. [Current training results and 14-point checklist](training-and-validation-20261228.md) · [Reproduction guide](reproduce.md)

28 December 2026 · [Staging Lab](https://staging.universalmind.tv/informatics/lab/) · [Source c083259a](https://github.com/universalmindpbc/u-n-i-v-e-r-s-a-l-m-i-n-d/tree/c083259a6bd7863e64f3cc80dbdcc098f4b6decb/Informatics/lab)

**What happened to your photo?** Your browser converted the red, green and blue intensities at each location into one plausible curve at 31 wavelengths. It used a fixed mathematical assumption about how smoothly spectra vary. The default model, `linear-smooth-v1`, contains no learned skin or scene data. Different spectra can yield the same RGB colour. The browser cannot tell which of those spectra the camera actually received.

**How far along are we?** Four practical capabilities work, four have partial implementations and six research capabilities remain open in this review. These are fourteen checks against [the Crimson brief](https://app.notion.com/p/4427b9c99c5681b9ab49c0380cb95002), especially sections 03, 07, 08 and 10. They differ in effort and importance. A percentage based on the count risks overstating progress. None of the six formal milestones in section 08 has passed every acceptance test.

## Which images trained the current version?

**The default photo model used zero training images.** Its 31 output bands describe the shape of the estimate. They do not establish its accuracy.

| Source | Images used to train the default model | What the team can verify |
| --- | ---: | --- |
| [Scyllarus Series A](https://users.cecs.anu.edu.au/~arobkell/papers/acmmm15.pdf#page=5) | 0 | The study describes 52 selected scenes. Access to the original files and permission for reuse remain open. |
| [Hyper-Skin](https://hyper-skin-2023.github.io/) | 0 | The dataset describes 306 acquisitions from 51 people. The RGB inputs are derived from spectral data. A separate laptop-camera test remains essential. |
| Paired Crimson camera observations | 0 | No measured reference pairs went into the default model. Collect matching regions under known lighting and reserve whole participants and devices for testing. |
| Generated arrays and colour chart | 0 | The separate trainer fitted three generated pairs and tested a fourth. The chart checked image detail and file recovery. Neither test establishes accuracy on skin. |

**Try it on staging** — open Hyperspectral analysis, select Choose a photo, then Create 31-band cube. Pin the curve from one region and move to another to compare them. Shen and a heart check are optional.

## Pass 1 · What can be demonstrated today?

- [x] **01 · Create an estimated cube.** Choose a photo or capture a camera frame without Shen. The default calculation converts linearised RGB into 31 relative intensities, 400–700 nm in 10 nm steps. The camera response curves are assumed. The result has no calibrated reflectance units.
- [x] **02 · Inspect a region.** Change wavelength, select a cheek or another region, pin its mean curve and compare it with a second region. Each band image has its own display range. Compare curve values when judging intensity across bands.
- [x] **03 · Preserve image detail.** A sufficiently large photograph now supplies an 800 × 600 central crop, up from 200 × 150. Smaller photos retain the available crop resolution. Smooth view affects rendering only. The 31-band count stays constant. Camera snapshots retain the 200 × 150 processing path.
- [x] **04 · Save and reopen a cube.** A full-size .crimson file contains 14,880,000 single-precision estimates and occupies about 59.5 MB. The smaller JSON format remains available for smaller cubes. Reopening the file restores the data. A saved cube may identify the person pictured.

### Started, with specific gaps

- [ ] **05 · Timed capture.** The recorder samples one guided patch and can save one manually timed cube. Finish automatic opening and closing snapshots, both cheeks, motion and glare masks, missing bands and event matching. Test that changing later frames leaves every opening feature unchanged.
- [ ] **06 · Training and testing tools.** The Python trainer fits a regularised polynomial mapping to paired arrays. It reports per-band and overall error plus spectral angle and checks separation by participant, acquisition and camera. Its self-test uses generated arrays. An optional local model can be loaded in the photo viewer. The live recorder still uses the fixed default.
- [ ] **07 · Reference comparison.** Cube and timed signal imports, curve differences and checks on wavelength order exist. Add native instrument metadata, valid-pixel masks, registration error, camera and illumination profiles, and rejection of incompatible comparisons.
- [ ] **08 · Reproducible review.** The timeline supports individual markers and Universal One questions. Local MCP works with the illustrative cohort. Reopening a cube alone does not restore every selected region, exclusion, transform and source time. Add those records and verify that authorised collaborators can reproduce the same result.

## Pass 2 · Build and test the reconstruction method

- [ ] **09 · Obtain authorised reference data.** The [Scyllarus Series A study, page 5](https://users.cecs.anu.edu.au/~arobkell/papers/acmmm15.pdf#page=5) reports 52 selected scene images. It describes an experiment. The patent does not supply the training library. [Hyper-Skin](https://hyper-skin-2023.github.io/) describes 306 hyperspectral acquisitions from 51 people and derived RGB inputs. Confirm access and permitted training, evaluation and distribution uses separately. Record dataset versions, checksums and participant splits before fitting. Neither dataset supplied the deployed weights.
- [ ] **10 · Establish calibrated baselines.** Keep the present fixed model for comparison. Reproduce the 16-band test case and fit a regularised linear baseline on aligned references. Compare it with the existing polynomial trainer and a 31-band candidate over shared supported wavelengths. Save device response, illumination, validity range, model version and held-out errors.
- [ ] **11 · Test the CSIRO approach.** [CSIRO’s spectral reconstruction patent](https://patents.google.com/patent/AU2016343295B2/en#claims) describes combining spectral components learned from training imagery. Crimson currently applies one global formula to each pixel. Evaluate an independently developed spectral library and local colour and texture information against the baseline. Measure whether texture adds value on unseen faces under changed lighting.
- [ ] **12 · Test the Voyage81 ideas.** [Voyage81’s patent](https://patents.google.com/patent/US12711664B2/en#claims) describes representative spectra, camera response profiles and locally selected transformations. Its [public product description](https://voyage81.com/products/) describes matching against a spectral database. Crimson shares the RGB input and 31-band output goal. It lacks the trained reference library and profile-specific matching. Compare reusable camera responses, device-specific calibration and a skin-enriched library separately. Review implementation rights before adoption.

**Completion evidence for pass 2** — supply a versioned model and data provenance, a reproducible held-out comparison, and a browser test matching the offline output on identical inputs. Report speed and memory alongside accuracy. Keep the current baseline identifiable until the new candidate passes these checks.

## Pass 3 · Decide whether this adds research value

- [ ] **13 · Validate on actual laptop and lab capture.** Align synchronised recordings from a webcam and a calibrated reference camera. Preserve the camera’s native wavelengths and compare only supported ranges. Report per-band bias, root mean squared error, spectral angle, rejected frames, repeatability and error in change over time. Break findings down by person, lighting, camera and skin tone. Confirm capture consent, withdrawal, timing, shutdown and performance on target devices.
- [ ] **14 · Compare RGB alone with RGB plus reconstruction.** Use the same participants, opening windows and model capacity for D and E in section 07. Start with blinded ratings of pallor, flushing and patchiness. Define the minimum useful improvement in advance. If E brings no repeatable gain over D, retain RGB for that task. A separate comparison of measured spectra against the baseline addresses the value of a lab camera. Molecular associations require independent paired observations.

## Evidence for the project team

| Question | Code or test to inspect |
| --- | --- |
| What generated the 31 bands? | [spectra.js · assumptions and weights](https://github.com/universalmindpbc/u-n-i-v-e-r-s-a-l-m-i-n-d/blob/c083259a6bd7863e64f3cc80dbdcc098f4b6decb/Informatics/lab/spectra.js#L26-L43) and [cube creation](https://github.com/universalmindpbc/u-n-i-v-e-r-s-a-l-m-i-n-d/blob/c083259a6bd7863e64f3cc80dbdcc098f4b6decb/Informatics/lab/spectra.js#L99-L125) |
| Which model is selected? | [Photo viewer](https://github.com/universalmindpbc/u-n-i-v-e-r-s-a-l-m-i-n-d/blob/c083259a6bd7863e64f3cc80dbdcc098f4b6decb/Informatics/lab/lens.js#L44-L47) and [live sampling](https://github.com/universalmindpbc/u-n-i-v-e-r-s-a-l-m-i-n-d/blob/c083259a6bd7863e64f3cc80dbdcc098f4b6decb/Informatics/lab/experiment.js#L265-L282) |
| What training ran? | [Trainer](https://github.com/universalmindpbc/u-n-i-v-e-r-s-a-l-m-i-n-d/blob/c083259a6bd7863e64f3cc80dbdcc098f4b6decb/research/crimson/fit.py) and [generated test inputs](https://github.com/universalmindpbc/u-n-i-v-e-r-s-a-l-m-i-n-d/blob/c083259a6bd7863e64f3cc80dbdcc098f4b6decb/research/crimson/check_fit.py) |
| What did the tests establish? | [Automated checks](https://github.com/universalmindpbc/u-n-i-v-e-r-s-a-l-m-i-n-d/blob/c083259a6bd7863e64f3cc80dbdcc098f4b6decb/research/crimson/check.mjs) and [photo round trip](https://github.com/universalmindpbc/u-n-i-v-e-r-s-a-l-m-i-n-d/blob/c083259a6bd7863e64f3cc80dbdcc098f4b6decb/research/crimson/devicetest.mjs) verify software behaviour. Accuracy on human skin remains unmeasured. |
