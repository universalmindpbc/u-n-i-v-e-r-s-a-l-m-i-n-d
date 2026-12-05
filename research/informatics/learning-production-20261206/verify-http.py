"""Verify the live staging route, original values and complete-export descriptors."""
from pathlib import Path
import csv,hashlib,io,json,re,urllib.request,concurrent.futures,subprocess,time
ROOT=Path(__file__).resolve().parents[3]
import os
ORIGIN=os.environ.get('LEARNING_VERIFY_ORIGIN','https://universalmind.tv')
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
status,headers,robots=get(ORIGIN+'/robots.txt')
if 'staging.' in ORIGIN:assert 'Disallow: /' in robots.decode()
else:assert not re.search(r'(?m)^Disallow:\s*/\s*$',robots.decode())
assert b'Harden' not in body and b'Solfeggio Matrix' not in body
report=dict(passed=True,origin=ORIGIN,route=PATH,serverRenderedRecords=12,canonicalVerified=True,researchCalloutLoaderVerified=True,approvedSourceMatched=True,exactFiles=checks,exportParts=parts,crawlPolicyVerified=True)
(Path(__file__).resolve().parent/('staging-parity.json' if 'staging.' in ORIGIN else 'production-http.json')).write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(dict(passed=True,exactFiles=len(checks),exportParts=len(parts),serverRenderedRecords=12)))
