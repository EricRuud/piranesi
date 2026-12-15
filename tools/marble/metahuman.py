"""Read only the LOD 0 surfaces from the locally installed UE 5.8
MetaHuman Core Tech DNA templates. No editor, rig runtime or web service.
The fitted meshes are baked once, never read from UE by the game.
"""
import os
from pathlib import Path
from struct import unpack_from
from functools import lru_cache
import numpy as np

def archetypes():
    engine=Path(os.environ.get('UE_ENGINE','/Users/Shared/Epic Games/UE_5.8/Engine'))
    return engine/'Plugins/MetaHuman/MetaHumanCoreTechLib/Content/ArchetypeDNA'

@lru_cache(maxsize=2)
def surfaces(name):
    """DNA 2.5 geometry chunks have separate layout and point indices.
    Preserve welded points through the material seams. Distances in mm."""
    data=(archetypes()/('SKM_'+name+'.dna')).read_bytes()
    if not data.startswith(b'DNA\x00\x02\x00\x05'):
        raise ValueError('Expected a MetaHuman DNA 2.5 file')
    def uint(pos):
        return unpack_from('>I',data,pos)[0]
    def array(dtype):
        nonlocal at
        n=uint(at)
        a=np.frombuffer(data,dtype,count=n,offset=at+4)
        at+=4+4*n
        return a
    chunks=[11+16*j for j in range(uint(7))]
    geom=next(uint(i+8) for i in chunks if data[i:i+4]==b'geom')
    count={'Face':5,'Body':1}[name]
    assert uint(geom)>=count
    at=geom+4
    result=[]
    for _ in range(count):
        end=at+4+uint(at)
        at+=4
        xyz=[array('>f') for _ in range(3)]
        points=np.column_stack(xyz).astype(float)*10
        for _ in range(5):array('>f')  # UVs, then normals
        position=array('>I')
        array('>I')
        array('>I')
        n=uint(at)
        at+=4
        tris=[]
        for _ in range(n):
            face=array('>I')
            for k in range(1,len(face)-1):
                tris.append((face[0],face[k],face[k+1]))
        assert at<=end<=len(data)
        triangles=position[np.asarray(tris)].astype('i4')
        assert triangles.max()<len(points)
        result.append((points,triangles))
        at=end
    return result

def select(points,triangles,keep):
    triangles=triangles[keep[triangles].all(axis=1)]
    index,ids=np.unique(triangles,return_inverse=True)
    return points[index],ids.reshape(-1,3).astype('i4')

def hand(old):
    # Wrist, radial axis and palm in the rest pose of SKM_Body.
    v,f=surfaces('Body')[0]
    up=np.array([-.46,.68,-.57])
    up/=np.linalg.norm(up)
    out=np.cross(up,[0.,0.,1.])
    out/=np.linalg.norm(out)
    p=(v-[391,940,116])@np.stack([out,up,np.cross(out,up)]).T
    p,f=select(p,f,(v[:,0]>300)&(v[:,1]>770)&(p[:,1]<41)&(abs(p[:,2])<90))
    x,y,z=p.T
    x+=2.7+np.clip(-y/138,0,1)*(0 if old else 5.8)
    x*=1.092
    z-=np.clip(-y/95,0,1)*6
    # Relax the spread between the fingers beyond the knuckles.
    flex=np.clip((-y-75)/94,0,1)
    z*=1.031-.295*flex
    # Preserve the thickness of each fingertip while allowing the
    # knuckles to converge. The thumb sits beyond these four rays.
    finger=np.choose(np.digitize(z,[-26,-8,13]),[-35.,-18.,2.,23.])
    z+=(z-finger)*.32*np.clip((-y-96)/30,0,1)*np.clip((39-z)/8,0,1)
    x-=flex**2*(13-6*np.tanh(z/31))
    y*=.973
    if old:
        x-=np.clip((-y-84)/82,0,1)**2*9
    skin=np.array([.62,.394,.254] if old else [.333,.154,.087])
    # Palmar surface, creases at the wrist, and warmer tips.
    c=skin*(.88+.135*np.tanh(-x/13)-.093*np.exp(-((y+5-.11*z)/2)**2))[:,None]
    c+=np.clip((-y-115)/38,0,1)[:,None]*[.077,.018,.024]
    return p,f,c,np.zeros(len(p),dtype='u1')
