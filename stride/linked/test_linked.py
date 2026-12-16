"""Fabricated fixtures only. Do not interpret outputs as performance evidence."""
import unittest
import pandas as pd
from train import build,fit

def sample(n=1):
    w,r=[],[]
    for i in range(n):
        day=pd.Timestamp('2023-04-01')+pd.Timedelta(days=i)
        key=dict(cohort='test',runner_id=str(i))
        r.append(dict(**key,event_id=str(i),date=day,km=10,finish_s=3000+i,
                      timing='official_chip',source_url='https://example.invalid'))
        for j in range(1,29,3):
            w.append(dict(**key,session_id=str(j),date=day-pd.Timedelta(days=j),km=5+i%3,
                          seconds=1900+i,heart_bpm=135+i%20,cadence_spm=160+i%9))
    return pd.DataFrame(w),pd.DataFrame(r)

class Checks(unittest.TestCase):
    def test_calendar(self):
        w,r=sample()
        expected=build(w,r)
        for offset in [0,1,-29]:
            other=w.iloc[[0]].assign(session_id='extra',date=r.date[0]+pd.Timedelta(days=offset),km=10)
            pd.testing.assert_frame_equal(expected,build(pd.concat([w,other]),r))
        self.assertEqual(expected.weekly_km.iloc[0],12.5)
    def test_unmatched(self):
        w,r=sample()
        for bad in [w.assign(cohort='other'),w.assign(runner_id='no'),w.assign(cadence_spm=None),w.assign(heart_bpm=None)]:
            with self.assertRaises(ValueError):build(bad,r)
    def test_labels(self):
        w,r=sample()
        for bad in [r.assign(timing='watch'),r.assign(source_url=''),pd.concat([r,r])]:
            with self.assertRaises(ValueError):build(w,bad)
    def test_small(self):
        with self.assertRaises(ValueError):fit(build(*sample()),'2023-07-10')
    def test_pipeline(self):
        rows=build(*sample(140))
        report=fit(rows,'2023-07-10')
        self.assertEqual(report['test'],40)
        self.assertEqual(len(report['mae_seconds']),4)
        self.assertEqual(len(report['candidate']['weights']),7)
        with self.assertRaises(ValueError):fit(pd.concat([rows,rows.iloc[:1].assign(date=pd.Timestamp('2024-01-01'))]),'2023-07-10')
if __name__=='__main__':unittest.main()
