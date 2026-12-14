"""Heavy himation and pleated linen. Millimetres, with vertical +Y."""
from form import *

def saturate(x):
    return np.clip(x,0,1)
def gauss(x,w):
    return exp(-(x/w)**2)
def smooth(t):
    t=saturate(t)
    return t*t*(3-2*t)
def pleat(t):
    # Narrow dark cut, broad tensioned crest and the fine crease to its right.
    return .81*sin(t)-.29*cos(t*2+.65)+.17*cos(3*t-1.3)-.057*sin(4*t)
def hem(m,p,scale=.95):
    edge=p[:,[0,1,2]]
    mid=edge.mean(axis=0)
    inner=(edge-mid)*[scale,1,scale]+mid
    m.surface(np.stack([inner+[0,6,0],inner,edge]),flip=False)

def sash_edge(a):
    return 680+182*sin(a)+83*sin(a+.81)-89*cos(a)+32*cos(2*a-.4)

def skirt(m,style):
    # Weight sits on one foot. The knee of the free leg presses against the
    # fabric, pulling the continuous family of pleats around the whole leg.
    v,u=param(m.div(111,19),m.div(315,57),True)
    a=u*2*pi
    belt=1214+35*sin(a+.35)-20*cos(a)
    top=122+55*sin(a+.54)+65*cos(a+.92)
    h=27+top*(.5+.5*cos(a-.53))**2
    h+=9*cos(7*a)+6.4*cos(15*a+.4)+3*cos(21*a+.6)
    h=np.maximum(h,8)
    y=h+v*(belt-h)
    r,s,x,z=profile([[0,345,274,-40,-17],[180,306,249,-15,0],
                      [465,262,224,0,31],[590,248,222,3,47],
                      [780,245,201,1,30],[1000,236,179,-16,0],
                      [1090,210,157,-23,-12],[1240,164,141,-14,-12],[1350,161,124,-10,-14]],y)
    wind=.084*(1.-v)*sin(3*a+4.1*v)+.115*cos(4*a-3*v)*(1.-v)**2
    knee=exp(-((1-cos(a-.61))/.116+((y-587)/239)**2))
    hip=exp(-((1-cos(a+.72))/.21+((y-968)/161)**2))
    # Converging pleats and softer secondary folds.
    t=a+wind+.065*sin(5*a+v*2)+.31*(v-.44)+.19*sin(v*3.46+a*2)-.31*knee
    k=t*18+1.48*sin(3*t)+.39*sin(9*t-2*v)
    f=(pleat(k)*23+sin(8*t+.46)*11+4*sin(32*t+3*v))*(1.-.86*knee)*(1-.64*hip)
    f+=10*sin(4*a+3*v)+.97*sin(9*a-v*12)
    # Overlap at the bottom of the robe.
    f+=4*gauss(y-h-14,5)+2.3*gauss(y-h-31,3.7)
    tuck=1.-.335*smooth((y-sash_edge(a)+147)/204)
    p=columns(x+tuck*((r+f)*sin(a)+knee*25),y,z+tuck*((s+f)*cos(a)+knee*59+hip*33))
    m.surface(p)
    hem(m,p[0],.94)
    # One broad drape crossing from the high pin to the opposite hip. The
    # front catenaries run diagonally and bunch at the gathered side.
    v,u=param(m.div(125,21),m.div(171,31),True)
    a=u*2*pi
    low=sash_edge(a)
    high=1231+81*sin(a+.45)+7*sin(a*4)
    if style in ('king','gardener','sage'):
        low=low*.57+190+139*sin(a+.2)
        if style=='king':low-=126
        if style=='gardener':low=761+116*cos(2*a)
    y=low+v*(high-low)
    r,s,x,z=profile([[300,300,266,-24,18],[590,298,253,-21,36],
                      [815,284,231,-20,14],[965,266,203,-14,6],[1168,215,167,-16,-1],
                      [1260,198,165,-10,-2],[1360,198,166,-10,-2]],y)
    t=v*(5.25+.97*cos(a-.51))+.19*sin(5*v+a*2)+.088*sin(4*a-7*v)
    f=(13.5*pleat(t*2*pi)+9*cos(v*14+1.42*sin(a*2))+3*sin(a*16+v*9))
    f*=.81+.37*cos(a+.37)
    f+=12*gauss(v-.024,.017)+10*gauss(v-.96,.023)
    rim=6+11*smooth((v-.78)*5)
    p=columns(x+(r+f+rim)*sin(a),y,z+(s+f+rim)*cos(a))
    m.surface(p)
    hem(m,p[0],.85)
    if m.q>.4:
        # A relief of braided rushes follows the actual waves of the sash.
        # Its ends close on the falling pleat at the back of the robe.
        t=np.linspace(0,1,464)
        face=p[0]
        ring=np.vstack([face,face[0]])
        rim=CubicSpline(np.linspace(0,1,len(ring)),ring,bc_type='periodic')(t)
        norm=unit(rim*[1.,0.,1.])
        count={'hive':21,'trumpet':32,'king':26,'sage':22,'angel':28}.get(style,24)
        for s in (-1,1):
            q=t*2*pi*count
            band=rim+norm*(4.+s*4.8*cos(q))[:,None]+columns(0,s*8*sin(q),0)
            m.tube(band,6.8,n=8,k=391)
        for i in range(count):
            k=round(i*len(t)/count)
            m.oval(rim[k]+norm[k]*11,[7,9,7],n=9)
    m.surface(np.stack([p[-1],p[-1]*[.74,1,.74]+[0,-16,0]]))
    # Deliberately asymmetric flap where the end of the mantle falls from the hip.
    v,u=param(m.div(56,14),m.div(70,12))
    a=(u-.5)*1.58-1.63+.35*v+.13*sin(6*v)
    r=326-105*v+67*sin(pi*v)+27*pleat(u*32+2.7*v+.55*sin(v*3+u*4))
    y=138+760*v+(1-v)*(126*sin(pi*u)+52*sin(9*u))+v*35*sin(u*4)
    p=columns(-22+r*sin(a),y,(r-48)*cos(a)-11)
    m.surface(p,False)
    m.surface(p*[.94,1,.94],False,True)
    for j in (0,-1):m.tube(p[:,j],8,n=8,k=48)
    m.tube(p[0],8,n=8,k=48)

def torso(m,style):
    # Two clasps carry the tunic. Draw the ridges of the linen inwards
    # toward the pins and out again at the belt.
    v,u=param(m.div(109,26),m.div(217,43),True)
    a=u*2*pi
    neck=1560+103*abs(sin(a))**1.78-25*cos(a)
    y=1094+(neck-1094)*v
    r,s,x,z=profile([[1090,165,142,-20,0],[1190,186,148,-16,-4],
                     [1240,170,135,-5,-5],[1370,185,145,11,-8],[1460,216,167,12,4],
                     [1520,218,154,8,-2],[1610,203,122,9,-10],[1670,154,87,4,-8]],y,True)
    # Cross-body pull with short relief cuts at the shoulder of each pleat.
    t=a*19+2.35*sin(2*a+.35)+.7*sin(5*a-3*v)+2.86*sin(v*2.67+2*a)-.96*v
    c=cos(a)
    fac=smooth((y-1330)/301)
    g=gauss(sin(a),.69)*smooth((y-1390)/180)
    drape=sin((neck-y)*.107+.4*sin(5*a)+cos(a+.64)*3.7)
    f=(11*pleat(t)+6*sin(a*9-2.27*v)+2.5*sin(t*2+.7))*(1-.54*fac)*(1-g)
    f+=g*9.61*drape+8*gauss(neck-y-9,6)+5*gauss(neck-y-25,3)
    f+=gauss(y-1284,65)*17*pleat(y*.087-5*sin(a+.23)+.69*sin(a*4))
    f+=15*gauss(y-1461,76)*gauss(abs(sin(a))-.42,.42)*saturate(c)
    p=columns(x+(r+f)*sin(a),y,z+(s+f)*c)
    m.surface(p)
    m.surface(np.stack([p[-1],p[-1]*[.63,1,.63]+[0,-18,0]]))
    # Smooth skin from the collarbones up to the ears.
    v,u=param(m.div(62,14),m.div(109,25),True)
    a=u*2*pi
    y=1432+372*v
    r,s,x,z=profile([[1432,154,125,8,-12],[1510,213,129,7,-7],[1577,209,112,4,-6],
                     [1612,181,92,2,-7],[1660,96,82,0,-7],[1710,77,72,0,-4],
                     [1784,76,72,0,0],[1806,70,67,0,0]],y,True)
    # The clavicles and the tendons of the neck meet just above the sternum.
    c=cos(a)
    f=5.8*gauss(y-1588-21*abs(sin(a)),7.41)*saturate(c)*saturate(abs(sin(a))*5)
    f+=6.9*gauss(abs(sin(a))-.19-.0037*(y-1611),.142)*gauss(y-1700,106)*saturate(c)
    f-=6.3*gauss(sin(a),.21)*gauss(y-1608,24)*saturate(c)
    m.surface(columns(x+(r+f)*sin(a),y,z+(s+f)*c),caps=True)
    for side in (-1,1):
        cx=side*177
        # Each brooch is a shell with a beaded outer edge.
        m.oval((cx,1616,71),(33,33,13),n=28)
        m.oval((cx,1616,81),(17,17,9),n=21)
        if m.q>.3:
            for a in np.arange(12)*pi/6:
                m.oval((cx+24*cos(a),1616+24*sin(a),80),(4,4,5),n=8)
    for j in range(2):
        a=np.linspace(0,2*pi,79)
        p=columns(-9+182*sin(a),1237+9*j+15*sin(a+.52),-6+150*cos(a))
        m.tube(p,7.5,n=8,k=88)

def mantle(m,style):
    v,u=param(m.div(96,22),m.div(120,27))
    a=1.1+4.04*u+.23*sin(v*4+2*u)*(1.-v)
    h=41+34*cos(u*11.42)+9*sin(u*31)+57*(1-v)
    cuff=smooth((v-.92)*12.5)
    y=h+v*(1588+42*sin(a)**2-h)-cuff*26*abs(sin(a))
    t=u*61+4*sin(u*7)+1.4*sin(v*6+3*u)
    width=418-177*v+(24*pleat(t)+17*cos(t*.46))*(1.-.81*cuff)-cuff*103
    p=columns(width*sin(a)-56*(1-v),y,(width-57)*cos(a)-96*(1-v)+23)
    m.surface(p,False)
    m.surface(p*[.94,1,.94],False,True)
    for j in (0,-1):m.tube(p[:,j],[11,16,17,22,25,27,28,19,7],n=16,k=76)
    m.tube(p[0],11,n=9,k=87)
