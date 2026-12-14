"""Bake two painted portraits for the playable expedition. Run from project root."""
from portrait import portrait
from form import *
def make(guest):
    m=portrait('scholar' if guest else 'faun',.65)
    base=[.766,.615,.446] if guest else [.639,.351,.214]
    hair=[.184,.116,.083] if guest else [.124,.075,.065]
    if guest:
        # The line of the temples retreats from a high forehead. Comb
        # sections of short hair back over the crown, leaving the ears free.
        for i in range(64):
            a=2*pi*i/64
            t=np.linspace(0,1,17)
            b=(.61+.17*cos(a*3)-.97*(1-cos(a)))*(1-t)+1.57*t
            theta=a+.29*t+.024*sin(6*t+i)
            m.tube(columns(76*sin(theta)*cos(b),143+85*sin(b),-6+98*cos(theta)*cos(b)),[3,6.2,5,3,.6],n=8,k=23)
        for side in (-1,1):
            for i in range(7):
                m.tube([(side*2,48-i*.71,101),(side*14,47-i*.84,100),
                        (side*23,43-i*.81,95),(side*30,35-i,86)],[1,2.2,1.9,.29],n=7,k=13)
    chin=len(m.parts)
    if guest:
        for side in (-1,1):
            for i in range(36):
                t=i/35
                m.tube([(side*(1+68*t),27+51*t**3,96-67*t**2),
                        (side*(1+62*t),14+37*t**3,99-51*t**2),
                        (side*(1+48*t),-3+31*t**2,97-34*t**2),
                        (side*(1+37*t),-23+29*t**1.35,89-28*t**2)],
                       [1.4,4.4,5.2,.84],n=7,k=16)
    brow=len(m.parts)
    for s in (-1,1):
        m.tube([(s*13,110,90),(s*26,115,89),(s*36,116,85),(s*45,113,79),(s*50,108,72)],
               [1.3,3.15,3.2,1.64,.2],k=24)
    p,f=m.merge()
    colors=[]
    for i,(q,_) in enumerate(m.parts):
        x,y,z=q.T
        a=abs(x)
        def bump(X,Y,w,h):return exp(-((a-X)/w)**2-((y-Y)/h)**2)[:,None]
        seed=.5+.5*sin(i*83+x*.27+sin(y*.29)*1.5)
        if i in (1,9):
            d=np.hypot(a-30.3,y-96.2)
            c=np.where(d[:,None]<6.9,[.136,.084,.057] if guest else [.151,.248,.197],[.89,.81,.712])
            c[d<3.68]=[.045,.034,.021]
            c[np.hypot(x-np.sign(x)*30.3+2.3,y-97.9)<1.85]=[1,.98,.86]
            c*=.62+.38*bump(30,95,16,5)
        elif i<17:
            c=base*(.89+.12*normals(q,m.parts[i][1])[:,1,None]+.05*seed[:,None])
            if i==0:
                c+=bump(40,73,20,11)*[.128,.014,.01]
                c-=bump(30,101,19,10)*[.18,.131,.093]
                c-=bump(1,37,24,6)*[.045,.174,.083]
                c-=bump(11,56,4,2)*.32
                if not guest:c-=bump(19,19,53,19)*[.19,.075,.024]
            if i in (2,10):c*=.28
        else:
            c=hair*(.716+.44*seed[:,None]+.17*cos(9*i))
            if guest and chin<=i<brow:
                c+=np.array([.64,.686,.683])*(.76+.18*sin(i*11)+.16*seed[:,None])
            elif guest and i<chin-14 and sin(i*43)>.88:c+=np.array([.12,.13,.126])
        colors.append(c)
    c=np.clip(np.concatenate(colors),.01,1.)
    print(len(p),len(f))
    assert len(p)<65536
    return struct.pack('<II',len(p),f.size)+(p*100).round().astype('<i2').tobytes()+(255*c).astype('u1').tobytes()+f.astype('<u2').tobytes()
Path('assets/travellers.gz').write_bytes(gzip.compress(make(False)+make(True),mtime=0))
