import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync,mkdirSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {resolve,join} from 'node:path'
import {views} from './views.mjs'
const [dest,...names]=process.argv.slice(2)
if(!dest)throw new Error('Specify an output directory and optional view names')
const dir=mkdtempSync(join(tmpdir(),'house-survey-'))
try{
  mkdirSync(dest,{recursive:true})
  const selected=names.length?names:Object.keys(views)
  const batch=Number(process.env.SURVEY_BATCH||1)
  if(!Number.isSafeInteger(batch)||batch<1)throw Error('Expected a positive batch size')
  for(let i=0;i<selected.length;i+=batch){
    const group=selected.slice(i,i+batch)
    const queue=group.map(view=>{
      if(!views[view])throw new Error('Unknown view '+view)
      return {args:views[view],file:resolve(dest,view+'.jpg')}
    })
    writeFileSync(join(dir,'queue.json'),JSON.stringify(queue))
    const env={...process.env,SURVEY_TMP:dir}
    execFileSync(process.execPath,['tools/survey/scene.mjs','sequence'],{env,stdio:'inherit'})
    execFileSync('python3',['tools/survey/render.py'],{env,stdio:'inherit'})
    console.log(new Date().toISOString(),group.join(' '))
  }
}finally{rmSync(dir,{force:true,recursive:true})}
