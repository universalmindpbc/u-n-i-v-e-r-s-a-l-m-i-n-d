"""Train and score a camera-specific spectral baseline on permitted, local paired data."""
from pathlib import Path
import argparse, json, hashlib
import numpy as np


def arrays(item, root):
    def load(field):
        path=(root/item[field]).resolve()
        if root not in path.parents:
            raise ValueError("Keep arrays under the private manifest directory")
        key=item.get(field+"_key",field)
        if path.suffix==".npy":
            data=np.load(path,mmap_mode="r",allow_pickle=False)
        elif path.suffix==".npz":
            with np.load(path,allow_pickle=False) as f:
                data=f[key]
        elif path.suffix==".mat":
            # MATLAB 7.3 is an HDF5 container. Use explicit keys and layout.
            with path.open("rb") as f:
                hdf=b"MATLAB 7.3" in f.read(128)
            if hdf:
                import h5py
                with h5py.File(path) as f:
                    data=f[key][()].T
            else:
                from scipy.io import loadmat
                data=loadmat(path,variable_names=[key])[key]
        else:
            raise ValueError("Use .npy, .npz or .mat arrays")
        return np.moveaxis(data,item.get(field+"_axis",-1),-1)
    rgb,hsi=load("rgb"),load("hsi")
    if rgb.shape[:-1]!=hsi.shape[:-1] or rgb.shape[-1]!=3 or hsi.shape[-1]!=31:
        raise ValueError("Aligned H × W × 3 and H × W × 31 arrays required")
    rgb,hsi=rgb.reshape(-1,3),hsi.reshape(-1,31)
    idx=np.arange(len(rgb))
    if "mask" in item:
        mask=np.ravel(load("mask"))
        if mask.size!=len(rgb):
            raise ValueError("Mask size mismatch")
        idx=idx[mask>0]
    if len(idx)<12:
        raise ValueError("Too few valid pixels")
    idx=np.random.default_rng(17).choice(idx,min(len(idx),4096),replace=False)
    x=np.asarray(rgb[idx],dtype=float)/item.get("rgb_scale",1)
    y=np.asarray(hsi[idx],dtype=float)/item.get("hsi_scale",1)
    for a in (x,y):
        if not np.isfinite(a).all() or a.min()<0 or a.max()>1:
            raise ValueError("Supply finite, normalised intensities")
    if item.get("encoding")=="srgb":
        x=np.where(x<=.04045,x/12.92,((x+.055)/1.055)**2.4)
    elif item.get("encoding")!="linear-rgb":
        raise ValueError("Specify linear-rgb or srgb")
    return x,y


def features(x):
    r,g,b=x.T
    return np.column_stack((np.ones(len(r)),r,g,b,r*r,g*g,b*b,r*g,g*b,b*r))


def train(manifest,out):
    doc=json.loads(manifest.read_text())
    if doc.get("bands_nm")!=list(range(400,701,10)):
        raise ValueError("Use 31 visible bands in ascending order")
    rows=doc["pairs"]
    tr=[r for r in rows if r["split"]=="train"]
    ev=[r for r in rows if r["split"]=="test"]
    if not tr or not ev or len(tr)+len(ev)!=len(rows):
        raise ValueError("Explicit train and test splits required")
    for k in ("subject","camera","acquisition"):
        if not all(r[k] for r in rows) or {r[k] for r in tr}&{r[k] for r in ev}:
            raise ValueError("Missing or overlapping "+k)
    root=manifest.parent.resolve()
    gram=np.eye(10)*.02
    xy=np.zeros((10,31))
    for item in tr:
        x,y=arrays(item,root)
        f=features(x)
        gram+=f.T@f
        xy+=f.T@y
    w=np.linalg.solve(gram,xy)
    score=[];angles=[]
    for item in ev:
        x,y=arrays(item,root)
        pred=np.clip(features(x)@w,0,1)
        score.append(np.mean((pred-y)**2,axis=0))
        norm=np.linalg.norm(pred,axis=1)*np.linalg.norm(y,axis=1)
        valid=norm>1e-9
        if valid.any():
            cos=(pred[valid]*y[valid]).sum(axis=1)/norm[valid]
            angles.append(float(np.mean(np.degrees(np.arccos(np.clip(cos,-1,1))))))
    report=dict(test_acquisitions=len(ev),train_acquisitions=len(tr),rmse=float(np.sqrt(np.mean(score))),
                band_rmse=np.sqrt(np.mean(score,axis=0)).tolist(),angle_deg=float(np.mean(angles)) if angles else None)
    if not np.isfinite(w).all() or np.abs(w).max()>=1e4:
        raise ValueError("Invalid model")
    key=hashlib.sha256(w.tobytes()).hexdigest()[:12]
    out.write_text(json.dumps(dict(schema="crimson/rgb31-v1",encoding="linear-rgb",id="ridge-"+key,
                                   weights=w.T.tolist(),metrics=report),allow_nan=False))
    return report


if __name__=="__main__":
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("manifest",type=Path)
    ap.add_argument("out",type=Path)
    args=ap.parse_args()
    print(json.dumps(train(args.manifest,args.out)))
