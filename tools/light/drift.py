"""Water particle displacement, compression and advected foam on the swell grid."""
import gzip, sys
from pathlib import Path
from scipy.ndimage import map_coordinates
from swell import N,L,duration,frames,np,k,kx,kz,omega,spatial,coeff

def particles(t):
    # Horizontal particle orbit for each deep-water mode. Its phase is
    # a quarter cycle ahead of elevation. The negative slopes at the
    # crests contract area, while troughs stretch it.
    d=1j*coeff(t)/k
    x,z=kx*d,kz*d
    J=(1+spatial(1j*kx*x))*(1+spatial(1j*kz*z))-spatial(1j*kz*x)**2
    return spatial(x),spatial(z),1-J,spatial(-1j*omega*x),spatial(-1j*omega*z)

def bake(dest):
    dt=duration/frames
    history=np.zeros((N,N))
    rows,cols=np.indices(history.shape)
    motions=[particles(i*dt) for i in range(frames)]
    data=np.empty((frames,N,N,4),np.uint8)
    # Warm up for a period so there is no jump at the loop seam.
    for n in range(2*frames):
        i=n%frames
        x,z,compression,vx,vz=motions[i]
        source=np.clip((compression-.119)/.174,0,1)
        step=dt*N/L
        back=[rows-vz*step,cols-vx*step]
        carried=map_coordinates(history,back,order=1,mode='grid-wrap')
        history=np.maximum(source**1.26,carried*np.exp(-dt/.54))
        data[i]=np.clip(np.rint(np.stack((128+x*1990,128+z*1990,
            128+compression*385,history*255),axis=-1)),0,255)
    print('RMS fluctuation in each channel',data.std(axis=(0,1,2)).round(2))
    print('Mean frame delta and loop seam',np.abs(np.diff(data.astype(float),axis=0)).mean(),np.abs(data[0].astype(float)-data[-1]).mean())
    Path(dest).write_bytes(gzip.compress(data.tobytes(),compresslevel=7,mtime=0))
if __name__=='__main__':bake(sys.argv[1])
