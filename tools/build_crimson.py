"""Curated Crimson learning, reading and public journal pages. No access to the private log."""
import csv
from html import escape as h
from io import StringIO
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT/'Informatics'
BASE = 'https://universalmind.tv'
LEARN = '/informatics/research/learning/frisson/'
READ = '/informatics/read/frisson/'
CHAPTER = '/informatics/research/?collection=sound&chapter=9'
PUBLIC = '/informatics/read/crimson/'
LAB = '/informatics/lab/#research-log'
NOTE = 'Frisson means musical chills, sometimes felt as goosebumps.'
QUESTION = 'When electronic music gives someone a chill, does their oxytocin level change?'
STAGES = ['Frisson', 'Physiological markers', 'Spectral fingerprints', 'Oxytocin pathway inference']
SOURCES = json.loads(Path(__file__).with_name('crimson-reading.json').read_text())
LAUNCH = [
    ('timing','Decision','How do we mark a chill?',
     'Crimson Lab lets a listener mark the moment they feel a chill. We selected this mark as our starting point for comparing the same passage with and without a reported chill.',
     'A button press can follow the sensation. A musical drop alone does not tell us who felt a chill.',
     'Check the timing of the Frisson Waves wrist signals and keep music alone separate from neck cooling.'),
    ('heartbeat','Method','Which body signals can we time?',
     'We reviewed the timing of the Frisson Waves method. It looked back over a minute and made a decision every ten seconds. We want to examine individual heartbeats and the fast skin response around each report.',
     'A minute can contain a chill without revealing its starting second. Heart rate can stay steady during a chill.',
     'Compare the seconds around each report with similar passages. Count missed chills, false alerts and the delay to each alert.'),
    ('light','Development','How can we separate lighting from a change in skin?',
     'We built a screen lighting comparison in Crimson Lab. It compares a standard white screen, a full HDR setting and an HDR border against a dark surround.',
     'The camera can adjust its own exposure and colour balance. An estimate from a colour camera is different from a spectrum measured by an instrument.',
     'Check whether the pattern repeats under steady lighting after allowing for head movement and pulse.'),
    ('oxytocin','Hypothesis','Is there an oxytocin link?',
     'We plan to compare the timing of a reported chill with the Immersion SIX Value score. Immersion uses heart rhythm to infer oxytocin and dopamine release.',
     'The score gives us a non-invasive clue about timing.',
     'Check whether the pattern repeats. Later, compare independent oxytocin samples and measure OXTR gene expression.'),
]

def write(path, text):
    path.parent.mkdir(parents=True, exist_ok=True)
    if not path.exists() or path.read_bytes()!=text.encode():
        path.write_bytes(text.encode())

def link(url, label):
    return f'<a href="{h(url)}">{h(label)}</a>'

def exports(topic):
    return {fmt:f'/informatics/exports/{topic}/journal.{fmt}' if topic=='crimson' else f'/informatics/exports/{topic}/sources.{fmt}' for fmt in ('json','csv','md')}

def buttons(topic):
    return '<nav class="downloads" aria-label="Download the complete '+('journal' if topic=='crimson' else 'reading list')+'">'+''.join(
        f'<a download href="{url}">{label}<span aria-hidden="true"> ↓</span></a>'
        for url,label in zip(exports(topic).values(),('JSON','CSV','Markdown')) )+'</nav>'

def csv_text(rows):
    text=StringIO(newline='')
    w=csv.DictWriter(text,fieldnames=list(rows[0]),quoting=csv.QUOTE_ALL,lineterminator='\n')
    w.writeheader()
    w.writerows(rows)
    return text.getvalue()

def save_exports(topic, payload, rows, md):
    for url,body in zip(exports(topic).values(),[json.dumps(payload,ensure_ascii=False,indent=2)+'\n',csv_text(rows),md]):
        write(SITE/url.removeprefix('/informatics/'),body)

def reading_page(topic, title, description, path, body):
    items=[(LEARN,'Learning'),(CHAPTER,'Frisson research'),(PUBLIC,'Research journal'),(LAB,'Crimson Lab')]
    nav=''.join(link(u,l) for u,l in items if u!=path)
    alternates=''.join(f'<link rel="alternate" type="{mime}" href="{u}">' for u,mime in zip(exports(topic).values(),('application/json','text/csv','text/markdown')))
    return f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{h(title)} · Universal Informatics</title><meta name="description" content="{h(description)}">
<meta name="robots" content="index,follow,max-snippet:-1"><link rel="canonical" href="{BASE+path}">{alternates}
<link rel="icon" href="/vogue/iam/favicon.png"><link rel="stylesheet" href="/informatics/read/crimson.css?v=1230"></head>
<body><header><a class="brand" href="/informatics/read/">UNIVERSAL <img src="/vogue/iam/favicon.png" alt="" width="18" height="18"> INFORMATICS</a><nav aria-label="Related pages">{nav}</nav></header>
<main>{body}</main>
<footer>{link('/informatics/read/','AI wiki')}{link('/informatics/read/experiments/index.html','Bioinformatics experiments')}{link('/informatics/research/','Research Centre')}</footer></body></html>
'''

def research_chapter():
    """One source list feeds the reader, filters, downloads and Learning cards."""
    records,topics=[],[]
    for group in dict.fromkeys(r['group'] for r in SOURCES):
        papers=[]
        for source in (r for r in SOURCES if r['group']==group):
            record=dict(id=source['recordId'],title=source['publication'],authors=source['authors'],
                        year=source['year'],journal=source['journal'],urls=[source['url']],
                        doi=source['doi'],pmid=source['pmid'],collections=['sound'],
                        design=source['method'],aliases=[],categories=['Frisson'],targets=[],
                        summary=source['finding'],limitation=source['limit'],citationCount=None,
                        quotes=[],sourcePages=[],paperTrustAssessment={'score':1})
            records.append(record)
            papers.append({**record,'id':'frisson-'+source['id'],'recordId':record['id']})
        topic=dict(id='frisson-'+group.lower().replace(' ','-'),title=group,papers=papers)
        if len(papers)>=3:
            topic['trustScore']=1
        topics.append(topic)
    chapter=dict(number=9,title='Frisson*',footnote='* '+NOTE,trustScore=1,
                 overview=['* '+NOTE,'What changes in the seconds around a chill? Researchers have tracked goosebumps, pulse and breathing as people listen. Other studies compare oxytocin levels before and after music. Can we connect those readings to the moment a listener feels a chill?'],
                 topics=topics)
    write(SITE/'library-data/frisson-expansion.json',
          json.dumps(dict(chapter=chapter,records=records),ensure_ascii=False,indent=2)+'\n')


def sources():
    title='Frisson · Sound chapter 9'
    md=[f'# {title}',NOTE,BASE+CHAPTER]
    for group in dict.fromkeys(r['group'] for r in SOURCES):
        md.append('## '+group)
        for r in (r for r in SOURCES if r['group']==group):
            md.extend(['### '+r['title'],f"[{r['source']}]({r['url']})",r['method']+' · '+r['timing'],r['finding'],'**Limit** '+r['limit']])
    # Preserve old bookmarks while keeping the studies in the existing chapter reader.
    write(SITE/'read/frisson/index.html',f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Frisson · Sound chapter 9</title>
<meta name="robots" content="index,follow"><link rel="canonical" href="{h(BASE+CHAPTER)}">
<meta http-equiv="refresh" content="0;url={h(CHAPTER)}"></head>
<body><a href="{h(CHAPTER)}">Frisson* · Sound chapter 9</a><p>* {NOTE}</p></body></html>''')
    save_exports('frisson',dict(title=title,definition=NOTE,html=BASE+CHAPTER,sources=SOURCES),
                 [dict(**s,definition=NOTE) for s in SOURCES],'\n\n'.join(md)+'\n')

def seed_journal():
    title='Crimson Research Journal'
    entries=[dict(id=k,date='2026-12-30',stage=i,stage_name=STAGES[i-1],type=t,question=q,progress=p,limit=l,next=n)
             for i,(k,t,q,p,l,n) in enumerate(LAUNCH,1)]
    urls={'html':BASE+PUBLIC,**{k:BASE+v for k,v in exports('crimson').items()}}
    doc=dict(schema='crimson.public.v1',title=title,definition=NOTE,hypothesis=QUESTION,links=urls,stages=STAGES,updated=entries[0]['date'],entries=entries)
    md=[f'# {title}',NOTE,'**Opening hypothesis** '+QUESTION,BASE+PUBLIC]
    nav=''.join(f'<a href="#stage-{i}"><small>0{i}</small>{name}</a>' for i,name in enumerate(STAGES,1))
    body=f'''<section class="lead" id="hypothesis"><div><p class="kicker">Crimson Lab · Research &amp; development</p><h1>Crimson<br>Research Journal</h1>
<p class="note">* {NOTE}</p></div><div><p class="kicker">Our opening hypothesis</p>
<p class="intro">{QUESTION}</p><p>We hypothesise that frisson<sup>*</sup> during electronic music may coincide with changes in oxytocin. We want to test whether a pattern in light reflected from the face can help us investigate that link.</p>
<p>{link(LEARN,'Explore the animated hypothesis')} · {link(CHAPTER,'Read the Frisson chapter')}</p></div></section>
<section class="export"><div><strong>Public entries</strong><br><span>Updated <time id="updated">{doc["updated"]}</time> · All four stages</span></div>{buttons('crimson')}</section>
<nav class="topics" aria-label="Research stages">{nav}</nav>'''
    for r in entries:
        i=r['stage']
        body+=f'''<section class="topic" id="stage-{i}"><h2><small>0{i}</small>{r["stage_name"]}</h2>
<div><!--stage-{i}--><article id="{r["id"]}"><p class="meta">{r["date"]} · {r["type"]}</p>
<h3>{h(r["question"])}</h3><p>{h(r["progress"])}</p><p class="limit"><strong>Limit</strong> {h(r["limit"])}</p>
<p class="next"><strong>Next</strong> {h(r["next"])}</p></article></div></section>'''
        md.extend([f'## {i}. {r["stage_name"]}',f'### {r["question"]}',r['date']+' · '+r['type'],r['progress'],'**Limit** '+r['limit'],'**Next** '+r['next']])
    body+=f'<section class="end"><h2>Contribute a research note</h2><p>Propose a question, observation or correction for the Lab owner to review. Keep personal data and recordings private.</p>{link(LAB,"Open the Lab research log")}</section>'
    write(SITE/'read/crimson/index.html',reading_page('crimson',title,QUESTION,PUBLIC,body))
    save_exports('crimson',doc,[dict(**s,definition=NOTE) for s in entries],'\n\n'.join(md)+'\n')

def triangle():
    # Same node positions, paths and animation clock as the Music module.
    from build_music_learning import graph
    svg=graph('frisson-network').replace('0 0 900 730','0 0 900 780')
    svg=re.sub(r'<title .*?</desc>', '''<title id="frisson-network-title">Frisson and the oxytocin hypothesis</title><desc id="frisson-network-desc">At the centre is a reported musical chill. The top represents biometrics, the lower right represents light reflected from the face and the lower left represents oxytocin inference using the Immersion SIX Value score.</desc>''',svg,flags=re.S)
    return svg.split('<g text-anchor="middle">')[0]+'''<g text-anchor="middle">
<text class="music-tag tag-lyrics" x="450" y="35">Physiological markers</text>
<text class="music-descriptor" x="450" y="74">(Biometrics)</text>
<text class="music-tag tag-melody" x="188" y="675">Oxytocin inference</text>
<text class="music-descriptor" x="188" y="716"><tspan x="188">(Immersion SIX </tspan><tspan x="188" dy="36">Value score)</tspan></text>
<text class="music-tag tag-rhythm" x="712" y="675">Spectral fingerprint</text>
<text class="music-descriptor" x="712" y="716"><tspan x="712">(Light reflected </tspan><tspan x="712" dy="36">from skin)</tspan></text>
<rect class="oxtr-well" x="377" y="422" width="146" height="56" rx="28"/>
<text class="oxtr-label" x="450" y="461">Frisson</text></g></svg>'''

def learning():
    src=(SITE/'research/learning/music/index.html').read_text()
    head=src.split('<main',1)[0]
    head=re.sub(r'<title>.*?</title>', '<title>Frisson, electronic music and oxytocin · Universal Learning</title>',head)
    head=re.sub(r'<meta name="description"[^>]*>',f'<meta name="description" content="{QUESTION} Explore Universal Mind’s hypothesis.">',head)
    head=re.sub(r'<link rel="canonical"[^>]*>',f'<link rel="canonical" href="{BASE+LEARN}"><meta name="robots" content="index,follow">',head)
    head=re.sub(r'<link [^>]+/recommendations.css[^>]+>|<script [^>]+/recommendations.js[^>]+></script>','',head)
    head=head.replace('music.js?v=20261207-music-4','music.js?v=frisson-1230d').replace('</head>','<link rel="stylesheet" href="/informatics/research/learning/frisson/frisson.css?v=frisson-1230d"></head>')
    pause=re.search(r'<button class="network-motion".*?</button>',src).group()
    from build_music_learning import CHEVRON, study_card, category_tabs
    diagram=src[src.index('<div class="biology-map">'):src.index('<div class="biology-reader">')]
    immersion='https://www.getimmersion.com/the-science-of-value-measurement#:~:text=infer%20the%20release%20of%20oxytocin%20and%20dopamine'
    stages=[
        ('Frisson','When do you feel the chill?',
         '<p>The bass drops out. As the beat returns, a shiver runs down your arms. Tap when you feel it. That marks the moment we want to study.</p><p>Now imagine hearing the same drop again without the chill. What changes between those two moments?</p>'),
        ('Physiological markers','What changes in your body?',
         '<p>We compare individual heartbeats, breathing and tiny changes in sweat in the seconds around your tap.</p><p>You can feel a chill while your heart rate stays steady. A minute-long average can also hide a brief change.</p>'),
        ('Spectral fingerprint','Does your skin reflect light differently?',
         '<p>We look for a pattern in the colours of light reflected from your cheek. If the same pattern returns with each chill, we call it a candidate spectral fingerprint.</p><p>We also check whether a change in lighting, movement or your pulse explains it.</p>'),
        ('Oxytocin','Where does oxytocin fit?',
         f'<p><strong>Inference.</strong> We compare the timing of your chill with your <a href="{immersion}" target="_blank" rel="noopener noreferrer">Immersion SIX Value score</a>. Immersion uses subtle changes in heart rhythm to infer the release of oxytocin and dopamine. This gives us a non-invasive clue about timing.</p>'
         '<p><strong>Hormone.</strong> Additionally, do independent samples show a difference in oxytocin between listening periods with and without a chill?</p>'
         '<p><strong>Gene.</strong> Our research investigates whether OXTR gene transcription changes during frisson.</p>'),
    ]
    controls=panels=''
    for i,(label,title,copy) in enumerate(stages):
        controls+=f'<button type="button" data-biology="{i}" aria-pressed="{str(i==0).lower()}">{label}</button>'
        hidden=' hidden' if i else ''
        panels+=f'<article data-biology-panel="{i}"{hidden}><h3>{title}</h3>{copy}</article>'
    groups=[(g.lower().replace(' ','-'),g,{r['id'] for r in SOURCES if r['group']==g})
            for g in dict.fromkeys(r['group'] for r in SOURCES)]
    refs={r['id']:r for r in SOURCES}
    music=json.loads((SITE/'library-data/learning/music.json').read_text())
    shared={s['id']:s for s in music['studies']}
    matches={'dopamine':'salimpoor2011','intervention':'ferreri2019','slow':'ooishi2017'}
    cards=[]
    for r in SOURCES:
        key=r['id']
        study=dict(id=key,short=r['source'],journal=r['journal'],headline=r['title'],
                   title=r['publication'],reference=key,design=r['method'],result=r['finding'],
                   sample=r['group'],limitation=r['limit'],maskedRoles=r['method'],
                   detailLabel='Method',metrics=[dict(label='Timing',headline=r['timing'],
                   caption=r['limit'],sourceLocation=r['source'])])
        if key in matches:
            original=shared[matches[key]]
            for field in ['sample','duration','metrics','maskedRoles']:
                if field in original:
                    study[field]=original[field]
            study['detailLabel']='Design & masking'
        if key=='review':
            study['metrics']=[dict(label='Oxytocin',headline='17 studies',unit='studies',
                caption='How did oxytocin change with music?',sourceLocation=r['source'],
                values=[dict(label=name,value=n) for name,n in [('Increase',4),('Decrease',3),('No clear change',5),('Mixed results',5)]])]
        cards.append(study_card(study,refs,groups))
    body=f'''<main id="main" class="music-module fr">
<section class="hero music-hero"><p class="eyebrow">Universal Learning</p><h1>Frisson: Can electronic music influence oxytocin pathways?</h1><p class="hero-intro"><small>* {NOTE}</small></p></section>
<nav class="section-nav" aria-label="Module sections"><a href="#brain-body">Brain &amp; body</a><a href="#hypothesis">Our hypothesis</a><a href="#publications">The research</a></nav>
<section id="brain-body" class="section biology-section"><div class="section-intro"><h2>What happens when the beat returns?</h2><p>Follow a chill from the moment you feel it to the oxytocin question we want to test.</p></div><div class="biology-layout">{diagram}<div class="biology-reader"><div class="biology-buttons" role="group" aria-label="Explore the four stages">{controls}</div><div class="biology-panels">{panels}</div></div></div></section>
<section id="hypothesis" class="section hypothesis-section"><div class="section-intro"><h2>A Universal Mind hypothesis</h2><p>We think a chill during electronic music may coincide with oxytocin release. Can we recognise that moment in your body signals and the light reflected from your face?</p><p>Crimson Lab compares the same passage with and without a reported chill. We want to see which changes follow the chill and which follow the beat.</p></div>
<figure class="network-figure" data-network-playing="false">{triangle()}<figcaption><span>These are the links we want to test.</span>{pause}</figcaption></figure>
<details class="study-detail hypothesis-detail"><summary>Crimson Lab’s opening hypothesis {CHEVRON}</summary><div class="detail-content"><p>{QUESTION}</p><p>{link(PUBLIC+'#hypothesis','Read the original journal entry')}</p></div></details></section>
<section id="publications" class="section publication-section"><div class="section-intro"><h2>What have other researchers found?</h2><p>Researchers have linked dopamine release to musical pleasure. Oxytocin studies often compare samples taken minutes apart. Our question is what happens at the moment of a chill.</p></div>
<div class="outcome-tabs" role="group" aria-label="Research category">{category_tabs(groups)}</div><p id="music-research-count" data-unit="source" role="status" aria-live="polite">All research · {len(cards)} sources</p>
<div class="study-grid" id="music-studies">{''.join(cards)}</div>
<details class="study-detail"><summary>Download the research {CHEVRON}</summary><div class="detail-content">{buttons('frisson')}</div></details></section></main></body></html>'''
    write(SITE/'research/learning/frisson/index.html',head+body)
    library=SITE/'research/learning/index.html'
    s=library.read_text()
    card=f'''<!-- CRIMSON CARD --><a class="module-card fr-card" href="{LEARN}"><div class="module-art"><svg aria-hidden="true" class="sound-art" viewBox="0 0 600 350" style="height:98%;width:66%;top:3%;right:-6%;opacity:.88"><defs><linearGradient id="fr-line"><stop stop-color="#51dccb"/><stop offset=".5" stop-color="#ff88ab"/><stop offset="1" stop-color="#ba9aff"/></linearGradient></defs><g fill="none" stroke="url(#fr-line)" stroke-width="2"><path d="M300 34 136 304H464Z M300 34V215L136 304 M300 215 464 304"/><path d="M300 139 366 177V253L300 291 234 253V177Z"/><path d="M136 304 300 139 464 304 234 177 300 34 366 177 136 304" opacity=".55"/></g><circle cx="300" cy="34" r="7" fill="#ff88ab"/><circle cx="464" cy="304" r="7" fill="#ba9aff"/><circle cx="136" cy="304" r="7" fill="#51dccb"/><circle cx="300" cy="215" r="9" fill="#ffcf67"/></svg><span class="module-tag">Universal Mind hypothesis</span><span class="module-number" style="font-size:clamp(48px,10vw,143px);top:36%">Frisson<sup style="font-size:.43em">*</sup></span></div><div class="module-card-copy"><div><h3>Can electronic music influence oxytocin pathways?</h3><p>* {NOTE}</p><p>What changes when the beat returns?</p></div><span class="module-cta">Explore the hypothesis ↗</span></div></a><!-- /CRIMSON CARD -->'''
    s=re.sub(r'<!-- CRIMSON CARD -->.*?<!-- /CRIMSON CARD -->','',s,flags=re.S)
    assert '</section><!-- MUSIC END -->' in s
    write(library,s.replace('</section><!-- MUSIC END -->',card+'</section><!-- MUSIC END -->',1))


def discovery():
    # Run again after the reading room, wiki and chapter exports are rebuilt.
    def insert(name,tag,anchor,body,before=False):
        page=SITE/name
        start,end=f'<!-- {tag} -->',f'<!-- /{tag} -->'
        content=re.sub(re.escape(start)+'.*?'+re.escape(end)+'\n?', '',page.read_text(),flags=re.S)
        assert anchor in content,(name,anchor)
        chunk=start+body+end+'\n'
        write(page,content.replace(anchor,chunk+anchor if before else anchor+chunk,1))

    note=f'<small>* {NOTE}</small>'
    learn=link(LEARN,'Frisson* and oxytocin pathways in electronic music')
    reading=link(CHAPTER,'Frisson* · Sound chapter 9')
    journal=link(PUBLIC,'Crimson Research Journal')
    hypothesis=link(PUBLIC+'#hypothesis','Opening hypothesis')
    downloads=' · '.join(link(url,label) for url,label in zip(exports('crimson').values(),['JSON','CSV','Markdown']))
    companion=f'<h3>{journal}</h3><p>{hypothesis} · {downloads}</p><p>Follow four stages from a reported chill to body signals, patterns in reflected light and the proposed link to oxytocin.</p>'
    index=SITE/'read/index.html'
    write(index,index.read_text().replace('through five modules: music,','through six modules including music, the electronic music hypothesis,'))
    insert('read/index.html','CRIMSON LEARNING','</section><section id="crimson"',f'<p>{learn}<br>{note}</p><p>{reading}</p>',True)
    insert('read/index.html','PUBLIC JOURNAL','</section><section id="study-downloads">',companion,True)
    method=f"""<section><p class="eyebrow">Crimson Lab</p><h2>Can we identify the moment someone feels musical chills?</h2>
<p><strong>Method in development.</strong> We built a way for listeners to mark a chill during electronic music and a test for the effect of screen lighting on camera readings. We are investigating whether changes in body signals and reflected light coincide with these reports. The link to oxytocin remains a hypothesis.</p>
<p class="record-links">{journal} · {hypothesis} · {downloads}</p></section>"""
    insert('read/experiments/index.html','PUBLIC JOURNAL','</main>',method,True)
    for page in ['chapters/connect.html','connect.html']:
        insert(page,'PUBLIC JOURNAL','<h2>Work with the data</h2>',f'<p>{journal} · {downloads}</p>')
    listing='\n'.join(f'- [{label}]({BASE+url})' for label,url in [(PUBLIC,'Journal HTML'),(PUBLIC+'#hypothesis','Opening hypothesis'),*zip(exports('crimson').values(),['Journal JSON','Journal CSV','Journal Markdown'])])
    topic=f"""### Electronic music and frisson*

* {NOTE}

- [Universal Mind’s electronic music and oxytocin hypothesis]({BASE+LEARN})
- [Frisson in Sound chapter 9]({BASE+CHAPTER})
- [Reading list JSON]({BASE+exports('frisson')['json']}) · [CSV]({BASE+exports('frisson')['csv']}) · [Markdown]({BASE+exports('frisson')['md']})
"""
    public=f"""### Crimson Research Journal

Follow the four stages from frisson* through physiological markers and spectral fingerprints to oxytocin pathway inference. Crimson uses the Immersion SIX Value score for non-invasive oxytocin inference. Hormone release and OXTR transcription remain separate research questions.

* {NOTE}

{listing}

Read the current public summaries in any format. JSON uses crimson.public.v1, with an updated date, stages and entries. Each entry has a stable ID, date, stage, type, question, progress, limitation and next step. Re-fetch the full list for changes. Keep plans and hypotheses separate from findings.
"""
    insert('llms.txt','CRIMSON LEARNING','## Crimson Lab','\n'+topic+'\n',True)
    insert('llms.txt','PUBLIC JOURNAL','## Classical and quantum research','\n'+public+'\n',True)
    insert('exports/README.md','CRIMSON PUBLIC','\n','\n'+topic+'\n'+public+'\n')
    sitemap=ROOT/'sitemaps/informatics-records.xml'
    xml=sitemap.read_text()
    xml=re.sub(r'\s*<url><loc>'+re.escape(BASE+READ)+r'</loc></url>', '', xml)
    for path in (LEARN,PUBLIC):
        if BASE+path+'</loc>' not in xml:
            xml=xml.replace('</urlset>',f'  <url><loc>{BASE+path}</loc></url>\n</urlset>')
    write(sitemap,xml)
    report=ROOT/'research/informatics/discovery-20261026/build.json'
    data=json.loads(report.read_text())
    data['pages']=len(list((SITE/'read').rglob('*.html')))
    for name in ['read/frisson/index.html','read/crimson/index.html']:
        if name not in data['canonicalPaths']:
            data['canonicalPaths'].append(name)
    write(report,json.dumps(data,indent=2,ensure_ascii=False)+'\n')

if __name__=='__main__':
    import sys
    if '--discovery' not in sys.argv:
        research_chapter()
        learning()
    sources()
    seed_journal()
    discovery()
