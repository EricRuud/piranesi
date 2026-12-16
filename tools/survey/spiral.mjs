// Test a continuous ascent, a pause on the seventh landing and a descent
// into the sea. Render the actual shoulder camera through two cloud passages.
// node tools/survey/spiral.mjs <folder> [samples-per-second] [width] [bay X] [bay Z]
// Use -39 -6 to take the 264 metre stair through all three landings.
import {execFileSync} from 'node:child_process'
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
import {passages} from '../../src/passages.js'
import {hall,localTide} from '../../src/atlas.js'
const [dest,cadence='3',width='960',x='-1',z='-3']=process.argv.slice(2)
const rate=Number(cadence),dt=1/rate
assert.ok(dest&&Number.isInteger(rate)&&rate>=1&&rate<=12)
const dir=mkdtempSync(join(tmpdir(),'stair-light-'))
const env={...process.env,SURVEY_WIDTH:width,SURVEY_TMP:dir,SURVEY_PLAY:'1',SURVEY_CAST:'[{}]'}
try{
 mkdirSync(dest,{recursive:true})
 const shots=[]
 const grand=+x===-39&&+z===-6
 const room=[+x,+z,grand?7:0]
 const from=grand?passages.SixTurns.from:passages.LanternStair.from
 const up=grand?155:49.5,rest=3,back=grand?155:54
 // Keep the clock of the sea at low water so the submerged return can be
 // compared with the same landing on the outbound leg.
 for(let j=0;j<=(up+rest+back)*rate;j++){
    const t=j/rate
    const input={live:true,action:j===0,forward:t<=up?1:t<=up+rest?0:-1,sprint:true,seconds:j?dt:0}
    shots.push({file:resolve(dest,String(j).padStart(5,'0')+'.jpg'),resume:j>0,
       args:[room,...from,14,t],input})
 }
 writeFileSync(join(dir,'queue.json'),JSON.stringify(shots))
 execFileSync(process.execPath,['tools/survey/scene.mjs','sequence'],{env,stdio:'inherit'})
 const {frames}=JSON.parse(readFileSync(join(dir,'shot.json')))
 const path=frames.map(({eye,walker,time,bank,rain,meshes,reflect})=>({eye,feet:walker.slice(0,3),time,bank,rain,
    draws:meshes.filter(m=>m[5]&4).length,reflect}))
 writeFileSync(join(dest,'steps.json'),JSON.stringify(path))
 let jump=0,peak=0,near=Infinity,maxDraws=0
 const crossings=[]
 for(const [i,f] of path.entries()){
    const distance=(a,b)=>Math.hypot(...a.map((v,j)=>v-b[j]))
    if(i)jump=Math.max(jump,distance(f.eye,path[i-1].eye))
    near=Math.min(near,distance(f.eye,f.feet));peak=Math.max(peak,f.feet[1])
    maxDraws=Math.max(maxDraws,f.draws)
    const n=Math.floor((f.feet[1]+.06)/12)
    if(n!==crossings.at(-1))crossings.push(n)
    assert.ok(f.eye.every(Number.isFinite)&&f.feet.every(Number.isFinite))
 }
 console.log('path',JSON.stringify({room,rate,peak,jump,near,maxDraws,crossings}))

 const [px,py,pz]=path.at(-1).feet
 if(grand){
    const asc=Array.from({length:23},(_,j)=>j+7)
    assert.deepEqual(crossings,[...asc,...asc.slice(0,-1).reverse()])
    assert.ok(peak===348&&py===84)
    for(const {feet:[x,,z]} of path)assert.ok(Math.abs(Math.hypot(x-room[0]*48,z-room[1]*48)-19)<.002)
 }else{
    assert.deepEqual(crossings,[0,1,2,3,4,5,6,7,6,5,4,3,2,1,0,-1])
    const water=localTide(14,hall(+x,+z,-1),{x:px,y:py,z:pz})
    assert.ok(py<water.height-.7)
 }
 assert.ok(near>1.18&&jump<4+dt*18)
 if(!process.env.SURVEY_PATH_ONLY)execFileSync('python3',['tools/survey/render.py'],{env,stdio:'inherit'})
}finally{rmSync(dir,{recursive:true,force:true})}
