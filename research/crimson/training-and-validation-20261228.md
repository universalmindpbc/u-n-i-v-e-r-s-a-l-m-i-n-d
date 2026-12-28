# Crimson Lab | Training and validation

28 December 2026 · [Lab on staging](https://staging.universalmind.tv/informatics/lab/) · [Research brief](https://app.notion.com/p/4427b9c99c5681b9ab49c0380cb95002) · [Files and tests](https://github.com/universalmindpbc/u-n-i-v-e-r-s-a-l-m-i-n-d/tree/staging/research/crimson)

**Decision.** Use the fitted facial model for exploratory 31-band estimates on staging. Preserve RGB as the control. The first independent laptop-camera comparison remains open. No result here establishes facial inflammation, a hormone level, autofluorescence, gene expression or a clinical effect. The software does not recover information lost when a camera reduces a spectrum to three values.

## Proofing without a heart check

1. Select **Hyperspectral analysis → Choose a photo → Create 31-band cube**. Select a region and pin its curve. Change wavelength, select a second region, save and reopen. Open **How the lens works** to switch between Minho and the earlier smooth baseline. An existing file retains the model used at creation. Reprocess the source photo to use the new fit.
2. For timing, select **Connect devices → RGB hyperspectral inference**, align both cheeks and consent only to the selected processing. Space marks frisson. **Inspect moment** lets you compare sides, opening, closing and cursor values. The timeline uses the mean colour of two valid patches. A cheek curve uses one patch. The values can differ.
3. A session export contains timed numerical samples. A separate optional cube retains image detail and can identify a face. Use private storage. Discard local session clears the in-tab session. It cannot withdraw a submitted study record or remove a file already exported.

## Implementation checklist

| # | Capability | Result and remaining evidence |
|---|---|---|
| 1 | RGB to 31 bands | Working. 400–700 nm every 10 nm, estimated from RGB. |
| 2 | Inspect spectra | Working. Select wavelength and region, pin a comparison, read differences. |
| 3 | Photo detail | Working. Up to 800 × 600 spectra without upsampling input. Live single cubes use 200 × 150 spectra. |
| 4 | Save and reopen | Working. Selection, wavelength and pinned curve survive export. |
| 5 | Timing and biometrics | Implemented for local sessions. Both guides sampled at a target 4 Hz. Exactly two regional summaries at 0–30 and 570–600 s. Out-of-window, movement, glare, drift and missing samples stay identifiable. Manual full cube capture is separate. Physical synchronisation, Shen completion and phone performance remain unverified. |
| 6 | Train and test | Executed twice with identical outputs. Source hashes, split, per-band errors, model and browser parity tests recorded. Independent device data remain open. |
| 7 | Reference comparison | Implemented and fixture-tested for pre-registered regions. Dark/white correction, native wavelengths, bandwidths, timing correction, masks, per-band bias, angular error and opening-to-closing change. The browser presents compatible reports. Raw camera registration remains an acquisition task. |
| 8 | Reproducible review | Tested locally. Session clock, event matches, exclusions, selection and paired moment export. Reload the external comparison report separately. No server participant vault or research withdrawal service is active. |
| 9 | Training images | Obtained and verified 29 Minho cubes. 18 fit, 5 selection, 6 final test. Separate NIST test only. Neither Hyper-Skin nor Scyllarus supplied images. |
| 10 | Calibration | Virtual daylight and alternative illumination tested. Chart fitter and independent tile checks implemented. Physical calibration of each camera, lens and lighting combination remains open. |
| 11 | CSIRO research direction | Built independent 48-component weighted spectral libraries with colour alone and colour plus neighbourhood texture. Texture increased error under both lights. Keep this offline. |
| 12 | Voyage81 research direction | Built independent 12-representative local transformations projected through a virtual response. Small error difference versus the portable fit. Hardware response profiles and reuse rights remain separate questions. |
| 13 | Lab camera validation | Pending paired camera and reference sessions, checked alignment, independent repeats and coverage across skin tones, lighting and devices. |
| 14 | Added value beyond RGB | Comparison code and leakage tests ready. No blinded ratings or paired study cohort available. No incremental value established. |

Items 11 and 12 are controlled experiments inspired by the [CSIRO disclosure](https://patents.google.com/patent/AU2016343295B2/en#claims) and [Voyage81 disclosure](https://patents.google.com/patent/US12711664B2/en#claims). These experiments establish neither product equivalence nor legal clearance. Neither research variant supplies the deployed coefficients.

## Evidence for the model choice

Gomes, Andreia E., João M. M. Linhares and Sérgio M. C. Nascimento (2024). [University of Minho Hyperspectral Faces Database, UMINHO-HSFD](https://doi.org/10.6084/m9.figshare.c.7163569). The [authors’ usage terms](https://doi.org/10.6084/m9.figshare.25638546.v1) specify [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The individual file API licence field was empty. Adaptations include wavelength selection, rendering, filtering, sampling, fitting and evaluation. The [reflectance files](https://doi.org/10.6084/m9.figshare.25598670.v1) total 3,035,028,803 bytes. Only aggregate fitted coefficients reach the website. No identifiable training files are in Git.

Each image supplies 2,048 sampled locations after excluding invalid values and mask boundaries. All samples of one image stay together. File-level separation does not independently verify subject identity or generalisation across cameras. From 33 measured reflectance bands spanning 400–720 nm, use the first 31. Derive paired RGB from the same pixel with [CIE 1931 2° functions](https://cie.co.at/datatable/cie-1931-colour-matching-functions-2-degree-observer), [D65](https://cie.co.at/datatable/cie-standard-illuminant-d65), a normalised white and 8-bit sRGB round trip. This tests reconstruction from rendered colour. No independently captured RGB photographs entered this benchmark.

| Reflectance RMSE, lower is better | Six held-out images, D65 | Same locations, illuminant A | [NIST skin spectra](https://doi.org/10.18434/M38597), D65 |
|---|---:|---:|---:|
| Original smooth prior | 0.10123 | 0.10702 | 0.09899 |
| Fitted linear RGB | 0.02070 | 0.03116 | **0.01363** |
| **Minho polynomial, deployed** | **0.01960** | **0.03034** | 0.01584 |
| Colour library | 0.02446 | 0.03676 | 0.03601 |
| Colour and texture library | 0.02659 | 0.03796 | No spatial information |
| Local transformations | 0.01976 | 0.03070 | 0.01418 |

Selection used validation error among the two portable fits before test scoring. The 12,288 final pixel samples represent six images. The selected model’s mean spectral angle was 2.735° and individual image RMSE ranged from 0.01421 to 0.02882. On 16 shared wavelengths, linear RMSE was 0.02146 and polynomial RMSE was 0.02020. The smooth baseline assumes a different sensor, so its gap includes response mismatch. The linear fit beat the polynomial on 100 [independent NIST subject spectra](https://www.nist.gov/programs-projects/reflectance-measurements-human-skin). No training used NIST. Retain both baselines and test new devices before choosing a production model.

A generated 800 × 600 gradient in Node 24.24 on macOS arm64 gave median CPU elapsed times of 66 ms for the original and 133 ms for the fitted model across five warm runs. Both arrays held 59,520,000 bytes. Process peak memory was about 163 MiB for each. These figures exclude image decoding, browser drawing and file export. Target phone memory and thermal behaviour remain unmeasured.

## Other datasets assessed

| Resource | Fit and access decision |
|---|---|
| [Hyper-Skin](https://github.com/hyperspectral-skin/Hyper-Skin-2023) | High priority. 306 acquisitions, 51 people, derived RGB. Access requires a separate institutional request and terms. The repository code licence does not grant dataset access. No agreement signed. |
| [UWA Hyperspectral Face Database](https://research-repository.uwa.edu.au/en/datasets/uwa-hyperspectral-face-database/) | Candidate for external face testing after confirmation of spectral overlap, access and allowed use. |
| [International Skin Spectra Archive](https://www.nature.com/articles/s41597-025-04857-5) | 15,256 skin samples from 2,113 people. A stronger next test of colour coverage. Point spectra cannot validate spatial detail. |
| [Scyllarus Series A study](https://users.cecs.anu.edu.au/~arobkell/papers/acmmm15.pdf#page=5) | Reports 52 scenes. No verified copy of the original training library. |
| [Granada](https://www.ugr.es/~colorimg/UGR_hyperspectral_image_database.html) and [Harvard](https://vision.seas.harvard.edu/hyperspec/download.html) | Scene data for colour and illumination stress tests. Confirm registration and permitted reuse first. |
| [CAVE](https://www.cs.columbia.edu/CAVE/databases/multispectral/) and [ICVL](https://icvl.cs.bgu.ac.il/hyperspectral/) | Useful scene baselines. ICVL specifies CC BY-NC-ND 4.0. Keep out of the deployed fit. |
| [ARAD_1K](https://openaccess.thecvf.com/content/CVPR2022W/NTIRE/papers/Arad_NTIRE_2022_Spectral_Recovery_Challenge_and_Data_Set_CVPRW_2022_paper.pdf) and [hyperspectral illumination maps](https://zenodo.org/records/13384475) | General recovery and lighting stress tests. Check access and distribution terms individually. Neither provides a Crimson inflammation endpoint. |

## Decision for the first study

Use only approved, independently rated material. Freeze the endpoint, improvement threshold and participant/device splits before viewing results. For each of pallor, flushing and patchiness, compare the same opening samples with RGB colour, variation and texture alone against the same features plus the reconstructed spectrum. Include the same baseline information in both. Evaluate measured spectra separately. Report participant-level errors, uncertainty, gaps, repeatability and exclusions per device, skin tone and light. A useful predictive representation can improve a restricted model without adding independent optical information. Retain RGB if the gain fails to replicate.

Physical work remaining includes consent and withdrawal verification in the approved study environment, real phone and Shen tests with optics on and off, one camera track, no microphone, DeepAR continuity where used, timing drift and full shutdown on cancellation, failure and completion. Verify instrument response, calibration target measurements, dark and white captures, mask registration, repeated visits and blinded labels. No paid scan, external application, personal photo import or participant recruitment formed part of this update.

[Reproduction steps and field dictionary](https://github.com/universalmindpbc/u-n-i-v-e-r-s-a-l-m-i-n-d/blob/staging/research/crimson/reproduce.md)
