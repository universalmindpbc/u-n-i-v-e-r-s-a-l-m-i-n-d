"""Validate the cited music teaching records, exports and graph topology."""
import csv,json,re,sys
from pathlib import Path
from html.parser import HTMLParser
ROOT=Path(__file__).resolve().parents[1]
DATA=ROOT/'Informatics/library-data/learning'
d=json.loads((DATA/'music.json').read_text())
refs={r['id']:r for r in d['references']}
assert len(d['studies'])==13 and len(d['hubs'])==7
assert len(refs)==25 and [r['number'] for r in refs.values()]==list(range(1,26))
assert all(h['refs'] and set(h['refs'])<=refs.keys() for h in d['hubs'])
assert all(s['reference'] in refs and s['maskedRoles'] and s['limitation'] for s in d['studies'])
assert {s['id'] for s in d['studies'] if s['blinding']=='double'}=={'ferreri2019','nowak2020'}
assert {s['id'] for s in d['studies'] if s['blinding']=='reported-double'}=={'koelsch2016'}
with (DATA/'music-studies.csv').open() as f: studies=list(csv.DictReader(f))
assert len(studies)==len(d['studies'])
for row,s in zip(studies,d['studies']):
 assert row['study_id']==s['id'] and row['finding']==s['result'] and row['masked_roles']==s['maskedRoles']
 assert row['source_url']==refs[s['reference']]['url']
with (DATA/'music-outcomes.csv').open() as f: outcomes=list(csv.DictReader(f))
expected=[]
for s in d['studies']:
 for m in s['metrics']:
  if m['kind']=='estimate':assert m['ci'][0]<=m['value']<=m['ci'][1]
  for v in m.get('values',[dict(label=m['label'],value=m.get('value'))]):
   expected.append((s['id'],m['label'],v['label'],str(v['value']),m['unit'],[str(x) for x in m.get('ci',['',''])]))
assert len(outcomes)==len(expected)
for row,e in zip(outcomes,expected):
 assert (row['study_id'],row['measure'],row['group'],row['value'],row['unit'],[row['ci_lower'],row['ci_upper']])==e
sys.path.insert(0,str(ROOT/'tools'))
from build_music_learning import graph
class Graph(HTMLParser):
 def __init__(self):super().__init__();self.edges=[]
 def handle_starttag(self,t,a):
  if t=='line':
   a=dict(a);self.edges.append(((a['x1'],a['y1']),(a['x2'],a['y2'])))
g=Graph();g.feed(graph());degrees={}
for a,b in g.edges:
 degrees[a]=degrees.get(a,0)+1;degrees[b]=degrees.get(b,0)+1
assert len(g.edges)==30 and len(degrees)==12 and set(degrees.values())=={5}
page=(ROOT/'Informatics/research/learning/music/index.html').read_text()
assert all('id="ref-'+r+'"' in page for r in refs)
assert 'Transcription Element Listening System' in page and 'not a measured sequence' in page
assert not re.search(r'\b(?:should|could|would|PhD)\b',page,re.I)
assert 'music' in (ROOT/'Informatics/learning-reader.php').read_text()
assert json.loads((DATA/'index.json').read_text())['modules'][0]['slug']=='music'
print(json.dumps(dict(passed=True,studies=13,hubs=7,references=25,csvEquivalent=True,outcomeRows=len(outcomes),graphVertices=12,graphEdges=30,graphDegree=5)))
