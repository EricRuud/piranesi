import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three.module.min.js'
import {surfaceIndex} from '../src/surfaces.js'

const m=new T.Matrix4(),q=new T.Quaternion()
function transform(x,y,z,w,h,d,a){
 return m.compose(new T.Vector3(x,y,z),q.setFromEuler(new T.Euler(a,.86*a,.45*a)),new T.Vector3(w,h,d))
}
test('a climbing probe agrees with Three on mirrored, rotated and nonuniform stone',()=>{
 const index=surfaceIndex(),objects=[]
 const material=new T.MeshBasicMaterial({side:T.DoubleSide})
 for(const [g,t] of [
   [new T.TorusGeometry(1.04,.35,17,29),[0,2.63,0,1.3,1.7,-.8,.31]],
   [new T.BoxGeometry(1,1,1).toNonIndexed(),[.84,2,0,.7,1.9,.7,1.2]],
   [new T.CylinderGeometry(.5,1.03,4,19),[-2,3,.5,.9,1.4,1.1,-.52]]
 ]){
   const obj=new T.Mesh(g,material)
   obj.matrixWorld.copy(transform(...t))
   index.add(g,m,obj)
   objects.push(obj)
 }
 const tracer=new T.Raycaster()
 const start=new T.Vector3(),dir=new T.Vector3(),normal=new T.Vector3()
 let count=0
 for(let i=0;i<360;i++){
   const a=i*1.618
   start.set(4*Math.cos(a),2.3+3*Math.sin(i),4*Math.sin(a))
   dir.set(1.8*Math.cos(i*.54),2.5+Math.sin(a),0).sub(start).normalize()
   tracer.set(start,dir)
   const expected=tracer.intersectObjects(objects,false)[0]
   const hit=index.cast(...start,...dir.clone().multiplyScalar(3),9)
   assert.equal(!!hit,!!expected)
   if(!hit)continue
   count++
   assert.equal(hit.shape.owner,expected.object)
   assert.equal(hit.triangle,expected.faceIndex)
   assert.ok(Math.abs(hit.distance-expected.distance)<1e-6)
   assert.ok(expected.point.distanceTo(hit)<1e-6)
   normal.copy(expected.face.normal).applyNormalMatrix(new T.Matrix3().getNormalMatrix(expected.object.matrixWorld))
   assert.ok(Math.abs(normal.dot(hit.normal))>.9999&&dir.dot(hit.normal)<=0)
 }
 assert.ok(count>160)
})

test('courses share geometry but keep independent positions, ranges and occlusion',()=>{
 const group=new T.Group(),index=surfaceIndex()
 const g=new T.BoxGeometry(),obj=new T.InstancedMesh(g,new T.MeshBasicMaterial(),3)
 for(let i=0;i<3;i++)obj.setMatrixAt(i,transform(0,1,3*i,1,1,.14,0))
 group.add(obj)
 const a=transform(3,0,-8,1,1,1,0)
 index.addInstances(group,()=>true,a,'wall')
 index.add(g,transform(3,1,-3,1,1,.1,0),'handrail')
 const hit=(range,accept)=>index.cast(3,1,-3.2,0,0,1,range,accept)
 assert.equal(hit(.12),null)
 assert.equal(hit(5).shape.owner,'handrail')
 assert.equal(hit(5,o=>o==='wall').shape.owner,'wall')
 assert.ok(Math.abs(hit(5,o=>o==='wall').distance-1.13)<1e-6)
 assert.equal(index.cast(3,1,-2,1,0,0,1).distance,.5)
 assert.equal(index.cast(3,5,-2,0,0,0,1),null)
 assert.equal(index.cast(3,5,-2,0,-1,0,5).normal.y,1)
 assert.equal(index.cast(3,1,-3.07,0,0,1,0),null)
})

test('a shoulder measures room in hall metres against edges and sloping faces',()=>{
 const index=surfaceIndex()
 const g=new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3(1,0,0),new T.Vector3(0,1,0)])
 index.add(g,transform(2,3,-7,-4,2,.15,0),'boulder')
 const face=index.nearest(1,3.5,-7.3,.4)
 assert.ok(Math.abs(face.distance-.3)<1e-7)
 assert.ok(face.normal.distanceTo(new T.Vector3(0,0,-1))<1e-6)
 const edge=index.nearest(0,4.25,-7,1)
 assert.ok(Math.abs(edge.distance-1/Math.sqrt(20))<1e-6)
 assert.equal(index.nearest(0,4.25,-7,.21),null)
 assert.equal(index.nearest(0,4.25,-7,1,o=>o!=='boulder'),null)
 assert.ok(Math.abs(index.nearest(2.3,2.6,-7,1).distance-.5)<1e-7)
})

import {edgeAt,pedestalTop,slab,carvingFloor,deflect} from '../src/pedestals.js'
import {statueRoute} from '../src/statue.js'
import {findHold} from '../src/purchase.js'

test('a long rotated base has distinct ends, sides, corners and a walkable rim',()=>{
 const a=1.13,c=Math.cos(a),s=Math.sin(a)
 const b={x:3,z:-4,slab:slab(1.1,2.85,a),climb:1.7}
 const at=(x,z)=>[b.x+c*x+s*z,b.z+c*z-s*x]
 const side=edgeAt(b,...at(1.4,1.92))
 assert.ok(Math.abs(side.gap-.3)<1e-7)
 assert.ok(Math.abs(side.dx+c)<1e-7&&Math.abs(side.dz-s)<1e-7)
 assert.ok(Math.abs(edgeAt(b,...at(1.4,3.25)).gap-.5)<1e-7)
 const slide=deflect(b,...at(1.29,2.21),...at(1.404,2.1),0)
 assert.ok(Math.abs(edgeAt(b,slide.x,slide.z).gap-.304)<1e-7)
 assert.equal(pedestalTop(b,...at(1,2.7)),1.7)
 assert.equal(pedestalTop(b,...at(1.6,0)),-Infinity)
 b.slab=slab(1.3,1.3,0,1.04)
 assert.equal(pedestalTop(b,3,-4),b.climb)
 assert.equal(pedestalTop(b,4.1,-2.9),b.climb-.14)
})

test('a stone lintel is solid overhead and its negative space stays open',()=>{
 const b={max:4},index=surfaceIndex(),block=new T.BoxGeometry()
 index.add(block,transform(0,3.8,0,3,.4,1,0),b)
 for(const x of [-1,1])index.add(block,transform(x,1.8,0,.56,3.6,1,0),b)
 assert.ok(Math.abs(carvingFloor(index,b,0,4,0)-4)<1e-7)
 assert.equal(carvingFloor(index,b,0,0,0),-Infinity)
 assert.equal(carvingFloor(index,b,1.65,4,0),-Infinity)
 assert.equal(index.cast(0,1.4,-1,0,0,1,2),null)
 assert.ok(index.cast(1,1.4,-1,0,0,1,2))
})

test('a smooth face cannot be scaled, and a projecting shelf changes the actual route',()=>{
 const b={max:7},index=surfaceIndex(),block=new T.BoxGeometry()
 index.add(block,transform(0,3.5,1,1.8,7,1,0),b)
 const p={x:0,z:0},grip=()=>statueRoute(index,b,p,0,0)
 assert.equal(grip(),null)
 assert.equal(findHold(index.cast,0,1.63,0,0,1,.424,true).lip,false)
 for(let j=0;j<7;j++)index.add(block,transform(0,.595+.5*j,.46,1.85,.08,.27,0),b)
 const hand=findHold(index.cast,0,1.63,0,0,1,.424,true)
 assert.ok(hand.lip&&Math.abs(hand.y-1.635)<.001&&Math.abs(hand.z-.325)<.001)
 index.add(block,transform(0,4.09,.26,1.85,.1,.65,0),b)
 const r=grip()
 assert.ok(r?.sculpture)
 assert.ok(Math.abs(r.height-4.14)<.001,JSON.stringify(r.end))
 assert.ok(r.end.z<.5)
})
