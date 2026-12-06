from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import hashlib,json,re,urllib.request,sys
ROOT=Path(__file__).resolve().parents[3]; OUT=Path(__file__).resolve().parent
mode=sys.argv[1] if len(sys.argv)>1 else 'production'
origins=['https://staging.universalmind.tv'] if mode=='preflight' else ['https://staging.universalmind.tv','https://universalmind.tv']
def check(task):
 origin,name=task
 suffix='?embedded=1' if name=='library.html' else '?v=20261206-learning-entry-4' if name.endswith(('.js','.css')) else ''
 url=origin+'/informatics/'+name+suffix
 with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0 UniversalLearningVerification','Cache-Control':'no-cache'}),timeout=90) as r:
  assert r.status==200; data=r.read(); headers=dict(r.headers)
 if name.endswith('.html'): data=re.sub(rb'<script\b[^>]+src="https://static\.cloudflareinsights\.com/beacon\.min\.js/[^\"]+"[^>]*></script>\n?',b'',data)
 if name=='library.html':
  for marker in [b'library-learning.js?v=20261206-learning-entry-4',b'library-learning.css?v=20261206-learning-entry-4',b'id="reading-content"',b'/informatics/exports/research/index.json']: assert marker in data,marker
 else: assert data==(ROOT/'Informatics'/name).read_bytes(),url
 if 'staging.' not in origin: assert 'noindex' not in headers.get('X-Robots-Tag','').lower(),url
 return dict(url=url,sha256=hashlib.sha256(data).hexdigest(),passed=True,verification='rendered research and versioned entry assets' if name=='library.html' else 'exact approved source bytes')
with ThreadPoolExecutor(max_workers=4) as pool:
 checks=list(pool.map(check,[(origin,name) for origin in origins for name in ['library.html','library-learning.js','library-learning.css','read/index.html']]))
report=dict(passed=True,originallyApprovedStagingCommit='b2ea7d7d818c6f7fcf6830828e33889e4f2dd852',checks=checks)
(OUT/(mode+'-http.json')).write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report))
