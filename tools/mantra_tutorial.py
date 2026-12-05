"""Compact, source-linked anatomy of mantra and related meditation practices."""
from html import escape

PATHWAYS = [
    dict(id='brain', label='Brain networks', tag='Research · Silent repetition', title='The default mode network.',
         text='Silently repeating a word reduced activity in the default mode network in 23 non-meditators. This network supports self-referential thought and mind-wandering: a plausible route to less mental chatter. Responses vary across meditation practices.',
         sources=[('Berkovich-Ohana et al. · 2015 · fMRI', 'https://pubmed.ncbi.nlm.nih.gov/26221571/')]),
    dict(id='alpha', label='Brain waves', tag='Research · Transcendental Meditation', title='Coordinated alpha activity.',
         text='A 10-week study in 38 adults found higher frontal alpha power and greater alpha coherence during TM than during eyes-closed rest. EEG coherence measures coordination between brain regions. This electrical pattern is distinct from the fMRI measure of default mode activity.',
         sources=[('Travis et al. · 2010 · EEG', 'https://pubmed.ncbi.nlm.nih.gov/19862565/')]),
    dict(id='autonomic', label='Breath & heart', tag='Research · Spoken mantra', title='Autonomic regulation.',
         text='Rhythmic recitation slowed breathing to about six breaths per minute in 23 adults, aligning breathing, heart-rate and blood-pressure rhythms. Baroreflex sensitivity—the reflex that stabilises blood pressure—increased relative to free talking.',
         sources=[('Bernardi et al. · 2001 · Cardiovascular recordings', 'https://www.bmj.com/content/323/7327/1446')]),
    dict(id='cells', label='Genes & cells', tag='Research · Mindfulness', title='Inflammatory gene activity.',
         text='Eight weeks of mindfulness-based stress reduction reduced NF-κB-related inflammatory gene expression in blood cells in a trial of 40 older adults. Circulating IL-6 did not significantly change. The finding concerns gene activity, rather than a change to DNA sequence.',
         sources=[('Creswell et al. · 2012 · Blood-cell RNA', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3635809/')]),
    dict(id='hormones', label='Neurochemistry', tag='Hypothesis · Serotonin & oxytocin', title='A proposed chemical connection.',
         text='Our hypothesis: changes in self-referential processing may interact with serotonin and oxytocin signalling. Receptor-imaging and intranasal-oxytocin experiments provide biological context; they do not establish that mantra raises either chemical.',
         sources=[('Serotonin receptors · Hahn et al., 2012', 'https://pubmed.ncbi.nlm.nih.gov/22308408/'), ('Administered oxytocin · Wu et al., 2023', 'https://pubmed.ncbi.nlm.nih.gov/36005833/')]),
]


def body_art(prefix='physiology'):
    return f'''<svg class="mantra-anatomy" viewBox="0 0 440 430" role="img" aria-labelledby="{prefix}-title {prefix}-description">
<title id="{prefix}-title">Mantra, meditation and the body</title>
<desc id="{prefix}-description">Schematic human body marking brain networks and alpha activity, breathing and cardiovascular regulation, and blood-cell gene activity. A dashed neurochemical connection marks a hypothesis. This is a map of research areas, not a proven causal chain.</desc>
<defs><linearGradient id="{prefix}-wash" x1="0" y1="0" x2="1" y2="1"><stop stop-color="currentColor" stop-opacity=".11"/><stop offset="1" stop-color="currentColor" stop-opacity=".02"/></linearGradient></defs>
<ellipse class="anatomy-halo" cx="222" cy="196" rx="132" ry="174"/>
<path class="anatomy-body" fill="url(#{prefix}-wash)" d="M200 109c-25-13-36-43-27-68 7-22 27-34 48-33 29 0 48 23 47 49 0 24-12 43-29 53l1 22c9 12 37 16 46 34 11 23 21 83 32 123 4 16-12 22-18 7l-29-86-2 74 20 121c3 17-17 23-22 5l-33-111h-18l-31 112c-5 18-25 11-22-5l18-122-2-73-28 84c-5 16-23 11-19-5l27-121c6-24 33-27 43-38z"/>
<g class="anatomy-region" data-region="brain alpha">
<path class="anatomy-brain" d="M218 25c-11-11-30-2-31 10-12 3-14 20-6 27-6 14 5 26 18 24 6 9 17 6 21 0 8 8 21 4 24-5 14-2 18-18 10-27 4-13-6-23-17-22-4-9-13-12-19-7z"/>
<path class="brain-fold" d="M218 25v61m-19-48c13 0 16 10 9 16m-27 8c17-9 29-2 26 12m31-40c-11 3-15 11-10 20m16 27c-13-1-17-11-12-20"/>
<path class="network-links" d="m199 43 34 26-34 5 34-36"/><g class="network-nodes"><circle cx="199" cy="43" r="4"/><circle cx="233" cy="69" r="4"/><circle cx="199" cy="74" r="4"/><circle cx="233" cy="38" r="4"/></g>
<path class="anatomy-guide" d="M184 51h-43l-19-14H24"/><text x="24" y="27">Brain networks</text>
<path class="anatomy-guide" d="M254 57h28l18-20h116"/><text x="302" y="27">Alpha activity</text>
</g>
<g class="anatomy-region" data-region="autonomic">
<path class="autonomic-nerve" d="M225 96v45c-5 15-16 26-15 43m15-43c7 14 15 26 14 45m-14-45v102"/>
<path class="anatomy-lung" d="M211 157c-13-10-31 24-32 50-2 24 21 23 32 9zm23 0c13-10 30 24 31 50 2 23-20 24-31 9z"/>
<path class="lung-airway" d="M223 145v35m0-8-19 20m19-20 20 20"/>
<path class="anatomy-heart" d="M228 191c-5-12-20-10-21 1-1 11 14 28 24 34 13-11 23-30 15-38-6-5-14-4-18 3z"/>
<path class="anatomy-guide" d="M188 179h-49l-17-17H24"/><text x="24" y="151">Breathing</text>
<path class="anatomy-guide" d="M249 207h34l17-18h116"/><text x="302" y="178">Heart &amp; vessels</text>
</g>
<g class="anatomy-region" data-region="cells"><path class="anatomy-guide" d="M246 257h38l30 35"/>
<circle class="anatomy-cell" cx="343" cy="318" r="42"/><circle class="cell-nucleus" cx="343" cy="318" r="16"/>
<path class="cell-dna" d="M336 307c20 7-6 15 13 22m-1-22c-20 7 6 15-13 22m0-19h13m-10 7h6m-9 9h13"/>
<circle class="cell-organelle" cx="320" cy="302" r="5"/><circle class="cell-organelle" cx="364" cy="333" r="6"/>
<text x="293" y="382">Immune cells</text><text class="anatomy-small" x="293" y="399">Gene expression</text></g>
<g class="anatomy-region hypothesis-region" data-region="hormones"><path d="M215 97c-69 7-85 53-83 94s-17 49-36 68"/>
<circle cx="82" cy="275" r="25"/><path d="m73 269 8-5 9 6-1 11-9 5-8-6z"/>
<text x="24" y="322">Neurochemistry</text><text class="anatomy-small" x="24" y="340">Hypothesis</text></g>
</svg>'''


def physiology(arrow):
    buttons = ''.join(f'<button type="button" data-physiology="{p["id"]}" aria-pressed="{str(i == 0).lower()}" aria-controls="physiology-{p["id"]}">{escape(p["label"])}{"<small>Hypothesis</small>" if p["id"] == "hormones" else ""}</button>' for i, p in enumerate(PATHWAYS))
    panels = []
    for i, p in enumerate(PATHWAYS):
        links = ' · '.join(f'<a href="{url}" target="_blank" rel="noopener noreferrer">{escape(label)} {arrow}</a>' for label, url in p['sources'])
        panels.append(f'<article id="physiology-{p["id"]}" class="physiology-panel" {"hidden" if i else ""}><p class="evidence-tag {"hypothesis-tag" if p["id"] == "hormones" else ""}">{escape(p["tag"])}</p><h3>{p["title"]}</h3><p>{p["text"]}</p><div class="physiology-sources">{links}</div></article>')
    return f'''<div id="delivery" class="physiology-explorer" data-active-pathway="brain"><p class="eyebrow">Learning / Human physiology</p><figure class="physiology-figure">{body_art()}<figcaption>Research in practised meditation · Dashed connection = hypothesis</figcaption></figure><div class="physiology-buttons" role="group" aria-label="Explore body systems">{buttons}</div><div class="physiology-reading" aria-live="polite" aria-atomic="true">{''.join(panels)}</div></div>'''


def passive_hypothesis(arrow, masked_link):
    return f'''<div class="passive-hypothesis"><p class="eyebrow">Sub-audible delivery / Our hypothesis</p><p><a href="https://pubmed.ncbi.nlm.nih.gov/16102064/" target="_blank" rel="noopener noreferrer">Masked speech can influence word recognition without conscious identification.</a> We propose that mantra within music may support meditative regulation through auditory processing. Whether passive listening engages these brain–body pathways or improves wellbeing remains untested for this delivery.</p><a class="text-link" href="{masked_link}">Explore masked-language research {arrow}</a></div>'''
