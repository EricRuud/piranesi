"""An animal gallery for the Northern Halls. Dimensions in millimetres."""
from form import *
from clay import Clay
from portrait import ridges
from drapery import smooth,gauss
from wings import wings

def eye(m,c,axis,size,tilt=0):
    # A deep socket beneath a raised upper eyelid, with a small inset pupil.
    f=Form(m.q)
    f.oval([0,0,0],[18,12,11],n=21)
    a=np.linspace(-1,1,17)
    for s in (-1,1):
        y=s*(1.-a*a)**.87*(10 if s>0 else 7)
        pts=columns(a*23,y,(1-a*a)*8)
        f.tube(pts,[.74,3.2,3.7,2.8,.42] if s>0 else [.77,2.17,2.42,1.92,.51],n=11,k=21)
    a=np.linspace(0,2*pi,28)
    f.tube(columns(6.4*sin(a),6.4*cos(a),9.8),1.1,n=7,k=27)
    m.include(f,c,rotation(0,axis,tilt),size)

def horse_leg(m,side,front,raised):
    s=side
    x=137*s
    c=Clay(6.9/m.q**.82)
    if front:
        c.add((x,1063,235),(127,196,127),(x,826,191),(88,113,86),smooth=32)
        knee=[x*1.11,652 if raised else 509,460 if raised else 262]
        fetlock=[x*1.14,437 if raised else 159,249 if raised else 329]
        base=[x*1.16,321 if raised else 0,255 if raised else 363]
        c.add([x,856,216],88,knee,44,smooth=26)
        c.add(knee,(56,65,63),smooth=15)
    else:
        z=-529 if s<0 else -461
        a=[x,988,z];b=[x,711,z+161]
        knee=[x*1.13,501,z-144]
        fetlock=[x*1.14,151,z-137 if s<0 else z-84]
        base=[x*1.14,0,fetlock[2]+52]
        c.add(a,(139,239,183),b,(91,117,101),smooth=27)
        c.add([x,923,z-88],(111,186,106),[x,773,z-42],(72,89,74),smooth=16)
        c.add(b,93,knee,48,smooth=24)
        c.add(knee,(48,73,51),smooth=14)
    c.add(knee,43,fetlock,34,smooth=11)
    c.add(fetlock,(45,51,49),np.array(base)+[0,81,0],42,smooth=13)
    m.add(*c.mesh(.83))
    v,u=param(m.div(14,6),m.div(33,11),True)
    r,z=profile([[0,69,24],[.05,72,24],[.15,71,21],[.76,58,7],[1,43,2]],v,True)
    a=2*pi*u
    hoof=columns(r*sin(a),v*96,r*cos(a)*1.22+z)
    m.surface(hoof@rotation(.81 if raised else 0,s*.111).T+base,caps=True)
    for j in range(6):
        a=pi*(.67+j*.13)
        d=np.array([36*sin(a),0,36*cos(a)])
        p=np.asarray(fetlock)+d
        m.tube([p+[0,22,0],p+d*.32,p+d*.37+[0,-34,0],p+d*.8+[0,-61,16]],[7,11,9,.61],n=9,k=10)
def horse(m,colt=False):
    trunk=Clay(9.1/m.q**.91)
    # Barrel, croup, haunches, chest, neck, poll.
    trunk.add((0,1016,-493),(258,282,316),(0,998,176),(236,293,264),smooth=51)
    trunk.add((0,954,-107),(249,271,394),smooth=36)
    trunk.add((0,1081,236),(211,241,209),(0,1472,289),(137,212,188),smooth=52)
    trunk.add((0,1533,316),(131,181,177),(0,1684,531),(109,113,137),smooth=28)
    for s in (-1,1):
        trunk.add((132*s,1017,247),(109,159,113),(73*s,1214,99),(98,134,86),smooth=24)
        trunk.add((143*s,1224,267),(52,72,64),(71*s,1618,471),(36,61,48),smooth=18)
        trunk.add((131*s,986,-532),(141,242,218),smooth=28)
    m.add(*trunk.mesh())
    for s in (-1,1):
        horse_leg(m,s,True,s>0 and not colt)
        horse_leg(m,s,False,False)
    head=Form(m.q)
    h=Clay(3.78/m.q**.81)
    h.add((0,4,6),(131,139,157),(0,-78,93),(109,112,111),smooth=18)
    h.add((0,54,95),(113,132,89),(0,-232,278),(69,83,76),smooth=21)
    h.add((0,-73,17),(92,113,105),(0,-262,219),(66,71,93),smooth=16)
    h.add((0,-248,281),(85,88,89),smooth=10)
    h.add((0,-319,241),(64,46,74),smooth=9)
    for s in (-1,1):
        h.add((95*s,-14,106),(39,48,57),smooth=14)
        h.add((112*s,17,108),(28,26,41),smooth=9)
        h.add((115*s,-10,124),(29,18,31),cut=True,smooth=5)
        h.add((57*s,-224,291),(38,52,51),smooth=7)
        h.add((86*s,-211,318),(18,29,19),(72*s,-241,346),(18,24,16),smooth=4,cut=True)
        h.add((69*s,-284,202),(7,11,8),(41*s,-338,299),(9,8,10),smooth=4,cut=True)
    h.add((0,-338,303),(66,6,18),smooth=4,cut=True)
    head.add(*h.mesh(.81))
    for s in (-1,1):
        eye(head,[114*s,-9,124],1.08*s,1.32,.09*s)
        # Swept, hollow ears.
        v,u=param(m.div(28,8),m.div(27,9),True)
        a=2*pi*u
        width=interp([26,37,35,26,15,1],v)
        r=width*cos(a)*.72-gauss(sin(a),.59)*smooth(cos(a))*26*sin(pi*v)
        head.surface(columns((63+49*v)*s+width*sin(a),114+151*v,-26-46*v+r),caps=True)
    m.include(head,[0,1601,558],rotation(.055,-.26,-.057))
    # The crest lies to one side, locks falling across the line of the neck.
    rng=np.random.default_rng(598)
    for j in range(24):
        t=j/23
        base=path([(0,1281,2),(0,1466,87),(0,1633,204),(0,1757,339),(0,1783,513)],t)
        dx=1 if j%4 else -1
        r=49+17*sin(j*8.27)
        m.tube([base+[0,-21,18],base+[51*dx,19+16*sin(j),-21],base+[126*dx,4,-33],base+[164*dx,-77,-26+22*sin(j)],base+[172*dx,-165+26*cos(j),-54],base+[155*dx,-209+56*sin(j*2),-22+17*cos(j)]],
               [21,r*.88,r,r*.78,r*.46,2],k=22,n=15,fluting=ridges,twist=1.34)
    for j in range(8):
        x=-82+j*19;r=rng.uniform(-26,13)
        m.tube([(x,1754,502),(x+16,1786,563),(x-17,1772,658),(x-27,1751+r,712),(x-53,1703+r,727),(x-12,1659+r,741)],
               [19,32,24,19,13,1],n=13,k=21,fluting=ridges)
    for j in range(21):
        a=j*2.4
        r=31+23*rng.random()
        x=r*sin(a);z=r*cos(a)
        length=rng.uniform(0,188)
        m.tube([(x,1191,-702+z),(x,1156,-809+z),(x+24,1018,-871+z),(x+146,764,-914+z),
                (x+178,486,-961+z),(x*1.47+134,274+length,-975+z*1.27),(x+245,146+length,-1031+z)],
               [19,33,34,38,29,27,1.3],n=15,k=36,fluting=ridges,twist=1.68)
    if not colt:
        feathers=Form(m.q)
        wings(feathers,'trumpet')
        p,f=feathers.merge()
        p[:,1]+=46-.14*abs(p[:,0])
        p[:,2]+=340-.63*abs(p[:,0])
        p[:,0]*=1.24
        m.add(p,f)
def colt(m):horse(m,True)

def ape(m):
    # Weight on bent haunches, knuckles and outer edges of the feet.
    barrel=Clay(11.2/m.q**.78)
    barrel.add([0,458,-181],[391,396,474],[0,987,68],[503,446,396],smooth=113)
    barrel.add([0,955,-97],[412,471,386],smooth=88)
    barrel.add([0,1204,128],[335,303,384],smooth=71)
    for s in (-1,1):
        barrel.add([256*s,993,292],[239,178,169],[185*s,841,327],[154,119,135],smooth=48)
        barrel.add([359*s,1008,61],[262,265,301],[486*s,1046,174],[219,246,243],smooth=65)
    m.add(*barrel.mesh(1.07))
    rng=np.random.default_rng(544)
    for s in (-1,1):
        lower=Clay(8.6/m.q**.76)
        lower.add([259*s,372,-233],[234,327,324],[477*s,433,-67],[211,236,206],smooth=63)
        lower.add([502*s,365,-9],[155,181,172],[397*s,132,124],[117,101,138],smooth=46)
        lower.add([378*s,79,211],[127,88,179],smooth=24)
        for j in range(4):lower.add([(262+j*62)*s,53,298],[36,49,106],smooth=8)
        p,t=lower.mesh()
        p[:,1]=np.maximum(p[:,1],0)
        m.add(p,t)
        elbow=np.array([734*s,715 if s<0 else 743,316])
        wrist=np.array([672*s,217,677 if s<0 else 591])
        upper=np.array([493*s,1042,157])
        arm=Clay(8.3/m.q**.76)
        arm.add(upper,238,elbow,165,smooth=52)
        arm.add(elbow,159,wrist,116,smooth=37)
        arm.add(.62*elbow+.38*wrist,[199,223,174],smooth=36)
        arm.add(.51*elbow+.49*upper+[0,8,80],[162,158,162],smooth=31)
        arm.add(wrist,[141,164,134],smooth=14)
        m.add(*arm.mesh(.92))
        hand=Clay(4.15/m.q**.74)
        hand.add(wrist,[124,141,123],wrist+[0,-69,36],[144,96,133],smooth=25)
        for j in range(4):
            x=(j-1.5)*69*s;z=98-7*(j-1.43)**2
            hand.line([wrist+[x,-60,z-32],wrist+[x,-124,z],wrist+[x,-175,z-9],wrist+[x,-176,z-58],wrist+[x,-151,z-91]],
                      [39,39,39,41,32],smooth=11)
        hand.line([wrist+[-111*s,-6,-27],wrist+[-139*s,-81,-51],wrist+[-96*s,-142,-28]],[58,51,42],smooth=17)
        p,t=hand.mesh(.84)
        p[:,1]=np.maximum(p[:,1]-11,0)
        m.add(p,t)
        for j in range(42):
            a=j*2.4
            d=np.array([sin(a),0,cos(a)])
            start=upper if j%2 else elbow
            end=elbow if j%2 else wrist
            p=start+d*(205 if j%2 else 158)
            q=.36*start+.64*end+d*(176 if j%2 else 152)
            m.tube([p,(q+p)*.5+d*25,q+d*18,q-[0,rng.uniform(65,111),0]],[15,34,28,2],n=12,k=14,fluting=ridges)
    f=Form(m.q)
    head=Clay(4.9/m.q**.85)
    head.add([0,12,0],[237,258,232],[0,173,-44],[179,136,181],smooth=48)
    # The muzzle projects forward under a flattened, heart-shaped nose.
    head.add([0,-129,161],[151,135,136],[0,-170,196],[134,99,121],smooth=29)
    head.add([0,-129,249],[141,72,99],smooth=14)
    head.add([0,-207,232],[118,62,81],smooth=9)
    head.add([0,-178,302],[121,8,44],smooth=3,cut=True)
    head.add([0,-29,221],[73,68,82],smooth=17)
    head.add([0,-101,342],[4,23,13],smooth=2,cut=True)
    for s in (-1,1):
        head.add([s*143,-42,125],[86,103,99],smooth=26)
        head.add([s*68,32,195],[76,47,44],smooth=10,cut=True)
        head.add([s*12,79,215],[42,36,44],[s*142,64,154],[54,43,47],smooth=22)
        head.add([s*61,-46,253],[53,48,54],smooth=17)
        head.add([s*39,-44,293],[23,19,27],[s*64,-68,308],[23,17,32],smooth=5,cut=True)
        head.add([s*84,-85,298],[6,10,8],[s*116,-158,280],[6,12,10],smooth=6,cut=True)

        eye(f,[s*76,28,167],s*.35,1.66,s*.083)
        f.oval([s*221,-23,31],[39,74,56],n=25)
        for j in range(14):
            x=(164+rng.uniform(0,57))*s
            y=158-j*14;z=111+(j%3)*23
            f.tube([(x*.81,y,z-47),(x,y-36,z),(x*1.13,y-82,z+10),(x*1.08,y-142,z+8),(x*.76,y-201,z+26)],
                [19,39,39,26,1],n=15,k=18,fluting=ridges,twist=.91)
    f.add(*head.mesh(.7))
    m.include(f,[0,1305,343],rotation(.044,-.14,-.038),1.14)

    # Shallow cuts in the direction in which the fur grows.
    for p,f in m.parts:
        x,y,z=p.T
        flow=.56*sin(y*.023+x*.013)+.41*sin(.034*y-.017*z)
        groove=sin(x*.133+z*.081+flow)*.66+sin(.066*x-z*.092+y*.023+2*flow)*.34
        mask=smooth((y-129)/219)*smooth((abs(x)-275)/144+(1229-y)/234)
        p+=normals(p,f)*(4.31*mask*groove)[:,None]

def elephant(m):
    c=Clay(11.7/m.q**.84)
    c.add([0,975,-193],[424,513,651],[0,1042,210],[392,458,494],smooth=114)
    for s in [-1,1]:
        c.add([252*s,938,-436],[191,377,298],[263*s,356,-466],[117,187,146],smooth=58)
        c.add([261*s,1030,281],[156,287,281],[265*s,439,326],[128,186,146],smooth=55)
        c.add([279*s,411,319],[135,236,153],[285*s,147,347],[133,134,141],smooth=19)
        c.add([271*s,361,-462],[117,139,147],[271*s,145,-467],[127,138,131],smooth=19)
        for z in [-467,347]:
            foot=Form(m.q)
            v,u=param(m.div(24,9),m.div(58,16),True)
            a=2*pi*u
            r=interp([141,152,149,141,135,126,111],v)
            y=222*v
            foot.surface(columns(r*sin(a),y,1.08*r*cos(a)),caps=True)
            for j in range(4):
                b=(j-1.5)*.687
                foot.oval((125*sin(b),57,137*cos(b)),(41,54,24),rotation(0,b),n=14)
            m.include(foot,[280*s,0,z])
    p,t=c.mesh()
    x,y,z=p.T
    folds=3.4*sin(y*.087+sin(z*.026)+.7*sin(x*.04))+1.86*sin(y*.039+sin(x*.031)*3)
    m.add(p+normals(p,t)*folds[:,None],t)
    c=Clay(6.53/m.q**.89)
    c.add([0,1249,561],[293,303,292],[0,1016,559],[238,235,258],smooth=36)
    c.add([0,1177,752],[152,199,146],[0,917,817],[116,138,122],smooth=35)
    for s in (-1,1):
        c.add([s*161,1070,728],[96,123,113],[149*s,911,791],[74,91,87],smooth=18)
        c.add([s*187,1255,786],[79,46,51],smooth=23)
        c.add([s*211,1193,799],[47,32,36],smooth=6,cut=True)
        eye(m,[s*204,1194,778],.78*s,1.7,.16*s)
        # Broad ear with a convex leading rim and a scalloped trailing edge.
        v,u=param(m.div(48,13),m.div(42,11),True)
        a=u*2*pi
        r=np.maximum(.001,sin(pi*v))**.661
        r*=1.+.036*sin(v*24)+.012*sin(77*v)
        x=(365+47*v+212*r*sin(a)+33*sin(v*4))*s
        z=546+51*r*cos(a)+98*cos(v*6+a*.01)-.422*(abs(x)-286)+14*sin(21*v+6*sin(a))
        m.surface(columns(x,759+692*v,z),flip=s<0,caps=True)
        # Carved ivory tapers to an upturned point.
        m.tube([(137*s,972,742),(166*s,877,826),(199*s,784,944),(223*s,750,1107),(246*s,786,1269),(243*s,916,1380)],
               [69,65,58,49,27,16,1],n=25,k=38)
    m.add(*c.mesh())
    # The trunk coils back on itself; local rings instead of a rigid cylinder.
    trunk=[(0,1177,759),(0,1003,818),(-12,871,884),(-39,719,923),(-69,574,947),
           (-81,423,970),(-44,297,1042),(41,267,1151),(119,323,1235),(136,413,1261),(102,464,1251)]
    m.tube(trunk,[123,117,102,88,78,69,65,59,57,50,58],k=185,n=39,fluting=lambda t,a:1.+.041*sin(t*271+.7*sin(a*3))+.024*sin(22*a+t*71))
    m.tube([(0,1191,-709),(21,1033,-837),(65,819,-885),(101,534,-869),(113,379,-900)],[31,23,17,16,12],n=12,k=24)
    for j in range(7):
        m.tube([(113,421,-902),(114+9*sin(j),321,-899+16*cos(j)),(96+j*9,207,-901+j*6)], [8,14,2],k=11,n=9)
    # The howdah is part of the statue. Turrets, open embrasures and the
    # crenellated parapet are separate solids, visible from the Upper Halls.
    castle(m)
def block(m,c,r):
    x,y,z=np.array(r)*.5
    v=np.array([[-x,-y,z],[x,-y,z],[x,y,z],[-x,y,z],[-x,-y,-z],[x,-y,-z],[x,y,-z],[-x,y,-z]])+c
    for i in [[0,1,2,3],[5,4,7,6],[1,5,6,2],[4,0,3,7],[3,2,6,7],[1,0,4,5]]:
        m.add(v[i],[[0,1,2],[0,2,3]])
def castle(m):
    # Saddlecloth falling down the elephant's flanks.
    v,u=param(m.div(54,10),m.div(53,12))
    a=(2*u-1)*2.07
    r=449+9*sin(35*v)+8*gauss(abs(a)-1.91,.033)
    p=columns(r*sin(a),1003+(r+72)*cos(a),-474+v*648)
    m.surface(p,False,True)
    m.surface(p*[.96,.99,1],False)
    for j in (0,-1):
        m.tube(p[:,j],14,n=9,k=36)
        for q in range(14):
            a=p[int((len(p)-1)*q/13),j]
            m.tube([a,a-[0,71,0]],[10,5,19,12],n=9,k=9)
    for y,w,h,d in [(1513,506,99,637),(1568,544,32,686),(1817,521,29,665)]:
        block(m,[0,y,-145],[w,h,d])
    for s in (-1,1):
        for t in (-1,1):
            x,z=s*216,t*281-145
            for y0,y1,r in [(1552,1869,77),(1557,1612,90),(1851,1899,96)]:
                m.tube([(x,y0,z),(x,y1,z)],r,k=5,n=25)
            for j in range(9):
                a=j*2*pi/9
                block(m,[x+74*cos(a),1917,z+74*sin(a)],[31,51,29])
        for j in range(4):
            block(m,[(j-1.5)*92,1693,-145+s*275],[57,237,59])
            block(m,[s*216,1693,-145+(j-1.5)*125],[64,231,69])
        for j in range(6):
            block(m,[(j-2.5)*61,1853,-145+s*276],[27,53,42])
            block(m,[s*217,1853,-145+(j-2.5)*85],[39,53,44])

def pinna(f,c,s,h,w,tilt=0):
    # Rolled rim over a concave ear. Rear face convex, tip carried forward.
    v,u=param(f.div(38,9),f.div(47,13),True)
    r=interp([.69,1.,.92,.69,.42,.015],v)**.73
    x=sin(2*pi*u);z=cos(2*pi*u)
    depth=r*(.44*z-.76*np.maximum(z,0)**2*sin(pi*v)**.48)
    q=columns(w*(r*x+s*v*.17),h*v,w*(depth+v**3*.33-v*.29))
    R=rotation(-.23,s*.56,-s*tilt)
    f.surface(q@R.T+c,caps=True)
    for a in (-.92,.92):
        p=columns(w*(a*r+s*v*.17),h*v,w*(.18*r+v**3*.33-v*.29)).reshape(-1,3)
        f.tube(p@R.T+c,w*np.array([.05,.105,.061,.031,.008]),k=24,n=12)

def plume(m,pts,width,density=27):
    # A stem of stone carries the parallel tapered curls of the brush.
    m.tube(pts,width,k=86,n=54,twist=1.,fluting=lambda t,a:.95+.035*sin(13*a+t*14)+.028*sin(17*a-t*18))
    rng=np.random.default_rng(811)
    frame=np.linspace(0.,1.,130)
    q=path(pts,frame);t=unit(np.gradient(q,axis=0))
    x=np.zeros_like(q);x[0]=unit(np.cross(t[0],[1,1,0]))
    for i in range(1,len(x)):x[i]=unit(x[i-1]-t[i]*np.dot(x[i-1],t[i]))
    y=np.cross(t,x)
    for j in range(density):
        off=rng.uniform(0,2*pi)
        a=j*2.399
        for row in range(4):
            i=row*26+rng.integers(0,17)
            end=min(129,i+rng.integers(32,49))
            sl=slice(i,end)
            u=np.linspace(0.,1.,end-i)
            theta=(a+.51*frame[sl]+.09*sin(u*4+off))[:,None]
            d=cos(theta)*x[sl]+sin(theta)*y[sl]
            w=interp(width,frame[sl])
            p=q[sl]+(w*(.83+.12*u+.13*u**3))[:,None]*d
            m.tube(p,w*np.sin(pi*(.004+u*.994))**.75*.104,n=8,k=14)
def fox(m):
    body=Clay(9/m.q**.82)
    body.add([0,376,-225],[339,339,367],[0,927,82],[269,289,276],smooth=92)
    body.add([0,990,107],[288,353,305],[0,1416,166],[243,262,229],smooth=71)
    body.add([0,221,-235],[312,211,347],smooth=39)
    for s in (-1,1):
        body.add([s*214,331,-261],[172,284,298],[s*313,379,3],[114,177,181],smooth=38)
        body.add([s*306,125,-71],[112,115,169],[s*322,82,132],[92,73,169],smooth=31)
        body.add([s*156,902,55],[137,234,142],[s*139,632,69],[92,132,93],smooth=56)
        body.line([[s*142,663,90],[s*127,409,199],[s*129,129,253]], [93,62,57],smooth=20)
        body.add([s*129,143,251],62,[s*128,75,290],[84,71,92],smooth=12)
        for j in range(4):
            body.add([s*130+(j-1.5)*40,52,348+16*sin(j)],[26,51,65],smooth=6)
            body.add([s*313+(j-1.5)*42,48,248+9*sin(j)],[26,48,53],smooth=8)
    m.add(*body.mesh())
    plume(m,[[0,228,-461],[-342,201,-544],[-525,182,-223],[-519,183,246],[-304,159,492],[84,133,592],[412,105,518],[555,107,373]],[101,163,174,182,152,112,66,.5])
    f=Form(m.q)
    h=Clay(4.35/m.q**.83)
    h.add([0,0,0],[266,237,258])
    h.add([0,38,66],[216,186,221],[0,-64,436],[68,55,69],smooth=34)
    h.add([0,-102,55],[172,138,193],[0,-154,393],[68,42,75],smooth=24)
    h.add([0,-69,310],[114,83,102],[0,-96,428],[81,56,52],smooth=11)
    for s in (-1,1):
        h.add([s*186,-51,29],[103,136,161],smooth=37)
        h.add([s*109,95,209],[63,41,41],[s*205,93,126],[56,42,52],smooth=19)
        h.add([s*154,36,204],[56,36,38],smooth=8,cut=True)
        h.line([[s*194,-74,162],[s*103,-123,316],[s*53,-140,446],[0,-145,493]],[19,10,8,15],smooth=5,cut=True)
    m0=Clay(2.6/m.q**.68)
    m0.add([0,-65,481],[63,39,39])
    m0.add([0,-94,486],[39,32,29],smooth=6)
    for s in (-1,1):
        m0.add([s*44,-63,503],[18,13,17],smooth=3,cut=True)
    f.add(*m0.mesh());f.add(*h.mesh())
    rng=np.random.default_rng(81)
    for s in (-1,1):
        eye(f,[s*156,36,194],s*.642,2.48,s*.224)
        pinna(f,[s*167,109,-74],s,348,132,.22 if s>0 else .41)
        for j in range(27):
            a=j*2.399
            d=np.array([s*cos(a)*67,sin(a)*94,cos(a)*96])
            p=d+[s*193,-36,62]
            w=rng.uniform(21,38)
            f.tube([p,p+[s*52,3,-35],p+[s*94,-24,-89],p+[s*rng.uniform(120,158),-83,-151]],w*np.array([1.1,1.4,.92,.003]),n=11,k=12)
    m.include(f,[0,1457,231],rotation(.24,.163,.049))
    # Falling ruff, interlocking locks.
    for j in range(73):
        a=j*2.399
        y=rng.uniform(1062,1400)
        d=np.array([sin(a),0,cos(a)]);lat=np.array([cos(a),0,-sin(a)])
        p=np.array([0,y,123])+d*(219+16*sin(6*a))
        w=rng.uniform(34,68)
        m.tube([p,p+d*52+[0,-57,0],p+d*76+lat*24+[0,-137,0],p+d*101+lat*18+[0,-rng.uniform(197,256),-18]],w*np.array([.72,1.,.74,.01]),n=12,k=16)

def squirrel(m):
    body=Clay(8.1/m.q**.82)
    body.add([0,458,-203],[367,446,374],[0,892,42],[246,299,229],smooth=72)
    body.add([0,815,42],[261,416,263],[0,1194,69],[183,198,182],smooth=54)
    for s in (-1,1):
        body.add([s*286,370,55],[163,251,222],[s*263,471,-146],[161,281,240],smooth=36)
        body.add([s*271,112,-133],[102,104,116],[s*306,68,286],[101,61,136],smooth=24)
        for j in range(4):
            x=s*301+(j-1.5)*44
            z=434+33*sin(j)
            body.add([x,71,283],38,[x+(j-1.5)*9,38,z],[22,36,56],smooth=8)
        body.line([[s*142,974,63],[s*228,813,142],[s*156,887,356]],[98,74,57],smooth=21)
        body.add([s*151,882,364],[54,65,68],[s*104,936,433],[47,68,53],smooth=18)
        for j in range(4):
            p=np.array([s*117,893+j*27,412])
            v=p+[s*(-54+6*sin(j)),27,83-j*4]
            body.add(p,21,v,14,smooth=5)
            m.tube([v-[0,0,9],v+[0,9,11],v+[-s*8,12,24]],[15,9,.5],n=9,k=9)
    m.add(*body.mesh())
    m.oval([0,946,391],[109,153,105],rotation(.23),n=30)
    m.oval([0,1012,407],[123,86,116],rotation(.23),n=28)
    m.tube([[0,1064,442],[-24,1139,451],[-56,1138,459]],[21,14,4],n=14)
    f=Form(m.q)
    head=Clay(5.5/m.q**.83)
    head.add([0,0,0],[259,269,248],[0,-57,187],[192,184,212],smooth=36)
    head.add([0,-59,201],[141,136,133],[0,-103,366],[80,74,72],smooth=14)
    for s in (-1,1):
        head.add([s*168,-97,106],[102,127,151],smooth=42)
        head.add([s*61,-129,335],[73,67,82],smooth=26)
        head.add([s*193,46,182],[69,66,68],smooth=8,cut=True)
        eye(f,[s*198,42,185],s*1.01,4.22,s*.24)
        f.oval([s*206,42,191],[62,52,62],n=29)
        pinna(f,[s*151,142,-79],s,286,94,.141)
        for j in range(9):
            c=np.array([s*(185+6*j),338,-159])
            f.tube([c,c+[s*16,66,-10],c+[s*(28+j*4),125+33*sin(j*.3),-43]],[11,8,.5],n=9,k=11)
    f.add(*head.mesh())
    f.oval([0,-83,418],[56,38,32],n=25)
    m.include(f,[0,1359,134],rotation(-.25,-.114,.127))
    plume(m,[[0,215,-364],[48,322,-633],[96,665,-792],[97,1145,-754],[-44,1547,-673],[-192,1668,-543],[-414,1616,-407],[-515,1442,-291],[-466,1258,-137]], [114,211,283,305,301,266,204,141,3],33)
