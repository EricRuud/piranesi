"""Posed limbs and carved attributes shared by the gallery."""
from form import *
from drapery import *
from portrait import portrait

def foot(m,c,angle,sign):
    f=Form(m.q)
    # Heel to ball to big toe. The left and right silhouettes are distinct.
    v,u=param(m.div(45,13),m.div(43,11),True)
    a=2*pi*u
    z=-84+284*v
    y,h,w=profile([[-84,51,4,3],[-77,54,34,25],[-44,62,56,43],
                   [0,63,62,47],[64,48,41,48],[124,35,30,57],[171,30,21,54],[200,26,5,23]],z,True)
    f.surface(columns(w*sin(a),y-h*cos(a),z),caps=True)
    for j in range(5):
        length=39-3*j
        f.oval(((j-2)*22,26,194-2*j*j),(14-j,17-j,length),rotation(.12,.08),n=14)
    f.tube([(0,50,0),(0,110,0),(0,208,-9),(-8,388,-24),(2,521,-6)],[39,46,54,78,73],n=21,k=19)
    m.include(f,c,rotation(0,angle),scale=(sign,1,1))

def hand(m,wrist,reach,palm,sign,bend=1.0):
    # Carve the palm and each joint in a hand-sized volume, then join
    # the resulting wrist to the forearm in its anatomical frame.
    from clay import Clay
    y=unit(np.asarray(reach,dtype=float))
    x=unit(np.cross(y,palm))
    z=np.cross(x,y)
    rot=np.stack([x*sign,y,z],axis=1)
    f=Form(m.q)
    c=Clay(1.92/min(1.2,m.q))
    c.add([0,-4,0],(32,26,23),[0,50,4],(42,31,24),smooth=9)
    c.add([0,51,3],(41,29,22),[-2,79,5],(46,25,18),smooth=7)
    c.add([-23,29,16],(20,29,13),[-32,55,21],(16,30,12),smooth=8)
    c.add([21,44,14],(16,32,11),[27,71,15],(15,18,9),smooth=5)
    for i in range(4):
        base=(i-1.5)*21.55
        hush=bend=='quiet'
        b=(.08 if i==0 else 2.31+i*.17) if hush else bend*(.8+i*.17)
        r=10.74-i*.54
        length=[87,95,85,67][i]
        loc=np.array([base,[91,98,93,84][i],[3,2,3,6][i]],dtype=float)
        c.add(loc+[0,-11,2],(12.7,21.8,16),smooth=6)
        c.line([(base*.57,6,-17),(base*.78,57,-16.3),(base,loc[1]-6,-11)],[1.21,2.41,2.78],4.4)
        for j,fraction in enumerate([.47,.31,.22]):
            a=b*[.18,.7,1.31][j]+.068*i
            direction=unit(np.array([(.12-.03*b)*(i-1.4),cos(a),sin(a)]))
            nextJoint=loc+length*fraction*direction
            c.add(loc,r,nextJoint,r*[.933,.89,.86][j],smooth=4.5 if j==0 else 1.7)
            if j<2:c.add(nextJoint,r*(1.04-.095*j),smooth=1.88)
            if j==2:
                R=rotation(a,0,-direction[0])
                c.add(nextJoint-R@[0,4,r*.81],(r*.61,8.,1.1),smooth=1.,R=R)
            r*=.944
            loc=nextJoint
    c.line([[-26,33,8],[-42,55,21],[-58,79,33],[-64,97,37],[-61,115,40]],
           [20,17,13,11.6,10.3],smooth=5.3)
    f.add(*c.mesh())
    m.include(f,wrist,rot)

def arm(m,shoulder,elbow,wrist,reach,palm,sign,bend=.8,strong=False):
    from clay import Clay
    a,b,c=map(lambda x:np.array(x,dtype=float),(shoulder,elbow,wrist))
    upper=unit(b-a);lower=unit(c-b)
    k=1.16 if strong else 1.
    def basis(axis,other):
        v=unit(np.cross(axis,other))
        return np.stack([v,axis,np.cross(v,axis)],axis=1)
    def point(t):
        return a+(b-a)*t
    f=Clay(5.63/min(1.2,m.q))
    f.add(a,(82*k,84*k,86*k),smooth=11)
    R=basis(upper,lower)
    f.add(a,(74*k,62,72*k),point(.77),(49*k,51,51*k),smooth=17,R=R)
    f.add(point(.26)+[sign*11,2,0],(65*k,81,64*k),smooth=13,R=R)
    bulge=1.29 if strong else 1.
    f.add(point(.37)+R[:,2]*29,(44*k,88,39*bulge),point(.61)+R[:,2]*22,(37*k,69,32*bulge),smooth=15,R=R)
    f.add(point(.29)-R[:,2]*21,(52*k,78,45*k),point(.68)-R[:,2]*18,(42*k,58,38*k),smooth=11,R=R)
    f.add(point(.71),49*k,b,45*k,smooth=13)
    f.add(b-lower*18+upper*10,33*k,smooth=8)
    R=basis(lower,upper)
    f.add(b,45*k,b+.29*(c-b),51*k,smooth=12)
    f.add(b+.31*(c-b),51*k,c,29*k,smooth=8)
    f.add(b+.27*(c-b)+[sign*7,6,1],(51*k,79,48*k),smooth=10,R=R)
    f.add(c,28*k,c+unit(np.asarray(reach,dtype=float))*11,26,smooth=7)
    m.add(*f.mesh(.84))
    hand(m,c,reach,palm,sign,bend)

def shoes(m):
    foot(m,[-132,0,-35],-.31,-1)
    foot(m,[121,0,115],.16,1)

def woman(m,style,tilt=None,omit_arms=False):
    lower=Form(m.q)
    skirt(lower,style)
    shoes(lower)
    face=-1 if style in ('king','gardener','trumpet') else 1
    male=style in ('king','gardener','sage')
    scale=1.1 if male else 1.
    m.include(lower,R=rotation(0,{'king':.28,'gardener':-.31,'sage':-.17,'trumpet':.1}.get(style,0)),scale=[face*scale,1,scale])
    top=Form(m.q)
    torso(top,style)
    m.include(top,scale=[scale,1,scale])
    if style in ('hive','dish','gardener','sage','king'):
        mantle(m,style)
    angles={
      'angel':(.19,.31,-.17),
      'trumpet':(-.19,.21,-.12),
      'hive':(.076,-.22,.045),
      'dish':(.31,-.26,.078),
      'gardener':(.23,.33,-.04),
      'sage':(.34,.04,.05),
      'king':(.08,-.23,0.)
    }
    R=rotation(*(tilt if tilt is not None else angles[style]))
    m.include(portrait(style,m.q),[0,1697,-3],R,1.14)
    if omit_arms:return R
    if style=='angel':
        arm(m,[-206,1547,-4],[-310,1272,79],[-119,1457,203],[1,.41,-.08],[-.08,0,-1],-1,.21)
        arm(m,[205,1546,-6],[359,1298,97],[587,1258,208],[1,.22,.32],[-.4,1,.17],1,.81)
    elif style in ('hive','dish'):
        for s in [-1,1]:
            arm(m,[s*204,1546,-4],[s*310,1237,47],[s*(242 if style=="hive" else 213),1234 if style=="hive" else 1259,374 if style=="hive" else 400],[-s*.67,.045,1],[0,1,0],s,.52)
        if style=='hive':
            beehive(m,R)
        else:dish(m)
    return R

def dish(m):
    # Hollow ceremonial vessel with a rolled, pearl-studded rim.
    v,u=param(m.div(62,15),m.div(145,31),True)
    a=2*pi*u
    r,y=profile([[0,2,0],[.08,132,0],[.14,145,14],[.19,132,23],[.25,147,31],
                  [.36,277,66],[.46,360,121],[.5,379,149],[.56,386,162],[.61,378,169],
                  [.68,367,157],[.8,282,93],[.9,146,52],[1,1,49]],v,True)
    r=r+3*sin(48*a)*gauss(v-.39,.085)
    m.surface(columns(r*sin(a),1261+y,463+.72*r*cos(a)),caps=True)
    if m.q>.35:
        for a in np.arange(64)*pi/32:m.oval([366*sin(a),1396,463+.72*366*cos(a)],(7,7,7),n=8)
def bee(m,pos,R,large=False):
    b=Form(m.q*(1 if large else .71))
    b.oval((0,-6,0),(5.8,10.3,5.7),n=17)
    b.oval((0,3,1),(5.7,6.2,5.45),n=14)
    b.oval((0,10,1.5),(4.9,4,4.3),n=14)
    for j in range(3):
        a=np.linspace(0,2*pi,15)
        r=5.9-.3*j**2
        b.tube(columns(r*sin(a),-4-j*4,r*cos(a)),.7,k=15,n=6)
    for s in (-1,1):
        b.oval((5*s,-3,7),(3.85,10.93,1.3),rotation(-.41,0,.48*s),n=14)
        b.oval((7*s,-2,4),(3.24,7.16,1.3),rotation(-.25,0,.94*s),n=11)
        b.tube([(2*s,11,3),(4*s,15,4),(7*s,16,3)],[.87,.49,.36],n=6,k=6)
        for j in range(3):
            y=j*4-2
            b.tube([(3*s,y,1),(8*s,y,-1),(10*s,2*y,-4),(12*s,2*y,-6)],[1.32,1.05,.79,.42],n=6,k=8)
    m.include(b,pos,R,1.21 if large else 1.)
def beehive(m,R):
    v,u=param(m.div(176,34),m.div(123,25),True)
    a=2*pi*u
    def rad(v,a):
        s=profile([[0,242],[.16,244],[.4,226],[.6,197],[.78,152],[.93,87],[1,3]],v,True)[0]
        t=2*pi*v*13.5+a
        return s+(11.4*sin(t)+3.8*cos(2*t+1.17)+1.41*sin(86*a-1.7*t))*(1.-smooth((v-.946)/.054))
    p=columns(rad(v,a)*sin(a),1260+425*v,435+rad(v,a)*cos(a))
    m.surface(p,caps=True)
    # Thumb-sized carvings in small, irregular constellations.
    if m.q>.24:
        rng=np.random.default_rng(681)
        for j in range(23):
            t=(j+.5)/24
            a=2.4*j-.5
            r=float(rad(t,a))+7
            if cos(a)<-.6:continue
            bee(m,[r*sin(a),1260+425*t,435+r*cos(a)],rotation(-t*t*1.15,a,rng.uniform(-2,2)))
        bee(m,[0,1697,-3]+R@(np.array([30,96,86])*1.14),R@rotation(.06,.42,-.55),True)
