// Three short, real-time camera studies of an arch, the dish and a tidal bore.
import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync,mkdirSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {resolve,join} from 'node:path'
import {tide} from '../../src/atlas.js'
import {plates} from '../../src/plates.js'

const dest=process.argv[2]
if(!dest)throw Error('Provide a directory for the 24 fps sequence')
const dir=mkdtempSync(join(tmpdir(),'house-ink-'))
const shots=[],fps=24
const env={...process.env,SURVEY_WIDTH:process.env.SURVEY_WIDTH||'1056',SURVEY_TMP:dir}
const paths=process.env.SURVEY_BREAKERS?[
  t=>[0,-.35,2.14,14.5,-.242,0,58.48+t,7.1+t],
  t=>[0,8.14,2.6,12.56,-.178,.921,87.46+t,6.2+t],
  t=>[0,-.35,tide(110.65+t,'tides').height+1.07,14.5,-.119,0,110.65+t,7.8+t]
]:[
  t=>[plates.Guardians[1][0],-.22+.22*t,2.12+.024*Math.sin(t*2),6.13+t*.295,.245+.016*t,Math.PI,72+t,7.8+t],
  t=>[plates.Overflow[1][0],-.59+.34*t,5.23+.23*t,4.51-.26*t,.012-.035*t,-.13+.086*t,21+t,7.8+t],
  t=>[plates.Surge[1][0],-.35+.09*t,tide(114.2+t,'tides').height+1.06+.045*Math.sin(t*2.38),14.5-.18*t,.055,0,114.2+t,6.3+t]
]
try{
  mkdirSync(dest,{recursive:true})
  for(const [cut,path] of paths.entries()){
    const queue=[]
    for(let frame=0;frame<fps*2;frame++){
      const file=String(shots.length).padStart(4,'0')+'.jpg'
      const args=path(frame/fps)
      queue.push({file:resolve(dest,file),args})
      shots.push({file,cut,args})
    }
    writeFileSync(join(dir,'queue.json'),JSON.stringify(queue))
    execFileSync(process.execPath,['tools/survey/scene.mjs','sequence'],{env,stdio:'inherit'})
    execFileSync('python3',['tools/survey/render.py'],{env,stdio:'inherit'})
  }
  writeFileSync(join(dest,'shots.json'),JSON.stringify(shots))
}finally{rmSync(dir,{force:true,recursive:true})}
