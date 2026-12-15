"""Bake the local fitted MetaHuman portraits and hands for Three.js."""
from pathlib import Path
import gzip,struct,subprocess,tempfile,sys
import numpy as np
from anatomy import head
from metahuman import hand
from form import raw

def build(dest):
    tools=Path(__file__).resolve().parent
    with tempfile.TemporaryDirectory() as directory:
        d=Path(directory)
        subprocess.run(['c++','-std=c++17','-O3',tools/'occlusion.cpp','-o',d/'ao'],check=True)
        data=bytearray(b'INK3')
        for make in [head,hand]:
            for old in (0,1):
                v,f,c,kind=make(old)
                assert np.isfinite(v).all() and np.isfinite(c).all()
                assert len(v)==len(c)==len(kind) and f.max()<len(v)
                assert abs(v).max()<340
                raw(d/'body',v*.001,f)
                subprocess.run([d/'ao',d/'body',d/'cavity','26'],check=True)
                ao=np.fromfile(d/'cavity',dtype='f4').reshape(-1,3)[:,1:2]
                c=c*(.42+.58*ao)
                data+=struct.pack('<II',len(v),f.size)
                data+=(v*100/1.06).round().astype('<i2').tobytes()
                data+=(255*np.clip(c,0,1)).round().astype('u1').tobytes()
                data+=kind.tobytes()+f.astype('<u2' if len(v)<65536 else '<u4').tobytes()
        dest.write_bytes(gzip.compress(data,compresslevel=6,mtime=0))

if __name__=='__main__':
    build(Path(sys.argv[1] if len(sys.argv)>1 else 'assets/travellers.gz'))
