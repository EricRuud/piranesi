// A long-running, reproducible CPU traversal of the real streamed scene.
// node --expose-gc tools/survey/endurance.mjs <ISO deadline> [seed] [--distant]
// Progress is newline-delimited JSON. Keep the last sample on interruption.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import * as T from '../../vendor/three.module.min.js'
import {loadStone,replacements} from '../../src/load.js'
import {setupLight} from '../../src/light.js'
import {hall,address} from '../../src/atlas.js'
import {axis,volume} from '../../src/reaches.js'
import {rise,plan} from '../../src/vertical.js'
import {inFrame} from '../../src/frame.js'
import {world} from '../../src/house.js'
import {faces} from '../../src/travellers.js'
import {expedition} from '../../src/expedition.js'
import {traversal} from '../../src/traversal.js'
import {passages} from '../../src/passages.js'
const deadline=Date.parse(process.argv[2]),seed=Number(process.argv[3]||27)
assert.ok(Number.isFinite(deadline)&&Number.isInteger(seed),'Supply ISO deadline and optional integer seed')
const distant=process.argv.includes('--distant')
let remote=0,s=seed
const random=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)
const log=info=>console.log(JSON.stringify({at:new Date().toISOString(),...info}))
log({event:'start',seed,distant,deadline:new Date(deadline).toISOString()})
global.window={assets:{}}
global.document={createElement:()=>({getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})}
global.ProgressEvent??=class{}
for(const name of fs.readdirSync('assets',{recursive:true}))if(/\.(gz|glb)$/.test(name)&&!name.includes('leaves'))
 window.assets[name]='data:application/octet-stream;base64,'+fs.readFileSync('assets/'+name).toString('base64')
T.TextureLoader.prototype.loadAsync=async()=>new T.Texture()
const scene=new T.Scene(),camera=new T.PerspectiveCamera(52,1.6,.065,245)
await loadStone();await replacements();await setupLight(scene)
const space=world(scene),walker=expedition(scene,await faces(),space),path=traversal(walker)
const starts=Object.entries(passages).filter(([,p])=>p.address)
let frames=0,changes=0,journeys=0,maxMeshes=0,maxInstances=0,peakEntry=0,last=0,steps=[],current
function report(event){
 global.gc?.()
 const {rss,heapUsed,arrayBuffers}=process.memoryUsage()
 steps.sort((a,b)=>a-b)
 log({event,journeys,remote,frames,changes,maxMeshes,maxInstances,peakEntryMs:+peakEntry.toFixed(2),
   p95FrameMs:steps.length?+steps[Math.floor(.95*steps.length)].toFixed(3):null,
   heapMiB:Math.round(heapUsed/1048576),buffersMiB:Math.round(arrayBuffers/1048576),rssMiB:Math.round(rss/1048576),state:s})
 steps=[];last=Date.now()
}
function enter(h){
 const before=performance.now()
 space.enter(h);current=h;changes++
 peakEntry=Math.max(peakEntry,performance.now()-before)
 let meshes=0,count=0
 scene.traverse(o=>{if(o.isInstancedMesh){meshes++;count+=o.count}})
 maxMeshes=Math.max(maxMeshes,meshes);maxInstances=Math.max(maxInstances,count)
 assert.ok(meshes<3600&&count<110000,address(h)+' runaway geometry')
}
function fingerprint(h){
 enter(h)
 const hits=[]
 for(const [x,z] of [[10,21.8],[0,0],[18.8,-4],[-10,-10],[4,8]]){
   const ray=space.surfaces().cast(x,h.storey*rise+2,z,0,-1,0,20)
   hits.push(ray?Number(ray.y.toFixed(3)):null)
 }
 return JSON.stringify([plan(h).slabs,hits])
}
function exercise(walk){
 const [name,p]=walk,[x,y,z,pitch,yaw]=p.from
 const dt=1/[15,24,30,60,90][Math.floor(random()*5)]
 const phase=journeys%3?p.phase??14:random()*180
 path.reset();enter(hall(...p.address));walker.start(current,x,z,yaw,y,phase)
 let view={pitch,yaw}
 if(walker.near(yaw)==='stairs')path.act(yaw,pitch,'press')
 const count=Math.round((7+random()*12)/dt)
 for(let i=0;i<count&&Date.now()<deadline;i++){
    const now=performance.now(),t=i*dt,clock=(phase+t)%180
    const turn=t>3&&t<5?Math.cos(t+journeys)*dt:0
    const result=path.move(dt,{yaw:view.yaw+turn,pitch:view.pitch,look:!!turn,phase:clock,time:t,
      collision:space.collide,change:enter,forward:t<6?1:t<9?0:-1,right:t>10?.25:0,
      sprint:journeys%2===0,dive:t>5&&t<8,grapple:name==='SunHand'&&t<7})
    view=result
    if(i%8===0)space.adjust(walker.foot,undefined,t,clock)
    walker.pose(t,camera,view.yaw,view.pitch,space.clip,clock)
    assert.ok(Number.isFinite(walker.foot.lengthSq()+camera.position.lengthSq()+view.yaw+view.pitch),name+' '+address(current))
    assert.ok(camera.position.distanceTo(walker.foot)<24,name+' camera discontinuity')
    if(frames++%7===0)steps.push(performance.now()-now)
 }
}
try{
 while(Date.now()<deadline){
    const far=distant&&journeys%11===1&&journeys%3!==0
    const n=far?Math.floor(random()*2e6)-1000000:Math.floor(random()*401)-200
    const district=far?100000+Math.floor(random()*900000):journeys%2?Math.floor(random()*1400):0
    const h=journeys%3===0?hall(-7+Math.floor(random()*5),-7+Math.floor(random()*5),n):
       hall(axis(district)-3+Math.floor(random()*7),-9+Math.floor(random()*7),journeys%4?n:volume(n))
    const before=fingerprint(h)
    if(far){
       // Check the actual streamed root, not just a standalone camera.
       const centre=new T.Vector3(h.x*48,h.storey*rise,h.z*48)
       const group=scene.children.find(g=>g.position.x===centre.x&&g.position.z===centre.z)
       assert.ok(group)
       inFrame(scene,centre,offset=>{
          scene.updateMatrixWorld()
          assert.ok(offset&&centre.clone().sub(offset).length()<8900)
          const at=new T.Vector3().setFromMatrixPosition(group.matrixWorld).add(offset)
          assert.ok(at.distanceTo(group.position)<.0001)
       })
       assert.ok(scene.position.lengthSq()===0)
       remote++
    }
    exercise(starts[journeys%starts.length])
    assert.equal(fingerprint(hall(h.x,h.z,h.storey)),before,address(h))
    journeys++
    if(Date.now()-last>=60000)report('sample')
 }
 report('complete')
}catch(error){
 log({event:'error',journeys,frames,state:s,place:current&&address(current),error:String(error.stack).slice(0,1400)})
 throw error
}
