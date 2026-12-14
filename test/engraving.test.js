import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import {emblem,festoon,consoleStone,coffers} from '../src/carvings.js'
import {folio} from '../src/folio.js'
import {atlas} from '../src/atlas.js'
import {plates} from '../src/plates.js'

test('the engraved folio has a distinct, playable address for each named hall',()=>{
 assert.deepEqual(Object.values(folio).map(([,pose])=>pose[0]),atlas.map((_,i)=>i))
 for(const [key,[caption,pose]] of Object.entries(folio)){
   assert.ok(!Object.hasOwn(plates,key))
   assert.ok(caption.length&&pose.length===10&&pose.every(Number.isFinite),key)
   assert.ok(Math.abs(pose[1])<24&&Math.abs(pose[3])<24&&Math.abs(pose[4])<Math.PI/2,key)
 }
 assert.deepEqual(folio.Hall01[1].slice(0,7),plates.Surge[1])
})

test('a repeated casting shares its die and has finite vertex data',()=>{
 const list=[consoleStone(),coffers(7,1.64,19,0)]
 for(let i=0;i<4;i++){
   assert.equal(emblem(i),emblem(i))
   list.push(emblem(i),festoon(i%3))
 }
 for(const g of list){
   for(const attr of Object.values(g.attributes))assert.ok(attr.array.every(Number.isFinite),g.name)
   assert.ok(g.index.array.every(i=>i<g.attributes.position.count),g.name)
   g.computeBoundingBox()
   assert.ok(g.boundingBox.max.z>g.boundingBox.min.z,g.name)
 }
})

test('particles, compression and foam are populated and wrap without a jump',async()=>{
 const data=gunzipSync(await readFile('assets/drift.gz'))
 const stride=128*128*4
 assert.equal(data.length,96*stride)
 const motion=[0,0,0,0],seam=[0,0,0,0]
 for(let i=0;i<data.length;i++){
   const target=i<stride?seam:motion
   target[i%4]+=Math.abs(data[i]-data[i<stride?i+95*stride:i-stride])
 }
 for(let k=0;k<4;k++){
   assert.ok(motion[k]>data.length/4)
   assert.ok(Math.abs(95*seam[k]/motion[k]-1)<.08)
 }
})
