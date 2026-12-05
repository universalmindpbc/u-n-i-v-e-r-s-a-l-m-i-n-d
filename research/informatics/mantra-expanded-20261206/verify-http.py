import hashlib,json,re,urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
ROOT=Path(__file__).resolve().parents[3];OUT=Path(__file__).resolve().parent
BASE='https://staging.universalmind.tv'
def get(url):
 return urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0 UniversalLearningVerification'}),timeout=180)
def normalize(data):
 return re.sub(rb'<script\b[^>]+src="https://static\.cloudflareinsights\.com/beacon\.min\.js/[^\"]+"[^>]*></script>\n?',b'',data)
def asset(item):
 local,url=item
 with get(BASE+url) as response: data=response.read();status=response.status
 body=normalize(data) if local.endswith('.html') else data
 assert status==200 and body==(ROOT/local).read_bytes(),url
 return dict(url=url,status=status,bytes=len(data),sha256=hashlib.sha256(body).hexdigest(),matchesCommittedSource=True)
assets=[('Informatics/research/learning/subaudible-mantra/index.html','/informatics/research/learning/subaudible-mantra/?embedded=1'),('Informatics/research/learning/index.html','/informatics/research/learning/?embedded=1')]
for name in ['mantra.css','mantra.js']: assets.append(('Informatics/research/learning/subaudible-mantra/'+name,'/informatics/research/learning/subaudible-mantra/'+name+'?v=20261206b'))
for name in ['subaudible-mantra.json','subaudible-mantra.csv','index.json']: assets.append(('Informatics/library-data/learning/'+name,'/informatics/library-data/learning/'+name+('?v=20261206b' if name.startswith('subaudible-mantra.') else '')))
assets.append(('Informatics/exports/manifest.json','/informatics/exports/manifest.json'))
with ThreadPoolExecutor(max_workers=4) as pool: checked=list(pool.map(asset,assets))
routes=[]
for suffix in ['', 'index.html']:
 url=BASE+'/informatics/research/learning/subaudible-mantra/'+suffix
 with get(url) as response: text=response.read().decode();status=response.status;robots=response.headers.get('X-Robots-Tag','')
 assert status==200 and 'id="learning-readable"' in text
 assert 'href="https://universalmind.tv/informatics/research/learning/subaudible-mantra/"' in text
 assert 'David Lynch Foundation' in text and 'recorded mantra masked within music remain a separate research question' in text
 assert 'noindex' in robots
 assert 'subaudible-mantra.csv?v=20261206b' in text
 routes.append(dict(url=url,status=status,readableWithoutJavaScript=True,noindex=True,canonicalCorrect=True))
manifest=json.loads((ROOT/'Informatics/exports/manifest.json').read_text())
def part(item):
 h=hashlib.sha256();size=0
 with get(BASE+'/informatics/exports/'+item['file']) as response:
  assert response.status==200
  while chunk:=response.read(1024*1024):h.update(chunk);size+=len(chunk)
 assert size==item['bytes'] and h.hexdigest()==item['sha256'],item['file']
 return dict(file=item['file'],bytes=size,sha256=h.hexdigest())
with ThreadPoolExecutor(max_workers=3) as pool: exports=list(pool.map(part,[p for d in manifest['downloads'].values() for p in d['parts']]))
production=[]
for baseline in json.loads((OUT/'production-before.json').read_text()):
 with get(baseline['url']) as r: digest=hashlib.sha256(normalize(r.read())).hexdigest()
 assert digest==baseline['sha256'],baseline['url']
 production.append(dict(url=baseline['url'],unchanged=True,sha256=digest))
report=dict(passed=True,assets=checked,routes=routes,exportParts=exports,production=production,datasetVersion=manifest['dataset_version'])
(OUT/'staging-http.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(dict(passed=True,assets=len(checked),routes=len(routes),exportParts=len(exports),productionUnchanged=True)))
