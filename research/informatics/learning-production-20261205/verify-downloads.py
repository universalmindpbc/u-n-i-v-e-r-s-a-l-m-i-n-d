from pathlib import Path
import concurrent.futures,hashlib,json,subprocess,time
root=Path.cwd();out=root/'research/informatics/learning-production-20261205';manifest=json.loads((root/'Informatics/exports/manifest.json').read_text());parts=[p for f in manifest['downloads'].values() for p in f['parts']]
def check(p):
 url='https://universalmind.tv/informatics/exports/'+p['file']+'?qa='+str(time.time_ns())
 process=subprocess.Popen(['curl','--fail','--silent','--show-error','--max-time','180',url],stdout=subprocess.PIPE);digest=hashlib.sha256();size=0
 while block:=process.stdout.read(1024*1024):digest.update(block);size+=len(block)
 assert process.wait()==0 and digest.hexdigest()==p['sha256'] and size==p['bytes'],p['file']
 return {'path':p['file'],'bytes':size,'sha256':digest.hexdigest(),'passed':True}
with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:results=list(pool.map(check,parts))
report={'passed':True,'datasetVersion':manifest['dataset_version'],'parts':results};(out/'download-checks.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps({'passed':True,'completeDownloadParts':len(results),'verifiedBytes':sum(r['bytes'] for r in results)}))
