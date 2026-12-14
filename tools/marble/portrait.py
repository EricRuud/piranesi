"""An idealised marble portrait. Local dimensions in mm, chin at y=0."""
from form import *
def portrait(style='muse',q=1):
    m=Form(q)
    bearded=style in ('giant','king','sage','gardener')
    male=bearded or style in ('faun','scholar')
    # Cross sections of the jaw, temples and cranial vault, measured from the ear plane.
    outline=[
        [-10,.8,65,64],[-8,14,81,49],[-2,25,90,30],[9,38.7,93.6,0],[20,51,92,-25],
        [32,58,94,-49],[45,63,93,-67],[54,67,88.8,-76],[68,71,86,-85],
        [80,73,84,-91],[94,72.5,83.7,-96],[103,71,85,-98],[116,70,89,-100],
        [130,72.5,88.8,-100],[145,74,85.5,-97],[161,74,80,-91],[177,70,71,-83],
        [195,59,58,-69],[209,42,40,-52],[219,22.5,17,-30],[223,1,-4,-7]]
    # Concentrate the vertices on the facial plane.
    v,u=param(m.div(183,26),m.div(190,36),True)
    a=pi*(2*u-1);theta=a-.595*sin(a)
    y=PchipInterpolator([0,.057,.129,.3,.43,.515,.735,.86,.97,1],[-10.,8.,24.,48.,69.,84.,115.,148.,203.,223.])(v)
    def face(y,t):
        width,front,back=profile(outline,y,True)
        width*=1+(.063 if male else -.028)*np.exp(-((y-52)/87)**2)
        x=sin(t)*width
        ux=abs(x)
        c=cos(t)
        z=(front+back)/2+(front-back)*c/2
        def bump(x0,y0,wx,wy):
            return exp(-((ux-x0)/wx)**2-((y-y0)/wy)**2)
        # Malar plane and the lean hollow beneath the cheekbone.
        offset=6.3*bump(38,75,22,14)-2.18*bump(52,52,16,19)+3.42*bump(29,64,19,28)+5.47*bump(45,99,19,28)
        offset+=3.6*bump(8,12,16,10)-1.7*bump(10,23,13,4.6)
        offset-=2.2*bump(23.6,37,3.16,4.3)
        offset+=2.9*bump(13,43,17,14)-1.1*bump(19.2+.5*(53-y),50,2.6,9)+1.46*bump(4,49,2.4,6)
        # The brow has a change of plane at the root of the nose.
        offset-=(9.1 if male else 7.9)*bump(31,97,19,10)
        offset-=2.03*bump(51,96,13,9)
        offset+=bump(31,112+.18*ux-.0021*ux*ux,21,6.1)*(7.5 if male else 4.2)
        offset+=3.7*bump(19,108,15,7.6)
        if style=='giant':
            offset+=8.1*bump(24,106+ux*.26,26,5.13)-4.1*bump(3,116,2.58,13.7)
            offset-=2.1*bump(23,124+1.9*cos(ux*.16),29,1.12)+1.62*bump(20,132+1.3*cos(ux*.16),26,1.33)
            offset-=2.26*bump(19.7+.48*(56-y),49,1.44,14.2)
            offset+=2.36*bump(25,69,16,6.2)+2.5*bump(25,87,21,5.3)
        offset-=1.6*bump(58,116,12,18)
        # Dorsum, alae, columella and incised nostrils.
        ridge=profile([[-11,0],[40,0],[49,0],[52,3],[55,8],[58,17],[62,24],[66,25],[80,21],[92,17],[106,9],[122,2],[148,0],[224,0]],y,True)[0]
        offset+=ridge*exp(-(ux/(8.7+1.81*bump(0,61,21,8)+3.2*bump(0,115,24,18)))**2)
        offset+=12.8*bump(11.5,59.5,5.61,6.18)-6.1*bump(9.6,56.6,3.29,1.79)
        offset-=.98*bump(16.4,58.8,1.65,6.4)
        # Cupid's bow, median groove and lower lip.
        lip=36.9+.54*cos(ux*.26)-.45*exp(-((ux-13)/6)**2)+.0012*ux*ux
        if style=='faun':lip+=4.31*(ux/24)**2*exp(-(ux/30)**4)
        if style=='giant':lip-=4.3*(ux/25)**2*exp(-(ux/34)**4)
        xx=np.clip(ux/24.5,0,1)
        extent=np.maximum(0,1-xx**2)**.96
        offset+=extent*(7.74*exp(-((y-lip+3.3)/4.14)**2)+(6.72+1.56*exp(-((ux-6)/4.1)**2))*exp(-((y-lip-2.88)/3.73)**2))
        offset-=7.38*exp(-((y-lip)/1.18)**2)*np.maximum(0,1-xx**3)
        if style=='giant':
            offset-=10.4*exp(-((y-lip)/1.26)**2)*extent
            y=y+np.tanh((y-lip)/1.74)*6.67*bump(0,36,23,17)*np.maximum(c,0.)
            y-=6.1*exp(-((y-25)/32)**2)*np.maximum(c,0.)
        z+=np.where(c>0,offset,0)
        return columns(x,y,z)
    m.surface(face(y,theta),caps=True)
    # Smooth lenticular surfaces inside almond-shaped lids. The eyes are unpainted marble.
    def base(px,py):
        w=profile(outline,py,True)[0]
        w*=1+(.063 if male else -.028)*exp(-((py-52)/87)**2)
        return face(py,np.arcsin(px/w))[...,2]
    for s in (-1,1):
        side=Form(q)
        v,u=param(m.div(14,3),m.div(38,9))
        def lids(t):
            arc=np.maximum(0,sin(pi*t))**.86
            centre=94+1.62*t+1.48*sin(pi*t)
            top=centre+5.3*arc-.84*t*arc
            bottom=centre-4.05*arc
            if style=='giant':
                bottom+=2.1*arc
                top-=.93*arc
                bottom+=2.3*t-1.8
                top+=2.3*t-1.8
            return 14.62+32.44*t,top,bottom
        def eyeball(t,k):
            x,top,bottom=lids(t)
            y=bottom+(top-bottom)*k
            z=base(x,y)+.56+np.maximum(0,sin(pi*t))**.8*(9.3-3.54*(k-.5)**2*4)
            return columns(x,y,z)
        side.surface(eyeball(u,v),loop=False)
        t=np.linspace(0,1,m.div(21,6))
        for upper in [True,False]:
            pts=eyeball(t,1 if upper else 0)
            pts[:,2]+=1.01 if upper else .3
            side.tube(pts,[.47,1.74,1.89,1.64,.49] if upper else [.34,1.35,1.38,1.06,.4],side=[0,0,1],n=9,k=32)
            a=np.maximum(0,sin(pi*u))**.62
            x,top,bottom=lids(u)
            inner=top if upper else bottom
            py=inner+(1 if upper else -1)*v*(3+6.2*a)
            eye=eyeball(u,1 if upper else 0)[...,2]
            lift=(1-v)**1.57*(eye-base(x,py))+.8*a*sin(v*pi)
            if upper:lift-=3.13*a*exp(-((v-.55)/.15)**2)
            z=base(x,py)+lift
            side.surface(columns(x,py,z),loop=False,flip=not upper)
        # Helix, lobe and inner fold of the ear.
        side.oval((69,81,2),(10,25,14),rotation(.22,0,.036),24)
        edge=[(74,62,6),(78,74,-6),(81,92,-10),(78,104,-2),(77,101,9),(78,92,12)]
        side.tube(edge,[2,4,3.8,3,2],n=10,k=24)
        side.tube([(78,74,6),(80,83,0),(79,94,5)],2.35)
        m.include(side,scale=(s,1,1))
    if m.q>.75:
        for s in (-1,1):
            # Incised irises and a small crescent of light beneath the lid.
            a=np.linspace(0,2*pi,37)
            for radius,depth in [(5.55,.64),(2.34,.44)]:
                x=29.67+radius*sin(a)
                y=96.5+radius*cos(a)
                u=(x-14.62)/32.44
                _,upper,lower=lids(u)
                v=np.clip((y-lower)/(upper-lower),0,1)
                pts=eyeball(u,v)
                pts[:,0]*=s
                pts[:,2]+=.29
                m.tube(pts,depth,k=32,n=7)
            # Brows cut along the slope of the orbital ridge.
            t=np.linspace(0,1,29)
            x=13+t*40
            y=110+5.83*sin(pi*t)+1.28*sin(3*pi*t)
            m.tube(columns(s*x,y,base(x,y)),[.72,1.97,1.35,.12],n=9,k=27)
    if style!='scholar':hair(m,style)
    if bearded:beard(m,style)
    return m

def ridges(t,a):
    q=a+.27*sin(t*6.)
    return 1+.088*cos(q*5)+.049*cos(q*9+.53)+.022*sin(q*13)
def curl(m,c,U,V,N,start,r,tube=6,sweep=1.16,n=17):
    # An involute with a broad root and a narrower, forward turning hook.
    u=np.linspace(0,1,14)
    a=start-u*2*pi*sweep
    p=np.asarray(c)+(r*(1-.89*u**1.29))[:,None]*(cos(a)[:,None]*U+sin(a)[:,None]*V)
    p+=(tube*(-.83+1.76*sin(2.36*u))+.54)[:,None]*N
    m.tube(p,np.array([.56,.92,1.,.95,.88,.64,.29,.034])*tube,n=n,k=26,twist=1.2,fluting=ridges)

def hair(m,style):
    rng=np.random.default_rng(601)
    male=style in ('king','giant','sage','gardener','faun')
    short=male or style in ('angel','trumpet')
    m.oval((0,147,-26),(80,84,85),n=35,seg=24)
    for s in (-1,1):
        side=Form(m.q)
        # Loose tresses drawn back from the forehead. A small irregularity in
        # the parting prevents the two halves of the hairstyle from repeating.
        for j in range(8):
            t=j/7
            p=[(-4,152+t*70,78-84*t+17*sin(t*pi)),
               (17+t*9,168+t*58,83-84*t+18*sin(t*pi)),
               (40+t*6,164+t*51,75-91*t+10*sin(t*pi)),
               (53+t*9,146+t*53,60-87*t),
               (71+t*6,137+t*38,45-90*t),
               (77+t*4,109+t*37,21-82*t),
               (70-t*17,106+t*27,-18-73*t),
               (56-t*27,98+t*16,-51-51*t),
               (27-t*21,82+t*15,-77-22*t)]
            p=np.array(p,dtype=float)
            p+=rng.uniform(-4.8,4.8,p.shape)
            p[:,1]+=5.6*sin(np.arange(len(p))*2.55+t*10.4+s)
            p[:,0]+=2.5*s
            side.tube(p,[6,13,17,15,14,16,10,6],n=23,k=45,twist=1.14,fluting=ridges)
        # Thin fillet in the classical hairstyles.
        if not short:
            for j in range(2):
                p=[(0,209,66),(32,210,56),(66,190,44),(90,155,17),(90,117,-20),(71,93,-66),(48,79,-101),(0,68,-112)]
                p=np.array(p);p[:,1]+=j*7;p[:,2]-=j*6
                side.tube(p,4.55 if j==0 else 2.8,k=40,n=10)
        for j in range(3):
            x=70+j*4
            side.tube([(64+j*3,136,52-j*10),(x+4,118,44-j*10),(x,107,40-j*9),(x+3,96,33-j*8),(x-2,82,29-j*7),(x,77,35-j*6)],[6.9,6.7,4.18,3.44,.6],k=23,n=11,twist=.65,fluting=ridges)
        # Hairline. The curls are embedded partway in the underlying locks.
        front=[(14,163,87,.15,13),(40,155,77,.5,14),(59,137,63,.69,13),(72,120,46,.88,13),(78,102,35,1.1,11),(76,80,27,1.38,8.2)]
        if short:
            front.extend([(18,192,79,.24,16),(51,183,70,.6,17),(72,163,45,.95,16),(81,134,22,1.25,17),(84,116,-5,1.6,15),(83,93,-25,1.76,16),(72,66,-36,1.87,15),(57,52,-50,2.23,16),(37,49,-72,2.67,18),(12,46,-82,3.04,17)])
        for j,(x,y,z,a,r) in enumerate(front):
            if not short and j<3 and (s<0 or j==0):continue
            a+=rng.uniform(-.1,.1)
            r*=rng.uniform(.85,1.25)
            centre=[x,y+rng.uniform(-5,5),z]
            curl(side,centre,np.array([cos(a),0,-sin(a)]),np.array([0,1,0]),np.array([sin(a),0,cos(a)]),rng.uniform(.4,3.12),r,r*.49,rng.uniform(.93,1.24),14)
        if not short:
            for j in range(6):
                start=58-8*j
                side.tube([(start,117,-68),(start+15,86,-65),(start+6,59,-79),(start-19,43,-82),(start-25,38,-66),(start-34,47,-54)],[10,13,11,9,5,1.2],n=16,k=24,twist=1.65,fluting=ridges)
            for j in range(3 if s<0 else 2):
                x=61+j*3
                p=[(x,94,-40),(x+14,67,-34),(x+8,41,-14),(x-1,24,-26),(x-7,2,-9),(x+6,-5,-1),(x+4,5,2)]
                p=np.array(p,dtype=float)+rng.uniform(-7,7,(len(p),3))
                p[3:,1]-=(j*14+s*9)
                p[:,2]+=j*6
                side.tube(p,[9,11,9,7,4,3,1],n=15,k=36,twist=.8,fluting=ridges)
        m.include(side,scale=(s,1,1))
    if not short:m.oval((0,84,-84),(54,51,46),n=28)
    else:m.oval((0,101,-54),(75,67,59),n=30)

def beard(m,style):
    rng=np.random.default_rng(853)
    length={'king':85,'sage':106,'gardener':57,'giant':71}[style]
    m.oval((0,4,48),(51,39,48),rotation(-.23),n=30)
    for s in (-1,1):
        b=Form(m.q)
        for j in range(14):
            u=j/13
            x=70*sin(1.56*u)
            z=96*cos(1.38*u)
            y=15+68*u**2
            end=-length*(1-.59*u**2)+rng.uniform(-9.,7.)
            wave=rng.uniform(4,11)
            pts=[(x,y,z-12),(x+4,y-13,z+1),(x+wave,y*.4-15,z+6),
                 (x*.94-wave,end*.63,z+13),(x*.78+wave,end*.78,z+21),(x*.66+wave,end,z+11),(x*.64+2,end+12,z+5)]
            b.tube(pts,[8,10,11,11,10,8,6,3],n=17,k=27,twist=2.24,fluting=ridges)
        for j in range(7):
            u=j/7
            a=1.45*u
            x=65*sin(a);z=98*cos(a)
            y=12+59*u**2
            curl(b,[x,y-33,z+10],[cos(a),0,-sin(a)],np.array([0,1,0]),np.array([sin(a),0,cos(a)]),1.68,12,6.7,n=12)
        for j in range(4):
            a=j*1.91
            b.tube([(1,44+a,96),(10,46+.44*a,101+a),(26,40+.4*a,98+a),(34+a,25,90),(38+a,13,92),(41,7,91),(48,12,89)],[1.4,3.6,4.7,5.1,3,1.7,.3],n=10,k=19)
        m.include(b,scale=[s,1,1])

if __name__=='__main__':
    import sys
    style=sys.argv[1] if len(sys.argv)>1 else 'muse'
    m=portrait(style)
    p,f=m.merge()
    print(p.shape,f.shape,np.ptp(p,axis=0))
    target=sys.argv[2] if len(sys.argv)>2 else 'profile.bin'
    raw(target,p*.00116,f)
