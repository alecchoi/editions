"""Offline candidate trainer. Source provenance must be reviewed before use."""
import argparse
import json
from pathlib import Path
import numpy as np
import pandas as pd
from sklearn.linear_model import Ridge
from sklearn.preprocessing import StandardScaler

KEY=['cohort','runner_id']
BASE=['log_distance','weekly_km','longest_km','seconds_per_km','days']
SENSORS=['heart_bpm','cadence_spm']

def build(workouts, results):
    w=workouts.copy()
    r=results.copy()
    for data in [w,r]:
        if data[KEY].isna().any().any() or data[KEY].apply(lambda s:s.astype(str).str.strip().eq('').any()).any():
            raise ValueError('Missing linkage key')
        data['date']=pd.to_datetime(data.date,format='%Y-%m-%d',errors='raise')
        if data.date.isna().any(): raise ValueError('Missing date')
    if w.duplicated(KEY+['session_id']).any() or w.session_id.isna().any():
        raise ValueError('Duplicate or missing session ID')
    if r.duplicated(KEY+['event_id']).any() or r.event_id.isna().any():
        raise ValueError('Duplicate or missing race ID')
    if not (r.timing.eq('official_chip') & r.source_url.str.startswith('https://',na=False)).all():
        raise ValueError('Require reviewed official chip results with source URLs')
    if not (r.km.between(5,42.2) & (r.finish_s/r.km).between(145,900)).all():
        raise ValueError('Check race units')
    # Only complete, paired observations. Never impute a sensor from another runner.
    w=w[w.km.gt(0) & (w.seconds/w.km).between(145,900) &
        w.heart_bpm.between(60,225) & w.cadence_spm.between(100,250)]
    groups=dict(tuple(w.groupby(KEY)))
    rows=[]
    for race in r.sort_values('date').itertuples():
        key=(race.cohort,race.runner_id)
        if key not in groups: continue
        g=groups[key]
        days=(race.date-g.date).dt.days
        block=g[days.between(1,28)]
        if block.date.nunique()<8 or ((days[days.between(1,28)]-1)//7).nunique()<3: continue
        rows.append(dict(person=key,date=race.date,km=race.km,finish=race.finish_s,
            log_distance=np.log(race.km),weekly_km=block.km.sum()/4,
            longest_km=block.km.max(),seconds_per_km=block.seconds.sum()/block.km.sum(),
            days=block.date.nunique(),**{k:np.average(block[k],weights=block.seconds) for k in SENSORS}))
    if not rows: raise ValueError('No qualifying linked race windows')
    return pd.DataFrame(rows).drop_duplicates('person',keep='first')

def fit(rows,cutoff):
    train=rows[rows.date<pd.Timestamp(cutoff)]
    test=rows[rows.date>=pd.Timestamp(cutoff)]
    if set(train.person)&set(test.person): raise ValueError('Runner overlap')
    if len(train)<100 or len(test)<30: raise ValueError('Too few distinct runners for this evaluation')
    if not set(test.km)<=set(train.km): raise ValueError('Unseen test distance')
    report={'train':len(train),'test':len(test),'cutoff':cutoff,'mae_seconds':{}}
    for name,features in [('training',BASE),('training_hr',BASE+SENSORS[:1]),
                          ('training_cadence',BASE+SENSORS[1:]),('unified',BASE+SENSORS)]:
        scaler=StandardScaler().fit(train[features])
        reg=Ridge(alpha=10).fit(scaler.transform(train[features]),np.log(train.finish/train.km))
        pred=np.exp(reg.predict(scaler.transform(test[features])))*test.km
        report['mae_seconds'][name]=round(float(abs(pred-test.finish).mean()),2)
        if name=='unified':
            coeff=reg.coef_/scaler.scale_
            report['candidate']={'weights':dict(zip(features,coeff.tolist())),
                                 'intercept':float(reg.intercept_-coeff@scaler.mean_)}
    return report

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('workouts')
    parser.add_argument('results')
    parser.add_argument('--cutoff',required=True)
    parser.add_argument('--output',type=Path,required=True)
    parser.add_argument('--reviewed-source-and-license',action='store_true',required=True)
    args=parser.parse_args()
    def read(path):
        return pd.read_csv(path,dtype={k:str for k in KEY+['session_id','event_id']})
    data=build(read(args.workouts),read(args.results))
    report=fit(data,args.cutoff)
    with args.output.open('x') as out:
        json.dump(report,out,allow_nan=False,indent=2)
