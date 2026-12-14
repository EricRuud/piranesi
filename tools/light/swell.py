"""Periodic wave and refracted illumination volume. Each layer stores height,
two analytic gradients and the irradiance of a submerged receiver. Coordinates
are in metres. No external images, models or ocean data are required.
"""
import sys,gzip,time
from pathlib import Path
from scipy.ndimage import gaussian_filter
from scipy.fft import ifft2,fftfreq
import numpy as np
pi=np.pi
N=128
frames=96
L=9.6
duration=9.6
rng=np.random.default_rng(17423)
kx,kz=np.meshgrid(fftfreq(N,d=L/N)*2*pi,fftfreq(N,d=L/N)*2*pi)
k=np.maximum(.001,np.hypot(kx,kz))
# Gravity-wave dispersion quantized onto a common temporal period.
omega=np.rint(duration*np.sqrt(9.81*k)/(2*pi))*2*pi/duration
direction=(.57*kx-.82165*kz)/k
amplitude=np.exp(-.65*(3.12/k)**2-.68*(k/22.6)**2)/(k**2.025)
amplitude*=np.sqrt(.066+.21*direction**2+.88*np.maximum(direction,0)**4)
amplitude[k>34]=0.
start=amplitude*(rng.normal(size=(N,N))+1j*rng.normal(size=(N,N)))
start[0,0]=0.
def spatial(a):
    return ifft2(a).real
start*=.0174/spatial(start).std()
def coeff(t):return start*np.exp(-1j*omega*t)
def at(t):
    a=coeff(t)
    return spatial(a),spatial(a*(1j*kx)),spatial(a*(1j*kz))

# Illuminate at a constant azimuth. Integrate photon footprints at subpixel
# positions, including a short exposure and a finite apparent solar size.
light=np.array([-.51,-1.,.38])
light/=np.linalg.norm(light)
eta=1./1.333
f0=eta*light
d0=np.sqrt(1.-eta**2*(1.-light[1]**2))
def refract(x,z,h,sx,sz,depth):
    inv=1./np.sqrt(1.+sx*sx+sz*sz)
    n1=-sx*inv;n2=inv;n3=-sz*inv
    c=-n1*light[0]-n2*light[1]-n3*light[2]
    b=eta*c-np.sqrt(1.-eta*eta*(1.-c*c))
    d=(depth+h)/np.maximum(.22,-f0[1]-b*n2)
    # Shift relative to the mean refracted direction. The shader adds
    # the actual receiver's offset back according to its water depth.
    xp=x+(d*(f0[0]+b*n1)-depth*f0[0]/d0)*N/L
    zp=z+(d*(f0[2]+b*n3)-depth*f0[2]/d0)*N/L
    return splat(xp,zp)

def splat(xp,zp):
    i=np.floor(xp).astype(np.int32);j=np.floor(zp).astype(np.int32)
    a=xp-i;b=zp-j
    out=np.zeros(N*N)
    for di,dj in [(0,0),(1,0),(1,1),(0,1)]:
        loc=((j+dj)%N)*N+(i+di)%N
        w=(a if di else 1-a)*(b if dj else 1-b)
        out+=np.bincount(loc.ravel(),w.ravel(),N*N)
    return out.reshape(N,N)

def footprints(t,sub,shutter):
    x,z=np.ogrid[:N*sub,:N*sub]
    x,z=z.astype('f')/sub,x.astype('f')/sub
    def fine(a):
        b=np.zeros((N*sub,)*2,dtype=np.complex64)
        r=N//2
        for i in [slice(0,r),slice(-r,None)]:
            for j in [slice(0,r),slice(-r,None)]:b[i,j]=a[i,j]
        return ifft2(b,overwrite_x=True).real*(sub**2)
    for j in range(shutter):
        dt=(j+.5)/shutter-.5
        a=coeff(t+dt*.047)
        h=fine(a)
        sx=fine(a*(1j*kx));sz=fine(a*(1j*kz))
        yield x,z,h,sx,sz

def focus(t,sub,shutter):
    power=np.zeros((N,N))
    for x,z,h,sx,sz in footprints(t,sub,shutter):
        for depth,weight in [(1.05,.24),(1.68,.59),(2.27,.17)]:
            power+=weight*refract(x,z,h,sx,sz,depth)
    return gaussian_filter(power/power.mean(),.29,mode='wrap')

def bake(out,sub,shutter):
    data=np.zeros((frames,N,N,4),dtype=np.uint8)
    began=time.monotonic()
    for i in range(frames):
        t=i*duration/frames
        h,x,z=at(t)
        c=focus(t,sub,shutter)
        values=np.stack([128+h*1850,128+x*387,128+z*387,132*np.sqrt(c)],axis=-1)
        data[i]=np.clip(np.round(values),0,255).astype('u1')
        if i%8==7:
            print(i+1,'of',frames,'in',round(time.monotonic()-began,1),'seconds;',np.round(data[i].std(axis=(0,1)),1),flush=True)
    Path(out).write_bytes(gzip.compress(data.tobytes(),compresslevel=6,mtime=0))
if __name__=='__main__':bake(sys.argv[1],int(sys.argv[2]),int(sys.argv[3]))
