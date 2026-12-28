# Crimson Lab | Reproduction and fields

Use the repository root. Set PRIVATE to a new private directory outside the project. Keep all face data and exports out of Git, public directories and temporary shared folders. The published sources require about 3.04 GB plus scratch space. Tested with Python, NumPy 2.3.5, SciPy 1.15.3, colour-science 0.4.7, h5py 3.13.0, curl and Node 24.24.0. The public model requires no Python runtime on the site.

## Public benchmark

The fetch command is opt-in. It checks file size and the publisher's MD5 for each Minho file, plus a fixed SHA-256 for the NIST text. It stops on mismatches. The browser coefficients and test report are committed separately from the public inputs.

```sh
: "${PRIVATE:?Set PRIVATE to your private data folder}"
python3 research/crimson/fetch_minho.py "$PRIVATE/public"
python3 research/crimson/train_minho.py "$PRIVATE/public" "$PRIVATE/public/nist.txt" "$PRIVATE/run"
cmp "$PRIVATE/run/minho.js" Informatics/lab/minho.js
cmp "$PRIVATE/run/minho-report.json" research/crimson/minho-report.json
cmp "$PRIVATE/run/parity.json" research/crimson/minho-parity.json
node --test research/crimson/check.mjs
node --expose-gc research/crimson/bench.mjs prior
node --expose-gc research/crimson/bench.mjs
python3 research/crimson/check_fit.py
```

The file list is minho-files.json. The split seed is 20261228. Pixel sampling uses the file ID. Training uses 18 files, 5 validation and 6 test. Compare with tolerance when changing hardware or numerical libraries. The ten feature columns are 1, R, G, B, R², G², B², RG, GB and BR in linear RGB. No device claim follows from the D65 assumption.

## Calibration and held-out reference comparison

Generate small known-answer templates first. All observations in this example are artificial. Keep fixtures separate from research observations. Use a new folder for each run. Files are never silently replaced by the reference tool.

```sh
: "${PRIVATE:?Set PRIVATE to your private data folder}"
D="$PRIVATE/fixture"
python3 research/crimson/check_study.py "$D"
python3 research/crimson/reference.py "$D/chart.json" "$D/model.json"
python3 research/crimson/reference.py "$D/reference.json" "$D/comparison.json" --model "$D/model.json" --session "$D/session.json"
python3 research/crimson/outcomes.py "$D/study.json"
```

- **Session.** Export a local camera session. The optical.sessionId is a random per-session identifier. Use the same session_id in the independent reference. The profile identifies assumed linearisation. Device, lens and lighting must be recorded separately at acquisition. Lab metadata is supplied by the operator. The file cannot authenticate the equipment.
- **Regions.** The preview is 400 × 300 mirrored. Left and right describe the participant. Each box stores x, y, width, height in preview pixels. Each row contains time t in seconds, per-side mean linear RGB, horizontal intensity variation, clipped fraction, frame change and any rejection reason. A 20% clipping threshold and mean frame difference of 0.09 are exploratory gates. Both are dimensionless. A green-channel drift over 0.08 or fewer than 60 usable samples invalidate a completed 30-second summary. No face segmentation or tracking is inferred from the guides.
- **Timing.** Capture records elapsed seconds, observed samples, missed 4 Hz slots, average rate and the 95th percentile of the two-patch extraction time in milliseconds. The event match limit is 260 ms. Check actual clock drift separately. Pulse arrival times and vendor rolling estimates are different from physiological onset.
- **Chart.** Supply a traceable profile, device, lens, light, instrument, calibration_id, ascending wavelengths_nm and positive fwhm_nm vectors, linear-rgb values between zero and one, and a list of fit and test targets with distinct identifiers. The minimum 10 fit plus one test is a software guard only. Use independently measured targets spanning the operating range. A camera-specific linear regression and held-out errors are saved. Use Load local RGB31 model for that profile only.
- **Reference.** Align masks and camera geometry before import. Use reflectance or counts. Counts require dark, white and white_reflectance vectors. The calculation is (sample − dark) × tile reflectance / (white − dark). Null means unavailable. Interpolation requires both valid neighbours at most 10 nm apart. Bandwidths are checked for agreement and retained in the calibration. No correction for different spectral response functions is inferred.
- **Pairs.** Supply independent sample_ids and samples with side, sensor_sec, registration_px, valid_fraction and native values. Add offset_sec to sensor time to reach session seconds. Predefine limits. Use marker measurements to estimate clock offset. The report gives accepted and excluded pairs, per-band errors, observed counts, missing bands, angular error and changes from opening to closing where available. Positive error means estimate above measurement. Review sample counts before interpreting changes. Load the matching session, then Inspect moment → Laboratory comparison → Open comparison report. The browser checks the session, model, grid, time and sampled RGB prediction. Reports are excluded from regular exports. Keep the original report for repeat review.
- **Study.** Supply one blinded numerical endpoint per analysis and documented consent. Each row has a coded participant, acquisition, split, opening window and baseline features. Optional blocks are measured HSI and additional approved features. D and E share the RGB features. E adds 31 reconstructed bands per cheek. For real local exports, set session_file relative to the private study manifest and acquisition to optical.sessionId. This derives both feature sets from the same opening rows and drops inadequate windows. Precomputed inputs require independent provenance checks. Never put later summaries or ratings into the predictors.
- **Interpretation.** A uses baseline features. B adds measured spectra. C adds other authorised inputs to B. Each pair uses common eligible observations and matches effective ridge degrees of freedom. Training sets define all scaling. Participant and acquisition overlap halt evaluation. Use holdout to add device and light where feasible. Positive MAE reduction favours the first model in the pair. Intervals resample test participants 2,000 times conditional on a fixed fit. These are exploratory comparisons. Prespecify a minimum_gain, endpoint, sample size and independent replication. Report results by subgroup only when appropriate and adequately supported.
