"""Verify the staged document, its public assets and complete export transport."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import hashlib, json, re, urllib.request

ROOT=Path(__file__).resolve().parents[3]
OUT=Path(__file__).resolve().parent
BASE='https://staging.universalmind.tv'
def get(url):
    request=urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0 UniversalLearningVerification'})
    return urllib.request.urlopen(request,timeout=180)

def asset(item):
    local,url=item
    with get(BASE+url) as response:
        data=response.read();status=response.status
    assert status==200,url
    # The existing edge service inserts its public analytics beacon in HTML.
    normalized=data
    if local.endswith('.html'):
        normalized=re.sub(rb'<script\b[^>]+src="https://static\.cloudflareinsights\.com/beacon\.min\.js/[^\"]+"[^>]*></script>\n?',b'',data)
    assert normalized==(ROOT/local).read_bytes(),url
    return {'url':url,'status':status,'bytes':len(data),'responseSHA256':hashlib.sha256(data).hexdigest(),'sourceSHA256':hashlib.sha256(normalized).hexdigest(),'existingAnalyticsBeaconRemovedForComparison':normalized!=data,'matchesCommittedSource':True}

assets=[('Informatics/research/learning/emdr/index.html','/informatics/research/learning/emdr/?embedded=1')]
for suffix in ['emdr.js','emdr.css','assets/va.png','assets/open-arms.png']:
    url='/informatics/research/learning/emdr/'+suffix
    if suffix in ['emdr.js','emdr.css']:
        page=(ROOT/'Informatics/research/learning/emdr/index.html').read_text()
        url=re.search(re.escape(url)+r'\?v=[^\"]+',page).group()
    assets.append(('Informatics/research/learning/emdr/'+suffix,url))
for suffix in ['emdr.json','emdr.csv','emdr-outcomes.csv','index.json']:
    assets.append(('Informatics/library-data/learning/'+suffix,'/informatics/library-data/learning/'+suffix))
assets += [('Informatics/exports/manifest.json','/informatics/exports/manifest.json'),('Informatics/research/learning/index.html','/informatics/research/learning/?embedded=1')]
with ThreadPoolExecutor(max_workers=4) as pool: checked=list(pool.map(asset,assets))

routes=[]
for suffix in ['', 'index.html']:
    url=BASE+'/informatics/research/learning/emdr/'+suffix
    with get(url) as response:
        text=response.read().decode();status=response.status
    assert status==200 and 'id="learning-readable"' in text
    assert '<title>EMDR · Movement, memory &amp; care · Universal Learning</title>' in text
    assert 'href="https://universalmind.tv/informatics/research/learning/emdr/"' in text
    assert 'Pioneering molecular research' in text and 'never to replace EMDR therapists' in text
    routes.append({'url':url,'status':status,'readableWithoutJavaScript':True,'canonical':'https://universalmind.tv/informatics/research/learning/emdr/'})

manifest=json.loads((ROOT/'Informatics/exports/manifest.json').read_text())
parts=[p for d in manifest['downloads'].values() for p in d['parts']]
def part(item):
    h=hashlib.sha256();size=0
    with get(BASE+'/informatics/exports/'+item['file']) as response:
        assert response.status==200
        while chunk:=response.read(1024*1024):h.update(chunk);size+=len(chunk)
    assert size==item['bytes'] and h.hexdigest()==item['sha256'],item['file']
    return {'file':item['file'],'bytes':size,'sha256':h.hexdigest()}
with ThreadPoolExecutor(max_workers=3) as pool: exports=list(pool.map(part,parts))
report={'passed':True,'assets':checked,'routes':routes,'exportParts':exports,'exportBytesVerified':sum(x['bytes'] for x in exports),'datasetVersion':manifest['dataset_version']}
(OUT/'staging-http.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps({'passed':True,'assets':len(checked),'routes':len(routes),'exportParts':len(exports),'exportBytesVerified':report['exportBytesVerified']}))
