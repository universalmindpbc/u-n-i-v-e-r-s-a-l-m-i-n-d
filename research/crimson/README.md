# Crimson Lab

[Current training results and 14-point checklist](training-and-validation-20261228.md) · [Reproduction guide](reproduce.md)

The Informatics route is /informatics/lab/. It opens at session 04:10, track 03:40, with a 100-listener illustrative cohort. A local recording or import replaces the example channels. The session library keeps the local and illustrative sources separate. The regular I AM login stays separate. The Lab is a research prototype. It has no account system, clinical interpretation, protected participant vault or published human experiment. Use a separate authorised research environment for human data.

## Review and capture

Select the session identifier to change listener or visit, import data or reopen the last session in memory. Select the clock for track or session time. An example marker at track 03:36 precedes track 03:40 by four seconds. The experiment starts 30 seconds before playback. The closing baseline begins at session 09:30. The recorder uses a monotonic browser clock. The media event map preserves actual playback anchors. Browser notification times include device and transport latency. External signals need a common time reference and a separate drift check before interpretation.

Connect devices offers silent rehearsal, local user-authorised music analysis, two guided RGB regions, Shen continuous heart rate and a Bluetooth strap. Apple Watch heart rate requires a companion broadcasting the standard Bluetooth Heart Rate Service, or a timed import. Each Bluetooth source uses a separate device and the recording clock. No microphone, frame archive or background upload. The selected camera is stopped on closing. An interruption on tab hide ends capture. Shen requests a short-lived single-measurement credential through the existing I AM broker and requires a compatible licence. Verify signal quality, scan accounting, ten-minute completion and device timing with the provider and hardware before study use. The Shen readout uses a rolling four-second estimate and is not instantaneous heart rate. Strap notifications can include RR intervals. ECG waveforms, Muse EEG and Immersion scores require timed imports. No clinical interpretation of Immersion outputs. The guides check clipping, frame changes and green-channel drift. Face alignment remains manual.

CSV signal import accepts a header followed by ascending seconds from session start and one numeric value in the displayed unit. Use separate files per signal. Example column names are time_s,eeg_uV. For measured or estimated HSI, provide a timestamp plus 31 relative band values in ascending order from 400 to 700 nm. Blank bands remain missing. Keep native research files and camera calibration separately. Import never provides consent or licence verification.

Select Hyperspectral analysis, then Capture RGB or Choose a photo. Photo cubes use a central 4∶3 crop up to 800 × 600. The app estimates one spectrum per crop pixel without enlarging smaller photos for inference. Smooth view changes display pixels only. Camera snapshots use a separate 400 × 300 preview and produce 200 × 150 spectra by averaging linear RGB over each 2 × 2 patch before the display overlay. Inspect and pin regions or save the cube separately. A cube may identify a face. A combined experiment can keep one timestamped cube in memory. The normal session export excludes it. Select View cube after capture to inspect it or save a separate copy.

The Shen loader runs inside its own local SDK page. Its script policy permits the vendor runtime to compile its bindings. The dashboard keeps the narrower WebAssembly policy. Use the standalone Lab for Shen if the embedded browser lacks isolation. The boot check uses generated video and intercepts the token request before it can reach the server. It never proves a licence or starts a billable measurement.

Right-click or double-click a time to open Universal One. On touch, select a time then tap Universal One. The preview includes a time and the selected visible values. With a local session or camera cube, sharing needs a separate opt-in. Only use authorised de-identified summaries and questions. The service receives no raw file, session ID or image. No OXTR assay is attached.

Photo exports above four million values use .crimson to avoid large decimal arrays. The first 1,024 bytes contain a zero-padded UTF-8 JSON header with schema crimson/photo-f32le-v1, dimensions, band centres, model, source and units. The payload is little-endian float32 in row, column, band order. At 800 × 600 this is 59,521,024 bytes. Open spectral cube accepts these files alongside the existing JSON format.

Hyperspectral analysis also offers a local file viewer. The viewer opens crimson/cube-v1 JSON containing width, height, wavelengths (ascending nm), source (measured, estimated or simulated), units (relative, counts or reflectance) and values (row-major pixels, bands contiguous). Display is a compact educational preview. Each frame uses its own visual range. Exported curves preserve values. The lens displays arbitrary native bands. The 31-band time series uses only overlapping reference bands. The browser does not infer out-of-range measurements.

The session JSON includes source-rate imported values, quality flags, annotations and music time anchors. The 1 Hz CSV is for review only. A simulation export records the generator version and session settings. Use the session library to regenerate the simulation. Keep participant exports in protected storage outside Git and the website. Reloading clears the in-memory library.

## Research tools

Run node --test research/crimson/check.mjs and python3 research/crimson/check_fit.py with NumPy. Playwright QA uses node research/crimson/qa.mjs locally and adds staging gpt for a live synthetic question. Use a separate headless process with --mute-audio and no hardware permissions. Scripts require Playwright via NODE_PATH or a local installation.

For local read-only MCP, launch node with the absolute path of research/crimson/mcp.mjs as the argument. The stdio tool crimson_simulation_window accepts trackSeconds, radiusSeconds, wavelengthNm and alignment. The defaults use a five-second half-window, 580 nm and a fixed playback time. Set trackSeconds to 220 for 03:40. The tool returns aggregate simulation statistics only. Remote MCP access to participants is outside this release.

## Optical models

The browser defaults to a polynomial fitted on Minho facial spectra. The smooth covariance prior remains available as a baseline. It returns one plausible spectrum from RGB. It does not reproduce a patented product. The optional offline polynomial ridge baseline uses paired training images and explicit independent test participants, acquisitions and camera profiles. It calculates held-out RMSE, per-band RMSE and mean spectral angle. It cannot determine tissue chemistry or gene expression. Compare against calibrated, synchronised independent measurements before using estimates in research.

Use python3 research/crimson/fit.py PRIVATE/manifest.json PRIVATE/model.json on permitted training files only. The manifest contains bands_nm (the 31 wavelengths above) and pairs. Each pair has subject, camera, acquisition, split (train or test), rgb, hsi and encoding (srgb or linear-rgb). Paths are relative to the manifest. Supply aligned .npy, .npz or .mat arrays, channels last unless rgb_axis and hsi_axis are provided. Optional rgb_key and hsi_key name arrays. Supply rgb_scale and hsi_scale for non-normalised input, plus an optional mask file. MATLAB uses SciPy or h5py depending on version. Select the visible subset explicitly and verify the camera profile and orientation. Load a model in Hyperspectral analysis under How the lens works. The default live recorder uses the smooth prior. The training test generates all samples locally. No Hyper-Skin files, learned weights or licence are distributed.

## References

- [Hyper-Skin data access](https://hyper-skin-2023.github.io/)
- [SpectralSeq study](https://pubmed.ncbi.nlm.nih.gov/40628527/) and [earlier HyperSeq record](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE254034)
- [Shen configuration](https://developer.shen.ai/getting-started/configuration)
- [Bluetooth Heart Rate Service](https://www.bluetooth.com/wp-content/uploads/Files/Specification/HTML/HRS_v1.0/out/en/index-en.html)

The roadmap describes intended collaboration. It makes no claim of partnership, assay validation, biological causation or facial detection of gene expression.

## Music at the cursor

Timeline shows the M9 P24 Alpha sequence at all 24 positions, the Beta doubling cycle and the six Gamma nodes in clockwise order. The filled Beta value applies to the interval starting at the preceding Gamma node. A ring marks that node between visits. The beat picker uses the playback map and disables missing beats. Expanded retains the note contour and a time-based view of the sequence. The independent 64-beat grid never resets the 24-position clock.

The music worker compares eight quarter-second slices in each two-second frame. It reports candidate major and minor triads, sequential or simultaneous texture and the fraction of available pitch estimates outside the triad. A major chord followed by a root a fourth higher is a candidate harmonic arrival. Neither cue measures an emotional state. The overview uses a centred cosine window with radius 15, 8 or 5 seconds for spans of at least 300, 120 or 60 seconds respectively. Each trace is scaled to its visible maximum. Missing frames break the line. Inspect the current frame in Music Atlas for the raw cues, recent chord counts and an equal-tempered ascending root ratio for successive distinct major chords. The example uses a silent exercise independent of listener markers. No benchmark on complex recordings is implied.
