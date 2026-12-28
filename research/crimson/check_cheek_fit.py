"""Reproduce the guided model locally from UMINHO-HSFD and ISSA v4. See cheek-model.md for attribution.
No shape, identifiers or raw spectra exported. Run with private data root as the sole argument.
"""
from pathlib import Path
import os,sys,json,hashlib,collections
import numpy as np, openpyxl
base=Path(sys.argv[1]).resolve()
here=Path(__file__).resolve().parent
from train_minho import features,render,daylight,samples,ridge,independent,score,WL
os.umask(0o077)

source=base/'ISSA'/'ISSA_17_Jan_2025_Yan_Lu.xlsx'
assert hashlib.md5(source.read_bytes()).hexdigest()=='67e15398f96dd9af08b5d209d2522e19'
w=openpyxl.load_workbook(source,read_only=True,data_only=True)
s=w['ISSA']
assert w['Coding Scheme']['P5'].value==2 and w['Coding Scheme']['Q5'].value=='Cheek'
r=list(s.values)
assert np.array_equal(r[1][17:48],WL)
rows=[e for e in r if isinstance(e[0],int)]
a=[e for e in rows if e[6]==2]
assert len(rows)==15256 and len(a)==2511 and all(e[8]=='SCI' and e[9]<=400 and e[10]>=700 and e[11]==10 for e in a)
assert all(e[2] is not None for e in a)
sites=np.array([e[1] for e in a],int)
ids=np.unique([str(e[2]) for e in a],return_inverse=True)[1]
Y=np.array([e[17:48] for e in a],float)/100
assert np.isfinite(Y).all() and Y.min()>0 and Y.max()<=1 and len(np.unique(ids))==2096
assert len(np.unique(sites))==11
rep=json.loads((here/'minho-report.json').read_text())
catalog=json.loads((here/'minho-files.json').read_text())
ref={i['file_id']:i['split'] for i in rep['files']}
profile=daylight()
imgs={e['id']:samples(base/'Minho'/e['file'],e,profile)[0] for e in catalog if ref[e['id']]!='validation'}
tr,te=[np.vstack([d for i,d in imgs.items() if ref[i]==k]) for k in ['train','test']]
assert len(tr)==18*2048 and len(te)==6*2048
baseline=ridge(features(tr[:,:3]),tr[:,4:])
assert abs(score(te[:,4:],features(te[:,:3])@baseline)['rmse']-rep['test']['polynomial']['rmse'])<1e-10
x=render(Y,profile)
def fit(mask):
    # Equal weight per ISSA subject key. ISSA and Minho each have half the total weight.
    idv=ids[mask]
    wt=1/np.bincount(idv)[idv]
    h=np.sqrt(wt*len(tr)/wt.sum())[:,None]
    return {'minho':baseline,'cheek_linear':ridge(x[mask]*h,Y[mask]*h),
            'cheek_poly':ridge(features(x[mask])*h,Y[mask]*h),
            'combined_poly':ridge(np.vstack([features(tr[:,:3]),features(x[mask])*h]),np.vstack([tr[:,4:],Y[mask]*h]))}
def predict(m,x):
    return ((features(x) if len(m)==10 else x)@m).clip(0,1)
def person_rmse(y,yhat,which):
    e=((y-yhat)**2).mean(axis=1)
    _,ix=np.unique(which,return_inverse=True)
    return np.sqrt(np.bincount(ix,weights=e)/np.bincount(ix))
hold=[]
for site in sorted(set(sites)):
    mask=sites==site
    assert not set(ids[mask])&set(ids[~mask])
    m=fit(~mask)
    metrics={k:float(person_rmse(Y[mask],predict(b,x[mask]),ids[mask]).mean()) for k,b in m.items()}
    hold.append(dict(source=int(site),records=int(mask.sum()),keys=len(np.unique(ids[mask])),mean_person_rmse=metrics))
report=dict(source='https://doi.org/10.6084/m9.figshare.28228571.v4',checksum_sha256=hashlib.sha256(source.read_bytes()).hexdigest(),
    total_records=len(rows),cheek=len(Y),subject_keys=len(set(ids)),origins=len(hold),grid_nm=WL.tolist(),
    input='D65 virtual sRGB 8 bit generated from measured 400–700 nm reflectance. No independent RGB photographs.',
    comparison='Hold out each entire ISSA origin in turn, average per-key RMSE within origin, then average origins equally. All variants fixed. Training includes Minho train split only where specified.',
    folds=hold,mean_source_rmse={k:np.mean([row['mean_person_rmse'][k] for row in hold]) for k in m})
m=fit(np.ones(len(Y),bool))
nist=base/'NIST'/'nist.txt'
assert hashlib.sha256(nist.read_bytes()).hexdigest()==rep['nist_file_sha256']
for label,z in [('minho_six_reused',te),('nist100_reused',independent(nist,profile))]:
    report[label]={k:score(z[:,4:],predict(b,z[:,:3]))['rmse'] for k,b in m.items()}
source=(here.parents[1]/'Informatics/lab/cheek.js').read_text()
shipped=json.loads(source.split('export const cheekModel=',1)[1])
np.testing.assert_allclose(m['combined_poly'].T,shipped['weights'],rtol=0,atol=1e-8)
expected=json.loads((here/'cheek-results.json').read_text())
for label in ('mean_source_rmse','minho_six_reused','nist100_reused'):
    for key,value in report[label].items():
        np.testing.assert_allclose(value,expected[label][key],rtol=0,atol=1e-8)
    print(label,report[label])
print('Combined model and aggregate errors reproduced')
