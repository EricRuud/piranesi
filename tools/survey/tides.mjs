// Cross the three tidal bores from a floating observer's eye. This is also
// a visual regression test of the control path and the underwater transition.
import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync,mkdirSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {resolve,join} from 'node:path'
import {tide} from '../../src/atlas.js'
const [dest,start=0,end=180,step=1]=process.argv.slice(2)
if(!dest)throw new Error('Specify output directory and optional start end timestep')
const dir=mkdtempSync(join(tmpdir(),'house-tides-'))
try{
  mkdirSync(dest,{recursive:true})
  const shots=[],queue=[]
  for(let t=Number(start),i=0;t<=Number(end)+.000001;t+=Number(step),i++){
    const w=tide(t,'tides')
    const y=Math.max(2.13,w.height+.96+.046*Math.sin(t*2.38))
    const file=String(i).padStart(4,'0')+'.jpg'
    const args=[0,-.35,y,14.5,.045,0,t,t]
    queue.push({args,file:resolve(dest,file)})
    shots.push({file,args,tide:w})
  }
  const env={...process.env,SURVEY_WIDTH:process.env.SURVEY_WIDTH||'960',SURVEY_TMP:dir}
  while(queue.length){
    writeFileSync(join(dir,'queue.json'),JSON.stringify(queue.splice(0,40)))
    execFileSync(process.execPath,['tools/survey/scene.mjs','sequence'],{env,stdio:'inherit'})
    execFileSync('python3',['tools/survey/render.py'],{env,stdio:'inherit'})
  }
  writeFileSync(join(dest,'shots.json'),JSON.stringify(shots))
}finally{rmSync(dir,{force:true,recursive:true})}
