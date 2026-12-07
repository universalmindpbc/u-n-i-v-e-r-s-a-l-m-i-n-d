import concurrent.futures,hashlib,json,subprocess,os
from pathlib import Path
from urllib.parse import quote
base="50931f946e0a6898c2ec1eade4bc8758624c93d1"
paths=subprocess.check_output(["git","diff","--name-only",base,"24979d2e2017d3e137216ccd2f952123ea13fef5","--","Informatics"]).decode().splitlines()
paths=[p for p in paths if not p.endswith((".php",".htaccess"))]
def check(p):
    url="https://universalmind.tv/informatics/"+quote(p.removeprefix("Informatics/"),safe="/")
    if p=="Informatics/library.html":url+="?adaptiveFrame=1"
    elif p.endswith(".html"):url+="?embedded=1"
    proc=subprocess.Popen(["curl","--fail","--silent","--show-error","--retry","2",url],stdout=subprocess.PIPE,stderr=subprocess.PIPE)
    digest=hashlib.sha256();size=0
    while True:
        data=proc.stdout.read(1024*1024)
        if not data:break
        digest.update(data);size+=len(data)
    error=proc.stderr.read().decode();code=proc.wait()
    local=hashlib.sha256(Path(p).read_bytes()).hexdigest()
    return {"path":p,"bytes":size,"matched":code==0 and digest.hexdigest()==local,"sha256":digest.hexdigest(),"error":error}
previous=json.loads(Path("research/informatics/music-production-20261207/source-parity.json").read_text())["results"] if os.environ.get("RETRY_FAILED")=="1" else []
retained=[r for r in previous if r["matched"] and r["sha256"]==hashlib.sha256(Path(r["path"]).read_bytes()).hexdigest()]
paths=[p for p in paths if p not in {r["path"] for r in retained}]
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:results=retained+list(pool.map(check,paths))
report={"passed":all(r["matched"] for r in results),"files":len(results),"bytes":sum(r["bytes"] for r in results),"results":results}
Path("research/informatics/music-production-20261207/source-parity.json").write_text(json.dumps(report,indent=2)+"\n")
print(json.dumps({k:v for k,v in report.items() if k!="results"}))
for r in results:
    if not r["matched"]:print(json.dumps(r))
if not report["passed"]:raise SystemExit(1)
