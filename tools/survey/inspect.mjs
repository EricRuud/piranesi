// Expose each playable link at the entrance, on the move and after a few
// seconds. Use both shoulder lenses with identical keyboard input, including
// the walk's chosen weather clock, lamp, tide and live grip transitions.
// node tools/survey/inspect.mjs <output> [long edge] [walk names ...]
import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync,mkdirSync,readFileSync,writeFileSync,existsSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import assert from 'node:assert/strict'
import {passages} from '../../src/passages.js'
const [out,long='1920',...only]=process.argv.slice(2)
assert.ok(out&&Number(long)>=384)
const dest=resolve(out)
const end=Date.parse(process.env.SURVEY_DEADLINE||'')||Infinity
const dir=mkdtempSync(join(tmpdir(),'inspect-walks-'))
const walks=only.length?only:Object.keys(passages)
const times=[0,.56,1.42,3.2,6.7,12.4]
const length=Number(process.env.SURVEY_SECONDS||times.at(-1))
const sampleEvery=Number(process.env.SURVEY_CADENCE||0)
if(sampleEvery){
   assert.ok(sampleEvery>0&&sampleEvery<=24)
   const steps=Math.round(sampleEvery*length)
   times.splice(0,times.length,...Array.from({length:steps+1},(_,i)=>i/sampleEvery))
}
const grasp=new Set(['FirstClimb','Carving','GreatApe','Cleft','WallReturn','Ruins','BridgeWalk','TwoStoreys','DomeWalk','NarrowWalk','ArcadeWalk','SeaStairs','SunHand'])
const act=new Set(['ArchWalk','RailVault','Shaft','LanternStair','Suspended','SunDoor','SixTurns'])
const rest=new Set(['Impact','Scull','RiverMouth','Cistern','Soundings','Deluge','RingOfHours','TideOrgan'])
function controls(name,n){
 const start=n===1
 const leap=name==='Ascent'&&n>0&&times[n-1]>=.53&&times[n-2]<.53
 const action=leap||start&&act.has(name)
 const grapple=grasp.has(name)
 const forward=+(n>0&&!grapple&&!rest.has(name)&&!(name==='RailVault'&&n>1))
 return {action,grapple,forward,live:true,seconds:n?times[n]-times[n-1]:0}
}
try{
 mkdirSync(dest,{recursive:true})
 for(const portrait of [false,true]){
    const lens=portrait?'tall':'wide'
    const [w,h]=portrait?[Math.round(+long*9/16),+long]:[+long,Math.round(+long*9/16)]
    for(const [i,name] of walks.entries()){
       if(Date.now()>=end)throw Error('Exposure deadline passed')
       const p=passages[name]
       const queue=times.map((t,n)=>({
          // The aspect ratio selects the portrait lens. capture.portrait
          // is the separate, player-triggered close view of the face.
          file:join(dest,lens+'-'+name+'-'+n+'.jpg'),resume:n>0,
          args:[p.address??p.hall,...p.from,(p.phase??14)+t,(p.clock??8)+t],
          input:controls(name,n)
       }))
       const record=join(dest,lens+'-'+name+'.json')
       if(existsSync(record)&&queue.every(q=>existsSync(q.file))){
          const saved=JSON.parse(readFileSync(record))
          assert.deepEqual(saved.map(f=>f.shot),JSON.parse(JSON.stringify(queue)),'Choose a fresh output path when changing shots')
          continue
       }
       const env={...process.env,SURVEY_WIDTH:String(w),SURVEY_HEIGHT:String(h),
          SURVEY_LAMP:p.lamp?'1':'0',SURVEY_TMP:dir,SURVEY_CAST:'[{}]',SURVEY_PLAY:'1'}
       writeFileSync(join(dir,'queue.json'),JSON.stringify(queue))
       execFileSync(process.execPath,['tools/survey/scene.mjs','sequence'],{env})
       const {frames}=JSON.parse(readFileSync(join(dir,'shot.json')))
       const entries=frames.map(({eye,walker,meshes,reflect,time,phase,bank},j)=>{
          assert.ok([...eye,...walker].every(Number.isFinite))
          const length=Math.hypot(...eye.map((v,k)=>v-walker[k]))
          assert.ok(length>0&&length<22,name+' camera '+length)
          return {eye,walker,time,phase,bank,reflect,draws:meshes.filter(m=>m[5]&4).length,shot:queue[j]}
       })
       writeFileSync(record,JSON.stringify(entries))
       execFileSync('python3',['tools/survey/render.py'],{env})
       console.log(new Date().toISOString(),lens,i+1,'/',walks.length,name)
    }
 }
}finally{rmSync(dir,{recursive:true,force:true})}
