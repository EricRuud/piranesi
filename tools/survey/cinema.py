"""Render Westward through Chrome's native WebGL path in a temporary profile.

python3 tools/survey/cinema.py <output> --width 1920 --fps 60 --samples 4
Use --fps 0 for three proof frames per shot. Requires Python Playwright.
"""
import argparse
import base64
from datetime import datetime,timezone
from hashlib import sha256
import json
import os
from pathlib import Path
from shutil import disk_usage
import time
from playwright.sync_api import sync_playwright

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('directory',type=Path)
parser.add_argument('--width',type=int,default=1280)
parser.add_argument('--fps',type=int,default=0)
parser.add_argument('--samples',type=int,choices=[1,4,8],default=4)
parser.add_argument('--shutter',type=float,default=.54,help='Fraction of a frame interval')
parser.add_argument('--shots',nargs='+',type=int)
parser.add_argument('--limit',type=int,help='Frames per shot for a timing check')
parser.add_argument('--chrome',default=os.getenv('CHROME','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'))
args=parser.parse_args()
if args.width%16 or args.width<160 or args.fps<0 or not 0<=args.shutter<=1:parser.error('Invalid exposure')
dest=args.directory
dest.mkdir(parents=True,exist_ok=True)
deadline=os.getenv('SURVEY_DEADLINE')
end=datetime.fromisoformat(deadline.replace('Z','+00:00')).timestamp() if deadline else float('inf')

# Serve an immutable subset of the local workspace inside this browser
# context only. There is no listening port and no site to deploy.
origin='http://127.0.0.1:3000/'
sources={}
digest=sha256()
patterns=['tools/survey/lens.mjs','src/*.js','vendor/**/*.js','assets/*.gz','assets/*.jpg','assets/overrides/*.glb']
for pattern in patterns:
    for path in sorted(Path('.').glob(pattern)):
        if path.name in {'leaves.gz','paths.jpg'}:continue
        blob=path.read_bytes()
        sources[origin+path.as_posix()]=blob
        digest.update(path.as_posix().encode())
        digest.update(blob)

def serve(route):
    url=route.request.url
    if url==origin:
        route.fulfill(content_type='text/html',body='<!doctype html><title>Westward</title>')
    elif url in sources:
        mime='text/javascript' if url.endswith(('.js','.mjs')) else 'image/jpeg' if url.endswith('.jpg') else 'application/octet-stream'
        route.fulfill(content_type=mime,body=sources[url])
    else:route.abort()

def stamp():
    return datetime.now(timezone.utc).isoformat(timespec='seconds')

with sync_playwright() as driver:
    browser=driver.chromium.launch(executable_path=args.chrome,headless=True,
        args=['--mute-audio','--disable-background-networking'])
    page=browser.new_page()
    page.route('**/*',serve)
    page.on('pageerror',lambda e:print('Browser error',e,flush=True))
    page.goto(origin)
    info=page.evaluate("""async options=>{
        const {lens}=await import('./tools/survey/lens.mjs')
        const {cuts,westDuration,take}=await lens(...options)
        window.take=take
        return {cuts,westDuration}
    }""",[args.width,args.fps,args.samples,args.shutter])
    config=dict(info,renderer=digest.hexdigest(),chrome=browser.version,fps=args.fps,
                samples=args.samples,shutter=args.shutter,out=args.width,size=args.width)
    manifest=dest/'cuts.json'
    if manifest.exists():
        if json.loads(manifest.read_text())!=config:raise ValueError('Different render settings or sources. Use a new folder.')
    else:manifest.write_text(json.dumps(config))
    print(stamp(),browser.version,args.width,args.fps,args.samples,flush=True)
    for i,shot in enumerate(info['cuts']):
        if args.shots and i not in args.shots:continue
        count=shot['seconds']*args.fps or 3
        start=shot['at']*args.fps if args.fps else i*3
        began=time.perf_counter()
        made=0
        for k in range(min(count,args.limit or count)):
            file=dest/f'{start+k:05d}.jpg'
            if file.exists():continue
            if time.time()>=end:raise TimeoutError('End of render window')
            if disk_usage(dest).free<12*1024**3:raise OSError('Less than 12 GiB available')
            frame=base64.b64decode(page.evaluate('([i,k])=>window.take(i,k)',[i,k]),validate=True)
            if not frame.startswith(b'\xff\xd8') or not frame.endswith(b'\xff\xd9'):raise ValueError(file)
            temp=file.with_suffix('.unfinished.jpg')
            temp.write_bytes(frame)
            temp.replace(file)
            made+=1
            if made==1 or made%60==0:print(stamp(),file.name,len(frame),flush=True)
        if made:
            print(json.dumps(dict(at=stamp(),shot=i,title=shot['title'],frames=made,
                msPerFrame=round(1000*(time.perf_counter()-began)/made))),flush=True)
    browser.close()
