import {weather} from '../src/vapour.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {atlas,hall,address} from '../src/atlas.js'
import {axis,western,interior,station,volume,reach,singular,principal} from '../src/reaches.js'
import {plan,rise,stone} from '../src/vertical.js'
import {wonder} from '../src/district.js'
import {passages} from '../src/passages.js'

test('the western courts form disjoint seven-bay squares beyond the lakes',()=>{
 assert.ok(!atlas.some(h=>western(h.x,h.z)))
 for(const i of [0,1,2,6,18,1108,80836]){
    let count=0
    for(let z=-9;z<=-3;z++)for(let x=axis(i)-3;x<=axis(i)+3;x++){
       const h=hall(x,z,7)
       assert.equal(station(x),i)
       assert.equal(plan(h).spiral,!interior(x,z))
       assert.ok(western(x,z))
       count+=Number(plan(h).spiral)
    }
    assert.equal(count,24)
 }
 for(const [x,z,n,name] of singular){
    const h=hall(x,z,n)
    assert.equal(h.name,name)
    assert.equal(wonder(h)[3],name)
    assert.equal(wonder(hall(x-7*400,z,n)),undefined)
 }
})
test('every central crossing lands on the surrounding stairs, including after a long journey',()=>{
 for(const n of [-122,-23,-12,-1,0,7,18,29,40,1000006].map(volume)){
    assert.ok(principal(n))
    for(const i of [0,1,2,8,1000]){
       for(let j=-3;j<=3;j++)for(const across of [false,true]){
          const x=axis(i)+(across?j:0),z=-6+(across?0:j)
          const h=hall(x,z,n),y=n*rise
          assert.equal(reach(x,z,n).base,n)
          for(let t=-24;t<=24;t+=1.5){
             const {floor,ceiling}=stone(h,across?t:0,across?0:t,y)
             assert.equal(floor,y,address(h))
             assert.ok(ceiling-y>2,address(h))
          }
       }
    }
 }
})
test('a new dry start always has a load-bearing floor',()=>{
 for(const p of Object.values(passages)){
    if(!p.address||!western(...p.address)||p.from[1]<0)continue
    const [x,y,z]=p.from
    const h=hall(...p.address)
    assert.equal(stone(h,x,z,y).floor,y,h.name)
 }
})
test('the engine and the bell can be located by ear and fall silent beyond their vaults',async()=>{
 const {mechanism,orbitRate}=await import('../src/resonance.js')
 const point={x:-11*48+20,y:118,z:-6*48}
 const a=mechanism(point,0,20),b=mechanism(point,Math.PI,20)
 assert.ok(a.pan<0&&b.pan>0)
 assert.equal(a.level,b.level)
 assert.equal(mechanism(point,0,20+2*Math.PI/Math.abs(orbitRate)).strike,a.strike+12)
 assert.ok(mechanism({...point,y:-138},.7,20).deep)
 assert.equal(mechanism({...point,x:0},0,20),undefined)
})
test('the same flock stays on its world path across galleries and changes of storey',async()=>{
 const {flightLine,wheel,thermal}=await import('../src/thermal.js')
 const {Vector3}=await import('../vendor/three.module.min.js')
 for(const i of [0,1,2,346])for(const n of [7,40,617]){
    const places=[hall(axis(i),-6,n),hall(axis(i)+1,-6,n),hall(axis(i)+1,-7,n+1)]
    for(const path of [flightLine,wheel]){
       for(const t of [0,37,162]){
          const [p,q,r]=places.map(h=>path(new Vector3(),thermal(h),t,2,.27,.52,.23)
             .add(new Vector3(h.x*48,0,h.z*48)))
          assert.ok(p.distanceTo(q)<1e-9&&p.distanceTo(r)<1e-9)
          assert.ok(p.y>12*volume(n))
       }
    }
 }
})
test('rain crosses the causeway continuously, leaves wet marble, then clears',async()=>{
 const p={x:-528,y:84,z:-247}
 const air=t=>weather(hall(-11,-5,7),t,false,p)
 assert.equal(air(14).rain,0)
 assert.equal(air(54).rain,1)
 assert.ok(air(74).damp>.5&&!air(74).rain)
 assert.equal(air(92).damp,0)
 assert.equal(weather(hall(-11,-5,7),54,true,p).rain,0)
 assert.equal(weather(hall(-11,-5,0),54,false,{...p,y:0}).damp,0)
 for(let t=0;t<125;t+=.1){
    const sill={...p,x:-528+24}
    const a=weather(hall(-11,-5,7),t,false,sill)
    const b=weather(hall(-10,-5,7),t,false,sill)
    assert.equal(a.rain,b.rain)
    assert.equal(a.damp,b.damp)
    assert.ok(a.rain>=0&&a.rain<=1&&a.damp>=a.rain-1e-7)
 }
})
test('the whale has two stair approaches and a continuous return beside each eye',()=>{
 const level=240
 for(const s of [-1,1]){
    for(let x=-144;x<=144;x+=.25){
       const u=Math.round(x/48),h=hall(-18+u,-5,20)
       assert.equal(stone(h,x-u*48,0,level).floor,level)
    }
    for(let z=48;z>19;z-=.25){
       const v=Math.round(z/48),h=hall(-18,-6+v,20)
       assert.equal(stone(h,s*19.41,z-v*48,level).floor,level)
    }
    for(let x=14.8;x<=19.41;x+=.12){
       assert.equal(stone(hall(-18,-6,20),s*x,21,level).floor,level)
    }
 }
})

test('every tread of the six turns has real stone, clear air and space to pass below',async()=>{
 const {grandPoint,altitude,pitchLength,wellTread}=await import('../src/grand.js')
 for(let j=0;j<=1320;j++){
    const {x,y,z}=grandPoint(-j*pitchLength)
    assert.equal(wellTread(x,z,y),altitude(j))
    const h=hall(-39,-6,Math.floor(y/12))
    const top=stone(h,x,z,y)
    assert.ok(Math.abs(top.floor-y)<1e-6,JSON.stringify({j,y,top}))
    assert.ok(top.ceiling>y+2.15,JSON.stringify({j,y,top}))
    if(j%660>22&&j%660<638){
       const below=stone(h,x,z,y-3)
       assert.ok(below.floor<y-3&&below.ceiling>y-1,JSON.stringify({j,y,below}))
    }
 }
})
test('the wire swings clear of the ring and strikes only on the downbeat',async()=>{
 const {motion,frequency,pin,arm}=await import('../src/grand.js')
 const {mechanism}=await import('../src/resonance.js')
 const ear={x:-39*48,y:96,z:-6*48+14}
 const half=Math.PI/frequency
 for(let k=1;k<20;k++){
    const t=k*half
    const a=mechanism(ear,0,t-.001),b=mechanism(ear,0,t+.001)
    assert.equal(a.strike+1,b.strike)
    assert.ok(a.pan*b.pan<0)
    assert.ok(b.speed>.999)
    const p=motion(t+.5*half)
    assert.ok(Math.abs(Math.hypot(p.x,p.z,p.y-pin)-arm)<1e-9)
    assert.ok(Math.hypot(p.x,p.z)*(pin-216)/(pin-p.y)<9)
    const atPin=mechanism({...ear,y:348},0,t)
    assert.ok(atPin.level>.5&&atPin.wind.level===0)
 }
})
test('the arcade piers keep one footing and their balconies lead to the outer walk',async()=>{
 const {elevation}=await import('../src/arcades-west.js')
 const types=new Set()
 for(const i of [0,1,3,4,5,8,113,18739]){
    for(let u=-2;u<=2;u++)for(let v=-2;v<=2;v++){
       const e=elevation(i,u,v,7)
       if(!e)continue
       for(const base of [-23,-1,0,7,18,29,117,11007]){
          const q=elevation(i,u,v,base)
          assert.equal(q.offset,e.offset)
          const h=hall(axis(i)+u,-6+v,base)
          assert.equal(plan(h).piers.filter(p=>p.arcade).length,2)
          if(!q.upper)continue
          types.add(q.kind)
          if(!q.lower)continue
          const g=hall(h.x,h.z,base+4),y=12*g.storey
          for(let t=0;t<=1;t+=.02){
             const d=e.offset*(1-t)+21.2*t*Math.sign(e.offset)
             const {floor,ceiling}=stone(g,e.across?0:d,e.across?d:0,y)
             assert.equal(floor,y)
             assert.ok(ceiling-y>3)
          }
       }
    }
 }
 assert.equal(types.size,4)
})
test('the rays circle above a clear swimming lane between the Angels',async()=>{
 const {ray}=await import('../src/rays.js')
 const g=ray()
 g.computeBoundingBox()
 assert.ok(g.boundingBox.max.x>5&&g.boundingBox.min.x< -5&&g.boundingBox.min.z< -6)
 assert.ok(g.attributes.normal.array.every(Number.isFinite))
 assert.equal(g.attributes.color.count,g.attributes.position.count)
 const p=passages.SouthernSky,h=hall(...p.address)
 assert.equal(wonder(h)[3],'The Southern Sky')
 for(let z=-23;z<=23;z+=.17){
    const sample=stone(h,0,z,p.from[1])
    assert.ok(sample.floor<=p.from[1]&&sample.ceiling>p.from[1]+2)
 }
})

import {compass,rubbing} from '../src/emblems.js'
import {sealFor} from '../src/sketchbook.js'
test('the crossing and its field-book rubbing agree throughout each western vault',()=>{
 assert.equal(sealFor('-7,-6,7'),undefined)
 assert.equal(sealFor('-8,-2,7'),undefined)
 assert.equal(sealFor('-8,-3,bad'),undefined)
 for(const base of [-34,-23,-12,-1,0,7,18,29,110007]){
    const codes=new Set()
    for(let i=0;i<280;i++){
       const c=compass(i,base)
       assert.deepEqual(sealFor([axis(i)+3,-3,base].join(',')),c)
       assert.deepEqual(sealFor([axis(i)-3,-9,base+(base===0?6:base===-1?0:10)].join(',')),c)
       assert.deepEqual([c.code>>16,c.code>>8&255],[c.points,c.beads])
       assert.notEqual(c.colour,compass(i+1,base).colour)
       assert.notEqual(c.colour,compass(i,volume(base-1)).colour)
       codes.add(c.code)
    }
    assert.equal(codes.size,280)
    const c=compass(45,base),svg=rubbing(c)
    assert.equal(svg.match(/cy="-83"/g).length,c.beads)
    assert.equal(svg.match(/<g transform/g).length,c.points)
    assert.doesNotMatch(svg,/NaN|undefined|Infinity/)
 }
})

import {canopy} from '../src/rainroof.js'
test('the hanging domes clear every road and keep their proportions on return',()=>{
 const styles=new Set(),colours=new Set()
 for(let i=0;i<140;i++)for(const n of [-12,-1,0,7,18,29,51,95,117]){
    const c=canopy(i,n)
    if(!c)continue
    const {radius,rise,hue}=c
    assert.ok(n>=7&&i>=6)
    assert.ok(27-radius*Math.sin(Math.PI/8)-3.9>2)
    assert.ok(27+rise<72)
    assert.deepEqual(c,canopy(i,n))
    styles.add(radius+','+rise)
    colours.add(hue)
 }
 assert.ok(styles.size>=80)
 assert.equal(colours.size,4)
 assert.ok(canopy(6,7).figures)
})

import {roofAt,exposed} from '../src/rainroof.js'
test('the slant of the rain carries it through the eye and under the lip of the roof',()=>{
 const x=-53*48,z=-6*48,y=84
 const point=(a,b=0,c=0)=>({x:x+a,y:y+b,z:z+c})
 const roof=roofAt(point(0))
 assert.deepEqual(roof,[x,y+27,46,37])
 assert.equal(exposed(point(-13,0,4)),1)
 assert.equal(exposed(point(18)),0)
 assert.equal(exposed(point(18,73)),1)
 assert.equal(exposed(point(-50)),0)
 assert.equal(exposed(point(50)),1)
 for(let i=0;i<3;i++){
    const door={x:-384-336*i,y:84+132*i,z}
    assert.equal(exposed(door),0)
    assert.equal(exposed({...door,y:door.y+5}),1)
    assert.equal(exposed({...door,z:z+7}),1)
 }
 const dry=weather(hall(-53,-6,7),84,false,point(18))
 const wet=weather(hall(-53,-6,7),84,false,point(-13,0,4))
 assert.equal(dry.exposure,0)
 assert.equal(wet.exposure,1)
 assert.ok(dry.rain>.75&&wet.rain>.75)
})
