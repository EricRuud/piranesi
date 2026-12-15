import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three.module.min.js'
import {boreHeight,changePose,ease,gaitRate,purchase,stepTarget,swimStroke} from '../src/motion.js'
import {planStride,transfer} from '../src/scramble.js'
import {rubbleField} from '../src/rubble.js'
import {contactSample,contactVoice} from '../src/contacts.js'
import {traveller} from '../src/travellers.js'
import {columnFace,traverseRail} from '../src/grips.js'
import {footing} from '../src/footing.js'
import {archLevel,archLip,archHang} from '../src/archwalk.js'
import {atlas} from '../src/atlas.js'

test('heel contacts are quiet, low in treble, varied and fade cleanly',()=>{
 const signatures=new Set()
 for(let i=0;i<10;i++){
   const a=contactSample(44100,'walk',i)
   let energy=0,diff=0
   for(let j=1;j<a.length;j++){
     energy+=a[j]**2
     diff+=(a[j]-a[j-1])**2
   }
   const rms=Math.sqrt(energy/a.length)
   assert.ok(rms>.005&&rms<.01)
   assert.ok(Math.sqrt(diff/energy)<.032)
   assert.ok(a.every(x=>Math.abs(x)<.1))
   assert.ok(a[0]===0&&a.at(-1)===0)
   signatures.add(a[400])
 }
 assert.equal(signatures.size,10)
 for(const kind of ['grip','wade','swim']){
   assert.ok(contactSample(48000,kind,3).every(Number.isFinite))
 }
})

test('a catch carries over fast hand changes and the next audible grips alternate',()=>{
 const voice=contactVoice()
 const impact={grip:true,s:1}
 assert.equal(voice(0,{...impact,sound:'catch'}),'catch')
 assert.equal(voice(.066,impact),undefined)
 const heard=[]
 for(let i=1;i<50;i++){
    const s=i%2?-1:1
    if(voice(i*.106,{...impact,s}))heard.push(s)
 }
 assert.ok(heard.length>=15&&heard.length<=19)
 for(let j=1;j<heard.length;j++)assert.equal(heard[j],-heard[j-1])
 assert.equal(voice(6,{sound:'scrape'}),'scrape')
 assert.equal(voice(6.02,{...impact,sound:'catch'}),'catch')
 assert.equal(voice(7,{water:true,swimming:true,plunge:.8}),'plunge')
 assert.equal(voice(7.06,{water:true,swimming:true}),undefined)
 assert.equal(voice(7.32,{water:true,swimming:true}),'swim')
})

test('the weight of a catch is distinct from the lighter grip and sliding contacts',()=>{
 for(const rate of [44100,48000])for(let i=0;i<10;i++){
    function energy(kind){
       const a=contactSample(rate,kind,i)
       assert.ok(a.every(v=>Math.abs(v)<.14))
       assert.equal(Math.abs(a[0])+Math.abs(a.at(-1)),0)
       return a.reduce((sum,v)=>sum+v*v,0)
    }
    const weight=energy('catch')
    for(const kind of ['grip','scrape']){
       const light=energy(kind)
       assert.ok(light>0&&light<weight*.6)
    }
 }
})

test('at least one hand holds a course and reversing retraces each purchase',()=>{
 for(let j=0;j<1500;j++){
   const y=j/100
   const hands=[-1,1].map(s=>purchase(y,s,true))
   assert.ok(hands.some(h=>h.lift===0))
   for(const s of [-1,1])for(const hand of [true,false]){
      const a=purchase(y,s,hand),b=purchase(y+.5,s,hand)
      assert.ok(Math.abs((b.height-a.height)-.5)<1e-9)
      assert.ok(Math.abs(a.lift-b.lift)<1e-9)
      assert.ok(Math.abs(purchase(y-.001,s,hand).height-a.height)<.004)
      if(!a.lift){
        const course=(a.height-(hand?.136:.227))*2
        assert.ok(Math.abs(course-Math.round(course))<1e-8)
      }
   }
 }
})

test('a sideways reach cannot reverse a turn halfway around an aisle column',()=>{
 for(const side of [-1,1])for(const exit of [-1,1]){
   const block={x:side*12,z:6,deckTop:8.1075}
   const r={block,angle:side*(Math.PI/2+exit*.132),height:24,exit,turnFrom:8.9975}
   let last
   for(let i=0;i<=425;i++){
     const y=8.9+.01*i
     r.around=-side*exit*.77*ease((12.6-y)/1.22)
     columnFace(r,y)
     const x=r.x-.424*r.dx,z=r.z-.424*r.dz
     if(last)assert.ok(Math.hypot(x-last.x,z-last.z)<.05)
     last={x,z}
   }
 }
})

test('planted fingertips and toes stay on the taper of the climbing column',()=>{
 const body=traveller(new T.Scene(),new T.BufferGeometry())
 const wall={block:{x:12,z:-6},angle:0,exit:-1,height:24}
 const point=new T.Vector3()
 for(let i=0;i<500;i++){
   const y=2+i*.02,gap=.424+.021*Math.cos(4*Math.PI*y)
   columnFace(wall,y)
   const centre=wall.block.z-wall.z+gap
   body.pose({time:i*.013,wallY:y,climb:1,gap,curve:wall.curve})
   for(const {s,fore,foot} of body.sides)for(const hand of [true,false]){
     if(purchase(y,s,hand).lift)continue
     if(hand)fore.localToWorld(point.set(-s*.016,-.401,0))
     else foot.localToWorld(point.set(0,-.062,.207))
     // The mean surface of the grooves in the shaft mesh, at this digit.
     const radius=1.17*.98*(1-.16*(y+point.y-.89)/15.3)
     const air=Math.hypot(centre-point.z,point.x)-radius
     assert.ok(Math.abs(air)<.012,`${hand?'hand':'foot'} at ${y}m missed by ${air}m`)
   }
 }
})

test('a hanging hand follows the actual height and depth of its block around the arch',()=>{
 const body=traveller(new T.Scene(),new T.BufferGeometry()),tip=new T.Vector3()
 const angle=Math.acos(7.32/11.96)/39
 for(const dz of [-1,1])for(const x of [-9,-7.37,-1,4,8.98]){
    const r=archLip(atlas[5],{x,z:6-dz*1.57},archLevel(x)-.81)
    for(let frame=0;frame<128;frame++){
       traverseRail(r,1/60,frame<32?1:frame<77?-1:0,false,false)
       const y=archHang(r.x),rail=r.rail
       body.root.position.set(r.x,y,r.z-dz*.424)
       body.root.rotation.y=dz<0?Math.PI:0
       body.pose({time:frame/60,lateral:rail.lateral,top:archLevel(r.x),wallY:y,gap:.424,rail,climb:1})
       let contacts=0
       for(const {fore,s} of body.sides){
          fore.localToWorld(tip.set(-s*.016,-.401,0))
          const i=Math.min(39,Math.floor(Math.asin(Math.abs(tip.x)/11.96)/angle))
          const top=16.68+11.96*Math.cos(angle*i)
          const lip=6-dz*(i<39&&i%5?.97:1.01)
          if(Math.hypot(tip.y-top,tip.z-lip)<.025)contacts++
       }
       assert.ok(contacts>0,'lost both holds')
       if(frame===127)assert.equal(contacts,2)
    }
 }
})

test('planted ankle moves backwards a metre for every metre travelled',()=>{
 for(const run of [0,.3,.6,1]){
   const k=3.29-1.27*run
   const start=stepTarget(Math.PI/2,run)
   for(let d=.01;d<.86;d+=.01){
     const ankle=stepTarget(Math.PI/2+k*d,run)
     assert.ok(Math.abs(ankle.z+d-start.z)<1e-7)
   }
   const end=stepTarget(2.5*Math.PI,run)
   assert.ok(Math.abs(end.z-start.z)<1e-7)
 }
})

test('boot soles stay above the paving through stops and bent-knee landings',()=>{
 const body=traveller(new T.Scene(),new T.BufferGeometry())
 const point=new T.Vector3()
 for(const speed of [0,.7,1.8,2.84,4.5,6.35])for(const land of [0,.36,.61]){
   for(let frame=0;frame<64;frame++){
     body.pose({stride:frame*Math.PI/32,time:frame/60,speed,land})
     body.root.updateMatrixWorld()
     let low=Infinity
     for(const {foot} of body.sides)for(const z of [-.084,.207]){
        point.set(0,-.097,z).applyMatrix4(foot.matrixWorld)
        low=Math.min(low,point.y)
     }
     assert.ok(low>-.004,'sole below paving by '+(-low))
     if(speed<3)assert.ok(low<.028,'neither shoe is carrying weight at a walk')
   }
 }
})

test('the toes and outside of each shoe clear the stepped arch and both flights of stairs',()=>{
 const body=traveller(new T.Scene(),new T.BufferGeometry()),point=new T.Vector3()
 const angle=Math.acos(7.32/11.96)/39
 // Measure from the actual top faces, independently of the eased
 // height used by the walker between the risers.
 const steps=[
    [atlas[5],u=>({x:6+3.41*u,z:6,y:archLevel(6+3.41*u)}),
      x=>16.68+11.96*Math.cos(Math.min(39,Math.floor(Math.asin(x/11.96)/angle))*angle)],
    [atlas[0],u=>({x:-16,z:5+2*u,y:.6*(15-2*u)}),
      (_,z)=>.25*Math.floor((20.015-z)*2.4)],
    [atlas[0],u=>({x:0,z:5+2*u,y:.4*(2*u-5)}),
      (_,z)=>-.2*Math.ceil((9.995-z)*2)]
 ]
 for(const [hall,location,level] of steps)for(const speed of [0,2.3,5.1]){
    for(let i=0;i<160;i++){
       const p=location((i%37)/36),yaw=i*Math.PI/12
       const ground=footing(hall,p,p.y,yaw)
       assert.ok(ground)
       body.root.position.set(p.x,p.y,p.z)
       body.root.rotation.y=yaw
       body.pose({time:i/19,speed,stride:i*.49,ground})
       body.root.updateMatrixWorld()
       let low=Infinity
       for(const {foot} of body.sides)for(const [x,z] of [[0,-.078],[0,.202],[.059,.037],[-.059,.037]]){
          point.set(x,-.097,z).applyMatrix4(foot.matrixWorld)
          low=Math.min(low,point.y-level(point.x,point.z))
       }
       assert.ok(low>-.03,'sole through stone by '+(-low))
       if(!speed)assert.ok(low<.15,'standing above both treads')
    }
 }
})

test('the first gap is a bound, a low slab is a step and a high ledge takes both hands',()=>{
 for(const [kind,lip,travel,height] of [['bound',1.58,1.75,1.03],['plant',.09,.91,.47],['pull',1.43,1.83,2.27]]){
   const field=rubbleField()
   field.add(new T.BoxGeometry(),null,0,height/2,lip+1,2,height,2)
   const m={start:{y:0},end:{y:height},duration:Math.max(.49,.45*travel,.36+.265*height),
      scramble:{x:0,z:travel,lip}}
   const s=planStride(m,field,{x:0,z:0},travel)
   assert.ok(s[kind])
   let previous=0,high=0
   for(let j=0;j<=180;j++){
      const z=transfer(s,j/180)*travel
      assert.ok(z>=previous)
      assert.ok(s.up>=field.height(0,z)-.001)
      if(kind==='bound'&&j===72)assert.ok(z>.45&&s.up>.66)
      if(kind==='plant')assert.ok((z-previous)*180/m.duration<=5.601)
      high=Math.max(high,s.up);previous=z
   }
   assert.ok(high>height+(kind==='bound'?.12:0))
   assert.equal(previous,travel)
   assert.ok(Math.abs(s.up-height)<.001)
 }
})

test('catching stone out of a sprint blends the limbs but preserves the position and the final hold',()=>{
 const body=traveller(new T.Scene(),new T.BufferGeometry()),blend=changePose(body)
 const ankle=body.sides[0].foot,position=new T.Vector3()
 blend.begin(0,null)
 body.pose({speed:6.35,stride:1.9})
 blend.apply()
 const prev=ankle.getWorldPosition(new T.Vector3())
 const hold={height:12},pose={wallY:2.55,climb:1}
 for(let i=1;i<=30;i++){
   blend.begin(i/120,hold)
   body.pose(pose)
   blend.apply()
   ankle.getWorldPosition(position)
   assert.ok(position.distanceTo(prev)<.1)
   assert.equal(body.root.position.length(),0)
   prev.copy(position)
 }
 body.pose(pose)
 assert.ok(ankle.getWorldPosition(position).distanceTo(prev)<1e-7)
})

test('the jump can lead with either leg and opens the knee before landing',()=>{
 const body=traveller(new T.Scene(),new T.BufferGeometry())
 for(const leading of [-1,1]){
   const front=body.sides.find(side=>side.s===leading)
   const back=body.sides.find(side=>side.s!==leading)
   const frames=[4,0,-4].map(velocity=>{
     body.pose({speed:5.8,jump:1,leading,velocity})
     body.root.updateMatrixWorld()
     const shoe=front.foot.getWorldPosition(new T.Vector3())
     const trailing=back.foot.getWorldPosition(new T.Vector3())
     assert.ok(shoe.z>trailing.z+.48)
     assert.ok(back.fore.getWorldPosition(new T.Vector3()).z>front.fore.getWorldPosition(new T.Vector3()).z)
     return shoe
   })
   assert.ok(frames[1].y>frames[0].y+.09)
   assert.ok(frames[1].y>frames[2].y+.14)
   assert.ok(frames[2].z>frames[0].z+.13)
 }
})

test('the crawl passes the crown and the hip, clears the water, and loops continuously',()=>{
 const arm=new T.Group(),fore=new T.Group()
 arm.position.set(.214,.405,0);fore.position.y=-.308
 arm.add(fore)
 const path=[]
 for(let i=0;i<=240;i++){
   swimStroke({arm,fore,s:1},2*Math.PI*i/240,1,1)
   const p=fore.localToWorld(new T.Vector3(0,-.329,0))
   if(i)assert.ok(p.distanceTo(path[i-1])<.046)
   path.push(p)
 }
 assert.ok(path[0].distanceTo(path.at(-1))<1e-6)
 assert.ok(path.some(p=>p.y>1)&&path.some(p=>p.y<.19))
 assert.ok(path.some(p=>p.z<-.1)&&path.some(p=>p.z>.43))
 assert.equal(boreHeight(0,2,110,0),0)
 assert.ok(boreHeight(-96.35,-81.98,102,1)>.06)
})

test('the elbows recover outside the shoulders through a partial swim blend',()=>{
 const body=traveller(new T.Scene(),new T.BufferGeometry())
 for(const swim of [.25,.5,.82,1])for(const speed of [1.73,4.35]){
   const last=body.sides.map(()=>new T.Vector3())
   for(let i=0;i<=256;i++){
     body.pose({swim,speed,stride:i*Math.PI/128})
     body.root.updateMatrixWorld()
     for(const [j,{fore}] of body.sides.entries()){
       const finger=new T.Vector3(0,-.365,0).applyMatrix4(fore.matrixWorld)
       if(i)assert.ok(last[j].distanceTo(finger)<.05,'the arm flipped during recovery')
       last[j].copy(finger)
     }
   }
 }
})

test('in a long fall the shoulders open, counterbalance the knees and fold before landing',()=>{
 const body=traveller(new T.Scene(),new T.BufferGeometry())
 for(const leading of [-1,1])for(const speed of [0,6.3]){
    let previous,wide=0,closing=0
    for(let i=0;i<=216;i++){
       const t=i/120
       const jump=ease(t/.217)*ease((1.8-t)/.237)
       body.pose({time:t,stride:-leading*Math.PI/2+.016,speed,velocity:-14.5*t,jump,leading})
       body.root.updateMatrixWorld()
       const joints=body.sides.flatMap(({fore,foot})=>[
         new T.Vector3(0,-.394,0).applyMatrix4(fore.matrixWorld),
         new T.Vector3(0,-.103,.214).applyMatrix4(foot.matrixWorld)
       ])
       const span=Math.abs(joints[0].x-joints[2].x)
       if(t>1.04)wide=Math.max(wide,span)
       if(t>1.77)closing=Math.max(closing,span)
       if(previous)joints.forEach((joint,j)=>assert.ok(joint.distanceTo(previous[j])<.091))
       previous=joints
    }
    assert.ok(wide>1.51&&closing<.94)
 }
})

test('the sound of a plunge peaks on impact and decays into softer bubbles',()=>{
 for(const rate of [44100,48000])for(let i=0;i<4;i++){
    const a=contactSample(rate,'plunge',i)
    let first=0,tail=0
    for(let j=0;j<a.length;j++){
       assert.ok(Math.abs(a[j])<.15)
       if(j<.2*rate)first+=a[j]*a[j]
       if(j>.58*rate)tail+=a[j]*a[j]
    }
    assert.ok(first>rate*.00008)
    assert.ok(tail>0&&tail<first*.075)
    assert.equal(Math.abs(a[0])+Math.abs(a.at(-1)),0)
 }
})

test('running has a flight phase, high trailing heel, driving knee and opposing hands',()=>{
 const body=traveller(new T.Scene(),new T.BufferGeometry())
 const point=(joint,y=0,z=0)=>new T.Vector3(0,y,z).applyMatrix4(joint.matrixWorld)
 let airborne=0,heel=0,knee=0,arm=0
 for(let i=0;i<120;i++){
    body.pose({speed:6.35,stride:i*Math.PI/60})
    body.root.updateMatrixWorld()
    const soles=body.sides.flatMap(({foot})=>[-.084,.207].map(z=>point(foot,-.097,z).y))
    if(Math.min(...soles)>.035)airborne++
    for(const {foot,shin,fore} of body.sides){
       const hand=point(fore,-.329)
       if(point(foot).z<-.32)heel=Math.max(heel,point(foot).y)
       if(point(shin).z>.25)knee=Math.max(knee,point(shin).y)
       if(point(foot).z<-.4)arm=Math.max(arm,hand.y)
    }
 }
 assert.ok(airborne>22&&airborne<54&&heel>.56&&knee>.75&&arm>1.27)
})

test('the breaststroke sweeps and kicks in pairs, with a heads-up recovery and a glide',()=>{
 const body=traveller(new T.Scene(),new T.BufferGeometry())
 function point(joint,y=0){return new T.Vector3(0,y,0).applyMatrix4(joint.matrixWorld)}
 let wide=0,narrow=1,catchAt=0,kickAt=0,kick=0,breath=0
 for(let i=0;i<120;i++){
    body.pose({speed:1.74,swim:1,stride:i*Math.PI/60})
    body.root.updateMatrixWorld()
    const [a,b]=body.sides.map(({fore})=>point(fore,-.329))
    const [l,r]=body.sides.map(({foot})=>point(foot))
    assert.ok(Math.abs(a.z-b.z)<.021&&Math.abs(l.z-r.z)<.003)
    if(b.x-a.x>wide){wide=b.x-a.x;catchAt=i}
    if(r.x-l.x>kick){kick=r.x-l.x;kickAt=i}
    breath=Math.max(breath,point(body.neck).y-1.214)
    narrow=Math.min(narrow,b.x-a.x)
    if(i===0)assert.ok(r.x-l.x<.25&&a.z>.91)
 }
 assert.ok(wide>1.18&&narrow<.21&&kick>.73&&breath>.11)
 assert.ok(kickAt-catchAt>18&&kickAt-catchAt<55)
})

test('both moving thighs join the seat and the two centre seams stay closed',()=>{
 const body=traveller(new T.Scene(),new T.BufferGeometry())
 const {position,uv}=body.hip.getObjectByName('Trouser seat').geometry.attributes
 const at=(attr,i)=>new T.Vector3().fromBufferAttribute(attr,i)
 // Reproduce the vertex shader in pelvis coordinates, using the
 // actual last row of each leg as the independent reference.
 function skin(i){
    const p=at(position,i),a=uv.getX(i)-12,b=uv.getY(i)
    const out=p.clone().multiplyScalar(1-a-b)
    for(const [j,{thigh}] of body.sides.entries()){
       out.addScaledVector(p.clone().sub(thigh.position).applyMatrix4(thigh.matrix),j?b:a)
    }
    return out
 }
 for(const pose of [{speed:6.35},{speed:1.74,swim:1},{speed:2.56,swim:1,freestyle:1},{climb:1,wallY:2.4}]){
   for(let i=0;i<12;i++){
     body.pose({...pose,stride:i*Math.PI/6})
     body.root.updateMatrixWorld()
     for(let row=7;row<=20;row++)for(const col of [0,44]){
        const k=row*45+col
        assert.ok(skin(k).distanceTo(skin(21*45+k))<1e-5)
     }
     for(const [j,{thigh,s}] of body.sides.entries()){
        const leg=thigh.children.find(c=>c.isMesh).geometry.attributes.position
        for(let k=0;k<44;k++){
           const expected=at(leg,42*45+(-s*(11+k)+88)%44).applyMatrix4(thigh.matrix)
           assert.ok(expected.distanceTo(skin(j*21*45+k))<1e-5,`thigh ${j} vertex ${k}`)
        }
     }
   }
 }
})

test('treading keeps the chin clear with a paired scull and alternating circular kicks',()=>{
 const body=traveller(new T.Scene(),new T.BufferGeometry())
 const world=(joint,y=0,z=0)=>joint.localToWorld(new T.Vector3(0,y,z))
 let wide=0,close=2,left=0,right=0,orbit=0,prev
 for(let i=0;i<=180;i++){
    body.pose({time:i/100,stride:i/90*Math.PI,swim:1,speed:0})
    body.root.updateMatrixWorld()
    const [a,b]=body.sides.map(({foot})=>world(foot))
    const [l,r]=body.sides.map(({fore})=>world(fore,-.32))
    assert.ok(world(body.neck,.06,.08).y>1.29)
    for(const p of [l,r])assert.ok(p.y>1.11&&p.y<1.25)
    wide=Math.max(wide,r.x-l.x)
    close=Math.min(close,r.x-l.x)
    left=Math.max(left,a.y-b.y)
    right=Math.max(right,b.y-a.y)
    assert.ok(b.x-a.x>.3)
    if(prev){
       orbit+=prev.x*a.y-a.x*prev.y
       assert.ok(prev.distanceTo(a)<.025)
    }
    prev=a
 }
 assert.ok(wide>1.29&&close<.63)
 assert.ok(left>.24&&right>.24&&Math.abs(orbit)>.07)
})

test('a wave impact cuts through the scull and briefly muffles the next stroke',()=>{
 const voice=contactVoice()
 const hand={water:true,swimming:true,s:1}
 assert.equal(voice(.01,hand),'swim')
 assert.equal(voice(.06,{...hand,breaker:true}),'breaker')
 assert.equal(voice(.48,hand),undefined)
 assert.equal(voice(.63,hand),'swim')
 for(const rate of [44100,48000])for(let take=0;take<4;take++){
    const a=contactSample(rate,'breaker',take)
    const power=(x,y)=>a.slice(Math.round(x*rate),Math.round(y*rate)).reduce((s,n)=>s+n*n,0)
    assert.ok(a.every(v=>Math.abs(v)<.21))
    assert.ok(power(.02,.36)>2*power(.45,.79)&&power(.45,.79)>3*power(.95,1.29))
    assert.ok(a[0]===0&&a.at(-1)===0)
 }
})

test('a weighted curl has the same swing at 15 and 120 fps and only settles once per frame',async()=>{
 const {lockSwing}=await import('../src/motion.js')
 function take(fps,wet){
    const strand=lockSwing(23)
    strand.move(0,0,0,wet)
    let pose
    for(let i=1;i<=fps;i++){
       const t=i/fps
       pose=strand.move(t,.21,-.25,wet)
       assert.deepEqual(strand.move(t,-.36,.84,wet),pose)
       if(i===fps/5){
          const dx=pose.x-.21,dz=pose.z+.25
          assert.ok(Math.hypot(dx,dz)<.18)
          return pose.x
       }
    }
 }
 for(const damp of [0,.5,1])assert.ok(Math.abs(take(15,damp)-take(120,damp))<1e-8)
 assert.ok(take(60,1)<take(60,0))
})

test('the wading step lifts the boot sooner while the supporting foot stays planted',()=>{
 for(const wade of [.2,.55,1]){
   const k=gaitRate(0,wade)
   const start=stepTarget(Math.PI/2,0,wade)
   for(let d=.01;d<.64;d+=.01){
      const ankle=stepTarget(Math.PI/2+k*d,0,wade)
      assert.ok(Math.abs(ankle.z+d-start.z)<1e-7)
   }
   assert.ok(stepTarget(2*Math.PI,0,wade).y>stepTarget(2*Math.PI,0).y+.14*wade)
 }
})
