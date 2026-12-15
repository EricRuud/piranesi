import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three.module.min.js'
import {traveller} from '../src/travellers.js'
import {uniforms} from '../src/light.js'

test('each pair of sleeves follows its own arm and forearm through changes of pose',()=>{
 const scene=new T.Scene()
 const figures=[false,true].map(guest=>traveller(scene,new T.BufferGeometry(),guest))
 const cases=[{speed:4,stride:1.5},{climb:1,wallY:2},{swim:1,speed:2,stride:3}]
 for(const [frame,move] of cases.entries()){
   figures[0].pose({time:frame,...move})
   figures[1].pose({time:frame,speak:1,reading:+!frame})
   for(const [i,figure] of figures.entries())for(const [j,side] of figure.sides.entries()){
     const base=i*4+j*2
     const uv=side.arm.children.find(m=>m.isMesh).geometry.attributes.uv
     for(let k=0;k<uv.count;k++)assert.equal(Math.floor((uv.getX(k)-1.5)*.5)*2,base)
     assert.equal(uniforms.sleeves.value[base],side.arm.quaternion)
     assert.equal(uniforms.sleeves.value[base+1],side.fore.quaternion)
   }
 }
})

test('fingers wrap around the device without passing through its glass',async()=>{
 const {readFile}=await import('node:fs/promises')
 const {faces}=await import('../src/travellers.js')
 const data=await readFile('assets/travellers.gz')
 global.window={assets:{'travellers.gz':'data:application/gzip;base64,'+data.toString('base64')}}
 const visitor=traveller(new T.Scene(),(await faces())[1],true)
 const v=new T.Vector3()
 for(let frame=0;frame<48;frame++){
   visitor.pose({time:frame*.23,speak:+(frame>=24),reading:+(frame<24)})
   visitor.root.updateMatrixWorld()
   const inverse=visitor.sides[0].fore.matrixWorld.clone().invert()
   for(const {fore} of visitor.sides){
     const palm=fore.children.find(child=>child.geometry.attributes.uv.getX(0)===-6)
     const world=inverse.clone().multiply(palm.matrixWorld),points=palm.geometry.attributes.position
     for(let i=0;i<points.count;i++){
        v.fromBufferAttribute(points,i).applyMatrix4(world)
        if(Math.abs(v.y+.33)<.036&&Math.abs(v.z-.021)<.068){
           assert.ok(v.x<=.02||v.x>=.029,'Glass contact in frame '+frame)
        }
     }
   }
 }
})

test('fitted faces keep eye and hair materials separate and can part the lips',async t=>{
 const {readFile}=await import('node:fs/promises')
 const {faces}=await import('../src/travellers.js')
 const data=await readFile('assets/travellers.gz')
 const previous=global.window
 t.after(()=>{global.window=previous})
 global.window={assets:{'travellers.gz':'data:application/gzip;base64,'+data.toString('base64')}}
 for(const head of await faces()){
   const {position,uv}=head.attributes
   const regions=new Set(),lips=new Set()
   for(let j=0;j<position.count;j++){
      const tag=uv.getY(j),part=Math.floor(tag),jaw=(tag-part)*4
      regions.add(part)
      assert.ok(jaw>=0&&jaw<=1)
      if(part===1)assert.equal(jaw,0)
      if(part===0&&Math.abs(position.getX(j))<.009&&Math.abs(position.getY(j)-.036)<.0015&&position.getZ(j)>.085){
         if(jaw<.1)lips.add('upper')
         if(jaw>.9)lips.add('lower')
      }
   }
   assert.deepEqual(regions,new Set([0,1,2,3]))
   assert.equal(lips.size,2)
   const f=head.index.array
   for(let j=0;j<f.length;j+=3){
     const part=Math.floor(uv.getY(f[j]))
     assert.equal(part,Math.floor(uv.getY(f[j+1])))
     assert.equal(part,Math.floor(uv.getY(f[j+2])))
   }
 }
})
