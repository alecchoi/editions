"""Read the CC BY 4.0 daily CSV from Kaggle. Keep private intermediates outside the repository."""
import sys
import pandas as pd
import numpy as np
from pathlib import Path

def prepare(source, target):
    days = pd.date_range('2019-01-01','2019-12-31')
    size=40000
    km=np.full((size,len(days)),np.nan,dtype='f')
    mins=np.full_like(km,np.nan)
    for block in pd.read_csv(source,usecols=['datetime','athlete','distance','duration'],
                              compression='zip' if str(source).endswith('.zip') else None,chunksize=500000):
        i=block.athlete.to_numpy()
        j=days.get_indexer(block.datetime)
        assert i.min()>=0 and i.max()<size and j.min()>=0
        km[i,j]=block.distance
        mins[i,j]=block.duration
    print(np.isfinite(km).sum(),np.nanmax(km),np.nanmedian(mins[km>0]/km[km>0]))
    np.savez(target,km=km,mins=mins)
if __name__=='__main__':
    prepare(Path(sys.argv[1]),Path(sys.argv[2]))
