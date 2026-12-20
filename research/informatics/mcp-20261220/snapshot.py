"""Read once from staging. Verify public releases and split candidate pairs locally.
A candidate is a work assignment, never an observed relationship.
"""
from pathlib import Path
from urllib.parse import urlparse
from hashlib import sha256
from zipfile import ZipFile
from io import BytesIO
import json, subprocess, sys

base='https://informatics-universal-one-staging.universalmind.workers.dev/mcp'
def get(url):
    u=urlparse(url)
    assert u.netloc=='staging.universalmind.tv' and u.scheme=='https' and u.path.startswith('/informatics/')
    return subprocess.check_output(['curl','-fsS','--max-time','160',url])

def ranges(n,k):
    if not 1<=k<=n:
        raise ValueError('Use at least one and at most one assignment per pair.')
    for i in range(k):
        yield i*n//k,(i+1)*n//k

def prepare():
    req={'jsonrpc':'2.0','id':1,'method':'tools/call','params':{'name':'graph_atlas','arguments':{'modulus':9}}}
    raw=subprocess.check_output(['curl','-fsS','--max-time','30','-H','Content-Type: application/json',
          '-H','Accept: application/json, text/event-stream','--data-binary',json.dumps(req),base])
    data=json.loads(raw)['result']['structuredContent']
    snap=data['snapshot']
    # The records, manifest and archive are independently accessible without a private session.
    cache={}
    for name in ['research','atlasManifest','atlasArchive','register']:
        url=snap[name]
        cache[name]=get(url)
        file=Path('Informatics')/url.split('/informatics/')[1]
        assert sha256(cache[name]).digest()==sha256(file.read_bytes()).digest(),name
    assert sha256(cache['research']).hexdigest()==snap['researchSHA256']
    research=json.loads(cache['research'])
    assert research['version']==snap['version']
    papers=sorted(p['id'] for p in research['records'])
    assert len(papers)==len(set(papers))==snap['publications']
    manifest=json.loads(cache['atlasManifest'])
    atlas=sorted(manifest['records'],key=lambda r:r['modulus'])
    assert [r['modulus'] for r in atlas]==list(range(1,1002))
    with ZipFile(BytesIO(cache['atlasArchive'])) as z:
        for entry in atlas:
            b=z.read(entry['file'])
            assert sha256(b).hexdigest()==entry['sha256'],entry['file']
            record=json.loads(b)
            assert all(entry[k]==record[k] for k in ('id','modulus','pisano_period'))
    reg=json.loads(cache['register'])
    publications={p['id']:p for p in research['records']}
    references={p['id']:p for p in reg['publications']}
    for link in data['register']['exactDoiLinks']:
        assert references[link['registerId']]['doi'].lower()==publications[link['publicationId']]['doi'].lower()
    snapshot={k:sha256(v).hexdigest() for k,v in cache.items()}
    fingerprint=sha256(json.dumps(snapshot,sort_keys=True).encode()).hexdigest()
    return atlas,papers,snapshot,fingerprint

def verify(shards):
    atlas,papers,hashes,fingerprint=prepare()
    total=len(atlas)*len(papers)
    seen=bytearray(total)
    sizes=[]
    for lo,hi in ranges(total,shards):
        sizes.append(hi-lo)
        for pos in range(lo,hi):
            ai,pi=divmod(pos,len(papers))
            # Stable work identity is (fingerprint, atlas[ai].id, papers[pi]).
            assert atlas[ai]['id'] and papers[pi] and not seen[pos]
            seen[pos]=1
    assert all(seen) and max(sizes)-min(sizes)<=1
    return {'snapshot':fingerprint,'sha256':hashes,'publicDownloads':len(hashes),'records':len(papers),
            'verifiedAtlasFiles':len(atlas),'localPartitions':shards,'smallest':min(sizes),'largest':max(sizes),
            'assignedPairs':sum(sizes),'duplicateAssignments':0,'unassigned':0,'agentLaunches':0,
            'scope':'Local allocation test only. No biomedical inference or simultaneous agent load test.'}

if __name__=='__main__':
    result=verify(int(sys.argv[1]) if len(sys.argv)>1 else 1000)
    print(result)
    Path(__file__).with_suffix('.json').write_text(json.dumps(result,indent=2)+'\n')
