import {shower} from './squall.js'
import {thermal,wheel,turnBird} from './thermal.js'
import {rise} from './vertical.js'
import {aboveLake} from './gash.js'
import {order} from './galleries.js'
import {lilies,yellowLeaf} from './botany.js'
import {seabird,fledgling,greetingAt} from './seabirds.js'
import {egg} from './nest.js'
import {flurry} from './winter.js'
import {ribbon,wrack} from './wrack.js'
import {shoal} from './shoal.js'
import {flight,warningFlight} from './flight.js'
import {sparrows} from './sparrows.js'
import * as T from '../vendor/three.module.min.js'
import {batch,random} from './house.js'
import {materials as M} from './light.js'
import {span,sheltered} from './atlas.js'
const pi=Math.PI,{sin,cos}=Math
const leaf=yellowLeaf()
const fronds=[ribbon(0),ribbon(1),ribbon(2)]
const seaOak=wrack()
export function life(scene){
 const group=new T.Group();scene.add(group)
 const rand=random(1582),birds=[],weed=new T.Group(),pads=new T.Group()
 group.add(weed,pads)
 const b=batch(weed),l=batch(pads)
 const leafGroup=new T.Group(),down=new T.Group()
 group.add(leafGroup,down)
 const b2=batch(leafGroup),b3=batch(down)
 b2.put(leaf,M.botany,0,0,0,1,1,1,0xffffff)
 b2.finish()
 for(let i=0;i<56;i++){
   const x=(i%2?1:-1)*(4+rand()*17),z=rand()*40-20
   for(let j=0;j<8;j++){
     const w=.128+.12*rand()
     b3.put(fronds[2],M.kelp,x+rand(),-8,z+rand(),w,rand()*4.28+.68,w,rand()>.5?0x92903c:0x4f6736,rand()*6,rand()*.22,rand()*.38)
   }
 }
 b3.finish()
 for(let i=0;i<132;i++){
   const j=i%19,side=j%2?-1:1
   const x=side*(4.4+Math.sin(j*33)*2.3+rand()*3.1+(j%3)*2.5),z=Math.sin(j*15.1)*14.5+rand()*3.9-1.95
   const colonized=Math.abs(z)>10.24||Math.abs(x)>11.31||Math.abs(Math.abs(x)-4)<.62
   if(colonized){
     for(let k=0;k<11;k++){
       const a=rand()*6.28,r=.216*rand(),width=.054+rand()*.083
       const h=.23+rand()**2*.91
       b.put(fronds[k%2],M.kelp,x+r*Math.sin(a),-.025,z+r*Math.cos(a),width,h,width,
          [0x566831,0x93923f,0xc2934b,0x627630,0x8e5728][k%5],a,.12+rand()*.83,.4*rand()-.2)
     }
     if(i%2){
       const a=rand()*6.28,h=.29+.52*rand()
       b.put(seaOak,M.kelp,x,-.01,z,h,h,h,0xb48a31,a,.25)
     }
   }
   // Keep the distribution of the sea plants independent of the lake.
   for(let skip=0;skip<5;skip++)rand()
 }
 lilies(l,M.botany,random(17199))
 // Holdfasts on the edges of the descending stairs leave the treads clear.
 const margins=new T.Group(),stairs=batch(margins)
 weed.add(margins)
 for(let i=0;i<54;i++){
   const side=i%2?1:-1,j=Math.floor(i/2)
   const z=9.75-.5*j,x=side*(3.07+.04*Math.sin(i))
   for(let k=0;k<6;k++){
     let w=.065+rand()*.082
     stairs.put(fronds[k%3],M.kelp,x,.213-j*.2,z+.16*rand(),w,.28+.91*rand(),w,
      k%2?0x879136:0xae7430,rand()*6,.57*rand(),rand()-.5)
   }
   if(!(j%3))stairs.put(seaOak,M.kelp,x,.183-j*.2,z,.74,.81,.74,0xaf9040,rand()*6,.41)
 }
 stairs.finish()
 // Bronze and olive tufts rooted along broken joints, deliberately
 // clustered around the plinths and away from the stair openings.
 const scatter=random(774)
 for(const side of [-1,1])for(let j=0;j<22;j++){
   const seam=j<10
   const x=side*(seam?3.88+scatter()*.37:7.07+scatter()*.46)
   const z=(seam?9.4-j*.48:3.55-j*.19)+scatter()*.28
   const drift=.24+.58*scatter()
   for(let k=0;k<9;k++){
     const theta=scatter()*pi*2
     const r=.18*scatter(),width=.067+.087*scatter()
     const height=.26+.68*scatter()**1.44
     b.put(fronds[k%2],M.kelp,x+r*Math.sin(theta),-.028,z+r*Math.cos(theta),
       width,height,width,[0x526633,0x6e772b,0x8a6e29,0x5b6131,0x807436][k%5],theta,drift+scatter()*.46,.44*scatter()-.22)
   }
   if(j%3===1)b.put(seaOak,M.kelp,x,.01,z,.57,.68,.57,0xb18535,pi*j*.71,drift)
 }
 b.finish();l.finish()
 for(let i=0;i<21;i++){
    const bird=seabird(i===0?'stars':i===1?'rain':i>12?'rook':'gull')
    bird.scale.setScalar(i<2?1.02:rand()*.284+.38)
    group.add(bird);birds.push(bird)
 }
 const rain=shower(group,M.rain)
 const swim=shoal(group,rand)
 // Evaluate the same path slightly ahead for heading. The lean is
 // proportional to curvature, so it unwinds when the wings level out.
 const ahead=new T.Vector3(),later=new T.Vector3()
 function soar(b,i,t,w,high,narrow){
    const seed=i*2.413,k=i%4
    const spread=narrow?.23:high?.46:1
    const rx=narrow?((style==='rotunda'?4.1:2.26)+.33*k):high?2.032+.401*k:7+k
    const rz=narrow||high?rx:9+i%5
    const rate=narrow?.68+.054*k:high?.694-.062*k:.26+.031*k
    const base=narrow?3.95+i*.28:high?45.28+2.433*k:8.7+i%7*1.67
    function trace(p,clock){
       const lift=sin(.73*clock+seed)+.37*cos(1.12*clock-.46*seed)
       const a=clock*rate+seed+.17*sin(.476*clock+i)+.053*sin(.91*clock+seed)
       const slip=spread*(1.21*sin(.61*clock+seed*2)+.64*cos(2.61*a+seed))
       const wind=spread*sin(.373*clock+seed)*1.44
       const y=base+(high?1.05:narrow?.24:1.41)*sin(a*1.59+seed)+.531*spread*lift
       const minY=w.height+(narrow?1.34:2.1)+.38*spread*lift
       p.set((rx+slip)*cos(a)+wind,Math.max(minY,y),(rz-.48*slip)*sin(a)+spread*cos(.72*clock+i))
    }
    trace(b.position,t);trace(ahead,t+.083);trace(later,t+.245)
    turnBird(b,ahead,later)
    b.rotation.z+=.031*sin(t*2.36+i)
 }
 const flock=flight(group,M.bird,random(15908))
 const warning=warningFlight(group,M.bird,random(672))
 const listener=new T.Vector3(),perch=new T.Vector3()
 let call
 const smallBirds=sparrows(group,M.bird,random(295))
 const chick=fledgling(random(5443)),shell=new T.Mesh(egg(),M.bird)
 chick.position.set(-6,0,13)
 shell.position.copy(chick.position)
 chick.resting=shell.resting=true
 group.add(chick,shell)
 const pollen=new T.BufferGeometry()
 pollen.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:2400},()=>rand()*46-23),3))
 const motes=new T.Points(pollen,new T.PointsMaterial({color:0xfff3c3,size:.034,transparent:true,opacity:.67,depthWrite:false}))
 group.add(motes)
 // Thin strands of rainwater run off the edge of the high galleries.
 const drops=new T.BufferGeometry(),streaks=new Float32Array(6*1300)
 drops.setAttribute('position',new T.BufferAttribute(streaks,3).setUsage(T.DynamicDrawUsage))
 const runoff=new T.LineSegments(drops,new T.LineBasicMaterial({color:0xdaf5ff,transparent:true,opacity:.23,depthWrite:false}))
 runoff.frustumCulled=false;group.add(runoff)
 const spray=new T.BufferGeometry(),foam=new Float32Array(3*1380)
 spray.setAttribute('position',new T.BufferAttribute(foam,3).setUsage(T.DynamicDrawUsage))
 const splash=new T.Points(spray,new T.PointsMaterial({color:0xfffced,transparent:true,size:.054,depthWrite:false,opacity:.73}))
 splash.frustumCulled=false;group.add(splash)
 const showers=Array.from({length:1300},(_,i)=>[i%2?11.34:-11.34,Math.sin(1.32+i%5)*14,rand(),rand(),rand()])
 // Condensation at the stone fingers, elbows and chin. A drop swells
 // before gravity takes it. Let it fall through the opening to the lake.
 const dew=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),M.spray,27)
 const bead=new T.Object3D(),points=[]
 for(let i=0;i<27;i++){
    const side=i%2?1:-1
    const [x,y,z]=[[.64,30.55,-15.46],[.71,30.51,-15.68],[1.28,31.36,-16.85],[.65,30.61,-15.21],[.11,31.48,-17.24]][i%5]
    points.push([side*x,y,z,.014*Math.sin(i*5.14)])
    dew.setColorAt(i,new T.Color(.79,.884,.932))
 }
 dew.frustumCulled=false;group.add(dew)
 let court,balcony=0,colony=false,kind,style,vestibule,priorLift=0,priorTurn=0,wasResting=false,flakes
 function enter(h,hatched=false){
   group.position.set(h.x*span,0,h.z*span)
   court=thermal(h)
   balcony=(h.storey||0)*rise
   colony=h.region==='Remote Upper Halls'
   dew.visible=aboveLake(h)||h.region==='Cloud Halls'
   dew.position.y=h.kind==='lantern'?balcony-21:0
   runoff.position.y=balcony
   kind=h.kind;style=order(h);leafGroup.visible=kind==='fox';down.visible=kind!=='lantern'&&kind!=='coral'&&kind!=='moon';vestibule=h.name.includes('Vestibule'); pads.visible=kind==='lake'
   weed.visible=kind!=='lantern'&&!sheltered(kind)&&!['moon','lake','coral'].includes(kind)
   margins.visible=vestibule
   shell.visible=kind==='nest'&&!hatched
   chick.visible=kind==='nest'&&hatched
 }
 function update(t,w,cold=0,phase=73,weather={},reading,eye){
   rain(weather.rain||0)
   if(dew.visible){
     let visible=0
     for(const [i,[x,y,z,sway]] of points.entries()){
        const age=(t+i*2.47)%(3.2+i%6*.54)-.62
        const a=Math.max(0,age),r=.011*Math.max(0,1+age)
        const height=y-4.905*a*a
        if(height<w.height)continue
        bead.position.set(x+sway-a*a*.031,height,z+(.011*i)%.04)
        bead.scale.set(.007,a?.012+a*.034:r,.007)
        bead.updateMatrix()
        dew.setMatrixAt(visible++,bead.matrix)
     }
     dew.count=visible
     dew.instanceMatrix.needsUpdate=true
   }
   if(cold&&!flakes){flakes=flurry(M.botany,random(7123));group.add(flakes)}
   if(flakes)flakes.visible=!!cold
   leafGroup.position.set(3.5+.138*sin(t*.46),Math.min(-1.23,w.height+.004),-1.74+.108*cos(t*.34))
   leafGroup.rotation.y=.111*t+.147*sin(t*.612)
   runoff.visible=!cold&&!sheltered(kind)&&kind!=='moon'&&kind!=='coral'&&kind!=='lake'
   if(runoff.visible){
     for(let i=0;i<showers.length;i++){
       const [x,z,u,v,a]=showers[i],j=i*6
       const f=(t*(.346+.018*u)+a)%1
       streaks[j]=x+(.5-u)*(.19+f*.41)
       streaks[j+1]=23.78-f*f*24
       streaks[j+2]=z+(v-.5)*.81+.065*Math.sin(t+f*7.)
       streaks[j+3]=streaks[j]+.014*(.5-u)
       streaks[j+4]=streaks[j+1]-.082-f*.44
       streaks[j+5]=streaks[j+2]
     }
     drops.attributes.position.needsUpdate=true
   }
   splash.visible=vestibule&&w.surge>.025
   if(splash.visible){
     const north=w.name!=='Western tide'
     for(let i=0;i<foam.length;i+=3){
       const f=(t*1.2+i*.173)%1,q=Math.sin(i*123.773)
       foam[i]=(north?0:-8)+q*(2.75+f*2)
       foam[i+1]=w.height+(1-Math.pow(f*2-1,2))*w.surge*(1.75+Math.sin(i*456.))
       foam[i+2]=Math.sin(i*.9)*8+f*3
     }
     spray.attributes.position.needsUpdate=true
     splash.material.opacity=w.surge*.84
   }
   motes.position.y=balcony+4+Math.sin(t*.16);motes.rotation.y=t*.009
   if(chick.visible)chick.update(t)
   const evacuating=(kind==='bed'||kind==='flock')&&reading?.sign?.rank===3&&phase<143
   let ledgesChanged=false
   birds.forEach((b,i)=>{
     if(court){
        b.visible=i<9
        if(!b.visible)return
        wheel(b.position,court,t,i)
        wheel(ahead,court,t+.047,i)
        wheel(later,court,t+.14,i)
        turnBird(b,ahead,later)
        b.pose(t,i,false);b.resting=false
        return
     }
     if(kind==='lantern'){
        b.visible=balcony>=0&&i<(colony?21:6)
        if(!b.visible)return
        const k=i%4,a=t*(.21+.031*k)+i*2.41
        b.position.set((8+k)*cos(a),Math.max(w.height+1.5,balcony+4.3+k+.81*sin(a*2+i)),(5+k)*sin(a))
        b.rotation.set(.05*cos(a),Math.atan2(-(8+k)*sin(a),(5+k)*cos(a)),-.28-.07*k,'YXZ')
        b.pose(t,i,false);b.resting=false
        return
     }
     const high=kind==='tides'&&i>=8&&i<=11
     b.visible=kind!=='moon'&&(i<8||high||['rooks','flock','gulls','horse','nest','swirl'].includes(kind))
     if(!b.visible)return
     const a=t*(.175+.025*(i%4))+i*2.41
     const perched=kind==='nest'&&i<2
     const narrow=style==='rotunda'||style==='vault'||style==='aisles'||style==='bridges'||style==='antechamber'
     if(narrow)b.visible=style==='rotunda'?w.height<4.7:w.height<2.7
     if(!perched&&kind!=='flock'&&kind!=='swirl')soar(b,i,t,w,high,narrow)
     const feeding=kind==='rooks'&&i>=13&&i<19
     if(kind==='rooks')b.visible=i>=13
     if(kind==='rooks'&&i>=19){
       const swing=t*.429+i*3.275
       b.position.set(4.16*cos(swing),2.516+.867*sin(swing*2),3*sin(swing))
       b.rotation.y=Math.atan2(-4.16*sin(swing),3*cos(swing))
     }
     const home=kind==='bed'&&i>=8
     if(home)b.visible=true
     let ledge=kind==='flock'||feeding||home
     if(ledge){
       const side=i%2?-1:1,j=Math.floor(i/2)
       if(feeding){
         const k=i-13
         const x=(k%2?-1:1)*(1.13+.71*sin(k*917)),z=.498+(k-3.5)*.633
         b.position.set(x,.301*b.scale.x,z)
         b.rotation.set(0,Math.atan2(-x,-z)+.21*sin(t*2+i),0)
       }else if(home&&i>=17){
         const x=-9+(i%2?1:-1)*.799,z=12+(i<19?.852:-.852)
         b.position.set(x,1.70+b.scale.x*.301,z)
         b.rotation.set(0,i*2.41,0)
       }else{
         const base=3+3.08*(j%4),z=Math.floor(j/4)*12-18
         b.position.set(side*10.471,base+.119+b.scale.x*.301,z+.713)
         b.rotation.set(0,-side*1.39+.117*j,0)
       }
       // The birds nearest the bed leave first. Let the same birds
       // settle back onto their own ledges as the room drains.
       if(evacuating){
          const delay=(20-i)*.16
          const up=T.MathUtils.smoothstep(156-reading.event.seconds-delay,0,4)
          const down=T.MathUtils.smoothstep(phase+delay,134,143)
          const flight=up*(1-down)
          if(flight>0){
             perch.copy(b.position)
             soar(b,i,t,w,false,false)
             b.position.y+=11+reading.sign.lift*5
             b.position.lerp(perch,1-flight)
             ledge=false
          }
       }
       // Remove the entire roost from the cached shadows in one pass.
       if(!!b.resting!==(ledge&&!evacuating))ledgesChanged=true
     }
     if(kind==='swirl'){
       const angle=a*2,dy=.5+.5*sin(i*3.61+t*.117),floor=Math.max(2,w.height+1.28)
       b.position.set(5*Math.cos(angle),floor+(23.-floor)*dy,5*Math.sin(angle))
       b.rotation.y=-angle
       b.rotation.z=.314+.14*sin(angle)
     }
     const greeting=perched&&w.height<.2?greetingAt(t,i):null
     if(perched){
       const turn=greeting?.turn||0
       const yaw=i?-1.07:.83
       b.position.set(-6.65+i*1.36,Math.max(.307,w.height+.102),13.22+.21*i)
       b.rotation.set(.04*Math.sin(.86*t+i)*(1.-turn),yaw*(1.-turn)+turn*(1.418-i*pi),0,'YXZ')
     }
     b.resting=ledge&&!evacuating||perched&&w.height<.2
     b.pose(t,i,perched||ledge,greeting,feeding)
   })
   swim(t,w,kind)
   flock(t,w,kind,court)
   call=warning(t,w,reading,eye&&listener.copy(eye).sub(group.position),kind)
   smallBirds(kind,t,phase,cold)
   const turn=kind==='nest'?greetingAt(t,0).turn:0
   const changed=kind==='nest'&&(Math.abs(priorLift-birds[0].lift)>.103||Math.abs(turn-priorTurn)>.18||wasResting!==birds[0].resting)
   if(changed){priorLift=birds[0].lift;priorTurn=turn;wasResting=birds[0].resting}
   return changed||ledgesChanged
 }
 // A resting bird casts a real shadow on its nest. Moving geometry is
 // excluded from the cached shadow map so no bird leaves a ghost behind.
 const hidden=[]
 function visible(v){
   if(v){
     for(const obj of hidden)obj.visible=true
     hidden.length=0
   }else for(const obj of group.children){
     if(obj===weed||obj===down||!obj.visible||obj.resting)continue
     obj.visible=false
     hidden.push(obj)
   }
 }
 return {enter,update,visible,get call(){return call}}
}
