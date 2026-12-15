import test from 'node:test'
import assert from 'node:assert/strict'
import {resolveObjectURL} from 'node:buffer'
import {Worker as Thread} from 'node:worker_threads'
import * as T from '../vendor/three.module.min.js'
import {basin,boundaries,size,width} from '../src/basin.js'

const hall={x:0,z:0,kind:'tides'}
function obstruction(design){
 const bed=boundaries()
 function stone(x,z,w,d,round=false){
    const m=new T.Matrix4().makeScale(w,15,d).setPosition(x,7,z)
    bed.box(m.elements,round)
 }
 if(design==='wall')stone(-14,0,1,70)
 if(design==='gate')for(const s of [-1,1])stone(-14,s*17,1,29)
 if(design==='column')stone(-14,0,2.4,2.4,true)
 return bed.build()
}

test('a sealed wall stops the bore, reflects it and aerates the front face',()=>{
 const wall=basin(hall,obstruction('wall'))
 let up=0,down=0,foam=0,height=0
 for(let i=0;i<95;i++){
    wall.at(85+i/32)
    const p=wall.sample(-15,0)
    up=Math.max(up,p.x);down=Math.min(down,p.x)
    foam=Math.max(foam,p.air);height=Math.max(height,p.rise)
    for(const z of [-9,0,8])assert.deepEqual(wall.sample(-12,z),{rise:0,x:0,z:0,air:0})
 }
 assert.ok(up>.4&&down<-.3&&height>1.8&&foam>.25)
})

test('a door focuses the current, a pier divides it and the streams rejoin in its lee',()=>{
 const door=basin(hall,obstruction('gate')),pier=basin(hall,obstruction('column'))
 // The nose outruns the wake. Measure both sides of the column
 // throughout the approach, including the accelerated flow at the lip.
 let split=0
 for(let k=0;k<=24;k++){
    pier.at(85.25+k/32)
    split=Math.max(split,Math.min(-pier.sample(-14,-2.8).z,pier.sample(-14,2.8).z))
 }
 door.at(86)
 const through=door.sample(-12,0)
 assert.ok(through.rise>.75&&through.x>.75)
 assert.ok(door.sample(-11,4).rise<through.rise*.33)
 assert.ok(pier.sample(-12,0).rise<through.rise*.25)
 assert.ok(split>.11)
 pier.at(86.65)
 assert.ok(pier.sample(-12,0).rise>.65)
 assert.ok(pier.sample(-14,-2.8).z>0&&pier.sample(-14,2.8).z<0)
})

test('water level clears a low step and later encounters the underside of a landing',()=>{
 const bed=boundaries()
 for(const [y,h] of [[.34,.72],[2.6,1.2]]){
    bed.box(new T.Matrix4().makeScale(2,h,7).setPosition(2,y,4).elements)
 }
 const b=basin(hall,bed.build())
 const index=x=>Math.floor((x/width+.5)*size)
 const stone=t=>b.at(t).solid[index(4)*size+index(2)]
 assert.equal(stone(84),1)
 assert.equal(stone(92),0)
 assert.equal(stone(100),1)
 assert.equal(stone(112),0)
})

test('buoyancy and filtered texture agree on both sides of stone and at the edge of the hall',()=>{
 const b=basin({...hall,x:2,z:-4},obstruction('column'))
 b.at(85.813)
 const map=b.pixels()
 for(let i=0;i<360;i++){
    const x=(i+.33)*.35,z=(i*7.317)%126
    const p=b.sample(b.ox+((x+.5)/size-.5)*width,b.oz+((z+.5)/size-.5)*width)
    const k=Math.floor(x)+Math.floor(z)*size,u=x%1,v=z%1
    for(const [c,val] of [p.rise,p.x,p.z,p.air].entries()){
       const at=i=>map[(k+i)*4+c]
       const bilinear=(1-v)*((1-u)*at(0)+u*at(1))+v*((1-u)*at(size)+u*at(size+1))
       assert.ok(Math.abs(val-bilinear)<1e-6)
    }
 }
})

// Run the exact Blob used by the offline game in a separate JS engine.
// Only adapt the host's worker messaging interface.
class BrowserWorker {
 constructor(url){this.source=resolveObjectURL(url).text()}
 async postMessage(data){
   const source=await this.source
   if(this.closed)return
   this.thread=new Thread(`
     const {parentPort}=require('node:worker_threads')
     const postMessage=(m,transfer)=>parentPort.postMessage(m,transfer)
     ${source}
     parentPort.once('message',data=>onmessage({data}))
   `,{eval:true})
   this.thread.once('message',data=>this.onmessage({data}))
   this.thread.postMessage(data)
 }
 terminate(){this.closed=true;this.thread?.terminate()}
}

test('an offline worker seek can be reversed and resumes the same wave as live stepping',async t=>{
 const bed=obstruction('gate')
 const live=basin(hall,bed)
 const previous=globalThis.Worker
 globalThis.Worker=BrowserWorker
 const chart=basin(hall,bed)
 t.after(()=>{chart.cancel();if(previous)globalThis.Worker=previous;else delete globalThis.Worker})
 chart.at(115)
 assert.equal(chart.ready,false)
 chart.at(86.125)
 assert.equal(chart.ready,false)
 for(let i=0;!chart.ready&&i<400;i++){
    await new Promise(resolve=>setTimeout(resolve,10))
    chart.at(86.125)
 }
 assert.equal(chart.ready,true)
 for(const phase of [86.125,86.138,86.241,86.55]){
   const a=chart.at(phase).pixels(),b=live.at(phase).pixels()
   assert.ok(Buffer.from(a.buffer).equals(Buffer.from(b.buffer)))
 }
})

test('hand and landing impulses displace water inside the pool and leave the far side dry',()=>{
 const b=basin(hall,obstruction('wall'))
 b.at(82)
 b.disturb(-15.3,.14,.75,.22,-.15)
 b.at(82.125)
 const texture=b.pixels()
 let volume=0,peak=0,hole=0
 for(let i=0;i<size*size;i++){
    if(b.solid[i])continue
    const height=texture[4*i]
    volume+=height
    peak=Math.max(peak,height)
    hole=Math.min(hole,height)
    if(i%size>size*.25)assert.ok(Math.abs(height)<1e-6)
 }
 assert.ok(Math.abs(volume)<.002, "volume error "+volume)
 assert.ok(peak>.02&&hole<-.02)
 assert.ok(b.sample(-15.3,.14).air>.2)
})

test('spray only starts at arrested currents and obeys the chart when rewound',()=>{
 const open=basin(hall,obstruction('open'))
 open.at(86).impacts(()=>assert.fail('spray generated without an obstacle'))
 const gate=basin(hall,obstruction('gate'))
 function events(t){
    const list=[]
    gate.at(t).impacts((x,y,z,nx,nz,power,slip,age,key)=>{
       assert.ok(Math.abs(x+14)<1.1&&Math.abs(z)>2.02)
       assert.ok(power>.22&&age>=0&&age<=1.42)
       assert.ok(nx||nz)
       list.push([x,y,z,nx,nz,power,slip,age,key])
    })
    return list
 }
 const first=events(86)
 assert.ok(first.length>10)
 assert.deepEqual(events(82),[])
 assert.deepEqual(events(86),first)
})

test('the mesh survey separates overlapping carvings and preserves space beneath a raised hand',()=>{
 const bed=boundaries(),mesh=new T.BoxGeometry(4,1,4)
 const pos=mesh.attributes.position.array
 const combined=new Float32Array(pos.length*2)
 combined.set(pos);combined.set(pos,pos.length)
 for(let i=1;i<combined.length;i+=3)combined[i]+=i<pos.length?.62:3.48
 const triangles=[...mesh.index.array,...mesh.index.array.map(i=>i+pos.length/3)]
 bed.carving(combined,new T.Matrix4().elements,triangles)
 const intervals=bed.build()
 const mid=size/2*size+size/2
 const slices=[]
 for(let i=0;i<intervals.length;i+=3)if(intervals[i]===mid)slices.push(intervals[i+1],intervals[i+2])
 assert.equal(slices.length,4)
 assert.ok(slices[1]>1.1&&slices[1]<1.25&&slices[2]>2.8&&slices[2]<3)
})

test('an advancing clock can outlast a slow worker without restarting the solve',async t=>{
 const previous=globalThis.Worker
 const posts=[]
 globalThis.Worker=class extends BrowserWorker {
   async postMessage(data){posts.push(data);await super.postMessage(data)}
 }
 const mesh=new T.BoxGeometry(3,12,5)
 const plan={stone:[],figures:[{positions:mesh.attributes.position.array,
    faces:mesh.index.array,matrix:new T.Matrix4().makeTranslation(-15,5,0).elements}]}
 const b=basin(hall,null,plan)
 t.after(()=>{b.cancel();if(previous)globalThis.Worker=previous;else delete globalThis.Worker})
 for(let j=0;j<=60;j++){
   const phase=85+j/32
   b.at(phase+3e-14)
   b.at(phase) // rendering the very same instant after a modulo operation
 }
 assert.equal(posts.length,1)
 for(let i=0;!b.ready&&i<500;i++){
    await new Promise(resolve=>setTimeout(resolve,10))
    b.at(86.875)
 }
 assert.equal(b.ready,true)
 assert.equal(posts.length,2)
 assert.ok(posts[1].checkpoint)
 assert.equal(posts[1].plan,null)
 assert.equal(b.solid[Math.floor(size/2)*size+Math.floor(size*(.5-15/width))],1)
 const reference=boundaries()
 reference.carving(mesh.attributes.position.array,plan.figures[0].matrix,mesh.index.array)
 const live=basin(hall,reference.build())
 for(let t=82;t<=86.875;t+=.125)live.at(t)
 assert.ok(live.ready)
 assert.ok(Buffer.from(b.pixels().buffer).equals(Buffer.from(live.pixels().buffer)))
})

test('steep moving lips shed droplets in the direction of travel and subside in quiet water',()=>{
 const b=basin(hall,obstruction('open'))
 const launches=t=>{
    const a=[]
    b.at(t).rollers((x,y,z,u,v,power,rise,age)=>{
       assert.ok(!b.blocked(x,z)&&age>=0&&age<=.57&&power>0)
       a.push([x,y,z,u,v,power,rise,age])
    })
    return a
 }
 const all=launches(85)
 assert.ok(all.length>50)
 assert.ok(all.filter(e=>e[3]>4.9).length>all.length*.85)
 assert.deepEqual(launches(82),[])
 assert.deepEqual(launches(85),all)
 for(const [x,,z] of all.slice(0,45)){
    assert.ok(Math.abs(b.height(x+.1,z+.07)-b.sample(x+.1,z+.07).rise)<1e-5)
 }
})

test('the sound of spray follows the side of the active pier and falls off with distance',async()=>{
 const {rebound}=await import('../src/sound.js')
 const b=basin(hall,obstruction('gate')).at(85.45)
 const p={x:-20,y:1.2,z:.5}
 const near=rebound(b,p,0)
 assert.ok(near.amount>.55&&near.pan>.6)
 assert.ok(rebound(b,p,Math.PI).pan<-.3)
 assert.ok(rebound(b,{...p,x:-46},0).amount<near.amount)
 assert.deepEqual(rebound(b.at(82),p,0),{amount:0,pan:0})
})

test('a bore can overtop a low parapet before the mean tide reaches it, but not a high wall',()=>{
 function behind(height){
   const bed=boundaries()
   bed.box(new T.Matrix4().makeScale(.81,height,60).setPosition(-14,height*.5,0).elements)
   const f=basin(hall,bed.build())
   let transmitted=0,incident=0
   for(let i=0;i<=80;i++){
      f.at(85+i/32)
      incident=Math.max(incident,f.sample(-14.66,0).rise)
      transmitted=Math.max(transmitted,f.sample(-12.75,0).rise)
   }
   return {incident,transmitted}
 }
 const low=behind(.8),mid=behind(1.77),high=behind(4)
 assert.ok(low.transmitted>.13&&mid.transmitted>0&&mid.transmitted<low.transmitted)
 assert.equal(high.transmitted,0)
 assert.ok(high.incident>mid.incident&&mid.incident>low.incident)
})

test('only the eastern door of the moonlit hall admits incoming waves',()=>{
 const b=basin({...hall,kind:'moon'},[])
 for(const t of [54.36,84.36,108.81]){
    b.at(t)
    const entry=b.sample(22,0)
    assert.ok(entry.rise>.2&&entry.x<-.1)
    assert.ok(Math.abs(b.sample(-22,0).rise)<.28)
    assert.ok(Math.abs(b.sample(0,-22).rise)<.28)
 }
})
