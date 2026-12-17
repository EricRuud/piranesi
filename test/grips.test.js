import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three.module.min.js'
import {archFace,archPassage,brokenPier,columnFace,columnRoute,crest,galleryOpening,masonry,outerGallery,stoneFloor,wallFace,wedgeGap} from '../src/grips.js'
import {rubbleField} from '../src/rubble.js'
import {atlas} from '../src/atlas.js'
import {clearOpening} from '../src/upper.js'
import {bedside} from '../src/arrival.js'
import {projection,springing} from '../src/springing.js'
import {traveller} from '../src/travellers.js'
import {purchase} from '../src/motion.js'

const home=atlas.find(h=>h.kind==='bed')
const column={x:-12,z:18,r:1.68,min:-8,max:50,column:true,courses:true,climb:24}

test('one grip at the sleeping place leads around the arch and over the rail in both directions',()=>{
 const [x,y,z,,yaw]=bedside
 const grip=masonry(home,[column],{x,z},y,yaw+Math.PI)
 assert.equal(grip.block,column)
 assert.equal(crest(grip),25.62)
 const height=crest(grip)-1.51
 let previous
 for(let i=0;i<=900;i++){
    const u=i*height/900
    columnFace(grip,u)
    const foot={x:grip.x-.424*grip.dx,z:grip.z-.424*grip.dz}
    assert.ok(Math.abs(Math.hypot(grip.dx,grip.dz)-1)<1e-6)
    if(previous)assert.ok(Math.hypot(previous.x-foot.x,previous.z-foot.z)<.05)
    if(u>15.2)assert.ok(Math.abs(foot.x+12-projection(u+.93)-.424)<1e-6)
    previous=foot
 }
 const down=masonry(home,[column],grip.end,24,0)
 assert.ok(Math.hypot(grip.x-down.x,grip.z-down.z)<.001)
})

test('the upper climb clears the capital and finds stone all the way to the rail',()=>{
 const body=traveller(new T.Scene(),new T.BufferGeometry())
 const point=new T.Vector3()
 for(const s of [-1,1])for(const exit of [-1,1]){
    const x=s*12,z=18
    const r={block:{x,z,column:true},angle:exit>0?Math.PI:0,exit,height:24}
    const blocks=[]
    springing((x,y,z,w,h,d)=>blocks.push(new T.Box3().setFromCenterAndSize(
       new T.Vector3(x,y,z),new T.Vector3(w,h,d))),x,z)
    const capital=new T.Box3().setFromCenterAndSize(new T.Vector3(x,16.48,z),new T.Vector3(3.46,.4,3.46))
    for(let i=0;i<=245;i++){
       const y=14.25+.04*i,gap=.424+.021*Math.cos(4*Math.PI*y)
       columnFace(r,y)
       body.root.position.set(r.x-gap*r.dx,y,r.z-gap*r.dz)
       body.root.rotation.y=Math.atan2(r.dx,r.dz)
       body.pose({time:i*.04,wallY:y,climb:1,gap,top:crest(r)})
       body.neck.localToWorld(point.set(0,.15,.024))
       assert.ok(capital.distanceToPoint(point)>.14)
       assert.ok(blocks.every(b=>b.distanceToPoint(point)>.14))
       if(y<15.32)continue
       for(const {s,fore} of body.sides){
          if(purchase(y,s,true).lift)continue
          fore.localToWorld(point.set(-s*.016,-.401,0))
          assert.ok(blocks.some(b=>b.distanceToPoint(point)<.07),'no purchase at '+y)
       }
    }
 }
})

test('a grab from a plinth needs a clear path past its carving to the wall',()=>{
 const b={x:-20.125,z:12,r:2.33,min:0,max:10,climb:1.78,plinth:true}
 const p={x:-18.45,z:12}
 assert.ok(masonry(home,[],p,b.climb,-Math.PI/2)?.wall)
 assert.equal(masonry(home,[b],p,b.climb,-Math.PI/2),null)
 assert.ok(masonry(home,[b],{...p,z:14},b.climb,-Math.PI/2)?.wall)
})

test('a falling boot meets the projecting rings, then the square base of a column',()=>{
 for(const [dx,dz,height] of [[1.34,0,1.63],[1.45,0,1.46],[1.1,1,1.21],[1.4,1.4,1.02]]){
   const p={x:column.x+dx,z:column.z+dz}
   assert.equal(stoneFloor([column],p,2.1),height)
   assert.equal(stoneFloor([column],p,0),-Infinity)
 }
})

test('a leap to a pillar cannot pass through intervening debris',()=>{
 const field=rubbleField()
 const p={x:-8,z:18},facing=-Math.PI/2
 assert.ok(masonry(home,[column],p,0,facing,field))
 field.add(new T.BoxGeometry(),null,-9,1.8,18,.48,3.6,2)
 assert.equal(masonry(home,[column],p,0,facing,field),null)
 const landing=field.ledge(p,0,facing,true)
 assert.ok(Math.abs(landing.height-3.6)<.01)
 assert.ok(field.clear(p,p.x-landing.lip+.4,18,0))
})

test('gallery openings agree with the upper slabs and leave headroom at each wall exit',()=>{
 const boxes=[]
 for(const side of [-1,1])outerGallery((x,y,z,w,h,d)=>boxes.push({x,z,w,d}),side)
 for(let x=18.31;x<24;x+=.117)for(let z=-23;z<23;z+=.129){
   const tiled=boxes.some(b=>Math.abs(x-b.x)<b.w/2&&Math.abs(z-b.z)<b.d/2)
   assert.equal(tiled,!galleryOpening(x,z))
 }
 for(const s of [-1,1])for(const t of [-1,1])for(const along of [6.55,10,15,20.6]){
   for(const [x,z,heading] of [[s*21,t*along,s*Math.PI/2],[s*along,t*21,t<0?Math.PI:0]]){
      const hold=masonry(home,[],{x,z},0,heading)
      assert.ok(hold.wall)
      wallFace(hold,22.49)
      const foot={x:hold.x-.424*hold.dx,z:hold.z-.424*hold.dz}
      if(hold.dx)assert.ok(galleryOpening(foot.x,foot.z))
      else assert.ok(Math.abs(foot.z)<19.9&&Math.abs(foot.x)<11.4)
      assert.ok(!galleryOpening(hold.end.x,hold.end.z))
      assert.ok(masonry(home,[],hold.end,24,heading)?.wall)
   }
 }
})

test('the crown of each broken arch supports the player without closing the passage below',()=>{
 for(const [x,y,n] of [[-7.43,7.26,5],[8.1,13.13,9],[-7.23,5.78,7],[7.34,8.86,4]]){
   const b=brokenPier(x,0,y,Math.abs(x),n)
   for(const side of [-1,1]){
     const r=masonry({kind:'ruin'},[b],{x,z:side*2},0,side>0?Math.PI:0)
     assert.ok(r.height>y+4)
     archFace(r,r.height-1.51)
     assert.ok(Math.abs(r.x-r.end.x)<.001)
     assert.equal(stoneFloor([b],r.end,b.climb),b.climb)
     assert.equal(stoneFloor([b],r.end,0),-Infinity)
   }
 }
})

test('the side of every broken arch stops a fall but lets the player pass underneath',()=>{
 for(const [x,y,n] of [[-7.43,7.26,5],[8.1,13.13,9],[-7.23,5.78,7],[7.34,8.86,4]]){
   const b=brokenPier(x,0,y,Math.abs(x),n)
   for(const side of [-1,1])for(const w of b.arch.wedges){
      const centre={x:x*w.c,z:side*1.42}
      const mid=y+Math.abs(x)*w.s
      assert.ok(wedgeGap(b,centre.x,mid,0)<-.6)
      const next={...centre,z:side*1.3}
      archPassage(b,centre,next,mid-.85,.09)
      assert.equal(next.z,centre.z)
      next.z=side*1.3
      archPassage(b,centre,next,b.climb+1,.09)
      assert.equal(next.z,side*1.3)
   }
   const below={x:0,z:1.2}
   archPassage(b,{x:0,z:1.42},below,0,.09)
   assert.equal(below.z,1.2)
   assert.equal(stoneFloor([b],{x,z:1.2},y),y)
 }
})

test('an uphill stride follows the pitch of the arch on the way back to its crest',()=>{
 const b=brokenPier(7.34,4.57,8.86,7.34,4)
 let old={x:7.15,z:5},y=stoneFloor([b],old,18)
 for(let j=0;j<45;j++){
    const next={x:Math.max(b.arch.tip,old.x-.1),z:old.z}
    const target=archPassage(b,old,next,y,.092)
    const to=Math.max(target,stoneFloor([b],next,y))
    assert.ok(to-y<=.09201&&Number.isFinite(to))
    old=next;y=to
 }
 assert.equal(old.x,b.arch.tip)
 assert.equal(y,b.climb)
})

test('a held grab tries again on approach, hangs on release and never drops by itself',async()=>{
 const {traversal}=await import('../src/traversal.js')
 let time=0,height=0,calls=0
 const walker={
   action(yaw,automatic){
      calls++
      if(this.grip){this.grip=null;return yaw}
      if(time>=.43)this.grip={dx:0,dz:-1}
      else if(!automatic)this.velocity=5
      return yaw
   },
   tick(dt,{forward}){
     time+=dt
     if(this.grip)height+=dt*forward
   }
 }
 const path=traversal(walker)
 const frame=(grapple,forward=0)=>path.move(1/60,{yaw:0,pitch:0,forward,right:0,grapple})
 path.act(0,0,'grab')
 assert.ok(path.seeking())
 for(let i=0;i<58;i++)frame(true)
 assert.ok(walker.grip&&height>.5)
 const at=height,tries=calls
 for(let i=0;i<41;i++)frame(false)
 assert.equal(height,at)
 assert.equal(calls,tries)
 frame(true,-1)
 assert.ok(height<at)
 path.act(0,0)
 for(let i=0;i<50;i++)frame(true)
 assert.ok(!walker.grip)
 assert.equal(calls,tries+1)
 for(let i=0;i<50;i++)frame(false)
 assert.ok(!walker.grip)
 assert.equal(calls,tries+1)
 frame(true)
 assert.ok(walker.grip)
 path.act(0,0)
 frame(true)
 assert.ok(!walker.grip)
 path.act(0,0,'grab')
 assert.ok(walker.grip)
})

test('a short jump press still catches a handhold just before the apex',async()=>{
 const {traversal}=await import('../src/traversal.js')
 for(const opens of [.41,.71]){
    let time=0
    const walker={
      action(yaw,automatic){
        if(!automatic)this.velocity=5.35
        if(time>=opens)this.grip={}
        return yaw
      },
      tick(dt){time+=dt}
    }
    const path=traversal(walker)
    path.act(0,0)
    for(let i=0;i<60;i++)path.move(.016,{yaw:0,pitch:0,forward:1,right:0})
    assert.equal(!!walker.grip,opens<.52)
 }
})

test('the shoulder camera looks over a low obstacle and recovers smoothly after a close wall',async()=>{
 const {shoulder}=await import('../src/shoulder.js')
 const arm=shoulder(),clear=()=>1,blocked=()=>.25,low=tilt=>tilt<-.5?1:.28
 assert.equal(arm.sample(0,0,clear).fraction,1)
 let sample
 for(let i=1;i<=60;i++)sample=arm.sample(i/60,0,low)
 assert.ok(sample.tilt<-.5&&sample.fraction>.97)
 const close=arm.sample(1.1,0,blocked)
 assert.ok(close.fraction<=.25)
 const eased=arm.sample(1.12,0,clear)
 assert.ok(eased.fraction<.4)
 assert.deepEqual(arm.sample(1.12,0,clear),eased)
 for(let j=0;j<120;j++)sample=arm.sample(1.13+j/60,0,clear)
 assert.ok(sample.fraction>.999&&Math.abs(sample.tilt)<.001)
 arm.reset()
 assert.equal(arm.sample(0,0,clear).fraction,1)
})

test('a scramble leaves shoulder room where a tall pier interrupts the rubble',()=>{
 const pillar={x:0,z:0,r:1.44,min:0,max:8}
 const blocks=[],field=rubbleField(blocks)
 field.add(new T.BoxGeometry(),null,0,.5,0,2,1,2.4)
 const start={x:0,z:1.82}
 assert.ok(field.ledge(start,0,Math.PI))
 blocks.push(pillar)
 assert.equal(field.ledge(start,0,Math.PI),null)
 assert.equal(field.ledge(start,0,Math.PI,true),null)
})

test('catching a column from a fallen shaft starts on the near face',()=>{
 const b={...column,climb:16.68},start={x:b.x+2.15,z:b.z}
 const grip=masonry({kind:'ruin'},[b],start,5.4,-Math.PI/2)
 assert.equal(grip.block,b)
 assert.ok(Math.abs(grip.z-start.z)<.01)
 assert.ok(grip.x>b.x+1)
 columnFace(grip,10)
 assert.ok(Math.abs(grip.x-b.x)<.01)
})

test('a slab against the far side of the shaft delays the turn until the feet clear it',()=>{
 const b={...column,climb:16.68},start={x:b.x+2.15,z:b.z}
 const field=rubbleField()
 field.add(new T.BoxGeometry(),null,b.x+.9,3,b.z-1.2,1.4,6,.6)
 const grip=masonry({kind:'ruin'},[b],start,3.4,-Math.PI/2,field)
 columnRoute(grip,field)
 columnFace(grip,5.91)
 assert.ok(Math.abs(grip.z-b.z)<.01)
 columnFace(grip,9)
 assert.ok(Math.abs(grip.x-b.x)<.01)
})

test('the lens tucks around jambs on either side of each doorway',async()=>{
 const {doorway}=await import('../src/shoulder.js')
 for(const s of [-1,1])for(const t of [-1,1])for(const axis of ['x','z']){
    const side=axis==='x'?'z':'x'
    const lens={[axis]:-s*2,[side]:t*.87}
    doorway({[axis]:19.5*s,[side]:6.25*t},lens)
    assert.equal(lens[side],t*.87)
    doorway({[axis]:22.47*s,[side]:6.25*t},lens)
    assert.ok(Math.abs(lens[side]-.27*t)<.001)
    assert.equal(lens[axis],-s*2)
 }
})

test('a steep upward look near a low ceiling cannot whip the camera down in one frame',async()=>{
 const {shoulder}=await import('../src/shoulder.js')
 const arm=shoulder()
 let previous=arm.sample(0,1,()=>1)
 for(let i=1;i<=120;i++){
   const sample=arm.sample(i/60,1,angle=>angle<-.5?1:.1)
   assert.ok(Math.abs(sample.tilt-previous.tilt)<=2/60)
   previous=sample
 }
 assert.ok(previous.tilt<-.5)
})

test('fall, water and obstacle corrections share one tilt budget and preserve a quick look',async()=>{
 const {shoulder}=await import('../src/shoulder.js')
 for(const fps of [15,30,60,120]){
   const arm=shoulder(),clear=()=>1,ledge=tilt=>tilt<-.8?1:.2
   let previous=arm.sample(0,.4,clear,.4)
   for(let i=1;i<=fps*2;i++){
     const pitch=i<fps?-.33:.4,probe=i<fps?ledge:clear
     const sample=arm.sample(i/fps,pitch,probe,.4)
     assert.ok(Math.abs(sample.tilt-previous.tilt)<=1.981/fps)
     assert.deepEqual(arm.sample(i/fps,pitch,probe,.4),sample)
     previous=sample
   }
   arm.reset()
   assert.equal(arm.sample(0,-.75,clear,-.75).tilt,-.75)
   assert.equal(arm.sample(1/fps,.5,clear,.5).tilt,.5)
 }
})

test('the shoulder draws in before reaching a corner without weakening the hard stop',async()=>{
 const {previewBoom}=await import('../src/shoulder.js')
 const path=previewBoom(),aim=new T.Vector3(),lens=new T.Vector3(0,0,2)
 const corner=point=>point.x>=.45?.23:1
 let reach=1
 for(let i=0;i<=10;i++){
    aim.x=i*.04
    reach=path.limit(i/60,aim,lens,1,corner,null,reach)
 }
 assert.ok(reach<.72&&reach>.32)
 assert.equal(path.limit(.21,aim,lens,.2,corner,null,reach),.2)
 path.reset()
 assert.equal(path.limit(10,aim,lens,1,corner,null,.15),1)
})

test('centring the view takes the short turn without steering the feet or releasing the hands',async()=>{
 const {traversal}=await import('../src/traversal.js')
 for(const fps of [15,30,60,120]){
   let yaw=Math.PI-.17,pitch=.51
   const walker={heading:.1,action(){assert.fail('unexpected action')},tick(){}}
   const path=traversal(walker)
   function advance(seconds,look=false){
      for(let i=0;i<fps*seconds;i++){
         const f=path.move(1/fps,{yaw,pitch,forward:0,right:1,look})
         assert.ok(Math.abs(f.yaw-yaw)<3.14/fps)
         yaw=f.yaw;pitch=f.pitch
      }
   }
   path.centre(yaw,pitch)
   walker.heading=2
   advance(1)
   assert.ok(Math.abs(yaw-Math.PI-.1)<.0001)
   assert.ok(Math.abs(pitch+.18)<.0001)
   const grip=walker.grip={dx:-1,dz:0}
   path.centre(yaw,pitch)
   advance(2.6)
   assert.equal(walker.grip,grip)
   assert.ok(Math.abs(yaw-Math.PI/2)<.0001)
   assert.ok(Math.abs(pitch-.125)<.0001)
   yaw=-1.41
   path.centre(yaw,pitch)
   advance(.15)
   const paused=yaw
   advance(.1,true)
   advance(2)
   assert.equal(yaw,paused)
 }
})

test('tapping Space mid-mantle preserves a manual look through landing',async()=>{
 const {traversal}=await import('../src/traversal.js')
 const walker={
    mantle:{r:{block:{column:true},height:24},firstPitch:.125,t:.9},
    action(){assert.fail('mantle already in progress')},
    tick(dt){if(this.mantle&&(this.mantle.t+=dt)>=1)this.mantle=null}
 }
 const path=traversal(walker)
 path.cancelLook()
 path.act(.4,1.07)
 for(let i=0;i<4;i++){
   const view=path.move(.032,{yaw:.4,pitch:1.07,forward:0,right:0})
   assert.equal(view.pitch,1.07)
   assert.equal(view.yaw,.4)
 }
 assert.equal(walker.mantle,null)
})

test('a long frame keeps the first landing and crosses the tide boundary in small steps',async()=>{
 const {traversal}=await import('../src/traversal.js')
 const samples=[],walker={
   tick(dt,{phase,time}){
     samples.push({dt,phase,time})
     this.impact=samples.length===2?{force:1.2}:samples.length===4?{force:.4}:null
   }
 }
 const path=traversal(walker)
 const input={yaw:0,pitch:0,forward:1,right:0}
 path.move(0,{...input,time:0,phase:179.96})
 path.move(.08,{...input,time:.08,phase:.04})
 assert.equal(walker.impact.force,1.2)
 assert.ok(samples.length>=6)
 for(const {dt,time,phase} of samples){
   assert.ok(dt<=1/60)
   assert.ok(Math.abs(phase-(179.96+time)%180)<1e-8)
 }
 samples.length=0
 path.move(.08,{...input,time:.16,phase:121})
 assert.ok(samples.every(s=>s.phase===121))
})

test('a falling shoulder clears the capital before returning under the arch',()=>{
 for(const side of [-1,1])for(const z of [-19.45,-7.45,7.45,19.45]){
    const dt=1/60
    let old={x:side*10.23,z}
    for(let y=19;y>12;y-=dt*9){
       const p={x:old.x+side*6.35*dt,z}
       clearOpening(home,old,p,y,dt)
       assert.ok(Math.abs(p.x-old.x)<=6.36*dt)
       if(y<16.83&&y>14.21)assert.ok(Math.abs(p.x)<9.96)
       old=p
    }
    assert.ok(Math.abs(old.x)>10.44)
 }
})

test('the ebb frames the next arch only while drifting with an untouched camera',async()=>{
 const {traversal}=await import('../src/traversal.js')
 const walker={sweptFrom:{},swim:1,foot:{z:0},tick(dt){this.foot.z-=8*dt}}
 const path=traversal(walker)
 const input={forward:0,right:0,phase:126,yaw:-.82,pitch:-.38}
 const row=path.move(.05,{...input,forward:1})
 assert.equal(row.yaw,input.yaw)
 const drift=path.move(.05,input)
 assert.ok(drift.yaw>input.yaw&&drift.pitch>input.pitch)
 path.cancelLook()
 assert.equal(path.move(.05,input).yaw,input.yaw)
})
