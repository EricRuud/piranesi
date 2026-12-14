// Render the same poses as the optional browser tour. Example from the root:
// SURVEY_WIDTH=1280 node tools/survey/walk.mjs /tmp/house-walk 3
// Set SURVEY_FPS=24 for a contiguous sequence. Optionally pass a first and last clip.
import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync,mkdirSync,existsSync,renameSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {resolve,join} from 'node:path'
import {passages,pose} from '../../src/walk.js'
const [dest,samples=3,start=0,end=passages.length-1]=process.argv.slice(2)
if(!dest)throw new Error('Specify an output directory, samples per shot, optional first and last shot')
const fps=Number(process.env.SURVEY_FPS||0)
const dir=mkdtempSync(join(tmpdir(),'house-walk-'))
try{
  mkdirSync(dest,{recursive:true})
  let frame=0
  for(const [i,[label,,duration]] of passages.entries()){
    const count=fps?Math.round(duration*fps):Number(samples)
    if(i<Number(start)||i>Number(end)){frame+=count;continue}
    console.log(new Date().toISOString(),i,label,frame)
    const track=[],queue=[]
    for(let j=0;j<count;j++,frame++){
       const elapsed=fps?j/fps:duration*j/Math.max(1,count-1)
       const args=pose(i,elapsed)
       const file=String(frame).padStart(5,'0')+'.jpg'
       const target=resolve(dest,file)
       track.push({file,args})
       if(existsSync(target))continue
       if(Date.now()>Date.parse(process.env.SURVEY_DEADLINE))throw Error("End of render window")
       queue.push({file:target,args})
    }
    const env={...process.env,SURVEY_STOP:String(i),SURVEY_TMP:dir}
    if(queue.length){
      writeFileSync(join(dir,'queue.json'),JSON.stringify(queue))
      execFileSync(process.execPath,['tools/survey/scene.mjs','sequence'],{env,stdio:'inherit'})
      execFileSync('python3',['tools/survey/render.py'],{env,stdio:'inherit'})
    }
    writeFileSync(resolve(dest,'track-'+i+'.json'),JSON.stringify(track))
  }
}finally{rmSync(dir,{force:true,recursive:true})}
