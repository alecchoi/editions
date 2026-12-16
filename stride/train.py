"""Fit Stride on 2019 daily totals. See README for dataset attribution and limitations."""
import json, sys
from pathlib import Path
import numpy as np
from sklearn.ensemble import GradientBoostingRegressor
from sklearn.inspection import permutation_importance
from sklearn.linear_model import LinearRegression

def export_tree(est):
    t = est.tree_
    return [[int(t.feature[i]),round(float(t.threshold[i]),7),int(t.children_left[i]),
             int(t.children_right[i]),round(float(t.value[i,0,0]),7)] for i in range(t.node_count)]

data=np.load(sys.argv[1])
km,mins=data['km'],data['mins']
pace=np.divide(mins*60,km,out=np.zeros_like(km),where=km>0)
valid=((km==0)&(mins==0))|((km>0)&(km<=100)&(pace>=150)&(pace<=900))
rng=np.random.default_rng(42)
# Assign athletes once across all distances. Day numbers start at zero.
groups=rng.choice(3,len(km),p=[.65,.175,.175])
out={'models':[]}
for d in [5,10,21.0975]:
    athlete,day=np.where(valid & (abs(km-d)<=d*.02) & (pace>=180)&(pace<=600))
    subset=[]
    for group,(lo,hi) in enumerate([(84,243),(243,304),(304,365)]):
        idx=np.flatnonzero((groups[athlete]==group)&(day>=lo)&(day<hi))
        a,t=athlete[idx],day[idx]
        prev=t[:,None]-np.arange(28,0,-1)
        dist=km[a[:,None],prev]
        keep=valid[a[:,None],prev].all(1)&((dist>0).sum(1)>=8)
        # One qualifying day per athlete. Never choose by speed.
        shuffled=rng.permutation(idx[keep])
        subset.append(shuffled[np.unique(athlete[shuffled],return_index=True)[1]])
    ix=np.concatenate(subset)
    a,t=athlete[ix],day[ix]
    assert len(set(a))==len(a)
    train,cal,test=[groups[a]==i for i in range(3)]
    assert t[train].max()<t[cal].min() and t[cal].max()<t[test].min()
    prev=t[:,None]-np.arange(84,0,-1)
    assert (prev<t[:,None]).all()
    dist=km[a[:,None],prev].astype(float).reshape(-1,12,7)
    minutes=mins[a[:,None],prev].astype(float).reshape(-1,12,7)
    weekly=dist.sum(2)
    weekly_pace=minutes.sum(2)*60/np.maximum(weekly,.01)
    long=dist.max(2)
    if not out['models']:
        # Rounded cohort summaries only. No personal training log is exported.
        mask=train & valid[a[:,None],prev].all(1)&(weekly>0).all(1)
        out['history']=np.stack([np.median(v[mask],axis=0) for v in (weekly,weekly_pace,long)],axis=1).round(1).tolist()
        out['historyN']=int(mask.sum())
    x=np.column_stack([weekly[:,-4:].mean(1),minutes[:,-4:].sum((1,2))*60/weekly[:,-4:].sum(1),long[:,-4:].mean(1)])
    y=pace[a,t].astype(float)*d
    assert np.isfinite(x).all() and len(y[test])>100
    lin=LinearRegression().fit(x[train],y[train])
    model=GradientBoostingRegressor(n_estimators=85,max_depth=3,random_state=42).fit(x[train],y[train])
    pred=model.predict(x[test])
    err=abs(pred-y[test])
    calibration=np.sort(abs(model.predict(x[cal])-y[cal]))
    radius=int(np.ceil(calibration[int(np.ceil(.9*(len(calibration)+1)))-1]))
    imp=permutation_importance(model,x[test],y[test],scoring='neg_mean_absolute_error',n_repeats=10,random_state=42).importances_mean
    mae=[round(float(np.mean(abs(p-y[test]))),1) for p in (y[train].mean(),lin.predict(x[test]),pred)]
    counts=list(map(len,subset))
    points,freq=np.unique((np.column_stack([y[test],pred])/60).round().astype(int),axis=0,return_counts=True)
    assert sum(freq)==counts[-1]
    fixture=np.array([[40.,335.,15.]])
    out['models'].append(dict(distance=d,mae=mae,radius=radius,coverage=float(np.mean(err<=radius)),counts=counts,
        importance=imp.round(2).tolist(),start=float(model.init_.constant_[0,0]),rate=model.learning_rate,
        trees=[export_tree(tree[0]) for tree in model.estimators_],
        results=np.column_stack([points*60,freq]).tolist(),check=[fixture[0].tolist(),model.predict(fixture)[0]]))
    print(d,counts,mae,radius,np.mean(err<=radius),imp)
print(out['historyN'],out['history'][-4:])
Path(__file__).with_name('public-models.json').write_text(json.dumps(out,separators=(',',':'),allow_nan=False))
