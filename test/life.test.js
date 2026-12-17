import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three.module.min.js'
import {greetingAt,billTaps,cycleOfCalls} from '../src/seabirds.js'
import {arrival,viewpoints} from '../src/arrival.js'
import {atlas} from '../src/atlas.js'
import {outsidePass} from '../src/sea.js'
import {perchedAt,sparrows} from '../src/sparrows.js'
import {flight,warningFlight} from '../src/flight.js'
import {forecast} from '../src/almanac.js'
import {tide} from '../src/atlas.js'

test('the sparrows settle on the Gardener and then above the hive, in order',()=>{
  const room=new T.Group()
  const update=sparrows(room,new T.MeshBasicMaterial(),()=>.41)
  const group=room.children[0]
  assert.equal(group.children[8].count,112)
  for(const [i,m] of group.children.slice(0,8).entries()){
    const lag=.156*i
    for(const [time,place] of [[22,0],[24,1],[53.95,1],[54.1,0],[63.1,2],[122.97,2],[123.1,0]]){
      const phase=time+lag
      update('tides',8,phase,false)
      const spot=perchedAt(phase,i)
      assert.equal(m.visible,!!place)
      assert.equal(!!spot,!!place)
      if(spot){
        assert.ok(m.position.distanceTo(spot)<.01)
        assert.ok(place===1?spot.y>5&&spot.y<8:spot.y>17&&spot.y<21)
      }
    }
  }
  update('tides',8,74,true)
  assert.ok(group.children.slice(0,8).every(m=>m.visible))
  update('bulls',8,74,false)
  assert.ok(!group.visible)
})

test('warning flights skim, climb and spiral, then stay above the flood',()=>{
  const room=new T.Group(),matrix=new T.Matrix4(),eye=new T.Vector3(0,2,6)
  let seed=51
  const update=warningFlight(room,new T.MeshBasicMaterial(),()=>((seed=seed*16807%2147483647)/2147483647))
  const mesh=room.children[0]
  const flightAt=phase=>{
    const water=tide(phase),reading=forecast(phase,atlas[0],eye)
    const call=update(3,water,reading,eye)
    assert.equal(call.rank,reading.sign.rank)
    const heights=[]
    let nearest=Infinity
    for(let i=0;i<mesh.count;i++){
       mesh.getMatrixAt(i,matrix)
       assert.ok(matrix.elements.every(Number.isFinite))
       assert.ok(matrix.elements[13]>water.height)
       heights.push(matrix.elements[13])
       nearest=Math.min(nearest,new T.Vector3().setFromMatrixPosition(matrix).distanceTo(eye))
    }
    assert.ok(Math.abs(nearest-call.distanceTo(eye))<1e-5)
    const before=mesh.instanceMatrix.array.slice()
    update(3.5,water,reading,eye)
    assert.notDeepEqual(mesh.instanceMatrix.array,before)
    return heights
  }
  const low=flightAt(51),rising=flightAt(82),spiral=flightAt(102.2)
  assert.ok(low.length<rising.length&&rising.length<spiral.length)
  assert.ok(Math.max(...low)<4&&Math.max(...rising)>9&&Math.max(...spiral)>20)
  assert.ok(Math.min(...flightAt(120))>22&&Math.max(...flightAt(142))<14)
  assert.equal(update(4,tide(14),null),undefined)
  assert.equal(mesh.visible,false)
})

test('the sleeping hall has a low pass between the nets and plinth before the caption',()=>{
  const room=new T.Group(),bed=atlas[5],eye=new T.Vector3(-10,2,17.66)
  const update=warningFlight(room,new T.MeshBasicMaterial(),()=>.5)
  const reading=forecast(80.5,bed,{x:-10,y:0,z:bed.z*48+17.66})
  assert.ok(reading.sign&&!reading.visible)
  let lowPass=false
  for(let t=0;t<6;t+=.1){
    const p=update(t,tide(80.5,'bed'),reading,eye,'bed')
    if(p.x>-12&&p.x< -8&&p.z>13.5&&p.z<15.5&&p.y<2)lowPass=true
  }
  assert.ok(lowPass)
})

test('the spiral stays above the changing tide and continues through the doorway',()=>{
  const room=new T.Group()
  let seed=51
  const update=flight(room,new T.MeshBasicMaterial(),()=>((seed=seed*16807%2147483647)/2147483647))
  const mesh=room.children[0],matrix=new T.Matrix4()
  for(const phase of [0,73,98,119,121,140]){
    const water=tide(phase)
    update(11.12,water,'flight')
    assert.equal(mesh.position.z,48)
    const before=mesh.instanceMatrix.array.slice()
    update(11.12,water,'swirl')
    assert.equal(mesh.position.z,0)
    assert.deepEqual(mesh.instanceMatrix.array,before)
    for(let i=0;i<mesh.count;i++){
       mesh.getMatrixAt(i,matrix)
       assert.ok(matrix.elements.every(Number.isFinite))
       assert.ok(matrix.elements[13]>water.height)
    }
  }
  update(11.12,tide(73),'lake')
  assert.equal(mesh.visible,false)
})

test('both albatrosses face inwards for each tap and spread their wings in turn',()=>{
  for(const t of billTaps)for(const i of [0,1]){
    const motion=greetingAt(t,i)
    assert.equal(motion.turn,1)
    assert.equal(motion.tap,1)
  }
  for(const i of [0,1]){
    const t=17.109+.192*i
    const motion=greetingAt(t,i)
    assert.ok(motion.lift>.92)
    assert.ok(motion.lift>greetingAt(t-.4,i).lift)
    assert.ok(Math.abs(motion.lift-greetingAt(t+cycleOfCalls,i).lift)<1e-8)
  }
  const h=atlas.find(r=>r.kind==='nest')
  const views=viewpoints(h).map(([id])=>arrival(h,121,id))
  assert.equal(views.filter(v=>v.hatched).length,1)
  assert.equal(views.find(v=>v.hatched).phase,121)
})

test('submerged objects leave the mirror but stay in the direct view',()=>{
  const cam=new T.PerspectiveCamera(67,16/9,.065,245)
  const box=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial())
  const frustum=new T.Frustum().setFromProjectionMatrix(cam.projectionMatrix)
  box.position.set(0,-1,-5)
  box.updateMatrixWorld()
  assert.equal(outsidePass(box,frustum,0),true)
  assert.equal(outsidePass(box,frustum),false)
  box.position.y=-.25
  box.updateMatrixWorld()
  assert.equal(outsidePass(box,frustum,0),false)
  box.position.x=18
  box.updateMatrixWorld()
  assert.equal(outsidePass(box,frustum),true)
  // Rejecting the parent would also hide an extended wing.
  box.add(new T.Mesh())
  assert.equal(outsidePass(box,frustum),false)
})

test('in the Second North-Eastern Hall the two groups visit all three pairs in order',()=>{
 const root=new T.Group()
 const update=sparrows(root,new T.MeshBasicMaterial(),()=>.5)
 for(const [t,z] of [[15,-12],[46,0],[71,12]]){
   update('trumpet',t,t,false)
   for(let i=0;i<8;i++){
      const p=perchedAt(t,i,'trumpet')
      assert.ok(p&&Math.abs(p.z-z)<3)
      assert.equal(p.x<0,i<4)
      assert.ok(root.children[0].children[i].position.distanceTo(p)<.01)
   }
 }
 for(const t of [6,34,60,87]){
   update('trumpet',t,t,false)
   assert.ok(root.children[0].children[9].visible)
   assert.equal(perchedAt(t,2,'trumpet'),null)
 }
})
