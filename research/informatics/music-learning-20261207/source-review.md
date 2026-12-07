# Music Learning source review — 7 December 2026

The module interprets the supplied screenshots and page 2 of the private Boydell briefing. The private PDF and its page image are not published. The diagram is an authored SVG with 12 vertices, 30 edges and degree five, matching the supplied planar icosahedral reference. Its edges remain explicitly conceptual.

The seven candidate hubs each have a proposed connection, a research foundation, a testable question and source footnotes. DOCK2 is retained from the existing PTSD evidence register; DOC2B is a different gene. NMDA is represented as a receptor family encoded by GRIN genes. OXTR position does not imply measured network centrality.

TELiS is UCLA’s Transcription Element Listening System. The original Cole et al. method (doi:10.1093/bioinformatics/bti038) supports promoter motif enrichment and reverse inference of regulatory activity. It does not measure occupancy, accessibility or methylation. The page presents an analysis proposal, with no participant data or completed TELiS run.

## Selection and scientific checks

Thirteen teaching studies cover larger clinical trials, evidence synthesis, reward pharmacology, peripheral hormones, blood transcriptomics and a rat NMDA-protein study. This is a curated selection, not an exhaustive systematic review. All have source links, sample descriptions and masking notes; qualitative results remain qualitative where numerical estimates are not verified. The 25 references cover every hub and the cultural/conceptual sources.

- Hole 2015: 73 trials; separate standardised outcomes, confidence intervals and contributing trial counts. No pooled percentage or manufactured total sample.
- Chlan 2013: 373 randomised, 241 with repeat anxiety assessments. Adjusted model estimate −19.5 mm (95% CI −32.2 to −6.8); the headphones comparison remains distinct.
- Nowak 2020: 385 analysed of 400 recruited; medians 4.0 vs 5.3 mg morphine equivalents. Methods explicitly mask patients, care staff and data collectors. Music plus spoken suggestions remain a combined intervention.
- Ferreri 2019: 27 analysed, 16 in the chills analysis; Figure 1 changes describe time experiencing chills, not dopamine concentration. Drug masking does not imply unawareness of hearing music. Risperidone is not DRD2-specific.
- Särkämö 2008: 60 randomised, 54 completed six months. The original full text identifies masked neuropsychological assessors.
- Nilsson 2009: 40 participants; baseline oxytocin imbalance and no significant post-intervention group difference are retained.
- Ooishi 2017: 26 men, different salivary responses to slow and fast music, no OXTR transcription assay.
- Kanduri 2015: 48 music listeners, 15 of whom also attended control. Do not count 63 independent participants; sampled tissue is blood.
- Bittman 2005: 32 participants, 45 RNA markers. The 19 / 6 / 0 comparison counts markers meeting the exploratory reversal criterion, not patients recovered.
- Koelsch 2016: 143 participants. Full-text methods describe masked experimenters and withheld group labels; audible stimuli differ. Kept in a separate reported-double-blind filter. IL-6 interaction p = 0.725; cortisol interaction p = 0.011 is above the stated p < 0.005 multiplicity threshold.
- Conrad 2007: ten critically ill patients; IL-6 protein, not IL6 transcription.
- Xu 2009: developmental rat auditory cortex and NR2B protein. Group size not verified from the abstract, so no number is invented.
- Kakar 2023: 94 in primary analysis; a contrasting null anxiety result.

Original source URLs and exact rendered findings are in `Informatics/library-data/learning/music.json`. The existing DOCK2 register supplies the mixed-replication context and primary-study pointers.

## Educational personalisation

The radar domain names, ordering and palette follow the existing I AM source. Profiles are illustrative, with no personal assessment or GPT request. The framework retains Monomyth, Memory, Mindfulness × Dadirri, Mental Health and Maslow, with an Exterioring explanation. Dadirri links to the Miriam Rose Foundation. The six-input care flow retains trauma-informed selection, optional heart rate and the development status of further matching. Current sound delivery is described as isochronic pulses.

## Verification

Source and CSV checks: `tools/check-music-learning.py`; existing Learning regression: `tools/check-learning.py`.
Browser checks: `tools/check-music-learning-browser.mjs`, candidate and staging reports. Chromium is separate, headless and launched with process-level `--mute-audio`, verified from spawn arguments before navigation. No native fullscreen, microphone use or audible output. Automated media elements are paused and contexts closed in cleanup.
Complete exports: `verify-export.py` compares new module records against both complete JSON and typed CSV exports.

Production is outside this release. The permanent Panthur staging method and GitHub staging record remain the release path.
