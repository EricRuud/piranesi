"""Surface construction for the marble figures. Coordinates are right-handed, Y up, Z forward."""
from pathlib import Path
import numpy as np
from numpy import sin,cos,pi,sqrt,exp
from scipy.interpolate import CubicSpline, PchipInterpolator
import gzip,struct

def unit(x):
    return x/np.maximum(np.linalg.norm(x,axis=-1,keepdims=True),1e-11)

def columns(x,y,z):
    return np.stack(np.broadcast_arrays(x,y,z),axis=-1)

def rotation(ax=0,ay=0,az=0):
    X=np.array([[1,0,0],[0,cos(ax),-sin(ax)],[0,sin(ax),cos(ax)]])
    Y=np.array([[cos(ay),0,sin(ay)],[0,1,0],[-sin(ay),0,cos(ay)]])
    Z=np.array([[cos(az),-sin(az),0],[sin(az),cos(az),0],[0,0,1]])
    return Y@Z@X

def profile(rows,t,shape=False):
    a=np.array(rows)
    spline=PchipInterpolator if shape else CubicSpline
    return np.moveaxis(spline(a[:,0],a[:,1:],axis=0)(t),-1,0)

def path(points,t):
    p=np.asarray(points)
    return CubicSpline(np.linspace(0,1,len(p)),p,axis=0)(t)

def interp(values,t):
    if np.ndim(values)==0:return np.full_like(t,values)
    return PchipInterpolator(np.linspace(0,1,len(values)),values)(t)

def param(v,u,loop=False):
    return np.linspace(0,1,v+1)[:,None], np.linspace(0,1,u+(not loop),endpoint=not loop)[None,:]

def normals(p,f):
    a,b,c=p[f[:,0]],p[f[:,1]],p[f[:,2]]
    n=np.cross(b-a,c-a)
    return unit(np.stack([np.bincount(f.ravel(),np.repeat(x,3),minlength=len(p)) for x in n.T],axis=1))

class Form:
    def __init__(self,quality=1):
        self.q=quality
        self.parts=[]

    def div(self,x,m=4):
        return max(m,int(round(x*self.q)))

    def add(self,p,f):
        self.parts.append((np.asarray(p).reshape(-1,3),np.asarray(f,dtype=np.int32).reshape(-1,3)))

    def include(self,part,offset=(0,0,0),R=None,scale=1):
        mat=(np.eye(3) if R is None else R)*np.array(scale)
        mirror=np.linalg.det(mat)<0
        for p,f in part.parts:
            self.add(p@mat.T+offset,f[:,::-1] if mirror else f)

    def surface(self,p,loop=True,flip=False,caps=False):
        nv,nu=p.shape[:2]
        ids=np.arange(nv*nu).reshape(nv,nu)
        if loop:ids=np.column_stack((ids,ids[:,0]))
        a,b,c,d=ids[:-1,:-1],ids[:-1,1:],ids[1:,1:],ids[1:,:-1]
        f=np.stack([a,b,c,a,c,d],axis=-1).reshape(-1,3)
        pts=p.reshape(-1,3)
        if caps:
            pts=np.vstack((pts,p[0].mean(axis=0),p[-1].mean(axis=0)))
            for row,i in [(ids[0,::-1],nv*nu),(ids[-1],nv*nu+1)]:
                f=np.vstack((f,columns(row[:-1],row[1:],i)))
        self.add(pts,f[:,::-1] if flip else f)

    def oval(self,c,r,R=None,n=18,seg=None,displace=None):
        v,u=param(self.div(seg or n*.62,5),self.div(n,7),True)
        a=2*pi*u;b=(v-.5)*pi*.998
        p=columns(sin(a)*cos(b),sin(b),cos(a)*cos(b))
        if displace is not None:p=displace(p)
        p=p*r
        if R is not None:p=p@R.T
        self.surface(p+c,caps=True)

    def tube(self,points,r,side=None,n=10,k=None,depth=None,twist=0,fluting=None):
        t=np.linspace(0,1,self.div(k or (len(points)-1)*3,3))
        p=path(points,t)
        d=unit(np.gradient(p,axis=0))
        if side is None:
            ref=np.eye(3)[np.argmin(np.abs(d[0]))]
            s=np.empty_like(d);s[0]=unit(np.cross(d[0],ref))
            for i in range(1,len(p)):
                s[i]=unit(s[i-1]-d[i]*np.dot(s[i-1],d[i]))
        else:
            s=unit(np.cross(d,side))
        b=unit(np.cross(s,d))
        a=np.linspace(0,2*pi,self.div(n,5),endpoint=False)[None,:]+t[:,None]*twist
        f=fluting(t[:,None],a) if fluting is not None else 1.
        v=(f*sin(a)*interp(r,t)[:,None])[:,:,None]
        w=(f*cos(a)*interp(depth if depth is not None else r,t)[:,None])[:,:,None]
        self.surface(p[:,None,:]+s[:,None,:]*v+b[:,None,:]*w,caps=True)

    def merge(self):
        p=[];f=[];size=0
        for v,t in self.parts:
            p.append(v);f.append(t+size);size+=len(v)
        return np.concatenate(p),np.concatenate(f)

def pack(p,f,n,ao):
    assert np.isfinite(p).all() and np.isfinite(n).all()
    assert len(p)>0 and np.abs(p).max()<3.2767
    return (struct.pack('<II',len(p),f.size)
            +(p*1e4).round().astype('<i2').tobytes()
            +np.column_stack((n*127,np.clip(ao,0,1)*255)).round().astype('i2').astype('u1').tobytes()
            +f.astype('<u2' if len(p)<65536 else '<u4').tobytes())

def raw(path,p,f):
    path=Path(path)
    path.write_bytes(struct.pack('<II',len(p),len(f))+p.astype('<f4').tobytes()+f.astype('<u4').tobytes())
