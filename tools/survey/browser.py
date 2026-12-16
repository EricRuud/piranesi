"""Make Chrome reference renders of the local game, including the HUD.

Start the loopback preview first. Use --offline to check The House.html.
python3 tools/survey/browser.py /tmp/previews SixTurns SouthernSky --tall
"""
import argparse
from html import escape
import json
import os
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
from PIL import Image, ImageStat

args=argparse.ArgumentParser(description=__doc__)
args.add_argument('folder',type=Path)
args.add_argument('names',nargs='*')
args.add_argument('--offline',action='store_true')
args.add_argument('--tall',action='store_true')
args.add_argument('--evening',action='store_true',help='Choose golden hour from the Table of Tides')
args.add_argument('--book',action='store_true',help='Open the field book in the local preview')
args.add_argument('--album',action='store_true',help='Open the illustrated index at a walk')
args.add_argument('--write',action='store_true',help='Check a personal note after a reload in the test profile')
args.add_argument('--chrome',default=os.environ.get('CHROME','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'))
options=args.parse_args()
if options.write or options.album:options.book=True
if options.book and options.offline:args.error("the book input test needs the local preview")
if options.evening and (options.book or options.offline):args.error("golden hour uses the local gameplay preview")
options.folder.mkdir(parents=True,exist_ok=True)
walks=json.loads(subprocess.check_output(['node','--input-type=module','-e',
    "import {passages} from './src/passages.js';console.log(JSON.stringify(Object.keys(passages)))"]))
names=options.names or walks
assert all(n in walks+['Westward','Bed'] for n in names)
width,height=(390,844) if options.tall else (1260,787)
root=Path('The House.html').resolve().as_uri() if options.offline else 'http://127.0.0.1:3000/'
prefix=('offline-' if options.offline else 'preview-')+('tall-' if options.tall else 'wide-')
if options.book:prefix+='album-' if options.album else 'write-' if options.write else 'book-'
if options.evening:prefix+='sunset-'
with TemporaryDirectory(prefix='house-chrome-') as tmp, TemporaryDirectory(dir='views',prefix='render-') as pages:
    seen=set()
    for name in names:
        out=options.folder.resolve()/(prefix+name+'.png')
        if out.exists():continue
        url=root+('#'+name if name!='Bed' else '')
        # A desktop window on macOS has a minimum layout width even
        # when Chrome crops its PNG to a smaller size. Give the game
        # an actual phone-width viewport within the headless window.
        if options.tall or options.book or options.evening:
            wrapper=Path(tmp if options.offline else pages)/(name+'.html')
            inputs="""
            <script>
            const frame=document.querySelector('iframe');
            let checking=false;
            frame.onload=()=>{
                const proxy=frame.contentWindow;
                const ready=setInterval(()=>{
                    if(proxy.document.querySelector('#loading'))return;
                    clearInterval(ready);
                    if(EVENING){
                        const doc=proxy.document;
                        doc.querySelector('#water').click();
                        const light=doc.querySelector('#evening');
                        if(!doc.querySelector('#book').open||light.getAttribute('aria-pressed')!=='false'){
                            document.body.replaceChildren();return;
                        }
                        light.click();
                        if(light.getAttribute('aria-pressed')!=='true'){
                            document.body.replaceChildren();return;
                        }
                        doc.querySelector('#book').close();
                        return;
                    }
                    if(OPEN_ALBUM){
                        proxy.document.querySelector('#help').click();
                        const menu=proxy.document.querySelector('#album');
                        menu.open=true;
                        setTimeout(()=>menu.scrollIntoView({block:'center'}),180);
                        return;
                    }
                    proxy.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyN',key:'n'}));
                    proxy.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyN',key:'n'}));
                    if(!WRITE_NOTE)return;
                    const entry=proxy.document.querySelector('#margin');
                    const note='A feather blew in through the opening and landed on the gilding.';
                    if(!checking){
                        checking=true;
                        entry.value=note;
                        entry.dispatchEvent(new Event('input'));
                        proxy.location.reload();
                    }else{
                        if(entry.value!==note||!proxy.document.querySelector('#writing').open){
                            document.body.replaceChildren();
                            return;
                        }
                        entry.scrollIntoView({block:'center'});
                    }
                },60);
            };
            </script>"""
            inputs=inputs.replace("OPEN_ALBUM",json.dumps(options.album)).replace("WRITE_NOTE",json.dumps(options.write))
            inputs=inputs.replace("EVENING",json.dumps(options.evening)) if options.book or options.evening else ''
            wrapper.write_text(f'<!doctype html><style>body{{margin:0}}iframe{{border:0}}</style>'
                               f'<iframe width="{width}" height="{height}" src="{escape(url)}"></iframe>'+inputs)
            url=wrapper.resolve().as_uri() if options.offline else root+wrapper.resolve().relative_to(Path.cwd()).as_posix()
        # The browser runs its own document and render loop. Leave the
        # normal profile, saved discoveries and settings out of the test.
        command=[options.chrome,'--headless','--user-data-dir='+tmp,'--no-first-run',
            '--no-default-browser-check','--disable-background-networking','--disable-sync',
            '--disable-extensions','--hide-scrollbars','--mute-audio',
            f'--window-size={width},{height}','--virtual-time-budget=5000',
            '--screenshot='+str(out),url]
        result=subprocess.run(command,capture_output=True,timeout=95)
        if result.returncode or not out.is_file():
            raise RuntimeError(name+' '+result.stderr.decode(errors='replace')[-1100:])
        with Image.open(out) as image:
            assert image.width>=width and image.height>=height
            interior=image.convert('L').crop((width//5,height//5,4*width//5,4*height//5))
            stats=ImageStat.Stat(interior)
            assert stats.stddev[0]>2,(name,'blank interior')
            key=interior.resize((12,24)).tobytes()
            assert key not in seen,(name,'duplicate frame or loader')
            seen.add(key)
            print(name,image.size,round(stats.mean[0],2),round(stats.stddev[0],2),flush=True)
