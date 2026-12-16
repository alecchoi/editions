"""Reproduce race equivalents and the separate Garmin pace demonstration."""
import json, sys
from pathlib import Path
import pandas as pd
import numpy as np
from sklearn.linear_model import Ridge
from sklearn.preprocessing import StandardScaler

def fit(x,y,train,test):
    scale=StandardScaler().fit(x[train])
    model=Ridge(alpha=10).fit(scale.transform(x[train]),y[train])
    weights=model.coef_/scale.scale_
    bias=model.intercept_-scale.mean_@weights
    pred=x[test]@weights+bias
    np.testing.assert_allclose(pred,model.predict(scale.transform(x[test])))
    return dict(weights=weights.tolist(),bias=float(bias)),pred

def mae(pred,y):
    return round(float(np.mean(abs(pred-y))),1)

df=pd.read_excel(sys.argv[1],sheet_name='Sheet1')
assert df.id.is_unique
out={'races':[]}
for name,target,km in [('5K','k5',5),('10K','k10',10),('Half','mh',21.0975),('Marathon','mf',42.195)]:
    ref,base=('k10',10) if km==5 else ('k5',5)
    d=df.dropna(subset=[target+'_ti',ref+'_ti','group','typical','max','tempo','sprint'])
    d=d[(d['max']>=d.typical)&(d.typical>0)]
    train=d.group.to_numpy()<3
    test=d.group.to_numpy()==3
    assert not set(d.id[train])&set(d.id[test])
    time=d[ref+'_ti'].to_numpy()
    expected=time*(km/base)**1.06
    actual=d[target+'_ti'].to_numpy()
    y=np.log(actual/expected)
    x=np.column_stack([np.log(time),np.log(d.typical),np.log(d['max']/d.typical),d.tempo,d.sprint])
    model,p=fit(x,y,train,test)
    _,refonly=fit(x[:,:1],y,train,test)
    scores=[mae(expected[test]*adjust,actual[test]) for adjust in (1,np.exp(refonly),np.exp(p))]
    out['races'].append(dict(**model,name=name,km=km,base=base,n=int(train.sum()),test=int(test.sum()),scores=scores))
    print(name,train.sum(),test.sum(),scores)

# Never join unrelated sensor records to race outcomes.
a=pd.read_csv(sys.argv[2],compression='zip')
a=a[a['Activity Type']=='Running'].copy()
a['date']=pd.to_datetime(a.Date,format='%m/%d/%y %H:%M')
a['pace']=pd.to_timedelta('00:'+a['Avg Pace'],errors='coerce').dt.total_seconds()
a['hr']=pd.to_numeric(a['Avg HR'],errors='coerce')
a['cad']=pd.to_numeric(a['Avg Run Cadence'],errors='coerce')
a=a[a.hr.between(80,210)&a.cad.between(120,220)&a.pace.between(240,900)&(a.Distance>=1)].sort_values('date')
stride=pd.to_numeric(a['Avg Stride Length'],errors='coerce')
assert 1570<(a.cad*stride*a.pace/60).median()<1650
train=(a.date.dt.normalize()<a.date.iloc[int(len(a)*.8)].normalize()).to_numpy()
x=a[['hr','cad']].to_numpy()
y=a.pace.to_numpy()
model,p=fit(x,y,train,~train)
_,hr=fit(x[:,:1],y,train,~train)
out['sensor']=dict(**model,n=int(train.sum()),test=int(sum(~train)),scores=[mae(v,y[~train]) for v in (y[train].mean(),hr,p)],limits=np.percentile(x[train],[5,95],axis=0).round().astype(int).tolist())
print(out['sensor'])
Path(__file__).with_name('race.json').write_text(json.dumps(out,indent=2,allow_nan=False))
