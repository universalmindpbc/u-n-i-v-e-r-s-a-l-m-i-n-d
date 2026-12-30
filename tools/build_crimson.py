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
     'We defined two questions. Does oxytocin change around reported chills? Separately, does activity of OXTR, the oxytocin receptor gene, change? We plan to start with the Immersion SIX Value score.',
     'The score uses heart rhythm. Agreement with another heart signal cannot establish oxytocin release or gene activity.',
     'Look for a repeatable pattern. A later test needs independent hormone measurements and separate evidence of OXTR activity.'),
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
    items=[(LEARN,'Learning'),(READ,'Research collection'),(PUBLIC,'Research journal'),(LAB,'Crimson Lab')]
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

def sources():
    groups=list(dict.fromkeys(x['group'] for x in SOURCES))
    title='Frisson · Physiology and neurochemistry'
    desc='Explore musical chills, goosebumps, dopamine, oxytocin and the timing of a body response.'
    nav=''.join(link('#group-'+str(i),g) for i,g in enumerate(groups,1))
    body=f'''<section class="lead"><div><p class="kicker">Universal Research · Sound</p><h1>Frisson<sup>*</sup></h1>
<p class="deck">Physiology and neurochemistry</p><p class="note">* {NOTE}</p></div>
<div><p class="intro">What happens in the seconds around a chill?</p>
<p>One listener feels a shiver. Another sees goosebumps. A hormone sample may come minutes later. These {len(SOURCES)} sources show what each method can tell us.</p>{buttons('frisson')}</div></section>
<nav class="topics" aria-label="Research topics">{nav}</nav>'''
    md=[f'# {title}',NOTE,desc,BASE+READ]
    for i,g in enumerate(groups,1):
        body+=f'<section class="topic" id="group-{i}"><h2><small>{i:02d}</small>{h(g)}</h2><div>'
        md.append('## '+g)
        for r in (r for r in SOURCES if r['group']==g):
            body+=f'''<article id="{r['id']}"><p class="meta">{h(r['source'])}</p><h3>{h(r['title'])}</h3>
<p class="timing">{h(r['method'])} · {h(r['timing'])}</p><p>{h(r['finding'])}</p>
<p class="limit"><strong>Limit</strong> {h(r['limit'])}</p><a class="source" href="{h(r['url'])}" target="_blank" rel="noopener noreferrer">Read source <span aria-hidden="true">↗</span></a></article>'''
            md.extend(['### '+r['title'],f"[{r['source']}]({r['url']})",r['method']+' · '+r['timing'],r['finding'],'**Limit** '+r['limit']])
        body+='</div></section>'
    body+=f'<section class="end"><p class="kicker">A Universal Mind hypothesis</p><h2>{QUESTION}</h2>{link(LEARN,"Explore the animated hypothesis")}{link(PUBLIC+"#hypothesis","Follow the investigation")}</section>'
    write(SITE/'read/frisson/index.html',reading_page('frisson',title,desc,READ,body))
    save_exports('frisson',dict(title=title,definition=NOTE,html=BASE+READ,sources=SOURCES),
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
<p>{link(LEARN,'Explore the animated hypothesis')} · {link(READ,'Read the evidence')}</p></div></section>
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
    svg=re.sub(r'<title .*?</desc>', '''<title id="frisson-network-title">Frisson and the oxytocin hypothesis</title><desc id="frisson-network-desc">At the centre is a reported musical chill. The top represents biometrics, the lower right represents light reflected from the face and the lower left represents an indirect oxytocin comparison using the Immersion SIX Value score.</desc>''',svg,flags=re.S)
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
    head=head.replace('music.js?v=20261207-music-4','music.js?v=20261230-network').replace('</head>','<link rel="stylesheet" href="/informatics/research/learning/frisson/frisson.css?v=1230b"></head>')
    pause=re.search(r'<button class="network-motion".*?</button>',src).group()
    body=f'''<main id="main" class="music-module fr">
<section class="fr-hero" id="hypothesis"><div>
<p class="eyebrow">A Universal Mind hypothesis</p>
<h1>Frisson<sup>*</sup></h1>
<p class="fr-note">* {NOTE}</p>
<h2>Can electronic music influence oxytocin pathways?</h2>
<p>The bass falls away. Tension builds. As the beat returns, you feel a shiver. We want to know whether oxytocin changes around that moment, and whether light reflected from your face can help us recognise it.</p>
<a class="fr-arrow" href="#four-stages">Explore the four stages ↓</a></div>
<figure class="network-figure" data-network-playing="false">{triangle()}
<figcaption><span>The lines show the links we want to test.</span>{pause}</figcaption></figure></section>
<section class="fr-block" id="four-stages"><div><p class="eyebrow">Inside Crimson Lab</p>
<h2>One moment.<br> Four questions.</h2><p>Imagine hearing the same passage twice. You feel a chill the first time. The second time, the drop arrives without one. Comparing those moments helps us separate your response from the sound itself.</p></div>
<div class="fr-steps">
<details open><summary><b>01</b>When do you feel it?</summary><div>
<p>Tap when the wave of frisson begins. Your tap marks the report. The sensation may start a little earlier.</p>
<p>In an <a href="{READ}#drop">electronic dance music study</a>, the skin responded more strongly during the drop. We still need the listener to tell us whether that moment felt like a chill.</p></div></details>
<details><summary><b>02</b>What changes in your body?</summary><div>
<p>Line up individual heartbeats, breathing and tiny changes in sweat with the tap. Compare the seconds before and after it. A chill can happen without a spike in heart rate.</p>
<p>Heart rate variability describes how the gaps between several beats vary. A minute-long average can hide the timing we want. <a href="{READ}#heart">Explore the timing studies</a></p></div></details>
<details><summary><b>03</b>Does your face reflect light differently?</summary><div>
<p>We call a repeatable pattern across colours a spectral fingerprint. Crimson estimates a range of colours from a standard camera. A specialised camera can measure the light directly. We plan to compare the two.</p>
<p>We first need to rule out changes in lighting, head position and pulse. A pattern alone cannot identify a hormone. <a href="/informatics/read/hyperspectral/index.html">Explore the optical research</a></p></div></details>
<details><summary><b>04</b>Where does oxytocin fit?</summary><div>
<p>We start by comparing the timing with the <a href="https://apps.apple.com/us/app/six-emotional-fitness-tracker/id6449885349" target="_blank" rel="noopener">Immersion SIX Value score</a>. It draws on heart rhythm, so two matching traces may reflect the same heartbeat. The score gives us an indirect clue.</p>
<p><strong>Hormone.</strong> Do independent samples show a difference in oxytocin between listening periods with and without a chill?</p>
<p><strong>Receptor gene.</strong> OXTR contains the instructions for the receptor that responds to oxytocin. Finding out whether cells copy those instructions into RNA takes a separate test. <a href="{READ}#measure">What hormone samples can tell us</a></p></div></details>
</div></section>
<section class="fr-block"><div><p class="eyebrow">The evidence so far</p><h2>Two different clocks.</h2></div>
<div><p><strong>Seconds.</strong> Researchers can time visible goosebumps and changes in skin response. A <a href="{READ}#skin">fast skin response</a> rose one to three seconds after goosebumps appeared in one study.</p>
<p><strong>Minutes.</strong> A <a href="{READ}#slow">piano listening study</a> found higher oxytocin in saliva after 20 minutes of slow music. Samples taken that far apart leave the moment of a chill unresolved.</p>
<p><strong>Our test.</strong> If the face and body signals repeat with every drop, even when there is no chill, they tell us more about the music than the chill. If they track the chill, the oxytocin link still needs independent evidence.</p>
</div></section>
<nav class="fr-cards" aria-label="Continue exploring"><a href="{READ}"><small>Universal Research</small>Explore the evidence ↗</a><a href="{PUBLIC}#hypothesis"><small>Crimson Research Journal</small>Follow the hypothesis ↗</a></nav>
</main></body></html>'''
    write(SITE/'research/learning/frisson/index.html',head+body)
    library=SITE/'research/learning/index.html'
    s=library.read_text()
    card=f'''<!-- CRIMSON CARD --><a class="module-card fr-card" style="margin-top:28px" href="{LEARN}"><div class="module-art"><svg aria-hidden="true" class="sound-art" viewBox="0 0 600 350" style="height:98%;width:66%;top:3%;right:-6%;opacity:.88"><defs><linearGradient id="fr-line"><stop stop-color="#51dccb"/><stop offset=".5" stop-color="#ff88ab"/><stop offset="1" stop-color="#ba9aff"/></linearGradient></defs><g fill="none" stroke="url(#fr-line)" stroke-width="2"><path d="M300 34 136 304H464Z M300 34V215L136 304 M300 215 464 304"/><path d="M300 139 366 177V253L300 291 234 253V177Z"/><path d="M136 304 300 139 464 304 234 177 300 34 366 177 136 304" opacity=".55"/></g><circle cx="300" cy="34" r="7" fill="#ff88ab"/><circle cx="464" cy="304" r="7" fill="#ba9aff"/><circle cx="136" cy="304" r="7" fill="#51dccb"/><circle cx="300" cy="215" r="9" fill="#ffcf67"/></svg><span class="module-tag">Universal Mind hypothesis</span><span class="module-number" style="font-size:clamp(48px,10vw,143px);top:36%">Frisson<sup style="font-size:.43em">*</sup></span></div><div class="module-card-copy"><div><h3>Electronic music and oxytocin pathways.</h3><p>* {NOTE}</p><p>What changes when the beat returns?</p></div><span class="module-cta">Explore the hypothesis ↗</span></div></a><!-- /CRIMSON CARD -->'''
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
    reading=link(READ,'Frisson* · Physiology and neurochemistry')
    journal=link(PUBLIC,'Crimson Research Journal')
    hypothesis=link(PUBLIC+'#hypothesis','Opening hypothesis')
    downloads=' · '.join(link(url,label) for url,label in zip(exports('crimson').values(),['JSON','CSV','Markdown']))
    companion=f'<h3>{journal}</h3><p>{hypothesis} · {downloads}</p><p>Follow four stages from a reported chill to body signals, patterns in reflected light and the proposed link to oxytocin.</p>'
    feature=f'<p>{reading}<br>{note}</p><p>{learn} · {hypothesis}</p>'
    index=SITE/'read/index.html'
    write(index,index.read_text().replace('through five modules: music,','through six modules including music, the electronic music hypothesis,'))
    insert('read/index.html','CRIMSON LEARNING','</section><section id="crimson"',f'<p>{learn}<br>{note}</p><p>{reading}</p>',True)
    insert('read/index.html','PUBLIC JOURNAL','</section><section id="study-downloads">',companion,True)
    insert('read/experiments/index.html','PUBLIC JOURNAL','</main>',companion,True)
    for page in ['read/research/index.html','read/research/sound/index.html']:
        insert(page,'CRIMSON SOURCES','</h1>',feature)
    for page in ['chapters/connect.html','connect.html']:
        insert(page,'PUBLIC JOURNAL','<h2>Work with the data</h2>',f'<p>{journal} · {downloads}</p>')
    listing='\n'.join(f'- [{label}]({BASE+url})' for label,url in [(PUBLIC,'Journal HTML'),(PUBLIC+'#hypothesis','Opening hypothesis'),*zip(exports('crimson').values(),['Journal JSON','Journal CSV','Journal Markdown'])])
    topic=f"""### Electronic music and frisson*

* {NOTE}

- [Universal Mind’s electronic music and oxytocin hypothesis]({BASE+LEARN})
- [Physiology and neurochemistry collection]({BASE+READ})
- [Reading list JSON]({BASE+exports('frisson')['json']}) · [CSV]({BASE+exports('frisson')['csv']}) · [Markdown]({BASE+exports('frisson')['md']})
"""
    public=f"""### Crimson Research Journal

Follow the four stages from frisson* through physiological markers and spectral fingerprints to oxytocin pathway inference. The Immersion SIX Value score is indirect. Hormone release and OXTR transcription remain separate research questions.

* {NOTE}

{listing}

Read the current public summaries in any format. JSON uses crimson.public.v1, with an updated date, stages and entries. Each entry has a stable ID, date, stage, type, question, progress, limitation and next step. Re-fetch the full list for changes. Keep plans and hypotheses separate from findings.
"""
    insert('llms.txt','CRIMSON LEARNING','## Crimson Lab','\n'+topic+'\n',True)
    insert('llms.txt','PUBLIC JOURNAL','## Classical and quantum research','\n'+public+'\n',True)
    insert('exports/README.md','CRIMSON PUBLIC','\n','\n'+topic+'\n'+public+'\n')
    sitemap=ROOT/'sitemaps/informatics-records.xml'
    xml=sitemap.read_text()
    for path in (LEARN,READ,PUBLIC):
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
        learning()
    sources()
    seed_journal()
    discovery()
