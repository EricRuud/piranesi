"""Bake the marble carvings. Python 3 + numpy + scipy, no external model files."""
import numpy as np, gzip, struct, sys
from scipy.ndimage import gaussian_filter, map_coordinates
from math import sin,cos,pi
from pathlib import Path
out=Path(__file__).resolve().parents[1]/'assets'
def shape(a,b,r,k=.018,cut=False,flutes=None):
    a=np.array(a); b=np.array(b)
    r=np.broadcast_to(r,(3,))
    lo=np.maximum(0, np.floor((np.minimum(a,b)-r-.09-origin)*res).astype(int))
    hi=np.ceil((np.maximum(a,b)+r+.09-origin)*res).astype(int)
    ix=tuple(slice(i,j) for i,j in zip(lo,hi))
    v=field[ix]
    x,y,z=[(c+lo[i])/res+origin[i]-a[i] for i,c in enumerate(np.ogrid[tuple(slice(n) for n in v.shape)])]
    d=b-a
    t=np.clip(sum(u*w for u,w in zip((x,y,z),d/r**2))/(sum((d/r)**2)+1e-9),0,1)
    X,Y,Z=(x-t*d[0])/r[0],(y-t*d[1])/r[1],(z-t*d[2])/r[2]
    dist=(np.sqrt(X*X+Y*Y+Z*Z)-1)*min(r)
    if flutes:
        phi=np.arctan2(X,Z)+y*.5+0.08*np.sin(5*y+X*3)
        dist+=.016*np.sin(phi*flutes)+.009*np.cos(phi*7-y*3)
    if cut: v*=-1
    v[:]=np.minimum(dist,v)-np.maximum(k-np.abs(dist-v),0)**2/(4*k)
    if cut: v*=-1
def oval(x,y,z,r,*args,**kw): shape((x,y,z),(x,y,z),r,*args,**kw)
def line(p,r,k=.012,cut=False):
    for a,b in zip(p,p[1:]): shape(a,b,r,k,cut)
def horn(a,b,c,d,r):
    pts=[]
    for t in np.arange(0,1.01,.1):
        pts.append(tuple(x*(1-t)**3+3*y*t*(1-t)**2+3*z*t*t*(1-t)+w*t**3 for x,y,z,w in zip(a,b,c,d)))
        if len(pts)>1: line(pts[-2:],r*(1.08-t)**.73,.008)
def curls(x,y,z,rx,ry,rz,n):
    for i in range(n):
        u=i*2.4; v=i/n*1.75-.75
        w=np.sqrt(1-v*v)
        if sin(u)*w>.28 and v<.41:continue
        oval(x+rx*w*cos(u),y+ry*v,z+rz*w*sin(u),rng.uniform(.026,.049),.007)
def head(y,z=0,beard=False):
    oval(0,y,z,[.123,.153,.136],.034)
    oval(0,y-.064,z+.037,[.101,.112,.108],.026)
    oval(0,y-.136,z+.098,[.058,.039,.048])
    for s in [-1,1]:
        oval(.118*s,y-.034,z,[.024,.042,.024])
        oval(.056*s,y-.051,z+.093,[.048,.048,.039])
        oval(.053*s,y-.018,z+.136,[.049,.024,.031],.011,True)
        oval(.051*s,y-.017,z+.113,[.031,.015,.016],.004)
        shape((.013*s,y+.004,z+.13),(.084*s,y+.010,z+.106),.018,.01)
        oval(.017*s,y-.073,z+.148,.014,.004)
    shape((0,y-.004,z+.123),(0,y-.071,z+.166),[.017,.014,.018],.009)
    oval(0,y-.105,z+.144,[.038,.016,.013],.005)
    oval(0,y-.104,z+.158,[.032,.004,.011],.002,True)
    curls(0,y+.02,z-.017,.121,.15,.137,110)
    for s in [-1,1]:
        for i in range(5):
            line([(s*(.02+.117*sin(t*pi*.65)+.016*sin(t*7+i)),y+.114+.012*i-.168*t,z+.119*cos(t*2.)-.021*i) for t in np.linspace(0,1,9)],.021,.005)
        # small incisions at the brow, at the lips and around the nostrils
        shape((s*.028,y-.011,z+.132),(s*.078,y-.012,z+.128),.009,.003,True)
        shape((s*.006,y-.104,z+.156),(s*.035,y-.101,z+.146),.007,.002,True)
        oval(s*.016,y-.078,z+.158,.007,.002,True)
    if beard:
        for i in range(15):
            a=i/14*pi
            shape((cos(a)*.096,y-.07,z+.12*sin(a)),(cos(a)*.058,y-.22-.05*sin(a),z+.14),.025,.006)
def arm(s,el,wrist,hand,big=1):
    sh=(s*(.275 if big>1 else .227),1.49,0)
    oval(*sh,big*.085,.041)
    shape(sh,el,.071*big,.031)
    m=lambda a,b,t: np.array(a)*(1-t)+np.array(b)*t
    shape(m(sh,el,.32)+[0,0,.024],m(sh,el,.62)+[0,0,.026],.067*big)
    shape(el,wrist,.05*big,.022)
    shape(el,m(el,wrist,.5),.065*big,.026)
    shape(wrist,hand,.052*big,.014)
    for i in range(4):
        delta=np.array([0,(i-1.5)*.022,0])*big
        shape(hand+delta,hand+delta+(np.array(hand)-wrist)*.73,.016*big,.004)
    shape(m(wrist,hand,.55)+[0,.045,0],np.array(hand)+[0,.052,.034],.023*big,.008)
def figure(kind):
    bull=kind=='bull'; giant=kind=='giant'; faun=kind=='faun'; strong=bull or giant
    robed=not(strong or faun)
    oval(0,1.02,0,[.218,.25,.16],.075)
    oval(0,1.31,0,[.234 if strong else .17,.282,.144],.07)
    oval(0,1.456,0,[.323 if strong else .242,.177,.166],.045)
    shape((0,1.53,0),(0,1.75,.04),.138 if bull else .084,.045)
    for s in [-1,1]:
        if strong or faun:
            b=1 if strong else .77
            oval(s*.136*b,1.46,.131,[.143*b,.092,.07],.024)
            for j in range(3):oval(s*.066*b,1.325-.093*j,.137,[.065*b,.051,.033],.012)
        z=(.065 if robed else .15) if s<0 else -.09
        knee=(s*.213,.517,z+.075)
        ankle=(s*.24,.096,z-.043)
        if not giant:
            shape((s*.128,.94,0),knee,.121,.035)
            shape((s*.128,.91,.04),knee,.103,.033)
            shape(knee,ankle,.067,.03)
            shape(knee,(s*.24,.34,z-.09),.093,.03)
            oval(s*.255,.058,z+.04,[.086,.064,.17])
            if bull or faun:
                oval(s*.255,.045,z+.072,[.102,.077,.141])
                oval(s*.255,.044,z+.208,[.009,.078,.077],.005,True)
        if bull or giant or faun:
            horn((s*.11,1.89,.025),(s*.29,1.95,0),(s*.39,1.89,.1),(s*.43,2.19,.131),.084 if bull else .056) if not faun else horn((s*.067,1.927,0),(s*.093,2.022,0),(s*.12,2,-.06),(s*.15,2.016,-.119),.036)
    if robed:
        shape((0,.151,.015),(0,1.029,0),[.267,.215,.206],.035,flutes=20)
        shape((-.074,.131,.048),(-.002,.84,.046),[.31,.131,.224],.022)
        shape((-.055,.264,.211),(0,.78,.201),[.211,.174,.096],.021)
        # Long, curved folds fall across the advanced leg, pooling at the hem.
        for i in range(29):
            a=i*pi*2/29
            points=[]
            for t in np.linspace(0,1,13):
                b=a+.26*t+.14*sin(t*5+a)
                x=(.188+.17*t**2)*cos(b)-.077*t
                z=(.15+.16*t)*sin(b)+.036*sin(t*pi)
                points.append((x,1.17-t*1.135,z))
            line(points,.029+.01*cos(i*5),.009)
        for i in range(8):
            line([(.227-.542*t,1.177-.25*i/8-.48*t-.077*sin(t*pi),.21+.117*sin(t*pi)-.134*(2*t-1)**2) for t in np.linspace(0,1,12)],.018,.006)
        for s in [-1,1]:
            for j in range(7):
                line([(s*(.22+.141*t+.026*j*t),1.481-1.44*t,-.045-.231*t+.025*j+.039*sin(t*7.8)) for t in np.linspace(0,1,9)],.035,.014)
        for j in range(9):
            line([(-.21,1.53-j*.059,0),(-.106,1.38-j*.051,.154),(0,1.36-j*.046,.18),(.13,1.428-j*.045,.135),(.226,1.571-j*.047,.035)],.025,.008)
        for s in [-1,1]:
            for j in range(5):
                shape((s*(.154+j*.018),1.525,-.026),(s*(.27+j*.028),.065,-.163-j*.018),.052,.012)
    elif not giant:
        shape((0,.81,0),(0,1,0),[.273,.117,.199],.015,flutes=16)
        oval(0,1,0,[.266,.046,.206])
    else:
        shape((0,.967,0),(0,.888,-.44),[.236,.157,.17])
    if bull:
        oval(0,1.786,.123,[.202,.215,.201],.068)
        oval(0,1.677,.29,[.131,.119,.132])
        oval(0,1.65,.37,[.137,.074,.072])
        oval(0,1.576,.333,[.111,.045,.08])
        for s in [-1,1]:
            oval(s*.074,1.661,.435,[.027,.022,.026],.008,True)
            oval(s*.133,1.795,.281,.046,.018,True)
            oval(s*.13,1.792,.262,.03,.004)
            shape((s*.063,1.812,.301),(s*.171,1.86,.216),.041,.013)
            shape((s*.16,1.814,.098),(s*.314,1.854,.077),[.05,.048,.026])
            arm(s,(.408*s,1.142,-.025),(.382*s,.971,.214),(.314*s,.876,.227),1.53)
        curls(0,1.913,.109,.169,.081,.151,80)
    else: head(1.826,.053,giant or kind in ['sage','gardener','king'])
    if giant:
        for s in [-1,1]:
            arm(s,(s*.55,1.307,.112),(s*.648,1.53,-.249),(s*.637,1.615,-.285),1.62)
            for i in range(4):
                shape((s*(.607+.028*i),1.61,-.285),(s*(.597+.038*i),1.779-abs(i-2)*.025,-.312),.019)
    if faun:
        arm(-1,(-.286,1.14,0),(-.3,.93,.202),(-.244,.832,.207))
        arm(1,(.356,1.268,.18),(.097,1.562,.28),(.054,1.651,.272))
        shape((.035,1.651,.273),(.006,1.76,.222),.016,.006)
        curls(0,1.875,.046,.136,.121,.152,78)
        for s in [-1,1]:shape((s*.106,1.778,.04),(s*.204,1.828,0),[.024,.033,.016])
    if kind in ['angel','trumpet']:
        for s in [-1,1]:
            for i in range(21):
                t=i/20
                a=(s*.136,1.345+.19*t,-.12)
                b=(s*(.286+t*.273),1.29+.646*t,-.194)
                c=(s*(.418+.58*t+.04*sin(t*14)),.59+t*1.746+.062*cos(t*19),-.37-.18*sin(t*3))
                shape(a,b,.069,.015)
                shape(b,c,[.037,.052,.025],.006)
                shape(np.array(b)+[0,0,.024],np.array(c)+[0,0,.019],.011,.004)
                shape(b,np.array(b)*.38+np.array(c)*.62+[0,0,.045],.034,.006)
        if kind=='trumpet':
            shape((0,1.72,.212),(0,1.805,.86),.02)
            for i in range(8):oval(0,1.79+i*.002,.73+i*.021,[.03+i*i*.002,.03+i*i*.002,.014],.005)
            arm(1,(.337,1.34,.24),(.128,1.724,.444),(.042,1.75,.475))
        else:arm(1,(.317,1.215,.17),(.495,1.028,.398),(.532,1.056,.493))
        arm(-1,(-.32,1.193,.076),(-.116,1.299,.225),(-.041,1.35,.244))
    if kind in ['hive','sage','dish','king']:
        for s in [-1,1]:
            arm(s,(s*.296,1.161,.08),(s*.2,1.16,.346),(s*.11,1.19,.439))
        if kind=='hive':
            for i in range(9):
                r=.223*np.sqrt(1-(i/9)**2)
                oval(0,1.239+i*.04,.368,[r,.045,r],.004)
            oval(0,1.29,.585,.048,.005,True)
            for i in range(21):
                a=rng.random()*pi; t=rng.random()
                oval(.223*cos(a)*np.sqrt(1-t*t),1.24+t*.35,.368+.223*sin(a)*np.sqrt(1-t*t),[.013,.012,.02],.003)
            oval(.05,1.814,.188,[.018,.026,.018],.003)
        elif kind=='dish':
            oval(0,1.241,.422,[.337,.045,.337])
            oval(0,1.271,.422,[.318,.042,.318],.003,True)
        elif kind=='king':
            for i in range(10):
                a=i*pi/5
                shape((.133*cos(a),1.911,.05+.13*sin(a)),(.15*cos(a),2.053,.05+.15*sin(a)),.026)
            oval(0,1.302,.37,.135)
        else:
            for s in [-1,1]:
                for i in range(9):shape((0,1.257,.28+.028*i),(s*.201,1.31,.28+.028*i),[.021,.038,.022],.004)
    if kind=='gardener':
        arm(-1,(-.302,1.213,.118),(-.103,1.044,.379),(-.018,1.047,.39))
        arm(1,(.361,1.291,.124),(.307,1.375,.36),(.238,1.381,.389))
        shape((.316,1.496,.38),(-.57,.298,.38),.024)
        shape((-.57,.31,.38),(-.699,.104,.38),[.096,.081,.023])
def beast(kind):
    if kind=='ape':
        oval(0,1,.015,[.582,.777,.462])
        oval(0,1.285,.151,[.65,.406,.395],.114)
        oval(0,1.618,.351,[.342,.423,.308],.105)
        oval(0,1.419,.615,[.227,.226,.134],.052)
        oval(0,1.536,.714,[.157,.071,.061])
        oval(0,1.372,.74,[.165,.019,.026],.01,True)
        for s in [-1,1]:
            oval(.065*s,1.523,.755,.043,.01,True)
            oval(.102*s,1.628,.63,.071,.021,True)
            oval(.101*s,1.624,.589,.041,.005)
            shape((0,1.674,.641),(.232*s,1.719,.551),.069)
            shape((.491*s,1.271,.152),(.755*s,.826,.293),.247,.13)
            shape((.755*s,.856,.291),(.596*s,.192,.733),.174,.07)
            oval(.597*s,.153,.794,[.151,.141,.175])
            for i in range(4):oval(.595*s+.065*(i-1.5),.087,.919,[.036,.078,.079],.007)
            shape((.331*s,.46,-.16),(.412*s,.62,.216),.251,.103)
            shape((.39*s,.605,.124),(.319*s,.118,-.087),.158,.09)
            oval(.322*s,.086,.124,[.151,.094,.302])
        return
    elephant=kind=='elephant'; fox=kind=='fox'
    oval(0,.886,0,[.496 if elephant else .272,.535 if elephant else .33,.732],.093)
    shape((0,.926,.443),(0,1.46,.691),.305 if elephant else .203,.078)
    oval(0,1.476,.737,[.361,.401,.334] if elephant else [.206,.267,.223])
    shape((0,1.425,.772),(0,1.263,1.123),.101 if fox else .137)
    if elephant:
        line([(0,1.462,1),(0,1.236,1.18),(0,.846,1.25),(0,.5,1.46),(0,.564,1.634)],.103,.042)
    for s in [-1,1]:
        x=s*(.274 if elephant else .17)
        for end in [-1,1]:
            z=.426*end+.08*s
            shape((x,.901,z),(x,.501,z+.092*end),.186 if elephant else .101,.081)
            shape((x,.535,z+.092*end),(x,.106,z),.151 if elephant else .065)
            oval(x,.073,z+.045,[.165,.095,.176] if elephant else [.081,.075,.106])
        oval(s*(.25 if elephant else .136),1.483,.935,.037,.012)
        if elephant:
            oval(s*.421,1.382,.65,[.239,.353,.094])
            horn((s*.204,1.295,.881),(s*.29,1,1.125),(s*.363,.882,1.293),(s*.373,1.096,1.601),.067)
        else:
            shape((s*.109,1.638,.69),(s*.178,1.853,.701),[.053,.075,.057])
            if not fox:
                for i in range(14):
                    t=i/13
                    shape((s*.166,1,.372),(s*(.39+.51*t),1.21+t*.851,.26-t*.904),[.051,.083,.085],.012)
            for i in range(6):
                shape((.029*s*i,1.315,.502),(.023*s*i,1.641,.595),.047,.01)
    shape((0,.997,-.531),(.11,.5,-.839),.091,.031)
    shape((.11,.5,-.839),(.273,.207,-.969),.139 if fox else .088)
def extract(f,scale):
    inside=f<0
    cells=np.zeros(tuple(v-1 for v in f.shape),np.uint8)
    for i,j,k in np.ndindex(2,2,2):
        cells+=inside[i:i+cells.shape[0],j:j+cells.shape[1],k:k+cells.shape[2]]
    ijk=np.array(np.where((cells>0)&(cells<8))).T
    indices=np.zeros(cells.shape,np.int32)
    indices[tuple(ijk.T)]=np.arange(len(ijk))
    pos=np.zeros_like(ijk,dtype=float); count=np.zeros((len(ijk),1)); faces=[]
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
    faces=np.concatenate(faces)
    smooth=gaussian_filter(f,.74)
    normals=np.stack([map_coordinates(smooth,(pos+d).T,order=1)-map_coordinates(smooth,(pos-d).T,order=1) for d in np.eye(3)],axis=1)
    normals/=np.maximum(np.linalg.norm(normals,axis=1,keepdims=True),1e-6)
    occ=np.zeros(len(pos))
    for r in [.028,.094,.184]:
        ao=gaussian_filter(inside.astype('f'),r*scale*.57)
        occ+=map_coordinates(ao,(pos+normals*scale*r*.63).T,order=1)
    verts=np.concatenate([(pos/scale+origin)*10000,normals*127,np.clip(1.405-occ*1.32,.18,1)[:,None]*255],axis=1)
    return struct.pack('<II',len(pos),faces.size)+verts[:,:3].round().astype('<i2').tobytes()+verts[:,3:].round().astype('i2').astype('u1').tobytes()+faces.astype('<u2' if len(pos)<65536 else '<u4').tobytes()
for kind in sys.argv[1:] or 'angel bull giant hive faun ape sage king gardener dish trumpet elephant horse fox'.split():
    rng=np.random.default_rng(51)
    animal=kind in ('ape','elephant','horse','fox')
    res=56 if animal else (103 if kind in ("angel","hive","dish","faun") else 80)
    extent=1.12 if animal or kind in ("angel","trumpet") else .89
    origin=np.array([-extent,-.195,-1.22 if animal else -.76])
    field=np.full(np.ceil((np.array([extent,2.53,1.91 if animal else 1.06])-origin)*res).astype(int),.3,np.float32)
    (beast if animal else figure)(kind)
    lod=4 if res>90 else 3
    data=extract(gaussian_filter(field,.46),res)+extract(gaussian_filter(field,1.38)[::lod,::lod,::lod],res/lod)
    (out/(kind+'.gz')).write_bytes(gzip.compress(data,5))
    print(kind,len(data),flush=True)
