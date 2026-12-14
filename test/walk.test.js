import {test} from 'node:test'
import assert from 'node:assert/strict'
import {atlas,tide} from '../src/atlas.js'
import {passages,pose,walk,length} from '../src/walk.js'

test('guided visit reaches every marked viewpoint at the right time',()=>{
 let t=0
 for(let [i,[label,index,seconds]] of passages.entries()){
   assert.equal(atlas[index].kind!==undefined,true,label)
   assert.deepEqual(walk(t),pose(i,0),label)
   let prev=null
   for(let frame=0;frame<seconds*24;frame++){
     const q=walk(t+frame/24)
     const [id,x,y,z,pitch,yaw,phase]=q
     assert.ok(q.every(Number.isFinite),label)
     assert.equal(id,index,label)
     assert.ok(Math.max(Math.abs(x),Math.abs(z))<23&&Math.abs(pitch)<1.52,label)
     assert.ok(y>=-6.83&&y<=39,label)
     const w=tide(phase,atlas[id].kind)
     if(label==='The shoal')assert.ok(y<w.height)
     else assert.ok(y>w.height,label)
     if(prev)assert.ok(Math.hypot(...q.slice(1,6).map((v,k)=>v-prev[k+1]))<.14,label)
     prev=q
   }
   t+=seconds
 }
 assert.equal(t,length)
})
