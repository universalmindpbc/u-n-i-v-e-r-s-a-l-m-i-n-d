"""Build Learning 004 using the shared Learning shell and research cards."""
import csv
import html
import json
import re
from mantra_tutorial import body_art, physiology, passive_hypothesis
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
    changes = ''
    if metric.get('changes'):
        changes = '<div class="percent-changes">' + ''.join(f'<span><strong>{F(c["percent"])}%</strong> {E(c["label"])}</span>' for c in metric['changes']) + '</div><p class="change-basis">'+E(metric['changeBasis'])+'</p>'
    return f'<div class="chart-headline">{E(metric["headline"])}</div><p class="chart-caption">{E(metric["caption"])}</p>{plot}{changes}<p class="statistic">{E(metric["test"])}</p><p class="chart-note">{E(metric["note"])}</p>'


def mantra_art():
    return body_art('mantra-library')


def build(shell, arrow, wave):
    data=json.loads((DATA/'subaudible-mantra.json').read_text())
    masked=json.loads((ROOT/'Informatics/library-data/masked-language-expansion.json').read_text())
    masked_number=masked['chapter'].get('number', 0)
    masked_link=f'/informatics/research/?collection=language&amp;chapter={masked_number}'
    cards=[]
    outcome_count=sum(len(s['metrics']) for s in data['studies'])
    study_count=len(data['studies'])
    for study in data['studies']:
        buttons=''.join(f'<button type="button" data-mantra-metric="{i}" aria-pressed="{str(i == 0).lower()}">{E(m["label"])}</button>' for i,m in enumerate(study['metrics']))
        control=f'<div class="measure-buttons" role="group" aria-label="Measure for {E(study["short"])}">{buttons}</div>' if len(study['metrics'])>1 else E(study['metrics'][0]['label'])
        repo=f' · <a href="/informatics/research/?collection=language&amp;record={E(study["repositoryId"])}">Repository record</a>' if study.get('repositoryId') else ''
        cards.append(f'''<article class="study-card" id="study-{study['id']}" data-study="{study['id']}"><div class="study-story"><p class="eyebrow">{E(study['short'])}</p><p class="practice-label">{E(study['practice'])}</p><h3>{E(study['headline'])}</h3><p>{E(study['explanation'])}</p><div class="study-meta"><span>{E(study['population'])}</span><span>{E(study['duration'])}</span></div></div><div class="study-chart"><div class="chart-controls">{control}</div><div class="chart-output" aria-live="polite" aria-atomic="true">{chart(study['metrics'][0])}</div></div><details class="study-detail"><summary>Study details &amp; original publication {CHEVRON}</summary><div class="detail-content"><p>{E(study['methods'])}</p><p class="source-status">Chart source: {E(study['metrics'][0]['sourceLocation'])}.</p><p class="publication-title">{E(study['title'])}</p><p><a href="{E(study['sourceURL'])}" target="_blank" rel="noopener noreferrer">Read the original publication {arrow}</a>{repo}</p></div></details></article>''')
    categories=[('all','All research',''),('psychological','Psychological',''),('biological','Biological',''),('cardiovascular','Cardiovascular','blood-pressure cardiovascular'),('autonomic','Autonomic','autonomic'),('genomic','Gene expression','gene-expression'),('cellular','Cellular biology','cellular')]
    category_buttons=''.join(f'<button type="button" data-category="{key}" data-benefits="{benefits}" aria-pressed="{str(key == "all").lower()}">{label}</button>' for key,label,benefits in categories)
    body=f'''<main id="main" class="mantra-module">
<section class="hero module-hero"><div class="hero-copy"><div class="hero-lead"><p class="eyebrow">Universal Learning · 004</p><h1>Sub-audible<br>mantra.</h1><h2>Language. Mind. Body.</h2><p class="hero-intro">Explore how mantra and meditation relate to brain activity, autonomic regulation and cellular signalling.</p></div><div id="approaches" class="approach-strip"><p><strong>Active</strong> Recite aloud.</p><p><strong>Silent</strong> Repeat in the inner voice.</p><p><strong>Sub-audible</strong> Listen to a recorded mantra masked within music.</p></div>{passive_hypothesis(arrow,masked_link)}<a class="primary-link" href="#publications">Explore 24 studies {arrow}</a></div><div class="hero-visual">{physiology(arrow)}</div></section>
<nav class="section-nav" aria-label="Module sections"><a href="#delivery">Mind &amp; body</a><a href="#publications">24 studies</a><a href="#gratitude">With gratitude</a></nav>
<section id="gratitude" class="section gratitude-section"><div class="section-intro"><p class="eyebrow">With gratitude</p><h2>Honouring a lifetime<br>of opening doors.</h2></div><div class="gratitude-copy"><p class="gratitude-lead">Our heartfelt thanks to the <a href="https://www.davidlynchfoundation.org/" target="_blank" rel="noopener noreferrer">David Lynch Foundation</a> and the <a href="https://www.tm.org/" target="_blank" rel="noopener noreferrer">Transcendental Meditation organisation</a>.</p><p>Their extensive body of publicly available research forms a substantial part of the foundation we have drawn upon and built on in this repository, alongside work from many other researchers and traditions.</p><p>We honour David Lynch and his team for bringing mantra-based meditation to at-risk communities around the world at scale, including primary schools and high schools in the United States. Their commitment to making meditation accessible continues to inspire this work.</p><div class="gratitude-links"><a href="https://www.davidlynchfoundation.org/pdf/Quiet-Time-Brochure.pdf" target="_blank" rel="noopener noreferrer">Explore Quiet Time {arrow}</a><a href="https://www.davidlynchfoundation.org/pdf/Research-on-TM.pdf" target="_blank" rel="noopener noreferrer">Explore the Foundation’s research {arrow}</a></div></div></section>
<section id="publications" class="section publication-section"><div class="section-intro"><p class="eyebrow">Learning / Research analysis</p><h2>Mind and body.<br>Explore the measurements.</h2><p>24 studies. 39 measurements. Select an area to compare the findings.</p><p class="evidence-boundary">These studies investigate practised meditation and related programmes. Benefits from recorded mantra masked within music remain a separate research question.</p></div><div class="outcome-tabs" role="group" aria-label="Research category">{category_buttons}</div><p id="research-count" role="status">{study_count} studies · {outcome_count} outcomes</p><div class="study-grid">{''.join(cards)}</div><details class="results-method"><summary>Reading the results {CHEVRON}</summary><div class="detail-content"><p>Percentages of participants, changes in physiological units, standardised effects and hazard ratios answer different questions. The interval plots retain the original units and mark the no-difference value. Before-and-after percentages are calculated from reported group means and are labelled as descriptive changes. Scale minima, different follow-up samples and nonrandomised designs affect interpretation. These studies are not a ranking.</p><p>{E(data["selectionNote"])} The repository retains the wider evidence and appraisals.</p><p><a href="/informatics/library-data/learning/subaudible-mantra.json?v=20261206b">Module data · JSON</a> · <a href="/informatics/library-data/learning/subaudible-mantra.csv?v=20261206b">Outcome data · CSV</a> · <a href="/informatics/research/?collection=language&amp;chapter=1">Explore the mantra research {arrow}</a></p></div></details></section>

</main>'''
    page=shell('Sub-audible mantra · Language, meditation & human biology','/informatics/research/learning/subaudible-mantra/',body,'Explore 24 studies of mantra, loving-kindness and mindfulness, with outcome charts, percentage changes and a visual guide to human physiology.')
    assets='<link rel="stylesheet" href="/informatics/research/learning/subaudible-mantra/mantra.css?v=20261206c"><script defer src="/informatics/research/learning/subaudible-mantra/mantra.js?v=20261206c"></script>'
    page=page.replace('</head>',assets+'</head>').replace('Source review · 5 December 2026','Source review · 6 December 2026').replace('collection=sound&amp;chapter=1#topic-ii','collection=language&amp;chapter=1')
    page=page.replace('</body>','<script type="application/json" id="mantra-data">'+json.dumps(data,ensure_ascii=False).replace('<','\\u003c')+'</script></body>')
    (OUT/'subaudible-mantra/index.html').write_text(page)
    with (DATA/'subaudible-mantra.csv').open('w',newline='') as f:
        w=csv.writer(f);w.writerow(['study_id','practice','measure','category','benefit','kind','group','value','unit','ci_low','ci_high','interpretation','statistical_test','source_location','source_url','percentage_changes','percentage_basis'])
        for s in data['studies']:
            for m in s['metrics']:
                for v in m.get('values',[dict(label=m['caption'],value=m.get('value',''))]):
                    w.writerow([s['id'],s['practice'],m['label'],m['category'],m['benefit'],m['kind'],v['label'],v['value'],m['unit'],*m.get('ci',['','']),m['note'],m['test'],m['sourceLocation'],s['sourceURL'],json.dumps(m.get('changes',[]),ensure_ascii=False),m.get('changeBasis','')])
    library=OUT/'index.html';text=library.read_text()
    card=f'<section class="section library-section"><div class="library-section-heading"><h2>Language.</h2><p>Mantra, meditation &amp; human biology.</p></div><a class="module-card mantra-library-card" href="/informatics/research/learning/subaudible-mantra/"><div class="module-art">{mantra_art()}<span class="module-number">Mantra.</span><span class="module-tag">Learning / 004</span></div><div class="module-card-copy"><div><h3>Language, stillness &amp; connection.</h3><p>24 studies · Psychological &amp; biological outcomes</p></div><span class="module-cta">Explore {arrow}</span></div></a></section>'
    text=re.sub(r'<section class="section future-section">.*?</section>',card,text,flags=re.S)
    text=text.replace('</head>','<link rel="stylesheet" href="/informatics/research/learning/subaudible-mantra/mantra.css?v=20261206c"></head>')
    library.write_text(text)
    print(json.dumps({'module':'004','researchAnalyses':len(cards),'outcomes':sum(len(s['metrics']) for s in data['studies'])}))
