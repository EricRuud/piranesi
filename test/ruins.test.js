import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three.module.min.js'
import {atlas,tide,span,sheltered} from '../src/atlas.js'
import {arrivalFront,frontAt} from '../src/breaker.js'
import {well,wellExit,wellFloor,winding,tread} from '../src/wells.js'
import {rubbleField} from '../src/rubble.js'

test('projected rubble blocks a sprint, supports a landing and follows a rotated stone',()=>{
 const surface=rubbleField()
 const cube=new T.BoxGeometry()
 surface.add(cube,null,0,.6,0,1.9,1.2,1.2,0,Math.PI/4)
 const from={x:0,z:1.35},to={x:0,z:-1.5}
 surface.move(to,from,0)
 assert.ok(to.z>.72)
 const step=surface.ledge(to,0,Math.PI)
 assert.ok(Math.abs(step.height-1.2)<.001)
 assert.equal(surface.height(step.x,step.z),step.height)
 assert.equal(surface.height(.87,.87),-Infinity)
 surface.add(cube,null,5,1,4,1,1,4,0,0,.29)
 assert.ok(surface.height(5,3)-surface.height(5,5)>.51)
 surface.add(cube,null,9,2,0,3,4,3)
 assert.equal(surface.ledge({x:9,z:2},0,Math.PI),null)
})

test('the shoulder eases toward the vertical face and top of a fallen block',()=>{
 const field=rubbleField()
 field.add(new T.BoxGeometry(),null,0,1,0,2,2,2)
 let last=0
 for(let i=0;i<=30;i++){
    const d=i/100
    const side=field.lensGap(1.125+d,1,0)
    const top=field.lensGap(0,2.1+d,0)
    assert.ok(Math.abs(side-top)<.0001)
    assert.ok(side>=last&&side-last<=.01001)
    last=side
 }
 assert.ok(last>.2)
 assert.equal(field.lensGap(1,1.96,0),0)
})

test('the well is open, with a continuous route down and back up all four turns',()=>{
 const pit=well(atlas[40])
 assert.equal(wellFloor(pit,0,0,0),-32)
 assert.equal(wellFloor(pit,0,pit.r+.001,-3),0)
 const flight=winding(pit,0,7.22,0)
 for(let i=0;i<=192;i++){
    const p=tread({...flight,d:flight.length*i/192})
    const y=wellFloor(pit,p.x,p.z,p.y)
    assert.ok(Math.abs(p.y-y)<.18)
    assert.ok(winding(pit,p.x,p.z,p.y))
 }
 assert.equal(winding(pit,0,pit.r-.81,-32).direction,-1)
 assert.equal(wellExit(pit,0,2,-22),null)
 const climb=wellExit(pit,0,pit.r-.27,-2.11)
 assert.ok(climb.z>pit.r&&climb.height===0)
 for(const h of atlas)if(h.name.includes('Vestibule'))assert.equal(well(h),undefined)
})

test('the wash wets the east first, the breaker travels eastward, the blast southward',()=>{
 const h=atlas[0]
 const rise=(t,x,z=0)=>frontAt(arrivalFront(h,t),x+span*h.x,z+span*h.z,tide(t).height).rise
 assert.ok(rise(58,14)+tide(58).height>0)
 assert.ok(rise(58,-14)+tide(58).height<0)
 assert.ok(rise(87,-8)>1&&rise(87,8)<.01)
 assert.ok(rise(89,4)>1&&rise(89,-8)<.13)
 assert.ok(rise(110,0,-12)>2&&rise(110,0,8)<.01)
 assert.ok(rise(113,0,16)>1&&rise(113,0,-8)<.12)
 for(let t=0;t<180;t+=.5){
   assert.equal(Math.abs(rise(t,24)),0)
   for(const room of atlas)if(sheltered(room.kind)||['nest','lake','coral'].includes(room.kind)){
      assert.equal(arrivalFront(room,t)[3],0)
   }
 }
})
