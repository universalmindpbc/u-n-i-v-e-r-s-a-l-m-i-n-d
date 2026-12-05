"""Build Learning 004 using the shared Learning shell and research cards."""
import csv
import html
import json
import math
import re
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'Informatics/library-data/learning'
OUT = ROOT / 'Informatics/research/learning'
E = lambda value: html.escape(str(value), quote=True)
F = lambda value: f'{value:g}'.replace('-', '−')
CHEVRON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>'


def chart(metric):
    if metric['kind'] == 'bars':
        maximum = metric.get('maximum') or max(v['value'] for v in metric['values']) * 1.08
        rows = ''.join(f'<div class="bar-row"><div><span>{E(v["label"])}</span><strong>{F(v["value"])} <small>{E(metric["unit"])}</small></strong></div><div class="bar-track"><span style="width:{v["value"]/maximum*100:.3f}%"></span></div></div>' for v in metric['values'])
        label = metric['label'] + ': ' + '; '.join(f'{v["label"]} {F(v["value"])} {metric["unit"]}' for v in metric['values'])
        plot = f'<div class="bars" role="img" aria-label="{E(label)}">{rows}</div>'
    elif metric['kind'] == 'estimate':
        lo, hi = metric['domain']; scale = lambda v: (v-lo)/(hi-lo)*100
        lower, upper = metric['ci']; ref = metric['reference']
        label = f'{metric["label"]}: {F(metric["value"])} {metric["unit"]}; 95% confidence interval {F(lower)} to {F(upper)}; no difference at {F(ref)}.'
        plot = f'<div class="estimate-plot" role="img" aria-label="{E(label)}"><div class="estimate-track"><span class="estimate-reference" style="left:{scale(ref):.3f}%"></span><span class="estimate-interval" style="left:{scale(lower):.3f}%;width:{scale(upper)-scale(lower):.3f}%"></span><span class="estimate-point" style="left:{scale(metric["value"]):.3f}%"></span></div><div class="estimate-axis"><span>{F(lo)}</span><span>{F(ref)} = no difference</span><span>{F(hi)}</span></div><p class="estimate-key">Point estimate &amp; 95% confidence interval</p></div>'
    else:
        plot = '<div class="gene-signal"><span>Inflammatory signalling</span><span>Antiviral signalling</span><strong>Blood-cell RNA</strong></div>'
    return f'<div class="chart-headline">{E(metric["headline"])}</div><p class="chart-caption">{E(metric["caption"])}</p>{plot}<p class="statistic">{E(metric["test"])}</p><p class="chart-note">{E(metric["note"])}</p>'


def mantra_art():
    paths=[]
    for layer, amplitude, freq in [('music',65,.028),('voice',24,.075)]:
        points=[f'{x},{210+math.sin(x*freq)*amplitude*(.5+.5*math.sin(x*.008)**2):.2f}' for x in range(20,581,3)]
        paths.append(f'<polyline class="{layer}-wave" points="{" ".join(points)}"/>')
    return '<svg class="mantra-art" viewBox="0 0 600 420" role="img" aria-label="Illustration of a recorded mantra layer beneath a music waveform"><circle cx="300" cy="210" r="164"/><circle cx="300" cy="210" r="125"/><circle cx="300" cy="210" r="85"/><path class="sound-baseline" d="M20 210H580"/>'+''.join(paths)+'</svg>'


def build(shell, arrow, wave):
    data=json.loads((DATA/'subaudible-mantra.json').read_text())
    masked=json.loads((ROOT/'Informatics/library-data/masked-language-expansion.json').read_text())
    masked_number=masked['chapter'].get('number', 0)
    masked_link=f'/informatics/research/?collection=language&amp;chapter={masked_number}'
    cards=[]
    for study in data['studies']:
        options=''.join(f'<option value="{i}">{E(m["label"])}</option>' for i,m in enumerate(study['metrics']))
        control=f'<label>Measure<select data-mantra-metric aria-label="Measure for {E(study["short"])}">{options}</select></label>' if len(study['metrics'])>1 else E(study['metrics'][0]['label'])
        repo=f' · <a href="/informatics/research/?collection=language&amp;record={E(study["repositoryId"])}">Repository record</a>' if study.get('repositoryId') else ''
        cards.append(f'''<article class="study-card" id="study-{study['id']}" data-study="{study['id']}"><div class="study-story"><p class="eyebrow">{E(study['short'])}</p><p class="practice-label">{E(study['practice'])}</p><h3>{E(study['headline'])}</h3><p>{E(study['explanation'])}</p><div class="study-meta"><span>{E(study['population'])}</span><span>{E(study['duration'])}</span></div></div><div class="study-chart"><div class="chart-controls">{control}</div><div class="chart-output" aria-live="polite" aria-atomic="true">{chart(study['metrics'][0])}</div></div><details class="study-detail"><summary>Study details &amp; original publication {CHEVRON}</summary><div class="detail-content"><p>{E(study['methods'])}</p><p class="source-status">Chart source: {E(study['metrics'][0]['sourceLocation'])}.</p><p class="publication-title">{E(study['title'])}</p><p><a href="{E(study['sourceURL'])}" target="_blank" rel="noopener noreferrer">Read the original publication {arrow}</a>{repo}</p></div></details></article>''')
    benefits=''.join(f'<option value="{b["id"]}">{E(b["label"])}</option>' for b in data['benefits'])
    body=f'''<main id="main" class="mantra-module">
<section class="hero module-hero"><div class="hero-copy"><p class="eyebrow">Universal Learning · 004</p><h1>Sub-audible<br>mantra.</h1><h2>Language. Stillness. Connection.</h2><p class="hero-intro">A phrase spoken aloud. A sound held within. A recorded mantra woven beneath music. Explore the science of mantra meditation and the next question for its delivery.</p><a class="primary-link" href="#publications">Explore the results {arrow}</a></div><div class="hero-visual"><div class="mantra-player" data-delivery="masked"><p class="eyebrow" id="delivery-title">Mantra within music</p>{mantra_art()}<div class="delivery-tabs" role="group" aria-label="Explore mantra delivery"><button type="button" data-delivery-mode="active" aria-pressed="false">Active</button><button type="button" data-delivery-mode="silent" aria-pressed="false">Silent</button><button type="button" data-delivery-mode="masked" aria-pressed="true">Sub-audible</button></div><p id="delivery-caption" aria-live="polite">A recorded voice sits beneath the music, masked by the surrounding sound.</p><p class="diagram-note">Illustrative waveforms</p></div></div><div class="hero-facts"><div><strong>3</strong><span>ways to work with mantra</span></div><div><strong>6</strong><span>selected research analyses</span></div><div><strong>14</strong><span>outcomes to explore</span></div></div></section>
<nav class="section-nav" aria-label="Module sections"><a href="#gratitude">With gratitude</a><a href="#approaches">Three approaches</a><a href="#publications">Research outcomes</a><a href="#delivery">Within music</a></nav>
<section id="gratitude" class="section gratitude-section"><div class="section-intro"><p class="eyebrow">With gratitude</p><h2>Honouring a lifetime<br>of opening doors.</h2></div><div class="gratitude-copy"><p class="gratitude-lead">Our heartfelt thanks to the <a href="https://www.davidlynchfoundation.org/" target="_blank" rel="noopener noreferrer">David Lynch Foundation</a> and the <a href="https://www.tm.org/" target="_blank" rel="noopener noreferrer">Transcendental Meditation organisation</a>.</p><p>Their extensive body of publicly available research forms a substantial part of the foundation we have drawn upon and built on in this repository, alongside work from many other researchers and traditions.</p><p>We honour David Lynch and his team for bringing mantra-based meditation to at-risk communities around the world at scale, including primary schools and high schools in the United States. Their commitment to making meditation accessible continues to inspire this work.</p><div class="gratitude-links"><a href="https://www.davidlynchfoundation.org/pdf/Quiet-Time-Brochure.pdf" target="_blank" rel="noopener noreferrer">Explore Quiet Time {arrow}</a><a href="https://www.davidlynchfoundation.org/pdf/Research-on-TM.pdf" target="_blank" rel="noopener noreferrer">Explore the Foundation’s research {arrow}</a></div></div></section>
<section id="approaches" class="section approaches-section"><div class="section-intro"><p class="eyebrow">A brief distinction</p><h2>Three approaches.<br>One thread of language.</h2></div><div class="approach-grid"><article><h3>Active mantra.</h3><p>Saying or chanting a word, sound or phrase aloud. Voice, rhythm and breathing become part of the practice.</p></article><article><h3>Silent mantra.</h3><p>Repeating or imagining a mantra internally, in the inner voice. TM is a specific, taught form of silent mantra meditation.</p></article><article><h3>Sub-audible mantra.</h3><p>Here, a recorded mantra is mixed beneath music and masked by it. The listener does not need to recite it.</p></article></div><p class="approach-note">Mantra can be an anchor for meditative attention. Mindfulness practices often emphasise present-moment awareness; their methods and evidence are distinct. <a href="https://www.tm.org/what-is-tm" target="_blank" rel="noopener noreferrer">Learn about TM</a>.</p></section>
<section id="publications" class="section publication-section"><div class="section-intro"><p class="eyebrow">Learning / Research analysis</p><h2>Mind and body.<br>Explore the measurements.</h2><p>Select a psychological or biological outcome, then change the measure within each study.</p><p class="evidence-boundary">These findings concern practised meditation or spoken recitation. Benefits from recorded mantra masked within music remain a separate research question.</p></div><div class="outcome-toolbar"><div class="outcome-tabs" role="group" aria-label="Research category"><button type="button" data-category="all" aria-pressed="true">All research</button><button type="button" data-category="psychological" aria-pressed="false">Psychological</button><button type="button" data-category="biological" aria-pressed="false">Biological</button></div><label>Explore an outcome<select id="mantra-benefit"><option value="all">All outcomes</option>{benefits}</select></label></div><p id="research-count" role="status">6 research analyses · 14 outcomes</p><div class="study-grid">{''.join(cards)}</div><details class="results-method"><summary>Reading the results {CHEVRON}</summary><div class="detail-content"><p>Percentages of participants, changes in physiological units, standardised effects and hazard ratios answer different questions. The interval plots retain the original units and mark the no-difference value. These studies are not a ranking.</p><p>The selection spans controlled studies, research syntheses and an exploratory molecular finding. The repository retains the wider evidence and appraisals. Results from TM, spoken recitation and mindfulness are specific to the methods studied.</p><p><a href="/informatics/library-data/learning/subaudible-mantra.json">Module data · JSON</a> · <a href="/informatics/library-data/learning/subaudible-mantra.csv">Outcome data · CSV</a> · <a href="/informatics/research/?collection=language&amp;chapter=1">Explore the mantra research {arrow}</a></p></div></details></section>
<section id="delivery" class="section delivery-section"><div class="section-intro"><p class="eyebrow">Universal Mind / Within music</p><h2>A new delivery.<br>A question to explore.</h2><p>Universal Mind brings recorded mantra into the music experience as a quieter layer. Our research asks whether that delivery can support attention, emotional wellbeing and biological regulation.</p></div><div class="delivery-copy"><h3>From practice to listening.</h3><p>Music carries the experience; the recording carries the mantra. Masking depends on the mix, the music and the listener. A low recording level alone does not demonstrate that words are outside awareness.</p><h3>Connecting the evidence.</h3><p>Research on processing language outside awareness helps frame the question. It does not by itself establish meditation, lasting psychological benefit or a molecular effect from this delivery.</p><p><a href="{masked_link}">Explore masked-language research {arrow}</a></p><details><summary>The molecular question {CHEVRON}</summary><p>Can recorded mantra within music relate to changes in stress signalling or immune gene expression? The small TM study above offers context for investigation. A causal effect on OXTR, oxytocin or other gene networks from this delivery is not established.</p><a href="/informatics/research/?collection=language&amp;chapter=4">Explore meditation &amp; molecular research {arrow}</a></details></div></section>
</main>'''
    page=shell('Sub-audible mantra · Language, meditation & human biology','/informatics/research/learning/subaudible-mantra/',body,'Explore mantra meditation through six research analyses, selectable psychological and biological outcomes, and recorded mantra within music.')
    assets='<link rel="stylesheet" href="/informatics/research/learning/subaudible-mantra/mantra.css?v=20261206"><script defer src="/informatics/research/learning/subaudible-mantra/mantra.js?v=20261206"></script>'
    page=page.replace('</head>',assets+'</head>').replace('Source review · 5 December 2026','Source review · 6 December 2026').replace('collection=sound&amp;chapter=1#topic-ii','collection=language&amp;chapter=1')
    page=page.replace('</body>','<script type="application/json" id="mantra-data">'+json.dumps(data,ensure_ascii=False).replace('<','\\u003c')+'</script></body>')
    (OUT/'subaudible-mantra/index.html').write_text(page)
    with (DATA/'subaudible-mantra.csv').open('w',newline='') as f:
        w=csv.writer(f);w.writerow(['study_id','practice','measure','category','benefit','kind','group','value','unit','ci_low','ci_high','interpretation','statistical_test','source_location','source_url'])
        for s in data['studies']:
            for m in s['metrics']:
                for v in m.get('values',[dict(label=m['caption'],value=m.get('value',''))]):
                    w.writerow([s['id'],s['practice'],m['label'],m['category'],m['benefit'],m['kind'],v['label'],v['value'],m['unit'],*m.get('ci',['','']),m['note'],m['test'],m['sourceLocation'],s['sourceURL']])
    library=OUT/'index.html';text=library.read_text()
    card=f'<section class="section library-section"><div class="library-section-heading"><h2>Language.</h2><p>Mantra, meditation &amp; human biology.</p></div><a class="module-card mantra-library-card" href="/informatics/research/learning/subaudible-mantra/"><div class="module-art">{mantra_art()}<span class="module-number">Mantra.</span><span class="module-tag">Learning / 004</span></div><div class="module-card-copy"><div><h3>Language, stillness &amp; connection.</h3><p>6 research analyses · Psychological &amp; biological outcomes</p></div><span class="module-cta">Explore {arrow}</span></div></a></section>'
    text=re.sub(r'<section class="section future-section">.*?</section>',card,text,flags=re.S)
    text=text.replace('</head>','<link rel="stylesheet" href="/informatics/research/learning/subaudible-mantra/mantra.css?v=20261206"></head>')
    library.write_text(text)
    print(json.dumps({'module':'004','researchAnalyses':len(cards),'outcomes':sum(len(s['metrics']) for s in data['studies'])}))
