"""Finish, ray trace and package the two browser editions of each carving.
Usage from the project root: python3 tools/marble/edition.py workdir angel hive dish
"""
from form import *
from sculpture import figure
import sys,os,subprocess,shutil
from time import perf_counter
D=Path(sys.argv[1])
D.mkdir(exist_ok=True,parents=True)
blender=os.environ.get('BLENDER',shutil.which('blender') or '/Applications/Blender.app/Contents/MacOS/Blender')
def run(cmd,stdout=None):
    subprocess.run(cmd,stdout=stdout,stderr=subprocess.STDOUT if stdout else None,check=True)
def sculpt(name,q,dest):
    if name in ('folded','rest','worn','monkey','relic','loose'):
        from memorial import memorial
        p,f=memorial(name,q)
    else:p,f=figure(name,q)
    raw(dest,p,f)
def reduce(name,src,target,dst):
    with (D/(name+'.blender.log')).open('a') as l:
        run([blender,'-b','-t','3','--factory-startup','-P','tools/marble/reduce.py','--',src,str(target),dst],l)
def load(path):
    data=path.read_bytes()
    n,nt=struct.unpack_from('<II',data)
    p=np.frombuffer(data,'<f4',offset=8,count=3*n).reshape((-1,3))
    f=np.frombuffer(data,'<u4',offset=8+12*n,count=nt*3).reshape((-1,3))
    return p,f
def bake(name,quality,count,samples,label):
    out=D/(name+'.'+label)
    ao_file=D/(out.name+'.ao')
    src=D/(out.name+'.raw')
    cache=os.getenv('REUSE_MESH')=='1'
    if not (cache and out.exists()):
        sculpt(name,quality,src)
        reduce(name,src,count,out)
        src.unlink()
    if not (cache and ao_file.exists() and ao_file.stat().st_mtime>=out.stat().st_mtime):
        run([D/'ao',out,ao_file,str(samples)])
    p,f=load(out)
    access=np.fromfile(ao_file,dtype='<f4').reshape((-1,3))
    assert len(p)==len(access) and np.isfinite(access).all()
    diffuse,crease,escape=access.T
    # Keep ambient occlusion out of the shadowed stone's deepest black.
    visibility=(.19+.81*diffuse)**.76*(.36+.64*crease)**.77
    if label=='low':visibility=visibility**.79
    n=normals(p,f)
    # Remove residual zero-area triangles and isolated vertices after quantization.
    qi=(p*1e4).round().astype(np.int32)
    keep=np.any(np.cross(qi[f[:,1]]-qi[f[:,0]],qi[f[:,2]]-qi[f[:,0]])!=0,axis=1)
    ids,t=np.unique(f[keep].ravel(),return_inverse=True)
    print(name,label,len(ids),len(t)//3,'AO',np.round(np.percentile(visibility,[5,50,95]),3),flush=True)
    return pack(p[ids],t.reshape((-1,3)),n[ids],visibility[ids])
if __name__=='__main__':
    if not (D/'ao').exists() or max(Path('tools/marble/'+f).stat().st_mtime for f in ['tracer.hpp','occlusion.cpp'])>(D/'ao').stat().st_mtime:
        run([os.getenv('CXX','c++'),'-std=c++17','-O3','-ffast-math','tools/marble/occlusion.cpp','-o',D/'ao'])
    for name in sys.argv[2:]:
        start=perf_counter()
        count={'mice':102400,'digging':83300,'pruning':113800,'flowerchild':91800,'loose':5400,'relic':13200,'rest':31500,'worn':22500,'monkey':16000,'folded':42400,'angel':93300,'family':101400,'shoulder':87900,'companions':87200,'ship':69300,'dish':49000,'hive':60200,'trumpet':63500}.get(name,54500)
        if os.getenv('GALLERY_DETAIL'):
            count=max(96000,round(count*1.34))
        low=bake(name,.22,9700 if count>80000 else 5200 if name in ('ship','trumpet') else 4150,640,'low')
        high=bake(name,1.16 if name=='angel' else 1,count,int(os.getenv('RAYS',4096)),'high')
        target=D/(name+'.gz')
        target.write_bytes(gzip.compress(high+low,compresslevel=7,mtime=0))
        print(target.stat().st_size,'bytes',round(perf_counter()-start,1),'seconds',flush=True)
