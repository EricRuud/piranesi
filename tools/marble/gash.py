"""The group above the lake. Local Y points up, +Z out of the north wall."""
from threshold import anatomy,arm,portrait,Form,rotation,np,cos,sin
from animals import horse_leg
from clay import Clay
from portrait import ridges

def trampled(m):
    # Bend the back across the lip. The hips disappear into a knotted
    # mantle where it is pinned to the masonry by the near hoof.
    body=Form(m.q)
    anatomy(body,'man')
    p,f=body.merge()
    p[:,1]-=992
    m.add(p@rotation(-1.76,np.pi).T,f)
    h=portrait('giant',m.q)
    m.include(h,[0,-114,657],rotation(-1.01,-2.19,.27),1.31)
    for s in (-1,1):
        arm(m,[s*218,-97,522],[s*342,-209,827],[s*175,-478,1126],
            [-s*.44,-.04,1],[0,1,.16],s,.94 if s>0 else .83,True)
        # A knee twists upward, leaving a sweep of pleats across the hip.
        m.tube([[s*104,18,14],[s*152,101,-214],[s*237,191,-386],[s*271,181,-452],
                [s*257,24,-591],[s*221,-121,-815]],[115,114,73,84,77,44],k=47,n=32)
    for j in range(17):
        t=j/16
        m.tube([[-234,53,-275+281*t],[-195,177,-271+295*t],[12,172,-143+305*t],
                [179,184,-261+366*t],[247,7,-251+304*t],[289,-239,-194+193*t],
                [233,-302,-364+155*t]],[11,26,22+6*cos(j*1.8),19,33,24,4],k=54,n=15,fluting=ridges)

def centaur(m):
    # Join the human obliques directly to the equine shoulder.
    c=Clay(8.2/m.q**.83)
    c.add([0,1016,-493],[258,282,316],[0,998,176],[236,293,264],smooth=51)
    c.add([0,954,-107],[249,271,394],smooth=36)
    c.add([0,1034,236],[211,241,209],[0,1232,289],[168,191,155],smooth=38)
    for s in (-1,1):
        c.add([132*s,1017,247],[109,159,113],[73*s,1214,99],[98,134,86],smooth=24)
        c.add([131*s,986,-532],[141,242,218],smooth=28)
        horse_leg(m,s,True,s>0)
        horse_leg(m,s,False,False)
    m.add(*c.mesh())
    torso=Form(m.q)
    anatomy(torso,'man')
    torso.include(portrait('giant',m.q),[3,1661,7],rotation(.48,-.32,-.22),1.22)
    arm(torso,[-219,1513,12],[-432,1326,214],[-445,1121,431],[-.21,-.58,.75],[1,.15,.12],-1,.63,True)
    arm(torso,[214,1519,21],[475,1723,48],[329,1972,-48],[-.76,.55,-.33],[-.45,-.47,1],1,1.83,True)
    R=rotation(.26,-.28,.12)
    m.include(torso,np.array([0,1191,252])-R@[0,975,0],R)
    for j in range(19):
        a=j*2.4
        x=48*sin(a);z=42*cos(a)
        m.tube([(x,1191,-702+z),(x,1156,-809+z),(x+86,1018,-871+z),
                (x+274,976,-914+z),(x+346,884,-844+z),(x+351,717+86*cos(j),-737+z)],
               [19,33,34,38,29,1.3],n=14,k=31,fluting=ridges,twist=1.68)
