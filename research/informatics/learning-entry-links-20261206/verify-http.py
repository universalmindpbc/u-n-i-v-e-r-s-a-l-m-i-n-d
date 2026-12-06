from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import hashlib,json,re,urllib.request,subprocess
ROOT=Path(__file__).resolve().parents[3];OUT=Path(__file__).resolve().parent
PRODUCTION='fa11e94161ffcb2750b45879f45eb8d649257e04'
def get(origin,name):
 suffix='?embedded=1' if name=='library.html' else '?v=20261206-learning-entry-3' if name.endswith(('.js','.css')) else ''
 url=origin+'/informatics/'+name+suffix
 with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0 UniversalLearningVerification'}),timeout=90) as r:assert r.status==200;data=r.read()
 if name.endswith('.html'):data=re.sub(rb'<script\b[^>]+src="https://static\.cloudflareinsights\.com/beacon\.min\.js/[^\"]+"[^>]*></script>\n?',b'',data)
 return url,data
def check(name):
 url,data=get('https://staging.universalmind.tv',name)
 if name=='library.html':
  for marker in [b'library-learning.js?v=20261206-learning-entry-3',b'library-learning.css?v=20261206-learning-entry-3',b'id="reading-content"',b'/informatics/exports/research/index.json']:assert marker in data,marker
 else:assert data==(ROOT/'Informatics'/name).read_bytes(),name
 return dict(url=url,sha256=hashlib.sha256(data).hexdigest(),passed=True,verification='rendered research and versioned entry assets' if name=='library.html' else 'exact source bytes')
with ThreadPoolExecutor(max_workers=4) as pool:checks=list(pool.map(check,['library.html','library-learning.js','library-learning.css','read/index.html']))
production=[]
for name in ['library-learning.js','library-learning.css','read/index.html']:
 url,data=get('https://universalmind.tv',name)
 assert data==subprocess.check_output(['git','show',PRODUCTION+':Informatics/'+name],cwd=ROOT),name
 production.append(dict(url=url,unchangedSinceApprovedRelease=True))
report=dict(passed=True,stagingAssets=checks,production=production,productionCommit=PRODUCTION)
(OUT/'staging-http.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report))
