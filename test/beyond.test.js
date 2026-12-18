import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three.module.min.js'
import {drift} from '../src/beyond.js'

function swimmer(){
 const cam=new T.PerspectiveCamera(52,1.6)
 cam.position.set(-95.6,6.7,-25.8)
 cam.rotation.set(-.24,-.82,0,'YXZ')
 const foot=new T.Vector3(-95.8,4.6,-27.8)
 const view=drift(cam,foot)
 const key=new Set()
 function tick(dt){
    view.advance(dt,key)
    if(view.target)view.plunge(5.8)
 }
 return {cam,foot,view,tick}
}

test('the swimmer goes under first and the lens turns up through the surface at any frame rate',()=>{
 const a=swimmer(),b=swimmer()
 a.cam.updateMatrix()
 const pose=a.cam.matrix.clone()
 a.tick(0)
 a.cam.updateMatrix()
 assert.ok(a.cam.matrix.equals(pose))
 for(let i=1;i<=45;i++){
    a.tick(.08)
    for(let j=0;j<5;j++)b.tick(.016)
    assert.ok(a.cam.position.distanceTo(b.cam.position)<1e-9)
    assert.ok(a.foot.distanceTo(b.foot)<1e-9)
    assert.ok(Math.abs(a.cam.rotation.x-b.cam.rotation.x)<1e-9)
    if(i===7)assert.ok(a.foot.y<4&&a.cam.position.y>5.8)
 }
 assert.ok(a.cam.position.y<3&&a.foot.y<1)
 assert.ok(a.cam.getWorldDirection(new T.Vector3()).y>.98)
 assert.ok(a.view.target)
})

test('the hall target is released once on completion or early return, and direct drift never needs it',()=>{
 for(const ticks of [15,120]){
    const {view,tick}=swimmer()
    let disposed=0
    view.target.addEventListener('dispose',()=>disposed++)
    for(let i=0;i<ticks;i++)tick(.08)
    assert.equal(disposed,ticks===15?0:1)
    view.release()
    assert.equal(disposed,1)
    assert.equal(view.target,null)
 }
 const view=drift()
 view.look(Math.PI/2,0)
 view.advance(.05,new Set(['KeyW']))
 assert.ok(view.position.x>.02)
 assert.equal(view.target,null)
})
