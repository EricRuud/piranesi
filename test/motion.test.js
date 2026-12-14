import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three.module.min.js'
import {boreHeight,purchase,stepTarget,swimStroke} from '../src/motion.js'
import {contactSample} from '../src/contacts.js'
import {traveller} from '../src/travellers.js'
import {columnFace} from '../src/grips.js'

test('heel contacts are quiet, low in treble, varied and fade cleanly',()=>{
 const signatures=new Set()
 for(let i=0;i<10;i++){
   const a=contactSample(44100,'walk',i)
   let energy=0,diff=0
   for(let j=1;j<a.length;j++){
     energy+=a[j]**2
     diff+=(a[j]-a[j-1])**2
   }
   const rms=Math.sqrt(energy/a.length)
   assert.ok(rms>.005&&rms<.01)
   assert.ok(Math.sqrt(diff/energy)<.032)
   assert.ok(a.every(x=>Math.abs(x)<.1))
   assert.ok(a[0]===0&&a.at(-1)===0)
   signatures.add(a[400])
 }
 assert.equal(signatures.size,10)
 for(const kind of ['grip','wade','swim']){
   assert.ok(contactSample(48000,kind,3).every(Number.isFinite))
 }
})

test('at least one hand holds a course and reversing retraces each purchase',()=>{
 for(let j=0;j<1500;j++){
   const y=j/100
   const hands=[-1,1].map(s=>purchase(y,s,true))
   assert.ok(hands.some(h=>h.lift===0))
   for(const s of [-1,1])for(const hand of [true,false]){
      const a=purchase(y,s,hand),b=purchase(y+.5,s,hand)
      assert.ok(Math.abs((b.height-a.height)-.5)<1e-9)
      assert.ok(Math.abs(a.lift-b.lift)<1e-9)
      assert.ok(Math.abs(purchase(y-.001,s,hand).height-a.height)<.004)
      if(!a.lift){
        const course=(a.height-(hand?.136:.227))*2
        assert.ok(Math.abs(course-Math.round(course))<1e-8)
      }
   }
 }
})

test('planted fingertips and toes stay on the taper of the climbing column',()=>{
 const body=traveller(new T.Scene(),new T.BufferGeometry())
 const wall={block:{x:12,z:-6},angle:0,exit:-1,height:24}
 const point=new T.Vector3()
 for(let i=0;i<500;i++){
   const y=2+i*.02,gap=.424+.021*Math.cos(4*Math.PI*y)
   columnFace(wall,y)
   const centre=wall.block.z-wall.z+gap
   body.pose({time:i*.013,wallY:y,climb:1,gap,curve:wall.curve})
   for(const {s,fore,foot} of body.sides)for(const hand of [true,false]){
     if(purchase(y,s,hand).lift)continue
     if(hand)fore.localToWorld(point.set(-s*.016,-.401,0))
     else foot.localToWorld(point.set(0,-.062,.207))
     // The mean surface of the grooves in the shaft mesh, at this digit.
     const radius=1.17*.98*(1-.16*(y+point.y-.89)/15.3)
     const air=Math.hypot(centre-point.z,point.x)-radius
     assert.ok(Math.abs(air)<.012,`${hand?'hand':'foot'} at ${y}m missed by ${air}m`)
   }
 }
})

test('planted ankle moves backwards a metre for every metre travelled',()=>{
 for(const run of [0,.3,.6,1]){
   const k=3.29-1.27*run
   const start=stepTarget(Math.PI/2,run)
   for(let d=.01;d<.86;d+=.01){
     const ankle=stepTarget(Math.PI/2+k*d,run)
     assert.ok(Math.abs(ankle.z+d-start.z)<1e-7)
   }
   const end=stepTarget(2.5*Math.PI,run)
   assert.ok(Math.abs(end.z-start.z)<1e-7)
 }
})

test('boot soles stay above the paving through stops and bent-knee landings',()=>{
 const body=traveller(new T.Scene(),new T.BufferGeometry())
 const point=new T.Vector3()
 for(const speed of [0,.7,1.8,2.84,4.5,6.35])for(const land of [0,.36,.61]){
   for(let frame=0;frame<64;frame++){
     body.pose({stride:frame*Math.PI/32,time:frame/60,speed,land})
     body.root.updateMatrixWorld()
     let low=Infinity
     for(const {foot} of body.sides)for(const z of [-.084,.207]){
        point.set(0,-.097,z).applyMatrix4(foot.matrixWorld)
        low=Math.min(low,point.y)
     }
     assert.ok(low>-.004,'sole below paving by '+(-low))
     if(speed<3)assert.ok(low<.028,'neither shoe is carrying weight at a walk')
   }
 }
})

test('the jump can lead with either leg and opens the knee before landing',()=>{
 const body=traveller(new T.Scene(),new T.BufferGeometry())
 for(const leading of [-1,1]){
   const front=body.sides.find(side=>side.s===leading)
   const back=body.sides.find(side=>side.s!==leading)
   const frames=[4,0,-4].map(velocity=>{
     body.pose({speed:5.8,jump:1,leading,velocity})
     body.root.updateMatrixWorld()
     const shoe=front.foot.getWorldPosition(new T.Vector3())
     const trailing=back.foot.getWorldPosition(new T.Vector3())
     assert.ok(shoe.z>trailing.z+.48)
     assert.ok(back.fore.getWorldPosition(new T.Vector3()).z>front.fore.getWorldPosition(new T.Vector3()).z)
     return shoe
   })
   assert.ok(frames[1].y>frames[0].y+.09)
   assert.ok(frames[1].y>frames[2].y+.14)
   assert.ok(frames[2].z>frames[0].z+.13)
 }
})

test('the crawl passes the crown and the hip, clears the water, and loops continuously',()=>{
 const arm=new T.Group(),fore=new T.Group()
 arm.position.set(.214,.405,0);fore.position.y=-.308
 arm.add(fore)
 const path=[]
 for(let i=0;i<=240;i++){
   swimStroke({arm,fore,s:1},2*Math.PI*i/240,1,1)
   const p=fore.localToWorld(new T.Vector3(0,-.329,0))
   if(i)assert.ok(p.distanceTo(path[i-1])<.046)
   path.push(p)
 }
 assert.ok(path[0].distanceTo(path.at(-1))<1e-6)
 assert.ok(path.some(p=>p.y>1)&&path.some(p=>p.y<.19))
 assert.ok(path.some(p=>p.z<-.1)&&path.some(p=>p.z>.43))
 assert.equal(boreHeight(0,2,110,0),0)
 assert.ok(boreHeight(-96.35,-81.98,102,1)>.06)
})

test('the elbows recover outside the shoulders through a partial swim blend',()=>{
 const body=traveller(new T.Scene(),new T.BufferGeometry())
 for(const swim of [.25,.5,.82,1])for(const speed of [1.73,4.35]){
   const last=body.sides.map(()=>new T.Vector3())
   for(let i=0;i<=256;i++){
     body.pose({swim,speed,stride:i*Math.PI/128})
     body.root.updateMatrixWorld()
     for(const [j,{fore}] of body.sides.entries()){
       const finger=new T.Vector3(0,-.365,0).applyMatrix4(fore.matrixWorld)
       if(i)assert.ok(last[j].distanceTo(finger)<.05,'the arm flipped during recovery')
       last[j].copy(finger)
     }
   }
 }
})
