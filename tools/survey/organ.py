"""Measure the actual Web Audio output of the two ranks over an entire tide.
Start the loopback preview first. No audio is sent to the computer speakers.
"""
import json
import os
from pathlib import Path
import re
import subprocess
from tempfile import TemporaryDirectory

page="""<!doctype html><meta charset="utf-8"><body><pre>Loading</pre>
<script type="module">
import {windChest} from '/src/organ-sound.js'
import {cycle} from '/src/atlas.js'
const rate=24000,duration=cycle+2
const graph=new OfflineAudioContext(2,rate*duration,rate)
const ctx={currentTime:0}
for(const name of ['createPeriodicWave','createOscillator','createGain','createStereoPanner'])
   ctx[name]=graph[name].bind(graph)
const play=windChest(ctx,graph.destination,graph.createGain())
const eye={x:-1200,y:2,z:-269}
for(let i=0;i<cycle*30;i++){
   ctx.currentTime=i/30
   play(eye,0,i/30,false)
}
ctx.currentTime=cycle
play({x:0,y:1,z:0},0,0,false)
// Keep the virtual page clock ticking until the audio thread returns.
const ticker=setInterval(()=>{},4)
document.querySelector('pre').textContent='Rendering'
const wave=await graph.startRendering()
clearInterval(ticker)
function meter(k){
 const samples=wave.getChannelData(k)
 let max=0,jump=0,tail=0,flood=0,ebb=0
 for(let i=1;i<samples.length;i++){
    const a=samples[i]
    max=Math.max(max,Math.abs(a))
    jump=Math.max(jump,Math.abs(a-samples[i-1]))
    if(i>(cycle+1)*rate)tail=Math.max(tail,Math.abs(a))
    if(i>50*rate&&i<128*rate)flood+=a*a
    if(i>138*rate&&i<178*rate)ebb+=a*a
 }
 return {max,jump,tail,flood,ebb}
}
document.querySelector('pre').textContent=JSON.stringify([meter(0),meter(1)])
</script>"""
chrome=os.environ.get('CHROME','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
with TemporaryDirectory(prefix='organ-profile-') as profile,TemporaryDirectory(dir='views',prefix='meter-') as folder:
    test=Path(folder)/'organ.html'
    test.write_text(page)
    result=subprocess.run([chrome,'--headless','--user-data-dir='+profile,'--no-first-run',
        '--disable-background-networking','--disable-sync','--disable-extensions','--mute-audio',
        '--virtual-time-budget=12000000','--dump-dom','http://127.0.0.1:3000/'+test.resolve().relative_to(Path.cwd()).as_posix()],
        text=True,capture_output=True,timeout=90,check=True)
    report=re.search(r'<pre>(.*?)</pre>',result.stdout)
    if not report or report[1] in ['Loading','Rendering']:
        raise ValueError(result.stdout[:300]+' '+result.stderr[-430:])
    left,right=json.loads(report[1])
    print(left,right)
    for side in [left,right]:
        assert .005<side['max']<.2 and side['tail']<1e-6
        assert side['jump']<.012
    assert left['flood']>1.2*right['flood']
    assert right['ebb']>1.2*left['ebb']
