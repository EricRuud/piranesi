"""Additional marble subjects. All local dimensions in millimetres."""
from congregation import base, repose
from body import *
from threshold import leaf

def blossom(m,c,R,size):
    flower=Form(m.q)
    for i in range(17):
        t=i/16
        v,u=param(m.div(14,4),m.div(11,4))
        a=(u-.5)*(1.9-1.01*t)+i*2.4
        b=sin(pi*u)**.35
        radius=(4+13*t+(.18+.82*t)*v*38)*(.55+.45*b)
        h=(47-27*t)*v+(9+9*t)*sin(v*pi*.94)+7*b-4*sin(a*6)*v
        p=columns(radius*sin(a),h,radius*cos(a))
        flower.surface(p,False)
        flower.surface(p-[0,3,0],False,True)
        flower.tube(p[-1],1.64,k=13,n=6)
    m.include(flower,c,R,size)

def flowerchild(m):
    b=Form(m.q)
    base(b,'angel',[.63,-.29,.064],young=True)
    arm(b,[-207,1547,0],[-316,1252,71],[-144,1308,332],[.56,.68,.31],[.83,-.33,.14],-1,1.97)
    arm(b,[210,1546,0],[316,1242,51],[192,1077,317],[-1,-.37,.11],[.06,.44,-1],1,.55)
    b.tube([[-68,1120,398],[-123,1307,386],[-101,1440,395],[-134,1571,376]],7,n=10,k=26)
    blossom(b,[-134,1562,376],rotation(.25,.57,.44),1.67)
    for s in (-1,1):leaf(b,[-108,1457,388],rotation(-.62,.31,s*.96),1.36)
    p,f=b.merge()
    p[:,0]+=81*gauss(p[:,1]-890,532)
    p[:,2]+=126*smooth((p[:,1]-983)/657)
    m.add(p*[.82,.79,.82],f)

def gardener(m,prune=False):
    b=Form(m.q)
    base(b,'gardener' if not prune else 'dish',[.41,.31,-.08] if not prune else [.18,-.536,.092],not prune)
    if not prune:
        arm(b,[207,1545,0],[422,1393,132],[383,1151,332],[-.46,-.72,.31],[.17,-.51,-.81],1,2.15,True)
        arm(b,[-205,1543,0],[-266,1272,125],[-54,1114,351],[1,-.18,.33],[.1,-1,.02],-1,.71,True)
        # Spade held at an angle with one foot pressing the shoulder.
        b.tube([[142,247,295],[249,630,331],[363,1128,381]],21,n=19,k=18)
        b.tube([[357,1096,379],[311,1187,381],[353,1223,375],[430,1192,383],[437,1138,382],[355,1093,379]],15,n=16,k=28)
        v,u=param(m.div(27,6),m.div(66,14),True)
        a=u*2*pi
        w=24+119*sin(v*2.1)**.48
        b.surface(columns(94+61*v+w*sin(a),12+302*v-22*sin(a),281+24*v+13*cos(a)+29*cos(a)**2),caps=True)
        b.tube([[23,332,316],[158,309,326],[278,289,319]],14)
        for j in range(5):
            b.oval([111+88*cos(j*2.4),19,293+104*sin(j*2.4)],[75,36,56],rotation(.29,j,.12))
    else:
        arm(b,[-206,1545,0],[-388,1314,44],[-422,1493,271],[-.56,.78,.4],[.68,.25,-.02],-1,1.66)
        arm(b,[211,1545,0],[203,1271,216],[-73,1224,373],[-.85,.45,-.04],[0,-.56,-1],1,2.)
        for s in (-1,1):
            b.tube([[4,1202+s*40,393],[-116,1249+s*41,401],[-217,1308,398],[-328,1368-s*47,391]], [7,13,24,2],n=15,k=19)
        b.oval([-217,1308,399],[13,13,36])
        for j in range(6):
            a=2.4*j
            end=np.array([-468+182*sin(a),1160+94*j,322+169*cos(a)])
            if j==2:end=np.array([-281,1390,389])
            branch=np.array([[-488,0,226],[-524,393,269],[-434+74*sin(a),884,331],end+[31,-159,15],end])
            b.tube(branch,[44,26,16,13,7],n=16,k=38)
            blossom(b,end,rotation(.44,a,.36),1.32)
            for i,t in enumerate(np.linspace(.47,.97,8)):
                leaf(b,path(branch,t),rotation(-.51,a+i*2.4,.83),1.31)
    p,f=b.merge()
    if not prune:
        y=p[:,1]
        p[:,2]+=176*smooth((y-846)/919)
        p[:,0]+=78*smooth((y-1051)/762)
        p[:,1]-=p[:,2]*.161*smooth((y-851)/684)
    m.add(p,f)

def mice(m):
    v,u=param(m.div(107,23),m.div(129,25),True)
    a=2*pi*u
    r,h=profile([[0,25,4],[.08,446,21],[.22,513,281],[.64,389,932],[.81,247,1111],[.91,222,1213],[1,337,1453]],v,True)
    r=r+(23+22*v)*pleat(a*9+1.78*v)+19*sin(5*a+v*11)
    p=columns(r*sin(a),h+91*sin(a*5)*v**7,.82*r*cos(a))
    m.surface(p)
    m.tube(np.vstack((p[-1],p[-1,0])),17,k=125)
    m.oval([0,1317,0],[292,132,235])
    for j in range(4):
        a=np.linspace(0,2*pi,98)
        m.tube(columns(266*sin(a),1109+21*j+17*cos(a*3),221*cos(a)),14,n=8,k=104)
    rng=np.random.default_rng(365)
    for j in range(137 if m.q>.3 else 22):
        a=j*2.4;r=273*sqrt(rng.random())
        m.oval([r*sin(a),1438-.00087*r*r,r*.75*cos(a)],[15,13,34],rotation(0,a,0),n=9)
    for i in range(22):
        mouse=Form(m.q)
        mouse.oval([0,0,0],[63,109,59],n=23)
        mouse.tube([[0,59,14],[0,113,16],[0,153,-7],[0,189,-37]],[41,49,32,9],n=18,k=19)
        mouse.oval([0,189,-37],[11,12,10])
        for s in (-1,1):
            mouse.oval([45*s,101,51],[36,29,11],rotation(-.43,.51*s,0),n=20)
            mouse.oval([43*s,99,58],[21,19,6],rotation(-.43,.51*s,0))
            mouse.oval([31*s,151,11],[9,12,8])
            for y in [-47,65]:
                mouse.tube([[s*32,y,0],[s*69,y-3,-18],[s*74,y+31,-56]], [21,16,9])
        mouse.tube([[0,-81,0],[19,-153,21],[68,-217,14],[56,-291,-7],[-11,-308,-27]], [10,8,6,4,1],n=9,k=29)
        a=i*2.4
        y=121+82*(i%16)
        r=np.interp(y,[121,460,860,1220,1351],[538,501,456,266,306])
        m.include(mouse,[r*sin(a),y,r*.82*cos(a)],rotation(-.2,a,(-.78 if i%3 else 2.87)+.39*sin(i)))

def waves(m):
    from congregation import vessel
    ship=vessel(m)
    m.include(ship,[0,372,0],rotation(.062,.036,.042),2.09)
    # Low ranks of curled breakers. Join each crest to the next wave
    # in the same block of marble as the keel.
    for j in range(5):
        v,u=param(m.div(59,12),m.div(238,51))
        x=1840*(u-.5)
        y=(243+58*cos(33*u+j*1.33)+14*sin(71*u+j)+191*sin(pi*j/4))*v
        z=(j-2)*150+38*sin(u*36+j+.72*v)+120*sin(v*5.2+u*2)*v**3
        p=columns(x-109*v*v+41*cos(v*6)*v,y,z)
        m.surface(p,False)
        m.surface(p+[0,0,165],False,True)
        m.surface(np.stack([p[-1],p[-1]+[0,0,165]]),False)
        for i in [0,-1]:m.surface(np.stack([p[:,i],p[:,i]+[0,0,165]]),False)
        m.tube(p[-1],21,n=11,k=158)
        if j in [0,4]:
            for k in range(6):
                t=np.linspace(0,1,56)
                a=t*2*pi*1.27
                r=13+108*t
                m.tube(columns(753-298*k+r*sin(a),144+r*cos(a),z[0,0]+(22 if j==0 else 151)+32*t),[9,22,35],n=14,k=51)
