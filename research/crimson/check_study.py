"""Known-answer checks and generated input templates. No observations of people."""
from copy import deepcopy
import json,sys
from pathlib import Path
import numpy as np
from reference import WL, calibrate, compare, reflectance
from outcomes import evaluate,opening

def fixtures():
    rng=np.random.default_rng(42)
    tile=dict(profile='chart-1',device='example',lens='test',light='lamp-1',instrument='HSI-1',calibration_id='tile-1',
        units='counts',dark=[12]*31,white=[912]*31,white_reflectance=[.90]*31,wavelengths_nm=WL.tolist(),fwhm_nm=[6]*31)
    transform=rng.uniform(.05,.30,(3,31))
    def counts(x):return (12+1000*(x@transform)).tolist()
    chart=dict(**tile,encoding='linear-rgb',targets=[])
    for i,x in enumerate(rng.uniform(.1,.9,(28,3))):
        chart['targets'].append(dict(id='tile'+str(i),split='fit' if i<22 else 'test',rgb=x.tolist(),values=counts(x)))
    key='76266cc8-9672-4ca0-bcbc-7fb126064ccd'
    o=dict(sessionId=key,schema='crimson/cheeks-v1',mirrored=True,samplingHz=4,profile='sRGB-assumed-D65',
           model='minho-polynomial-d65-v1',rows=[],selection=dict(side='left',band=18,window='cursor'))
    session=dict(schema='crimson/session-v1',source='local',data={},marks=[220],elapsed=600,optical=o)
    ref=dict(**tile,sample_ids=['example1'],session_id=key,offset_sec=.12,
             limits=dict(max_time_s=.08,max_registration_px=2,min_valid_fraction=.8),samples=[])
    for t in [1,220,580]:
        row={'t':t}
        for side in ('left','right'):
            x=rng.uniform(.1,.8,3)
            row[side]=dict(reason=None,rgb=x.tolist(),clipping=0,texture=.015,change=.001)
            ref['samples'].append(dict(side=side,sensor_sec=t-.12,registration_px=.25,valid_fraction=.99,values=counts(x)))
        o['rows'].append(row)
    ref['samples'][1]['values'][5]=None
    for k,v in [('registration_px',3),('sensor_sec',300),('valid_fraction',.12)]:
        ref['samples'].append({**ref['samples'][0],k:v})
    study=dict(df=1,minimum_gain=.01,holdout=['device','light'],rows=[])
    for i in range(16):
        test=i>=10
        x=rng.uniform(0,1,3)
        study['rows'].append(dict(participant='s'+str(i),acquisition='v'+str(i),device='d'+str(int(test)),light='l'+str(int(test)),
            consent=True,rating_blinded=True,split='test' if test else 'train',opening_start=0,opening_end=30,
            baseline=x[:2].tolist(),rgb=x.tolist(),reconstructed=(x@transform).tolist(),measured=[float(x[2])],
            extra=[float(x[0])],outcome=float(x[2])))
    return dict(chart=chart,session=session,reference=ref,study=study)

def reject(f,*args):
    try:f(*args)
    except ValueError:return
    raise AssertionError(f.__name__+' accepted an invalid input')

def test():
    docs=fixtures()
    c,s,r,d=docs.values()
    m=calibrate(c)
    result=compare(s,r,m)
    assert result['accepted']==6 and result['excluded']=={'registration':1,'time':1,'mask':1}
    assert result['counts'][5]==5 and result['missing']==1 and result['rmse']<.001 and result['angle_deg']<1
    assert set(result['change'])=={'left','right'} and result['change']['right']['measured'][5] is None
    assert compare(s,dict(r,offset_sec=0),m)['accepted']==0
    assert np.isnan(reflectance(dict(c,wavelengths_nm=(WL+1).tolist()),c['targets'][0]['values'])[0])
    reject(calibrate,dict(c,white=c['dark']))
    reject(calibrate,dict(c,wavelengths_nm=WL[::-1].tolist()))
    reject(calibrate,dict(c,targets=c['targets']*2))
    for k,v in [('session_id','other'),('sample_ids',['tile1']),('light','daylight'),('fwhm_nm',[7]*31)]:
        reject(compare,s,dict(r,**{k:v}),m)
    reject(compare,dict(s,source='simulation'),r,m)
    reject(compare,dict(s,elapsed=500),r,m)
    series=deepcopy(s)
    base=series['optical']['rows'][0]
    series['optical']['rows']=[dict(base,t=t/4) for t in range(120)]+series['optical']['rows'][1:]
    a=opening(series)
    new=deepcopy(series)
    new['optical']['model']='crimson-minho-issa-cheek-v1'
    now=opening(new)
    assert now['rgb']==a['rgb'] and now['reconstructed']!=a['reconstructed']
    assert compare(new,r,m)['browser_model']==new['optical']['model']
    new['optical']['model']='unsupported'
    reject(opening,new)
    reject(compare,new,r,m)
    assert len(a['rgb'])==14 and len(a['reconstructed'])==62
    series['optical']['rows'][-1]['left']['rgb']=[.95,.01,.01]
    assert a==opening(series)
    series['optical']['rows']=series['optical']['rows'][70:]
    assert opening(series)=={}
    results=evaluate(d)
    assert len(results)==5 and all(z['test_participants']==6 for z in results.values())
    assert results==evaluate(d)
    for k in ('participant','acquisition','light','device'):
        a=deepcopy(d);a['rows'][0][k]=a['rows'][-1][k]
        reject(evaluate,a)
    a=deepcopy(d)
    for row,k,v in zip(a['rows'],['opening_end','consent','rating_blinded','reconstructed'],[31,False,False,[]]):
        row[k]=v
    assert evaluate(a)['E-D']['excluded']==4
    assert evaluate(a)['B-A']['excluded']==3
    json.dumps([m,result,results],allow_nan=False)
    print('Passed calibration, registration, gaps, clock correction, two sides, change, holdouts and leakage checks')
    if len(sys.argv)>1:
        dest=Path(sys.argv[1]);dest.mkdir(exist_ok=False)
        for name,obj in docs.items():(dest/(name+'.json')).write_text(json.dumps(obj,indent=2,allow_nan=False))
if __name__=='__main__':test()
