// A slow dolly and pan through silhouettes, fluting, stone joints and hatching.
// Freeze wind and water. Compare the CHANGE in the native plate to that of
// a supersampled reference, so a soft, stationary smear cannot win by default.
// node tools/survey/shimmer.mjs output 864 3 32 [walk names ...]
import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync,mkdirSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import assert from 'node:assert/strict'
import {passages} from '../../src/passages.js'
const [out,width='864',scale='3',length='32',...only]=process.argv.slice(2)
const walks=only.length?only:['SunDoor','SixTurns','Meridian','RingOfHours','DayBearer','HighOrchard','WindLoom','Firmament','RoseWindow','WhaleEye','TideOrgan','Soundings','FirstClimb','Carving','Deluge']
const size=Number(width),factor=Number(scale),n=Number(length)
assert.ok(size>=320&&size%16===0&&Number.isInteger(factor)&&factor>1&&Number.isInteger(n)&&n>4&&n<=120)
const dest=resolve(out)
const dir=mkdtempSync(join(tmpdir(),'edge-survey-'))
const end=Date.parse(process.env.SURVEY_DEADLINE||'')||Infinity
try{
 mkdirSync(dest,{recursive:true})
 for(const name of walks){
   const p=passages[name]
   const [x,y,z,pitch,yaw]=p.from
   const queue=Array.from({length:n},(_,i)=>{
      const d=(i-(n-1)/2)*.013
      return {args:[p.address??p.hall,x+Math.cos(yaw)*d,y+1.65,z-Math.sin(yaw)*d,
         pitch-.014*d,yaw-.039*d,p.phase??14,p.clock??8],file:join(dest,name+'-'+i+'.jpg')}
   })
   const env={...process.env,SURVEY_WIDTH:width,SURVEY_TMP:dir,SURVEY_LAMP:p.lamp?'1':'0',SURVEY_QUALITY:'100'}
   writeFileSync(join(dir,'queue.json'),JSON.stringify(queue))
   execFileSync(process.execPath,['tools/survey/scene.mjs','sequence'],{env})
   // Render the same inputs without history for a paired comparison.
   // Both variants are judged against the identical reference image.
   if(process.env.SURVEY_PAIR==='1'){
      execFileSync('python3',['tools/survey/render.py'],{stdio:'inherit',env:{...env,
         SURVEY_AA:'0',SURVEY_CONTROL:'1'}})
   }
   for(const reference of [false,true]){
      if(Date.now()>=end)throw Error('End of motion survey')
      execFileSync('python3',['tools/survey/render.py'],{stdio:'inherit',env:{...env,
         SURVEY_WIDTH:String(size*(reference?factor:1)),SURVEY_OUTPUT_WIDTH:width,
         SURVEY_REFERENCE:reference?'1':'0',SURVEY_AA:reference?'0':process.env.SURVEY_AA||'1'}})
   }
   console.log(new Date().toISOString(),name,n,size,factor)
 }
 writeFileSync(join(dest,'takes.json'),JSON.stringify({walks,size,factor,n}))
}finally{rmSync(dir,{recursive:true,force:true})}
