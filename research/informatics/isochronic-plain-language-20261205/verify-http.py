"""Verify the live staging route, original values and complete-export descriptors."""
from pathlib import Path
import csv,hashlib,io,json,re,urllib.request,concurrent.futures,subprocess,time
ROOT=Path(__file__).resolve().parents[3]
ORIGIN='https://staging.universalmind.tv'
PATH='/informatics/research/learning/brain-entrainment/'
HEADERS={'User-Agent':'Mozilla/5.0 (compatible; UniversalMindStagingQA/1.0)'}
QA=str(time.time_ns())
def get(url):
 url += ('&' if '?' in url else '?')+'qa='+QA
 result=subprocess.check_output(['curl','--fail','--silent','--show-error','--location','--max-time','90','--write-out','\n%{http_code}',url])
 body,status=result.rsplit(b'\n',1)
 return int(status),{},body
status,headers,body=get(ORIGIN+PATH)
text=body.decode();assert status==200
assert '<title>Brain entrainment · Rhythm &amp; human biology · Universal Learning</title>' in text
assert 'https://universalmind.tv'+PATH in text
assert 'Similar alpha responses.' in text and '+11.5%' in text and '+11.1%' in text
assert 'id="learning-readable"' in text and text.count('data-study=')==12 and 'id="microdroplets"' in text and 'id="evidence-overview"' in text
paths=[('Informatics/library-learning.js','/informatics/library-learning.js'),('Informatics/library.js','/informatics/library.js'),('Informatics/research/learning/brain-entrainment/index.html',PATH+'index.html?embedded=1'),('Informatics/research/learning/index.html','/informatics/research/learning/index.html?embedded=1'),('Informatics/research/learning/528-hz/index.html','/informatics/research/learning/528-hz/index.html?embedded=1'),('Informatics/research/learning/brain-entrainment.js','/informatics/research/learning/brain-entrainment.js'),('Informatics/research/learning/brain-entrainment.css','/informatics/research/learning/brain-entrainment.css'),('Informatics/research/learning/learning.css','/informatics/research/learning/learning.css'),('Informatics/research/learning/learning-shell.js','/informatics/research/learning/learning-shell.js'),('Informatics/library-data/learning/brain-entrainment.json','/informatics/library-data/learning/brain-entrainment.json'),('Informatics/library-data/learning/brain-entrainment.csv','/informatics/library-data/learning/brain-entrainment.csv'),('Informatics/exports/manifest.json','/informatics/exports/manifest.json'),('Informatics/library-data/learning/index.json','/informatics/library-data/learning/index.json')]
def check(item):
 local,url=item;status,head,data=get(ORIGIN+url);expected=(ROOT/local).read_bytes();assert data==expected,url
 return dict(path=url,status=status,bytes=len(data),sha256=hashlib.sha256(data).hexdigest())
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:checks=list(pool.map(check,paths))
m=json.loads((ROOT/'Informatics/exports/manifest.json').read_text());parts=[]
for descriptor in m['downloads'].values():
 for part in descriptor['parts']:
  head=subprocess.check_output(['curl','--fail','--silent','--show-error','--location','--head','--max-time','60',ORIGIN+'/informatics/exports/'+part['file']],text=True)
  sizes=re.findall(r'(?im)^content-length:\s*(\d+)',head)
  assert sizes and int(sizes[-1])==part['bytes']
  parts.append(dict(file=part['file'],bytes=part['bytes'],status=200))
status,_,library=get(ORIGIN+'/informatics/library.html?embedded=1&collection=sound&chapter=1');assert b'library-learning.js?v=20261205-education' in library
status,headers,robots=get(ORIGIN+'/robots.txt');assert 'Disallow: /' in robots.decode()
production=[]
for local in ['Informatics/research/learning/index.html','Informatics/research/learning/528-hz/index.html','Informatics/research/learning/learning-shell.js','Informatics/research/learning/learning.css','Informatics/library.js']:
 expected=subprocess.check_output(['git','show','85325b2fa:'+local],cwd=ROOT)
 url='https://universalmind.tv/'+local.replace('Informatics/','informatics/')
 if url.endswith('.html'):url+='?embedded=1'
 status,_,actual=get(url);assert actual==expected,'Production baseline changed: '+local
 production.append(dict(path=local,sha256=hashlib.sha256(actual).hexdigest(),baseline='85325b2fa'))
report=dict(passed=True,origin=ORIGIN,route=PATH,serverRenderedRecords=12,canonicalVerified=True,researchCalloutLoaderVerified=True,productionUnchanged=production,exactFiles=checks,exportParts=parts,stagingExcludedFromCrawling=True)
(Path(__file__).resolve().parent/'live-http.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(dict(passed=True,exactFiles=len(checks),exportParts=len(parts),serverRenderedRecords=12)))
