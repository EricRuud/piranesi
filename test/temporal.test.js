import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three.module.min.js'
import {temporal,samples} from '../src/temporal.js'

function fixture(){
 const cam=new T.PerspectiveCamera(52,16/9,.065,245)
 const view=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const U={time:{value:12},phase:{value:14},engraved:{value:1},byHeight:{value:1}}
 const render={
   target:null,
   setRenderTarget(t){this.target=t},
   render(scene){
     const u=scene.children[0].material.uniforms
     if('history' in u){
        this.weight=u.memory.value
        this.map=u.previousClip.value.clone()
        this.previous=u.history.value
        assert.notEqual(this.previous,this.target.texture)
        assert.notEqual(u.present.value,this.target.texture)
     }else{
        assert.equal(this.target,null)
        this.shown=u.resolved.value
     }
   }
 }
 const history=temporal(render,new T.DepthTexture(1280,720),view)
 history.resize(1280,720)
 const draw=()=>history.expose(cam,U,frame=>{
    assert.equal(frame.width,1280)
    assert.equal(frame.height,720)
    assert.ok(cam.projectionMatrix.elements[8]!==0)
 })
 return {cam,U,history,render,draw}
}

test('adjacent samples cancel, reproject static stone in distant bays and keep the gameplay lens intact',()=>{
 for(let i=0;i<samples.length;i+=2)for(const j of [0,1]){
    assert.equal(samples[i][j]+samples[i+1][j],0)
    assert.ok(Math.abs(samples[i][j])<.5)
 }
 const {cam,render,draw}=fixture()
 cam.position.set(-14057.8,19053.56,-288)
 const stone=cam.position.clone().add(new T.Vector3(.37,1.44,-6.48))
 const lens=cam.projectionMatrix.clone(),inverse=cam.projectionMatrixInverse.clone()
 for(let i=0;i<14;i++){
    const image=render.shown
    cam.updateMatrixWorld()
    const before=stone.clone().project(cam)
    cam.rotation.y+=.006
    cam.position.x+=.013
    draw()
    assert.ok(cam.projectionMatrix.equals(lens)&&cam.projectionMatrixInverse.equals(inverse))
    if(!i){assert.equal(render.weight,0);continue}
    assert.equal(render.previous,image)
    assert.ok(render.weight>0&&render.weight<1)
    const then=stone.clone().project(cam).applyMatrix4(render.map)
    assert.ok(then.distanceTo(before)<1e-8)
 }
})
test('seeks, changes of ink, camera cuts, resizes and time discontinuities reject history',()=>{
 const {cam,U,history,render,draw}=fixture()
 for(const change of [
    ()=>cam.position.y+=12,()=>cam.rotation.x+=.5,()=>cam.fov+=10,
    ()=>U.time.value--,()=>U.time.value+=5,()=>U.phase.value+=20,()=>U.byHeight.value=0,
    ()=>history.resize(1280,720),()=>history.reset()
 ]){
    draw();draw();assert.ok(render.weight>0)
    change()
    draw();assert.equal(render.weight,0)
 }
})
test('an interrupted exposure restores the projection and the default framebuffer',()=>{
 const {cam,U,history,render}=fixture()
 const lens=cam.projectionMatrix.clone(),inverse=cam.projectionMatrixInverse.clone()
 assert.throws(()=>history.expose(cam,U,t=>{render.setRenderTarget(t);throw Error('interrupted')}),/interrupted/)
 assert.ok(cam.projectionMatrix.equals(lens)&&cam.projectionMatrixInverse.equals(inverse))
 assert.equal(render.target,null)
})
