"""Pinions, secondaries and overlapping rows of sculpted coverts."""
from form import *

def feather(m,start,tip,bend,width,depth,primary=False,short=False):
    u,v=param(m.div(12 if short else (27 if primary else 18),5),m.div(19 if primary else 10,6),True)
    a=2*pi*v
    p=start+(tip-start)*u+sin(u*pi)*bend
    t=unit(np.gradient(p,axis=0))
    e=unit(np.cross(t,[0,0,1]))
    n=np.cross(e,t)
    if short:r=interp([.7,.96,1,.89,.68,.12],u)
    elif primary:r=interp([.48,.76,.96,1,.96,.92,.77,.56,.1],u)
    else:r=interp([.6,.88,1,.96,.82,.69,.1],u)
    # Vane, shallow engraved barbs and raised central shaft. Vary the
    # cross-section around the shaft, giving each vane a natural camber.
    x=sin(a)*r
    w=x*width
    if m.q>.3:
        w*=1+.021*sin(57*u+3.54*x)*u
    y=cos(a)*(r**.74)*(1-.61*u**2)*depth
    y+=depth*(.36*r*x+.33*r*exp(-(x/.176)**2)-.46*x*x*r)
    if primary:y-=.052*depth*cos(93*u-6*abs(x))
    m.surface(p[:,None,:]+e[:,None,:]*w[:,:,None]+n[:,None,:]*y[:,:,None],caps=True)
    if primary and m.q>.3:
        t=(depth*(1-.61*u**2)*(r**.74)+depth*.29*r)
        m.tube(p+n*t,[4,5.1,4,3.72,3.2,1],n=6,k=13)

def wings(m,style):
    rng=np.random.default_rng(449)
    for s in [-1,1]:
        w=Form(m.q)
        def elbow(t):
            return np.array([111+459*sin(1.38*t),1364+465*t+8*sin(t*pi),-104-135*t-31*sin(pi*t)])
        def tip(t):
            return np.array([276+1035*sin(1.59*t)+31*sin(6*t)-126*t**7,
                             697+1807*t+168*sin(t*pi),-232-167*t-113*sin(t*pi)])
        # Leading bone anchored to the scapulae.
        w.tube([elbow(t) for t in np.linspace(0,1,10)],[86,89,89,81,52],side=[0,0,1],depth=[83,102,94,72,55],n=24,k=21)
        w.tube([elbow(1),[654,1928,-303],[761,2043,-366],[844,2134,-386]],[39,37,27,8],n=22,k=15)
        for j in range(18):
            t=(j+.5)/18
            end=tip(t)+rng.normal(size=3)*[8,9,11]
            start=elbow(t)
            bend=np.array([47*sin(t*5.1)-69*t*t,85-66*t,53*cos(t*2.79)])
            feather(w,start,end,bend,89-31*t,23-9*t,j>5)
        # Inner and outer coverts on both the front and back of the wing.
        for side in (-1,1):
            for row,(length,count) in enumerate([(.572,16),(.396,15),(.26,13),(.155,11)]):
                if m.q<.29 and (row==2 or side<0):continue
                for j in range(count):
                    t=(j+.35+.21*(row%2))/count
                    x=elbow(t)
                    d=tip(t)-x
                    z=(28+row*18)*side
                    start=x+[-13,14*row,z*.95]
                    end=x+d*(length+.033*rng.normal())+np.array([29,-7,z+10*side])
                    bend=np.array([12,18+17*t,side*(42-row*7)])
                    feather(w,start,end,bend,72-9*row,24-row*1.6,False,row>0)
            if m.q>.32:
                for j in range(10):
                    t=(j+.5)/10.
                    x=elbow(t)
                    start=x+[-38,37,side*51]
                    end=x+[65,-19,side*106]
                    feather(w,start,end,np.array([-6,14,side*20]),39,24,False,True)
        R=rotation(-.053*s,.036*s,.024*s)
        sc=1 if style=='angel' else .87
        m.include(w,[0,1430,-110]-R@np.array([0,1430*sc,-110]),R,scale=(s*sc,sc,1))
