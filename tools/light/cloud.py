from pathlib import Path
import numpy as np,gzip,sys
from scipy.ndimage import distance_transform_edt,gaussian_filter
d=Path(sys.argv[1])
data=np.fromfile(d/'scatter.f32','<f4').reshape(64,128,128,4)
assert np.isfinite(data).all()
w=(data[...,0]>.00045).astype('f')
mask=gaussian_filter(w,.61,mode='wrap')
fill=distance_transform_edt(mask<.08,return_indices=True,return_distances=False)
direct=data[...,1]
for i in (2,3):
    a=gaussian_filter(data[...,i],.61,mode='wrap')/np.maximum(.000001,mask)
    data[...,i]=a[tuple(fill)]
# A non-linear encoding keeps cloud edges precise at low density.
data[...,0]=np.sqrt(data[...,0]*1.91)
data[...,2]*=1.87
data[...,3]*=1.26
volume=np.clip(np.round(data*255),0,255).astype('u1')
out=Path(sys.argv[2])
out.write_bytes(gzip.compress(volume.tobytes(),compresslevel=7,mtime=0))
print(out,out.stat().st_size)
