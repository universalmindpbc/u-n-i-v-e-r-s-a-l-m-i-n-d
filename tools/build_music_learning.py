"""Build Music with the shared Learning study cards and the original I AM radar."""
import csv, html, json, re, hashlib, shutil
from music_recommendations import recommendation_circle
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'Informatics/research/learning'
DATA=ROOT/'Informatics/library-data/learning'
E=lambda s:html.escape(str(s),quote=True)
VERSION='20261207-music-4'
# Presentation groups reuse the studies already selected for this module.
RESEARCH_GROUPS=[
    ('mental-health','Mental health',{'chlan2013','erkkila2011','brandes2009','fancourt2016','kakar2023'}),
    ('pain-recovery','Pain & recovery',{'simcock2008','nowak2020','nilsson2001'}),
    ('brain-memory','Brain & memory',{'sarkamo2008','salimpoor2011','ferreri2019'}),
    ('autonomic','Autonomic',{'han2010','vickhoff2013','ooishi2017'}),
    ('hormones-immunity','Hormones & immunity',{'koelsch2011','nilsson2005','ooishi2017','kreutz2004','conrad2007'}),
    ('gene-expression','Gene expression',{'kanduri2015','bittman2005'}),
]
ARROW='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>'
CHEVRON='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>'

def graph(id='music-network',interactive=False):
    points=[(450,100),(150,620),(750,620),(450,326),(357,380),(543,380),(420,408),(480,408),(450,451),(357,488),(543,488),(450,542)]
    edges=[(0,1),(0,2),(0,3),(0,4),(0,5),(1,2),(1,4),(1,9),(1,11),(2,5),(2,10),(2,11),(3,4),(3,5),(3,6),(3,7),(4,6),(4,9),(5,7),(5,10),(6,7),(6,8),(6,9),(7,8),(7,10),(8,9),(8,10),(8,11),(9,11),(10,11)]
    outline={(0,1),(0,2),(1,2),(3,4),(3,5),(4,9),(5,10),(9,11),(10,11)}
    outer={(0,1):'lyrics-melody',(0,2):'lyrics-rhythm',(1,2):'melody-rhythm'}
    paths=''.join(f'<line class="{"network-outline" if (a,b) in outline else "network-link"}" stroke="url(#{id}-{outer.get((a,b),"hex")})" x1="{points[a][0]}" y1="{points[a][1]}" x2="{points[b][0]}" y2="{points[b][1]}"/>' if (a,b) in outline else f'<line class="network-link" x1="{points[a][0]}" y1="{points[a][1]}" x2="{points[b][0]}" y2="{points[b][1]}"/>' for a,b in edges)
    roles={0:'lyrics',1:'melody',2:'rhythm',3:'gold',9:'melody',10:'rhythm'}
    dots=''.join(f'<circle class="node-{roles.get(i,"quiet")}" cx="{x}" cy="{y}" r="{10 if i in [0,1,2] else 7 if i in [3,9,10] else 3}"/>' for i,(x,y) in enumerate(points))
    gradients=''
    for key,a,b,ca,cb in [('lyrics-melody',0,1,'lyrics','melody'),('lyrics-rhythm',0,2,'lyrics','rhythm'),('melody-rhythm',1,2,'melody','rhythm')]:
        gradients+=f'<linearGradient id="{id}-{key}" gradientUnits="userSpaceOnUse" x1="{points[a][0]}" y1="{points[a][1]}" x2="{points[b][0]}" y2="{points[b][1]}"><stop class="stop-{ca}"/><stop offset="1" class="stop-{cb}"/></linearGradient>'
    gradients+=f'<linearGradient id="{id}-hex" gradientUnits="userSpaceOnUse" x1="357" y1="326" x2="543" y2="542"><stop class="stop-gold"/><stop offset=".5" class="stop-melody"/><stop offset="1" class="stop-rhythm"/></linearGradient>'
    routes=[('gold',[8,6,3],.04,.28),('melody',[8,6,4],.04,.28),('melody',[8,9],.04,.28),('gold',[8,11],.04,.28),('rhythm',[8,10],.04,.28),('rhythm',[8,7,5],.04,.28),('lyrics',[3,0],.32,.56),('lyrics',[4,0],.32,.56),('melody',[9,1],.32,.56),('melody',[11,1],.32,.56),('rhythm',[10,2],.32,.56),('rhythm',[5,2],.32,.56),('melody',[0,1],.58,.72),('rhythm',[1,2],.72,.86),('lyrics',[2,0],.86,1)]
    particles=''.join(f'<g class="network-particle node-{colour}" data-network-route="{" ".join(f"{points[i][0]},{points[i][1]}" for i in indices)}" data-window="{a},{b}" opacity="0"><circle class="particle-glow" r="17"/><circle class="particle-core" r="6"/></g>' for colour,indices,a,b in routes)
    halos=''.join(f'<circle class="node-halo node-{colour}" data-network-node="{colour}" cx="{points[i][0]}" cy="{points[i][1]}" r="22"/>' for i,colour in [(0,'lyrics'),(1,'melody'),(2,'rhythm')])
    return f'''<svg class="music-network" viewBox="0 0 900 730" role="img" aria-labelledby="{id}-title {id}-desc">
<title id="{id}-title">Music and gene networks: Universal Mind’s hypothesis</title><desc id="{id}-desc">Rose Lyrics and SLC6A4 at the top, teal Melody and NMDA at lower left, violet Rhythm and DRD2 at lower right. Gold OXTR connects the centre to the hexagon, then the outer triangle. Light travels between the musical nodes. Gene positions are fixed; motion illustrates the hypothesis.</desc>
<defs>{gradients}<radialGradient id="{id}-glow"><stop class="stop-gold" stop-opacity=".18"/><stop offset="1" class="stop-gold" stop-opacity="0"/></radialGradient></defs>
<ellipse class="network-wash" cx="450" cy="448" rx="190" ry="170" fill="url(#{id}-glow)"/>
<g class="network-edges">{paths}</g>
<path class="hex-aura" d="M450 326 357 380 357 488 450 542 543 488 543 380Z"/>
<g class="network-halos" aria-hidden="true">{halos}<circle class="hub-halo" cx="450" cy="451" r="48"/></g>
<g class="network-flow" aria-hidden="true">{particles}</g><g class="network-dots">{dots}</g>
<g text-anchor="middle"><text class="music-tag tag-lyrics" x="450" y="32">Lyrics</text><text class="music-descriptor" x="450" y="52">Meaning &amp; emotion</text><text class="gene-tag" x="450" y="78">SLC6A4 [1]</text><text class="music-tag tag-melody" x="150" y="665">Melody</text><text class="music-descriptor" x="150" y="692">Memory &amp; learning</text><text class="gene-tag" x="150" y="718">NMDA / GRIN [2]</text><text class="music-tag tag-rhythm" x="750" y="665">Rhythm</text><text class="music-descriptor" x="750" y="692">Movement &amp; reward</text><text class="gene-tag" x="750" y="718">DRD2 [3]</text><text class="inner-gene tag-gold" x="450" y="299">IL6 [4]</text><text class="inner-gene tag-melody" x="286" y="490">DOCK2 [5]</text><text class="inner-gene tag-rhythm" x="620" y="490">NR3C1 [6]</text><rect class="oxtr-well" x="388" y="422" width="124" height="52" rx="26"/><text class="oxtr-label" x="450" y="458">OXTR</text><text class="gene-tag" x="450" y="574">Connection [7]</text><text class="immune-caption" x="450" y="246">Immunity<tspan x="450" dy="23">inflammation · stress</tspan></text></g></svg>'''

def radar():
    original=ROOT/'i  a m'
    source=(original/'technology-citizen-needs.html').read_text()
    stage=source[source.index('      <section class="inference-stage"'):source.index('      <div data-global-nav-host>')]
    stage=re.sub(r'<button class="tensor-kernel-close".*?</button>', '<button class="tensor-kernel-close" type="button" data-tensor-close aria-label="Return to needs radar">Needs radar</button>', stage, count=1, flags=re.S)
    stage=stage.replace('aria-label="Tensor kernel architecture"','aria-label="Needs and song meaning"')
    dest=OUT/'music/iam';dest.mkdir(exist_ok=True)
    hashes={}
    for filename in ['technology-citizen-needs.css','technology-citizen-needs.js']:
        raw=(original/filename).read_bytes();(dest/filename).write_bytes(raw);hashes[filename]=hashlib.sha256(raw).hexdigest()
    (OUT/'music/needs.html').write_text(f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,follow"><title>How we understand your needs</title><link rel="stylesheet" href="iam/technology-citizen-needs.css?v={hashes['technology-citizen-needs.css'][:12]}"><link rel="stylesheet" href="needs.css?v={VERSION}"></head><body class="learning-radar"><main class="technology-shell"><div class="needs-video-backdrop" aria-hidden="true"><video id="needs-film" muted playsinline loop preload="none" tabindex="-1" data-src="https://rmu.universalmind.tv/rihanna-global-citizen-loop.mp4"></video></div><button class="needs-motion" type="button" aria-label="Pause background video" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="pause-icon" d="M9 5v14M15 5v14"/><path class="play-icon" d="m8 5 11 7-11 7z"/></svg></button><div class="radar-toolbar"><p class="radar-instruction">Explore a colour to discover the needs within it.</p><p class="framework-instruction">How the needs in your life connect with the story in a song.</p><button type="button" data-tensor-open aria-controls="tensor-kernel-overlay">Needs &amp; song meaning</button></div>{stage}</main><script src="iam/technology-citizen-needs.js?v={hashes['technology-citizen-needs.js'][:12]}"></script><script src="needs.js?v={VERSION}"></script></body></html>''')
    return hashes

def chart(metric):
    rows=''; values=metric.get('values',[])
    if values:
        maximum=100 if metric['unit']=='%' else max(abs(v['value']) for v in values)*1.08
        for v in values:
            rows+=f'<div class="bar-row"><div><span>{E(v["label"])}</span><strong>{v["value"]:g} <small>{E(metric["unit"])}</small></strong></div><div class="bar-track"><span style="width:{abs(v["value"])/maximum*100:.3f}%"></span></div></div>'
    return f'<div class="chart-headline">{E(metric["headline"])}</div><p class="chart-caption">{E(metric["caption"])}</p><div class="bars">{rows}</div><p class="chart-note">{E(metric.get("note",""))}</p>'

def study_card(s,refs,groups=RESEARCH_GROUPS):
    m=s['metrics'][0]
    extra=''.join(f'<p><strong>{E(t["headline"])}</strong> — {E(t["caption"])} {E(t.get("note",""))}</p>' for t in s['metrics'][1:])
    repo=f' · <a href="/informatics/research/?collection=sound&amp;record={E(s["repositoryId"])}">Research record</a>' if s.get('repositoryId') else ''
    return f'''<article class="study-card" id="study-{s['id']}" data-study="{s['id']}" data-research-groups="{E(' '.join(key for key,_,ids in groups if s['id'] in ids))}"><div class="study-story"><p class="eyebrow">{E(s['short'])} / {E(s['journal'])}</p><p class="study-design">{E(s['design'])}</p><h3>{E(s['headline'])}</h3><p>{E(s['result'])}</p><div class="study-meta"><span>{E(s['sample'])}</span><span>{E(s.get('duration',''))}</span></div></div><div class="study-chart"><div class="chart-controls single-measure">{E(m['label'])}</div><div class="chart-output">{chart(m)}</div></div><details class="study-detail"><summary>Study details &amp; original publication {CHEVRON}</summary><div class="detail-content"><p><strong>{E(s.get('detailLabel','Design & masking'))}.</strong> {E(s['maskedRoles'])}</p><p>{E(s['limitation'])}</p><p class="source-status">{E(m.get('sourceLocation','Original publication, results.'))} {E(m.get('calculation',''))} {E(m.get('test',''))}</p>{extra}<p class="publication-title">{E(s['title'])}</p><p><a href="{E(refs[s['reference']]['url'])}" target="_blank" rel="noopener noreferrer">Read the original publication {ARROW}</a>{repo}</p></div></details></article>'''

def category_tabs(groups=RESEARCH_GROUPS):
    return '<button type="button" data-research-category="all" aria-controls="music-studies" aria-pressed="true">All research</button>'+''.join(f'<button type="button" data-research-category="{key}" aria-controls="music-studies" aria-pressed="false">{E(label)}</button>' for key,label,_ in groups)

def build(*_):
    d=json.loads((DATA/'music.json').read_text()); refs={r['id']:r for r in d['references']}
    def link(key):
        r=refs[key];return f'<a href="{E(r["url"])}" target="_blank" rel="noopener noreferrer">{E(r["title"])}</a>'
    foundations=''
    order=['message','learning','movement','inflammation','trauma','stress','connection']
    hubs={h['id']:h for h in d['hubs']}
    for n,key in enumerate(order,1):
        h=hubs[key]
        foundations+=f'<li><strong>[{n}] {E(h["gene"])} · {E(h["role"])}</strong><p>{E(h["foundation"])} {E(h["boundary"])}</p><p class="source-links">'+ ' · '.join(link(k) for k in h['refs'])+'</p></li>'
    cards=[study_card(s,refs) for s in d['studies']]
    category_buttons=category_tabs()
    # Reuse the established Learning anatomy drawing, with music-specific annotations.
    source=(ROOT/'tools/build-learning.py').read_text()
    anatomy=re.search(r'<svg class="anatomy".*?</svg>',source,re.S).group()
    anatomy=anatomy.replace('Illustrative human silhouette marking brain, salivary, cardiovascular and cellular research areas','Brain, heart and cellular systems involved in responses to music')
    body=f'''<main id="main" class="music-module">
<section class="hero music-hero"><p class="eyebrow">Universal Learning</p><h1>Music.</h1><p class="hero-intro">A song can change your mood, bring back a memory or make you move. Those experiences involve your brain and your body. Let’s explore how.</p></section>
<nav class="section-nav" aria-label="Module sections"><a href="#brain-body">Brain &amp; body</a><a href="#hypothesis">Music &amp; genes</a><a href="#recommendations">How we recommend music</a><a href="#needs">Your needs</a><a href="#publications">The research</a></nav>
<section id="brain-body" class="section biology-section"><div class="section-intro"><h2>How does music affect us?</h2><p>Select a connection to explore what happens in the brain and body.</p></div><div class="biology-layout"><div class="biology-map">{anatomy}<span class="map-label map-brain">Brain</span><span class="map-label map-heart">Body</span><span class="map-label map-cell">Cells</span></div><div class="biology-reader"><div class="biology-buttons" role="group" aria-label="Explore music and biology">{''.join(f'<button type="button" data-biology="{i}" aria-pressed="{str(i==0).lower()}">{E(p["label"])}</button>' for i,p in enumerate(d['biology']))}</div><div class="biology-panels">{''.join(f'<article data-biology-panel="{i}" {"hidden" if i else ""}><h3>{E(p["title"])}</h3><p>{E(p["text"])}</p><a class="text-link" href="#study-{p["study"]}">See the study {ARROW}</a></article>' for i,p in enumerate(d['biology']))}</div></div></div></section>
<section id="hypothesis" class="section hypothesis-section"><div class="section-intro"><h2>Can music affect our genes?</h2><p>Cells can change how actively they use genes. Early music studies have measured some of these changes. This is called <strong>gene expression</strong>.</p><p>We hypothesise that <strong>lyrics, melody and rhythm</strong> connect meaning, memory and movement with wider biological networks. These are the gene pathways we want to investigate.</p></div><figure class="network-figure" data-network-playing="false">{graph()}<figcaption><span>Universal Mind’s hypothesis. Lines and motion illustrate proposed connections.</span><button class="network-motion" type="button" aria-label="Pause diagram animation" aria-pressed="false" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path class="pause-icon" d="M9 5v14M15 5v14"/><path class="play-icon" d="m8 5 11 7-11 7z"/></svg><span>Pause animation</span></button></figcaption></figure><details class="study-detail hypothesis-detail" id="gene-foundations"><summary>What do the gene names mean? {CHEVRON}</summary><div class="detail-content"><p>Each name is a starting point for a larger network. NMDA names a receptor family; GRIN genes encode its parts. OXTR sits at the centre of our model as a hypothesis about connection.</p><ol class="hub-foundations">{foundations}</ol><p><strong>Gene expression and the epigenome.</strong> Expression describes genes being read. Epigenetic regulation helps control that reading without changing the DNA sequence. A change in expression alone does not establish an epigenetic change. {link('kanduri')}</p><p>Our proposed research uses UCLA’s <strong>TELiS</strong> to investigate regulatory motifs associated with gene-expression changes. It infers candidate transcription-factor activity; it does not directly measure binding or DNA methylation. {link('telis')}</p></div></details></section>
{recommendation_circle()}
<section id="needs" class="section needs-section"><div class="section-intro"><h2>How we understand your needs</h2><p>Your check-in helps identify what matters to you. AI uses this context to look for music whose story and lyrics connect with those needs.</p></div><iframe class="needs-frame" id="needs-frame" src="needs.html?v={VERSION}" title="Interactive needs radar and song meaning framework" loading="lazy"></iframe></section>
<section id="publications" class="section publication-section"><div class="section-intro"><h2>What does the research say?</h2><p>Music has been studied in everyday life, therapy and hospitals. Explore the findings, who took part and how each study was tested.</p></div><div class="outcome-tabs" role="group" aria-label="Research category">{category_buttons}</div><p id="music-research-count" role="status" aria-live="polite">All research · {len(cards)} studies</p><div class="study-grid" id="music-studies">{''.join(cards)}</div><details class="study-detail"><summary>Reading the results &amp; exploring the full research {CHEVRON}</summary><div class="detail-content"><p>Percentages describe the comparison named on each card. A change in a symptom score is different from the percentage of people who improved. Where a reliable percentage is unavailable, the finding stays in plain language.</p><p>Randomisation assigns groups by chance. Single-blind and double-blind labels describe masking; each study’s details identify who knew the allocation. Results from hospital patients, healthy volunteers and laboratory studies answer different questions.</p><p><a href="/informatics/research/?collection=sound&amp;chapter=2#topic-vii">Music, physiology &amp; mental health · Sound Chapter 2</a> · <a href="/informatics/research/?collection=sound&amp;chapter=3">Music &amp; gene expression · Chapter 3</a></p><p><a href="/informatics/library-data/learning/music.json">Module data · JSON</a> · <a href="/informatics/library-data/learning/music-studies.csv">Study register · CSV</a> · <a href="/informatics/library-data/learning/music-outcomes.csv">Chart data · CSV</a></p></div></details></section></main>'''
    existing=(OUT/'music/index.html').read_text()
    header=re.search(r'<header class="site-head">.*?</header>',existing,re.S).group()
    footer=re.search(r'<footer class="site-foot">.*?</footer>',existing,re.S).group()
    doc=f'''<!doctype html><html lang="en" data-reading-background="white"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><script src="/informatics/research/learning/learning-shell.js?v=20261205-masthead"></script><title>Music · Brain, body &amp; wellbeing · Universal Learning</title><meta name="description" content="How music affects the brain, body and gene regulation. Explore human needs, song meaning and peer-reviewed research in clear visual explanations."><link rel="canonical" href="https://universalmind.tv/informatics/research/learning/music/"><link rel="icon" href="/vogue/iam/favicon.png"><link rel="stylesheet" href="/informatics/research/learning/learning.css?v=20261205-masthead"><link rel="stylesheet" href="/informatics/research/learning/music/music.css?v={VERSION}"><link rel="stylesheet" href="/informatics/research/learning/music/recommendations.css?v=20261208-circle-6"><script defer src="/informatics/research/learning/music/recommendations.js?v=20261208-circle-6"></script><script src="/informatics/library-theme.js?v=white-20261125"></script><script defer src="/informatics/research/learning/music/music.js?v={VERSION}"></script></head><body><a class="skip" href="#main">Skip to content</a><div class="library-ambience" aria-hidden="true"><video id="library-film" muted playsinline loop preload="none" tabindex="-1" data-src="https://rmu.universalmind.tv/rihanna-global-citizen-loop.mp4"></video></div>{header}{body}{footer}<noscript><style>[data-biology-panel][hidden]{{display:block!important}}.biology-buttons,.outcome-tabs{{display:none}}</style></noscript></body></html>'''
    (OUT/'music/index.html').write_text(doc)
    radar()
    library=OUT/'index.html';s=library.read_text();s=re.sub(r'<!-- MUSIC START -->.*?<!-- MUSIC END -->','',s,flags=re.S)
    wave='<svg class="sound-art" viewBox="0 0 600 350" aria-hidden="true"><path d="M20 175h40l15-22 20 44 20-95 20 145 20-175 20 205 20-145 20 80 20-35 20 5 20-42 20 96 20-143 20 180 20-222 20 195 20-102 20 50 20-23h55"/></svg>'
    card=f'''<!-- MUSIC START --><section class="section library-section music-library-section"><div class="library-section-heading"><h2>Music.</h2><p>The heart of Universal Mind.</p></div><a class="module-card music-library-card" href="/informatics/research/learning/music/"><div class="module-art">{wave}<span class="module-number">Music.</span><span class="module-tag">Brain / Body / Wellbeing</span></div><div class="module-card-copy"><div><h3>How music affects us.</h3><p>Explore the biology, human needs and research.</p></div><span class="module-cta">Explore music {ARROW}</span></div></a></section><!-- MUSIC END -->'''
    s=s.replace('<section class="section library-section">',card+'<section class="section library-section">',1)
    s=re.sub(r'<link rel="stylesheet" href="/informatics/research/learning/music/music.css[^>]*>','',s)
    s=s.replace('</head>',f'<link rel="stylesheet" href="/informatics/research/learning/music/music.css?v={VERSION}"></head>');library.write_text(s)
    idx=json.loads((DATA/'index.json').read_text());idx['modules']=[dict(id='005',slug='music',title='Music',subtitle='Brain. Body. Wellbeing.',researchAnalyses=len(d['studies']),url='/informatics/research/learning/music/',status='available')]+[m for m in idx['modules'] if m['slug']!='music'];(DATA/'index.json').write_text(json.dumps(idx,ensure_ascii=False,indent=2)+'\n')
    with (DATA/'music-studies.csv').open('w',newline='') as f:
        w=csv.writer(f);w.writerow(['study_id','title','journal','sample_size','sample','design','blinding','masked_roles','categories','finding','interpretation','source_url'])
        for s in d['studies']:w.writerow([s['id'],s['title'],s['journal'],s['sampleSize'],s['sample'],s['design'],s['blinding'],s['maskedRoles'],'; '.join(s['categories']),s['result'],s['limitation'],refs[s['reference']]['url']])
    with (DATA/'music-outcomes.csv').open('w',newline='') as f:
        w=csv.writer(f);w.writerow(['study_id','measure','kind','group','value','unit','ci_lower','ci_upper','note','source_url'])
        for s in d['studies']:
            for m in s['metrics']:
                for v in m.get('values',[dict(label=m['label'],value=m.get('value'))]):w.writerow([s['id'],m['label'],m['kind'],v['label'],v['value'],m['unit'],*m.get('ci',['','']),m['note'],refs[s['reference']]['url']])
    print(json.dumps(dict(module='music',studies=len(d['studies']),references=len(refs))))
if __name__=='__main__':build()
