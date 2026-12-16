"""Compare the portrait and wide gameplay sequences from inspect.mjs."""
import json,sys,math
from pathlib import Path
from PIL import Image, ImageDraw
import numpy as np
base=Path(sys.argv[1])
final='--final' in sys.argv
summary=[]
def inspect(name,panel,width,height):
    filename=base/(name+'.json')
    if not filename.exists():return
    entries=json.loads(filename.read_text())
    selected=[round(i*(len(entries)-1)/5) for i in range(6)]
    prev=None
    for k,row in enumerate(entries):
        path=Path(row['shot']['file'])
        if not path.exists():
            if final:raise ValueError(str(path))
            return
        with Image.open(path) as im:
            w,h=im.size
            im.draft('RGB',(width,height))
            image=im.convert('RGB').resize((width,height),Image.Resampling.LANCZOS)
        gray=np.asarray(image.convert('L'),dtype=float)
        step=np.mean(abs(prev-gray)) if prev is not None else 0.
        prev=gray
        eye=math.dist(row['eye'],row['walker'][:3])
        summary.append((name,k,row['draws'],eye,gray.mean(),gray.std(),step))
        if final:
            assert gray.std()>1,(name,k)
            assert k==0 or step>.01,(name,k)
        if k in selected:panel.paste(image,(width*selected.index(k),0))
def journey(name):
    q=base/('wide-'+name+'.json')
    p=base/('tall-'+name+'.json')
    if not p.exists():
        if final:raise ValueError(str(p))
        return
    for i,(a,b) in enumerate(zip(json.loads(q.read_text()),json.loads(p.read_text()),strict=True)):
        delta=math.dist(a['walker'][:3],b['walker'][:3])
        assert delta<.0001,(name,i,delta)
names=sorted(p.stem[5:] for p in base.glob('wide-*.json'))
for name in names:
    journey(name)
    for lens,w,h in [('wide',320,180),('tall',144,256)]:
        sheet=Image.new('RGB',(w*6,h))
        inspect(lens+'-'+name,sheet,w,h)
        if sheet.getbbox():sheet.save(base/(name+'-'+lens+'.jpg'),quality=93)
if not summary:raise ValueError('no complete frame')
print(len(summary),'frames in',len(names),'walks')
for col,label in [(2,'most draws'),(3,'nearest camera'),(4,'darkest'),(5,'least contrast'),(6,'largest change')]:
    chosen=[]
    for row in sorted(summary,key=lambda p:p[col],reverse=col in [2,6]):
        if any(prev[0]==row[0] for prev in chosen):continue
        chosen.append(row)
        if len(chosen)==5:break
    print(label,', '.join(f'{s[0]} {s[1]} ({s[col]:.2f})' for s in chosen))
if final:
    counts=[len(json.loads(f.read_text())) for f in base.glob('wide-*.json')]
    assert len(summary)==2*sum(counts)
