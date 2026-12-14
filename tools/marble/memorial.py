"""Small memorial groups. Millimetres in the studio, metres in the gallery.
Here the empty space between ribs, hands and beads is as important as the stone.
"""
from clay import Clay
from form import *
from functools import lru_cache

@lru_cache(None)
def skull(q):
    clay=Clay(1.21 if q>.5 else 2.51)
    # The rounded case, paired cheek arches, palate and mandible.
    clay.add([0,27,-16],[71,71,91])
    clay.add([0,35,27],[64,57,59],smooth=17)
    clay.add([0,-27,48],[39,28,37],smooth=8)
    clay.add([0,-5,77],[11,26,13],smooth=6)
    for s in [-1,1]:
        clay.line([[s*16,19,73],[s*36,22,69],[s*55,14,57]],[12,11,9],smooth=4)
        clay.line([[s*26,-18,68],[s*53,-14,60],[s*61,-14,26]],[16,11,7],smooth=6)
        clay.line([[s*52,-14,8],[s*49,-68,19],[s*24,-83,65],[0,-86,70]],[8,10,10,11],smooth=3)
        clay.add([s*24,-74,59],[11,16,13],smooth=4)
        clay.add([s*31,2,70],[20,18,25],[s*30,0,56],[15,15,7],cut=True,smooth=2.4)
        clay.add([s*5,-26,83],[7,8,18],[0,-11,85],[3,6,9],cut=True,smooth=2)
    head=Form(q)
    head.add(*clay.mesh())
    for s in [-1,1]:
        for j in range(7):
            a=(j+.5)*.227
            for i in range(2):
                head.oval([s*30*sin(a),-57-11*i,47+(34-2*i)*cos(a)],[4.7,7,4.8],rotation(0,s*a),n=11)
    return head

def long(g,a,b,r,curve=(0,0,0),ell=1):
    # Slightly bowed shafts, narrowing through the middle before the joint.
    a=np.array(a);b=np.array(b)
    g.tube([a,a*.51+b*.49+curve,b],np.array([1.25,1.8,1.12,.91,.86,.95,1.13,1.64,1.61])*r,
            n=14,k=17,fluting=lambda t,a:1+.06*cos(a*3+2*t))
    for e in [a,b]:
        g.oval(e,[r*1.52*ell,r*1.46,r*1.51],n=10)

def chest(q,worn):
    trunk=Form(q)
    # Curved spinal column followed by the successive, downward sweeping ribs.
    for j in range(24):
        t=j/23
        y=21+t*526
        z=-58+24*cos(t*5.9)
        r=20-10*t
        trunk.oval([0,y,z],[1.19*r,12,r],n=14)
        if not worn:trunk.tube([[0,y,z],[0,y-6,z-1.92*r]],[r*.61,4],n=7,k=4)
    for s in [-1,1]:
        for i in range(12):
            if worn and i%3==0:continue
            t=i/11
            y=183+294*t
            z=-58+24*cos((y-21)/526*5.9)
            w=140*(.735+.31*sin(t*pi)-.29*t**5)
            d=(.98+.17*sin(t*pi)-.28*t**5)
            a=np.linspace(0,pi*(.973-.55*max(0,1-i*.27)),10)
            points=columns(s*(10+w*sin(a)),y-53*sin(a*.71)**2,z+d*(101-105*cos(a)))
            trunk.tube(points,[8,6,5,4.6],depth=[9,8,6,4.5],n=9,k=20)
        trunk.tube([[s*5,434,94],[s*75,448,51],[s*121,463,53],[s*175,454,27]],[11,8,9,13],n=11)
        # Thin flared blades at the back of the shoulders.
        trunk.oval([s*106,395,-62],[47,76,8],rotation(.12,-s*.51,-s*.41),n=16)
    trunk.tube([[0,448,87],[0,348,117],[0,240,127]],[20,17,6],depth=[9,9,4],side=[0,0,1],n=10)
    return trunk

def pelvis(g):
    for s in [-1,1]:
        g.oval([s*88,40,-26],[47,71,14],rotation(-.4,s*.63,-s*.42),n=23)
        g.tube([[s*28,35,-57],[s*83,17,-49],[s*101,-12,-9],[s*61,-56,14],[s*5,-19,50],[s*88,-7,6]],
               [20,34,28,18,14,21],n=16)
    g.oval([0,19,-45],[42,58,16],n=18)

def rig(q,fold=False,worn=False,animal=False):
    g=Form(q)
    pelvis(g)
    lean=.457 if fold else -.018
    g.include(chest(q,worn),R=rotation(lean))
    g.include(skull(q),[0,515,274] if fold else [0,594,-24],rotation(1.07 if fold else .07,.114 if fold else -.19),1.24 if fold else 1.)
    for s in [-1,1]:
        hip=[s*104,-13,0]
        knee=[s*79,329,277] if fold else [s*73,-426,4]
        ankle=[s*73,-15,423] if fold else [s*48,-801,-39]
        long(g,hip,knee,15,[s*21,1,18],1.25)
        if not worn:
            g.oval(np.array(knee)+[0,0,27],[22,25,12],n=13)
            long(g,knee,ankle,12,[s*8,-4,-4])
            long(g,np.array(knee)+[s*21,0,0],np.array(ankle)+[s*18,0,0],6)
            heel=np.array(ankle)+[0,-22,-28]
            g.oval(heel,[28,25,38],n=13)
            for j in range(5):
                root=heel+[s*(j-2)*9,2,19]
                end=heel+[s*(j-2)*17,-18,158-11*j]
                g.tube([root,(root+end)*.5+[0,24,0],end],[11,8,5],n=8,k=6)
                g.tube([end,end+[s*3,-2,23],end+[s*4,-4,45-j*3]],[8,6,7,4],n=7,k=6)
        shoulder=[s*163,394,221] if fold else [s*174,444,-5]
        elbow=[s*191,111,309] if fold else [s*195,149,-61]
        wrist=[s*20,257,375] if fold else [s*148,-79,-49]
        if worn and s<0:continue
        long(g,shoulder,elbow,11,[s*6,0,-9])
        for k in [-1,1]:
            long(g,np.array(elbow)+[k*10,0,0],np.array(wrist)+[0,0,k*10],7,[0,0,k*5])
        for j in range(5):
            if fold:
                a=np.array(wrist)+[0,(j-2)*7,s*11]
                b=a+[-s*(66-j*4),(j-2)*8,0]
                c=b+[-s*54,-16,-11]
            else:
                a=np.array(wrist)+[(j-2)*7,0,0]
                b=a+[(j-2)*7,-61,10]
                c=b+[0,-62+5*abs(j-2),-19]
            g.tube([a,b],[6,4,6],n=7,k=5)
            g.tube([b,(b+c)*.5+[0,5,5],c],[5,4,5,4,4,2],n=7,k=10)
    p,f=g.merge()
    if fold:
        p*=.69
    else:
        p=p@rotation(-pi/2).T
        if animal:
            p*=[.184,.28,.31]
            tail=Form(q)
            for j in range(36):
                a=j*.108-.93
                tail.oval([-93+144*cos(a),5,113+144*sin(a)],[5-j*.086,5-j*.067,8],rotation(0,-a),n=7)
            g=tail
            p[:,1]-=p[:,1].min()
            g.add(p,f)
            p,f=g.merge()
    p[:,1]-=p[:,1].min()
    return p*.001,f

def memorial(name,q):
    if name=='loose':
        g=Form(q)
        for j in range(5):
            a=2*pi*j/5.
            long(g,[-221+j*6,26*sin(a),26*cos(a)],[190+j*4,26*sin(a),26*cos(a)],10.3,[1,3,-8])
        p,f=g.merge()
        p[:,1]-=p[:,1].min()
        return p*.001,f
    if name=='relic':
        p,f=skull(q).merge()
        p[:,1]-=p[:,1].min()
        return p*.001,f
    return rig(q,name=='folded',name=='worn',name=='monkey')
