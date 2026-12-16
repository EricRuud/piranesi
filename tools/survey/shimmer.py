"""Compare native and supersampled motion. Units are 8-bit luma levels.
Usage: python3 tools/survey/shimmer.py before [after] [--reference before]
"""
import argparse,json
from pathlib import Path
from PIL import Image
import numpy as np

def luma(path):
    a=np.asarray(Image.open(path).convert('L'),dtype='f')
    if not np.isfinite(a).all() or np.std(a)<1:raise ValueError('Blank exposure '+str(path))
    return a[3:-3,3:-3]

def difference(a):
    # Contrast in fine details, rejecting broad gradients.
    return a[1:-1,1:-1]-.25*(a[1:-1,2:]+a[1:-1,:-2]+a[2:,1:-1]+a[:-2,1:-1])

def study(root,name,n,control=False,reference=None):
    result=[]
    last=None
    for i in range(n):
        suffix='.control.jpg' if control else '.jpg'
        a=luma(root/f'{name}-{i}{suffix}')
        b=luma((reference or root)/f'{name}-{i}.reference.jpg')
        if a.shape!=b.shape:raise ValueError('Reference and native frame sizes differ')
        error=a-b
        # Leave the first four frames for any temporal history to settle.
        if i>=4:
            e=np.abs(error-last)
            detail=np.std(difference(a))/max(1e-4,np.std(difference(b)))
            result.append([np.mean(e),np.percentile(e,99),np.mean(e>24)*100,np.mean(abs(error)),detail])
        last=error
    return np.mean(result,axis=0)

def survey(path,control=False,reference=None):
    root=Path(path)
    config=json.loads((root/'takes.json').read_text())
    if reference:
        fixed=json.loads((reference/'takes.json').read_text())
        if any(fixed[k]!=config[k] for k in ('size','factor','n')):raise ValueError('Mismatched motion tests')
        if not set(config['walks'])<=set(fixed['walks']):raise ValueError('Missing reference walk')
    data={name:study(root,name,config['n'],control,reference).tolist() for name in config['walks']}
    output='control' if control else 'shimmer'
    (root/(output+('.fixed' if reference else '')+'.json')).write_text(json.dumps(data,indent=2))
    return data

def row(scores):
    return ' '.join(f'{v:6.2f}' for v in scores)

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folders',nargs='+')
    parser.add_argument('--reference',type=Path,help='Use these same reference frames for every variant')
    args=parser.parse_args()
    sets=[]
    for path in args.folders:
        if any(Path(path).glob('*.control.jpg')):sets.append(survey(path,True,args.reference))
        sets.append(survey(path,False,args.reference))
    names=[name for name in sets[0] if all(name in s for s in sets)]
    assert names
    print('Walk'.ljust(16),'  |  '.join(' change    p99    >24%  error detail' for _ in sets))
    for name in names:
        print(name.ljust(16),'  |  '.join(row(s[name]) for s in sets))
    print('Mean'.ljust(16),'  |  '.join(row(np.mean([s[name] for name in names],axis=0)) for s in sets))
