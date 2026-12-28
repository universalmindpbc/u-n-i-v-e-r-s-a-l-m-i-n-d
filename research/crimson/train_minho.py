"""Crimson RGB31 research benchmark. No source images or individual spectra leave the input directory.
Gomes, Linhares & Nascimento (2024) UMINHO-HSFD, https://doi.org/10.6084/m9.figshare.c.7163569
CC BY 4.0. Derived RGB, spectral sampling, regression and grouped metrics are adaptations.
"""
import argparse, csv, hashlib, json
from pathlib import Path
import numpy as np
from scipy.io import loadmat
from scipy.cluster.vq import kmeans2
from fit import features

HERE=Path(__file__).resolve().parent
WL=np.arange(400,701,10)
def daylight(illuminant='D65'):
    import colour
    shape=colour.SpectralShape(400,700,10)
    obs=colour.MSDS_CMFS['CIE 1931 2 Degree Standard Observer'].copy().align(shape).values
    light=colour.SDS_ILLUMINANTS[illuminant].copy().align(shape).values
    weighted=obs*light[:,None]
    # Unit white at the selected illuminant. This is a virtual device profile only.
    rgb=weighted @ colour.RGB_COLOURSPACES['sRGB'].matrix_XYZ_to_RGB.T
    return rgb/rgb.sum(0)
def render(hsi,profile):
    x=(hsi@profile).clip(0,1)
    encoded=np.where(x<=.0031308,12.92*x,1.055*x**(1/2.4)-.055)
    x=np.round(encoded*255)/255
    return np.where(x<=.04045,x/12.92,((x+.055)/1.055)**2.4)
def samples(file,entry,profile):
    if file.stat().st_size!=entry['size'] or hashlib.md5(file.read_bytes()).hexdigest()!=entry['md5']:
        raise ValueError('Archive mismatch '+file.name)
    a=loadmat(file,variable_names=['datao'])['datao']
    if a.ndim!=3 or a.shape[2]!=33:raise ValueError('Unexpected UMINHO bands')
    v=a[:,:,:31]
    valid=np.isfinite(v).all(2)&(v.min(2)>0)&(v.max(2)<=1)
    # Exclude the artificial surround, extreme reflectances and the edge of its mask.
    mask=valid[1:-1,1:-1]&valid[:-2,1:-1]&valid[2:,1:-1]&valid[1:-1,:-2]&valid[1:-1,2:]
    y,x=np.nonzero(mask)
    sel=np.random.default_rng(entry['id']).choice(len(x),2048,replace=False)
    y,x=y[sel]+1,x[sel]+1
    ref=v[y,x]
    rgb=render(ref,profile)
    texture=np.mean([np.abs(rgb-render(v[y+dy,x+dx],profile)).mean(1)
                     for dy,dx in [(1,0),(-1,0),(0,1),(0,-1)]],axis=0)
    return np.c_[rgb,texture,ref],int(mask.sum())
def ridge(x,y,reg=.002):
    return np.linalg.solve(x.T@x+reg*np.eye(x.shape[1]),x.T@y)
def prior():
    sensor=np.exp(-.5*((WL[None,:]-np.array([605,545,455])[:,None])/np.array([42,36,31])[:,None])**2)
    sensor/=sensor.sum(1,keepdims=True)
    cov=.3+.7*np.exp(-.5*((WL[:,None]-WL[None,:])/48)**2)
    return np.linalg.solve(sensor@cov@sensor.T+.012*np.eye(3),sensor@cov)
def library(train,texture):
    # Learned spectral components with non-negative mixture weights. No pixel coordinates retained.
    ref=train[:,4:]
    x=train[:,:4 if texture else 3]
    scale=np.maximum(x.std(0),.001)
    if texture:scale[3]*=4
    centers,idx=kmeans2(x/scale,48,iter=18,minit='++',seed=32,missing='raise')
    spectra=np.array([ref[idx==i].mean(0) for i in range(len(centers))])
    def predict(test):
        dist=((test[:,None,:x.shape[1]]/scale-centers)**2).sum(2)
        w=np.exp(-12*(dist-dist.min(1,keepdims=True)))
        return (w/w.sum(1,keepdims=True))@spectra
    return predict
def local_profile(train,profile):
    # Cluster measured spectra, project the representatives through a camera model,
    # then fit overlapping local transformations of the calibrated colour.
    y=train[:,4:]
    centers,_=kmeans2(y,12,iter=15,minit='++',seed=28,missing='raise')
    colors=render(centers,profile)
    def weights(rgb):
        d=((rgb[:,None,:]-colors)**2).sum(2)
        w=np.exp(-d/.024)
        return w/np.maximum(w.sum(1,keepdims=True),1e-30)
    x=train[:,:3]
    maps=[]
    for w in weights(x).T:
        a=np.sqrt(w[:,None])
        maps.append(ridge(np.c_[np.ones(len(x)),x]*a,y*a))
    def predict(test):
        x=test[:,:3]
        return np.einsum('nk,nj,kjb->nb',weights(x),np.c_[np.ones(len(x)),x],maps,optimize=True)
    return predict
def score(y,yhat):
    pred=yhat.clip(0,1)
    diff=pred-y
    cos=(pred*y).sum(1)/np.maximum(np.linalg.norm(pred,axis=1)*np.linalg.norm(y,axis=1),1e-12)
    return dict(rmse=float(np.sqrt(np.mean(diff**2))),mae=float(np.mean(np.abs(diff))),
                angle_deg=float(np.degrees(np.arccos(cos.clip(-1,1))).mean()),
                band_rmse=np.sqrt(np.mean(diff**2,0)).tolist(),bias=diff.mean(0).tolist())
def independent(path,profile):
    rows=list(csv.reader(path.open(encoding='latin1')))
    cols=[i for i,k in enumerate(rows[7]) if k=='Average']
    data=np.array([[float(r[0])]+[float(r[j]) for j in cols] for r in rows[8:] if r[0].isdigit() and 400<=int(r[0])<=700])
    if len(cols)!=100 or data[0,0]!=400 or data[-1,0]!=700:raise ValueError('Unexpected NIST layout')
    y=np.array([np.interp(WL,data[:,0],s) for s in data[:,1:].T])
    return np.c_[render(y,profile),np.zeros(len(y)),y]
def run(folder,nist,dest):
    catalog=json.loads((HERE/'minho-files.json').read_text())
    np.random.default_rng(20261228).shuffle(catalog)
    profile=daylight()
    expected=json.loads((HERE/'minho-report.json').read_text())['nist_file_sha256']
    if hashlib.sha256(nist.read_bytes()).hexdigest()!=expected:raise ValueError('NIST table mismatch')
    samples_by_image=[]
    records=[]
    for i,entry in enumerate(catalog):
        sample,eligible=samples(folder/entry['file'],entry,profile)
        records.append(dict(file_id=entry['id'],eligible=eligible,split='train' if i<18 else 'validation' if i<23 else 'test'))
        samples_by_image.append(sample)
    train,val,test=[np.vstack(x) for x in [samples_by_image[:18],samples_by_image[18:23],samples_by_image[23:]]]
    print('Verified and sampled',len(records),'cubes',flush=True)
    x,y=train[:,:3],train[:,4:]
    linear=ridge(x,y)
    poly=ridge(features(x),y)
    candidates={'smooth':lambda a:a[:,:3]@prior(),'linear':lambda a:a[:,:3]@linear,
                'polynomial':lambda a:features(a[:,:3])@poly,
                'library_colour':library(train,False),'library_texture':library(train,True),
                'profile_local':local_profile(train,profile)}
    validation={k:score(val[:,4:],model(val))['rmse'] for k,model in candidates.items()}
    # Browser candidates are small, deterministic single-pass regressions. Lock before test.
    winner=min(('linear','polynomial'),key=validation.get)
    if validation[winner]>=validation['smooth']:raise ValueError('Keep the original baseline')
    weights=poly if winner=='polynomial' else np.vstack([np.zeros((1,31)),linear,np.zeros((6,31))])
    model=dict(schema='crimson/rgb31-v1',encoding='linear-rgb',id='minho-'+winner+'-d65-v1',weights=weights.T.round(10).tolist())
    if np.abs(weights).max()>=100:raise ValueError('Model weight out of bounds')
    report=dict(source='https://doi.org/10.6084/m9.figshare.c.7163569',profile='CIE 1931 2 degree, D65, visible 400–700 nm, normalised white, 8-bit sRGB round trip',bands_nm=WL.tolist(),samples_per_image=2048,files=records,validation_rmse=validation,selected=model['id'])
    # Same held-out locations, newly rendered neighbours, no tuning on the stress test.
    lamp=daylight('A')
    alternate=np.vstack([samples(folder/e['file'],e,lamp)[0] for e in catalog[23:]])
    np.testing.assert_array_equal(alternate[:,4:],test[:,4:])
    for name,a in [('test',test),('illuminant_A',alternate),('nist',independent(nist,profile))]:
        results={k:score(a[:,4:],m(a)) for k,m in candidates.items() if k!='library_texture' or name!='nist'}
        report[name]=results
        print(name,len(a),{k:round(v['rmse'],6) for k,v in results.items()},flush=True)
    # A separate 16-band fit on 400, 420, ..., 700 nm, scored on the same pixels.
    report['sixteen_nm']=WL[::2].tolist()
    report['linear16']=score(test[:,4::2],test[:,:3]@ridge(x,y[:,::2]))
    report['common16']={k:score(test[:,4::2],m(test)[:,::2])['rmse'] for k,m in candidates.items()}
    report['selected_by_image']=[score(a[:,4:],candidates[winner](a))['rmse'] for a in samples_by_image[23:]]
    report['nist_file_sha256']=hashlib.sha256(nist.read_bytes()).hexdigest()
    report['nist_source']='https://doi.org/10.18434/M38597'
    dest.mkdir(exist_ok=True,parents=True)
    (dest/'minho-report.json').write_text(json.dumps(report,indent=2,allow_nan=False)+'\n')
    (dest/'minho.js').write_text('// UMINHO-HSFD, Gomes, Linhares & Nascimento (2024), doi:10.6084/m9.figshare.c.7163569\n// CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ · Derived D65 colour regression.\nexport const skinModel='+json.dumps(model,separators=(',',':'))+'\n')
    # Only nonparticipant colours for cross-runtime verification.
    chips=np.array([[.16,.11,.09],[.55,.22,.06],[.85,.62,.31]])
    (dest/'parity.json').write_text(json.dumps(dict(input=chips.tolist(),output=(features(chips)@weights).clip(0,1).tolist()),indent=2)+'\n')
    print('Browser selection',winner)
if __name__=='__main__':
    parser=argparse.ArgumentParser()
    for key in ('folder','nist','dest'):parser.add_argument(key,type=Path)
    args=parser.parse_args()
    run(args.folder,args.nist,args.dest)
