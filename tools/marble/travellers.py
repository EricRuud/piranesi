"""Bake two painted portraits for the playable expedition. Run from project root."""
from portrait import portrait
from form import *
def make(guest):
    m=portrait('muse' if guest else 'faun',.65)
    base=[.82,.521,.361] if guest else [.639,.351,.214]
    hair=[.321,.181,.149] if guest else [.124,.075,.065]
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
            c=np.where(d[:,None]<6.9,[.151,.248,.197],[.89,.81,.712])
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
            if guest and i<len(m.parts)-2 and sin(i*43)>.71:c+=np.array([.24,.267,.252])
            if guest and i in (26,27):c[:]=[.88,.606,.181]
        colors.append(c)
    c=np.clip(np.concatenate(colors),.01,1.)
    print(len(p),len(f))
    assert len(p)<65536
    return struct.pack('<II',len(p),f.size)+(p*100).round().astype('<i2').tobytes()+(255*c).astype('u1').tobytes()+f.astype('<u2').tobytes()
Path('assets/travellers.gz').write_bytes(gzip.compress(make(False)+make(True),mtime=0))
