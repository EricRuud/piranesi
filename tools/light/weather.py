"""Tileable cloud banks in a 96 x 48 x 96 metre volume.
The heights of the cloud bases are chosen for the stairs and upper galleries.
"""
import numpy as np
from scipy.ndimage import map_coordinates
from pathlib import Path
import sys
out=Path(sys.argv[1])
out.mkdir(exist_ok=True,parents=True)
rng=np.random.default_rng(278)
n=128
y,z,x=np.mgrid[:64,:n,:n].astype('f')+.5
h=y*.75+18
def noise(size,p=(y,z,x)):
    table=rng.uniform(-1.,1.,(size//2,size,size)).astype('f')
    return map_coordinates(table,np.array(p)*(size/n),order=3,mode='grid-wrap',prefilter=True)
def smooth(t):
    v=t.clip(0.,1.)
    return v*v*(3.-2.*v)
def bank(low,high):
    return smooth((h-low)/4.6)*smooth((high-h)/8.3)
# Wisps and folded edges, broad bases and cauliflower tops.
warp=noise(6)*5.5+noise(22)*1.58
p=(y+.82*warp,z+warp,x+.6*warp)
swirl=noise(12,p)+.42*noise(30,p)+.19*noise(58,p)
coarse=noise(4,p)
mid=noise(8,p)
billow=1.-abs(swirl*.83+noise(18,p)*.29)
fray=noise(42,p)*.54+noise(76,p)*.34+noise(110,p)*.17
detail=swirl*.186+billow*.345+fray*.306
weather=coarse*.44+mid*.361+detail
# Broken lower layer, then a larger bank well above the crowns of the arches.
lower=smooth((weather-.284)*2.13)*bank(19.6+1.74*mid,34.+3.1*coarse)
upper=smooth((weather-.243)*1.83)*bank(32.7+2.1*mid,59.+7.*coarse)
wisps=smooth((weather-.16)*1.64)*bank(21.,61.)
sigma=.28*lower+.495*upper+.021*wisps
sigma=sigma.astype('<f4')
sigma.tofile(out/'cloud.f32')
np.clip(.55+.25*swirl+.24*fray,0,1).astype('<f4').tofile(out/'wisps.f32')
for i in range(0,64,8):
    print('base',round(18+i*.75,1),'mean',round(float(sigma[i:i+8].mean()),4),'occupied',round(float((sigma[i:i+8]>.025).mean()),3))
