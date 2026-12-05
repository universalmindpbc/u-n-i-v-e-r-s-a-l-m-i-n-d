from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import hashlib,json,re,urllib.request,subprocess
root=Path(__file__).resolve().parents[3];out=Path(__file__).resolve().parent
production='1836c0cfca52f7bd0a713a38259caea7522a61c9'
files=['library.html','library-learning.js','library-learning.css']
def check(name):
 url='https://staging.universalmind.tv/informatics/'+name+('?embedded=1' if name.endswith('.html') else '?v=20261206-emdr-entry-2')
 with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0 UniversalLearningVerification'}),timeout=60) as response:
  assert response.status==200;data=response.read()
 if name.endswith('.html'):data=re.sub(rb'<script\b[^>]+src="https://static\.cloudflareinsights\.com/beacon\.min\.js/[^\"]+"[^>]*></script>\n?',b'',data)
 if name.endswith('.html'):
  for marker in [b'library-learning.js?v=20261206-emdr-entry-2',b'library-learning.css?v=20261206-emdr-entry-2',b'id="reading-content"',b'/informatics/exports/research/index.json']:assert marker in data,marker
  return {'url':url,'expectedLearningAssets':True,'serverRenderedResearchPreserved':True,'sha256':hashlib.sha256(data).hexdigest()}
 assert data==(root/'Informatics'/name).read_bytes(),name
 return {'url':url,'matchesCommittedSource':True,'sha256':hashlib.sha256(data).hexdigest()}
with ThreadPoolExecutor(max_workers=3) as pool:checks=list(pool.map(check,files))
url='https://universalmind.tv/informatics/library-learning.js?v=20261205-education'
with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0 UniversalLearningVerification'}),timeout=60) as response:data=response.read()
assert data==subprocess.check_output(['git','show',production+':Informatics/library-learning.js'],cwd=root)
report={'passed':True,'stagingAssets':checks,'productionLearningEntryUnchanged':True,'productionCommit':production}
(out/'staging-http.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report))
