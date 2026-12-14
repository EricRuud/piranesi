"""Make a gallery of low reliefs from the same three-dimensional masters
as the free-standing statues. Run with a work directory, width and ray count.
The ray tracer writes both an atlas and a coarser sculpted displacement mesh.
"""
from animals import block
from form import *
from PIL import Image
from scipy.ndimage import gaussian_filter,map_coordinates
import os,sys,subprocess
D=Path(sys.argv[1]);D.mkdir(exist_ok=True,parents=True)
W=int(sys.argv[2]);R=int(sys.argv[3])
exe=D/'impression'
subprocess.run([os.getenv('CXX','c++'),'-std=c++17','-O3','-ffast-math','tools/marble/impression.cpp','-o',exe],check=True)

def carving(m,name,a,b=0,x=0,size=1.,y=.51):
    rawdata=gzip.decompress(Path('assets/'+name+'.gz').read_bytes())
    n,ni=struct.unpack_from('<II',rawdata)
    p=np.frombuffer(rawdata,dtype='<i2',count=3*n,offset=8).reshape((-1,3))*.0001
    f=np.frombuffer(rawdata,dtype='<u2' if n<65536 else '<u4',count=ni,offset=8+10*n).reshape(-1,3)
    p=p@rotation(b,a).T
    lo=p.min(axis=0);hi=p.max(axis=0)
    scale=min(4.04/(hi[1]-lo[1]),2.69/(hi[0]-lo[0]))*size
    p-=np.array([(lo[0]+hi[0])*.5,lo[1],(lo[2]+hi[2])*.5])
    p*=np.array([scale,scale,.62/(hi[2]-lo[2])])
    p+=np.array([x,y,.49])
    m.add(p,f)

def monument(i):
    m=Form(1.)
    # Recessed arched niche, archivolt, string courses, dentils, egg and dart.
    v,u=param(96,112)
    x=(u-.5)*3.53;y=v*5.255
    r=np.hypot(x,np.maximum(y-3.412,0))
    z=.03+.262*(1.-np.maximum(0.,1.-(r/1.41)**2)**.51)
    m.surface(columns(x,y,z),False)
    t=np.linspace(0,pi,89)
    for radius,w,d in [(1.408,.056,.311),(1.478,.035,.341),(1.56,.104,.299),(1.66,.052,.336)]:
        m.tube(columns(radius*cos(t),3.412+radius*sin(t),d),w,n=14,k=100)
    for j in range(31):
        a=pi*(j+.5)/31
        m.oval([1.568*cos(a),3.412+1.568*sin(a),.39],[.084,.061,.063],rotation(0,0,a),n=12)
    for s in (-1,1):
        v,u=param(19,84,True)
        r=(.195-v*.036)*(.969+.031*cos(2*pi*14*u))
        m.surface(columns(1.574*s+r*sin(2*pi*u),.39+v*2.595,.344+r*cos(2*pi*u)),caps=True)
        for h,w in [(.329,.221),(.461,.21),(2.936,.214),(3.278,.248),(3.399,.26)]:
            m.tube([[s*1.574,h-.061,.341],[s*1.574,h+.055,.341]],[w*.81,w,w*.971,w*.78],n=34,k=9)
        for j in range(2):
            for k in range(5):
                a=(k-2)*.71+j*.33
                c=np.array([1.574*s,2.906+j*.113,.343])
                d=np.array([sin(a),0,cos(a)])
                m.tube([c+.114*d,c+.181*d+[0,.108,0],c+.236*d+[0,.195,0],c+.253*d+[0,.166,0]],[.027,.069,.046,.006],k=12)
        c=np.array([1.22*s,4.621,.323])
        m.oval(c,[.087,.087,.094])
        for j in range(10):
            a=j*pi/5
            m.oval(c+[.163*cos(a),.163*sin(a),0],[.138,.057,.058],rotation(0,0,a),n=14)
    for y,w,h,d in [(.19,3.51,.38,.41),(.39,3.51,.083,.614),(.476,2.29,.143,.83),(5.162,3.51,.176,.451),(5.231,3.51,.049,.58)]:
        block(m,[0,y,d*.5],[w,h,d])
    for j in range(21):
        block(m,[(j-10)*.166,5.072,.391],[.087,.113,.123])
    if i%3==1:
        for a in np.linspace(.3,pi-.3,19):
            m.tube([[1.38*cos(a),3.42+1.38*sin(a),.286],[1.09*cos(a),3.34+1.11*sin(a),.199],[0,3.07,.021]],[.063,.04,.015],n=13,k=18)
    for row in plates[i]:
        carving(m,*row)
    return m.merge()

plates=[
 [('gardener',-.32)],[('dish',.69)],[('sage',-.51)],[('king',.35)],[('hive',-.27)],[('trumpet',.57)],
 [('faun',.39)],[('angel',-.87)],[('aurochs',-.49)],[('giant',.37)],[('horse',-.94)],[('ape',.63)],
 [('king',-1.31)],[('sage',1.18)],[('dish',-.91)],[('gardener',1.27)],[('faun',-1.26)],[('angel',1.24)],
 [('hive',1.143)],[('bull',.653)],[('elephant',-.712)],[('fox',.523)],[('trumpet',-1.087)],[('colt',.932)]]
def run(i):
    dst=D/f'{i}-{W}-{R}.raw'
    if not dst.exists():
        mesh=D/f'{i}.mesh'
        raw(mesh,*monument(i))
        subprocess.run([exe,mesh,str(dst)+'.tmp',str(W),str(R)],check=True)
        Path(str(dst)+'.tmp').rename(dst)
    return np.fromfile(dst,dtype='<f4').reshape((W*3//2,W,4))

atlas=[]
height=[]
for i in range(len(plates)):
    data=run(i)
    assert np.all(np.isfinite(data))
    a=data[:,:,2]
    a=.09+.77*a+.11*data[:,:,3]
    color=np.stack([.5+.49*data[:,:,0],.5+.49*data[:,:,1],a],axis=-1)
    atlas.append(np.uint8(np.clip(color,0,1)*255+.5))
    y,x=param(48,32)
    relief=gaussian_filter(data[:,:,3],W*.012)
    z=map_coordinates(relief,[np.broadcast_to(y,(49,33))*(len(data)-1),np.broadcast_to(x,(49,33))*(W-1)],order=1)
    height.append(np.uint8(np.clip(z,0,1)*255+.5))
out=np.concatenate([np.concatenate(atlas[j:j+6],axis=1) for j in range(0,24,6)],axis=0)
Image.fromarray(out[::-1]).save(D/'niches.jpg',quality=95,subsampling=0)
(D/'panels.gz').write_bytes(gzip.compress(np.stack(height).tobytes(),mtime=0))
