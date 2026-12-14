"""Periodic 8 m square of fractured stone. Each channel is a scalar field."""
import sys, gzip
from pathlib import Path
import numpy as np
from scipy.ndimage import map_coordinates, gaussian_filter

N=1024
rng=np.random.default_rng(9571)
y,x=np.indices((N,N),dtype='f')
def field(u,v):
    a=rng.standard_normal((v,u)).astype('f')
    return map_coordinates(a,[y*(v/N),x*(u/N)],order=3,mode='grid-wrap')
def clip(a):
    return np.clip(a,0,1)
def bake(path):
    # Gravity draws streaks between slower, broader areas of soaking.
    coarse=field(7,6)+.54*field(24,24)
    wet=.38*field(68,7)+.28*field(196,19)+.18*field(584,64)+.37*coarse
    granular=.66*field(174,166)+.47*field(448,451)+.49*rng.standard_normal(x.shape)
    patina=clip(.44+wet*.37+.11*granular)
    # Fractures split at high-angle intersections. Reduce their width down
    # each branch and weather the banks independently of the main crack.
    fissure=np.zeros_like(x)
    def split(p,heading,length,width,level):
        s=0.
        while s<length:
            d=rng.uniform(3,18)
            heading+=rng.normal(0,.26)
            a=heading+rng.normal(0,.43)
            r=width*(1-s/length)**.39
            delta=d*np.array([np.cos(a),np.sin(a)])
            t=np.arange(0,1,.32/d)[:,None]
            row,col=np.rint(p+t*delta).astype(int).T%N
            np.maximum.at(fissure,(row,col),r*(.71+.29*rng.random(row.size)))
            p=p+delta
            if level and s>.11*length and rng.random()<.163:
                split(p,a+rng.choice([-1,1])*rng.uniform(.44,1.31),
                      length*rng.uniform(.16,.53),r*.636,level-1)
            s+=d
    for i in range(42):
        split(rng.uniform(0,N,2),rng.uniform(0,6.283),rng.uniform(56,395),rng.uniform(.65,2.16),2)
    blur=lambda a,s:gaussian_filter(a,s,mode='wrap')
    edge=blur(fissure,2.4)
    holes=clip(1.4*granular+coarse*.73+3.1*edge-2.24)
    chip=clip(blur(holes,.55)*2.71+.28*holes)
    broken=clip(blur(fissure,.59)*1.42+edge*1.49+chip*.58+.11*granular)
    cavity=clip(blur(fissure,1.25)*1.68+.46*chip+.14*patina)
    light=clip(.5+1.13*(np.roll(cavity,1,1)-np.roll(cavity,-1,1))+
                     .84*(np.roll(cavity,-1,0)-np.roll(cavity,1,0))+.056*granular)
    data=np.rint(255*np.stack([broken,light,patina,clip(.5+.19*coarse+.14*granular)],axis=-1)).astype('uint8')
    print(data.shape, data.std(axis=(0,1)).round(1))
    Path(path).write_bytes(gzip.compress(data.tobytes(),compresslevel=7,mtime=0))
if __name__=='__main__':bake(sys.argv[1])
