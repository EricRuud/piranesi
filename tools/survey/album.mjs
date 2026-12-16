// Render the illustrated index from the live shoulder camera. Run from
// the project root. Inspect paths.jpg before putting it in assets.
import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync,mkdirSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
import {passages} from '../../src/passages.js'
import {itineraries} from '../../src/excursions.js'
const dest=resolve(process.argv[2])
mkdirSync(dest,{recursive:true})
const names=itineraries.flatMap(([,names])=>names)
assert.deepEqual([...names].sort(),Object.keys(passages).sort())
const when={
 FirstClimb:1.2,Carving:4,GreatApe:0,Cleft:3.5,WallReturn:2,Ruins:5,BridgeWalk:7,
 Ascent:.5,ArchWalk:2.5,RailVault:.6,TwoStoreys:7,DomeWalk:12,NarrowWalk:6,ArcadeWalk:8,
 SeaStairs:2,Impact:2.57,Scull:.51,Soundings:5,LanternStair:1.3,
 CloudHall:19,SunHand:6.5,WhaleEye:1.66,SixTurns:2
}
const climb=new Set([...names.slice(0,7),...names.slice(10,14),'SunHand','SeaStairs'])
const latch=new Set(['LanternStair','SixTurns','RailVault','ArchWalk'])
const queue=names.map((name,i)=>{
 const p=passages[name],t=when[name]||0
 const forward=+(t>0&&!climb.has(name)&&!['RailVault','Impact','Scull','Soundings'].includes(name))
 return {file:join(dest,i+'.jpg'),args:[p.address??p.hall,...p.from,(p.phase??14)+t,(p.clock??8)+t],
    input:{live:true,seconds:t,action:latch.has(name),grapple:climb.has(name),forward}}
})
const dir=mkdtempSync(join(tmpdir(),'walk-plates-'))
try{
 for(const lamp of [false,true]){
    const env={...process.env,SURVEY_WIDTH:'1344',SURVEY_OUTPUT_WIDTH:'448',SURVEY_LAMP:String(+lamp),
       SURVEY_QUALITY:'97',SURVEY_PLAY:'1',SURVEY_CAST:'[{}]',SURVEY_TMP:dir}
    writeFileSync(join(dir,'queue.json'),JSON.stringify(queue.filter((q,i)=>!!passages[names[i]].lamp===lamp)))
    execFileSync(process.execPath,['tools/survey/scene.mjs','sequence'],{env,stdio:'inherit'})
    execFileSync('python3',['tools/survey/render.py'],{env,stdio:'inherit'})
 }
 execFileSync('ffmpeg',['-v','error','-y','-i',join(dest,'%d.jpg'),'-vf','tile=7x7,format=yuvj420p','-frames:v','1','-q:v','4',join(dest,'paths.jpg')],{stdio:'inherit'})
}finally{rmSync(dir,{recursive:true,force:true})}
