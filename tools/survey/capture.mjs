import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync,mkdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {resolve,join} from 'node:path'
import {views} from './views.mjs'
const [dest,...names]=process.argv.slice(2)
if(!dest)throw new Error('Specify an output directory and optional view names')
const dir=mkdtempSync(join(tmpdir(),'house-survey-'))
try{
  mkdirSync(dest,{recursive:true})
  const selected=names.length?names:Object.keys(views)
  for(const view of selected){
    if(!views[view])throw new Error('Unknown view '+view)
    const env={...process.env,SURVEY_TMP:dir,SURVEY_OUT:resolve(dest,view+'.jpg')}
    execFileSync(process.execPath,['tools/survey/scene.mjs',view],{env,stdio:'inherit'})
    execFileSync('python3',['tools/survey/render.py'],{env,stdio:'inherit'})
    console.log(new Date().toISOString(),view)
  }
}finally{rmSync(dir,{force:true,recursive:true})}
