"""Private experiment. Run from the checkout root with an approved local Notion projection."""
from collections import Counter, defaultdict
from itertools import combinations
from pathlib import Path
from statistics import correlation, mean
from typing import TypedDict
import json, os, re, sys, urllib.request

# Never trace private catalogue data or attach a provider API to the local workflow.
for variable in ('LANGSMITH_TRACING', 'LANGCHAIN_TRACING_V2', 'LANGCHAIN_TRACING'):
    os.environ[variable] = 'false'
from langgraph.graph import StateGraph, START, END

ROOT = Path('i  a m')
MCP = 'https://informatics-universal-one-staging.universalmind.workers.dev/mcp'
PUBLIC = {
    'sound': ('graph_patterns', dict(collection='sound', filters={'intervention':['music']},
                                     left='intervention', right='measurement')),
    'autonomic': ('graph_search', dict(collection='sound', filters={'intervention':['music'], 'measurement':['hrv']},
                                      text='music listening heart rate variability', groupBy='kind')),
    'anxiety': ('graph_search', dict(collection='sound', filters={'intervention':['music'], 'condition':['anxiety']},
                                    text='anxiety music', groupBy='kind')),
    'atlas': ('graph_atlas', {'modulus':9})
}

def read(file):
    return json.loads(Path(file).read_text())

def page_key(url):
    match = re.search('[0-9a-f]{32}', (url or '').lower().replace('-', ''))
    return match[0] if match else None

def numeric(x):
    return type(x) in (float,int) and 0 <= x <= 1

class State(TypedDict, total=False):
    audit: dict
    patterns: dict
    research: dict
    validation: dict

def project(mirror):
    """One local row per catalogue item. The seven initial DJ entries already occur in tracks."""
    tracks = read(ROOT/'adaptive-music-video-catalogue-v1.11.json')['tracks']
    radio = read(ROOT/'radio-station-tensor-notion-export-v1.0.json')['records']
    djs = read(ROOT/'dj-set-tensor-approved-notion-export-v1.0.json')['records']
    fields = set(tracks[0]['tensor_profile']['citizen_needs_scores']) - {'Top 4 Needs'}
    catalogue = [*tracks,*radio]
    assert len({r['id'] for r in catalogue}) == len(catalogue)
    assert {page_key(r['url']) for r in djs} <= {page_key(t['source_record_url']) for t in tracks if t['presentation']=='live_dj_set'}
    live = {page_key(r['url']):r for r in mirror['records']}
    assert None not in live and len(live)==len(mirror['records'])
    linked=set()
    counts,excluded,compared,diffs=Counter(),Counter(),Counter(),Counter()
    coverage=defaultdict(set)
    # Keep only local, reviewable item-to-field edges. Do not use notes, links or titles as model input.
    values=defaultdict(list)
    artist_pairs=defaultdict(list)
    for item in catalogue:
        key=page_key(item.get('source_record_url') or item.get('notion_page_url'))
        is_radio='need_scores' in item
        medium='Radio Station' if is_radio else 'DJ Set' if item['presentation']=='live_dj_set' else 'Music Video'
        profile=item.get('tensor_profile',{})
        views={'need_scores':item['need_scores'],'context':item.get('context',{})} if is_radio else profile
        status=item['status'] if is_radio else profile['human_review_flow']['Status']
        local=item['need_scores'] if is_radio else profile['citizen_needs_scores']
        remote=live.get(key)
        if not remote:
            excluded['no_mirror']+=1
            continue
        assert key not in linked
        linked.add(key)
        verified={}
        for field in sorted(fields):
            a,b=local.get(field),remote.get(field)
            if not numeric(a) or not numeric(b):
                continue
            compared[status]+=1
            if abs(a-b)>1e-9:
                diffs[status]+=1
            else:
                verified[field]=a
        if remote['Status']!='Approved' or status!='Approved':
            excluded['review']+=1
            continue
        if remote['Permission Scope'] not in (None,'Internal demo only','Public approved') or remote['Media Class'] not in (None,medium):
            excluded['scope_or_media']+=1
            continue
        if not verified:
            excluded['no_paired_scores']+=1
            continue
        for view,attributes in views.items():
            if isinstance(attributes,dict):
                coverage[medium].update(attributes)
        counts[medium]+=1
        values[medium].append(verified)
        if medium=='DJ Set' and item.get('artist') and all(k in verified for k in ['Calm','Recovery']):
            artist_pairs[item['artist'].casefold()].append((verified['Calm'],verified['Recovery']))
    audit=dict(sourceRecords=len(catalogue),notionProperties=mirror['field_count'],linked=len(linked),
               selected=dict(counts),excluded=dict(excluded),compared=dict(compared),differences=dict(diffs),
               profileKeys={k:len(v) for k,v in coverage.items()},scoreFields=len(fields))
    return audit,values,artist_pairs

def analyse(mirror):
    audit,values,artist_pairs=project(mirror)
    results={}
    for medium,rows in values.items():
        names=sorted(set().union(*(set(r) for r in rows)))
        def pairs(a,b):
            return [(r[a],r[b]) for r in rows if a in r and b in r]
        def coefficient(xy):
            if len(xy)<8 or min(len(set(v)) for v in zip(*xy))<2:
                return None
            return round(correlation(*zip(*xy)),3)
        xy=pairs('Calm','Recovery')
        # Exploratory ranking. Report number screened and denominator. No pooling across media.
        ranked=[]
        for a,b in combinations(names,2):
            sample=pairs(a,b)
            r=coefficient(sample)
            if r is not None:
                ranked.append(dict(fields=[a,b],n=len(sample),r=r))
        results[medium]=dict(records=len(rows),fieldsWithPairedValues=len(names),
            calmRecovery=dict(n=len(xy),r=coefficient(xy)),tested=len(ranked),
            examples=sorted(ranked,key=lambda row:-abs(row['r']))[:3])
        if medium=='DJ Set':
            distinct=sorted(set(xy))
            artists=[(mean(c for c,r in pairs_),mean(r for c,r in pairs_)) for pairs_ in artist_pairs.values()]
            results[medium].update(distinctCalmRecoveryPairs={'n':len(distinct),'r':coefficient(distinct)},
                                   byCreditedArtist={'n':len(artists),'r':coefficient(artists)})
    # Only aggregate results leave this step.
    return {'audit':audit,'patterns':results}

def rpc(name,args):
    # Private inputs never contribute to tool arguments. Only fixed public terms and
    # IDs returned by the research service can enter the read-only remote calls.
    payload={'jsonrpc':'2.0','id':1,'method':'tools/call','params':{'name':name,'arguments':args}}
    req=urllib.request.Request(MCP,data=json.dumps(payload).encode(),headers={'Content-Type':'application/json',
        'MCP-Protocol-Version':'2025-11-25','Accept':'application/json, text/event-stream','User-Agent':'Universal-Informatics-Research-QA/1.0'})
    with urllib.request.urlopen(req,timeout=30) as response:
        result=json.load(response)['result']
    if result.get('isError'):
        raise RuntimeError('MCP refused the public research request.')
    return result['structuredContent']

def evidence(state):
    # Keep the scope of each exploratory comparison explicit. No score is a physiological measure.
    assert any(v['calmRecovery']['n'] for v in state['patterns'].values())
    results={k:rpc(*v) for k,v in PUBLIC.items()}
    atlas=results['atlas']
    version=atlas['snapshot']['version']
    assert all(results[k]['selection']['version']==version for k in ('sound','autonomic','anxiety'))
    groups={r['second'][0]:r['joint'] for r in results['sound']['results'] if r['first'][0]=='music'}
    assert groups['hrv']==results['autonomic']['total']
    reviewed=[]
    for k in ['autonomic','anxiety']:
        paper=results[k]['records'][0]
        selection=PUBLIC[k][1]
        scoped={'collection':'sound','filters':selection['filters'],'id':paper['id']}
        verified=rpc('graph_publication',scoped)
        assert verified['selection']['version']==version
        record=verified['record']
        assert record['citation']==paper['citation'] and 'music' in record['mentions']['intervention']
        reviewed.append({'selection':k,'id':record['id'],'source':record['citation']['url'],
                         'design':record['design'],'limitationAvailable':bool(record['limitation'])})
    return {'research':{'version':version,'musicMentions':results['sound']['total'],'musicAndHrvMentions':groups['hrv'],
       'musicAndAnxietyIndex':results['anxiety']['total'],'sampleChecks':reviewed,
       'hypotheses':[
           {'fields':['Calm','Recovery'],'search':'autonomic','basis':'HRV is a research question only. No catalogue score measures HRV.'},
           {'fields':['Anxiety'],'search':'anxiety','basis':'Anxiety is an editorial label and a separate research index term.'}],
       'atlasPeriod':atlas['period'],'sharedPeriodCount':atlas['total'],'registerRelationship':atlas['register']['relationship']}}

def review(state):
    assert state['research']['registerRelationship']=='background_context'
    return {'validation':{'role':'Exploratory links between editorial music descriptors and research themes.',
        'comparison':'Within each medium, Pearson correlation on observed and matching values only, at least eight pairs. No missing-value substitution.',
        'interpretation':'Scores describe editorial judgements. Screening many pairs can produce chance matches. No observed listener outcomes, clinical inference or inferred Atlas effect.',
        'humanReviewRequired':True,'personalDataSent':False,'catalogueDataSent':False,'writeback':False}}

def workflow(mirror):
    g=StateGraph(State)
    g.add_node('catalogue',lambda _:analyse(mirror))
    g.add_node('public_evidence',evidence)
    g.add_node('review',review)
    g.add_edge(START,'catalogue')
    g.add_conditional_edges('catalogue',lambda s:'public_evidence' if any(v['calmRecovery']['n'] for v in s['patterns'].values()) else END)
    g.add_edge('public_evidence','review')
    g.add_edge('review',END)
    return g.compile()

if __name__=='__main__':
    mirror=read(sys.argv[1])
    result=workflow(mirror).invoke({})
    assert 'validation' in result
    Path(sys.argv[2]).write_text(json.dumps(result,indent=2,ensure_ascii=False)+'\n')
    print(result['audit'])
    print({k:v['calmRecovery'] for k,v in result['patterns'].items()})
