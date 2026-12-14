"""Check the silent image sequence for broken frames, dropped shots and jumps.
Run with --final to check for complete coverage, including the final shot."""
from PIL import Image
import sys,json,numpy as np
from pathlib import Path
folder=Path(sys.argv[1])
final='--final' in sys.argv
tracks=sorted(folder.glob('track-*.json'),key=lambda p:int(p.stem.split('-')[-1]))
ids=[]
if final:assert len(tracks)==16
for track in tracks:
    seq=json.loads(track.read_text())
    prev=None
    motion=[]
    for frame in seq:
        path=folder/frame['file']
        ids.append(int(path.stem))
        with Image.open(path) as im:
            assert im.size==(1920,1080)
            im.draft('RGB',(242,135))
            sample=np.asarray(im.resize((240,135)),dtype='f')
            assert sample.std()>4,(path,'nearly uniform')
        if prev is not None:
            delta=np.mean(abs(sample-prev))
            motion.append(delta)
        prev=sample
    med=np.median(motion)
    mx=np.argmax(motion)
    diff=np.array(motion)
    local=np.array([np.median(diff[max(0,j-6):j+7]) for j in range(len(diff))])
    outliers=np.where((diff>np.maximum(5,local*2.41))|(diff<.01))[0]
    print(track.stem,len(seq),'frames · median %.3f · max %.3f at'%(med,max(motion)),seq[mx+1]['file'],'· outliers',[seq[i+1]['file'] for i in outliers][:9])
    if final:assert min(motion)>.01
if final:assert ids==list(range(1920))
