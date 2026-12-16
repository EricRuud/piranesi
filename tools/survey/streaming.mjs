// Profile entry on foot separately from a long jump between districts.
// This measures CPU construction, with no GPU work or texture decoding.
// Run in the project root, also when the source tree is a comparison copy.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import * as T from '../../vendor/three.module.min.js'
import {loadStone,replacements} from '../../src/load.js'
import {setupLight} from '../../src/light.js'
import {hall} from '../../src/atlas.js'
import {world} from '../../src/house.js'
global.window={assets:{}}
global.ProgressEvent??=class{}
for(const name of fs.readdirSync('assets',{recursive:true}))if(/\.(gz|glb)$/.test(name)&&!name.includes('leaves'))
 window.assets[name]='data:application/octet-stream;base64,'+fs.readFileSync('assets/'+name).toString('base64')
T.TextureLoader.prototype.loadAsync=async()=>new T.Texture()
const scene=new T.Scene()
await loadStone();await replacements();await setupLight(scene)
const space=world(scene)
let retired=0,journey=0
const release=T.InstancedMesh.prototype.dispose
T.InstancedMesh.prototype.dispose=function(){retired++;return release.call(this)}
const stats={stairs:[],bridge:[],jump:[],edge:[]}
function visit(type,x,z,n){
 const h=hall(x,z,n)
 const prev=retired
 const t0=performance.now()
 space.enter(h)
 const dt=performance.now()-t0
 let meshes=0,count=0
 scene.traverse(o=>{if(o.isInstancedMesh){meshes++;count+=o.count}})
 if(journey>0)stats[type].push([dt,meshes,count,retired-prev])
}
const rounds=Number(process.argv[2]||12)
for(;journey<=rounds;journey++){
 visit('jump',-1,-3,0)
 for(let i=1;i<=7;i++)visit('stairs',-1,-3,i)
 for(let x=-2;x>=-8;x--)visit('edge',x,-3,7)
 for(let z=-4;z>=-6;z--)visit('bridge',-8,z,7)
 for(let x=-9;x>=-26;x--)visit('bridge',x,-6,7)
 visit('jump',-32-42*journey,-6,18)
 for(let n=19;n<=42;n++)visit('stairs',-32-42*journey,-6,n)
 for(let x=0;x<8;x++)visit('jump',-18-x*1001,-6,-23-11*x)
}
for(const [name,rows] of Object.entries(stats)){
 const d=rows.map(r=>r[0]).sort((a,b)=>a-b)
 const percentile=q=>+d[Math.floor(q*d.length)].toFixed(2)
 const metrics=rows.reduce((s,r)=>s.map((k,i)=>k+r[i]),[0,0,0,0])
 const [ms,meshes,instances,retired]=metrics.map(k=>+(k/d.length).toFixed(2))
 assert.ok(Number.isFinite(ms))
 console.log(JSON.stringify({name,count:d.length,ms,p50:percentile(.5),p95:percentile(.95),meshes,instances,retired}))
}
