import test from 'node:test'
import assert from 'node:assert/strict'
import {channel,rate,area,discharge} from '../src/soundings.js'
import {cycle,tide,localTide,hall,span} from '../src/atlas.js'
import {opening} from '../src/vertical.js'
import {westFrame,cuts,westDuration} from '../src/westward.js'
const read=channel(cycle,tide)

test('every face carries a single shared flux throughout a tide, including the last step',()=>{
 for(let j=0;j<cycle*rate;j++){
    const t=j/rate
    let total=0
    for(let i=0;i<7;i++){
       const cell=read(t,i),after=read(t+1/rate,i)
       const dv=area*(after.height-cell.height)
       const q=cell.north-cell.south
       assert.ok(Math.abs(dv-q/rate)<1e-6,JSON.stringify({j,i,dv,q}))
       if(i)assert.equal(cell.north,read(t,i-1).south)
       total+=dv
    }
    assert.ok(Math.abs(total-(read(t,0).north-read(t,6).south)/rate)<1e-6)
 }
})
test('the western sea backs up, passes a dry sill through the grilles and reverses on the ebb',()=>{
 assert.equal(discharge(-12,-16,true),0)
 assert.ok(discharge(-1,-2,true)>0)
 assert.equal(discharge(-2,-1,true),-discharge(-1,-2,true))
 assert.ok(!opening(hall(-11,-9,-1),'z',-1,11,-6))
 assert.ok(read(120,0).north>0&&read(120,0).height>read(120,3).height)
 assert.ok(read(139,0).north<0&&read(139,0).height<read(139,3).height)
 assert.ok(read(139,3).height>tide(139).height)
 assert.ok(read(53,3).height<0)
 assert.deepEqual(read(-10,3),read(170,3))
 assert.equal(read(139,1).height,read(139,5).height)
 assert.equal(read(139,1).north,-read(139,5).south)
})
test('the western waterline and current are continuous at internal and exterior faces',()=>{
 for(const t of [21,65.6,101,113,122.5,146])for(let x=-15;x<=-8;x++)for(let z=-9;z<=-3;z++){
    const h=hall(x,z)
    for(const [u,v] of [[0,1],[0,-1],[1,0],[-1,0]])for(const d of [-6.5,0,6.5]){
       const other=hall(x+u,z+v)
       const p={x:(x+u/2)*span+d*v,z:(z+v/2)*span+d*u,y:1}
       const a=localTide(t,h,p),b=localTide(t,other,p)
       assert.ok(Math.abs(a.height-b.height)<1e-6,h.name+' to '+other.name)
       assert.ok(Math.abs((a.currentZ||0)-(b.currentZ||0))<1e-7)
    }
 }
})
test('the guided visit follows the local water and keeps a finite view on either side of every cut',()=>{
 for(const [i,shot] of cuts.entries()){
    for(let j=0;j<shot.seconds*24;j++){
       const {index,lamp,args,evening}=westFrame(shot.at+j/24)
       assert.equal(i,index)
       assert.equal(lamp,shot.effect==='lamp')
       assert.equal(evening,shot.effect==='evening')
       assert.ok(args.slice(1).every(Number.isFinite))
       if(shot.effect==='float'){
          const [room,x,y,z,,,phase]=args
          const h=hall(...room)
          const w=localTide(phase,h,{x:48*h.x+x,z:48*h.z+z,y})
          assert.ok(y>w.height+1&&y<w.height+1.75)
       }
    }
 }
 assert.equal(westFrame(westDuration).index,cuts.length-1)
})

import {pipes,pipeWalls,breath} from '../src/organ.js'
import {sounding,windChest} from '../src/organ-sound.js'
import {middleGauge} from '../src/atlas.js'
test('the two ranks answer the actual flood and ebb on opposite sides of the walk',()=>{
 const eye={x:-25*span,y:1.65,z:-6*span+19}
 const sounded=new Set()
 for(let j=0;j<cycle*12;j++){
    const phase=j/12,gauge=middleGauge(phase)
    assert.deepEqual(gauge,read(phase,3))
    const notes=sounding(eye,0,phase)
    const reverse=sounding(eye,Math.PI,phase)
    assert.ok(notes.length<=3)
    for(const [i,{pipe,power,pan}] of notes.entries()){
       assert.equal(Math.sign(gauge.south-gauge.north),pipe.side)
       assert.equal(Math.sign(pan),pipe.side)
       assert.ok(Math.abs(pan+reverse[i].pan)<1e-8)
       assert.equal(power,breath(pipe,gauge))
       assert.ok(power>.01&&power<=1)
       sounded.add(pipe)
    }
 }
 assert.equal(sounded.size,pipes.length)
 assert.equal(sounded.size,18)
 assert.deepEqual(sounding({x:0,y:0,z:0},0,59),[])
 for(let n=-1;n<=5;n++){
    const piers=[]
    pipeWalls(n,piers)
    assert.equal(piers.length,pipes.filter(p=>p.top>n*12).length)
    for(const p of piers)assert.ok(Math.abs(p.x)-p.r>5.6&&p.height>0&&p.height<=12)
 }
})
test('air voices are reused while sounding and fade when the listener leaves',()=>{
 let playing=0,starts=0
 function param(){
    return {setTargetAtTime(x,t,tau){assert.ok(Number.isFinite(x+t+tau)&&tau>0)}}
 }
 function node(){return {connect:n=>n,gain:param(),pan:param(),detune:param(),frequency:param()}}
 const ctx={currentTime:0,createPeriodicWave(){return {}},createGain:node,createStereoPanner:node,
    createOscillator(){return {...node(),setPeriodicWave(){},start(){playing++;starts++},stop(){playing--}}}}
 const play=windChest(ctx,node(),node()),eye={x:-1200,y:2,z:-269}
 for(let i=0;i<3;i++){
    play(eye,0,59,false)
    assert.ok(starts===playing&&playing>0)
    assert.ok(playing<=3)
 }
 for(let j=0;j<cycle*10;j++){
    ctx.currentTime+=.1;play(eye,0,j/10,false)
    assert.ok(playing>=0&&playing<=3)
 }
 assert.ok(starts>=18&&starts<50)
 play({x:0,y:0,z:0},0,0,false)
 assert.equal(playing,0)
})
