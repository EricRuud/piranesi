import {test} from 'node:test'
import assert from 'node:assert/strict'
import {atlas} from '../src/atlas.js'
import {archStone,sidePaving,stairHeight,stairOpening,stairStone,stairVault,upperBounds,upperFloor} from '../src/upper.js'

test('the treads, upper paving and camera agree on the stairwell opening',()=>{
 for(const h of [atlas[0],atlas[1],atlas[5]])for(const s of [-1,1]){
   const tiles=[]
   sidePaving(h,(x,y,z,w,b,d)=>tiles.push({x,z,w,d}),s)
   for(let z=-23.9;z<24;z+=.081){
     const solid=tiles.some(t=>Math.abs(z-t.z)<t.d/2)
     assert.equal(upperFloor(h,s*16,z),solid)
     assert.equal(stairOpening(h,s*16,z),!solid)
   }
 }
 assert.ok(stairOpening(atlas[1],-16,-17))
 assert.ok(!stairOpening(atlas[1],16,-17))
 assert.ok(Math.abs(stairHeight(atlas[0],16,-16,24)-21.6)<.001)
 assert.equal(stairHeight(atlas[0],16,-16,0),null)
 assert.equal(stairHeight(atlas[0],16,15,0),null)
 assert.ok(stairStone(atlas[0],16,2.45,15))
 assert.ok(!stairStone(atlas[0],16,1.65,15))
 assert.ok(stairStone(atlas[0],-18,7.43,8.6))
 assert.ok(!stairStone(atlas[0],-18,8.4,8.6))
})

test('the shoulder stops at the arches but can see through open bays',()=>{
 for(const x of [-8.66,8.66])for(const z of [-18,-6,6,18]){
    assert.ok(archStone(atlas[5],x,22.8,z+.24))
    assert.ok(!archStone(atlas[5],x,19.8,z+.24))
    assert.ok(!archStone(atlas[5],x,22.8,z+1.39))
    assert.ok(!archStone(atlas[16],x,22.8,z+.24))
 }
 assert.ok(archStone(atlas[5],-12,21.7,0))
 assert.ok(!archStone(atlas[5],-12,19.2,0))
})

test('the upper balustrade and the sides of a stair stop movement from either direction',()=>{
 const h=atlas[0]
 for(const s of [-1,1]){
   const rail={x:s*11.84,z:3}
   upperBounds(h,{x:s*12.26,z:3},rail,24)
   assert.ok(Math.abs(rail.x)>=12.1)
   const step={x:s*17.96,z:3}
   upperBounds(h,{x:s*17.6,z:3},step,10.2)
   assert.ok(Math.abs(step.x)<17.7)
   const outside={x:s*18.2,z:18.6}
   upperBounds(h,{x:s*18.52,z:18.6},outside,0)
   assert.ok(Math.abs(outside.x)>18.4)
   assert.equal(stairVault(h,outside,0,s*Math.PI/2),null)
   const landing=stairVault(h,outside,0,-s*Math.PI/2)
   assert.ok(Math.abs(landing.x)<17.3&&landing.height<1&&landing.rail>1)
   const underneath={x:s*16,z:15.46}
   upperBounds(h,{x:s*16,z:15.1},underneath,0)
   assert.ok(underneath.z<15.3)
 }
})
