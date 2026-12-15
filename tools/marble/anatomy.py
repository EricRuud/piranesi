"""Portrait fitting, rooted hair, eye colour and skin for the two sitters.
The eyelids, eyeballs, lips and dentition share a single continuous warp.
The origin of each fitted head sits just above the bottom of the chin.
"""
import json
import numpy as np
from numpy import pi,sin,cos,exp
from scipy.sparse import csr_matrix
from scipy.interpolate import LinearNDInterpolator,RegularGridInterpolator
from scipy.ndimage import gaussian_filter, distance_transform_edt
from form import Form,columns,unit
from metahuman import surfaces,select,archetypes

def smooth(t):
    t=np.clip(t,0,1)
    return t*t*(3-2*t)

def bell(x,w):
    return exp(-(x/w)**2)

def fit(points,old):
    x,y,z=(points-[0,1388,16]).T
    a=abs(x)
    s=np.sign(x)
    forward=smooth((z-8)/48)
    def dab(u,v,w,h):
        return bell(a-u,w)*bell(y-v,h)*forward
    # Extend the mandible below the cheekbones. Work on both sides in
    # the same coordinates, with a little variation at the nose and jaw.
    dx=x*(.081*bell(y-24,30)-.054*bell(y-86,35)*smooth((a-64)/18))
    dz=4.5*dab(14,4,26,13)+2.2*dab(32,118,23,8)-1.7*dab(32,100,17,9)
    dy=.87*sin(x*.057)*bell(y-87,45)
    dx+=.88*dab(0,69,10,20)-1.32*dab(0,8,25,14)
    dy-=3.5*dab(4,7,39,11)
    if old:
        dx+=x*(.046*bell(y-73,22)-.051*bell(y-50,16)-.025*bell(y-155,31))
        dx-=1.23*s*dab(9,64,9,13)
        dz+=5.6*dab(4,83,8,24)+3.4*dab(1,62,8,10)-3.2*dab(9,36,17,9)
        dz+=4.31*dab(44,80,14,10)-4.53*dab(45,51,16,17)
        dz-=2.4*dab(19+.43*(58-y),48,3.6,14)
        dz+=2.31*dab(31,93,17,3.4)-2.03*dab(33,90-.13*(a-32),17,2.5)
        dz-=1.63*dab(4.8+.12*(y-122),125,2.6,10)
        for j in range(3):
            dz-=.91*dab(22,133+6*j+1.57*sin(.14*x+j)+.002*a*a,27,2)
        dy+=3.51*dab(25,37,11,9)+1.53*s*dab(23,116,16,10)
        dy-=2.19*dab(2,62,11,13)+1.1*dab(11,10,29,17)
        dy+=5*smooth((y-119)/81)
    else:
        dx+=x*(.036*bell(y-54,41)+.026*bell(y-147,38))
        dx+=s*(2.24*dab(13,64,10,13)+1.18*dab(22,37,11,8))
        dz-=4.92*dab(3,84,11,18)+2.32*dab(4,71,11,12)
        dz+=2.55*dab(14,61,7,6)+2.02*dab(36,75,21,18)
        dz+=2.64*dab(11,35,19,8)-2*dab(37,52,16,11)
        dy+=3.3*dab(22,36,10,10)+1.5*s*dab(18,32,13,10)
        dy+=1.42*dab(28,120,20,10)+1.52*dab(4,67,9,10)
        # Sharper planes below the zygoma, a stronger chin and a slight
        # lift at the lip corners. This field also fits the teeth and lids.
        dx+=s*(3.15*dab(49,36,14,19)+1.76*dab(19,12,13,11)-1.42*dab(53,55,11,11))
        dz+=3.56*dab(14,8,19,11)+3.2*dab(44,79,16,13)-2.3*dab(43,52,14,18)
        dy+=1.86*dab(24,37,10,8)+1.09*dab(44,104,11,7)-1.4*dab(19,123,9,8)
        dz+=2.3*dab(18,117,19,7)
        # Draw in the masseter and the plane below the cheekbone.
        # Preserve the cheek crest, tear trough and outer eye corners.
        dx-=s*(5.3*dab(54,47,25,30)+2.45*dab(42,24,24,22))
        dx-=x*.046*bell(y-51,46)*smooth((a-21)/29)
        dz-=3.68*dab(42,56,18,19)+1.86*dab(54,37,21,23)
        dy-=1.26*dab(14,12,22,16)
    # Narrow the cut below the occipital bone to fit the neck socket.
    collar=smooth((9-y)/44)*smooth((62-z)/26)
    return columns((x+dx)*(1-.37*collar),y+dy,(z+dz)*(1-.29*collar)-8*collar)

def pigment(v,old,rng):
    x,y,z=v.T
    a=abs(x)
    front=smooth((z-4)/45)
    def mask(u,h,w,d):
        return (bell(a-u,w)*bell(y-h,d)*front)[:,None]
    skin=np.array([.574,.364,.224] if old else [.406,.203,.12])
    c=skin*rng.normal(.995,.036,(len(x),1))
    c+=mask(39,74,19,14)*[.073,.003,.007]+mask(8,66,14,8)*[.085,.012,.005]
    c-=mask(30,104,22,13)*[.062,.049,.027]+mask(30,94,19,4)*[.043,.028,.009]
    c*=1-.31*mask(11,59,5,2.2)-.11*mask(5,27,13,3)
    lip=bell(a,24)[:,None]*mask(9,36+.067*x,21,7.4)
    c+=lip*[.092,-.079,.008]
    c*=1-.52*mask(7,36.1,13,1.22)
    c*=1-.29*mask(33,14+.53*a,34,16)-.24*mask(10,49,14,5)
    if old:
        c*=1-.163*mask(19+.43*(58-y),48,3.6,14)-.195*mask(31,90,19,2.4)
        c*=1-.08*mask(44,53,13,15)-.16*mask(4.8+.12*(y-122),125,2.6,10)
        for j in range(4):
            c*=1-.09*mask(46,100-(j-.8)*(.27*(a-46)+3),9,1.03)
            c*=1-.14*mask(22,133+6*j+1.57*sin(.14*x+j)+.002*a*a,24,1.1)
        for _ in range(60):
            c*=1-rng.uniform(.06,.26)*mask(rng.uniform(33,62),rng.uniform(55,107),rng.uniform(.65,1.9),1.51)
    return np.maximum(c,.005)

class Scalp:
    """Interpolate radius in an unwrapped cylinder, using the outside
    contour of the head so teeth and inner lip loops cannot seed hairs."""
    def __init__(self,p):
        x,y,z=p.T
        a=np.arctan2(x,z)
        r=np.hypot(x,z)
        valid=(r>37)&~((abs(x)>68)&(y<120)&(abs(z)<23))
        # Separate the front of the face from the ear and the mouth bag.
        grid=np.zeros((257,381))
        ix=np.clip(np.rint(y+24).astype(int),0,256)
        jx=np.rint(a*190/pi+190).astype(int)
        np.maximum.at(grid,(ix[valid],jx[valid]),r[valid])
        sparse=grid>0
        coords=np.column_stack(np.nonzero(sparse))
        x,y=np.indices(grid.shape)
        fill=LinearNDInterpolator(coords,grid[sparse],fill_value=0)(x,y)
        near=distance_transform_edt(fill==0,return_distances=False,return_indices=True)
        field=gaussian_filter(fill[tuple(near)],(1.45,1.18))
        self.radius=RegularGridInterpolator((np.arange(257)-24,np.linspace(-pi,pi,381)),field)
    def __call__(self,a,h,lift=0):
        angle=(a+pi)%(2*pi)-pi
        r=self.radius(np.broadcast_arrays(np.clip(h,-23,220),angle))+lift
        return columns(sin(a)*r,h,cos(a)*r)

class Portrait:
    def __init__(self):
        self.m=Form()
        self.col=[]
        self.items=[]
    def finish(self,c,part):
        shape=self.m.parts[-1][0].shape
        self.col.append(np.broadcast_to(np.reshape(c,(-1,3)),shape))
        self.items.append(np.full(shape[0],part,dtype='u1'))
    def add(self,v,f,c,part=0):
        self.m.add(v,f)
        self.finish(c,part)
    def stroke(self,p,r,c,side=None):
        # Ribbon with a shallow ridge along its centre. Parallel transport
        # keeps the tip from flipping when the tangent turns around a curl.
        t=unit(np.gradient(p,axis=0))
        n=unit(p-[0,116,0]) if side is None else np.broadcast_to(side,p.shape)
        u=unit(np.cross(t,n))
        for i in range(1,len(p)):
            if u[i]@u[i-1]<0:u[i]*=-1
        v=unit(np.cross(u,t))
        f=np.linspace(0,1,len(p))
        w=(r*(.15+.85*sin(pi*f**.79)**.62)*(1-.52*f))[:,None]
        strand=np.stack([p+u*w,p+v*w*.65,p-u*w],axis=1)
        self.m.surface(strand,loop=False)
        self.finish((np.array(c)[None,None,:]*(.61+.45*f[:,None,None])*np.array([.73,1.21,.95])[None,:,None]),2)
    def result(self):
        return (*self.m.merge(),np.concatenate(self.col),np.concatenate(self.items))

def jaw_weights(p,f,landmarks):
    # A height mask cannot distinguish upper from lower lip where they
    # touch. Pin their real edges and diffuse through connected triangles.
    x,y,z=p.T
    weight=(1-smooth((y-27)/21))*smooth((z-4)/71)
    mobile=(abs(x)<38)&(y>19)&(y<54)&(z>62)
    for side in ('l','r'):
        for edge in ('inner','outer'):
            for lip,target in [('lower',1),('upper',0)]:
                ids=landmarks[f'crv_lip_{lip}_{edge}_{side}']['vIDs']
                blend=1-smooth((abs(x[ids])-12)/12)
                weight[ids]+=blend*(target-weight[ids])
                mobile[ids]=False
    row=f.ravel()
    col=np.roll(f,1,axis=1).ravel()
    edges=csr_matrix((np.ones(len(row)),(row,col)),shape=(len(p),len(p)))
    neighbours=(edges+edges.T)[mobile]
    degree=np.maximum(np.asarray(neighbours.sum(axis=1)).ravel(),1)
    for _ in range(42):
        weight[mobile]=(neighbours@weight)/degree
    return weight

def head(old):
    rng=np.random.default_rng(725+old)
    obj=Portrait()
    (v,f),teeth,saliva,*eyes=surfaces('Face')
    p=fit(v,old)
    curves=archetypes().parents[2]/'MetaHumanAnimator/Content/MeshFitting/Template/curves_config.json'
    landmarks=json.loads(curves.read_text())['data']
    # Anchor the wet lower rim and the lashes to real lid margins.
    for side in ['l','r']:
        upper=p[landmarks['crv_eyelid_upper_'+side]['vIDs']]
        lower=p[landmarks['crv_eyelid_lower_'+side]['vIDs']]
        obj.stroke(upper+[0,0,.34],.98,[.033,.016,.009],[0,0,1])
        obj.stroke(lower+[0,0,.28],.57,[.58,.337,.25],[0,0,1])
        for j,root in enumerate(upper[7::2]):
            t=np.linspace(0,1,5)[:,None]
            arc=root+[0,0,.36]+t*[np.sign(root[0])*1.75,-1.23,3.1]+t*t*[0,2.33,-.25]
            obj.stroke(arc,.29,[.035,.017,.01],[0,1,0])
    weighted,f=select(np.column_stack((p,jaw_weights(p,f,landmarks))),f,p[:,1]>-31)
    p=weighted[:,:3]
    first=sum(len(a) for a in obj.items)
    obj.add(p,f,pigment(p,old,rng))
    obj.add(fit(teeth[0],old),teeth[1],[.44,.388,.312],3)
    obj.add(fit(saliva[0],old),saliva[1],[.054,.019,.022],3)
    for globe,tri in eyes:
        # Keep the MetaHuman cornea and the negative space between the
        # lids. A radial fan adds the iris, pupil and limbal ring.
        centre=(globe.min(0)+globe.max(0))*.5
        eye=fit(globe,old)
        shade=.62+.36*bell(eye[:,1]-102,3.7)
        obj.add(eye,tri,shade[:,None]*[.693,.63,.552],1)
        a=np.linspace(0,2*pi,48,endpoint=False)[None,:]
        r=np.array([.001,1,2.1,2.72,2.92,3.2,3.9,4.66,5.2,5.61,5.87,6.09])[:,None]
        u=.932*r*cos(a)+(.24 if old else .16)*np.sign(centre[0])
        w=.932*r*sin(a)-(.38 if old else .55)
        iris=columns(u,w,np.sqrt(13.54**2-u*u-w*w))
        q=iris+centre
        q=fit(q.reshape(-1,3),old).reshape(q.shape)
        obj.m.surface(q)
        light=(.65+.31*sin(39*a+r*1.4)+.14*cos(19*a))*(.8-.41*sin(a))
        c=light[...,None]*[.22,.105,.043]
        c[r[:,0]<2.87]=[.009,.006,.006]
        c[r[:,0]>5.49]=[.027,.019,.012]
        c[np.hypot(iris[:,:,0]+2.26,iris[:,:,1]-1.19)<.98]=[1,1,.99]
        if not old:
            c+=np.exp(-((r-4.2)/.84)**2)[...,None]*[.048,.017,.005]
            c[np.hypot(iris[:,:,0]+2.06,iris[:,:,1]-1.38)<1.21]=[1,1,.97]
        obj.finish(c,1)
    hair(obj,p,old,rng)
    v,f,c,part=obj.result()
    # Pack six bits of jaw influence under two material bits.
    x,y,z=v.T
    jaw=(1-smooth((y-28)/10))*smooth((z-9)/62)
    jaw[first:first+len(p)]=weighted[:,3]
    jaw[(part==2)&(y>29)&(z>71)]=0
    return v,f,c,(part<<6)|np.rint(jaw*63).astype('u1')

def unshorn(obj,scalp,s,dark,rng):
    """Short hooked curls over a denser, longer growth under the jaw.
    Angle runs from the philtrum around each cheek to the ear."""
    t=np.linspace(0,1,13)
    # Follow the actual cheek, then leave its surface below the jaw.
    # A few scattered roots sit above the denser growth at the edge.
    for j in range(387):
        u=(j+.5)/387
        a=1.311*u
        corner=smooth((a-.147)/.165)
        line=22-5*bell(a-.179,.095)+16*corner+45*u**1.85+14*bell(a-1.26,.116)
        line+=2.3*sin(9*a+s)+1.61*cos(18*a-.37*s)
        start=line+rng.normal(0,3.73)+rng.random()**8*7-15*rng.random()**3
        # Shorter under the ear, full through the angle of the jaw and
        # the throat. The longer locks turn back under their own weight.
        start=min(start,23+54*smooth((a-.18)/.41))
        edge=-21+46*u**2.04+3*sin(11*a+.54*s)+2.36*cos(21*a+s)
        end=edge+rng.normal(0,3.39)+rng.random()**3*19
        y=start+(end-start)*t
        seed=8.8*sin(a*7+s)+.7*rng.normal()
        helix=seed+(12.9+2.41*sin(a*11))*t+1.91*t*t
        curl=sin(t*pi*.84)**.73
        root=6+24*u**1.82
        angle=s*(a-.117*u*t+.051*curl*sin(helix)+.026*sin(7*t+s+23*a))
        exposed=smooth((root+9-y)/35)
        depth=1+curl*(6.4+3.18*cos(helix)+2.7*sin(16*a)+rng.uniform(-2,2))
        path=scalp(angle,np.maximum(y,root),depth)
        path[:,1]=y+curl*1.68*sin(helix+.683)
        path[:,0]*=1-.154*exposed
        path[:,2]-=exposed*(19+4*cos(helix*.5))
        c=dark*rng.uniform(.78,3.52)
        obj.stroke(path,rng.uniform(1.39,2.89),c)
        # Small highlights and stray coils around each dark lock.
        path+=columns(sin(angle),0,cos(angle))*(2.35+1.03*sin(helix))[:,None]
        obj.stroke(path,rng.uniform(.49,1.19),c*1.62)
        if j%4==0:
            path+=columns(s*3.2*cos(helix),.98*sin(helix*1.37),2.65*sin(helix))
            obj.stroke(path,.46,c*1.95)
    # Start at the base of the nose, sweep around the vermilion and
    # merge the longer outer fibres into the curl below the cheek.
    for j in range(142):
        u=(j+.5)/142
        a=.001+.242*u
        phase=9*t+u*12+s
        angle=s*(a+(.033+.106*u)*t+.011*sin(phase))
        start=52.1-5.18*u*u+rng.normal(0,1.15)
        y=start-(7.73+10.2*u**2.61+rng.normal(0,1.15))*t+1.48*sin(5*t)*u
        lift=.55+sin(t*2.28)*(4.38+1.21*cos(phase)+rng.uniform(-1.2,1.9))
        obj.stroke(scalp(angle,y,lift),rng.uniform(.68,1.43),dark*rng.uniform(.74,3.4),[0,0,1])


def hair(obj,p,old,rng):
    scalp=Scalp(p)
    dark=np.array([.068,.038,.022] if old else [.039,.021,.014])
    # Grow the arch from the inner brow out to the tapering tail.
    for s in [-1,1]:
        for j in range(84):
            f=j/84
            t=np.linspace(0,1,5)
            a=.125+.469*f+(.055+.085*f)*t
            y=118+4.6*sin(4.97*(a-.14))-12*np.maximum(a-.49,0)
            y+=s*(1.98 if old else .86)-1.72*old+rng.normal(0,1.38)*(1-.48*f)+4*t*(1-f)-2.91*t*t
            b=scalp(s*a,y,.84+1.77*sin(pi*t))
            obj.stroke(b,rng.uniform(.52,1.17),dark*rng.uniform(.36,1.8),[0,0,1])
    # The colour behind the part is darker than its tips.
    def edge(a):
        if not old:
            return 164-47*(1-cos(a))-18*bell(abs(a)-1.13,.185)+3*sin(4*a)-4*cos(5*a)+4*bell(a-.36,.24)
        return 174-44*(1-cos(a))-21*bell(abs(a)-1.18,.24)+3.6*sin(4*a)-4.8*cos(5*a)
    a=np.linspace(-pi,pi,151,endpoint=False)[None,:]
    t=np.linspace(0,1,35)[:,None]
    y=edge(a)+(210+old*4-edge(a))*t
    cap=scalp(a,y,(.83 if old else 3.7)+2*t)
    cap[:,:,[0,2]]*=np.sqrt(1-smooth((t[...,None]-.74)/.27)**2)
    obj.m.surface(cap,caps=True)
    obj.finish(dark*.76,2)
    if old:
        for j in range(540):
            a=rng.uniform(-pi,pi)
            t=np.linspace(0,1,17)
            b=a+(.286*np.sign(a+.73)+.82)*sin(t*1.71)+.053*sin(t*7+a*4)
            start=edge(a)+rng.uniform(-3,4)
            y=start+(213-start)*sin(t*1.51)
            rise=1.3+sin(t*pi)**.8*(5+11.5*bell(a-.01,.79)+rng.uniform(-1.3,2.5))
            path=scalp(b,y,rise)
            path[:,[0,2]]*=np.sqrt(1-smooth((y[:,None]-194)/21)**2)
            path[:,1]+=rise*t
            c=dark*rng.uniform(.44,2.57)+.22*rng.random()**3*bell(abs(a)-1.37,.42)
            obj.stroke(path,rng.uniform(1.33,3.53),c)
            if j%2==0:
                obj.stroke(path+unit(path-[0,113,0])*1.97,.52,c*1.85)
    else:
        # A loose gathering of long curls. Interpolate along great
        # circles on the cranial ellipsoid to sweep hair from the
        # forehead, temples and nape into a single knot at the back.
        centre=np.array([0,119,-6])
        radius=np.array([78,95,94])
        knot=unit(np.array([-.041,.53,-.85]))
        t=np.linspace(0,1,37)[:,None]
        for j in range(272):
            a=2*pi*j/272-pi
            h=edge(a)+rng.uniform(-4.2,5.2)
            root=scalp(a,h,1.4).reshape(3)
            u=unit((root-centre)/radius)
            v=unit(knot+[.15*sin(a),.16*cos(a),.09*cos(a)])
            tangent=unit(v-u*(v@u))
            east=unit(np.cross(u,tangent))
            theta=t*np.arccos(np.clip(u@v,-1,1))
            radial=u*cos(theta)+tangent*sin(theta)
            front=bell(a+.25,.82)
            width=(sin(t*pi)**.44)*(.77+.29*cos(21*a)+rng.random()*.3)
            phase=1.2*cos(12*a)+t*(23+7*sin(a*3))+2.7*sin(8*t+a)
            lift=width*(10.4+front*8+4.4*sin(phase)+4*sin(8*a+3*t))
            ripple=width*(5.6*cos(phase)+4.3*sin(7*a+9*t)+front*11)
            path=centre+radial*radius+radial*(lift+1.6+14*t**5)+east*ripple
            path+=(root-path[0])*(1-t)**6
            c=dark*rng.uniform(.65,2.35)
            obj.stroke(path,rng.uniform(4.8,9.2),c)
            obj.stroke(path+radial*2.2+east*1.41,1.98,c*1.57)
            if j%2==0:
                obj.stroke(path+radial*(3.1+2*cos(phase+3*a))-east*1.3,.74,c*2.24)
            if j%3==0:
                # Single curls break the combed outline at silhouette.
                free=sin(t*pi)**.55
                q=path+free*(radial*(4.1+4.3*sin(phase*1.4))+east*5*cos(phase*1.4))
                obj.stroke(q,rng.uniform(.57,1.53),c*2.1)
        # A handful of springing tendrils fall out of the swept hairline.
        for a,drop in [(-1.29,37),(-1.14,34),(-.86,21),(-.66,17),(-.51,27),(-.42,31),(-.34,18),(.63,11),(.99,26),(1.18,46),(1.32,31)]:
            for k in range(7):
                t=np.linspace(0,1,29)
                phase=t*(14+5*sin(a*4))+.176*k
                y=edge(a)+9-drop*t-6.7*sin(phase)+.56*k
                drift=.087*cos(phase)+np.sign(a)*.081*t
                path=scalp(a+drift,y,6.7+6.5*sin(pi*t)+3.1*sin(phase)+.73*k)
                obj.stroke(path,4.2-.47*k,dark*(1+.21*k))
    for s in [-1,1]:
        for j in range(56):
            t=np.linspace(0,1,7)
            a=s*(1.051+.29*j/56+.11*t)
            y=80+21*j/56+48*t
            obj.stroke(scalp(a,y,2.82+1.33*sin(t*pi)),1.68,dark*rng.uniform(.67,2))
        if not old:
            unshorn(obj,scalp,s,dark,rng)
            continue
        # Broad undercoat and individual, lighter guard hairs on the jaw.
        for j in range(272):
            t=np.linspace(0,1,9)
            u=(j+.05)/272
            a=s*(1.17*u-.131*u*t+.024*cos(6*t+j))
            start=26-7*bell(u-.29,.18)+64*u**2.26+rng.normal(0,2)
            end=-17+43*u**1.18+rng.normal(0,1.4)
            y=start+(end-start)*t
            h=np.maximum(y,6+17*u)
            lift=1.7+7.2*sin(2.92*t)+1.28*sin(8*t+j)-8*t**4
            path=scalp(a,h,lift)
            path[:,1]=y
            path[:,0]*=1-.137*t**3
            path[:,2]-=11*t**4
            c=np.array([.955,.929,.864])*rng.uniform(.66,1.49)
            obj.stroke(path,rng.uniform(1.21,2.88),c)
            obj.stroke(path+columns(2.4*sin(a),0,2.4*cos(a)),.65,c*1.35)
        # Individual hairs leave the philtrum and splay down and out.
        for j in range(192):
            t=np.linspace(0,1,9)
            f=rng.random()
            a=s*(.001+.212*f+(.073+.056*f)*t+.009*sin(8*t+j))
            y=54.8-6.7*f-2.1*f*f+rng.normal(0,1.3)-t*rng.uniform(8.5,13.9)
            lift=.28+4.5*sin(t*2.53)+rng.uniform(-.57,1.5)*t
            shade=dark*rng.uniform(.72,3.5)
            shade+=rng.random()**3*np.array([.26,.21,.178])
            obj.stroke(scalp(a,y,lift),rng.uniform(.56,1.15),shade,[0,0,1])
