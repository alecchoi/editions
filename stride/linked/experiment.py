"""Exploratory fit only. There is no runner identifier for a runner-held-out test."""
import hashlib
import json
from pathlib import Path
import sys
import pandas as pd
import numpy as np
from sklearn.linear_model import Ridge
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import GroupKFold

path=Path(sys.argv[1])
if hashlib.sha256(path.read_bytes()).hexdigest()!='06fc205c290d89ba02b719fb6f2de84593095da8dfa7681dc2c77810e68aa126':
    raise ValueError('Check source version and schema')
df=pd.read_csv(path)
fields=['Distance','Max Distance','Average Speed (km/h)','Avg HR','Avg Run Cadence']
x=df[fields].to_numpy(dtype=float)
y=df['Marathon Time (s)'].to_numpy()
assert len(df)==100 and np.isfinite(x).all() and (x>0).all() and (y>0).all()
def estimate(a,b):
    scale=StandardScaler().fit(a)
    model=Ridge(alpha=10).fit(scale.transform(a),b)
    weights=model.coef_/scale.scale_
    bias=model.intercept_-scale.mean_@weights
    np.testing.assert_allclose(a@weights+bias,model.predict(scale.transform(a)))
    return weights,bias
# Diagnostic only. Group identical inputs, which cannot ensure runner separation.
_,group=np.unique(x,axis=0,return_inverse=True)
for k in [3,4,5]:
    pred=np.empty(len(y))
    for tr,te in GroupKFold(n_splits=5).split(x,y,group):
        w,b=estimate(x[tr,:k],y[tr])
        pred[te]=x[te,:k]@w+b
    print(k,'inputs, descriptive row CV MAE (s)',round(abs(y-pred).mean(),1))
w,b=estimate(x,y)
spec=dict(fields=fields,weights=w.tolist(),bias=float(b),bounds=np.percentile(x,[5,50,95],axis=0).round(2).tolist())
Path(__file__).with_name('experiment.json').write_text(json.dumps(spec,indent=2,allow_nan=False))
