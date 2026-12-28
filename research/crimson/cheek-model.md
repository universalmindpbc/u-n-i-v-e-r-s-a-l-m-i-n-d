# Guided cheek estimates · 28 December 2026

Photos, single frames and full-frame views retain the Minho fit. New timed sessions use the combined Minho and ISSA fit in the two guides. The timeline uses the average linear RGB when both guides pass. Inspection uses the selected cheek. Opening and closing estimates use each side’s accepted colours separately. Saved sessions retain the original identifier during review and comparison. The display overlay never enters the fitting path.

## Evidence

All test colours here were rendered from spectra using virtual daylight and quantised sRGB. Each prediction estimates 31 visible bands at 10 nm intervals from 400 to 700 nm. No test in this table establishes performance on independent webcams, effects of music, changes in hormones, or a benefit over RGB for an outcome.

| Fit | ISSA by held-out source | Six Minho images revisited | NIST 100 revisited |
|---|---:|---:|---:|
| Minho | 0.015376 | 0.019603 | 0.015840 |
| ISSA polynomial | 0.007841 | 0.032193 | 0.020295 |
| Combined polynomial | 0.008545 | 0.022210 | 0.014955 |

ISSA scores average per-person root mean squared error within each of 11 withheld sources, then average sources equally. The other two columns use pooled RMSE within each test. The ISSA-only fit has the lowest error within ISSA. Combining the two sources gives a smaller penalty on the full faces and lower NIST error. The six faces and NIST measurements informed model selection. Reserve new independent pairs for validation.

## Reproduction

Run `python3 research/crimson/check_cheek_fit.py PATH_TO_PRIVATE_DATA` with NumPy, SciPy, colour-science and openpyxl. The private directory contains Minho files named as in minho-files.json under Minho, ISSA/ISSA_17_Jan_2025_Yan_Lu.xlsx and NIST/nist.txt. The script verifies input checksums, fits on 18 Minho cubes and 2,511 ISSA records with 2,096 subject keys and checks all coefficients and aggregate errors against the shipped version. No private file paths or source photographs are needed by the browser.

## Attribution

- Gomes, Linhares and Nascimento (2024), [UMINHO-HSFD](https://doi.org/10.6084/m9.figshare.c.7163569).
- Lu, Xiao, Pointer, He, Zhou, Nasseraldin et al. (2025), [ISSA v4](https://doi.org/10.6084/m9.figshare.28228571.v4).

Both datasets carry [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Adaptations include wavelength selection, virtual colour rendering, regional sampling, regression and aggregate scoring. Only fitted parameters are included in the site. UWA and Hyper-Skin contribute no training records to either deployed fit.
