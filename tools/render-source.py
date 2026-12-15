"""Make a small source tree for the static Render Blueprint. No local config."""
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile
base=Path(__file__).resolve().parents[1]
files=['assets/folios.bin','index.html','style.css','render.yaml','package.json','tools/build.mjs',
       'views/index.html','views/ink.html','tools/plates.html','tools/publish.mjs','tools/survey/views.mjs','vendor/THREE-LICENSE']
for spec in ['assets/*.gz','assets/*.svg','assets/*.jpg','assets/overrides/*.glb',
             'vendor/**/*.js','src/*.js','views/*.jpg','test/*.test.js']:
    files.extend(sorted(str(p.relative_to(base)) for p in base.glob(spec) if not p.is_symlink() and p.name not in ('relief.jpg','leaves.gz')))
with ZipFile(base/'Render Source.zip','w',ZIP_DEFLATED,compresslevel=2) as out:
    for name in files:out.write(base/name,name)
with ZipFile(base/'Render Source.zip') as out:
    assert out.testzip() is None
    print(len(out.namelist()),'checked source files')
