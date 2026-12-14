"""Local implicit modelling. Uses small working grids bound to each part,
so fingers can have much finer sculptural detail than a monumental torso."""
from form import *
from scipy.ndimage import gaussian_filter

class Clay:
    def __init__(self,step):
        self.step=step
        self.objects=[]

    def add(self,start,radius,end=None,tip=None,smooth=4.,cut=False,R=None):
        a=np.array(start,dtype=float)
        b=a if end is None else np.array(end,dtype=float)
        r=np.broadcast_to(radius,3).astype(float)
        s=r if tip is None else np.broadcast_to(tip,3).astype(float)
        M=np.eye(3) if R is None else R
        extent=abs(M)@np.maximum(r,s)+smooth*.81+2*self.step
        self.objects.append((a,b,r,s,np.minimum(a,b)-extent,np.maximum(a,b)+extent,smooth,cut,M))

    def line(self,points,radii,smooth=4.,cut=False,R=None):
        rr=[radii]*len(points) if np.ndim(radii)==0 else radii
        for j in range(len(points)-1):
            self.add(points[j],rr[j],points[j+1],rr[j+1],smooth,cut,R)

    def field(self):
        bounds=np.array([o[4:6] for o in self.objects])
        origin=bounds[:,0].min(0)
        sz=np.ceil((bounds[:,1].max(0)-origin)/self.step).astype(int)+1
        if np.prod(sz)>64000000:raise MemoryError(sz)
        field=np.full(sz,250,dtype='f')
        for a,b,r,s,lo,hi,k,cut,M in self.objects:
            low=np.floor((lo-origin)/self.step).astype(int)
            high=np.ceil((hi-origin)/self.step).astype(int)+1
            sl=tuple(slice(i,j) for i,j in zip(low,high))
            part=field[sl]
            grids=np.ogrid[sl]
            x,y,z=[t.astype('f')*self.step+np.float32(origin[j]-a[j]) for j,t in enumerate(grids)]
            # Work in the principal axes of each muscle. Segments with
            # changing radius use a conical middle and rounded ends.
            if not np.allclose(M,np.eye(3)):
                x,y,z=[x*float(i)+y*float(j)+z*float(h) for i,j,h in M.T]
            axis=M.T@(b-a)
            if np.linalg.norm(axis)<.01:
                v=(sqrt((x/float(r[0]))**2+(y/float(r[1]))**2+(z/float(r[2]))**2)-1.)*float(min(r))
            else:
                q=2./(r+s)
                ax=axis*q
                D=np.linalg.norm(ax)
                u=(x*float(q[0]*ax[0])+y*float(q[1]*ax[1])+z*float(q[2]*ax[2]))/float(D)
                slope=np.clip(np.mean((s-r)*q)/D,-.95,.95)
                if abs(slope)>.001:
                    perp=sqrt(np.maximum(0.,(x*float(q[0]))**2+(y*float(q[1]))**2+(z*float(q[2]))**2-u*u))
                    u+=perp*float(slope/sqrt(1.-slope*slope))
                t=np.clip(u/float(D),0.,1.)
                x=(x-t*float(axis[0]))/(float(r[0])+t*float(s[0]-r[0]))
                y=(y-t*float(axis[1]))/(float(r[1])+t*float(s[1]-r[1]))
                z=(z-t*float(axis[2]))/(float(r[2])+t*float(s[2]-r[2]))
                v=(sqrt(x*x+y*y+z*z)-1.)*(float(min(r))+t*float(min(s)-min(r)))
            if cut:part*=-1.
            part[:]=np.minimum(v,part)-np.maximum(k-abs(v-part),0.)**2/(4.*max(k,.0001))
            if cut:part*=-1.
        return origin,field

    def mesh(self,polish=.62):
        # Surface nets, averaging the signed distance zeroes at each cell.
        origin,field=self.field()
        f=gaussian_filter(field,polish) if polish else field
        inside=f<0
        cells=np.zeros(tuple(v-1 for v in f.shape),np.uint8)
        for i,j,k in np.ndindex(2,2,2):
            cells+=inside[i:i+cells.shape[0],j:j+cells.shape[1],k:k+cells.shape[2]]
        ijk=np.array(np.where((cells>0)&(cells<8))).T
        indices=np.zeros(cells.shape,np.int32)
        indices[tuple(ijk.T)]=np.arange(len(ijk))
        pos=np.zeros_like(ijk,dtype=float)
        count=np.zeros((len(ijk),1))
        faces=[]
        for axis in range(3):
            u,v,w=np.roll(np.eye(3,dtype=int),-axis,axis=0)
            for j,k in np.ndindex(2,2):
                p=ijk+j*v+k*w
                a=f[tuple(p.T)]; b=f[tuple((p+u).T)]
                mask=(a<0)!=(b<0)
                pos[mask]+=p[mask]+u*(a[mask]/(a[mask]-b[mask]))[:,None]
                count[mask]+=1
                if not j+k:
                    q=p[mask]
                    quads=np.stack([indices[tuple((q-offset).T)] for offset in [0,v,v+w,w]],axis=1)
                    quads[a[mask]>0]=quads[a[mask]>0,::-1]
                    faces.append(quads[:,[0,1,2,0,2,3]].reshape(-1,3))
        pos/=count
        return pos*self.step+origin,np.concatenate(faces)
