"""Offline calibration and comparison of pre-registered paired cheek regions. Use private files."""
import argparse, hashlib, json
from collections import Counter
from pathlib import Path
import numpy as np
from fit import features
from train_minho import ridge, score, WL

def require(ok,msg):
    if not ok: raise ValueError(msg)

def browser_model(identifier):
    # Resolve only shipped models. Never accept file paths from a session.
    for filename, symbol in [('minho.js','skinModel'),('cheek.js','cheekModel')]:
        source=(Path(__file__).resolve().parents[2]/'Informatics/lab'/filename).read_text()
        model=json.loads(source.split('export const '+symbol+'=',1)[1])
        if model['id']==identifier:return model
    raise ValueError('Unknown browser model')

def grid(doc):
    wl=np.asarray(doc['wavelengths_nm'],float)
    width=np.asarray(doc['fwhm_nm'],float)
    require(wl.ndim==1 and 2<=len(wl)<=2048 and np.isfinite(wl).all() and np.all(np.diff(wl)>0),'Wavelength order')
    require(width.shape==wl.shape and np.isfinite(width).all() and np.all(width>0),'Bandwidth')
    return wl

def reflectance(doc,values):
    wl=grid(doc)
    raw=np.asarray(values,float)
    require(raw.shape==wl.shape,'Reference band count')
    if doc['units']=='counts':
        d,w=[np.asarray(doc[k],float) for k in ('dark','white')]
        tile=np.asarray(doc['white_reflectance'],float)
        require(all(a.shape==wl.shape and np.isfinite(a).all() for a in [d,w,tile]) and np.all(w>d)
                and np.all((tile>0)&(tile<=1)),'Dark or white invalid')
        raw=(raw-d)*tile/(w-d)
    else:require(doc['units']=='reflectance','Uncalibrated units')
    mask=np.isfinite(raw)&(raw>=0)&(raw<=1)
    # Never invent a missing band or extrapolate past the native support.
    out=np.full(31,np.nan)
    for i,nm in enumerate(WL):
        j=int(np.searchsorted(wl,nm))
        if j>=len(wl):continue
        if wl[j]==nm:
            if mask[j]:out[i]=raw[j]
        elif j and mask[j-1] and mask[j] and wl[j]-wl[j-1]<=10:
            out[i]=np.interp(nm,wl[j-1:j+1],raw[j-1:j+1])
    return out

def array3(values):
    x=np.asarray(values,float)
    require(x.shape==(3,) and np.isfinite(x).all() and np.all((x>=0)&(x<=1)),'Invalid linear RGB')
    return x
def ident(doc):
    keys=['profile','device','lens','light','instrument','calibration_id']
    require(all(isinstance(doc[k],str) and doc[k].strip() for k in keys),'Incomplete acquisition metadata')
    return {k:doc[k] for k in keys}
def jsonable(a):return [float(v) if np.isfinite(v) else None for v in a]
def calibrate(doc):
    meta=ident(doc)
    grid(doc)
    require(doc['encoding']=='linear-rgb','Linear RGB required')
    tiles=doc['targets']
    require(len({r['id'] for r in tiles})==len(tiles),'Repeated calibration target')
    for r in tiles:require(r['split'] in ('fit','test'),'Target split')
    def subset(split):
        group=[r for r in tiles if r['split']==split]
        require(len(group)>=(10 if split=='fit' else 1),'Too few independent targets')
        x=np.array([array3(r['rgb']) for r in group])
        y=np.array([reflectance(doc,r['values']) for r in group])
        require(np.isfinite(y).all(),'Unsupported band in calibration')
        return x,y
    x,y=subset('fit')
    h,t=subset('test')
    require(np.linalg.matrix_rank(x)==3,'Independent colour targets required')
    weights=ridge(x,y)
    key=hashlib.sha256(json.dumps(doc,sort_keys=True,allow_nan=False).encode()).hexdigest()[:16]
    return dict(schema='crimson/rgb31-v1',id='cal-'+key,encoding='linear-rgb',weights=np.vstack([np.zeros((1,31)),weights,np.zeros((6,31))]).T.tolist(),
                metadata=meta,target_ids=[r['id'] for r in tiles],wavelengths_nm=doc['wavelengths_nm'],fwhm_nm=doc['fwhm_nm'],
                held_out=score(t,h@weights))

def compare(session,ref,model):
    require(ident(ref)==model['metadata'],'Device, lens, light or profile mismatch')
    grid(ref)
    for k in ['wavelengths_nm','fwhm_nm']:require(ref[k]==model[k],'Instrument response mismatch')
    require(session['schema']=='crimson/session-v1' and session['source'] in ('local','import'),'Local captures only')
    o=session['optical']
    require(o['profile']=='sRGB-assumed-D65' and o['samplingHz']==4,'Unsupported capture encoding')
    times=[r['t'] for r in o['rows']]
    require(all(0<=t<=session['elapsed']<=600 for t in times) and all(a<b for a,b in zip(times,times[1:])),'Frame order')
    require(o['schema']=='crimson/cheeks-v1' and o['mirrored'] is True,'Patch orientation')
    require(not set(ref['sample_ids'])&set(model['target_ids']) and ref['sample_ids'],'Calibration overlap')
    require(ref['session_id']==o['sessionId'] and o['sessionId'],'Wrong session')
    limits=ref['limits']
    for k in ['max_time_s','max_registration_px','min_valid_fraction']:
        require(np.isfinite(limits[k]) and limits[k]>0,'Invalid tolerance')
    require(limits['min_valid_fraction']<=1 and limits['max_time_s']<=.26,'Invalid time or coverage limit')
    require(np.isfinite(ref['offset_sec']),'Invalid offset')
    excluded=Counter()
    require(model['schema']=='crimson/rgb31-v1' and model['encoding']=='linear-rgb','Unknown model')
    predictions=np.asarray(model['weights'],float)
    require(predictions.shape==(31,10) and np.isfinite(predictions).all(),'Model shape')
    # Reproduce the browser estimate on the same pixels as the calibration fit.
    deployed=browser_model(o['model'])
    public_weights=np.asarray(deployed['weights'])
    rows=[]; used=set()
    for r in ref['samples']:
        side=r['side']
        require(side in ['left','right'],'Unknown side')
        t=r['sensor_sec']+ref['offset_sec']
        if not np.isfinite(t) or not 0<=t<=600:excluded['time']+=1;continue
        if not 0<=r['registration_px']<=limits['max_registration_px']:excluded['registration']+=1;continue
        if not limits['min_valid_fraction']<=r['valid_fraction']<=1:excluded['mask']+=1;continue
        patch=min(o['rows'],key=lambda p:abs(p['t']-t),default=None)
        if patch is None or abs(patch['t']-t)>limits['max_time_s']:excluded['time']+=1;continue
        if patch[side]['reason'] is not None or patch[side]['rgb'] is None:excluded['quality']+=1;continue
        pair=(side,patch['t'])
        if pair in used:excluded['duplicate']+=1;continue
        y=reflectance(ref,r['values'])
        if np.isfinite(y).sum()<2:excluded['bands']+=1;continue
        rgb=array3(patch[side]['rgb'])
        pred=(features(rgb[None,:])@predictions.T).clip(0,1)[0]
        public=(features(rgb[None,:])@public_weights.T).clip(0,1)[0]
        rows.append(dict(browser=public.tolist(),browser_error=jsonable(public-y),side=side,t=patch['t'],delta_sec=patch['t']-t,measured=jsonable(y),
                         predicted=pred.tolist(),error=jsonable(pred-y)))
        used.add(pair)
    out=dict(schema='crimson/reference-v1',metadata=model['metadata'],model=model['id'],session_id=o['sessionId'],accepted=len(rows),excluded=dict(excluded),pairs=rows,
             units='reflectance',bands_nm=WL.tolist(),limits=limits,offset_sec=ref['offset_sec'],change={})
    if not rows:return out
    error=np.array([r['error'] for r in rows],dtype=float)
    good=np.isfinite(error)
    count=good.sum(0)
    browser_error=np.array([r['browser_error'] for r in rows],float)
    out.update(browser_model=o['model'],browser_rmse=float(np.sqrt(np.nanmean(browser_error**2))),
               missing=int((~good).sum()),counts=count.tolist(),rmse=float(np.sqrt(np.nanmean(error**2))),
               band_rmse=jsonable(np.sqrt(np.nansum(error**2,0)/np.where(count,count,np.nan))),
               bias=jsonable(np.nansum(error,0)/np.where(count,count,np.nan)))
    angles=[]
    for r,mask in zip(rows,good):
        a=np.asarray(r['measured'],float)[mask];b=np.asarray(r['predicted'])[mask]
        den=np.linalg.norm(a)*np.linalg.norm(b)
        if den>0:angles.append(float(np.degrees(np.arccos(np.clip(a@b/den,-1,1)))))
    out['angle_deg']=float(np.mean(angles)) if angles else None
    for side in ['left','right']:
        group=[r for r in rows if r['side']==side]
        delta=[]
        for lo,hi in [(0,30),(570,600)]:
            selected=[[r[k] for k in ['measured','predicted','browser','error']] for r in group if lo<=r['t']<hi]
            if not selected:break
            e=np.asarray(selected,float);n=np.isfinite(e).sum(0)
            delta.append(np.nansum(e,0)/np.where(n,n,np.nan))
        if len(delta)==2:
            out['change'][side]={k:jsonable(v) for k,v in zip(['measured','calibrated','browser','calibrated_error'],delta[1]-delta[0])}
    return out
if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('source',type=Path);parser.add_argument('output',type=Path)
    parser.add_argument('--session',type=Path);parser.add_argument('--model',type=Path)
    a=parser.parse_args()
    require(bool(a.session)==bool(a.model),'Supply both a session and its calibration or neither')
    source=json.loads(a.source.read_text())
    if a.session:
        result=compare(json.loads(a.session.read_text()),source,json.loads(a.model.read_text()))
    else:result=calibrate(source)
    with a.output.open('x') as f:json.dump(result,f,indent=2,allow_nan=False)
