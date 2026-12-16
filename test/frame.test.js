import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three.module.min.js'
import {originAt,inView} from '../src/frame.js'

test('a remote draw preserves the cloud deck, grid, walker, basin and joint transforms',()=>{
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(),joint=new T.Group()
 const centre=new T.Vector3(-700011*48,1000014*12+8,-5*48)
 const offset=originAt(centre)
 assert.ok(offset.x<0&&offset.y>0&&offset.z===0)
 assert.equal(Math.abs(offset.x%336),0)
 assert.equal(offset.y%132,0)
 const eye=centre.clone().add(new T.Vector3(.028,-6.61,.007))
 cam.position.copy(eye)
 scene.add(joint)
 joint.position.set(eye.x+.023,eye.y-.15,eye.z+.003)
 const foot=new T.Vector4(eye.x,eye.y-1.61,eye.z,2)
 const wet=new T.Vector4(eye.x,eye.z,37,.9)
 const U={walker:{value:foot.clone()},plunge:{value:wet.clone()},ripples:{value:[wet.clone()]}}
 const bounds=new T.Vector4(centre.x,centre.z,2,4)
 assert.throws(()=>inView(scene,centre,cam,U,bounds,()=>{
    scene.updateMatrixWorld()
    assert.ok(cam.position.length()<8500)
    const p=new T.Vector3().setFromMatrixPosition(joint.matrixWorld)
    assert.ok(Math.abs(Math.fround(p.x)-Math.fround(cam.position.x)-.023)<.0005)
    assert.ok(Math.abs(U.walker.value.y-cam.position.y+1.61)<1e-6)
    assert.equal(U.plunge.value.x,U.walker.value.x)
    assert.equal(U.ripples.value[0].y,cam.position.z)
    assert.equal(bounds.x,centre.x-offset.x)
    throw Error('cancel exposure')
 }),/cancel exposure/)
 assert.deepEqual(cam.position,eye)
 assert.deepEqual(U.walker.value,foot)
 assert.deepEqual(U.plunge.value,wet)
 assert.deepEqual(U.ripples.value[0],wet)
 assert.equal(bounds.x,centre.x)
 assert.deepEqual(new T.Vector3().setFromMatrixPosition(joint.matrixWorld),joint.position)
})
