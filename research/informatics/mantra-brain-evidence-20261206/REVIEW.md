# Mantra Learning: evidence and brain revision

The module now prioritises larger controlled studies and makes the authority of each result visible. Thirteen earlier selections were replaced. The 24 selected publications comprise 21 randomised trial reports and three reviews of randomised evidence. Individual trial samples range from 103 to 2,182; the Barnhofer card distinguishes the eligible primary analysis from all randomised participants.

Every card shows the sample, study design, blinding, exact masked role, comparator and direct methods source before the outcome chart. Fourteen trial reports have verified assessor or registered investigator masking. Blinded analysis and data entry remain separate design descriptions. No double-blind trial is claimed. Review populations overlap individual trials and are not additive.

The measured results include null and uncertain findings. Percentage changes use reported group means and are descriptive. Effect sizes, hazard ratios and confidence intervals retain their units. A range across multiple outcomes is labelled as a range, never as a confidence interval. The CSV contains the same 42 measurements and authority metadata as the module data.

The opening has one title, a brief introduction and a brain illustration. The scientific tutorial follows below it, with five buttons covering the default mode network, emotion and salience, alpha coordination, autonomic regulation and neurochemistry. The medial brain is schematic; deeper lateral structures are described in text. Hormone effects and passive masked-mantra efficacy remain hypotheses. The delivery explanation is 44 words including its link labels. Research uses category and measurement buttons, with no selects or simulated waveform.

## Verification

`tools/check-learning.py` verifies all four learning modules, source values, percentage calculations, design counts and JSON/CSV equivalence. `verify-export.py` checks the revised learning JSON and CSV inside both complete dataset exports. `verify-browser.mjs` covers four viewport widths, all 24 cards, all 42 outcomes, all six categories, all five brain panels, keyboard activation, three backgrounds and the learning navigation. Chromium launches with process-level audio disabled; every context is paused and closed. Native fullscreen is not invoked.

The staging HTTP check compares served content against committed source, verifies immutable export hashes, server-rendered content, canonical URLs and staging noindex, and compares two production routes with their pre-release hashes. GPT and OpenAI API code are unchanged.

No production deployment is authorised for this revision.
