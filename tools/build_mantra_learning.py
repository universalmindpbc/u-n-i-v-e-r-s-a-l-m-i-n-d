"""Build Learning 004 using the shared Learning shell and research cards."""
import csv
import html
import json
import re
from mantra_tutorial import brain_art, physiology, passive_hypothesis
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'Informatics/library-data/learning'
OUT = ROOT / 'Informatics/research/learning'
E = lambda value: html.escape(str(value), quote=True)
F = lambda value: f'{value:g}'.replace('-', '−')
CHEVRON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>'


def chart(metric):
    if metric['kind'] == 'bars':
        signed = any(v['value'] < 0 for v in metric['values'])
        maximum = metric.get('maximum') or max(abs(v['value']) for v in metric['values']) * 1.08 or 1
        rows = ''
        for v in metric['values']:
            width = abs(v['value']) / maximum * (48 if signed else 100)
            left = (50-width if v['value'] < 0 else 50) if signed else 0
            rows += f'<div class="bar-row"><div><span>{E(v["label"])}</span><strong>{F(v["value"])} <small>{E(metric["unit"])}</small></strong></div><div class="bar-track {"signed" if signed else ""}"><span style="width:{width:.3f}%;margin-left:{left:.3f}%"></span></div></div>'
        label = metric['label'] + ': ' + '; '.join(f'{v["label"]} {F(v["value"])} {metric["unit"]}' for v in metric['values'])
        plot = f'<div class="bars" role="img" aria-label="{E(label)}">{rows}</div>'
    elif metric['kind'] == 'estimate':
        lo, hi = metric['domain']; scale = lambda v: (v-lo)/(hi-lo)*100
        lower, upper = metric['ci']; ref = metric['reference']
        label = f'{metric["label"]}: {F(metric["value"])} {metric["unit"]}; 95% confidence interval {F(lower)} to {F(upper)}; no difference at {F(ref)}.'
        plot = f'<div class="estimate-plot" role="img" aria-label="{E(label)}"><div class="estimate-track"><span class="estimate-reference" style="left:{scale(ref):.3f}%"></span><span class="estimate-interval" style="left:{scale(lower):.3f}%;width:{scale(upper)-scale(lower):.3f}%"></span><span class="estimate-point" style="left:{scale(metric["value"]):.3f}%"></span></div><div class="estimate-axis"><span>{F(lo)}</span><span>{F(ref)} = no difference</span><span>{F(hi)}</span></div><p class="estimate-key">Point estimate &amp; 95% confidence interval</p></div>'
    elif metric['kind'] == 'ranges':
        rows = ''.join(f'<div class="effect-range"><div><span>{E(r["label"])}</span><strong>{F(r["low"])}–{F(r["high"])}</strong></div><div class="range-track"><i style="left:{r["low"]/metric["maximum"]*100}%;width:{(r["high"]-r["low"])/metric["maximum"]*100}%"></i></div></div>' for r in metric['ranges'])
        label = '; '.join(f'{r["label"]}: {r["low"]} to {r["high"]}' for r in metric['ranges'])
        plot = f'<div class="effect-ranges" role="img" aria-label="{E(label)}">{rows}<p class="estimate-key">Range across outcome measures · Scale 0–1 · Not a confidence interval</p></div>'
    else:
        plot = '<div class="gene-signal"><span>Inflammatory signalling</span><span>Antiviral signalling</span><strong>Blood-cell RNA</strong></div>'
    changes = ''
    if metric.get('changes'):
        changes = '<div class="percent-changes">' + ''.join(f'<span><strong>{F(c["percent"])}%</strong> {E(c["label"])}</span>' for c in metric['changes']) + '</div><p class="change-basis">'+E(metric['changeBasis'])+'</p>'
    return f'<div class="chart-headline">{E(metric["headline"])}</div><p class="chart-caption">{E(metric["caption"])}</p>{plot}{changes}<p class="metric-sample">{E(metric.get("sampleNote",metric.get("sampleNotes","")))}</p><p class="statistic">{E(metric["test"])}</p><p class="chart-note">{E(metric["note"])}</p>'


def mantra_art():
    return brain_art('mantra-library', labels=False)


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
        ev=study['evidence']
        credentials=''.join(f'<div><dt>{label}</dt><dd>{E(value)}</dd></div>' for label,value in [('Participants',ev['sample']),('Design',ev['design']),('Blinding',ev['blinding']),('Comparison',ev['comparison'])])
        credential_sources=' · '.join(f'<a href="{E(url)}" target="_blank" rel="noopener noreferrer">{"Publication" if i==0 else "Methods source"} {arrow}</a>' for i,url in enumerate(ev['sourceURLs']))
        cards.append(f'''<article class="study-card" id="study-{study['id']}" data-study="{study['id']}"><div class="study-story"><p class="eyebrow">{E(study['short'])}</p><p class="practice-label">{E(study['practice'])}</p><h3>{E(study['headline'])}</h3><dl class="study-credentials">{credentials}</dl><p class="masking-roles">{E(ev['maskedRoles'])}.</p><div class="credential-sources">{credential_sources}{repo}</div><p class="study-explanation">{E(study['explanation'])}</p><p class="study-duration">{E(study['duration'])}</p></div><div class="study-chart"><div class="chart-controls">{control}</div><div class="chart-output" aria-live="polite" aria-atomic="true">{chart(study['metrics'][0])}</div></div><details class="study-detail"><summary>Methods, limits &amp; chart source {CHEVRON}</summary><div class="detail-content"><p>{E(study['methods'])}</p><p class="source-status">Chart source: {E(study['metrics'][0]['sourceLocation'])}.</p><p class="publication-title">{E(study['title'])}</p></div></details></article>''')

    categories=[('all','All research',''),('psychological','Psychological',''),('biological','Biological',''),('cardiovascular','Cardiovascular','blood-pressure cardiovascular'),('autonomic','Autonomic','autonomic'),('genomic','Gene expression','gene-expression')]
    category_buttons=''.join(f'<button type="button" data-category="{key}" data-benefits="{benefits}" aria-pressed="{str(key == "all").lower()}">{label}</button>' for key,label,benefits in categories)
    body=f'''<main id="main" class="mantra-module">
<section class="hero module-hero"><div class="hero-copy"><p class="eyebrow">Universal Learning · 004</p><h1>Sub-audible<br>mantra.</h1><h2>Language. Mind. Connection.</h2><p class="hero-intro">Explore the brain science of mantra and meditation, and the evidence behind their effects.</p><a class="primary-link" href="#delivery">Begin exploring {arrow}</a></div><div class="hero-visual mantra-brain-hero">{brain_art('mantra-hero',labels=False)}<p class="visual-caption">Brain networks and regulation.</p></div></section>
<nav class="section-nav" aria-label="Module sections"><a href="#delivery">The brain</a><a href="#approaches">Three approaches</a><a href="#publications">24 studies</a><a href="#gratitude">With gratitude</a></nav>
{physiology(arrow)}
<section id="approaches" class="section approaches-section"><div class="section-intro"><p class="eyebrow">Learning / Delivery</p><h2>Three approaches.<br>Different evidence.</h2></div><div class="approach-strip"><article><span>01</span><h3>Active</h3><p>Recite aloud.</p></article><article><span>02</span><h3>Silent</h3><p>Repeat in the inner voice.</p></article><article><span>03</span><h3>Sub-audible</h3><p>Listen to recorded mantra masked within music.</p></article></div>{passive_hypothesis(arrow,masked_link)}</section>

<section id="gratitude" class="section gratitude-section"><div class="section-intro"><p class="eyebrow">With gratitude</p><h2>Honouring a lifetime<br>of opening doors.</h2></div><div class="gratitude-copy"><p class="gratitude-lead">Our heartfelt thanks to the <a href="https://www.davidlynchfoundation.org/" target="_blank" rel="noopener noreferrer">David Lynch Foundation</a> and the <a href="https://www.tm.org/" target="_blank" rel="noopener noreferrer">Transcendental Meditation organisation</a>.</p><p>Their extensive body of publicly available research forms a substantial part of the foundation we have drawn upon and built on in this repository, alongside work from many other researchers and traditions.</p><p>We honour David Lynch and his team for bringing mantra-based meditation to at-risk communities around the world at scale, including primary schools and high schools in the United States. Their commitment to making meditation accessible continues to inspire this work.</p><div class="gratitude-links"><a href="https://www.davidlynchfoundation.org/pdf/Quiet-Time-Brochure.pdf" target="_blank" rel="noopener noreferrer">Explore Quiet Time {arrow}</a><a href="https://www.davidlynchfoundation.org/pdf/Research-on-TM.pdf" target="_blank" rel="noopener noreferrer">Explore the Foundation’s research {arrow}</a></div></div></section>
<section id="publications" class="section publication-section"><div class="section-intro"><p class="eyebrow">Learning / Research analysis</p><h2>Mind and body.<br>Explore the measurements.</h2><p>24 selected publications. {outcome_count} measurements. Select an area to explore.</p><p class="evidence-boundary">These studies investigate practised meditation and related programmes. Benefits from recorded mantra masked within music remain a separate research question.</p></div><div class="evidence-summary"><div><strong>21</strong><span>randomised trial reports</span></div><div><strong>{data["evidenceOverview"]["maskedAssessmentTrials"]}</strong><span>trials with assessor or investigator masking</span></div><div><strong>3</strong><span>reviews of randomised evidence</span></div></div><p class="evidence-summary-note">Selected trials include 103–2,182 participants. Exact masked roles appear on each card. No selected trial is verified as double-blind; blinded data analysis is identified separately.</p><div class="outcome-tabs" role="group" aria-label="Research category">{category_buttons}</div><p id="research-count" role="status">{study_count} studies · {outcome_count} outcomes</p><div class="study-grid">{''.join(cards)}</div><details class="results-method"><summary>Reading the results {CHEVRON}</summary><div class="detail-content"><p>Percentages of participants, changes in physiological units, standardised effects and hazard ratios answer different questions. The interval plots retain the original units and mark the no-difference value. Before-and-after percentages are calculated from reported group means and are labelled as descriptive changes. Scale minima, different follow-up samples and nonrandomised designs affect interpretation. These studies are not a ranking.</p><p>{E(data["selectionNote"])} The repository retains the wider evidence and appraisals.</p><p><a href="/informatics/library-data/learning/subaudible-mantra.json?v=20261206d">Module data · JSON</a> · <a href="/informatics/library-data/learning/subaudible-mantra.csv?v=20261206d">Outcome data · CSV</a> · <a href="/informatics/research/?collection=language&amp;chapter=1">Explore the mantra research {arrow}</a></p></div></details></section>

</main>'''
    page=shell('Sub-audible mantra · Language, meditation & human biology','/informatics/research/learning/subaudible-mantra/',body,'Explore 24 studies of mantra, loving-kindness and mindfulness, with outcome charts, percentage changes and a focused brain atlas and visible study-design credentials.')
    assets='<link rel="stylesheet" href="/informatics/research/learning/subaudible-mantra/mantra.css?v=20261206d"><script defer src="/informatics/research/learning/subaudible-mantra/mantra.js?v=20261206d"></script>'
    page=page.replace('</head>',assets+'</head>').replace('Source review · 5 December 2026','Source review · 6 December 2026').replace('collection=sound&amp;chapter=1#topic-ii','collection=language&amp;chapter=1')
    page=page.replace('</body>','<script type="application/json" id="mantra-data">'+json.dumps(data,ensure_ascii=False).replace('<','\\u003c')+'</script></body>')
    (OUT/'subaudible-mantra/index.html').write_text(page)
    with (DATA/'subaudible-mantra.csv').open('w',newline='') as f:
        w=csv.writer(f);w.writerow(['study_id','practice','measure','category','benefit','kind','group','value','unit','ci_low','ci_high','interpretation','statistical_test','source_location','source_url','percentage_changes','percentage_basis','sample_size','sample','study_design','blinding','masked_roles','comparator','methods_sources'])
        for s in data['studies']:
            for m in s['metrics']:
                for v in m.get('values', [dict(label=r['label']+' · '+key,value=r[key]) for r in m['ranges'] for key in ['low','high']] if m.get('ranges') else [dict(label=m['caption'],value=m.get('value',''))]):
                    w.writerow([s['id'],s['practice'],m['label'],m['category'],m['benefit'],m['kind'],v['label'],v['value'],m['unit'],*m.get('ci',['','']),m['note'],m['test'],m['sourceLocation'],s['sourceURL'],json.dumps(m.get('changes',[]),ensure_ascii=False),m.get('changeBasis',''),s['evidence']['sampleSize'],s['evidence']['sample'],s['evidence']['design'],s['evidence']['blinding'],s['evidence']['maskedRoles'],s['evidence']['comparison'],'; '.join(s['evidence']['sourceURLs'])])
    library=OUT/'index.html';text=library.read_text()
    card=f'<section class="section library-section"><div class="library-section-heading"><h2>Language.</h2><p>Mantra, meditation &amp; human biology.</p></div><a class="module-card mantra-library-card" href="/informatics/research/learning/subaudible-mantra/"><div class="module-art">{mantra_art()}<span class="module-number">Mantra.</span><span class="module-tag">Learning / 004</span></div><div class="module-card-copy"><div><h3>Language, stillness &amp; connection.</h3><p>24 studies · Psychological &amp; biological outcomes</p></div><span class="module-cta">Explore {arrow}</span></div></a></section>'
    text=re.sub(r'<section class="section future-section">.*?</section>',card,text,flags=re.S)
    text=text.replace('</head>','<link rel="stylesheet" href="/informatics/research/learning/subaudible-mantra/mantra.css?v=20261206d"></head>')
    library.write_text(text)
    print(json.dumps({'module':'004','researchAnalyses':len(cards),'outcomes':sum(len(s['metrics']) for s in data['studies'])}))
