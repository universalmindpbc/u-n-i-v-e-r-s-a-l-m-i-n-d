"""Participant-level comparisons of prespecified numeric outcomes. The model never accesses later features."""
import argparse,json
from pathlib import Path
import numpy as np
from reference import require,array3
from fit import features

def opening(session):
    # Derive the comparator and its extension from exactly the same opening frames.
    require(session['schema']=='crimson/session-v1' and session['source'] in ('local','import'),'Capture required')
    if session['elapsed']<30:return {}
    o=session['optical']
    source=(Path(__file__).resolve().parents[2]/'Informatics/lab/minho.js').read_text()
    model=json.loads(source.split('export const skinModel=',1)[1])
    require(o['model']==model['id'] and o['profile']=='sRGB-assumed-D65','Unknown model')
    rgb=[];bands=[]
    frames=[x for x in o['rows'] if 0<=x['t']<30]
    require(all(a['t']<b['t'] for a,b in zip(frames,frames[1:])),'Non-monotonic times')
    for side in ('left','right'):
        rows=[r[side] for r in frames if r[side]['reason'] is None and r[side]['clipping']<=.2 and r[side]['change']<=.09]
        if len(rows)<60:return {}
        x=np.array([array3(r['rgb']) for r in rows])
        if abs(x[-8:,1].mean()-x[:8,1].mean())>.08:return {}
        rgb.extend(np.r_[x.mean(0),x.std(0),np.mean([r['texture'] for r in rows])].tolist())
        bands.extend((features(x.mean(0,keepdims=True))@np.asarray(model['weights']).T).clip(0,1)[0].tolist())
    return dict(rgb=rgb,reconstructed=bands)

def prepare(doc,root):
    seen=set()
    for r in doc['rows']:
        if r.get('consent') is not True or r.get('rating_blinded') is not True: continue
        if 'session_file' not in r:continue
        path=(root/r['session_file']).resolve()
        require(path.is_relative_to(root) and path.suffix=='.json','Use a local session file')
        session=json.loads(path.read_text())
        key=session['optical']['sessionId']
        require(key and key not in seen and key==r['acquisition'],'Duplicate or mismatched recording')
        seen.add(key)
        r.pop('rgb',None);r.pop('reconstructed',None)
        r.update(opening_start=0,opening_end=30,**opening(session))
    return doc

def evaluate(doc):
    # Use identical participants, ridge effective degrees of freedom and fixed splits within a contrast.
    require(np.isfinite(doc['minimum_gain']) and doc['minimum_gain']>=0,'Set a nonnegative improvement threshold')
    require(np.isfinite(doc['df']) and doc['df']>0,'Invalid degrees of freedom')
    out={}
    blocks={'A':['baseline'],'B':['baseline','measured'],'C':['baseline','measured','extra'],
            'D':['baseline','rgb'],'E':['baseline','rgb','reconstructed']}
    for a,b in [('E','D'),('B','A'),('B','D'),('C','B'),('D','A')]:
        key=a+'-'+b
        fields=set(blocks[a]+blocks[b])
        rows=[r for r in doc['rows'] if r['consent'] is True and r['opening_end']<=30 and r['opening_end']>0
              and r['rating_blinded'] is True and all(r.get(f) for f in fields) and r.get('outcome') is not None]
        result=out[key]={'eligible':len(rows),'excluded':len(doc['rows'])-len(rows)}
        if not rows:result['status']='no eligible observations';continue
        for r in rows:
            require(r['split'] in ('train','test') and r['participant'] and r['acquisition'],'Subject and split required')
            require(all(isinstance(r[f],list) and len(r[f])==len(rows[0][f]) for f in fields),'Feature dimension changed')
            require(r['opening_start']>=0 and r['opening_start']<r['opening_end'],'Invalid opening')
        train=np.array([r['split']=='train' for r in rows]);test=~train
        for field in ['participant','acquisition',*doc.get('holdout',[])]:
            groups=[{r[field] for r in rows if r['split']==s} for s in ['train','test']]
            require(not groups[0]&groups[1],field+' leakage')
        people=np.asarray([r['participant'] for r in rows])
        subjects=np.unique(people[test])
        result['test_participants']=len(subjects)
        if len(subjects)<2 or len(set(people[train]))<3:
            result['status']='insufficient independent participants';continue
        y=np.array([r['outcome'] for r in rows],float)
        require(y.ndim==1 and np.isfinite(y).all(),'Invalid outcome')
        def design(k):
            X=np.vstack([np.concatenate([r[f] for f in blocks[k]]) for r in rows]).astype(float)
            require(np.isfinite(X).all(),'Non-finite input')
            return (X-X[train].mean(0))/np.maximum(X[train].std(0),1e-8)
        inputs=[design(k) for k in [a,b]]
        df=min(doc['df'],*(.9*np.linalg.matrix_rank(x[train]) for x in inputs))
        require(df>0,'No variation in training features')
        def errors(x):
            u,s,v=np.linalg.svd(x[train],full_matrices=False)
            lo,hi=0.,max(1.,s@s/df*2)
            for _ in range(80):
                mid=(lo+hi)/2
                if (s*s/(s*s+mid)).sum()>df:lo=mid
                else:hi=mid
            w=v.T@((s/(s*s+hi))*(u.T@(y[train]-y[train].mean())))
            loss=np.abs(x@w+y[train].mean()-y)
            return np.array([loss[test&(people==p)].mean() for p in subjects])
        aerr,berr=map(errors,inputs)
        gain=berr-aerr
        rng=np.random.default_rng(20261228)
        ci=np.percentile([rng.choice(gain,len(gain)).mean() for _ in range(2000)],[2.5,97.5])
        result.update(status='exploratory',df=float(df),mae={a:float(aerr.mean()),b:float(berr.mean())},
                      mae_reduction=float(gain.mean()),participant_interval=ci.tolist(),
                      above_threshold=bool(ci[0]>doc['minimum_gain']))
    return out

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('file',type=Path)
    file=p.parse_args().file.resolve()
    print(json.dumps(evaluate(prepare(json.loads(file.read_text()),file.parent)),indent=2,allow_nan=False))
