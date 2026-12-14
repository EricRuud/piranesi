"""Cast sunlight off the animated gravity waves onto the architecture above.
RG stores the square roots of radiance at two heights. Origin, phase and
azimuth match the transmission simulation. The shader interpolates the two
receivers and checks for direct sun at the estimated point of reflection.
"""
from swell import np, N, frames, duration, footprints, splat, light, gaussian_filter, L
import time,sys,gzip
from pathlib import Path

def receivers(t,sub,shutter):
    power=np.zeros((N,N,2))
    for x,z,h,sx,sz in footprints(t,sub,shutter):
        k=2.*(light[1]-light[0]*sx-light[2]*sz)/(1.+sx*sx+sz*sz)
        ux=(light[0]+k*sx)/np.maximum(.22,light[1]-k)
        uz=(light[2]+k*sz)/np.maximum(.22,light[1]-k)
        for i,dy in enumerate((.82,2.54)):
            px=x+((dy-h)*ux+dy*light[0]/light[1])*N/L
            pz=z+((dy-h)*uz+dy*light[2]/light[1])*N/L
            power[...,i]+=splat(px,pz)
    return gaussian_filter(power/power.mean(),(.33,.33,0),mode='wrap')

def bake(filename,sub=6,shutter=3):
    data=np.zeros((frames,N,N,2),dtype='u1')
    start=time.monotonic()
    for i in range(frames):
        irradiance=receivers(i*duration/frames,sub,shutter)
        data[i]=np.clip(np.rint(123.*np.sqrt(irradiance)),0,255)
        if not (i+1)%8:
            print(i+1,'of',frames,'after',round(time.monotonic()-start,1),'s',data[i].std(axis=(0,1)),flush=True)
    Path(filename).write_bytes(gzip.compress(data.tobytes(),compresslevel=7,mtime=0))

if __name__=='__main__':bake(sys.argv[1],*map(int,sys.argv[2:]))
