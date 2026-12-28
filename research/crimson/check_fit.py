"""Small generated data only. Exercises fit, held-out scoring and leakage prevention."""
import json,tempfile
from pathlib import Path
import numpy as np
from fit import train
with tempfile.TemporaryDirectory() as temp:
    root=Path(temp);pairs=[]
    rng=np.random.default_rng(10)
    a=rng.uniform(size=(3,31))
    a/=a.sum(axis=0)
    for i in range(4):
        rgb=rng.random((18,13,3))
        f=str(i)+'.npz'
        np.savez(root/f,rgb=rgb,hsi=rgb@a)
        pairs.append(dict(rgb=f,hsi=f,encoding='linear-rgb',subject=str(i),acquisition=str(i),
                         camera=str(i),split='train' if i<3 else 'test'))
    def run():
        path=root/'manifest.json'
        path.write_text(json.dumps(dict(bands_nm=list(range(400,701,10)),pairs=pairs)))
        return train(path,root/'model.json')
    r=run()
    assert r['rmse']<.01 and len(r['band_rmse'])==31
    for key in ('subject','camera','acquisition'):
        pairs[-1][key]='1'
        try:run()
        except ValueError as exc: assert key in str(exc)
        else:raise AssertionError('Split leakage')
        pairs[-1][key]='3'
    print('Synthetic 31-band fit, independent holdout and three overlap rejections passed.')
