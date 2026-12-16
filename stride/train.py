"""Reproduce the synthetic Stride experiment. No external data or network access."""
import json
from pathlib import Path
import numpy as np
from sklearn.ensemble import GradientBoostingRegressor
from sklearn.inspection import permutation_importance
from sklearn.linear_model import LinearRegression

rng = np.random.default_rng(42)
distances = [5, 10, 21.0975]
n = 2400
# Independent fictional runners, ordered by simulated event week.
weeks = np.repeat(np.arange(1, 49), 50)
base = rng.uniform(270, 420, (n, 1))
volume = rng.uniform(14, 72, (n, 1))
trend = rng.normal(0, .8, (n, 1))
km = np.clip(volume + trend * np.arange(-11, 1) + rng.normal(0, 5, (n, 12)), 5, 90)
pace = base + rng.normal(0, 10, (n, 12)) - .3 * (km-volume)
longest = km * rng.uniform(.26, .51, (n, 12))
history = np.round(np.stack((km, pace, longest), axis=2), 1)
x = history[:, -4:].mean(axis=1)
assert x.shape == (2400, 3)
train, cal, test = weeks <= 32, (weeks > 32) & (weeks <= 40), weeks > 40
assert not np.any(train & test) and weeks[train].max() < weeks[cal].min() < weeks[test].min()
out = dict(models=[])
# Use a reproducible mid-range runner for the chart.
out['history'] = history[np.argmin(np.sum(((x-[40,335,15])/[8,12,4])**2,axis=1))].tolist()
def export_tree(est):
    t = est.tree_
    return [[int(t.feature[i]),round(float(t.threshold[i]),6),int(t.children_left[i]),
             int(t.children_right[i]),round(float(t.value[i,0,0]),7)] for i in range(t.node_count)]

for d in distances:
    # Latent simulation assumptions, not physiological estimates.
    endurance = np.log2(d/5)
    y = (base.ravel() - 51 + 11*endurance + 18*np.exp(-volume.ravel()/24)
         + (1+endurance)*.075*np.maximum(0,16-x[:,2])**2
         - 5*np.tanh((x[:,0]-38)/10) + rng.normal(0, 7+endurance*2, n)) * d
    lin = LinearRegression().fit(x[train],y[train])
    model = GradientBoostingRegressor(n_estimators=85,max_depth=3,random_state=42).fit(x[train],y[train])
    pred = model.predict(x[test])
    err = np.abs(pred-y[test])
    calibration = np.sort(np.abs(model.predict(x[cal])-y[cal]))
    radius = int(np.ceil(calibration[int(np.ceil(.9*(len(calibration)+1)))-1]))
    imp = permutation_importance(model,x[test],y[test],scoring='neg_mean_absolute_error',
                                 n_repeats=10,random_state=42).importances_mean
    mae = [round(float(np.mean(abs(p-y[test]))),1) for p in
           (y[train].mean(),lin.predict(x[test]),pred)]
    print(d,mae,radius,np.mean(err<=radius))
    out['models'].append(dict(distance=d,mae=mae,radius=radius,coverage=float(np.mean(err<=radius)),
        importance=imp.round(2).tolist(),start=float(model.init_.constant_[0,0]),rate=model.learning_rate,
        trees=[export_tree(t[0]) for t in model.estimators_],
        results=np.column_stack([y[test],pred]).round(2).tolist(),
        check=[x[test][0].tolist(),pred[0]]))
Path(__file__).with_name('models.json').write_text(json.dumps(out,separators=(',',':'),allow_nan=False))
