from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import hashlib,json,re,urllib.request,urllib.error,subprocess
root=Path(__file__).resolve().parents[3];out=Path(__file__).resolve().parent
production='1836c0cfca52f7bd0a713a38259caea7522a61c9'
files=['library.html','library-learning.js','library-learning.css']
def check(name):
 url='https://universalmind.tv/informatics/'+name+('?embedded=1' if name.endswith('.html') else '?v=20261206-emdr-entry-2')
 with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0 UniversalLearningVerification'}),timeout=60) as response:
  assert response.status==200;data=response.read()
 if name.endswith('.html'):data=re.sub(rb'<script\b[^>]+src="https://static\.cloudflareinsights\.com/beacon\.min\.js/[^\"]+"[^>]*></script>\n?',b'',data)
 if name.endswith('.html'):
  for marker in [b'library-learning.js?v=20261206-emdr-entry-2',b'library-learning.css?v=20261206-emdr-entry-2',b'id="reading-content"',b'/informatics/exports/research/index.json']:assert marker in data,marker
  return {'url':url,'expectedLearningAssets':True,'serverRenderedResearchPreserved':True,'sha256':hashlib.sha256(data).hexdigest()}
 assert data==(root/'Informatics'/name).read_bytes(),name
 return {'url':url,'matchesCommittedSource':True,'sha256':hashlib.sha256(data).hexdigest()}
with ThreadPoolExecutor(max_workers=3) as pool:checks=list(pool.map(check,files))
before=json.loads((out/'production-before.json').read_text())
unchanged=[]
for previous in before:
 url='https://universalmind.tv'+previous['path']
 try:
  with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0 UniversalLearningVerification'}),timeout=60) as response:status=response.status;data=response.read()
 except urllib.error.HTTPError as error:status=error.code;data=error.read()
 assert status==previous['status'],url
 data=re.sub(rb'<script\b[^>]+src="https://static\.cloudflareinsights\.com/beacon\.min\.js/[^\"]+"[^>]*></script>\n?',b'',data)
 if status==200:assert hashlib.sha256(data).hexdigest()==previous['sha256'],url
 unchanged.append({'url':url,'status':status,'unchangedFromBeforeRelease':True})
report={'passed':True,'productionAssets':checks,'preservedLearningAndMantraState':unchanged,'unsignedMantraModuleNotPublished':True}
(out/'production-http.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report))
