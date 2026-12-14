import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three.module.min.js'
import {boreHeight,purchase,stepTarget,swimStroke} from '../src/motion.js'
import {contactSample} from '../src/contacts.js'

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
