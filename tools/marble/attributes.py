"""The reader, the chess king, the gardener and the trumpet angel."""
from body import *

def book(m):
    # Open codex. The boards turn about a common spine; each leaf has
    # its own small camber at the binding and a fine edge in the fore-cut.
    page=Form(m.q)
    for s in (-1,1):
        b=Form(m.q)
        for i in range(7):
            v,u=param(m.div(8,3),m.div(27,7))
            f=i/7
            x=u*(267-8*f)+5
            z=(v-.5)*(389-13*f)
            y=u*79+45*f+19*sin(u*pi)*f+4*sin(v*pi)*f
            p=columns(x,y,z)
            b.surface(p,False,True)
            b.surface(p-[0,10,0],False)
            for j in [0,-1]:
                b.surface(np.stack([p[j]-[0,10,0],p[j]]),False,j==0)
                b.tube(p[j],3.8 if i else 7.6,n=7,k=21)
                b.tube(p[:,j],3.7 if i else 7.6,n=7,k=11)
        page.include(b,scale=[s,1,1])
    page.tube([(0,9,-193),(0,10,193)],24,n=18,k=13)
    for j in range(5):
        a=np.linspace(0,pi*2,28)
        page.tube(columns(sin(a)*24,9+cos(a)*24,j*82-161),4,n=7,k=23)
    m.include(page,[0,1283,433],rotation(-.44,-.03,.042))
def king(m,R,action=None):
    diadem=Form(m.q)
    v,u=param(m.div(25,9),m.div(163,38),True)
    a=u*pi*2
    y=187+v*46+42*np.maximum(cos(a*12),0)**2*v**2
    r=94+8*v+7*gauss(v-.17,.089)
    p=columns(r*sin(a),y,r*cos(a)-5)
    diadem.surface(p)
    inner=p*[.903,1,.903]
    diadem.surface(inner,flip=True)
    diadem.surface(np.stack([p[-1],inner[-1]]))
    for j in range(12):
        a=pi*j/6
        diadem.oval([102*sin(a),271,102*cos(a)-5],[8,10,8],n=15)
        diadem.oval([102*sin(a),214,102*cos(a)-5],[9,11,9],n=13)
    m.include(diadem,[0,1697,-3],R,1.14)
    if action=='player':
        # The king has just taken his fingers off a knight.
        arm(m,[-213,1541,0],[-275,1326,241],[-127,1248,538],[.11,-.49,.866],[.08,-.91,-.44],-1,1.33,True)
        # A rolled cuff ends the sleeve at the wrist.
        axis=unit(np.array([148,-78,297]))
        side=unit(np.cross(axis,[0,1,0]))
        up=np.cross(side,axis)
        a=np.linspace(0,2*pi,43)
        for j,r in [(-32,7),(-19,9),(-6,6)]:
            line=np.array([-127,1248,538])+j*axis+(42-j*.1)*(cos(a)[:,None]*side+sin(a)[:,None]*up)
            m.tube(line,r,n=10,k=39)
        arm(m,[211,1533,5],[379,1292,-149],[284,1041,12],[-.46,-.81,.16],[-1,.12,.07],1,.93,True)
    elif action=='rival':
        # His opponent is still considering the reply.
        arm(m,[211,1533,5],[276,1294,223],[116,1567,274],[-.6,.73,-.33],[-.344,-.39,-.76],1,1.57,True)
        arm(m,[-213,1541,0],[-292,1246,157],[-26,1191,271],[.91,.21,-.064],[-.31,.8,-.47],-1,.8,True)
    else:
        # Globe with intersecting meridians and a ring to represent sovereignty.
        m.oval((251,1311,381),(136,136,136),n=48)
        a=np.linspace(0,pi*2,66)
        for j in range(3):
            m.tube(columns(251+136*sin(a)*cos(pi*j/3),1311+136*cos(a),381+136*sin(a)*sin(pi*j/3)),5,n=9,k=51)
        m.tube(columns(251+136*sin(a),1311,381+136*cos(a)),7,n=9,k=60)
        m.tube(columns(251+31*cos(a),1478+31*sin(a),381),6.4,n=10,k=35)
        arm(m,[211,1533,5],[327,1234,62],[254,1149,307],[-.08,.016,1],[0,1,0],1,.97,True)
        arm(m,[-213,1541,0],[-374,1398,221],[-373,1539,518],[.45,.62,.84],[.2,-1,.32],-1,1.19,True)
    # Clasp and a chain of lozenges on the ceremonial robe.
    t=np.linspace(-1,1,53)
    m.tube(columns(t*189,1393+178*t*t,210-128*t*t),7,n=11,k=43)
    for j in np.arange(-10,11)/10:
        m.oval((j*189,1393+178*j*j,211-128*j*j),(13,16,10),rotation(0,j*.7,j*1.17),n=10)
    m.oval((0,1356,211),(33,43,16),n=23)
def gardener(m,R):
    from threshold import leaf
    arm(m,[205,1543,-4],[351,1254,17],[404,1317,319],[.62,.83,.45],[-1,.39,-.25],1,1.99,True)
    arm(m,[-213,1541,0],[-349,1255,61],[-153,1267,322],[1,.061,.29],[-.07,1,.13],-1,.56,True)
    # A flowering vine, supported by a curved stake.
    m.tube([(421,4,329),(388,578,339),(426,1050,321),(426,1386,349),(467,1620,337),(459,1796,345)],
           [19,17,21,16,13,5],n=18,k=41,fluting=lambda t,a:1+.073*sin(a*7+t*4))
    t=np.linspace(0,1,91);a=t*11*pi
    x=423+36*sin(a);z=350+34*cos(a)
    m.tube(columns(x,422+1353*t,z),[8,6,7,4,2],n=9,k=101)
    rng=np.random.default_rng(789)
    for i in range(3,90,3):
        r=1+rng.uniform(-.34,.31)
        leaf(m,[x[i],422+t[i]*1353,z[i]],rotation(-1.01,a[i],rng.uniform(-1.,1.)),r)
    # Wreath cradled in the left hand.
    for j in range(4):
        a=np.linspace(0,pi*1.999,47)
        r=174+7*sin(a*3+j*pi*.5)
        m.tube(columns(-51+r*sin(a),1446+r*cos(a)*.91,379+12*cos(a*3+j*pi*.5)),9,n=11,k=62)
    for j in range(33):
        a=2*pi*j/33
        x=-51+174*sin(a);y=1446+158*cos(a)
        leaf(m,[x,y,389],rotation(-.55,-.23,1.81-a),.78)
        if j%3==0:
            for i in range(6):
                t=i*pi/3
                m.oval((x+16*cos(t),y+16*sin(t),419),(15,9,11),rotation(0,0,t),n=11)
            m.oval((x,y,428),(9,10,7),n=11)
def trumpet(m,R):
    horn=Form(m.q)
    v,u=param(m.div(77,17),m.div(62,16),True)
    radius,z=profile([[0,2,0],[.024,18,4],[.056,19,15],[.088,11,26],
                     [.34,12,512],[.51,29,702],[.614,72,856],[.688,146,943],
                     [.704,157,946],[.72,151,959],[.747,139,954],
                     [.814,62,861],[.94,19,720],[1,6,652]],v,True)
    a=2*pi*u
    horn.surface(columns(sin(a)*radius,cos(a)*radius,z),flip=True,caps=True)
    a=np.linspace(0,pi*2,52)
    for j,r in [(45,15),(362,16),(412,17),(637,27),(721,36),(898,99)]:
        horn.tube(columns(sin(a)*r,cos(a)*r,j),5.5,n=9,k=42)
    base=R@np.array([0,37,104])*1.14+np.array([0,1697,-3])
    m.include(horn,base,rotation(-.286,.19,.023))
    # Raised wrist beneath the mouthpiece.
    arm(m,[211,1542,-8],[412,1502,236],[182,1779,456],[-.79,.24,.47],[-.31,.83,-.09],1,1.77)
    arm(m,[-212,1541,5],[-389,1358,156],[-612,1514,246],[-.81,.47,.38],[.42,.93,.3],-1,.68)

def attributes(m,name,R):
    if name=='sage':
        for s in [-1,1]:
            arm(m,[206*s,1544,-3],[311*s,1238,43],[232*s,1251,359],[-.71*s,.39,.87],[.23*s,1,-.44],s,.68,True)
        book(m)
    if name=='king':king(m,R)
    if name=='gardener':gardener(m,R)
    if name=='trumpet':trumpet(m,R)
