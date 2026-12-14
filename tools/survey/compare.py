"""Screen-space changes for a sequence, and a small diagnostic contact sheet."""
from pathlib import Path
from PIL import Image,ImageDraw
import sys,numpy as np,json
d=Path(sys.argv[1])
if (d/'shots.json').exists():
    seq=json.loads((d/'shots.json').read_text())
    images=[(str(round(s['args'][-1],2)),d/s['file']) for s in seq]
else:images=[(x.stem,x) for x in sorted(d.glob('*.jpg'))]
if len(sys.argv)>2:images=[x for x in images if x[0] in sys.argv[2:]]
selected=np.unique(np.linspace(0,len(images)-1,min(12,len(images))).round().astype(int))
width=420
out=Image.new('RGB',(width*3,(width*9//16+19)*((len(selected)+2)//3)),(18,20,22))
draw=ImageDraw.Draw(out)
prev=None
metrics=[]
for i,(label,p) in enumerate(images):
    im=Image.open(p).convert('RGB')
    crop=im.resize((width,width*9//16),Image.Resampling.LANCZOS)
    if i in selected:
        j=int(np.where(selected==i)[0][0])
        x=(j%3)*width;y=(j//3)*(width*9//16+19)
        out.paste(crop,(x,y));draw.text((x+5,y+width*9//16+1),label,fill=(220,213,199))
    a=np.asarray(crop,dtype='f')/255
    if prev is not None:metrics.append((round(float(np.mean(abs(a-prev))),4),label))
    prev=a
if metrics:print('Mean absolute change, largest steps',sorted(metrics,reverse=True)[:6])
out.save(d/'check.png')
