import json,hashlib,urllib.request,concurrent.futures,subprocess
from pathlib import Path
root=Path(__file__).resolve().parents[3];out=root/'research/informatics/learning-528-20261205';origin='https://staging.universalmind.tv';manifest=json.loads((root/'Informatics/exports/manifest.json').read_text())
paths=['library.js','library.css','library-data/528hz-research-register.json','library-data/library.json','library-data/sound-edition.json','library-data/learning/528-hz.json','library-data/learning/528-hz.csv','library-data/learning/index.json','research/learning/index.html','research/learning/528-hz/index.html','research/learning/learning.css','research/learning/learning.js','read/528hz/index.html','exports/manifest.json']+[f'exports/{p["file"]}' for v in manifest['downloads'].values() for p in v['parts']]
def check(p):
 request=urllib.request.Request(origin+'/informatics/'+p+'?qa=learning-20261205-micro-32416c57b',headers={'User-Agent':'Mozilla/5.0'})
 proc=subprocess.Popen(['curl','--fail','--silent','--show-error','--max-time','120',request.full_url],stdout=subprocess.PIPE)
 h=hashlib.sha256();size=0
 while True:
  block=proc.stdout.read(1024*1024)
  if not block:break
  h.update(block);size+=len(block)
 assert proc.wait()==0,p
 digest=hashlib.sha256((root/'Informatics'/p).read_bytes()).hexdigest();assert h.hexdigest()==digest,p
 return {'path':p,'bytes':size,'sha256':digest,'passed':True}
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool: results=list(pool.map(check,paths))
request=urllib.request.Request(origin+'/robots.txt',headers={'User-Agent':'Mozilla/5.0'})
assert 'Disallow: /' in subprocess.check_output(['curl','--fail','--silent',request.full_url],text=True)
report={'passed':True,'exactStaticFiles':len(results),'completeDatasetParts':sum(len(v['parts']) for v in manifest['downloads'].values()),'stagingExcludedFromIndexing':True,'files':results}
(out/'http-verification.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps({k:v for k,v in report.items() if k!='files'}))
