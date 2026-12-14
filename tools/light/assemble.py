"""Fit the twelve first-order irradiance volumes in a WebGL2 128x256x192 texture."""
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter, distance_transform_edt
import sys,gzip
directory=Path(sys.argv[1])
target=Path(sys.argv[2])
atlas=np.empty((192,256,128,4),np.uint8)
for i,name in enumerate(['tides','hall','vestibule','ruin','lake','moon','rotunda','bridges','vault','aisles','spring','loggia']):
    file=directory/(name+'.bin')
    draft=not file.exists() and (directory/'draft'/file.name).exists()
    if draft:file=directory/'draft'/file.name
    vol=np.fromfile(file,'<f4').reshape(64,64,64,10)
    assert np.isfinite(vol).all()
    # Dilate into masonry, to avoid black seams at the edge of a column.
    w=np.clip(1.-vol[...,8]*1.93,0,1)**3
    sigma=1.13 if draft or directory.name=='draft' else .59
    soft=gaussian_filter(w,sigma)
    rgb=gaussian_filter(vol[...,:8]*w[...,None],(sigma,sigma,sigma,0))/np.maximum(soft[...,None],.0001)
    nearest=distance_transform_edt(soft<.08,return_distances=False,return_indices=True)
    rgb=rgb[tuple(nearest)]
    # Half-precision range isn't needed. Keep vector zero at code 128.
    y=(i%2+2*(i//6))*64
    z=((i%6)//2)*64
    for idx in range(2):
        c=rgb[...,idx*4:idx*4+4].copy()
        c[...,:3]=128+c[...,:3]*255
        c[...,3]*=382.5
        atlas[z:z+64,y:y+64,64*idx:64*(idx+1)]=np.clip(np.rint(c),0,255)
    print(name,'draft' if draft else 'baked')
target.write_bytes(gzip.compress(atlas.tobytes(),compresslevel=7,mtime=0))
print(target,target.stat().st_size)
