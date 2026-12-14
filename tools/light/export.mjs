// Export the load-bearing structure and adjacent rooms to the offline light solver.
// The moving sun, foreground carvings, and birds retain real-time shadows.
import fs from 'node:fs'
import {join} from 'node:path'
import * as T from '../../vendor/three.module.min.js'
import {models} from '../../src/load.js'
import {materials} from '../../src/light.js'
import {world} from '../../src/house.js'
import {atlas} from '../../src/atlas.js'
const out=process.argv[2]
if(!out)throw Error("Pass a working directory")
fs.mkdirSync(out,{recursive:true})
for(const name of 'angel bull giant twin watch0 watch1 watch2 watch3 watch4 watch5 watch6 watch7 hive faun ape sage king gardener dish trumpet elephant horse colt fox squirrel ship cymbals family companions shoulder wonder player rival outstretched rest worn folded monkey loose relic'.split(' ')){
 const g=new T.BoxGeometry()
 models[name]=[g,g]
}
for(let name of ['stone','pavement','statue','plain','relief','botany','bird'])materials[name]=new T.MeshBasicMaterial()
const rooms={tides:0,hall:3,vestibule:10,ruin:16,lake:17,moon:23,rotunda:40,bridges:36,vault:27,aisles:33,spring:29,loggia:12}
for(const [name,id] of Object.entries(rooms)){
 if(process.argv.length>3&&!process.argv.slice(3).includes(name))continue
 const scene=new T.Scene(),room=atlas[id]
 const space=world(scene)
 space.enter(room)
 scene.updateMatrixWorld()
 const origin=new T.Matrix4().makeTranslation(-room.x*48,0,-room.z*48)
 const local=new T.Matrix4()
 let pts=[],tris=[]
 scene.traverse(m=>{
   if(!m.isMesh||![materials.stone,materials.pavement].includes(m.material))return
   let g=m.geometry,attr=g.attributes.position
   let v=new T.Vector3(),s=new T.Vector3(),p=new T.Vector3()
   for(let i=0;i<(m.count||1);i++){
     if(m.isInstancedMesh)m.getMatrixAt(i,local)
     else local.identity()
     local.premultiply(m.matrixWorld).premultiply(origin)
     s.setFromMatrixScale(local)
     p.setFromMatrixPosition(local)
     if(Math.abs(p.x)+Math.abs(p.z)>75||Math.max(Math.abs(p.x),Math.abs(p.z))>62)continue
     if(Math.max(s.x,s.y,s.z)<.54||Math.min(s.x,s.y,s.z)<.145)continue
     const start=pts.length/3
     for(let j=0;j<attr.count;j++){
       v.fromBufferAttribute(attr,j).applyMatrix4(local)
       pts.push(v.x,v.y,v.z)
     }
     for(let j=0;j<(g.index?.count??attr.count);j++)tris.push(start+(g.index?g.index.getX(j):j))
   }
 })
 fs.writeFileSync(join(out,name+'.mesh'),Buffer.concat([new Uint32Array([pts.length/3,tris.length/3]),new Float32Array(pts),new Uint32Array(tris)].map(x=>Buffer.from(x.buffer))))
 console.log(name,tris.length/3,'triangles')
}
