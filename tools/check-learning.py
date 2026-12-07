"""Guard source coverage, provenance and frequency calculations for Learning 001."""
from pathlib import Path
import csv,json,math,re
ROOT=Path(__file__).resolve().parents[1]
D=ROOT/'Informatics/library-data'
m=json.loads((D/'learning/528-hz.json').read_text())
r=json.loads((D/'528hz-research-register.json').read_text())
assert len(m['studies'])==12
assert {s['id'] for s in m['studies']}=={s['id'] for s in r['records']}
assert len({s['id'] for s in m['studies']})==12
for s in m['studies']:
 assert s['sourceURL'].startswith('https://') and s['sourceLabel'] and s['limitation']
 for metric in s.get('metrics',[]):
  assert metric['test'] and metric['note'] and metric['unit']
  assert metric['mode'] in ['prepost','group','reported','absolute']
  assert len(metric['values'])>=2
  assert all(math.isfinite(v['value']) for v in metric['values'])
k=next(s for s in m['studies'] if s['id']=='sound528-khalisha2026')
assert [v['value'] for v in k['metrics'][0]['values']]==[22.3,26.6,24.5]
assert 'unverified' in k['population'] and 'abstract' in k['sourceLabel'].lower()
assert 'screenshot' in json.dumps(k).lower()
assert 'full text' in k['limitation'].lower() or 'full-text' in k['limitation'].lower()
a=next(s for s in m['studies'] if s['id']=='src-ae3dc0d94fef')
assert a['metrics'][1]['unit']=='µg/mL'
assert round((73.58-37.57)/37.57*100,1)==95.8
assert round(444*2**(3/12),2)==528.01
b=next(s for s in m['studies'] if s['id']=='sound528-bozok2026')
assert 'not significant' in b['metrics'][2]['test'].lower()
assert 'physicalAcoustics' not in m
assert m['microdroplets']['streamId']=='485d250a2fcba20e8eb31bbe3b358221'
assert 'code 133' in m['microdroplets']['stimulus']
lib=json.loads((D/'learning/index.json').read_text())
assert [item['slug'] for item in lib['modules']]==['music','528-hz','brain-entrainment','emdr','subaudible-mantra']
assert lib['planned']==[]
with (D/'learning/528-hz.csv').open() as f:
 rows=list(csv.DictReader(f))
assert len(rows)==sum(len(met['values']) for s in m['studies'] for met in s.get('metrics',[]))
for rel in ['index.html','music/index.html','528-hz/index.html','brain-entrainment/index.html','emdr/index.html','subaudible-mantra/index.html']:
 text=(ROOT/'Informatics/research/learning'/rel).read_text()
 assert 'universal / informatics' not in text.lower()
 assert text.count('class="brand-flower"')==2
 assert 'data-reading-background="white"' in text
 assert len(re.findall('rel="canonical"',text))==1
 assert not re.search(r'\b(?:should|could|would|shouldn.t|couldn.t|wouldn.t)\b',text,re.I)
print(json.dumps({'passed':True,'module001Publications':12,'module001QuantitativeRows':len(rows),'provenanceBoundaries':True,'brandMatchesExisting':True,'availableModules':5}))

module_html=(ROOT/"Informatics/research/learning/528-hz/index.html").read_text()
delivery=module_html.split('id="delivery"')[1].split("</section>")[0]
assert "Isochronic tones" in delivery and "binaural" not in delivery.lower()
assert "Universal Mind uses isochronic tones" in delivery

# Learning 002 retains every source without rendering an unbounded card list.
brain=json.loads((D/'learning/brain-entrainment.json').read_text())
papers=json.loads((D/'sound-edition.json').read_text())['chapters'][0]['topics'][0]['papers']
assert len(brain['studies'])==50
assert {s['id'] for s in brain['studies']}=={p['recordId'] for p in papers}
assert len(set(brain['displayOrder']))==50
assert set(brain['displayOrder'])=={s['id'] for s in brain['studies']}
for s in brain['studies']:
 assert s['systems'] and s['explanation'] and s['limitation'] and s['delivery']
 assert s['sourceURL'].startswith(('https://','http://'))
 for metric in s['metrics']:
  assert metric['sourceLocation'] and metric['sourceURL'] and metric['test'] and metric['note']
  assert all(math.isfinite(v['value']) for v in metric['values'])
  if metric['mode'] in ['prepost','between']:
   a,b=metric['values'][0]['value'],metric['values'][-1]['value']
   assert a>0
   assert metric['percentageChange']==round((b-a)/a*100,1)
  else: assert 'percentageChange' not in metric
lookup={s['number']:s for s in brain['studies']}
assert lookup[41]['metrics'][0]['percentageChange']==-39.3
assert lookup[6]['metrics'][0]['percentageChange']==-77.8
assert lookup[43]['metrics'][0]['percentageChange']==-51.5
assert lookup[39]['metrics'][0]['percentageChange']==-41.5
assert lookup[49]['metrics'][1]['percentageChange']==-40.0
assert 'p = 0.257' in lookup[49]['metrics'][1]['test']
assert 'p = 0.053' in lookup[8]['metrics'][0]['test']
assert lookup[32]['blinding']=='single' and lookup[46]['blinding']=='double'
assert lookup[4]['relatedStudy']==lookup[1]['id']
assert 'larger value' in lookup[14]['limitation']
assert lookup[46]['metrics'][1]['mode']=='absolute' # Inconsistent published means: retain original change.
from html.parser import HTMLParser
class Cards(HTMLParser):
 def __init__(self):super().__init__();self.cards=[]
 def handle_starttag(self,tag,attrs):
  attrs=dict(attrs)
  if tag=='article' and 'study-card' in attrs.get('class','').split():self.cards.append(attrs)
parsed=Cards();parsed.feed((ROOT/'Informatics/research/learning/brain-entrainment/index.html').read_text())
expected_cards=set(brain['featuredStudies'])|{s['id'] for s in brain['schumannStudies']}
assert {c['data-study'] for c in parsed.cards}==expected_cards
with (D/'learning/brain-entrainment.csv').open() as f: brainrows=list(csv.DictReader(f))
assert len(brainrows)==sum(len(metric['values']) for s in brain['studies']+brain['schumannStudies']+brain.get('comparisonStudies',[]) for metric in s['metrics'])
assert sum(brain['sourceCoverage'][k] for k in ['fullText','abstract','recordOnly'])==50
print(json.dumps({'passed':True,'module002Records':50,'teachingCards':len(parsed.cards),'numericalComparisons':sum(len(s['metrics']) for s in brain['studies']),'outcomeRows':len(brainrows)}))

# Learning 003 covers the entire vision register without describing it as 93 trials.
emdr=json.loads((D/'learning/emdr.json').read_text())
edition=json.loads((D/'vision-edition.json').read_text())
expected_ids={p['recordId'] for ch in edition['chapters'] for t in ch['topics'] for p in t['papers']}
assert {r['id'] for r in emdr['records']}==expected_ids
assert len(emdr['records'])==93 and len(emdr['topics'])==17
assert len(emdr['phases'])==8 and len(emdr['pathways'])==4
with (D/'learning/emdr.csv').open() as f: emdr_rows=list(csv.DictReader(f))
assert len(emdr_rows)==93
for record,row in zip(emdr['records'],emdr_rows):
 assert row['record_id']==record['id'] and row['title']==record['title']
 assert row['source_url']==record['url'] and row['topics']=='; '.join(record['topics'])
page=(ROOT/'Informatics/research/learning/emdr/index.html').read_text()
ids=re.findall(r'\bid="([^"]+)"',page)
assert len(ids)==len(set(ids))
assert page.count('class="trust-card"')==5
assert page.count('class="pathway-card"')==4
assert 'one clinician and up to eight participants' in page
assert 'replace EMDR therapists' in page
assert not re.search(r'(?:world.s first|among the first)',page,re.I)
assert 'DOCK2' in page and 'serotonin transporter' in page
assert 'no Universal Mind molecular results' in emdr['molecularResearch']['status']
assert 'brain receptor function' in emdr['molecularResearch']['measurement']
assert 'Animate diagram' not in page
assert 'The added effect remains uncertain' not in page
parsed=Cards();parsed.feed(page)
assert {c['data-study'] for c in parsed.cards}=={s['id'] for s in emdr['studies']}
assert len(parsed.cards)==8
expected=[]
for study in emdr['studies']:
 assert study['sourceURL'].startswith('https://') and study['methods']
 for metric in study['metrics']:
  assert metric['sourceLocation'] and metric['sourceURL']==study['sourceURL']
  assert len(metric['values'])>=2
  assert all(math.isfinite(v['value']) and v['value']>=0 for v in metric['values'])
  if metric['mode'] in ['prepost','between']:
   a,b=[metric['values'][i]['value'] for i in metric['changeIndices']]
   delta=round((b-a)/a*100,1)
   assert metric['percentageChange']==delta
   assert metric['headline']==f'{delta:.1f}%'.replace('-','−')
  for value in metric['values']:
   expected.append([study['id'],metric['label'],metric['mode'],value['label'],str(value['value']),metric['unit'],metric['test'],metric['note'],metric['sourceLocation'],metric['sourceURL']])
with (D/'learning/emdr-outcomes.csv').open() as f: actual=list(csv.reader(f))[1:]
assert expected==actual
studies={s['id']:s for s in emdr['studies']}
assert [v['value'] for v in studies['pmid-25607833']['metrics'][0]['values']]==[60,56.6,27.7]
assert [v['value'] for v in studies['pmid-28660669']['metrics'][0]['values']]==[92.5,90.2,52.9]
assert 'not a 92.5% recovery rate' in studies['pmid-28660669']['methods']
assert studies['portal-1542d1de36c9']['metrics'][0]['percentageChange']==-64.9
assert 'pools both groups' in studies['portal-1542d1de36c9']['methods']
assert [v['value'] for v in studies['emdr-lee-cuijpers-2013']['metrics'][0]['values']]==[0.41,0.74]
assert 'not a percentage' in studies['emdr-lee-cuijpers-2013']['methods']
print(json.dumps({'passed':True,'module003Records':93,'researchCharts':len(parsed.cards),'outcomeRows':len(actual),'supportPathways':4,'organisationReferences':5,'csvEquivalent':True}))

mantra=json.loads((D/'learning/subaudible-mantra.json').read_text())
assert len(mantra['studies'])==24
assert sum(len(s['metrics']) for s in mantra['studies'])==42
assert len({s['id'] for s in mantra['studies']})==24
assert len({s['sourceURL'] for s in mantra['studies']})==24
assert sum(s['evidence']['kind']=='rct' for s in mantra['studies'])==21
assert sum(s['evidence']['kind']=='review' for s in mantra['studies'])==3
assert max(s['evidence']['sampleSize'] for s in mantra['studies'] if s['evidence']['kind']=='rct')==2182
assert all(s['evidence']['sampleSize']>=103 for s in mantra['studies'] if s['evidence']['kind']=='rct')
with (D/'learning/subaudible-mantra.csv').open() as f: mantra_rows=list(csv.DictReader(f))
expected=[]
for study in mantra['studies']:
 ev=study['evidence']
 assert all(ev[k] for k in ['sample','design','blinding','maskedRoles','comparison','basis','sourceURLs'])
 assert all(url.startswith('https://') for url in ev['sourceURLs'])
 assert 'double-blind' not in ev['blinding'].lower()
 for metric in study['metrics']:
  assert metric['sourceLocation'] and metric['note'] and metric['test']
  for change in metric.get('changes',[]):
   assert change['percent']==round((change['followup']-change['baseline'])/change['baseline']*100,1)
   assert [change['baseline'],change['followup']]==[v['value'] for v in metric['values'] if v['label'].startswith(change['label']+' · ')]
  if metric['kind']=='estimate':
   assert metric['domain'][0]<=metric['ci'][0]<=metric['value']<=metric['ci'][1]<=metric['domain'][1]
   assert metric['domain'][0]<=metric['reference']<=metric['domain'][1]
  vals=metric.get('values',[dict(label=r['label']+' · '+key,value=r[key]) for r in metric['ranges'] for key in ['low','high']] if metric.get('ranges') else [dict(label=metric['caption'],value=metric.get('value',''))])
  for value in vals:
   expected.append((study,metric,value))
assert len(mantra_rows)==len(expected)
for row,(study,metric,value) in zip(mantra_rows,expected):
 assert (row['study_id'],row['measure'],row['value'],row['unit'])==(study['id'],metric['label'],str(value['value']),metric['unit'])
 assert json.loads(row['percentage_changes'])==metric.get('changes',[])
 assert row['percentage_basis']==metric.get('changeBasis','')
 for key,field in [('sample_size','sampleSize'),('sample','sample'),('study_design','design'),('blinding','blinding'),('masked_roles','maskedRoles'),('comparator','comparison')]:assert row[key]==str(study['evidence'][field])
by_id={s['id']:s for s in mantra['studies']}
assert [v['value'] for v in by_id['mantra-veterans-2018']['metrics'][0]['values']]==[61,42,32]
assert by_id['mantra-cardiovascular-2012']['metrics'][1]['ci']==[.51,1.13]
assert [v['value'] for v in by_id['mantra-evidence-22430268']['metrics'][0]['values']]==[43.65,30.02,49.23,48.08]
assert by_id['mantra-evidence-36006668']['metrics'][0]['changes'][0]['percent']==-20.9
assert by_id['mantra-evidence-37982547']['metrics'][0]['values'][0]['value']==.17
assert 'primary systemic inflammation outcomes were null' in by_id['mantra-evidence-37982547']['metrics'][0]['note']
assert mantra['evidenceOverview']['maskedAssessmentTrials']==sum(s['evidence']['maskingCategory'] in ['assessor','registered'] for s in mantra['studies'])
page=(ROOT/'Informatics/research/learning/subaudible-mantra/index.html').read_text()
assert 'collection=language&amp;chapter=7' in page
assert 'David Lynch Foundation' in page and 'Transcendental Meditation organisation' in page
assert 'primary schools and high schools in the United States' in page
assert 'Benefits from recorded mantra masked within music remain a separate research question.' in page
assert page.count('class="study-credentials"')==24
assert page.count('class="credential-sources"')==24
assert len(re.findall('data-physiology=',page))==5
assert len(re.findall('data-category=',page))==6
assert all(key not in page for key in ['<select','anatomy-body','mantra-anatomy','voice-layer','data-path-step','mantra-player','music-wave'])
assert 'default mode network' in page and 'Hypothesis · Serotonin &amp; oxytocin' in page
assert 'effects on brain networks and wellbeing remain untested' in page
hero=page.split('<section class="hero module-hero">',1)[1].split('</section>',1)[0]
assert all(key not in hero for key in ['physiology-buttons','passive-hypothesis','approach-strip','study-credentials'])
assert '<h1>Sub-audible' in hero
assert 'subaudible-mantra' in (ROOT/'Informatics/learning-reader.php').read_text()
assert 'subaudible-mantra' in (ROOT/'Informatics/.htaccess').read_text()
print(json.dumps({'passed':True,'module004Analyses':24,'randomisedTrials':21,'reviews':3,'outcomes':42,'researchCategories':6,'csvRows':len(mantra_rows),'csvEquivalent':True,'credentialsComplete':True,'clinicalComparisonsChecked':True}))
