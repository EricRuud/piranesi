import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from '../vendor/three.module.min.js'
import {atlas,at,hall,span,tide,cycle,sheltered,localTide} from '../src/atlas.js'
import {loadStone,replacements,models} from '../src/load.js'
import {world} from '../src/house.js'
import {setupLight,uniforms} from '../src/light.js'
import {life} from '../src/life.js'
import {sea} from '../src/sea.js'
import {expedition,visitor} from '../src/expedition.js'
import {faces} from '../src/travellers.js'
import {traversal} from '../src/traversal.js'
import {passages} from '../src/passages.js'
import {lip,palm} from '../src/gash.js'
import {bedside} from '../src/arrival.js'
import {directions} from '../src/directions.js'
import {exchange,delivery} from '../src/voices.js'
import {archStone,stairStone,upperFloor} from '../src/upper.js'
import {archFloor,archLevel,archLeap,archHang} from '../src/archwalk.js'
import {deckGap} from '../src/arcades.js'
import {weather} from '../src/vapour.js'
import {arrivalFront,frontAt} from '../src/breaker.js'
import {purchase} from '../src/motion.js'

test('tide cycle is continuous, rises in three stages and leaves the lakes undisturbed',()=>{
  assert.equal(tide(0).height,tide(cycle).height)
  for(let i=0;i<=cycle;i+=.25){
    assert.ok(Math.abs(tide(i).height-tide(i+.25).height)<.55)
    assert.equal(tide(i,'lake').height,1.45)
    assert.equal(tide(i,'coral').height,-9)
  }
  assert.ok(tide(74).height>0&&tide(74).height<.35)
  assert.ok(tide(102).height>2&&tide(102).height<3)
  assert.ok(tide(121).height>15)
  assert.ok(tide(121,'nest').height>0&&tide(121,'nest').height<.05)
  for(let i=0;i<=cycle;i+=.5){
    assert.ok(tide(i,'nest').height<=.05)
    assert.equal(tide(i,'nest').surge,0)
  }
})
test('wind uncovers the lower pavement and the returning sea spares the nest',()=>{
  const ebb=t=>tide(t,'nest').height
  assert.equal(ebb(0),ebb(cycle))
  assert.ok(ebb(4)<-8&&ebb(22)<-8)
  assert.ok(ebb(30)>-8&&ebb(30)<-6.22)
  assert.ok(ebb(36)>-6.22)
  for(let i=0;i<=cycle;i+=.25){
    assert.ok(Math.abs(ebb(i)-ebb(i+.25))<.112)
    assert.ok(ebb(i)<.05)
  }
})
test('atlas coordinates are unique and preserve key adjacencies',()=>{
  for(const room of atlas)assert.equal(at(room.x*span,room.z*span),room)
  assert.equal(hall(0,0).kind,'bulls')
  assert.equal(hall(-1,0).kind,'giants')
  assert.equal(hall(-2,-2).kind,'tides')
  assert.equal(hall(-4,-2).kind,'faun')
  assert.equal(hall(-5,-2).name,'Fifth North-Western Hall')
  assert.equal(hall(0,-5).kind,'ape')
})
test('offline bundle contains loadable sculpts and every imported module',async()=>{
  const file=await readFile('The House.html','utf8')
  const script=file.split('<script>')[1].split('</script>')[0]
  new Function(script)
  const modules=JSON.parse(script.split(';const js=')[1].split(';\nconst imports={}')[0])
  for(const [name,src] of Object.entries(modules)){
    for(const dep of src.matchAll(/from "house:([^"]+)"/g))assert.ok(dep[1] in modules,name+': '+dep[1])
    assert.doesNotMatch(src,/\bfrom\s*['"]\.\.?(?:\/)/)
  }
  global.window={assets:JSON.parse(script.split(';const js=')[0].slice('window.assets='.length))}
  global.ProgressEvent??=class{}
  for(const [name,data] of Object.entries(window.assets))
    assert.ok(Buffer.from(data.split(',')[1],'base64').equals(await readFile('assets/'+name)),name+' has changed. Rebuild.')
  await loadStone()
  const orig=models.angel[0]
  await replacements()
  assert.notEqual(models.angel[0],orig)
  for(const [key,sculpts] of Object.entries(models))for(const g of sculpts){
    g.computeBoundingBox()
    const small=['loose','relic','folded','monkey','rest','worn'].includes(key)
    const size=g.boundingBox.getSize(new T.Vector3())
    if(small){
       assert.ok(size.y>.03&&size.y<.9&&size.length()>.16,key)
    }else if(key==='trampled'){
       // The reclining figure is modelled along Z, with the hands below the lip.
       assert.ok(size.z>1.92&&g.boundingBox.min.y<-.47&&size.x>.68)
    }else if(key==='waves')assert.ok(size.y>1.34&&size.x>2,key)
    else assert.ok(g.boundingBox.max.y>1.5,key)
    assert.ok(g.attributes.position.count>400)
    if(g.index)for(const i of g.index.array)if(i>=g.attributes.position.count)assert.fail('Invalid triangle')
  }
})
test('every atlas destination builds, moves and disposes its neighboring rooms',async()=>{
  const original=T.TextureLoader.prototype.loadAsync
  T.TextureLoader.prototype.loadAsync=async()=>new T.Texture()
  global.document={createElement:()=>({getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})}
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(67,1.6,.065,245)
  const shadow=await setupLight(scene)
  T.TextureLoader.prototype.loadAsync=original
  const space=world(scene),animals=life(scene)
  const renderer={setRenderTarget(){},render(s,c){s.updateMatrixWorld();c.updateMatrixWorld()}}
  const water=sea(renderer,scene,cam)
  water.resize(1280,720)
  const checked=new WeakSet()
  for(const h of atlas){
    space.enter(h);animals.enter(h)
    const c=new T.Vector3(h.x*span,8,h.z*span)
    cam.position.copy(c)
    space.collide(cam.position);space.adjust(cam.position)
    shadow(renderer,c)
    for(const phase of [0,73,100,121]){
      const w=tide(phase,h.kind)
      const {cold}=weather(h,phase,phase>=100)
      space.season(cold)
      animals.update(phase,w,cold,phase);water.draw(w)
    }
    assert.equal(scene.children.length,15)
    scene.traverseVisible(o=>{
      if(o.matrixWorld.elements.some(a=>!Number.isFinite(a)))assert.fail(h.name)
      if(o.isInstancedMesh&&o.instanceMatrix.array.some(a=>!Number.isFinite(a)))assert.fail(h.name)
      if(o.isMesh&&!checked.has(o.geometry)){
        checked.add(o.geometry)
        for(const [key,attr] of Object.entries(o.geometry.attributes)){
          if(attr.array.some(a=>!Number.isFinite(a)))assert.fail(h.name+' has invalid '+key)
        }
      }
    })
    space.season(false)
  }
})

test('a question lifts the brow, then the visitor waits quietly for an answer',()=>{
  const motion=delivery('Now? Yes.',2)
  const frames=Array.from({length:100},(_,i)=>motion(2+i/60))
  assert.ok(frames.some(f=>f.jaw>.8&&f.brow>.7))
  assert.ok(frames.some(f=>f.jaw>.4&&f.brow<.2))
  assert.deepEqual(motion(5),{jaw:0,brow:0,weight:0})
})

test('the conversation keeps the eyes above the journal and returns to the same shoulder',async()=>{
  const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
  const h=atlas[13]
  space.enter(h)
  for(const aspect of [16/9,430/880])for(const [x,z] of [[4.52,.51],[6.26,0],[6.87,-1.46],[6.54,1.23]]){
    const cam=new T.PerspectiveCamera(59,aspect,.04,300)
    walker.start(h,x,z,-1.17,0,14)
    const pose=t=>walker.pose(t,cam,-1.17,-.08,space.clip,14)
    pose(1)
    const shoulder=cam.position.clone(),foot=walker.foot.clone()
    walker.topic='ask'
    walker.reply=delivery('Now?',1.74)
    pose(2)
    cam.updateMatrixWorld()
    const eye=new T.Vector3(h.x*span+visitor.x-.014,1.68,h.z*span+visitor.z).project(cam)
    assert.ok(Math.abs(eye.x)<.35&&eye.y>.07&&eye.y<.72&&Math.abs(eye.z)<1,eye.toArray().join(','))
    assert.ok(uniforms.expression.value.x>.8)
    assert.equal(uniforms.walker.value.w,-1)
    assert.ok(shoulder.distanceTo(cam.position)>.5)
    walker.topic=''
    pose(3)
    assert.equal(uniforms.expression.value.x,0)
    assert.ok(uniforms.walker.value.w>=0)
    assert.ok(shoulder.distanceTo(cam.position)<.05)
    assert.deepEqual(walker.foot,foot)
  }
})

test('the eight Minotaurs keep their places through the first and second doorway',()=>{
  const scene=new T.Scene(),space=world(scene)
  const watchers=Array.from({length:8},(_,i)=>models['watch'+i][1])
  function locations(z){
    space.enter(hall(0,z))
    scene.updateMatrixWorld()
    return watchers.map(geometry=>{
      const mesh=scene.getObjectByProperty('geometry',geometry)
      assert.ok(mesh,'missing guardian from hall '+z)
      const matrix=new T.Matrix4()
      if(mesh.isInstancedMesh)mesh.getMatrixAt(0,matrix)
      return new T.Vector3().setFromMatrixPosition(matrix.premultiply(mesh.matrixWorld))
    })
  }
  const distant=locations(-2),next=locations(-1),inside=locations(0)
  for(let i=0;i<8;i++){
    assert.ok(distant[i].distanceTo(next[i])<.001)
    assert.ok(next[i].distanceTo(inside[i])<.001)
  }
})

test('a threshold has one waterline right up to each jamb, even by the lake and coral',()=>{
  const rooms=[...atlas,hall(16,0),hall(23,0)]
  for(const h of rooms)for(let i=0;i<=cycle;i+=2){
    if(sheltered(h.kind))assert.ok(tide(i,h.kind).height<-.4,h.name)
    for(const [a,b] of [[0,1],[0,-1],[1,0],[-1,0]]){
      const next=hall(h.x+a,h.z+b)
      for(const edge of [-6.52,0,6.52]){
         const pos={x:span*(h.x+a*.5)+b*edge,z:span*(h.z+b*.5)+a*edge}
         const from=localTide(i,h,pos),to=localTide(i,next,pos)
         assert.ok(Math.abs(from.height-to.height)<.001)
         assert.ok(Math.abs(from.surge-to.surge)<.001)
      }
    }
  }
})

test('water does not bleed diagonally through the masonry or drain the hive ledge',()=>{
 for(const [id,x,z] of [[0,-20.6,8.87],[5,-10.04,17.66],[13,-21.22,21.21],[13,-21.21,21.22]]){
   const h=atlas[id],pos={x:h.x*span+x,z:h.z*span+z}
   assert.deepEqual(localTide(121,h,pos),tide(121,h.kind))
 }
 for(const [id,x,z] of [[9,5.47,-19.83],[13,7,0],[5,-10.04,17.66]]){
   const h=atlas[id]
   assert.ok(localTide(121,h,{x:h.x*span+x,z:h.z*span+z}).height<0)
 }
})

test('the bank of low cloud extends through an open arch without passing through a wall',()=>{
 const north=hall(20,-21),south=hall(20,-20)
 const sill={x:north.x*span+6.52,z:north.z*span+24}
 for(const winter of [false,true]){
    const a=weather(north,71,winter,sill),b=weather(south,71,winter,sill)
    assert.ok(Math.abs(a.low-b.low)<.0001&&Math.abs(a.overcast-b.overcast)<.0001)
 }
 assert.equal(weather(north,71,false,sill).low,.5)
 assert.equal(weather(north,71,false,{...sill,x:sill.x+3}).low,0)
 assert.equal(weather(south,71,false,{...sill,z:sill.z+8}).low,1)
})

test('the approaches to the ruins have room to enter before the first fallen block',()=>{
 const space=world(new T.Scene())
 for(const h of [...atlas.filter(h=>h.kind==='ruin'||h.kind==='lake'),hall(10,-4),hall(3,1),hall(18,-2)]){
   space.enter(h)
   const field=space.terrain()
   for(let j=-78;j<=78;j++)for(let k=2;k<=34;k++)for(const s of [-1,1]){
      const across=j/12,d=s*(24-k/12)
      assert.ok(field.height(across,d)<=0&&field.height(d,across)<=0,h.name)
   }
 }
})

// Use the same sculpts, collision volumes and input path as the game.
function walkFrom(space,walker,h,x,z,yaw,phase=14,step=1/60,level=0){
 const path=traversal(walker)
 space.enter(h)
 walker.start(h,x,z,yaw,level,phase)
 let pitch=-.055,time=0
 function run(seconds,options={}){
    const n=Math.max(1,Math.ceil(seconds/step)),dt=seconds/n
    const {action,...keys}=options
    if(action)path.act(yaw,pitch,action)
    for(let i=0;i<n;i++){
       time+=dt
       const f=path.move(dt,{forward:0,right:0,phase,collision:space.collide,change(next){space.enter(next);h=next},time,...keys,yaw,pitch})
       pitch=f.pitch;yaw=f.yaw
       assert.ok(Number.isFinite(walker.foot.length()+pitch+yaw))
    }
    return {x:walker.foot.x-h.x*span,y:walker.foot.y,z:walker.foot.z-h.z*span,yaw,pitch,near:walker.near(yaw)}
 }
 run(0)
 return run
}

test('follow the needle on foot from the bed to the last clue through a full tide',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 const path=traversal(walker),nav=directions(),seen=walker.visited
 const dt=1/24
 let [x,y,z,pitch,yaw]=bedside,h=atlas[5],doors=0
 space.enter(h)
 walker.start(h,x,z,yaw,y,73)
 const stops=['talk','chalk','pebbles','talk']
 for(let i=0;i<380/dt;i++){
    const near=walker.near(yaw),step=nav.guide(h,walker,space,undefined,near)
    if(!step)break
    if(near===stops[0]){
       assert.ok(step.stop)
       if(near==='talk'){
          exchange('ask',seen)
          if(seen.has('pebbles'))exchange('name',seen)
       }else seen.add(near)
       stops.shift()
       continue
    }
    // Only turn, move, wait and climb. The test must find the actual
    // interactions without relocating the body or changing the tide.
    const angle=Math.atan2(-step.dx,-step.dz)-yaw
    const delta=Math.atan2(Math.sin(angle),Math.cos(angle))
    const climb=step.hint==='Climb the western wall'||step.hint==='Swim to the hive'
    const turn=climb||step.stop?0:Math.max(-1.94*dt,Math.min(1.94*dt,delta))
    const forward=+(!climb&&!step.stop&&Math.abs(delta)<.78)
    const time=(i+1)*dt
    const f=path.move(dt,{time,phase:(73+time)%cycle,yaw:yaw+turn,pitch,forward,right:0,sprint:true,
       look:!!turn,grapple:climb,collision:space.collide,change(next){doors++;space.enter(next);h=next}})
    yaw=f.yaw;pitch=f.pitch
 }
 assert.deepEqual(stops,[])
 assert.ok(seen.has('hive'))
 assert.equal(doors,25)
})

test('running through the north door of the Twentieth Hall leads into a climbable heap',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 const from=hall(20,-21)
 for(const fps of [24,60]){
    const run=walkFrom(space,walker,from,4.01,22.08,Math.PI,14,1/fps)
    const keys={forward:1,sprint:true}
    const entrance=run(.62,keys)
    assert.ok(entrance.z< -22&&entrance.z> -24&&entrance.y===0)
    const high=run(4.72,{...keys,action:'grab',grapple:true})
    assert.ok(high.y>3.5&&high.z> -20)
 }
})

test('a plain shaft stops a run and offers no grab, jump catch or descent',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 const h=atlas[5]
 const run=walkFrom(space,walker,h,-12,8.61,0)
 assert.equal(space.blocks().find(b=>b.column&&b.x===-12&&b.z===6).courses,false)
 assert.equal(run(0).near,'')
 for(const action of ['grab','press']){
    for(let i=0;i<25;i++){
       const p=run(.08,{action:i===0?action:null,grapple:true,forward:1,sprint:true})
       assert.ok(!walker.grip&&!walker.mantle)
       assert.ok(p.z>7.25)
    }
    assert.ok(run(.8).y<1.7)
 }
 const upper=walkFrom(space,walker,h,-12.84,8.26,0,14,1/60,24)
 assert.notEqual(upper(0).near,'descend')
})

test('letting go of Climb rests both hands and boots on the carved courses',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 for(const dt of [1/60,1/25,.08]){
   const run=walkFrom(space,walker,atlas[5],-12,-3.39,0,14,dt)
   const up=run(3.71,{action:'grab',grapple:true})
   assert.ok(up.y>3&&walker.grip?.block?.courses)
   const hang=run(1)
   assert.ok(Math.abs(hang.y-up.y)<.16)
   assert.ok(Math.abs(run(.5).y-hang.y)<.001)
   for(const s of [-1,1])for(const hand of [true,false])
      assert.equal(purchase(hang.y,s,hand).lift,0)
   assert.ok(run(1,{forward:-1}).y<hang.y-.9)
 }
})

test('holding down on a rail passes the plain end to find the banded pier',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 const run=walkFrom(space,walker,atlas[5],-12.64,1.85,-Math.PI/2,14,1/60,24)
 assert.equal(run(1.65,{action:'press'}).near,'traverse')
 const p=run(5,{forward:-1,sprint:true})
 assert.ok(walker.grip?.block?.courses&&p.y<22)
 assert.equal(walker.grip.block.z,-6)
})

test('normal play reaches the gallery, broken crown and niche and can climb back down',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 for(const [id,x,z,yaw,phase,height] of [
    [5,bedside[0],bedside[2],bedside[4],14,24],
    [5,19,10,-Math.PI/2,14,24],
    [0,3.52,-16.2,0,14,24],
    [0,-16.37,8.87,Math.PI/2,14,15],
    [0,19,-18.5,0,121,24],
    [16,-1.17,-2.4,Math.PI/2,14,13.53]
 ]){
   for(const [dt,sprint] of [[1/60,false],[1/25,true],[.08,false]]){
     const run=walkFrom(space,walker,atlas[id],x,z,yaw,phase,dt)
     const description=atlas[id].name+' '+x+' at '+dt
     const top=run(22,{forward:id===16?1:0,sprint,action:'grab',grapple:true})
     assert.ok(Math.abs(top.y-height)<.01,description+' reached '+top.y)
     assert.equal(top.near,'descend',description)
     assert.equal(run(.7).y,top.y)
     assert.equal(run(1.5,{action:'press'}).near,'climbing',description)
     for(let i=0;i<240&&walker.grip;i++)run(.1,{forward:-1,sprint})
     assert.ok(!walker.grip&&!walker.mantle,description)
     const base=run(.8)
     if(id===16)assert.ok(base.y<7&&!walker.jump,description)
     else if(phase===121)assert.ok(walker.swim&&base.y>14&&base.y<17)
     else assert.equal(base.y,0,description)
   }
 }
})

test('reach the eye of the dome, walk its rim and descend one storey at a time',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 for(const rate of [15,60,120]){
    const a=Math.PI/12
    const run=walkFrom(space,walker,atlas[26],11.78*Math.sin(a),11.78*Math.cos(a),a,14,1/rate)
    const top=run(15,{grapple:true,action:'grab',sprint:true})
    assert.equal(top.y,18.05)
    assert.equal(top.near,'descend')
    const eye=run(5,{forward:1,sprint:true})
    assert.ok(Math.abs(Math.hypot(eye.x,eye.z)-3.67)<.12)
    assert.equal(eye.y,18.05)
    run(.45)
    const walk=run(8,{action:'press',forward:-1,sprint:true})
    assert.equal(walk.y,11.51)
    assert.ok(Math.hypot(walk.x,walk.z)>9.4)
    let at=walk
    for(let i=0;i<24&&at.near==='dome';i++)at=run(.1,{forward:1})
    assert.equal(at.near,'storey')
    run(.25)
    assert.equal(run(10,{action:'press',forward:-1,sprint:true}).y,0)
 }
})

test('taking the dome rim a fraction late lowers the feet onto the first course without a snap',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 for(const fps of [24,60,120]){
    const dt=1/fps
    const run=walkFrom(space,walker,atlas[26],0,3.87,Math.PI,14,dt,18.05)
    // Just outside the collar, within a hand’s breadth of the top.
    walker.foot.set(atlas[26].x*span,17.956,atlas[26].z*span+4.91)
    const start=run(dt,{action:'press'})
    assert.equal(start.near,'vault')
    let last=start
    for(let i=0;i<fps*1.2;i++){
       const at=run(dt)
       assert.ok(Math.hypot(at.z-last.z,at.y-last.y)<dt*6)
       last=at
    }
    assert.equal(last.near,'climbing')
    assert.ok(last.z>5.4)
 }
})

test('letting go on the dome slides to the walk and a fresh press can brake the slide',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 for(const rate of [15,60,120])for(const action of ['press','grab']){
    const run=walkFrom(space,walker,atlas[26],0,9.784,0,14,1/rate,11.51)
    const high=run(2.25,{action:'grab',grapple:true,sprint:true})
    const slip=run(.5,{action:'press',grapple:true})
    assert.equal(slip.near,'sliding')
    assert.ok(high.y>slip.y+.47)
    const caught=run(.1,{action})
    assert.equal(caught.near,'climbing')
    assert.equal(run(.54).y,caught.y)
    assert.equal(run(2.8,{action:'press'}).y,11.51)
    assert.ok(!walker.slide&&!walker.jump&&!walker.grip)
 }
})

test('catching the dome immediately carries the swing into the final pull-up',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 for(const fps of [45,60,120]){
    const dt=1/fps
    const run=walkFrom(space,walker,atlas[40],.54,4.12,Math.PI,14,dt,18.05)
    let last
    for(let i=0;i<fps&&!walker.slide;i++)last=run(dt,{forward:1})
    assert.ok(walker.slide)
    let pulled=false
    for(let i=0;i<2*fps;i++){
       const p=run(dt,{grapple:true,forward:1,sprint:true})
       if(walker.mantle){
          pulled=true
          assert.ok(Math.hypot(p.x-last.x,p.z-last.z)<6.2*dt)
       }
       last=p
    }
    assert.ok(pulled&&last.y===18.05)
 }
})

test('slipping off the upper rim turns into a slide that can be caught before landing',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 for(const fps of [15,60,120]){
    const start=z=>walkFrom(space,walker,atlas[26],0,z,Math.PI,14,1/fps,18.05)
    const go={forward:1,sprint:true}
    const run=start(3.87)
    assert.equal(run(.99,go).near,'sliding')
    run(1/fps,{action:'grab'})
    assert.equal(walker.impact?.sound,'catch')
    const held=run(.74)
    assert.ok(held.y>12&&held.y<16)
    assert.equal(held.near,'climbing')
    assert.equal(run(.28).y,held.y)
    assert.equal(run(4.6,{grapple:true,sprint:true}).y,18.05)
    for(const z of [3.87,3.275]){
       const out=start(z)
       const base=out(2.54,go)
       assert.equal(base.y,11.51)
       assert.ok(Math.hypot(base.x,base.z)<10.28)
       assert.equal(out(.45,go).y,base.y)
       out(.27)
       const side=out(.23,{right:1})
       assert.ok(Math.hypot(side.x-base.x,side.z-base.z)>.08)
    }
 }
})

test('approaching the ruined pier before grabbing still leads to the broken crown',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 for(const fps of [15,24,60,90])for(const turn of [-.075,0,.075]){
    for(const delay of [0,.42,1.2]){
       const run=walkFrom(space,walker,atlas[16],-1.17,-2.4,Math.PI/2+turn,14,1/fps)
       if(delay)run(delay,{forward:1})
       const top=run(13.5,{forward:+!!delay,action:'grab',grapple:true})
       assert.equal(top.near,'descend','lost route at '+fps+' Hz, '+delay+'s, '+turn)
       assert.ok(Math.abs(top.y-13.53)<.01)
    }
 }
})

test('rotating on either edge of a marked handhold eases the lens past the corner',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 const cam=new T.PerspectiveCamera(52,16/9,.065,245),eye=new T.Vector3()
 const h=atlas[5],dt=1/90
 space.enter(h)
 for(const side of [-1,1]){
    const path=traversal(walker)
    let yaw=0,pitch=-.05
    walker.start(h,3.52+side*1.055,-19.13,yaw,0,14)
    path.act(yaw,pitch,'grab')
    for(let i=0;i<540;i++){
       const time=i*dt,look=time>1.25
       if(look)yaw+=(time<3.57?1:-1)*side*1.94*dt
       const f=path.move(dt,{yaw,pitch,time,phase:14,forward:0,right:0,grapple:time<1,look,collision:space.collide})
       yaw=f.yaw;pitch=f.pitch
       walker.pose(time,cam,yaw,pitch,space.clip,14)
       assert.ok(walker.grip)
       if(look){
          assert.ok(cam.position.distanceTo(eye)<.22,'lens jumped at '+time+'s on side '+side)
          const x=cam.position.x-h.x*span-3.52,z=cam.position.z-h.z*span+19.62
          assert.ok(Math.abs(x)>1.28||z>.1||z< -1.1)
       }
       eye.copy(cam.position)
    }
 }
})

test('the northern wave can wash over a grip without breaking an ascent or swamping the lens',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 const cam=new T.PerspectiveCamera(52,16/9,.065,245)
 const h=atlas[0]
 for(const [x,z,yaw,start] of [[11.87,-8.3,Math.PI,108],[3.52,-16.2,0,109],[-16.37,8.87,Math.PI/2,112]]){
   for(const fps of [15,60]){
      const dt=1/fps,run=walkFrom(space,walker,h,x,z,yaw,start,dt)
      walker.visited.clear()
      let previous=walker.foot.y,count=0,holding=false
      for(let i=1;i<=fps*13;i++){
         const time=i/fps,phase=start+time
         const pos=run(dt,{phase,forward:1,grapple:time>=.23,sprint:true})
         assert.ok(Math.abs(pos.y-previous)<14*dt,'sudden waterline jump at '+phase)
         previous=pos.y
         if(!holding&&walker.grip)count++
         holding=!!walker.grip
         walker.pose(time,cam,pos.yaw,pos.pitch,space.clip,phase)
         const w=localTide(phase,h,walker.foot),p=cam.position
         const water=w.height+space.flood(phase).sample(p.x,p.z).rise
         assert.ok(p.y-water>.2)
         if(x<0&&phase===121)assert.ok(walker.visited.has('hive')&&walker.swim)
      }
      assert.equal(count,1)
      if(x>0)assert.equal(walker.foot.y,24)
      else assert.ok(walker.visited.has('hive')&&!walker.swim&&walker.foot.y===15)
   }
 }
})

test('on arrival in a flooded well the first press cannot start a submerged staircase',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 const h=atlas[32]
 space.enter(h)
 walker.start(h,.31,6,0,0,121)
 walker.action(0)
 assert.ok(!walker.stairs&&walker.swim&&walker.foot.y>15)
})

test('a swimmer meets the spiral at the inner lip and can climb all the way out',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 const a=.45,h=atlas[25]
 const cam=new T.PerspectiveCamera(52,16/9,.065,245)
 for(const fps of [15,60,120])for(const hold of [false,true]){
    const dt=1/fps
    const run=walkFrom(space,walker,h,1.53*Math.sin(a),1.53*Math.cos(a),a+Math.PI,41,dt)
    const edge=run(1.24,{forward:1})
    assert.ok(walker.swim&&Math.hypot(edge.x,edge.z)<2.5)
    assert.equal(edge.near,'rim')
    let taps=0,wasPulling=false,climbs=0,top
    for(let i=0;i<3.6*fps;i++){
       const grab=hold?i===0:walker.near(a+Math.PI)==='rim'
       if(grab)taps++
       top=run(dt,{action:grab?(hold?'grab':'press'):null,grapple:hold})
       if(walker.mantle&&!wasPulling)climbs++
       wasPulling=!!walker.mantle
       walker.pose(i*dt,cam,top.yaw,top.pitch,space.clip,41)
       // The stair at this angle spans y = -.85 to -.5.
       if(Math.hypot(top.x,top.z)>2.55)assert.ok(top.y>=-.501)
       const p=cam.position
       if(Math.hypot(p.x-h.x*span,p.z-h.z*span)>2.55)assert.ok(p.y>-.5)
       if(!walker.mantle&&top.y===-.5){
          assert.equal(top.near,'rim')
          assert.equal(walker.near(a+Math.PI/2),'stairs')
       }
    }
    assert.equal(climbs,2)
    assert.equal(taps,hold?1:2)
    assert.ok(top.y===0&&Math.hypot(top.x,top.z)>4.18&&!walker.swim)
 }
})

test('joining the spiral from the side takes one stride at a time',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 for(const fps of [15,60,120])for(const [x,y,z] of [[1.12,-32,5.93],[-1.17,0,7.37]]){
    const run=walkFrom(space,walker,atlas[40],x,z,.87,14,1/fps,y)
    assert.equal(run(0).near,'stairs')
    let previous=run(0,{action:'press'})
    for(let i=0;i<fps*1.6;i++){
       const next=run(1/fps,{forward:1,sprint:true})
       const speed=fps*Math.hypot(next.x-previous.x,next.y-previous.y,next.z-previous.z)
       assert.ok(speed<=6.35, speed)
       previous=next
    }
    assert.ok(y===0?previous.y<-.45:previous.y>y+.45)
 }
})

test('the spiral waits at both landings until a held direction is released',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 for(const fps of [15,60]){
    const run=walkFrom(space,walker,atlas[40],0,7.22,0,14,1/fps)
    const go={forward:1,sprint:true}
    for(const y of [-32,0]){
       const landing=run(33,{...go,action:'press'})
       assert.equal(landing.near,'stairs')
       assert.equal(landing.y,y)
       assert.ok(Math.abs(landing.x)<.01)
       assert.equal(run(.5,go).z,landing.z)
       run(.1)
    }
    run(3,{...go,action:'press'})
    const back=run(5,{...go,forward:-1})
    assert.equal(back.near,'stairs')
    assert.equal(back.y,0)
    assert.ok(run(1,go).z!==back.z)
 }
})

test('the shoulder turns between the transverse arch and the gallery, in both directions',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 const cam=new T.PerspectiveCamera(52,16/9,.065,245)
 const step=1/30
 for(const s of [-1,1])for(const d of [-1,1]){
    const run=walkFrom(space,walker,atlas[5],s*16,d*21.21,d>0?Math.PI:0,14,step)
    const eye=new T.Vector3()
    for(let i=0;i<19*30;i++){
       const down=i>=14*30
       const {yaw,pitch}=run(step,{action:i===14*30?'press':null,grapple:!down,forward:down?-1:0,sprint:true})
       walker.pose(i*step,cam,yaw,pitch,space.clip,14)
       if(i===13*30)assert.equal(walker.foot.y,24)
       if(walker.foot.y>17){
          const distance=Math.hypot(cam.position.x-walker.foot.x,cam.position.z-walker.foot.z)
          assert.ok(distance>1.1,'boom collapsed at '+walker.foot.y)
          assert.ok(eye.distanceTo(cam.position)<.43,'boom jumped at '+walker.foot.y)
       }
       eye.copy(cam.position)
    }
    assert.ok(walker.grip&&walker.foot.y<17)
 }
})

test('a sideways step beside a jamb slides along it without losing forward progress',()=>{
 const space=world(new T.Scene()),h=atlas[5]
 space.enter(h)
 for(const s of [-1,1])for(const t of [-1,1])for(const axis of ['x','z']){
   const side=axis==='x'?'z':'x'
   const from=new T.Vector3(h.x*span,0,h.z*span)
   from[axis]+=23.1*s;from[side]+=6.45*t
   const to=from.clone()
   to[axis]+=.18*s;to[side]+=.23*t
   space.collide(to,from)
   assert.ok(Math.abs(to[axis]-from[axis]-.18*s)<.001)
   assert.ok(Math.abs(to[side]-from[side]-.07*t)<.001)
 }
})

test('the crowd cannot push a walker through a column in the moonlit hall',()=>{
 const space=world(new T.Scene()),h=atlas.find(h=>h.kind==='moon')
 space.enter(h)
 for(const z of [-6,6])for(const approach of [-1,1]){
    const post=space.blocks().find(b=>b.column&&b.x===-12&&b.z===z)
    const p=new T.Vector3(h.x*span-12.61,0,h.z*span+z+approach*3)
    const before=p.clone()
    for(let i=0;i<80;i++){
       before.copy(p);p.x-=.12;p.z-=approach*.21
       space.collide(p,before)
       assert.ok(p.x-h.x*span>=-12.61001)
       assert.ok(Math.hypot(p.x-h.x*span-post.x,p.z-h.z*span-post.z)>=post.r+.3099)
       assert.ok(p.distanceTo(before)<.26)
    }
    assert.ok((p.z-h.z*span-post.z)*approach>1)
    const stuck=p.x
    for(let i=0;i<24;i++){before.copy(p);p.x+=.16;space.collide(p,before)}
    assert.ok(p.x>stuck+3)
 }
})

test('the First Vestibule blocks a squeeze between a carving and a shaft and lets the walker back out',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 for(const dt of [1/15,1/60]){
   const run=walkFrom(space,walker,atlas[1],-14.222,14.028,3.962,14,dt)
   for(let n=0;n<4/dt;n++){
      const {x,z}=run(dt,{forward:1})
      assert.ok(Math.hypot(x+12,z-18)>1.98)
      assert.ok(Math.hypot(x+8.5,z-18)>2.63)
   }
   const stopped=run(0)
   assert.ok(run(1,{forward:-1}).z<stopped.z-1)
 }
})

test('a climb rounds the engaged pier in the Second Southern Hall without crossing its capital',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 const hall=atlas.find(h=>h.kind==='s2'),dt=1/60
 const run=walkFrom(space,walker,hall,-15.969,18.995,-1.575,14,dt)
 const move={forward:1,sprint:true,right:.22}
 run(.06,move)
 const post=space.blocks().find(b=>b.column&&b.x===-12&&b.z===18).engaged
 for(let i=0;i<420;i++){
    const {x,y,z}=run(dt,{...move,grapple:true})
    if(y<post.max)assert.ok(Math.hypot(x-post.x,z-post.z)>post.r+.21)
    for(const deck of space.decks()){
       for(let h=.12;h<1.75;h+=.2)assert.ok(deckGap(deck,x,y+h,z)>0)
    }
 }
 assert.ok(walker.grip?.block.column&&walker.foot.y>8.12)
})

test('the small piers of the aisles lead onto the side galleries and back to the floor',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 const hall=atlas.find(h=>h.kind==='s2')
 for(const [x,z,facing] of [[2.8,8.81,-1],[14.6,13.98,1],[3.353,-19.15,-1]]){
   const run=walkFrom(space,walker,hall,x,z,facing*Math.PI/2)
   run(.09,{action:'grab',grapple:true})
   const deck=walker.grip?.block?.landing?.deck
   assert.ok(deck)
   const top=run(5.9,{grapple:true,sprint:true})
   assert.equal(top.near,'descend')
   assert.equal(top.y,deck.top)
   assert.equal(deckGap(deck,top.x,top.y,top.z),0)
   const bottom=run(6.2,{action:'press',forward:-1,sprint:true})
   assert.equal(bottom.y,0)
 }
 const stroll=walkFrom(space,walker,hall,5.7,5,Math.PI,14,1/60,8.108)
 const walk=stroll(3,{forward:1})
 assert.ok(walk.z>12&&walk.y>8)
})

test('backing down the inner face of an aisle shaft finds the gallery underfoot',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 const hall=atlas.find(h=>h.kind==='s2')
 for(const dt of [1/15,1/60])for(const s of [-1,1]){
    const run=walkFrom(space,walker,hall,s*9.72,-5.74,-s*Math.PI/2,14,dt,8.1075)
    const high=run(1.95,{grapple:true,sprint:true})
    assert.ok(walker.grip?.block?.column&&high.y>9.4)
    const back=run(3,{forward:-1,sprint:true})
    assert.equal(back.y,8.1075)
    assert.ok(!walker.grip&&Math.abs(back.x)>9)
    assert.ok(Math.abs(run(.6,{forward:-1}).x)>9)
 }
})

test('E steps around the carved figure, even when Space would descend the end pier',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 const hall=atlas.find(h=>h.kind==='twelve')
 for(const s of [-1,1])for(const z of [-18,-6,6,18]){
    const dt=1/30,yaw=-s*Math.PI/2
    const run=walkFrom(space,walker,hall,s*8.59,z+.22,yaw,14,dt,8.1075)
    const front=run(1.2,{forward:1})
    assert.ok(Math.abs(front.x-9.96*s)<.01)
    if(Math.abs(z)===18)assert.equal(front.near,'storey')
    for(let n=0;n<84;n++){
       const p=run(dt,{grapple:true,sprint:true,right:s})
       assert.ok(walker.grip?.block?.column)
       const clear=Math.hypot(Math.max(0,Math.abs(p.x*s-10.96)-.755),Math.max(0,Math.abs(p.z-z)-.965))
       assert.ok(clear>.15,'crossed the shelf at '+JSON.stringify(p))
    }
    assert.ok(walker.foot.y>11.4)
    const lower=run(4,{forward:-1,sprint:true})
    assert.equal(lower.y,8.1075)
    assert.ok(!walker.grip)
 }
})

test('the narrow coping under a barrel vault steadies a forward run but allows a deliberate sidestep',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 const hall=atlas.find(h=>h.kind==='east')
 for(const s of [-1,1]){
   const run=walkFrom(space,walker,hall,s*3.6,4.14,-s*Math.PI/2)
   const top=run(6.8,{grapple:true,sprint:true})
   assert.equal(top.y,9.571)
   const walk=walkFrom(space,walker,hall,top.x+.25*s,top.z,top.yaw+.24*s,14,1/15,top.y)
   const far=walk(1.9,{forward:1,sprint:true})
   assert.ok(far.z>15&&far.y===top.y)
   assert.ok(Math.abs(far.x-6.26*s)<.024)
   assert.ok(walk(.84,{right:s}).y<8.4)
 }
})

test('a loggia offers a second ascent with E and separate, reversible storeys with Space',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 const hall=atlas.find(h=>h.kind==='six')
 const down={action:'press',forward:-1,sprint:true}
 for(const dt of [1/15,1/60]){
   const start=()=>walkFrom(space,walker,hall,-6.2,-6,Math.PI/2,14,dt)
   for(const forward of [0,1]){
      const run=start()
      const high=run(14,{action:'grab',grapple:true,forward,sprint:true})
      assert.equal(high.near,'descend')
      assert.equal(high.y,21.024)
      const low=run(6,down)
      assert.equal(low.y,13.1755)
      assert.equal(low.near,'storey')
      assert.equal(run(8,down).y,0)
   }
   const run=start()
   run(4,{action:'grab',grapple:true,sprint:true})
   const low=run(4,{forward:1,sprint:true})
   assert.equal(low.near,'storey')
   assert.equal(run(8,down).y,0)
 }
})

test('both banks of each bridge lead over the parapet, across the hall and down at the far end',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 const hall=atlas.find(h=>h.kind==='ten')
 space.enter(hall)
 for(const deck of space.decks())for(const sign of [-1,1]){
   const run=walkFrom(space,walker,hall,12.07*sign,deck.z+sign*2.507,sign>0?0:Math.PI)
   const top=run(14,{action:'grab',grapple:true,sprint:true})
   assert.equal(top.near,'descend')
   assert.equal(top.y,deck.top)
   const other=run(5,{forward:1,sprint:true})
   assert.ok(-sign*other.x>deck.stop-.5)
   assert.equal(other.y,deck.top)
   assert.equal(other.near,'descend')
   assert.equal(run(14,{action:'press',forward:-1,sprint:true}).y,0)
 }
})

test('bridge rails support a traverse, a pull-up and a transfer down the nearest pier',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 const hall=atlas.find(h=>h.kind==='n8')
 space.enter(hall)
 for(const deck of space.decks()){
   const run=walkFrom(space,walker,hall,0,deck.z+.16,0,14,1/30,deck.top)
   assert.equal(run(0).near,'rail')
   const hanging=run(1.6,{action:'press'})
   assert.equal(hanging.near,'traverse')
   const over=run(1.41,{right:1,sprint:true})
   assert.ok(over.x>2.42&&over.z===hanging.z)
   const top=run(1.78,{forward:1})
   assert.equal(top.y,deck.top)
   assert.equal(top.near,'rail')
   const ground=run(17,{action:'press',forward:-1,sprint:true})
   assert.equal(ground.y,0)
   assert.ok(ground.x>6)
   // The opposite balustrade has an unobstructed path past the figure.
   const end=walkFrom(space,walker,hall,7.29,deck.z+.72,0,14,1/30,deck.top)
   const rail=end(1.57,{action:'press'})
   assert.equal(rail.near,'traverse')
   assert.ok(rail.z<deck.z-1.5)
 }
})

test('the camera and footing follow a full orbit of the rotunda and fountain in either direction',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 for(const kind of ['s1','water']){
    const hall=atlas.find(h=>h.kind===kind)
    space.enter(hall)
    const [d]=space.decks()
    for(const sign of [-1,1]){
       const run=walkFrom(space,walker,hall,0,d.walk,.18-sign*Math.PI/2,14,1/30,d.top)
       let angle=0
       for(let i=0;i<100;i++){
          const p=run(.115,{forward:1,sprint:true})
          assert.equal(p.y,d.top)
          assert.ok(Math.abs(Math.hypot(p.x,p.z)-d.walk)<.162)
          angle=p.yaw
       }
       assert.ok(sign*angle>Math.PI*1.72)
    }
 }
})

test('a swimmer inside the rotunda follows the rising water into the eye of the dome',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 const h=atlas.find(h=>h.kind==='nw'),cam=new T.PerspectiveCamera(52,16/9,.065,245)
 const path=traversal(walker)
 space.enter(h)
 walker.start(h,1.175,6.613,.176,0,105)
 const [d]=space.decks()
 for(let i=0;i<=450;i++){
    const time=i/30,phase=105+time,yaw=.176,pitch=-.18
    path.move(i?1/30:0,{yaw,pitch,phase,time,forward:0,right:0,collision:space.collide})
    walker.pose(time,cam,yaw,pitch,space.clip,phase)
    const p=walker.foot,eye=cam.position
    assert.ok(deckGap(d,eye.x-h.x*span,eye.y,eye.z-h.z*span)>0)
    for(let j=.1;j<1.74;j+=.19)assert.ok(deckGap(d,p.x-h.x*span,p.y+j,p.z-h.z*span)>0)
 }
 assert.ok(walker.swim&&walker.foot.y>15.5)
 assert.ok(Math.hypot(walker.foot.x-h.x*span,walker.foot.z-h.z*span)<2)
})

test('the incoming tide floats a swimmer out from under the gallery and within reach of its lip',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 const hall=atlas.find(h=>h.kind==='s2')
 const run=walkFrom(space,walker,hall,-8.69,-4.25,0,105)
 const edge=run(0)
 const path=traversal(walker),deck=space.decks()[0]
 let yaw=edge.yaw,pitch=edge.pitch,caught=false
 // The local current under the deck sets the catch time. Keep
 // checking clearance until the boots take the load, before the
 // next crest floods the gallery itself.
 for(let i=1;i<=540;i++){
    const t=i/60
    const f=path.move(1/60,{yaw,pitch,forward:0,right:0,grapple:t>5.3,phase:105+t,time:t,collision:space.collide})
    yaw=f.yaw;pitch=f.pitch
    const {x,y,z}=walker.foot
    for(let j=.09;j<1.77;j+=.22)assert.ok(deckGap(deck,x-hall.x*span,y+j,z-hall.z*span)>0)
    if(walker.mantle?.scramble?.height===deck.top)caught=true
    if(caught&&!walker.mantle)break
 }
 assert.ok(caught)
 assert.equal(walker.foot.y,deck.top)
})

test('letting go during a catch at the top of the north pier clears the face without a sideways shove',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 const h=atlas[5],dt=1/60
 const run=walkFrom(space,walker,h,4.8,-19.606,0,14,dt)
 walker.foot.y=23.806
 const before=run(.2,{action:'grab',grapple:true})
 assert.ok(walker.grip)
 const after=run(dt,{action:'press',grapple:true})
 assert.ok(!walker.grip)
 assert.ok(Math.hypot(after.x-before.x,after.z-before.z)<.06)
 assert.ok(after.z>before.z)
 const landed=run(2.54,{grapple:true})
 assert.equal(landed.y,0)
 assert.ok(!walker.grip)
})

test('landings clear the railing and stepping off a wall does not snap to the walking margin',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 const h=atlas[5],camera=new T.PerspectiveCamera(52,16/9,.065,245)
 const run=walkFrom(space,walker,h,bedside[0],bedside[2],bedside[4])
 let view=run(15,{action:'grab',grapple:true,sprint:true})
 assert.equal(view.y,24)
 walker.pose(15,camera,view.yaw,view.pitch,space.clip,14)
 // The near edge of the coping must fall below the line of sight to
 // the shoulders, even after the boom settles.
 const edge=-11.83+h.x*span
 const foot=walker.foot
 const ratio=(edge-foot.x)/(camera.position.x-foot.x)
 assert.ok(ratio>0&&ratio<1)
 assert.ok(25.49+(camera.position.y-25.49)*ratio>25.71)
 const side=walkFrom(space,walker,h,19,11,-Math.PI/2)
 const start=side(3,{action:'grab',grapple:true})
 assert.ok(walker.grip&&start.x>21.7)
 const end=side(1/60,{action:'press'})
 assert.ok(Math.abs(start.x-end.x)<.08)
})

test('reversing after a missed edge clears the opening without snapping back onto the floor',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 const camera=new T.PerspectiveCamera(52,16/9,.065,245)
 for(const [id,x,z,yaw] of [[5,1.2,19.842,0],[5,11.442,0,Math.PI/2],[0,19.68,9.638,Math.PI]]){
   const h=atlas[id]
   for(const fps of [30,60,120]){
      const dt=1/fps
      const run=walkFrom(space,walker,h,x,z,yaw,14,dt,24)
      let previous=24
      for(let i=0;i<fps*1.3;i++){
         const t=i*dt,v=run(dt,{forward:t<.1?1:-1,sprint:true})
         walker.pose(t,camera,v.yaw,v.pitch,space.clip,14)
         const eye=camera.position
         assert.ok(v.y<=previous+.00001)
         assert.ok(v.y>=24||v.y<21.16||!upperFloor(h,v.x,v.z))
         assert.ok(eye.y>=24||eye.y<=23||!upperFloor(h,eye.x-h.x*span,eye.z-h.z*span))
         previous=v.y
      }
      assert.ok(previous<14)
   }
 }
})

test('catch the open gallery in a fall, traverse, pull up or let go',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 for(const fps of [15,60,120])for(const s of [-1,1]){
    const start=()=>walkFrom(space,walker,atlas[0],.13,20.045*s,s>0?0:Math.PI,103,1/fps,24)
    const run=start()
    const falling=run(.44,{forward:1})
    assert.equal(falling.near,'catch')
    const hanging=run(.96,{action:s>0?'grab':'press'})
    assert.equal(hanging.near,'hanging')
    assert.ok(hanging.y>22&&hanging.y<22.2)
    const across=run(1.29,{right:1})
    assert.ok((hanging.x-across.x)*s>1.22)
    assert.equal(across.y,hanging.y)
    const over=run(1.5,{forward:1})
    assert.equal(over.y,24)
    assert.ok(Math.abs(across.x-over.x)<.1&&s*over.z>20)
    assert.ok(s*Math.cos(over.yaw)<-.98)

    const sprint=start()
    sprint(.31,{forward:1,sprint:true})
    const saved=sprint(2.31,{action:'grab',grapple:true})
    assert.equal(saved.y,24)
    assert.ok(saved.z*s>20)
    const drop=start()
    drop(.44,{forward:1})
    drop(.32,{action:'grab',grapple:true})
    const below=drop(1.55,{action:'press',grapple:true})
    assert.ok(below.y<14&&!walker.grip&&!walker.mantle)
 }
})

test('a gallery fall disturbs the water only at entry and leaves the wake behind',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 const h=atlas[0]
 for(const phase of [14,103,121])for(const fps of [15,60,120]){
    const dt=1/fps
    const run=walkFrom(space,walker,h,.13,20.045,0,phase,dt,24)
    let mark,entries=0
    assert.equal(uniforms.plunge.value.w,0)
    for(let i=0;i<fps*3;i++){
       const at=run(dt,{forward:1,sprint:true})
       const hit=walker.impact
       if(hit?.water)assert.ok(at.y<=tide(phase,h.kind).height+.51)
       if(hit?.plunge){
          entries++
          assert.ok(hit.plunge>.5&&hit.plunge<=1)
          mark=uniforms.plunge.value.clone()
          assert.equal(mark.w,hit.plunge)
          assert.ok(Math.hypot(mark.x-walker.foot.x,mark.y-walker.foot.z)<.46)
       }
    }
    assert.equal(entries,phase===14?0:1)
    if(mark){
       assert.ok(walker.swim)
       assert.deepEqual(uniforms.plunge.value,mark)
       assert.ok(Math.hypot(mark.x-walker.foot.x,mark.y-walker.foot.z)>1)
    }
 }
})

test('a rising tide cannot push the swimmer through the back of the hive shelf',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 for(const fps of [30,60,120]){
   const dt=1/fps,phase=117.8
   const run=walkFrom(space,walker,atlas[0],-21.22,7.42,Math.PI,phase,dt)
   let previous=walker.foot.y
   for(let i=1;i<=fps*2;i++){
      const p=run(dt,{forward:1,sprint:true,phase:phase+i*dt})
      assert.ok(p.y<=previous+8.41*dt)
      if(p.y<14.93)assert.ok(p.z<7.89)
      previous=p.y
   }
   // The tide is lower here beside the doorway than at the hive.
   assert.ok(walker.swim&&previous>13&&previous<14)
 }
})

test('the hive draws the gaze on arrival unless the player is already looking around',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 for(const look of [true,false]){
    const run=walkFrom(space,walker,atlas[0],-16.37,8.87,Math.PI/2)
    run(2,{action:'grab',grapple:true,sprint:true})
    const end=run(9,{grapple:true,sprint:true,look})
    assert.ok(walker.visited.has('hive'))
    assert.equal(end.y,15)
    if(look)assert.ok(Math.abs(end.yaw-Math.PI/2)<.01)
    else assert.ok(end.pitch>.45&&end.yaw>2.8&&end.yaw<3.1)
 }
})

test('climb the grand stair, look through its opening and return to the lower landing',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 const h=atlas[0],cam=new T.PerspectiveCamera(52,16/9,.065,245)
 for(const dt of [1/60,1/24,.08]){
   const run=walkFrom(space,walker,h,-16,21,0,14,dt)
   let time=0
   for(const direction of [1,-1]){
     for(let i=0;i<Math.round(6.58/dt);i++){
       const v=run(dt,{forward:direction,sprint:true})
       time+=dt
       walker.pose(time,cam,v.yaw,v.pitch,space.clip,14)
       assert.ok(!walker.jump)
       if(v.y>=19&&v.y<=23)assert.ok(cam.position.distanceTo(walker.foot) > 1.96)
     }
     const landing=run(.48)
     time+=.48
     assert.equal(landing.y,direction>0?24:0)
   }
 }
})

test('walk under the high steps, stop beside the low rail and vault onto a real tread',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 const shelter=walkFrom(space,walker,atlas[1],-16,10,Math.PI)
 const posts=shelter(2,{forward:1,sprint:true})
 assert.ok(posts.z>12.5&&posts.z<13&&posts.y===0)
 const under=walkFrom(space,walker,atlas[0],-16,10,Math.PI)
 const edge=under(2,{forward:1,sprint:true})
 assert.ok(edge.z>15&&edge.z<15.5&&edge.y===0)
 const enter=walkFrom(space,walker,atlas[1],-19.2,18.6,-Math.PI/2)
 const rail=enter(.92,{forward:1})
 assert.ok(rail.x<=-18.46&&rail.y===0)
 assert.equal(rail.near,'step')
 const high=enter(.88,{action:'press'})
 assert.ok(high.y>2)
 const step=enter(.88)
 assert.ok(Math.abs(step.y-.84)<.01&&step.x> -17.5)
})

test('a step into the stairwell finds a tread and the balustrade keeps a returning walker on the gallery',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 for(const dt of [1/60,.08]){
   const across=walkFrom(space,walker,atlas[0],13.45,-17.9,-Math.PI/2,14,dt,24)
   const step=across(2.4,{forward:1})
   assert.ok(step.x>17.5&&step.x<17.8&&Math.abs(step.y-22.74)<.01)
   const turn=walkFrom(space,walker,atlas[5],-12.84,15.74,-Math.PI/2,14,dt,24)
   const rail=turn(1.36,{forward:1})
   assert.ok(rail.x<=-12.09&&rail.y===24)
   assert.equal(rail.near,'descend')
   assert.equal(turn(1.7,{action:'press'}).near,'climbing')
 }
})

test('a single leap crosses each gallery gap, even with the climb key held on landing',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 const h=atlas[5]
 for(const dt of [1/60,.08])for(const s of [-1,1])for(const d of [-1,1]){
   for(const inner of [true,false]){
      const run=walkFrom(space,walker,h,s*(inner?12.1:8.84),d*(inner?2.82:19.8),
         inner?s*Math.PI/2:d>0?0:Math.PI,14,dt,24)
      assert.equal(run(.06).near,'ontoArch')
      const start=run(2.5,{action:'grab',grapple:true})
      assert.equal(start.near,'offArch')
      assert.ok(Math.abs(start.z-d*(inner?6:18))<.15)
      assert.ok(Math.abs(start.y-archLevel(start.x))<.001)
      const sprint={forward:1,sprint:true}
      const peak=run(1.76,sprint)
      assert.ok(peak.y>28.52,JSON.stringify(peak))
      const end=run(2.55,sprint)
      assert.equal(end.near,'offArch')
      assert.ok(end.x*s< -9.46)
      const back=run(2.8,{action:'press'})
      assert.equal(back.y,24)
      assert.equal(back.near,'ontoArch')
      assert.ok(Math.abs(back.z-d*(inner?2.65:20.64))<.02)
   }
 }
 for(const id of [16,17,23]){
    assert.equal(archFloor(atlas[id],0,6,29),-Infinity)
    assert.equal(archLeap(atlas[id],{x:8.84,z:20.6},24),undefined)
 }
 assert.equal(archFloor(h,0,0,29),-Infinity)
})

test('sprinting the instant a backward leap lands follows the arch during the last part of the turn',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 for(const dt of [1/60,1/16]){
    const run=walkFrom(space,walker,atlas[5],-8.84,20.6,Math.PI/2,14,dt,24)
    const start=run(.938,{action:'press'})
    assert.equal(start.near,'offArch')
    const end=run(4.4,{forward:1,sprint:true})
    assert.ok(end.x>9.46&&Math.abs(end.z-18)<.03,JSON.stringify(end))
    assert.equal(end.near,'offArch')
 }
})

test('a sideways catch follows the changing height of the arch and pulls up on the same stone',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 for(const dt of [1/60,.08])for(const [x,z] of [[-6,6],[3,-18],[9,18]]){
    const run=walkFrom(space,walker,atlas[5],x,z,z>0?Math.PI:0,14,dt,archLevel(x))
    run(.575,{forward:1})
    const hung=run(.94,{action:'grab'})
    assert.equal(hung.near,'hanging')
    const side=run(.84,{right:-Math.sign(x*z)})
    assert.ok(Math.abs(side.x)<Math.abs(x)-.65,JSON.stringify(side))
    assert.ok(Math.abs(side.y-archHang(side.x))<.002)
    const rest=run(.72)
    const hands=walker.grip.rail.lateral/walker.grip.rail.spacing
    assert.ok(Math.abs(hands-Math.round(hands))<.001)
    assert.ok(Math.abs(rest.x-side.x)<.18)
    const saved=run(2,{grapple:true})
    assert.ok(Math.abs(saved.y-archLevel(saved.x))<.002)
    assert.ok(Math.abs(saved.z-z)<.01)
 }
})

test('hang from either gallery, traverse to a column, return to the rail or let go',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 for(const s of [-1,1])for(const z of [-12,0,12])for(const dt of [1/60,.08]){
   const run=walkFrom(space,walker,atlas[5],s*12.64,z,s*Math.PI/2,14,dt,24)
   assert.equal(run(0).near,'rail')
   const hang=run(1.65,{action:'press'})
   assert.equal(hang.near,'traverse')
   const side=run(1.5,{right:1})
   assert.equal(side.y,hang.y)
   assert.ok((side.z-hang.z)*s>1.35)
   const wait=run(.9)
   assert.equal(wait.near,'traverse')
   if(z===-12){
     const above=run(2.4,{forward:1})
     assert.equal(above.y,24)
     assert.ok(Math.abs(above.z-wait.z)<.04)
   }else if(z===12){
     const drop=run(2.7,{action:'press'})
     assert.ok(!walker.grip&&drop.y<1)
   }else{
     const descent=run(2.4,{forward:-1,sprint:true})
     assert.ok(walker.grip?.block?.column)
     assert.ok(descent.y>20&&descent.y<22)
     assert.ok(Math.abs(descent.z-3.74*s)<.24)
   }
 }
})

test('a falling catch in a cleft leaves room for the climber’s back',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 const run=walkFrom(space,walker,atlas[39],-7.051,-8.461,1.856,14,1/15)
 walker.foot.y=.603
 walker.velocity=-7.73
 for(let i=0;i<30;i++){
    const p=run(1/15,{action:i===0?'grab':null,forward:1,grapple:true})
    assert.ok(walker.grip?.rock)
    assert.ok(space.terrain().height(p.x,p.z)<p.y+.1,'wedged between the slabs')
 }
 assert.ok(walker.foot.y>2)
})

test('grabs clear narrow slabs, a buried shaft and the ruined sea stair exit',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 for(const [id,x,z,yaw,minimum] of [
   [16,-12.29536,-1.08295,5.87529,6],
   [47,16.79372,13.859121,.99529,3.1],
   [47,-2.09657,-4.434115,5.46391,0],
   [39,6.70771,8.51209,.19648,2.94]
 ])for(const fps of [15,60,90]){
    const run=walkFrom(space,walker,atlas[id],x,z,yaw,14,1/fps)
    let peak=-Infinity
    for(let i=0;i<fps*4;i++){
       const p=run(1/fps,{action:i===0?'grab':null,sprint:true,grapple:true})
       const stone=space.terrain().height(p.x,p.z)
       assert.ok(stone<p.y+.08,'caught in a slab at '+id+' / '+fps+' / '+i)
       peak=Math.max(peak,p.y)
    }
    assert.ok(peak>=minimum,'failed to clear stone at '+id+' / '+fps)
 }
})

test('a rock beside the ruined sea stair can be caught and held below the bank',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 const run=walkFrom(space,walker,atlas[47],-2,-4.09,2.36388)
 const start=run(0)
 assert.ok(start.y< -3&&walker.swim)
 const caught=run(.62,{action:'grab'})
 assert.ok(walker.grip?.rock&&caught.y< -2.36)
 const wait=run(.7)
 assert.equal(wait.y,caught.y)
 assert.ok(wait.x> -2.96)
 const top=run(4.1,{forward:1})
 assert.ok(top.y>1&&!walker.swim)
})

test('sprinting diagonally along a railing cannot squeeze into a gallery column',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 const run=walkFrom(space,walker,atlas[33],-12.1,-4,5.192,14,1/15,24)
 const posts=space.blocks().filter(b=>b.column&&b.max>24)
 assert.ok(posts.length)
 for(let i=0;i<54;i++){
    const p=run(1/15,{forward:1,sprint:true})
    for(const b of posts)assert.ok(Math.hypot(b.x-p.x,b.z-p.z)>=b.r+.309)
 }
})

test('a sprint rounds the last newel without walking through it or losing the shoulder view',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 const cam=new T.PerspectiveCamera(52,16/9,.065,245)
 for(const hall of [atlas[5],atlas.find(h=>h.kind==='moon')]){
   for(const s of [-1,1])for(const d of [-1,1])for(const direction of [-1,1]){
      const dt=direction>0?1/60:.08
      const run=walkFrom(space,walker,hall,s*(direction>0?14:9.4),d*19.995,s*direction*Math.PI/2,14,dt,24)
      let x
      for(let i=0;i*dt<1.24;i++){
         const pose=run(dt,{forward:1,sprint:true})
         x=pose.x*s
         const z=pose.z*d
         assert.equal(pose.y,24)
         assert.ok(Math.hypot(Math.max(0,Math.abs(x-11.59)-.2475),Math.max(0,Math.abs(z-19.49)-.56))>.2)
         walker.pose(i*dt,cam,pose.yaw,.15,space.clip,14)
         assert.ok(Math.hypot(cam.position.x-walker.foot.x,cam.position.z-walker.foot.z)>.53)
      }
      assert.ok(direction>0?x<10:x>13)
   }
 }
})

test('the lens clears the square footing and balustrade above the narrowing shaft',()=>{
 const h=atlas[1],space=world(new T.Scene())
 space.enter(h)
 const lens=new T.Vector3(2,0,0)
 for(const [y,z,edge] of [[22.34,3,11.16],[24.3,17,10.71],[25.5,2,11.35]]){
   const from=new T.Vector3(10,y,z)
   const fraction=space.clip(from,lens)
   assert.ok(fraction>0&&from.x+lens.x*fraction<edge)
 }
})

test('the view stays clear when a boot finds rubble beside a broken pier',()=>{
 const space=world(new T.Scene())
 // Two approaches from opposite faces, at different heights above the floor.
 for(const [id,x,y,z] of [[48,7.445,2.126,3.089],[39,8.604,5.354,-11.273]]){
    const h=atlas[id]
    space.enter(h)
    const pier=space.blocks().find(b=>b.arch)
    const eye=new T.Vector3(h.x*span+x,y+1.33,h.z*span+z)
    const away=new T.Vector3(x-pier.x,.07,z-pier.z).normalize().multiplyScalar(2.5)
    const free=space.clip(eye,away,pier)
    assert.ok(free>.8)
    assert.equal(space.clip(eye,away),free)
    assert.ok(space.clip(eye,away.negate())<.2)
 }
})

test('the camera can keep looking outward through a release under the capital',()=>{
 const space=world(new T.Scene()),h=atlas[6]
 space.enter(h)
 const eye=new T.Vector3(h.x*span-11.09,14.93,h.z*span-16.558)
 const boom=new T.Vector3(1.32,1.12,.09)
 const post=space.blocks().find(b=>b.column&&Math.hypot(b.x+11.09,b.z+16.558)<2)
 assert.ok(post)
 assert.equal(space.clip(eye,boom,post),1)
 assert.equal(space.clip(eye,boom),1)
 // A steeper line in the same direction meets the underside of the
 // square tablet at y=16.095. Releasing the grip must keep this stop.
 const steep=new T.Vector3(1.32,2.54,.09)
 const reach=space.clip(eye,steep,post)
 assert.ok(reach>.19&&reach*steep.y+eye.y<16.095)
 assert.equal(space.clip(eye,steep),reach)
 assert.ok(space.clip(eye,new T.Vector3(post.x+11.09,2.54,post.z+16.558))<.5)
})

test('a forward push after dropping from a ruined shaft clears the square capital',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 const camera=new T.PerspectiveCamera(52,16/9,.065,245)
 const h=atlas[16]
 for(const dt of [1/15,1/60])for(const side of [-1,1]){
   const run=walkFrom(space,walker,h,-12,-6+side*2.81,side>0?0:Math.PI,14,dt)
   walker.foot.y=12.13
   for(let i=0;i<3/dt&&walker.foot.y<14.46;i++)run(dt,{grapple:true,forward:1,sprint:true})
   assert.ok(walker.grip?.block?.column&&walker.foot.y>=14.46)
   for(let i=0;i<.96/dt;i++){
      const p=run(dt,{action:i===0?'press':null,forward:1,right:-.31,sprint:true})
      walker.pose(i*dt,camera,p.yaw,p.pitch,space.clip,14)
      if(i*dt>.133&&p.y>14.25)assert.ok(Math.max(Math.abs(p.x+12),Math.abs(p.z+6))>1.94)
      assert.ok(Math.hypot(camera.position.x-walker.foot.x,camera.position.z-walker.foot.z)>.67)
   }
   assert.ok(walker.foot.y<12)
 }
})

test('a manual orbit during the first strides rounds the square plinth without a camera cut',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 const camera=new T.PerspectiveCamera(52,16/9,.065,245)
 const eye=new T.Vector3(),last=new T.Vector3(),dt=1/48
 const hall=atlas[5]
 space.enter(hall)
 for(const side of [-1,1]){
    const path=traversal(walker)
    let yaw=-side*Math.PI/2-.56,pitch=.125
    walker.start(hall,side*12+2.22*Math.sin(yaw),-6+2.22*Math.cos(yaw),yaw,0,14)
    path.act(yaw,pitch,'grab')
    assert.ok(walker.grip?.block?.column)
    for(let i=0;i<192;i++){
       const time=i*dt,look=time>.5
       if(look){yaw-=1.94*dt;pitch=Math.min(.8,pitch+1.45*dt)}
       const f=path.move(dt,{time,yaw,pitch,look,grapple:true,forward:1,right:0,sprint:true,collision:space.collide,phase:14})
       yaw=f.yaw;pitch=f.pitch
       walker.pose(time,camera,yaw,pitch,space.clip,14)
       if(time>.22){
          assert.ok(eye.distanceTo(camera.position)<17*dt)
          assert.ok(last.distanceTo(walker.foot)<4.2*dt)
       }
       eye.copy(camera.position);last.copy(walker.foot)
    }
    assert.ok(walker.foot.y>6)
 }
})

test('a steep look past the leaves keeps the climber in view around the end bay',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 const h=atlas[1],torso=new T.Vector3()
 space.enter(h)
 for(const [fov,aspect] of [[52,16/9],[65,390/844],[65,.4]]){
   const camera=new T.PerspectiveCamera(fov,aspect,.065,245)
   for(const side of [-1,1])for(const lean of [-.47,0,.4])for(const tilt of [-.98,.125,1]){
     const path=traversal(walker)
     walker.start(h,side*12,-20.38,Math.PI,0,14)
     walker.foot.y=10.8
     path.act(Math.PI,0,'grab')
     let yaw=Math.PI+lean,pitch=tilt
     for(let i=0;i<203;i++){
       const time=i/30
       const v=path.move(i?1/30:0,{time,yaw,pitch,forward:1,right:0,grapple:true,
          sprint:true,phase:14,look:time<.68,collision:space.collide})
       yaw=v.yaw;pitch=v.pitch
       walker.pose(time,camera,yaw,pitch,space.clip,14)
       camera.updateMatrixWorld()
       const eye=camera.position
       assert.ok(!archStone(h,eye.x-h.x*span,eye.y,eye.z-h.z*span))
       torso.copy(walker.foot);torso.y+=1.22
       assert.ok(eye.distanceTo(torso)>.59)
       torso.project(camera)
       assert.ok(Math.abs(torso.x)<.85&&Math.abs(torso.y)<.85&&torso.z<1)
     }
     assert.ok(walker.foot.y>24)
   }
 }
})

test('release under a breaking wave rises through the crest without teleporting',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 const h=hall(-2,0)
 for(const fps of [15,60])for(const deliberate of [true,false]){
   const dt=1/fps,run=walkFrom(space,walker,h,11.54,4.35,Math.PI,110,dt)
   for(let i=1;i<=2*fps;i++)run(dt,{action:i===1?'grab':null,forward:1,grapple:true,phase:110+i*dt})
   assert.ok(walker.grip)
   const p=walker.foot,w=localTide(112,h,p),base=p.y
   assert.ok(w.height+frontAt(arrivalFront(h,112),p.x,p.z,w.height).lift>base+2.4)
   for(let i=1;i<=fps;i++){
     const y=p.y
     run(dt,{action:i===1&&deliberate?'press':null,phase:112+i*dt})
     assert.ok(walker.swim&&!walker.grip)
     assert.ok(Math.abs(y-p.y)<9*dt)
   }
   assert.ok(p.y>base+1)
 }
})

test('a fall through an opening stays airborne until it reaches the water',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 const run=walkFrom(space,walker,atlas[5],.28,-13,0)
 let falling=false
 for(let i=0;i<370;i++){
    const {y}=run(1/60,{sprint:true,forward:1})
    if(walker.jump)falling=true
    if(walker.swim){
       assert.ok(falling&&y< -2)
       return
    }
 }
 assert.fail('missed the well')
})

test('a rising wave carries a resting swimmer without turning the drift into a crawl',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 let previous
 for(const fps of [15,60]){
   const dt=1/fps,run=walkFrom(space,walker,atlas[0],.2,-.6,0,109,dt)
   let swept=0
   for(let i=1;i<=fps*6;i++){
      const pos=run(dt,{phase:109+i*dt})
      assert.ok(walker.swim)
      assert.ok(walker.treading&&walker.speed<.01&&walker.freestyle===0)
      swept=Math.max(swept,walker.knock.stagger)
      // The returning current has a lateral component around the plinths.
      assert.ok(Math.abs(pos.x-.2)<.08)
   }
   assert.ok(swept>.9&&walker.knock.stagger===0)
   const drift=run(dt,{phase:115}).z+.6
   assert.ok(drift>.4&&drift<1.3,'current carried swimmer '+drift)
   if(previous)assert.ok(Math.abs(previous-drift)<.035)
   previous=drift
 }
})

test('the swimmer only changes to freestyle with Shift and a movement input',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 for(const fps of [20,60,120]){
   const run=walkFrom(space,walker,atlas[0],.31,10,.02,102,1/fps)
   run(.5,{sprint:true})
   assert.ok(walker.swim&&walker.freestyle===0)
   run(.89,{forward:1})
   assert.ok(walker.speed>1.21&&walker.freestyle===0)
   run(.15,{forward:1,sprint:true})
   assert.ok(walker.freestyle>0&&walker.freestyle<1)
   run(.55,{forward:1,sprint:true})
   assert.ok(walker.freestyle===1&&walker.speed>2.03)
   run(.5,{forward:1})
   assert.ok(walker.speed>1&&walker.freestyle===0)
   run(.1,{sprint:true})
   assert.ok(walker.speed>.45&&walker.freestyle===0,'coast without crawling')
   run(.83,{sprint:true})
   assert.ok(walker.speed<.2&&walker.freestyle===0)
 }
})

test('the hips stay in the water as the swimmer meets the northern breaker head on',async()=>{
 const scene=new T.Scene(),space=world(scene),h=atlas[0]
 const cam=new T.PerspectiveCamera(52,16/9,.065,245),point=new T.Vector3()
 // Sample the rendered joint, including the pose offset above the collision body.
 const first=scene.children.length,walker=expedition(scene,await faces(),space)
 const hip=scene.children[first].children[0]
 for(const fps of [24,60,120]){
   const dt=1/fps,run=walkFrom(space,walker,h,.13,20.045,0,103,dt,24)
   let peak=-Infinity,crest=0
   for(let i=1;i<=9*fps;i++){
      const t=i*dt,phase=103+t
      const p=run(dt,{phase,forward:1})
      if(t<8.2)continue
      assert.ok(walker.swim)
      walker.pose(8+t,cam,p.yaw,p.pitch,space.clip,phase)
      hip.getWorldPosition(point)
      const w=localTide(phase,h,point)
      const {rise}=space.flood(phase).sample(point.x,point.z)
      const surface=w.height+rise
      crest=Math.max(crest,rise)
      peak=Math.max(peak,point.y-surface)
   }
   assert.ok(crest>1.8)
   assert.ok(peak<-.105&&peak>-.36,'highest hip at '+fps+' fps was '+peak)
 }
})

test('a swimmer under the grand stair clears the stone as the water rises',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 const cam=new T.PerspectiveCamera(52,16/9,.065,245),h=atlas[0]
 for(const [x,z,yaw] of [[16,5,-Math.PI/2],[-16,5,Math.PI/2],[-15.63,8.87,0],[16.94,-5,0]]){
   for(const fps of [15,60]){
     const dt=1/fps,run=walkFrom(space,walker,h,x,z,yaw,103,dt)
     for(let i=0;i<=fps*17;i++){
       const t=i/fps,phase=103+t
       const p=run(i?dt:0,{phase})
       walker.pose(t,cam,p.yaw,p.pitch,space.clip,phase)
       assert.ok(!stairStone(h,p.x,p.y+1.44,p.z))
       const eye=cam.position
       assert.ok(!stairStone(h,eye.x-h.x*span,eye.y,eye.z-h.z*span))
       assert.ok(walker.speed<.01)
     }
   }
 }
})

test('the western surge clears a wader and the lens from beneath the lowest treads',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 const cam=new T.PerspectiveCamera(52,16/9,.065,245),h=atlas[0]
 for(const x of [-16,15.59,17.12])for(const fps of [15,60]){
   const dt=1/fps,run=walkFrom(space,walker,h,x,15.265,0,85,dt)
   const before=walker.foot.clone()
   for(let i=0;i<=8*fps;i++){
     const time=i/fps,phase=85+time
     const p=run(dt,{phase})
     walker.pose(time,cam,p.yaw,p.pitch,space.clip,phase)
     const eye=cam.position
     assert.ok(!stairStone(h,eye.x-h.x*span,eye.y,eye.z-h.z*span))
     assert.ok(!stairStone(h,p.x,p.y+(walker.swim?1.45:1.67),p.z))
     assert.ok(before.distanceTo(walker.foot)<10*dt,'thrown out from under the stair')
     before.copy(walker.foot)
   }
 }
})

test('running straight at either newel stays clear of the handrail on the ebb',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 const h=atlas[0],dt=1/30
 for(const side of [-1,1])for(const x of [14.1,17.81]){
   for(const z of [20.12,12]){
     const run=walkFrom(space,walker,h,side*x,z,z>20?0:Math.PI,140,dt)
     for(let i=0;i<150;i++){
       const p=run(dt,{phase:140+i*dt,forward:+(i>42&&i<81),sprint:true})
       assert.ok(!stairStone(h,p.x,p.y+.24,p.z))
       assert.ok(!stairStone(h,p.x,p.y+1.45,p.z))
     }
   }
 }
})

test('the hive is reachable when the landing is submerged, rising or emerging',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 const h=atlas[0]
 for(const start of [116.75,117,118,121,123,123.25,126])for(const fps of [15,60]){
   const dt=1/fps,run=walkFrom(space,walker,h,-16.37,8.87,Math.PI/2,start,dt)
   if(start===121)assert.equal(run(0).near,'toHive')
   let view
   for(let i=1;i<=fps*6;i++){
     view=run(dt,{action:i===1?'grab':null,grapple:true,sprint:true,phase:start+i*dt})
     assert.ok(view.y<17,'caught the high wall behind the niche at '+start)
   }
   assert.ok(walker.visited.has('hive')&&view.pitch>.35,'missed the hive at '+start)
   assert.ok(Math.hypot(view.x+20.6,view.z-8.87)<1.12)
 }
 const stop=walkFrom(space,walker,h,-16.37,8.87,Math.PI/2,121)
 assert.equal(stop(.35,{action:'press'}).near,'approaching')
 const turn=stop(.75,{action:'press',forward:-1})
 assert.ok(!walker.approach&&turn.x> -16.7)
})

test('leaping from the stair clears the outer rail before catching the west wall',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 const h=atlas[0]
 for(const fps of [15,60])for(const x of [-16.37,-17.59]){
   const dt=1/fps,run=walkFrom(space,walker,h,x,8.87,Math.PI/2,14,dt,6.678)
   let crossed=false
   for(let i=0;i<fps*2;i++){
     const p=run(dt,{action:i===0?'grab':null,grapple:true})
     if(Math.abs(p.x+18.06)<.25){
       crossed=true
       assert.ok(!stairStone(h,p.x,p.y,p.z))
       assert.ok(p.y>7.88)
     }
   }
   assert.ok(crossed&&walker.grip)
 }
})

test('a diagonal leap from the first treads clears both edges of the sloping handrail',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 const cam=new T.PerspectiveCamera(52,16/9,.065,245),eye=new T.Vector3(),last=new T.Vector3()
 for(const s of [-1,1])for(const dt of [1/15,1/60]){
    for(const [x,z] of [[14.36,19.71],[14.53,18.74],[16.58,17.36]]){
       const run=walkFrom(space,walker,atlas[0],s*x,z,s*Math.PI/2,14,dt,.6*(20-z))
       let crossed=false,hover=0
       for(let i=0;i<1.62/dt;i++){
          const p=run(dt,{grapple:true})
          walker.pose(i*dt,cam,p.yaw,p.pitch,space.clip,14)
          if(Math.abs(Math.abs(p.x)-13.94)<.28){
             assert.ok(p.y>.6*(20-p.z)+1.28)
             crossed=true
          }
          if(i){
             const d=Math.hypot(walker.foot.x-last.x,walker.foot.z-last.z)
             if(d>dt&&Math.abs(walker.foot.y-last.y)<.02*dt)hover+=dt
             assert.ok(d<6.7*dt)
             assert.ok(eye.distanceTo(cam.position)<19*dt)
          }
          assert.ok(Math.hypot(cam.position.x-walker.foot.x,cam.position.z-walker.foot.z)>.8)
          last.copy(walker.foot);eye.copy(cam.position)
       }
       assert.ok(crossed&&walker.grip?.block?.column&&hover<.1)
    }
 }
})

test('a short leap from a stair takes the arcade pier above the handrail',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 const cam=new T.PerspectiveCamera(52,16/9,.065,245)
 const z=13.6,base=.6*(20-z)
 for(const side of [-1,1]){
    const run=walkFrom(space,walker,atlas[36],14.38*side,z,side*(Math.PI/2-.62),14,1/60,base)
    for(let i=0;i<66;i++){
       const p=run(1/60,{action:i===0?'grab':null})
       walker.pose(i/60,cam,p.yaw,p.pitch,space.clip,14)
       assert.ok(Math.hypot(cam.position.x-walker.foot.x,cam.position.z-walker.foot.z)>.86)
    }
    assert.ok(walker.grip?.block?.landing&&walker.foot.y>base+.73)
    assert.ok(run(4,{grapple:true,sprint:true}).y>8)
 }
})

test('an uphill vault takes a higher flute so the stair stays below the shoulder',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 const cam=new T.PerspectiveCamera(52,16/9,.065,245)
 const run=walkFrom(space,walker,atlas[37],15.79,8.645,Math.PI/2-.554,14,1/60,6.813)
 for(let i=0;i<120;i++){
    const p=run(1/60,{action:i===0?'grab':null})
    walker.pose(i/60,cam,p.yaw,p.pitch,space.clip,14)
    assert.ok(Math.hypot(cam.position.x-walker.foot.x,cam.position.z-walker.foot.z)>1.2)
 }
 assert.ok(walker.grip?.block?.column&&walker.foot.y>8.1)
})

test('a swimmer can take the lip of a sea stair, or stroke along it to another exit',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 for(const [id,centre] of [[0,-8],[0,0],[0,8],[1,0],[38,0]]){
   for(const d of [-1,0,1]){
     const run=walkFrom(space,walker,atlas[id],centre+2.45*d,d?-3:-9.46,-d*Math.PI/2)
     const start=run(0)
     assert.ok(walker.swim&&start.y< -2.9)
     assert.equal(start.near,'rim')
     const top=run(2,{action:d?'grab':'press',grapple:!!d})
     assert.ok(!walker.swim&&!walker.grip&&!walker.mantle)
     assert.ok(Math.abs(top.y)<.01)
     assert.ok(d?(top.x-centre)*d>3.36:top.z< -10.36)
   }
 }
 const slide=walkFrom(space,walker,atlas[1],2.9,-3,-Math.PI/4)
 const end=slide(1.35,{forward:1})
 assert.ok(end.x<2.96&&end.x>2.9&&end.z< -4)
 assert.ok(walker.swim)
})

test('crossing a shallow flooded edge raises the boots gradually, even at high frame rates',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 for(const fps of [15,30,60,120])for(const phase of [73,87,89,144,149]){
   const dt=1/fps,run=walkFrom(space,walker,atlas[38],1.81,-3,-Math.PI/2,phase,dt)
   const previous=walker.foot.clone()
   // At 89 the same sheet of water has a second hump across the
   // paving. Verify both footfalls, including the one before the hump.
   let landed=false,refloated=false
   for(let i=0;i<fps*(phase===89?2.5:2.2);i++){
     const p=run(dt,{forward:1,sprint:true})
     assert.ok(walker.foot.distanceTo(previous)<dt*8.5,'bank jumped at '+phase+' / '+fps)
     if(p.x>2.96&&p.x<3.45&&!walker.swim&&p.y===0)landed=true
     if(landed&&walker.swim&&p.y>.13)refloated=true
     previous.copy(walker.foot)
   }
   if(phase===89)assert.ok(landed&&refloated,'missed a change of support at '+fps)
   assert.ok(!walker.swim&&walker.foot.y===0)
 }
})

test('holding climb on a deep exit plants the feet on the causeway without a second grab',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 const run=walkFrom(space,walker,atlas[0],-1.81,-2,Math.PI/2)
 const top=run(4,{forward:1,grapple:true,sprint:true,action:'grab'})
 assert.ok(walker.steady&&top.x< -3&&top.x> -4&&top.y===0)
 const pause=run(.1)
 assert.ok(!walker.steady)
 // Run off the other side. Held hands may catch the Angel's plinth
 // ahead, but must never drag us back onto the causeway.
 const across=run(1.54,{forward:1,sprint:true,grapple:true})
 assert.ok(across.x<pause.x-3&&across.y>1.8&&!walker.mantle)
})

test('the two pedestals in the outer sea stairs can be gripped from low water',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 for(const s of [-1,1]){
   const run=walkFrom(space,walker,atlas[0],9*s,2.21,0)
   assert.ok(walker.swim)
   const hold=run(.65,{action:'grab'})
   assert.ok(walker.grip?.block?.plinth&&hold.y< -2)
   const top=run(4,{grapple:true,sprint:true})
   assert.ok(!walker.grip&&!walker.mantle&&top.y>1.8&&top.y<1.9)
   const across=walkFrom(space,walker,atlas[0],9.3*s,-3.93,Math.PI)
   assert.equal(across(0).near,'leap')
   const catchFromWater=across(.6,{action:'grab'})
   assert.ok(walker.grip?.block?.plinth&&catchFromWater.y< -2)
 }
})

test('jump height stays consistent and only a late second tap survives until landing',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 for(const fps of [15,24,30,60,120]){
   const dt=1/fps
   for(const next of [.5,.65,null]){
     const run=walkFrom(space,walker,atlas[5],0,6,0,14,dt)
     let peak=0,launches=0,prior=0
     for(let i=0;i<fps*1.8;i++){
        const tap=i===0||next&&i===Math.ceil(fps*next)
        const p=run(dt,{action:tap?'press':null,catching:!next})
        if(walker.velocity>0&&prior<=0)launches++
        peak=Math.max(peak,p.y)
        prior=walker.velocity
     }
     assert.ok(peak>.975&&peak<1.001)
     assert.equal(launches,next===.65?2:1)
     assert.equal(walker.foot.y,0)
   }
 }
})

test('a jump can push off the last stone just after a step into the shaft',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 for(const delay of [.04,.135]){
   const edge=-8.77/Math.SQRT2
   const run=walkFrom(space,walker,atlas[40],edge,edge,-3*Math.PI/4)
   const keys={forward:1,sprint:true}
   for(let i=0;i<90&&walker.foot.y>=0;i++)run(1/60,keys)
   assert.ok(walker.foot.y<0&&walker.foot.y>-.01)
   run(delay,keys)
   run(1/60,{...keys,action:'press'})
   assert.equal(walker.velocity>0,delay===.04)
 }
})

test('cloud bank lifts to expose the lake and stays inside its own hall',()=>{
 const h=hall(19,0)
 assert.equal(weather(h,0).bank,1)
 assert.equal(weather(h,28).bank,0)
 assert.equal(weather(h,52).bank,1)
 assert.equal(weather(hall(18,0),3).bank,0)
})
test('walking into the cloud lands on the palms and allows a return to the lip',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 const {hall:index,from:[x,y,z,,yaw]}=passages.CloudHall
 for(const fps of [17,30,60]){
   const run=walkFrom(space,walker,atlas[index],x,z,yaw,14,1/fps,y)
   const caught=run(6,{forward:1})
   assert.equal(caught.y,palm,JSON.stringify(caught))
   assert.equal(caught.near,'palms')
   assert.ok(caught.pitch<-.6)
   run(.35)
   const back=run(1.7,{action:'press'})
   assert.ok(back.y===lip&&back.x< -1.94,JSON.stringify(back))
   run(4,{right:1})
   assert.ok(walker.swim)
 }
})

test('the portrait respects stone, leaves the feet in place and releases to the shoulder',async()=>{
 const scene=new T.Scene(),space=world(scene),w=expedition(scene,await faces(),space)
 const h=atlas[13],yaw=-1.17,cam=new T.PerspectiveCamera(52,16/9,.065,245)
 space.enter(h);w.start(h,4.52,.511,yaw,0,14)
 const start=w.foot.clone()
 w.pose(0,cam,yaw,0,space.clip,14)
 const normal=cam.position.clone()
 w.pose(.02,cam,yaw,0,space.clip,14,true)
 assert.ok(cam.position.distanceTo(normal)>1.6)
 assert.equal(uniforms.walker.value.w,-1)
 assert.ok(w.foot.equals(start))
 w.pose(.04,cam,yaw,0,space.clip,14)
 assert.ok(cam.position.distanceTo(normal)<.001)
 assert.equal(uniforms.walker.value.w,0)
 w.pose(.06,cam,yaw,0,(_p,arm)=>arm.length()<1?0:1,14,true)
 assert.ok(cam.position.distanceTo(normal)<.001)
 assert.equal(uniforms.walker.value.w,0)
})

test('a breaking wave and a swimmer wake survive crossing the northern threshold in either direction',()=>{
 const scene=new T.Scene(),space=world(scene)
 const h=atlas[0],neighbor=hall(h.x,h.z-1)
 const x=h.x*span,z=h.z*span-24
 space.enter(h)
 const count=scene.children.length
 space.waterway({x,z:z+.002},108.625)
 const f=space.flood(108.625)
 assert.ok(f.link&&f.sample(x,z).rise>1)
 f.disturb(x,z,.4)
 function strip(){
   const water=space.flood(108.75)
   assert.ok(water.link)
   assert.equal(scene.children.length,count)
   return Array.from({length:41},(_,i)=>water.sample(x,z-5+.25*i))
 }
 const expected=strip()
 for(const room of [neighbor,h,neighbor]){
    space.enter(room)
    space.waterway({x,z:z+(room===h?.002:-.002)},108.75)
    const result=strip()
    for(const [i,p] of expected.entries())for(const key of ['rise','x','z','air']){
       assert.ok(Math.abs(result[i][key]-p[key])<1e-5)
    }
 }
 space.waterway({x,z:z-19},108.75)
 assert.ok(!space.flood(108.75).link)
})

test('the western front tips a wader sideways once, lifts him into a tread and returns him to his feet',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 let previous
 for(const fps of [15,60,120]){
    const dt=1/fps,run=walkFrom(space,walker,atlas[0],-18.2,1,0,84.11,dt)
    let hits=0,peak=0,lean=0,afloat=0,p
    assert.ok(!walker.treading)
    for(let i=1;i<=fps*2;i++){
       p=run(dt,{phase:84.11+i*dt})
       if(walker.impact?.breaker)hits++
       if(walker.treading)afloat+=dt
       const {stagger,lean:tilt,x,z}=walker.knock
       peak=Math.max(peak,stagger)
       lean=Math.min(lean,tilt)
       if(stagger>.4)assert.ok(x>.97&&Math.abs(z)<.15)
       assert.equal(walker.freestyle,0)
    }
    assert.equal(hits,1)
    assert.ok(peak>.86&&lean<-.1&&afloat>.33)
    assert.ok(p.x+18.2>.85&&p.x+18.2<1.7&&Math.abs(p.z-1)<.15)
    if(previous)assert.ok(Math.abs(previous-p.x)<.035)
    previous=p.x
    assert.ok(!walker.treading&&!walker.swim&&p.y===0&&walker.knock.stagger===0)
 }
})

test('deep water calls for an idle tread but ordinary chop and chart seeks do not knock the player over',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 const run=walkFrom(space,walker,atlas[0],.2,-.6,0,101)
 for(let i=0;i<125;i++){
    run(1/60,{phase:101+i/60})
    assert.ok(walker.treading&&walker.swim&&!walker.knock.hit&&!walker.knock.lean)
 }
 run(0,{phase:111.1})
 assert.equal(walker.knock.stagger,0)
 run(1.3,{phase:111.1,forward:1})
 assert.ok(!walker.treading&&walker.swim&&!walker.knock.stagger)
})

test('the wave at the jamb keeps the swimmer in frame and the retreat past a plinth avoids a camera snap',async()=>{
 const scene=new T.Scene(),space=world(scene),hall=atlas[0],first=scene.children.length
 const walker=expedition(scene,await faces(),space),hip=scene.children[first].children[0]
 const cam=new T.PerspectiveCamera(52,16/9,.065,245),head=new T.Vector3(),prior=new T.Vector3()
 for(const [x,z,yaw,start] of [[-12,0,1.54,85.3],[6.35,-21.88,-.61,108.5]]){
   const dt=1/60,run=walkFrom(space,walker,hall,x,z,yaw,start,dt)
   let peak=0,worst=0,wet=false
   for(let i=0;i<=120;i++){
     const phase=start+dt*i,p=run(i?dt:0,{phase})
     walker.pose(10+dt*i,cam,p.yaw,p.pitch-.17,space.clip,phase)
     cam.updateMatrixWorld()
     hip.getWorldPosition(head)
     head.y+=.694
     worst=Math.min(worst,head.project(cam).y)
     if(i)peak=Math.max(peak,cam.position.distanceTo(prior)/dt)
     prior.copy(cam.position)
     wet||=walker.treading
     if(x<0)assert.ok(Math.hypot(p.x+9,p.z)>2.1,'swept through the statue')
   }
   assert.ok(wet)
   assert.ok(worst>-.59,'head projected to '+worst)
   assert.ok(peak<11.4,'camera motion reached '+peak+' m/s')
 }
})

test('the mirror uses the smaller carving and always returns the original geometry and scene state',()=>{
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(52,1.5,.065,245)
 cam.position.set(0,2.5,6)
 const full=new T.SphereGeometry(1,42,32),light=new T.SphereGeometry(1,10,8)
 const carving=new T.Mesh(full)
 carving.position.set(0,2,0)
 carving.userData.mirrorGeometry=light
 scene.add(carving)
 const calls=[]
 let fail=false
 const water=sea({setRenderTarget(){},render(view){
   if(view!==scene)return
   if(fail)throw Error('interrupted reflection')
   assert.equal(scene.matrixWorldAutoUpdate,false)
   calls.push(carving.geometry)
 }},scene,cam)
 const tide={height:.8,surge:0}
 water.draw(tide)
 assert.equal(calls.length,2)
 assert.equal(calls[0],light)
 assert.equal(calls[1],full)
 fail=true
 assert.throws(()=>water.draw(tide),/interrupted reflection/)
 assert.equal(carving.geometry,full)
 assert.ok(scene.matrixWorldAutoUpdate&&carving.visible)
 assert.equal(uniforms.mirror.value,0)
})

test('a sprint slows progressively from dry paving to knee and waist depth before swimming',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 for(const [phase,low,high] of [[14,6.3,6.36],[87,3,3.35],[90,1.9,2.15]]){
    const run=walkFrom(space,walker,atlas[0],.07,18,0,phase)
    run(.95,{forward:1,sprint:true})
    assert.ok(walker.speed>low&&walker.speed<high)
    assert.ok(!walker.swim&&!walker.freestyle&&!walker.treading&&walker.foot.y===0)
 }
})

test('climb a carving from the floor, rest on it and retrace each hold to the pedestal',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 for(const [walk,height,steps] of [[passages.Carving,5.63,1],[passages.GreatApe,6.4,3],[passages.SeaStairs,9.07,2]]){
   for(const fps of [15,30,60]){
     const {hall,from:[x,y,z,,yaw]}=walk
     const run=walkFrom(space,walker,atlas[hall],x,z,yaw,14,1/fps,y)
     const input={grapple:true,sprint:fps!==30,forward:+(fps!==60),action:'grab'}
     if(walk===passages.SeaStairs){
       const rim=run(7,input)
       assert.equal(rim.near,'carving')
       assert.ok(Math.abs(rim.y-1.84)<.001)
       run(.16)
     }
     const top=run(9,input)
     assert.equal(top.near,'descend',walk.title+' at '+fps+' '+JSON.stringify(top))
     assert.ok(Math.abs(top.y-height)<.045)
     const waited=run(.9)
     assert.ok(Math.abs(top.y-waited.y)<.002)
     let p=waited
     for(let step=1;step<=steps;step++){
       const previous=p
       p=run(5.5,{action:'press',forward:-1})
       assert.ok(p.y<previous.y-.32)
       assert.equal(p.near,step===steps?'carving':'storey')
       assert.ok(!walker.jump&&!walker.grip&&!walker.mantle)
       run(.5)
     }
     assert.ok(Math.abs(p.y-1.84)<.025)
   }
 }
})

test('a resting climber plants fingers and toes on the full resolution figure',async()=>{
 const scene=new T.Scene(),space=world(scene),first=scene.children.length
 const walker=expedition(scene,await faces(),space)
 const hip=scene.children[first].children[0]
 const arms=hip.children[0].children.filter(o=>Math.abs(o.position.x)===.201)
 const legs=hip.children.filter(o=>Math.abs(o.position.x)===.086)
 assert.equal(arms.length,2);assert.equal(legs.length,2)
 const camera=new T.PerspectiveCamera(52,16/9,.065,245)
 const {hall,from:[x,y,z,,yaw]}=passages.Carving
 const h=atlas[hall],run=walkFrom(space,walker,h,x,z,yaw,14,1/60,y)
 run(1.62,{action:'grab',grapple:true,sprint:true})
 const hold=run(.85),stone=walker.grip.block
 assert.ok(walker.grip.sculpture&&hold.y>2.1)
 const index=space.surfaces()
 const point=new T.Vector3()
 const marks=[]
 for(let i=0;i<=45;i++){
    const p=run(1/60)
    walker.pose(2.47+i/60,camera,p.yaw,p.pitch,space.clip,14)
    assert.ok(Math.abs(p.y-hold.y)<.001)
    for(const [k,limb] of [...arms,...legs].entries()){
       if(k<2)limb.children[0].localToWorld(point.set(k===0?.016:-.016,-.401,0))
       else limb.children[0].children[0].localToWorld(point.set(0,-.062,.207))
       point.x-=h.x*span;point.z-=h.z*span
       const hit=index.nearest(point.x,point.y,point.z,.061,owner=>owner===stone)
       assert.ok(hit,'limb '+k+' in frame '+i+' is off the surface')
       assert.equal(hit.shape.geometry,models[stone.figure][0])
       if(i)assert.ok(marks[k].distanceTo(point)<.008)
       else marks.push(point.clone())
    }
 }
 run(.2,{action:'press',grapple:true})
 assert.ok(!walker.grip&&!walker.mantle)
 assert.ok(run(1.5,{grapple:true}).y<hold.y)
})

test('an undercut in the ruins permits passage and a rising tide stays below the slab',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 const h=atlas[48],run=walkFrom(space,walker,h,-15,-11.005,Math.PI)
 const field=space.terrain()
 const p=run(1.13,{forward:1})
 assert.ok(field.height(p.x,p.z)>5)
 assert.ok(field.ceiling(p.x,p.z)>2.12)
 assert.equal(p.y,0)
 const exit=run(1.38,{forward:1})
 assert.ok(exit.z> -4.8&&exit.y<.1)
 const rise=walkFrom(space,walker,h,-15,-11.005,Math.PI)
 rise(.99,{forward:1});rise(.59)
 let y=0,wet=false
 for(let j=0;j<420;j++){
   const a=rise(1/30,{phase:79+j*.14})
   assert.ok(Math.abs(a.y-y)<.31,'crossed the slab at '+j)
   assert.ok(field.ceiling(a.x,a.z)>a.y+1.9)
   wet||=walker.swim
   y=a.y
 }
 assert.ok(wet&&y>1.25)
})

test('a hem covering the front of the plinth hides the unusable step prompt',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 const run=walkFrom(space,walker,atlas[5],-9,-13.808,-Math.PI)
 assert.equal(run(.2).near,'')
 const p=run(.31,{action:'grab',grapple:true})
 assert.equal(p.near,'')
 assert.equal(p.y,0)
 assert.ok(!walker.mantle&&!walker.grip)
})

test('the shoulder view clears the Angel’s arm and the gap in the broken blocks',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 const cam=new T.PerspectiveCamera(52,16/9,.065,245)
 for(const [i,x,z,yaw,frames,height] of [[0,-9,2.21,0,510,9.07],[39,-7.051,-8.461,1.856,225,5.93]]){
    const run=walkFrom(space,walker,atlas[i],x,z,yaw)
    let prior
    for(let j=0;j<frames;j++){
       const grapple=j>=10&&(i!==0||j<180||j>=195)
       const action=j===10||i===0&&j===195?'grab':null
       const p=run(1/60,{grapple,action,sprint:true})
       walker.pose(j/60,cam,p.yaw,p.pitch,space.clip,14)
       const reach=Math.hypot(cam.position.x-walker.foot.x,cam.position.z-walker.foot.z)
       assert.ok(reach>1.25,'camera entered the body at frame '+j)
       if(j)assert.ok(Math.abs(reach-prior)<.22,'camera popped at frame '+j)
       prior=reach
    }
    assert.ok(Math.abs(walker.foot.y-height)<.055)
 }
})

test('a fresh reach catches a fold during a fall but a held button and a distant hand miss',async()=>{
 const scene=new T.Scene(),space=world(scene),walker=expedition(scene,await faces(),space)
 const h=atlas[5]
 const cam=new T.PerspectiveCamera(52,16/9,.065,245)
 for(const fps of [15,30,60,90]){
   function drop(){
      const run=walkFrom(space,walker,h,-10.66,12,-Math.PI/2,14,1/fps)
      run(2.09,{action:'grab',grapple:true,sprint:true})
      run(.7)
      assert.ok(walker.grip?.sculpture)
      const p=run(.2,{action:'press',grapple:true})
      assert.ok(!walker.grip&&walker.jump&&walker.velocity<0)
      assert.equal(p.near,'carving')
      return run
   }
   const catchIt=drop()
   let impacts=0
   for(let j=0;j<fps;j++){
      const p=catchIt(1/fps,{action:!j?'grab':null})
      walker.pose(j/fps,cam,p.yaw,p.pitch,space.clip,14)
      if(walker.impact?.sound==='catch')impacts++
      assert.ok(walker.grip?.sculpture&&p.y>2.8&&p.y<3.85)
      assert.ok(Number.isFinite(cam.position.length()))
   }
   assert.equal(impacts,1)
   assert.equal(catchIt(3,{grapple:true}).near,'descend')
   const miss=drop()
   miss(.28,{grapple:true})
   assert.ok(!walker.grip&&walker.jump)
   miss(1/fps,{action:'grab'})
   assert.ok(!walker.grip&&!walker.mantle&&walker.jump)
 }
})

test('gallery overhangs support a planted palm around the return on all four walls',async()=>{
 const scene=new T.Scene(),space=world(scene),first=scene.children.length
 const walker=expedition(scene,await faces(),space)
 const arms=scene.children[first].children[0].children[0].children.filter(o=>Math.abs(o.position.x)===.201)
 const cam=new T.PerspectiveCamera(52,16/9,.065,245),point=new T.Vector3()
 const h=atlas[5]
 for(const [x,z,yaw] of [[19,10,-Math.PI/2],[-19,10,Math.PI/2],[18,-19,0],[14,19,Math.PI]]){
    const run=walkFrom(space,walker,h,x,z,yaw,14,1/30)
    const stone=space.surfaces()
    let samples=0,previous
    for(let j=0;j<440;j++){
       const p=run(1/30,{action:j===0?'grab':null,grapple:true,sprint:true})
       walker.pose(j/30,cam,p.yaw,p.pitch,space.clip,14)
       if(!walker.grip?.wall||p.y<17)continue
       const length=Math.hypot(cam.position.x-walker.foot.x,cam.position.z-walker.foot.z)
       if(previous)assert.ok(Math.abs(length-previous)<.25,'lens snapped under the gallery')
       previous=length
       assert.ok(!stone.nearest(p.x,p.y+1.24,p.z,.174),'chest inside a projecting course')
       let best=Infinity
       for(const [k,arm] of arms.entries()){
          const s=2*k-1
          if(purchase(p.y,s,true).lift>.04)continue
          arm.children[0].localToWorld(point.set(-s*.016,-.401,0))
          const hit=stone.nearest(point.x-h.x*span,point.y,point.z-h.z*span,.21)
          best=Math.min(best,hit?.distance??.21)
       }
       if(!Number.isFinite(best))continue
       assert.ok(best<.16,'missing stone on '+x+','+z+' at height '+p.y)
       samples++
    }
    assert.ok(samples>42)
    assert.equal(walker.foot.y,24)
 }
})
