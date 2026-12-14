// Render walking, the running catch, a mantle and swimming with the live
// controller. Write isolated contacts as mono PCM for timing comparisons.
import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync,mkdirSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {resolve,join} from 'node:path'
import {contactSample} from '../../src/contacts.js'
import {tide} from '../../src/atlas.js'

const dest=process.argv[2]
if(!dest)throw Error('Provide a directory for the 24 fps sequence')
const fps=24,hz=48000
const shots=[],hits=[]
const dir=mkdtempSync(join(tmpdir(),'house-movement-'))
const env={...process.env,SURVEY_WIDTH:process.env.SURVEY_WIDTH||'960',SURVEY_TMP:dir,SURVEY_PLAY:'1',SURVEY_CAST:'[{}]'}
const cuts=[
 [60,[3.52,0,-15.6,14],(i,t)=>[-.055+.18*Math.min(1,Math.max(0,(t-.71)*2.7)),{forward:1,action:i===17}]],
 [42,[3.52,22.29,-19.196,14],(i,t)=>[.125-.22*Math.min(1,t*.67),{forward:t<1?1:0,action:i===0}]],
 [66,[-.35,tide(102,'tides').height-1.214,14.5,102],(i,t)=>[-.086,{forward:t>.38?1:0}]]
]
try{
 mkdirSync(dest,{recursive:true})
 for(const [n,[x,y,z,phase],sample] of cuts){
   const queue=[]
   for(let i=0;i<n;i++){
     const [pitch,input]=sample(i,i/fps)
     const file=String(shots.length).padStart(4,'0')+'.jpg'
     const t=shots.length/fps
     const args=[0,x,y,z,pitch,0,phase,t]
     queue.push({file:resolve(dest,file),args,resume:i>0,input:{seconds:i?1/fps:0,...input}})
     shots.push({file,args})
   }
   writeFileSync(join(dir,'queue.json'),JSON.stringify(queue))
   const log=execFileSync(process.execPath,['tools/survey/scene.mjs','sequence'],{env,encoding:'utf8'})
   for(const line of log.split('\n'))if(line.startsWith('contact '))hits.push(JSON.parse(line.slice(8)))
   execFileSync('python3',['tools/survey/render.py'],{env,stdio:'inherit'})
 }
 const samples=new Float32Array(hz*shots.length/fps)
 for(const [i,{time,grip,water,swimming,force}] of hits.entries()){
    const data=contactSample(hz,grip?'grip':swimming?'swim':water?'wade':'walk',i%10)
    const at=Math.round(hz*time)
    for(let j=0;j<data.length&&at+j<samples.length;j++)samples[at+j]+=data[j]*Math.min(1.27,force)*.62
 }
 writeFileSync(join(dest,'shots.json'),JSON.stringify(shots))
 writeFileSync(join(dest,'hits.json'),JSON.stringify(hits))
 writeFileSync(join(dest,'steps.f32'),Buffer.from(samples.buffer))
}finally{rmSync(dir,{recursive:true,force:true})}
