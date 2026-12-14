"""Figures at the doors. Muscular forms lean away from the wall plane."""
from body import *
from portrait import curl,ridges
from clay import Clay

def anatomy(m,style):
    faun=style=='faun'
    g=Clay(5.47/m.q**.82)
    g.add([0,1126,0],[176,151,124],[0,1366,-8],[196,186,148],smooth=41)
    g.add([0,1388,-11],[226,189,136],[0,1463,-13],[229,117,134],smooth=48)
    g.add([0,1493,-23],[199,106,128],[0,1579,-27],[122,72,91],smooth=19)
    g.add([0,1541,-8],[97,107,86],[0,1720,-1],[89,91,92],smooth=23)
    for s in [-1,1]:
        # Trapezius and clavicle.
        g.add([s*58,1600,-32],[68,55,82],[s*230,1532,-11],[64,69,88],smooth=28)
        g.add([s*15,1552,118],[24,17,14],[s*193,1568,70],[33,18,17],smooth=10)
        g.add([s*34,1553,92],[23,36,21],[s*81,1721,14],[19,31,38],smooth=18)
        # Thorax and the broad fan of the pectorals.
        g.add([s*73,1469,128],[69,82,47],[s*167,1487,92],[72,73,63],smooth=14)
        g.add([s*74,1427,134],[67,43,42],[s*169,1437,114],[53,46,42],smooth=13)
        g.add([s*152,1460,87],[51,53,54],[s*231,1513,53],[37,33,42],smooth=21)
        g.add([s*210,1507,4],[92,91,93],smooth=26)
        g.add([s*159,1486,-74],[86,111,84],[s*121,1306,-76],[58,90,63],smooth=31)
        # External oblique and interdigitating rib attachments.
        for j in range(3):
            g.add([s*(101+5*j),1267+j*43,100],[43,24,37],[s*(147+11*j),1301+j*43,83],[40,30,37],smooth=13)
        g.add([s*139,1144,48],[42,71,53],[s*127,1260,65],[48,74,44],smooth=26)
        g.add([s*44,1012,76],[23,39,42],[s*142,1128,80],[24,33,25],smooth=14)
        for j in range(4):
            y=[1101,1192,1265,1345][j]
            g.add([s*48,y+s*6,117+j*5],[44,46 if j else 62,29],[s*64,y+10+s*4,116+j*5],[32,38,29],smooth=14)
    g.add([0,1157,146],[7,11,11],smooth=5,cut=True)
    if style=='giant':
        # The waist is still locked into the marble of the wall.
        g.add([0,1078,-22],[175,164,131],[0,777,-381],[202,142,207],smooth=42)
    else:
        g.add([0,992,-12],[184,141,131],smooth=34)
    p,f=g.mesh(1.07)
    if faun:p*=np.array([.817,1.,.86])
    if style=='giant':p[:,2]+=66*smooth((p[:,1]-1238)/351)
    m.add(p,f)

def flutes(t,a):
    return 1.+.031*sin(t*123+cos(a*3))*(1.-t)+.018*sin(t*273)*(.94-t)+.029*sin(8*a+t*4.)
def horns(m,style):
    for s in (-1,1):
        part=Form(m.q)
        if style=='giant':
            p=[(66,156,-14),(135,161,-24),(216,149,-44),(281,163,-39),(317,216,-13),(321,272,34),(309,309,66)]
            radii=[56,49,38,31,23,15,7,.4]
        elif style=='faun':
            p=[(49,207,-7),(64,242,-20),(69,266,-44),(61,278,-76),(51,271,-109)]
            radii=[21,18,13,9,.4]
        else:
            p=[(108,133,-40),(187,130,-72),(273,141,-61),(355,172,6),(400,215,105),(410,228,198),(376,238,277)]
            radii=[72,61,47,38,32,20,9,.5]
        part.tube(p,radii,k=102,n=34,twist=1.29,fluting=flutes)
        m.include(part,scale=(s,1,1))

def giant(m):
    anatomy(m,'giant')
    h=portrait('giant',m.q)
    horns(h,'giant')
    m.include(h,[0,1651,63],rotation(-.261,-.244,.159),1.27)
    arm(m,[-244,1514,58],[-467,1219,96],[-501,1348,-195],[-.39,.97,-.065],[0,0,-1],-1,.08,True)
    arm(m,[247,1518,53],[494,1299,102],[544,1519,-192],[.28,1,-.085],[0,0,-1],1,.125,True)
    # Tension lines under the jaw that is thrown back.
    m.tube([[-71,1592,146],[-87,1655,113],[-55,1741,107]],[12,17,5],k=17,n=15)

def hoof(m,c,sign,ay,size=1.):
    foot=Form(m.q)
    for s in (-1,1):
        v,u=param(m.div(21,6),m.div(39,11),True)
        a=u*2*pi
        h=v*136
        z,w,d=profile([[0,47,33,88],[3,47,35,91],[14,45,35,92],
                        [53,41,32,84],[93,26,26,64],[124,6,21,43],[136,0,6,15]],h,True)
        x=s*(32-10*v+5*cos(a))+sin(a)*w
        foot.surface(columns(x,h,z+cos(a)*d),caps=True)
    foot.oval((0,97,-11),(54,68,59),rotation(.096),n=22)
    m.include(foot,c,rotation(0,ay),size)

def legs(m,kind):
    faun=kind=='faun'
    for s in (-1,1):
        back=s==(-1 if kind!='aurochs' else 1)
        a=123 if faun else 136
        width=164 if faun else 206
        hip=np.array([a*s,957,0])
        knee=np.array([(width+16)*s,631 if back else 652,59 if back else 144])
        hock=np.array([(width+54)*s,351,-171 if back else -64])
        fetlock=np.array([(width+49)*s,141,-88 if back else 29])
        c=Clay(6.11/m.q**.73)
        if not faun:
            hock+=np.array([0,0,64])
            fetlock+=np.array([0,0,22])
        k=.86 if faun else 1.06
        c.add(hip,117*k,knee,80*k,smooth=27)
        c.add(hip+[9*s,0,0],[122*k,137,119*k],smooth=17)
        c.add(.55*hip+.45*knee+[s*13,0,28],np.array([94,130,96])*k,smooth=20)
        c.add(knee+[-27*s,78,32],np.array([67,87,66])*k,smooth=13)
        c.add(knee+[0,5,59],np.array([54,62,39])*k,smooth=11)
        c.add(knee,76*k,hock,42*k,smooth=16)
        c.add(knee*.45+hock*.55+[0,17,-24],np.array([78,97,72])*k,smooth=19)
        c.add(hock,46*k,fetlock,39*k,smooth=14)
        c.add(fetlock,46*k,fetlock+[0,-49,16],54*k,smooth=11)
        m.add(*c.mesh())
        hoof(m,[fetlock[0],0,fetlock[2]+13],s,.27*s if back else .12*s,k)
        # Combed locks at the hock and fetlock break up the silhouette.
        rng=np.random.default_rng(10231+s)
        for j in range(15):
            t=j*2*pi/15
            d=np.array([sin(t),0,cos(t)])
            for start,r,end in [(fetlock+[0,57,-17],40,fetlock+[0,-43,14]),(knee+[0,27,-6],78,knee*.67+hock*.33)]:
                root=start+d*(r*k-7)
                tip=end+d*((r+29)*k)+np.array([0,rng.normal()*14,-6])
                m.tube([root,root*.64+tip*.36+d*11,root*.23+tip*.77+d*9,tip],
                       [8,17*k,13*k,.65],n=11,k=11,fluting=ridges)

def loincloth(m,style):
    # Woven wrap, belted at the hip. The flounce falls lower between the legs.
    v,u=param(m.div(82,14),m.div(213,43),True)
    a=2*pi*u
    y0=723+109*abs(sin(a))**1.6+21*sin(8*a)+46*cos(3*a+.17)+47*sin(a+.55)
    if style!='faun':
        y0+=64*sin(a-.33)-115*gauss(sin(a),.34)*smooth(cos(a))
    y1=1118+29*sin(a+.6)
    y=y0+(y1-y0)*v
    r=217+114*(1.-v)**.83
    z=165+109*(1.-v)**1.2
    t=a*18+1.8*v+.82*sin(a*4+v*4)
    f=(12*pleat(t)+6.7*sin(a*7+v))*(1.-.66*v)
    if style!='faun':
        f+=19*gauss(v-.63,.27)*pleat(v*21-6*sin(a-.61)+.58*sin(3*a))
        f+=5*gauss(v-.19,.045)*sin(a*47)
    f+=gauss(v-.88,.13)*12*pleat(v*61-4*sin(a+.3))
    f+=7*gauss(v-.057,.019)+4*gauss(v-.1,.011)
    stretch=(1.-v)**.94*exp(-((a-.9)/.63)**2)
    p=columns((r+f+42*stretch)*sin(a),y,(z+f+14*cos(a)+87*stretch)*cos(a))
    if style=='faun':
        # Pelt: shaggy locks falling irregularly across the transverse folds.
        rng=np.random.default_rng(723)
        for row in range(3):
            num=34-row*4
            for j in range(num):
                t=(j+.17+.49*(row%2))/num
                k=int(t*p.shape[1])%p.shape[1]
                start=.42+.247*row
                path=p[np.rint((np.array([start,start-.14,start-.3,start-.41]))*(len(p)-1)).astype(int),k]
                n=np.array([sin(2*pi*t),0,cos(2*pi*t)])
                a0=np.array([n[2],0,-n[0]])
                path=path+n*np.array([-14,16,33,22])[:,None]+a0*np.array([0,6,-9,rng.uniform(-42,19)])[:,None]
                path[-1,1]+=rng.uniform(-48,17)
                m.tube(path*[.91,1,.936],[9,25,31,23,11,.4],side=n,depth=[9,16,23,17,9,.4],n=13,k=15,twist=.29,fluting=ridges)
    if style=='faun':p*=[.91,1,.936]
    m.surface(p)
    hem(m,p[0],.84)
    m.surface(np.stack([p[-1],p[-1]*[.65,1,.65]+[0,-21,0]]))
    a=np.linspace(0,2*pi,100)
    for j in range(2):
        m.tube(columns((203 if style=="faun" else 223)*sin(a),1101+29*sin(a+.6)-j*12,169*cos(a)+12),9,k=81,n=10)
    if style!='faun':
        m.oval([41,1091,194],[65,65,19],n=24)
        m.oval([41,1091,215],[39,39,13],n=24)
        for j in range(14):
            m.oval([41+52*sin(j*pi/7),1091+52*cos(j*pi/7),207],[7,7,8],n=9)
        # Loose knot, two tucked ends of the belt.
        for j in (-1,1):
            v,u=param(m.div(35,11),m.div(27,8))
            x=40+j*95*v+(u-.5)*93+21*sin(v*5.)
            y=1091-v*(342+47*j)+32*cos(4*u)*v
            z=201+119*sin(v*1.9)+23*sin(v*7)+12*sin(u*12)
            p=columns(x,y,z)
            m.surface(p,False,True)
            m.surface(p-[0,0,12],False)
            for u0 in [0,-1]:m.tube(p[:,u0],6,n=7,k=19)
    if style=='faun':
        # Oak leaves at the belt.
        for j in range(13):
            a=.48*j
            leaf(m,(208*sin(a),1091+29*sin(a+.6),183*cos(a)),rotation(-.31,a,.17*sin(j)),.86)

def leaf(m,c,R,scale):
    f=Form(m.q)
    v,u=param(m.div(14,5),m.div(9,3))
    x=u*2-1
    p=columns(x*27*(.83+.17*sin(28*v))*np.maximum(sin(v*pi),0.)**.69,-v*83,9*(1.-abs(x))+v*v*11)
    f.surface(p,False,True)
    f.surface(p-[0,0,5],False)
    m.include(f,c,R,scale)

def faun(m):
    anatomy(m,'faun')
    legs(m,'faun')
    loincloth(m,'faun')
    h=portrait('faun',m.q)
    horns(h,'faun')
    for s in (-1,1):
        h.tube([(68*s,78,1),(81*s,94,4),(101*s,99,-7),(125*s,116,-18),(138*s,124,-27)],
               [15,19,15,8,.4],side=[0,0,1],depth=[10,11,7,5,1],n=20,k=19)
    rng=np.random.default_rng(921)
    for j in range(13):
        a=.239*(j-6)
        curl(h,[93*sin(a),192+13*cos(2*a)+rng.uniform(-12,7),86*cos(a)-6],[cos(a),0,-sin(a)],np.array([0,1,0]),np.array([sin(a),0,cos(a)]),rng.uniform(0,5.4),17.4,8.32,1.24,n=14)
    R=rotation(.12,.13,.11)
    m.include(h,[0,1669,17],R,1.14)
    arm(m,[203,1501,21],[304,1277,141],[51,1518,181],[-.46,.885,-.211],[-.08,0,-1],1,'quiet')
    arm(m,[-207,1518,1],[-329,1275,7],[-332,984,23],[.24,-1,.3],[1,.22,.12],-1,1.29)
    # Shepherd's pipes suspended from the free hand.
    for j in range(6):
        x=-320+17*j
        m.tube([(x,881,104),(x-25,737+14*j,107)],8,n=12,k=5)
    for y in [841,862]:m.tube([(-337,y,106),(-278,y,116),(-236,y,105)],4,n=8,k=10)
def ox_head(m,wild):
    skull=Clay(3.82/m.q**.89)
    skull.add([0,88,-12],[153,139,131],smooth=22)
    skull.add([0,115,61],[124,106,104],[0,-22,184],[87,81,87],smooth=18)
    skull.add([0,-5,62],[114,89,106],[0,-79,185],[81,54,93],smooth=20)
    skull.add([0,-32,233],[111,67,77],smooth=9)
    skull.add([0,-73,205],[84,47,63],[0,-76,237],[86,42,49],smooth=8)
    skull.add([0,-77,283],[108,6,28],smooth=4,cut=True)
    skull.add([0,-37,308],[4,48,6],smooth=1.9,cut=True)
    for s in (-1,1):
        skull.add([s*69,76,133],[42,39,39],[s*116,92,79],[41,47,54],smooth=15)
        skull.add([s*96,35,54],[38,51,63],smooth=11)
        skull.add([s*75,-20,276],[35,30,27],smooth=11)
        skull.add([s*69,-13,300],[22,12,19],[s*51,-25,291],[13,12,21],smooth=4,cut=True)
        skull.add([s*112,70,133],[34,29,31],smooth=5,cut=True)
        skull.add([s*81,94,145],[38,21,27],[s*135,122,86],[34,27,38],smooth=8)
    m.add(*skull.mesh(.79))
    horns(m,'bull')
    for s in (-1,1):
        b=Form(m.q)
        b.oval([112,71,125],[23,19,20],n=25)
        b.tube([(104,69,151),(113,80,146),(124,84,141),(134,83,128),(145,74,112)],[2,5,6,5,2],n=14,k=16)
        b.tube([(101,69,152),(110,61,149),(126,59,138),(141,68,109)],[2,4,5,3],n=13,k=14)
        # Concha, helix and tufts of hair at the root of each ear.
        v,u=param(m.div(31,8),m.div(29,10),True)
        a=u*2*pi
        r=interp([14,32,42,45,39,22,1],v)
        x=123+154*v
        y=63+sin(a)*r+4*sin(pi*v)-v*41
        z=7-39*v+19*sin(pi*v)+cos(a)*.47*r
        z-=24*gauss(sin(a),.61)*smooth(cos(a))*sin(v*pi)
        b.surface(columns(x,y,z),flip=True,caps=True)
        for j in range(4):
            b.tube([(93+7*j,48,18),(122+7*j,14,11),(138+6*j,2,2),(119+9*j,-18,5)],[16,16,11,1],n=13,k=15,fluting=ridges)
        m.include(b,scale=(s,1,1))
    rng=np.random.default_rng(6001)
    # Dense poll with curls that fall forward between the horns.
    for row in range(4):
        for j in range(11-row):
            x=(j-(10-row)*.5)*23
            a=x*.00821
            centre=[x,151+row*22-13*cos(a*2),163*cos(a)-27*row]
            curl(m,centre,[cos(a),0,-sin(a)],[0,1,0],np.array([sin(a),0,cos(a)]),rng.uniform(0,pi*2),rng.uniform(15,24),rng.uniform(9,14),1.18,n=16)
    if wild:
        for j in range(14):
            x=(j-6.5)*9
            m.tube([(x,-91,187),(x*1.1,-127,192),(x*.8,-149,154),(x*.55,-186+rng.uniform(-13,27),133)],
                   [8,12,10,1],n=11,k=14,fluting=ridges)

def guardian(m,wild):
    style='aurochs' if wild else 'bull'
    anatomy(m,style)
    legs(m,style)
    loincloth(m,style)
    m.oval([0,1577,-51],[159,193,158],rotation(.41),n=37)
    h=Form(m.q)
    ox_head(h,wild)
    m.include(h,[0,1720,98],rotation(.24,.26,-.081) if wild else rotation(.22,-.12,.043),1.09)
    if wild:
        arm(m,[-244,1517,4],[-408,1199,68],[-209,994,193],[.48,-.74,.49],[.5,0,-1],-1,2.02,True)
        arm(m,[241,1516,-6],[512,1402,42],[634,1602,238],[.24,1,-.06],[-.63,.02,.81],1,.93,True)
    else:
        arm(m,[-244,1517,4],[-355,1220,69],[-319,958,182],[.17,-.97,.23],[1,.16,-.1],-1,1.81,True)
        arm(m,[241,1516,-6],[392,1267,107],[219,1296,303],[-1,.11,-.48],[.13,-.3,-1],1,1.08,True)

def bull(m):guardian(m,False)
def aurochs(m):guardian(m,True)
