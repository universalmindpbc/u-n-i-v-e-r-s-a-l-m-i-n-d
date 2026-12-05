from pathlib import Path
import concurrent.futures,hashlib,json,time,subprocess
root=Path.cwd(); origin='https://universalmind.tv'; qa=str(time.time_ns())
files=['Informatics/app.js','Informatics/shared-experience.js','Informatics/library.js','Informatics/research/learning/learning.js','Informatics/research/learning/learning.css','Informatics/research/learning/learning-shell.js','Informatics/research/learning/528-hz/index.html','Informatics/research/learning/index.html','Informatics/library-data/learning/528-hz.json','Informatics/library-data/learning/528-hz.csv','Informatics/library-data/528hz-research-register.json','Informatics/library-data/sound-edition.json','Informatics/library.css','Informatics/exports/manifest.json','Informatics/llms.txt','Informatics/read/528hz/index.html','site-navigation/runtime.js','site-navigation/routes.js']
def get(path):
 url=origin+path+('&' if '?' in path else '?')+'qa='+qa
 return 200,subprocess.check_output(['curl','--fail','--silent','--show-error','--location','--max-time','60',url])
def check(rel):
 path='/'+rel.replace('Informatics/','informatics/',1)
 if path.endswith('.html') and ('/research/learning/' in path or path.endswith('/library.html')):path+='?embedded=1'
 status,data=get(path);expected=hashlib.sha256((root/rel).read_bytes()).hexdigest();actual=hashlib.sha256(data).hexdigest();assert status==200 and actual==expected,(path,status,actual,expected)
 return {'path':path,'status':status,'sha256':actual,'matchesCommittedSource':True}
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:results=list(pool.map(check,files))
for path,is_module in [('/informatics/research/learning/528-hz/',True),('/informatics/research/learning/',False)]:
 status,data=get(path);html=data.decode();assert status==200 and 'id="learning-readable"' in html and 'id="fullscreen"' in html and 'id="connect-frame"' in html
 assert '<link rel="canonical" href="https://universalmind.tv'+path+'">' in html
 if is_module:
  assert html.count('data-study=')==12
  assert 'id="micro-sound"' in html and 'id="micro-volume"' not in html and '>Sound off<' not in html
 else:assert 'class="module-card"' in html
 results.append({'path':path,'status':status,'persistentShell':True,'readableWithoutJavaScript':True,'canonicalMatches':True,'publications':12 if is_module else None})
out=root/'research/informatics/learning-production-20261205/http-checks.json';out.write_text(json.dumps({'passed':True,'checks':results},indent=2)+'\n');print(json.dumps({'passed':True,'staticSourceMatches':len(files),'publicRoutes':2,'publications':12}))
