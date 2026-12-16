"""Measure live animation intervals in an isolated Chrome window.

Start the loopback preview, then run python3 tools/survey/pacing.py /tmp/timing
Requires Python Playwright and Chrome. Use the same display, viewport and power
settings between runs. Run separately from the offscreen film renders.
"""
import argparse
import json
import os
import subprocess
from pathlib import Path
from statistics import median
from playwright.sync_api import sync_playwright

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('directory',type=Path)
parser.add_argument('walks',nargs='*',default=['SunDoor','FirstClimb','RoseWindow','SixTurns','Deluge'])
parser.add_argument('--seconds',type=int,default=15)
parser.add_argument('--width',type=int,default=1440)
parser.add_argument('--height',type=int,default=900)
parser.add_argument('--chrome',default=os.getenv('CHROME','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'))
args=parser.parse_args()
known=json.loads(subprocess.check_output(['node','--input-type=module','-e',
    "import {passages} from './src/passages.js';console.log(JSON.stringify(Object.keys(passages)))"]))
if not all(w in known or w=='Westward' for w in args.walks):parser.error('Unknown walk')
if args.seconds<3:parser.error('Expected at least three seconds')
args.directory.mkdir(parents=True,exist_ok=True)

# Read real animation timestamps. Chrome's virtual-time switches are
# appropriate for stills but give misleading frame rates on a moving walk.
record="""([duration,walk])=>new Promise((resolve,reject)=>{
    const canvas=document.querySelector('#world')
    const gl=canvas.getContext('webgl2')
    const debug=gl.getExtension('WEBGL_debug_renderer_info')
    const device=debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)
    const from=document.querySelector('#room').textContent
    const frames=[],arrivals=[]
    const room=document.querySelector('#room')
    let start,last,held
    function press(code){
       if(held===code)return
       if(held)window.dispatchEvent(new KeyboardEvent('keyup',{code:held}))
       if(code)window.dispatchEvent(new KeyboardEvent('keydown',{code}))
       held=code
    }
    function sample(now){
       if(gl.isContextLost())return reject(Error('WebGL context lost'))
       if(start===undefined)start=now
       const t=now-start
       if(last!==undefined)frames.push([t,now-last,canvas.width,canvas.height,performance.now()-now])
       if(arrivals.at(-1)?.[1]!==room.textContent)arrivals.push([t,room.textContent])
       last=now
       if(t>=duration){
          press(null)
          return resolve({walk,device,from,to:room.textContent,frames,arrivals})
       }
       // Hold, advance or climb, pan one way and back, and hold again.
       const phase=Math.floor(t*6/duration)
       if(walk!=='Westward')press([null,walk==='FirstClimb'?'KeyE':'KeyW',
          walk==='FirstClimb'?'KeyE':'KeyW','ArrowRight','ArrowLeft',null][phase])
       requestAnimationFrame(sample)
    }
    requestAnimationFrame(sample)
})"""

with sync_playwright() as driver:
    browser=driver.chromium.launch(executable_path=args.chrome,headless=True,
        args=['--mute-audio','--disable-background-networking'])
    page=browser.new_page(viewport={'width':args.width,'height':args.height})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    for name in args.walks:
        page.goto('http://127.0.0.1:3000/#'+name)
        page.wait_for_selector('#loading',state='detached',timeout=90000)
        page.wait_for_timeout(1500)
        results=page.evaluate(record,[1000*args.seconds,name])
        if errors:raise ValueError(errors)
        rows=results['frames']
        if len(rows)<2:raise ValueError('Unable to measure animation intervals')
        deltas=sorted(r[1] for r in rows)
        report=dict(walk=name,fps=round(1000*len(rows)/rows[-1][0],2),
            medianMs=round(median(deltas),1),p95Ms=round(deltas[int(.95*len(rows))],1),
            over50ms=sum(d>50.1 for d in deltas),maxMs=round(deltas[-1],1),
            rooms=len(results['arrivals']),lastSize=rows[-1][2:4])
        if name==args.walks[0]:print(browser.version,results['device'],flush=True)
        print(json.dumps(report),flush=True)
        results.update(summary=report,chrome=browser.version)
        (args.directory/(name+'.json')).write_text(json.dumps(results))
    browser.close()
