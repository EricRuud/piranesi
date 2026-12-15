// Exercise every generated hall through both full simulation windows.
// This is a slower geometry and numerical check, separate from npm test.
// Run from the project root with optional zero-based room indices.
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import * as T from '../../vendor/three.module.min.js'
import {atlas,tide} from '../../src/atlas.js'
import {active,size,width} from '../../src/basin.js'
import {breakwater} from '../../src/breakwater.js'
import {world} from '../../src/house.js'
import {setupLight} from '../../src/light.js'
import {loadStone,replacements} from '../../src/load.js'

global.window={assets:{}}
global.ProgressEvent=class{}
for(const name of readdirSync('assets',{recursive:true})){
 if(!/\.(gz|glb)$/.test(name))continue
 window.assets[name]='data:application/octet-stream;base64,'+readFileSync('assets/'+name).toString('base64')
}
T.TextureLoader.prototype.loadAsync=async()=>new T.Texture()
await loadStone()
await replacements()
const scene=new T.Scene()
await setupLight(scene)
const space=world(scene),spray=breakwater(scene)
const requested=process.argv.slice(2).map(Number)
let total=0,wet=0,checks=0
for(const id of requested.length?requested:atlas.keys()){
 const h=atlas[id]
 space.enter(h)
 total++
 if(!active(h,84)){
    for(const phase of [54,86,111,121])assert.equal(space.flood(phase),null)
    continue
 }
 wet++
 const clock=performance.now()
 let peak=0,trough=0,fast=0,drops=0,sheets=0,curls=0,at=0
 for(const [start,end] of [[52,75],[82,139]]){
   for(let tick=32*start;tick<32*end;tick++){
      const phase=tick/32
      const f=space.flood(phase)
      if(tick%8)continue
      const map=f.pixels()
      assert.equal(map.length,size*size*4)
      // Ignore the numerical inlet just outside the arch.
      for(let j=9;j<size-9;j++)for(let i=9;i<size-9;i++){
         const k=4*(j*size+i)
         const v=map[k+1]**2+map[k+2]**2
         const head=map[k]
         if(!(head>-12&&head<12&&v<225&&map[k+3]>=0&&map[k+3]<=1.00001))
            throw Error(h.name+' at '+phase+' x '+i+' z '+j+' '+map.subarray(k,k+4))
         if(head>peak){peak=head;at=phase}
         trough=Math.min(head,trough)
         fast=Math.max(fast,v)
      }
      for(let i=0;i<28;i++){
         const x=f.ox+width*(.47*Math.sin(tick+i*17)),z=f.oz+width*(.47*Math.cos(tick*3.26-i))
         assert.ok(Math.abs(f.height(x,z)-f.sample(x,z).rise)<1e-5)
      }
      checks++
      spray.update(f,tide(phase,h.kind).height)
      for(const m of spray.root.children){
         if(!m.count)continue
         assert.ok(m.count<=m.instanceMatrix.count)
         assert.ok(m.instanceMatrix.array.subarray(0,m.count*16).every(Number.isFinite))
      }
      drops=Math.max(drops,spray.root.children[0].count)
      sheets=Math.max(sheets,spray.root.children[1].count)
      curls=Math.max(curls,spray.root.children[2].count)
   }
   assert.equal(space.flood(end),null)
 }
 assert.ok(peak>0&&trough<0)
 console.log(id,h.kind,'head',trough.toFixed(2),peak.toFixed(2),'at',at,'flux',Math.sqrt(fast).toFixed(2),
    'drops',drops,'sheets',sheets,'curls',curls,'ms',Math.round(performance.now()-clock))
}
console.log({total,wet,checks})
