"""Build Learning 003 with the shared Learning study-card structure."""
import csv
import html
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'Informatics/library-data/learning'
OUT = ROOT / 'Informatics/research/learning'
E = lambda value: html.escape(str(value), quote=True)


def vision_art(prefix):
    # Reuse the actual Vision Atlas artwork; retain its proportions and colours.
    source = (ROOT / 'Informatics/index.html').read_text()
    svg = re.search(r'<svg class="vision-art".*?</svg>', source, re.S).group()
    return svg.replace('vision-art-title', prefix + '-title').replace('vision-art-desc', prefix + '-desc')


def chart(metric):
    values = metric['values']
    maximum = 100 if metric['unit'] == '%' else max(v['value'] for v in values) * 1.08
    rows = ''.join(
        f'<div class="bar-row"><div><span>{E(v["label"])}</span><strong>{v["value"]:g} <small>{E(metric["unit"])}</small></strong></div>'
        f'<div class="bar-track"><span style="width:{v["value"] / maximum * 100:.3f}%"></span></div></div>'
        for v in values)
    label = metric['label'] + ': ' + '; '.join(f'{v["label"]} {v["value"]:g} {metric["unit"]}' for v in values)
    return f'<div class="chart-headline">{E(metric["headline"])}</div><p class="chart-caption">{E(metric["caption"])}</p><div class="bars" role="img" aria-label="{E(label)}">{rows}</div><p class="statistic">{E(metric["test"])}</p><p class="chart-note">{E(metric["note"])}</p>'


def build(shell, arrow, wave):
    data = json.loads((DATA / 'emdr.json').read_text())
    sources = data['sources']
    link = lambda key, label: f'<a href="{E(sources[key])}" target="_blank" rel="noopener noreferrer">{label}</a>'
    chevron = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>'
    cards = []
    for study in data['studies']:
        metrics = study['metrics']
        options = ''.join(f'<option value="{i}">{E(m["label"])}</option>' for i, m in enumerate(metrics))
        controls = f'<div class="chart-controls"><label>Measure<select data-emdr-metric aria-label="Measure for {E(study["short"])}">{options}</select></label></div>' if len(metrics) > 1 else f'<div class="chart-controls single-measure">{E(metrics[0]["label"])}</div>'
        repository = f' · <a href="/informatics/research/?collection=all&amp;record={E(study["id"])}">Repository record</a>' if study['id'] != 'emdr-lee-cuijpers-2013' else ''
        cards.append(f'''<article class="study-card" id="study-{study['id']}" data-study="{study['id']}">
<div class="study-story"><p class="eyebrow">{E(study['short'])} <span>/ {E(study['type'])}</span></p><h3>{E(study['headline'])}</h3><p>{E(study['explanation'])}</p><div class="study-meta"><span>{E(study['population'])}</span><span>{E(study['duration'])}</span></div></div>
<div class="study-chart">{controls}<div class="chart-output" aria-live="polite" aria-atomic="true">{chart(metrics[0])}</div></div>
<details class="study-detail"><summary>Study details &amp; original publication {chevron}</summary><div class="detail-content"><p>{E(study['methods'])}</p><p class="source-status">Chart source: {E(metrics[0]['sourceLocation'])}. Percentages of score change are calculated from the published means.</p><p class="publication-title">{E(study['title'])}</p><p><a href="{E(study['sourceURL'])}" target="_blank" rel="noopener noreferrer">Read the original publication {arrow}</a>{repository}</p></div></details></article>''')
    pathways = ''.join(f'<article class="pathway-card" id="path-{p["id"]}"><span class="path-number">{p["number"]}</span><p class="eyebrow">{E(p["label"])}</p><h3>{E(p["title"])}</h3><p>{E(p["text"])}</p></article>' for p in data['pathways'])
    phases = ''.join(f'<li><strong>{E(p["title"])}</strong><span>{E(p["text"])}</span></li>' for p in data['phases'])
    pause = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="pause-symbol" d="M8 5v14M16 5v14"/><path class="play-symbol" d="m8 5 11 7-11 7Z"/></svg>'
    body = f'''<main id="main" class="emdr-module">
<section class="hero module-hero"><div class="hero-copy"><p class="eyebrow">Universal Learning · 003</p><h1>EMDR.</h1><h2>Movement. Memory. Recovery.</h2><p class="hero-intro">Eye Movement Desensitisation and Reprocessing helps people process distressing memories. A clinician combines focused attention with eye movements or other bilateral stimulation, helping the memory feel less overwhelming.</p><a class="primary-link" href="#publications">Explore the results {arrow}</a></div>
<div class="hero-visual"><div class="vision-player" data-motion="hexagonal" data-playing="false"><div class="vision-topline"><span>VISION ATLAS</span><button id="vision-pause" type="button" aria-label="Pause visual animation" aria-pressed="false">{pause}</button></div><div class="vision-stage"><div class="hexagonal-art">{vision_art('learning-hex')}</div><svg class="linear-art" viewBox="0 0 720 660" role="img" aria-label="An illustrative target shifting between left and right fixation points"><path d="M120 330H600" stroke="#84939f" stroke-width="1.2"/><circle cx="120" cy="330" r="6" fill="none" stroke="#62d998" opacity=".5"/><circle cx="600" cy="330" r="6" fill="none" stroke="#62d998" opacity=".5"/><circle class="linear-target" cx="120" cy="330" r="8" fill="#62d998"/></svg></div><div class="motion-tabs" role="group" aria-label="Visual movement"><button data-motion-mode="hexagonal" aria-pressed="true">Hexagonal</button><button data-motion-mode="bilateral" aria-pressed="false">Bilateral</button><button data-motion-mode="pursuit" aria-pressed="false">Smooth pursuit</button></div><p id="motion-caption">Universal Mind’s six-direction visual hypothesis, using the Vision Atlas geometry.</p></div></div>
<div class="hero-facts"><div><strong>8</strong><span>selected research analyses</span></div><div><strong>4</strong><span>Universal Mind pathways</span></div><div><strong>93</strong><span>records in the research collection</span></div></div></section>
<nav class="section-nav" aria-label="Module sections"><a href="#trust">Clinical trust</a><a href="#publications">8 research analyses</a><a href="#pathways">4 pathways</a><a href="#molecular">Molecular research</a></nav>
<section id="trust" class="section trust-section"><div class="section-intro"><p class="eyebrow">Learning / Clinical trust</p><h2>Recommended around the world.</h2><p>EMDR appears in leading PTSD treatment guidance, including military, veteran and humanitarian care.</p></div>
<div class="trust-grid"><article class="trust-card">{link('va','<img src="/informatics/research/learning/emdr/assets/va.png" alt="U.S. Department of Veterans Affairs" width="150" height="54"><h3>VA / DoD</h3>')}<p>Strong recommendation for individual, trauma-focused EMDR.</p></article><article class="trust-card">{link('who','<span class="trust-name">WHO</span><h3>World Health Organization</h3>')}<p>Recommended for adult PTSD.</p><small>Conditional recommendation · moderate evidence</small></article><article class="trust-card">{link('australia','<span class="trust-name">PHOENIX<br>AUSTRALIA</span><h3>Australian guidelines</h3>')}<p>Strong recommendation for adults with PTSD.</p></article><article class="trust-card">{link('open-arms','<img src="/informatics/research/learning/emdr/assets/open-arms.png" alt="Open Arms Veterans and Families Counselling" width="150" height="54"><h3>Open Arms</h3>')}<p>Includes EMDR among effective PTSD therapies for veterans.</p></article><article class="trust-card">{link('unhcr','<span class="trust-name">UNHCR</span><h3>UN Refugee Agency</h3>')}<p>Includes EMDR in guidance on refugee mental health care.</p></article></div>
<p class="trust-context">These recommendations concern clinical EMDR; Universal Mind’s combined digital experience is being researched separately.</p>
<blockquote class="emdr-quote"><p>“{E(data['quote']['text'])}.”</p><cite>Rolf Carrière · former UNICEF official · {link('quote-context','personal perspective, cited in Dwyer &amp; Hunter (2019)')}</cite></blockquote>
<details class="process-detail"><summary>How eye movements and the eight phases fit together {chevron}</summary><div class="detail-content"><p>A saccade is a rapid shift between fixation points; smooth pursuit follows a moving target. A therapist can use a hand, light bar or digital target, while alternating taps provide a tactile option. During EMDR, attention to a memory and the present moment can help reduce its emotional charge.</p><p>Universal Mind explores six-direction geometry as a nature-inspired visual design. {link('eyes','Eye movement science')} · <a href="/informatics/vision/">Explore the Vision Atlas</a></p><ol class="phase-list">{phases}</ol><p>{link('phases','Read about the eight phases of EMDR')}</p></div></details></section>
<section id="publications" class="section publication-section"><div class="section-intro"><p class="eyebrow">Learning / Research analysis</p><h2>Research.<br>Measured impact.</h2><p>Eight selected analyses from clinical trials, group programmes and eye-movement research. Explore the measurements, compare outcomes and open each original paper.</p></div><div class="study-grid">{''.join(cards)}</div>
<details class="results-method"><summary>Reading the charts &amp; exploring the full research {chevron}</summary><div class="detail-content"><p>Score changes compare published group means. Diagnostic percentages count people at the stated assessment; they are different from percentage changes in scores. Cohen’s d measures a standardised effect. These studies examine different populations and protocols, so their numbers are not a ranking or a universal success rate.</p><p>Each card identifies its design, sample, comparison and source. This selection highlights positive findings; the full repository retains the wider evidence and appraisals.</p><p><a href="/informatics/library-data/learning/emdr-outcomes.csv">Chart data · CSV</a> · <a href="/informatics/library-data/learning/emdr.json">Module data · JSON</a> · <a href="/informatics/research/?collection=vision&amp;chapter=1">All 93 research records {arrow}</a></p></div></details></section>
<section id="pathways" class="section pathways-section"><div class="section-intro"><p class="eyebrow">Universal Mind / Four pathways</p><h2>Support that meets you<br>where you are.</h2><p>A free resource for the in-between days, within electronic music culture. Universal Mind supports EMDR therapists and connects people to their care.</p></div><div class="pathway-grid">{pathways}</div><div class="care-links"><p>Our intention is never to replace EMDR therapists. Clinical trauma processing is guided by a qualified clinician; the combined reset experience is experimental.</p><div>{link('australian-directory','Find an Australian EMDR clinician')} {arrow} {link('international-directory','Find an international EMDR clinician')} {arrow}</div></div></section>
<section id="molecular" class="section molecular-section"><div><p class="eyebrow">Universal Mind / Pioneering molecular research</p><h2>From experience<br>to gene networks.</h2><p>We are developing a novel programme to explore molecular responses across EMDR and visual experiences, including visual stimulus alone.</p><p class="fineprint">Proposed research · clinical, physiological and gene-expression measures studied together.</p></div><div class="gene-families"><article><span>Learning &amp; memory</span><strong>NMDA / GRIN</strong></article><article><span>Mood &amp; connection</span><strong>OXTR · CD38 · SLC6A4 · DRD2</strong></article><article><span>Stress response</span><strong>NR3C1</strong></article><article><span>Inflammation &amp; immunity</span><strong>IL6 · DOCK2</strong></article><details><summary>Explore the research question {chevron}</summary><p>Does visual stimulation, alone or with isochronic music and subaudible mantra, relate to coordinated changes in these gene families? NMDA receptors relate to learning and memory; SLC6A4 is the serotonin transporter, CD38 is an enzyme, and OXTR and DRD2 encode receptors. Blood gene expression and brain receptor function are distinct measurements. No molecular outcomes from Universal Mind are reported here.</p><a href="/informatics/research/?collection=vision&amp;chapter=1#topic-rna">Explore molecular studies {arrow}</a></details></div></section>
</main>'''
    page = shell('EMDR · Movement, memory & care', '/informatics/research/learning/emdr/', body, 'EMDR research results in eight interactive analyses, international clinical recommendations and four Universal Mind pathways.')
    assets = '<link rel="stylesheet" href="/informatics/research/learning/emdr/emdr.css?v=20261206-results"><script defer src="/informatics/research/learning/emdr/emdr.js?v=20261206-results"></script>'
    page = page.replace('</head>', assets + '</head>').replace('collection=sound&amp;chapter=1#topic-ii', 'collection=vision&amp;chapter=1').replace('Source review · 5 December 2026', 'Source review · 6 December 2026')
    page = page.replace('</body>', '<script type="application/json" id="emdr-data">' + json.dumps({'studies': data['studies']}, ensure_ascii=False).replace('<', '\\u003c') + '</script></body>')
    (OUT / 'emdr/index.html').write_text(page)
    with (DATA / 'emdr-outcomes.csv').open('w', newline='') as f:
        writer = csv.writer(f)
        writer.writerow(['record_id', 'measure', 'comparison_type', 'group', 'value', 'unit', 'statistical_test', 'interpretation', 'source_location', 'source_url'])
        for s in data['studies']:
            for m in s['metrics']:
                for v in m['values']:
                    writer.writerow([s['id'], m['label'], m['mode'], v['label'], v['value'], m['unit'], m['test'], m['note'], m['sourceLocation'], m['sourceURL']])
    library = OUT / 'index.html'
    text = re.sub(r'<article><span>003 / In planning</span>.*?</article>', '', library.read_text())
    card = f'<section class="section library-section emdr-library-section"><div class="library-section-heading"><h2>Vision.</h2><p>Movement, memory &amp; connection to care.</p></div><a class="module-card emdr-library-card" href="/informatics/research/learning/emdr/"><div class="module-art">{vision_art("library-hex")}<span class="module-number">EMDR.</span><span class="module-tag">Learning / 003</span></div><div class="module-card-copy"><div><h3>Movement, memory &amp; care.</h3><p>8 research analyses · Clinical trust · 4 pathways</p></div><span class="module-cta">Explore {arrow}</span></div></a></section>'
    text = text.replace('<section class="section future-section">', card + '<section class="section future-section">')
    text = text.replace('</head>', '<link rel="stylesheet" href="/informatics/research/learning/emdr/emdr.css?v=20261206-results"></head>')
    library.write_text(text)
    print(json.dumps({'module': '003', 'researchCards': len(cards), 'pathways': len(data['pathways']), 'repositoryRecords': len(data['records'])}))
