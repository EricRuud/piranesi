"""Measure visibility, camera steps and render coverage on a live spiral test."""
import json
from pathlib import Path
import sys
import numpy as np
from PIL import Image

folder=Path(sys.argv[1])
steps=json.loads((folder/'steps.json').read_text())
entries=[]
prev=None
for i,s in enumerate(steps):
    path=folder/f'{i:05}.jpg'
    if not path.exists():break
    with Image.open(path) as im:
        im.draft('RGB',(256,144))
        sample=np.asarray(im.convert('L').resize((256,144)),dtype='f')
    delta=np.mean(abs(sample-prev)) if i else 0.
    prev=sample
    values=[i,s['time'],s['feet'][1],s['bank'],s['draws'],sample.mean(),sample.std(),delta]
    entries.append(values)
stats=np.array(entries)
assert len(stats),'No frames yet'
print(len(stats),'of',len(steps),'draws',np.percentile(stats[:,4],[5,50,95]).round(1))
for title,mask in [('in cloud',stats[:,3]>.49),('open',stats[:,3]<.07)]:
    if not mask.any():continue
    sample=stats[mask]
    print(title,len(sample),'frames, median luminance / contrast / step',np.median(sample[:,5:],axis=0).round(2))
for label,col in [('most change',7),('least contrast',6),('darkest',5)]:
    seq=np.argsort(stats[:,col]*(-1 if col==7 else 1))
    picks=[]
    for j in seq:
        if all(abs(i-j)>12 for i in picks):picks.append(j)
        if len(picks)==6:break
    print(label,[(int(i),round(float(stats[i,col]),2)) for i in picks])
np.savetxt(folder/'exposure.csv',stats,fmt='%.4f',delimiter=',',header='frame,t,y,bank,draws,luma,contrast,step')
if '--final' in sys.argv:
    assert len(stats)==len(steps)
    assert stats[:,6].min()>2
    assert stats[1:,7].min()>.01
