import hashlib,json,re,subprocess
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
root=Path(__file__).resolve().parents[3]
origin='https://staging.universalmind.tv'
def fetch(route):
    raw=subprocess.check_output(['curl','--fail','--silent','--show-error','--max-time','45','-D','-',origin+route])
    headers,body=raw.split(b'\r\n\r\n',1)
    while headers.startswith(b'HTTP/1.1 200 Connection established'):
        headers,body=body.split(b'\r\n\r\n',1)
    return headers.decode(),body
paths=['i  a m/research/heart-check-navigation.js','i  a m/research/heart-check-context.js','i  a m/research/shen-heart-rate.js','i  a m/research/shen-heart-rate.css','i  a m/globe.js','i  a m/vogue-self-report.html','iam/check-in/index.html','i  a m/index.html','i  a m/index-alt.html','i  a m/globe.html','i  a m/community-globe.html','iam/tv/index.html']
def check_file(path):
    route='/'+path.replace('i  a m/','vogue/iam/',1)
    expected=hashlib.sha256((root/path).read_bytes()).hexdigest()
    headers,body=fetch(route+'?navigationShell=1&v='+expected[:12])
    actual=hashlib.sha256(body).hexdigest()
    assert actual==expected,(path,actual,expected)
    return {'route':route,'sha256':actual,'matchesCommittedSource':True}
with ThreadPoolExecutor(max_workers=4) as pool:
    checks=list(pool.map(check_file,paths))
headers,body=fetch('/vogue/iam/heart-check.php?offer=heart-rate&selection_source=checkin')
assert 'cross-origin-opener-policy: same-origin' in headers.lower()
assert 'cross-origin-embedder-policy: require-corp' in headers.lower()
for name in ['heart-check-navigation','heart-check-context']:
    digest=hashlib.sha256((root/('i  a m/research/'+name+'.js')).read_bytes()).hexdigest()[:12]
    assert (name+'.js?v='+digest).encode() in body
research_headers,research_body=fetch('/vogue/iam/research.php?study=1&embedded=1')
assert b'study-heart-check' in research_body
assert 'cross-origin-opener-policy: same-origin' in research_headers.lower()
legacy_headers,legacy_body=fetch('/vogue/iam/research.php?offer=heart-rate&selection_source=checkin')
assert 'location: heart-check.php?offer=heart-rate&selection_source=checkin' in legacy_headers.lower()
result={'staticFiles':checks,'heartCheckIsolationHeaders':True,'phpScriptVersionsMatch':True,'studyMarkupPreserved':True,'legacyRedirectPreservesQuery':True}
(root/'research/qa/shen-completed-handoff-20261129/http.json').write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps(result,indent=2))
