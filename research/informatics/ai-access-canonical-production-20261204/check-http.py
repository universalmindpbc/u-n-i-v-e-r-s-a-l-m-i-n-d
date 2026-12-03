from pathlib import Path
import urllib.request,hashlib,json,concurrent.futures,os
root=Path(os.environ['QA_SOURCE_ROOT'])
out=Path(__file__).resolve().parent
paths=(root/'tools/research-routing-release-files.txt').read_text().splitlines()
def check(p):
 url='https://universalmind.tv/'+(p.replace('Informatics/','informatics/',1) if p.startswith('Informatics/') else p)
 r=urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'UniversalMindResearchQA/1.0'}),timeout=30)
 b=r.read(); actual=hashlib.sha256(b).hexdigest();expected=hashlib.sha256((root/p).read_bytes()).hexdigest()
 if p.endswith('.js'):assert actual==expected,p
 else:assert b'/site-navigation/routes.js?v=f469034e4158' in b,p
 return {'file':p,'url':r.url,'status':r.status,'sha256':actual,'sourceHashMatch':actual==expected,'runtimeVersion':'f469034e4158'}
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool: results=list(pool.map(check,paths))
output={'passed':True,'productionAssets':len(results),'results':results}
(out/'http-results.json').write_text(json.dumps(output,indent=2)+'\n')
print({'passed':True,'productionAssets':len(results)})
