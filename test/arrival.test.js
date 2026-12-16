import {test} from 'node:test'
import assert from 'node:assert/strict'
import {atlas,sideStair} from '../src/atlas.js'
import {arrival,viewpoints} from '../src/arrival.js'
import {needsReflection} from '../src/sea.js'
import {PerspectiveCamera} from '../vendor/three.module.min.js'

test('the great stair and its shelter leave the south-east diagonal clear',()=>{
 assert.equal(sideStair(atlas[1],-16),true)
 assert.equal(sideStair(atlas[1],16),false)
 for(const x of [-16,16]){
   assert.equal(sideStair(atlas[0],x),true)
   assert.equal(sideStair(atlas[2],x),false)
 }
})

test('atlas studies always give a finite pose and change time only for named tides',()=>{
 let count=0
 for(const room of atlas){
   const menu=viewpoints(room)
   assert.equal(menu[0][0],'middle')
   assert.equal(menu.length,new Set(menu.map(([key])=>key)).size)
   for(const [key,label] of menu){
     if(key.startsWith('study'))count++
     for(const clock of [0,73,121,174]){
       const q=arrival(room,clock,key)
       assert.ok(Math.abs(q.x)<24&&Math.abs(q.z)<24&&q.y>=-7&&q.y<=39)
       assert.ok(Math.abs(q.pitch)<Math.PI/2&&Number.isFinite(q.yaw))
       if(!label.includes(' · '))assert.equal(q.phase,clock)
       assert.equal(q.afloat,key==='middle')
     }
   }
 }
 assert.ok(count>=35,count)
})
test('the reflection pass is retained at a visible waterline',()=>{
 const cam=new PerspectiveCamera(67,1.78,.065,245),w={height:.23}
 cam.rotation.order='YXZ'
 cam.position.set(0,1.73,0)
 assert.ok(needsReflection(cam,w,atlas[1]))
 cam.rotation.x=1.32
 assert.ok(!needsReflection(cam,w,atlas[1]))
 cam.rotation.x=.22
 cam.position.y=-.1
 assert.ok(!needsReflection(cam,w,atlas[1]))
})
test('the solid pavement hides the mirror at the bed but not at an open sill',()=>{
 const cam=new PerspectiveCamera(52,1.6,.065,245),w={height:-2}
 const room=atlas.find(h=>h.kind==='bed')
 cam.position.set(room.x*48-10.04,1.8,room.z*48+20.5)
 assert.equal(needsReflection(cam,w,room),false)
 assert.equal(needsReflection(cam,{height:.23},room),true)
 cam.position.set(room.x*48,1.8,room.z*48+23)
 assert.equal(needsReflection(cam,w,room),true)
})
