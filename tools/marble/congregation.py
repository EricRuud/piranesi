"""Statue groups that share the light through the one eastern door."""
from body import *
from clay import Clay
from animals import eye

def base(m,style,angles,cloak=False,young=False):
    # Dress each figure in a chiton. Shorter shoulder-to-crown proportions
    # for the smaller children in the groups below.
    figure=Form(m.q)
    lower=Form(m.q)
    skirt(lower,style)
    shoes(lower)
    figure.include(lower,R=rotation(0,angles[1]*.46),scale=[1.09 if cloak else .933,1,1])
    bodice=Form(m.q)
    torso(bodice,style)
    if style in ('faun','sage','angel','gardener'):
        p,f=bodice.merge()
        p[:,2]-=np.maximum(0.,p[:,2]-114)*.36*gauss(p[:,1]-1465,89)
        p[:,0]*=1+.069*gauss(p[:,1]-1492,156)
        figure.add(p,f)
    else:figure.include(bodice)
    if cloak:mantle(figure,style)
    p,f=figure.merge()
    turn={'sage':-.34,'angel':.21,'hive':-.19,'dish':-.33,'gardener':.09}.get(style,.28)
    a=turn*smooth((1306-p[:,1])/327)
    p[:,0],p[:,2]=p[:,0]*cos(a)-p[:,2]*sin(a),p[:,2]*cos(a)+p[:,0]*sin(a)
    m.add(p,f)
    R=rotation(*angles)
    m.include(portrait(style,m.q),[0,1696,0],R,1.59 if young else 1.14)
    return R

def repose(m,side=1):
    s=side
    arm(m,[s*209,1540,2],[s*302,1231,21],[s*315,934,112],[.14*s,-1,.35],[-s,.04,-.07],s,.91)

def wonder(m):
    base(m,'faun',[-.289,.126,-.08])
    # One hand raised to the collar, the other held in astonishment.
    arm(m,[207,1541,0],[337,1271,109],[473,1434,332],[.26,.73,.76],[-.88,.625,-.19],1,.36)
    arm(m,[-211,1545,0],[-301,1261,77],[-134,1478,203],[.851,.61,-.17],[.21,-.29,-1],-1,.187)

def companions(m):
    left=Form(m.q);right=Form(m.q)
    base(left,'gardener',[-.271,.209,-.17],True)
    base(right,'hive',[-.114,-.155,.092])
    arm(left,[206,1551,-2],[482,1567,-188],[761,1531,-56],[-.21,-.14,1],[-.98,-.16,-.07],1,.89,True)
    arm(left,[-207,1541,0],[-364,1275,107],[-571,1352,322],[-.61,.68,.35],[1,.42,-.3],-1,.51)
    arm(right,[-199,1544,19],[-333,1308,159],[-470,1149,376],[-.19,-.56,.86],[.769,.62,-.22],-1,.61)
    arm(right,[204,1541,1],[335,1274,122],[280,1492,92],[.29,.92,-.37],[.8,-.11,.42],1,.63)
    m.include(left,[-277,0,0])
    m.include(right,[291,0,41],scale=.976)

def shoulder(m):
    front=Form(m.q);back=Form(m.q)
    base(front,'dish',[-.073,.194,.124])
    base(back,'angel',[-.202,-.247,-.14],True)
    repose(front)
    arm(front,[-206,1544,0],[-286,1244,102],[-86,1217,315],[.93,.36,-.144],[-.18,.64,-.92],-1,.83)
    repose(back,-1)
    arm(back,[206,1546,0],[293,1533,287],[349,1576,562],[.39,-.34,1],[0,-1,0],1,.97)
    m.include(back,[-257,0,-293],scale=1.036)
    m.include(front,[254,0,241])

def spaniel(m):
    body=Clay(5.65/m.q**.79)
    body.add([0,527,0],[164,242,182],[0,967,194],[154,178,162],smooth=41)
    body.add([0,1041,209],[157,168,141],[0,1213,237],[112,131,106],smooth=26)
    for s in (-1,1):
        body.add([s*102,474,41],[96,137,134],[s*113,369,126],88,smooth=31)
        body.line([[s*111,387,128],[s*125,192,-2],[s*126,57,51]],[79,39,38],smooth=13)
        body.add([s*126,51,41],[51,48,61],[s*126,44,141],[59,41,59],smooth=8)
        body.line([[s*112,965,168],[s*157,1071,344],[s*147,1296,461],[s*147,1389,477]],[69,48,33,41],smooth=22)
        for j in range(-1,2):
            body.add([s*124+j*32,29,182],[19,27,36],smooth=5)
            body.add([s*145+j*27,1412,489],[17,32,19],smooth=5)
    m.add(*body.mesh())
    head=Form(m.q)
    h=Clay(3.54/m.q**.72)
    h.add([0,0,0],[146,148,146])
    h.add([0,-32,91],[102,82,116],[0,-58,197],[64,54,62],smooth=18)
    h.add([0,-88,71],[91,57,73],[0,-109,171],[48,29,72],smooth=12)
    for s in (-1,1):
        h.add([s*74,14,113],[38,29,23],cut=True,smooth=4)
        eye(head,[s*74,11,109],s*.68,1.41)
        h.add([s*61,-93,141],8,[s*36,-101,259],6,cut=True,smooth=4)
        head.tube([[s*102,62,-17],[s*153,19,-42],[s*175,-81,-63],[s*134,-173,-95]],[47,76,61,6],n=34,k=28,depth=[42,53,34,5],fluting=lambda t,a:1.+.11*sin(a*9+5*t))
    head.add(*h.mesh())
    head.oval([0,-39,241],[47,29,26],n=24)
    m.include(head,[0,1249,261],rotation(-.521,.28,.11))
    m.tube([[0,484,-91],[83,383,-239],[112,324,-407],[72,414,-559],[-52,481,-567]],[53,47,44,28,.6],n=22,k=31,fluting=lambda t,a:1.+.093*sin(a*9+t*8))

def family(m):
    father=Form(m.q)
    base(father,'sage',[-.139,-.22,.017],True)
    arm(father,[213,1547,0],[324,1247,66],[346,938,129],[.38,-1,.11],[-1,-.03,.06],1,1.16,True)
    arm(father,[-211,1544,0],[-352,1281,137],[-406,1522,302],[.2,.53,.92],[1,-.1,-.15],-1,.664,True)
    child=Form(m.q)
    base(child,'faun',[-.386,-.288,.023],young=True)
    arm(child,[-205,1546,-4],[-483,1378,28],[-727,1513,167],[-.31,.56,.873],[0,1,-.23],-1,.71)
    arm(child,[211,1546,0],[326,1268,94],[128,1276,302],[-1,.26,-.09],[0,.21,-1],1,.75)
    m.include(father,[-126,0,0])
    m.include(child,[691,0,21],scale=[.611,.572,.636])
    dog=Form(m.q);spaniel(dog)
    m.include(dog,[-332,0,695],rotation(0,2.923))

def ship(m):
    # An old man considering a model boat, curved hull set across both palms.
    base(m,'sage',[.283,.142,-.05],True)
    for s in (-1,1):
        arm(m,[s*209,1547,0],[s*322,1232,51],[s*262,1239,345],[-s*.31,.094,1],[s*.16,1,-.03],s,.96,True)
    m.include(vessel(m),[0,1254,445],rotation(.036,-.085,.018))

def vessel(m):
    boat=Form(m.q)
    v,u=param(m.div(77,16),m.div(92,21),True)
    a=2*pi*u
    x,y=profile([[0,297,0],[.16,357,8],[.59,416,77],[.8,421,115],[.94,433,132],[1,437,141]],v,True)
    w=sin(a)
    depth=(31+70*sin(v*2.12)+3*sin(v*13*pi))*(1.-.49*w*w)
    hull=columns(w*x,y+55*w**4,depth*cos(a))
    boat.surface(hull,caps=True)
    for k in [int(.35*(len(hull)-1)),int(.78*(len(hull)-1)),-1]:
        boat.tube(np.vstack([hull[k],hull[k,0]]),6.1,n=10,k=98)
    boat.tube([[-296,0,0],[-357,23,0],[-415,101,0],[-438,212,0],[-459,231,0],[-482,206,0],[-468,188,0]],
              [13,11,13,11,8,7,3],n=14,k=36)
    boat.tube([[326,7,0],[389,62,0],[428,134,0],[445,194,0],[502,229,0],[557,255,0]],[14,12,14,13,7,4],n=12,k=23)
    for j in range(11):
        x=(j-5)*61
        for s in (-1,1):
            boat.oval([x,97+47*(x/406)**4,s*(104-74*(x/410)**2)],[10.8,11.3,7],n=14)
    for j,(x,h,w) in enumerate([(-257,282,86),(-44,377,131),(192,327,91)]):
        boat.tube([[x,71,0],[x-23,139+h,0]],[9,5],n=14)
        for s in (-1,1):
            boat.tube([[x+s*115,161,13],[x-25,127+h,0]],2.61,n=7)
        for k in range(2):
            v,u=param(m.div(21,5),m.div(36,8))
            y=159+(h-39)*(k+v)/2
            X=x-21*(k+v)/2+(u-.5)*2*w*(1.-.242*(k+v))
            Z=13+39*sin(v*pi)*sin(u*pi)-22*(u-.5)+3.8*sin(17*pi*u+v)
            sail=columns(X,y+sin(u*pi)*(v*16-12),Z)
            boat.surface(sail,False)
            boat.surface(sail-[0,0,5],False,True)
            for t in (0,-1):
                boat.tube(sail[t],4,n=8,k=32)
                boat.tube(sail[:,t],2.8,n=7,k=17)
        boat.tube([[x-23,139+h,0],[x-64,137+h,21],[x-102,132+h,9],[x-132,116+h,13]],[11,9,7,.4],n=12,k=21)
    return boat

def cymbals(m):
    base(m,'faun',[-.109,.36,-.19],young=True)
    for s in (-1,1):
        y=1466+121*s;z=451-17*s
        arm(m,[s*205,1544,0],[s*445,1394+104*s,198],[s*403,y-31,z-103],[-s*.44,.33,.98],[-s,.26,-.28],s,2.23)
        cym=Form(m.q)
        v,u=param(m.div(45,14),m.div(102,24),True)
        r,z0=profile([[0,1,89],[.09,54,74],[.22,85,36],[.43,256,8],[.48,267,13],[.5,274,8],
                      [.59,249,-5],[.79,88,23],[.9,47,62],[1,1,71]],v,True)
        a=2*pi*u
        z0=z0+1.87*cos(r*.183)
        cym.surface(columns(r*sin(a),r*cos(a),z0),flip=True,caps=True)
        for radius,depth in [(104,34),(184,18),(239,11),(253,11)]:
            a=np.linspace(0,pi*2,86)
            cym.tube(columns(radius*sin(a),radius*cos(a),depth),2.7,n=8,k=97)
        cym.tube([[0,-41,55],[0,-53,119],[0,6,155],[0,63,118],[0,47,58]],12,n=14,k=21)
        m.include(cym,[s*213,y,z],rotation(-.123,s*1.561,.248))
    # Twist through the hips and knees in the moment before the strike.
    p,f=m.merge()
    m.parts=[]
    t=smooth((p[:,1]-401)/1149)
    a=.26*t
    p[:,0],p[:,2]=p[:,0]*cos(a)+p[:,2]*sin(a)-79*t,p[:,2]*cos(a)-p[:,0]*sin(a)
    p[:,1]+=p[:,0]*.136*t
    m.add(p,f)
