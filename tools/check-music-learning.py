"""Check Music source integrity, outcome arithmetic, graph layout and original radar reuse."""
import csv,hashlib,json,re,sys
from pathlib import Path
from html.parser import HTMLParser
ROOT=Path(__file__).resolve().parents[1];DATA=ROOT/'Informatics/library-data/learning';OUT=ROOT/'Informatics/research/learning/music'
d=json.loads((DATA/'music.json').read_text());refs={r['id']:r for r in d['references']};studies={s['id']:s for s in d['studies']}
assert len(studies)==20 and len(d['hubs'])==7
assert all(h['refs'] and set(h['refs'])<=refs.keys() for h in d['hubs'])
assert all(s['reference'] in refs and s['maskedRoles'] and s['limitation'] and s['metrics'] for s in studies.values())
for key,a,b,percentage in [('simcock2008',1.47,3.87,62),('chlan2013',33,52,37),('nowak2020',4,5.3,25),('koelsch2011',2.22,2.65,16)]:
 assert round((b-a)/b*100)==percentage==studies[key]['metrics'][0]['percent']
assert round((5.28/3.66-1)*100)==studies['kreutz2004']['metrics'][0]['percent']
assert round((7.582173913043478/6.100869565217391-1)*100)==studies['ooishi2017']['metrics'][0]['percent']
assert studies['fancourt2016']['design']=='Controlled study · not randomised'
assert studies['erkkila2011']['metrics'][0]['values']==[{'label':'Music therapy + care','value':45},{'label':'Standard care','value':22}]
with (DATA/'music-studies.csv').open() as f: rows=list(csv.DictReader(f))
assert len(rows)==20
for row,s in zip(rows,d['studies']):
 assert row['study_id']==s['id'] and row['finding']==s['result'] and row['masked_roles']==s['maskedRoles']
 assert row['source_url']==refs[s['reference']]['url']
with (DATA/'music-outcomes.csv').open() as f: rows=list(csv.DictReader(f))
expected=[(s['id'],m,v) for s in d['studies'] for m in s['metrics'] for v in m.get('values',[])]
assert len(rows)==len(expected)
for row,(s,m,v) in zip(rows,expected):
 assert row['study_id']==s and row['value']==str(v['value']) and row['group']==v['label']
sys.path.insert(0,str(ROOT/'tools'));from build_music_learning import graph,RESEARCH_GROUPS
class Graph(HTMLParser):
 def __init__(self):super().__init__();self.edges=[]
 def handle_starttag(self,t,a):
  if t=='line':
   a=dict(a);self.edges.append(((a['x1'],a['y1']),(a['x2'],a['y2'])))
g=Graph();g.feed(graph());degrees={}
for a,b in g.edges:degrees[a]=degrees.get(a,0)+1;degrees[b]=degrees.get(b,0)+1
assert len(g.edges)==30 and len(degrees)==12 and set(degrees.values())=={5}
page=(OUT/'index.html').read_text()
assert page.count('class="music-network"')==1
assert page.index('id="brain-body"')<page.index('id="hypothesis"')<page.index('id="needs"')<page.index('id="publications"')
assert not re.search(r'<select|type="search"|reset-research|id="care"|id="framework"|id="transcription"',page)
assert not re.search(r'\b(?:should|could|would|PhD)\b',page,re.I)
assert len(re.findall(r'class="study-card"',page))==20
for f in ['technology-citizen-needs.js','technology-citizen-needs.css']:
 assert (OUT/'iam'/f).read_bytes()==(ROOT/'i  a m'/f).read_bytes()
frame=(OUT/'needs.html').read_text();assert frame.count('<video')==1 and 'data-tensor-open' in frame and 'data-tensor-close' in frame
assert 'muted playsinline loop preload="none"' in frame and 'rihanna-global-citizen-loop.mp4' in frame
assert graph().count('class="network-outline"')==9
assert set().union(*(ids for _,_,ids in RESEARCH_GROUPS))==studies.keys()
assert page.count('data-research-category=')==7
assert page.count('data-research-groups=')==20
assert 'Needs &amp; song meaning' in frame and frame.count('data-radar viewBox')==1
assert json.loads((DATA/'index.json').read_text())['modules'][0]['slug']=='music'
print(json.dumps(dict(passed=True,studies=20,hubs=7,percentHeadlines=9,csvEquivalent=True,outcomeRows=len(rows),originalRadarIdentical=True,graphVertices=12,graphEdges=30,researchCategoryButtons=7,noSearchOrDropdowns=True,sharedRadarVideo=True)))
