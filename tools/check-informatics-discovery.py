"""Check crawl policy, complete HTML discovery, source fidelity and safe links."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit, unquote, urljoin
import hashlib, json, re, xml.etree.ElementTree as ET
import informatics_links

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / 'Informatics'
report = json.loads((ROOT / 'research/informatics/discovery-20261026/build.json').read_text())

def groups(text):
    result, agents, rules = [], [], []
    for raw in text.splitlines() + ['User-agent: __end__']:
        line = raw.split('#', 1)[0].strip()
        if ':' not in line: continue
        key, val = [s.strip() for s in line.split(':', 1)]
        if key.lower() == 'user-agent':
            if rules: result.append((agents, rules)); agents, rules = [], []
            agents.append(val.lower())
        elif key.lower() in ('allow', 'disallow'): rules.append((key.lower(), val))
    return result

def allowed(text, agent, url):
    parsed = groups(text)
    selected = [r for a, r in parsed if agent.lower() in a]
    if not selected: selected = [r for a, r in parsed if '*' in a]
    hits = []
    for rules in selected:
        for mode, pattern in rules:
            expr = '^' + re.escape(pattern).replace(r'\*', '.*').replace(r'\$', '$')
            if pattern and re.search(expr, url): hits.append((len(pattern.replace('*', '').replace('$', '')), mode == 'allow'))
    return max(hits)[1] if hits else True

robots = (ROOT / 'robots.txt').read_text()
staging = (ROOT / 'robots-staging.txt').read_text()
agents = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'Google-Extended', 'Googlebot', 'Applebot-Extended', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'CCBot', 'Bytespider', 'Amazonbot', 'meta-externalagent', 'PerplexityBot', 'Unknown-LLM-Crawler']
routes = ['/informatics', '/informatics/', '/informatics/index.html', '/informatics/read/access.html', '/informatics/pilot-v1/m9.json', '/informatics/pilot-v1/csv-records/m9.csv', '/informatics/exports/manifest.json', '/informatics/exports/part-example.bin', '/informatics/llms.txt']
for agent in agents:
    for route in routes:
        assert allowed(robots, agent, route), (agent, route)
        assert not allowed(staging, agent, route), (agent, route)
for agent in ['GPTBot', 'ClaudeBot', 'Google-Extended']:
    assert allowed(robots, agent, '/vogue/iam/about.html'), agent
assert allowed(robots, 'Googlebot', '/vogue/iam/about.html')
assert not allowed(robots, 'Googlebot', '/vogue/iam/stakeholders/budget/index.html')

class Document(HTMLParser):
    def __init__(self): super().__init__(); self.links=[]; self.canonical=[]; self.robots=[]; self.scripts=0; self.title=False; self.base=None
    def handle_starttag(self, tag, attrs):
        a=dict(attrs)
        if tag=='a' and 'href' in a: self.links.append(a['href'])
        if tag=='link' and a.get('rel')=='canonical': self.canonical.append(a['href'])
        if tag=='meta' and a.get('name')=='robots': self.robots.append(a.get('content',''))
        if tag=='script': self.scripts+=1
        if tag=='title': self.title=True
        if tag=='base': self.base=a.get('href')

# Readers and agents get the same five priorities directly from the landing page.
quick=informatics_links.guide()
assert [item['label'] for item in quick['links']]==[
    'Research Center','Learning Centre','Lab','Quantum Bioinformatics Agent','View experiments and results']
assert quick['html'] in (SITE/'read/index.html').read_text()
assert quick['markdown'] in (SITE/'llms.txt').read_text()
atlas_labels=['Geometry','Transcription','Molecular','Quantum','Sound','Vision','Language']
site_map=(SITE/'sitemap/index.html').read_text().split('<main>')[1].split('</main>')[0]
assert re.findall(r'<(?:summary|a)\b[^>]*>([^<]+)',site_map)==[
    'About','Atlas',*atlas_labels,'Research Center','Learning Centre','Lab',
    'Experiments and Results','Connect your AI','Partners','AI / LLM guide']
directory=(SITE/'read/experiments/index.html').read_text()
for record in json.loads((SITE/'quantum/experiments/index.json').read_text())['experiments']:
    assert 'href="{id}-{revision}.html"'.format(**record) in directory
for target in ('/informatics/read/crimson/','/informatics/exports/crimson/journal.json',
               '/informatics/exports/crimson/journal.csv','/informatics/exports/crimson/journal.md'):
    assert 'href="'+target+'"' in directory

# The overview opens with About. The main navigation leads into Learning and Lab.
overview=(SITE/'read/index.html').read_text().split('<main>',1)[1].split('</main>',1)[0]
assert overview.split('</h1>',1)[1].lstrip().startswith('<section id="wiki-about"')
assert re.findall(r'<section id="([^"]+)"',overview)[-3:]==['learning-summary','crimson','study-downloads']
for guide, markers in [
    (overview, ['id="wiki-about"', 'id="atlas-topic-directory"', 'id="research-library-heading"', 'id="research-access"', 'id="learning-summary"', 'id="crimson"', 'id="study-downloads"']),
    ((SITE/'llms.txt').read_text(), ['## Atlas pages', '## Research library', '## Complete research access', '## Learning', '## Crimson Lab', '## Classical and quantum research'])
]:
    positions=[guide.index(marker) for marker in markers]
    assert positions==sorted(positions) and all(guide.count(marker)==1 for marker in markers), 'Informatics wiki section order'

pages=list((SITE/'read').rglob('*.html'))
assert len(pages)==report['pages']
assert hashlib.sha256((SITE/'exports/manifest.json').read_bytes()).hexdigest()==report['datasetManifestSHA256'], 'Reading pages are stale. Run node tools/build-informatics-reading.mjs.'
for record in json.loads((SITE/'pilot-v1/index.json').read_text())['records']:
    digest=hashlib.sha256((SITE/record['file']).read_bytes()).hexdigest()
    assert digest==record['sha256'] and digest in (SITE/f"read/atlas/m{record['modulus']}.html").read_text(), 'Atlas reading page is stale; rebuild reading pages.'
for experiment in json.loads((SITE/'quantum/experiments/index.json').read_text())['experiments']:
    digest=hashlib.sha256((SITE/experiment['json']).read_bytes()).hexdigest()
    assert digest==experiment['json_sha256'] and digest in (SITE/f"read/experiments/{experiment['id']}-{experiment['revision']}.html").read_text(), 'Experiment reading page is stale; rebuild reading pages.'
assert len(list((SITE/'read/atlas').glob('m*.html')))==1001
assert len(list((SITE/'read/publications').glob('*.html')))-1==report['publications']
ns={'s':'http://www.sitemaps.org/schemas/sitemap/0.9'}
from sitemap_urls import sitemap_urls
urls=sitemap_urls(ROOT)
links=0
for p in list(SITE.glob('*.html'))+list((SITE/'molecular').glob('*.html'))+list((SITE/'quantum').glob('*.html'))+pages:
    d=Document();d.feed(p.read_text())
    assert len(d.canonical)==1 and d.title,p
    assert d.robots and all('noindex' not in x and 'nofollow' not in x for x in d.robots),p
    if p in pages:
        assert not d.scripts,p
        assert d.canonical[0] in urls,p
        for href in d.links:
            u=urlsplit(href)
            assert u.scheme in ('','https','http'),(p,href)
            if u.scheme or u.netloc: continue
            target=unquote(u.path)
            if not target: continue
            if d.base: target=unquote(urlsplit(urljoin(d.base,target)).path)
            local=SITE/target.removeprefix('/informatics/') if target.startswith('/informatics/') else ROOT/target.lstrip('/') if target.startswith('/') else p.parent/target
            assert local.exists() or str(local.resolve()).lower() in [str((SITE/entry['id']).resolve()).lower() for portal in json.loads((ROOT/'site-navigation/portals.json').read_text())['portals'] if portal['id']=='informatics' for entry in portal['entries']],(p,href)
            links+=1
for s in report['sourceHashes']:
    assert hashlib.sha256((SITE/s['path']).read_bytes()).hexdigest()==s['sha256'],s['path']
assert 'informatics_staging' in (SITE/'.htaccess').read_text()
assert '/informatics/' in (ROOT/'llms.txt').read_text()
assert 'all llm providers' in (SITE/'llms.txt').read_text().lower()
music=json.loads((SITE/'music-atlas/music-atlas.json').read_text())
assert hashlib.sha256((SITE/'atlas-visuals.js').read_bytes()).hexdigest()==music['source']['sha256'], 'Music explanations are stale. Run node tools/build-informatics-reading.mjs and rebuild complete exports.'
music_page=(SITE/'index.html').read_text()
inline=re.search(r'<script id="music-atlas-data" type="application/json">([\s\S]*?)</script>',music_page)
assert inline and json.loads(inline[1])==music,'Embedded Music data differs from its download'
assert len(music['models'])==6
assert 'read/music/index.html' in (SITE/'llms.txt').read_text()
print(json.dumps({'passed':True,'robotDecisions':len(agents)*len(routes)*2,'HTMLPages':len(pages),'localLinks':links,'publicationRecords':report['publications'],'atlasRecords':1001,'experimentRecords':report['experiments'],'sourceFilesMatched':len(report['sourceHashes'])}))

# Learning citations must show the publisher without requiring a click.
learning=SITE/'research/learning'
for lesson in learning.glob('*/index.html'):
    source=lesson.read_text()
    for article in re.findall(r'<article\b[^>]*>.*?</article>',source,re.S):
        if re.search(r'www\.nature\.com/articles/|doi\.org/10\.1038/',article):
            assert 'Nature' in re.sub('<[^>]+>', '', article), lesson
    for label in re.findall(r'<a\b[^>]*href="https://doi\.org/10\.1038/[^"]+"[^>]*>(.*?)</a>',source,re.S):
        assert 'Nature' in re.sub('<[^>]+>', '', label), lesson
frisson=(learning/'frisson/index.html').read_text()
assert 'Translational Psychiatry · Nature Portfolio' in frisson
assert 'Molecular Psychiatry · Nature Portfolio' in frisson
assert 'Scientific Data · Nature Portfolio' in frisson
assert 'class="atlas-page-marker">Universal Research</p><h1>Research Center</h1>' in (SITE/'library.html').read_text()
home=(learning/'index.html').read_text()
for name in ('music','sound','vision','language'):
    assert f'href="#{name}">{name.title()}</a>' in home and f'<section id="{name}"' in home
