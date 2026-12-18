import {cord} from './cord.js'
import {grandBay,grandGrip,grandLength} from './grand.js'
import {nave,suspendedGrip,flightPoint,flightFeet} from './district.js'
import {vertical,court,rise as storeyHeight,storeyAt,neighbour,spiral,spiralPoint,spiralFooting,catchEdge,ladder,stone} from './vertical.js'
import {statueSurvey,statueFace,recoverCarving} from './statue.js'
import {safeLanding,foundationFace,carvingFeet} from './pedestals.js'
import {stoneContacts,roughFace} from './purchase.js'
import {brine} from './brine.js'
import {doorway,endBay,previewBoom,railReach,shoulder} from './shoulder.js'
import {
  stairCoping,overRail,stairGrip,stairHeight,stairLanding,stairLens,stairPassage,
  stairReach,stairVault,stairWash,upperBounds,upperFloor,clearOpening
} from './upper.js'
import {wallFace,archFace,archPassage,crest,galleryLip,masonry,traverseRail,columnFace,columnRoute,stoneFloor} from './grips.js'
import {arrivalFront,frontAt,swell,current,pressure,waveImpact,floodPull,sweptOut,visitorFlood} from './breaker.js'
import {well,wellFloor,wellExit,wellPassage,wellReach,winding,tread} from './wells.js'
import {lowerBounds,lowerExit,lowerPaving,seaStairs} from './lower.js'
// The walker owns a world-space foot position. The lens can orbit, pull
// forwards against a column, or move to a conversation without moving it.
import * as T from '../vendor/three.module.min.js'
import {span,at,atlas} from './atlas.js'
import {waterAt as localTide} from './river.js'
import {traveller} from './travellers.js'
import {batch} from './house.js'
import {materials,uniforms} from './light.js'
import {gaitRate,ease,boreHeight,changePose,courseTop} from './motion.js'
import {planStride,transfer} from './scramble.js'
import {aboveLake,cloudFloor,cloudWall,climbFromHand,palm} from './gash.js'
import {deckBalance,deckFloor,arcadeFace,deckPassage,deckExit,deckReach,deckGap} from './arcades.js'
import {archFloor,archStride,archLip,archLevel,archSide,archLeap,openArches,archHang} from './archwalk.js'
import {footing} from './footing.js'
import {domeFace,domeGrip,firstLip,courseHeight} from './rounds.js'
import {entry,spray} from './spray.js'
const {sin,cos,abs,PI,hypot,min,max,atan2}=Math
const clamp=(x,a,b)=>max(a,min(b,x))
const target=(a,b,k)=>a+k*atan2(sin(b-a),cos(b-a))
export const north={x:3.52,z:-19.62,dx:0,dz:-1,height:24,width:1.06}
export const niche={x:-19.73,z:8.87,dx:-1,dz:0,height:15,width:.73,outlook:{yaw:2.96,pitch:.545}}
export const rooks={x:5.47,z:-19.83},beach={x:7.56,z:-15.34}
const draft=1.214
// Let a crest run over the shoulders. On releasing a submerged grip,
// rise through the water instead of stepping up to its surface in a frame.
// A zero-time update is used to place the walker on the tide chart.
function buoyancy(y,line,dt){
 return dt?clamp(line,y-6.5*dt,y+8.4*dt):line
}
export const visitor={x:7.055,z:0}
const meeting=atlas.find(h=>h.kind==='meeting')
export const ledges=h=>vertical(h)?[]:['lake','ruin','moon','rooks','beach'].includes(h.kind)?[]:h.kind==='tides'?[north,niche]:[north]
function gap(p,r){return (r.x-p.x)*r.dx+(r.z-p.z)*r.dz}
function side(p,r){return (r.x-p.x)*r.dz-(r.z-p.z)*r.dx}
function point(r,g,v){return {x:r.x-r.dx*g-r.dz*v,z:r.z-r.dz*g+r.dx*v}}
function rail(scene,r){
 const group=new T.Group(),{put,finish}=batch(group)
 const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,10,7)
 const block=(x,y,z,w,h,d,c)=>put(cube,materials.stone,x,y,z,w,h,d,c)
 const width=r.width*2+.45,H=r.height
 group.rotation.y=atan2(-r.dx,-r.dz)
 block(0,H*.5,-.57,width,H,1.06,0x92846d)
 // Staggered courses and a projecting string course give hands a purchase.
 for(let j=0;j<H*2;j++){
    const y=.33+.5*j,split=width*(.174*Math.sin(7.95*j)+.063*Math.cos(j*4.73))
    for(const side of [-1,1]){
       const w=width*.5-side*split
       block(split+side*w*.5,y,-.028,w-.018,.483,.081,
         [0xcfc0a1,0xe6d9bd,0xd9caa8,0xd5c3a1][(j*3+side+1)%4])
    }
 }
 for(let j=0;j<H*2;j++){
    const y=.5*j+.085
    block(0,y,.027,width+.047,.09,.115,j%6?0xe0d3ba:0xdaa759)
    if(j%6===0)block(0,y-.075,.04,width+.11,.071,.216,0x977859)
    for(const s of [-1,1]){
       block(s*width*.447,y+.226,.018,.14,.412,.127,0xd9cdaf)
       block(s*width*.447,y+.226,.078,.032,.398,.057,0x946f4a)
       put(ball,materials.stone,s*width*.42,y,.08,.081,.073,.041,0xe0ba78)
    }
 }
 block(0,H-.125,-.48,width+.15,.25,1.24,0xf4e9ca)
 // A landing connects the climbing face to the actual upper pavement.
 block(0,H-.15,-1.281,width,.3,1.94)
 for(const y of [.524,H-.51]){
   for(const s of [-1,1])put(cube,materials.stone,s*.107,y,.13,.352,.058,.038,0xffca62,0,0,-s*.645)
 }
 finish();scene.add(group);return group
}
function hiveLanding(h,x,z){
 return h.kind==='tides'&&x<=-19.58&&x>=-21.86&&abs(z-8.87)<.985
}
export function pavement(h,x,z,feet){
 if(vertical(h))return stone(h,x,z,feet).floor
 if(h.kind==='lake')return cloudFloor(h,x,feet,z)
 const shaft=well(h)
 if(shaft&&feet<1&&hypot(x,z)<shaft.r)return wellFloor(shaft,x,z,feet)
 if(feet>14.42&&hiveLanding(h,x,z))return 15
 const y=stairHeight(h,x,z,feet)
 if(y!==null)return y
 const crossing=archFloor(h,x,z,feet)
 if(crossing>0)return crossing
 if(feet>=23.56&&(upperFloor(h,x,z)||ledges(h).includes(north)&&abs(x-north.x)<1.25&&z<=-19.5))return 24
 if(h.kind==='meeting'&&feet>1.02&&abs(x-9)<1.65&&abs(z)<1.65)return 1.54
 return lowerPaving(h,x,z)
}
function local(p,h){return {x:p.x-h.x*span,z:p.z-h.z*span}}
export function expedition(scene,heads,space,pack){
 let line
 const cameraArm=shoulder(),preview=previewBoom()
 let waveTilt=0,lastLook=null,lean=0
 const player=traveller(scene,heads[0]),guide=traveller(scene,heads[1],true)
 const transition=changePose(player),contacts=stoneContacts(),sculptures=statueSurvey()
 const detailed=new WeakSet()
 function surfaces(){
   const index=space?.surfaces?.()
   if(index&&!detailed.has(index)){
      // The two marked climbs belong to the expedition, outside
      // the hall group. Add them once, in the same local frame.
      for(const r of ledges(room)){
         const obj=walls.get(r)
         const base=new T.Matrix4().makeRotationY(obj.rotation.y).setPosition(r.x,0,r.z)
         index.addInstances(obj,undefined,base,r)
      }
      detailed.add(index)
   }
   return index
 }
 const soaked=brine(player,uniforms.coat.value)
 const splash=spray(scene)
 const knock=waveImpact()
 const balance={pitch:0,roll:0,lift:0,clearance:1}
 const trail=[]
 const walls=new Map([north,niche].map(r=>[r,rail(scene,r)]))
 const foot=new T.Vector3(),last=new T.Vector3(),lens=new T.Vector3(),aim=new T.Vector3()
 const e={foot,knock,steady:0,heading:PI,stride:0,velocity:0,speed:0,grip:null,mantle:null,stairs:null,swim:0,active:false,topic:'',visited:new Set(),jump:false}
 let blocks=[],decks=[],terrain=null,floor=0,room,fall=0,visible=true,vx=0,vz=0,cooldown=0,previousStep=0,waterStep=0
 let restHeight=null,pendingJump=0,leading=-1,absorb=0,broken,showLanding=0
 let bodyShown=true,onFlight=0,airPose=0,framing=0,pace=0,climbing=0,shimmy=0,catchFrom=null,entering=0,stepped=false,wetPose=0,reachPose=0,lastHand=0
 let inclination=0,roofHold=null,downward=0,edgeView=0,grade=0,edgeRail
 let treadFloor,watchSteps=0,previousPhase
 function resetMotion(){vx=vz=climbing=shimmy=0;restHeight=null}
 function ripple(t,s,side,reach,power,heel=false){
    const joint=soaked.contact(t,s,heel)
    const ring=uniforms.ripples.value[waterStep++%5]
    if(joint&&hypot(joint.x-foot.x,joint.z-foot.z)<1.62)ring.set(joint.x,joint.z,t,power)
    else ring.set(foot.x+side*cos(e.heading)+reach*sin(e.heading),foot.z-side*sin(e.heading)+reach*cos(e.heading),t,power)
 }
 function contact(t,water,s,force,sound){
   // Braking on a lip and changing hand can fall in the same tick.
   if(!e.impact||force>e.impact.force)e.impact={water,s,force,grip:!!e.grip,swimming:!!e.swim,sound}
   if(water){
      const side=s*(e.swim?.34:.116)
      const reach=e.swim?.49:0
      ripple(t,s,side,reach,force,!e.swim)
   }
 }
 function display(on){
    visible=on
    if(!on){splash.hide();line?.hide()}
    player.root.visible=on&&e.active
    guide.root.visible=on&&e.active&&room?.kind==='meeting'
    for(const [r,obj] of walls)obj.visible=on&&e.active&&ledges(room).includes(r)
 }
 function enter(h){
   room=h;sculptures.reset();trail.length=0;released=null;landing=null
   terrain=space?.terrain()
   blocks=space?.blocks?.()??[]
   decks=space?.decks?.()??[]
    broken=terrain&&blocks.find(b=>b.arch)
   for(const [r,obj] of walls)obj.position.set(h.x*span+r.x,0,h.z*span+r.z)
   guide.root.position.set(h.x*span+visitor.x,0,h.z*span+visitor.z)
   display(visible)
 }
 function start(h,x,z,yaw,level=0,phase){
    e.sweptFrom=null
    e.outside=false
    treadFloor=null;watchSteps=0
    e.waitingDive=false
    e.active=true;visible=bodyShown=true;enter(h)
    splash.reset();knock.reset();soaked.reset();player.settle()
    transition.reset();contacts.reset()
    previousPhase=phase
    cameraArm.reset();preview.reset();lastLook=null;waveTilt=0;e.steady=0;resetMotion();cooldown=previousStep=e.turn=e.compression=0;e.impact=null
    grade=edgeView=onFlight=airPose=framing=pace=climbing=shimmy=entering=wetPose=reachPose=showLanding=0;catchFrom=null;stepped=false
    downward=inclination=0;edgeRail=roofHold=e.slide=null
    balance.lift=balance.pitch=balance.roll=0;balance.clearance=1
    for(const v of uniforms.ripples.value)v.w=0
    Object.assign(e,{heading:yaw+PI,stride:0,wade:0,treading:false,freestyle:0,speed:0,velocity:0,grip:null,mantle:null,approach:null,stairs:null,swim:0,jump:false,topic:'',reply:null})
    floor=max(stoneFloor(blocks,{x,z},level,surfaces),deckFloor(decks,x,level,z),pavement(h,x,z,level),terrain?.height(x,z,level)??-Infinity)
    const landing={x,z}
    if(!vertical(h))floor=stairLanding(h,landing,floor)
    else if(floor<level-.42){
       // Begin a fall from the free eye instead of snapping through
       // multiple flights to the first floor far below it.
       floor=level;e.jump=1
    }
    x=landing.x
    foot.set(h.x*span+x,floor,h.z*span+z)
    if(phase!==undefined){
       const w=localTide(phase,h,foot)
       const line=w.height+pressure(space?.flood?.(phase),arrivalFront(h,phase),foot,w.height).lift-draft
       if(w.height> -8&&line>floor){
          e.jump=0
          const p={x,z}
          const crest=w.height+arrivalFront(h,phase)[3]*1.19-draft
          stairPassage(h,p,line,crest)
          deckPassage(decks,p,p,line,crest,0)
          const top=vertical(h)?stone(h,x,z,level).ceiling-1.91:Infinity
          // An underwater walk waits at its starting depth until the
          // first swimming stroke. A normal plunge still rises at once.
          e.waitingDive=vertical(h)&&level<line-4
          foot.set(h.x*span+p.x,min(top,e.waitingDive?level:line),h.z*span+p.z)
          e.swim=1;e.treading=true
       }
    }
    fall=pendingJump=absorb=0
 }
 function stop(){e.active=false;e.topic='';display(false);uniforms.walker.value.w=-1}
 function resume(){
    // The free eye may have turned halfway round the pillar. Probe
    // the new sightline without carrying over the last camera motion.
    cameraArm.reset();preview.reset();lastLook=null;waveTilt=0
    e.active=true;e.impact=null
    if(!e.jump)resetMotion()
 }
 // A return uses the holds that actually carried the climber here.
 // Discard an old path when leaving its perch, including on a fall.
 function returnGrip(){
    const back=trail.at(-1)
    if(back&&!e.jump&&!e.swim&&back.end.distanceTo(foot)<.36)return back
 }
 function recordAscent(m){
    const step=m.scramble
    if(m.down||!(m.r?.sculpture||step?.sculpture))return
    const top=local(m.end,room)
    const grip=m.r||{...top,dx:sin(step.heading),dz:cos(step.heading),height:m.end.y,block:step.sculpture}
    trail.push({grip,end:m.end,start:m.start,short:!!step})
 }
 function near(yaw){
    const l=local(foot,room)
    if(e.slide)return 'sliding'
    if(e.stairs)return (e.stairs.facing??e.stairs.direction)>0?'downFlight':'upFlight'
    if(e.grip)return e.grip.rail?.open?'hanging':e.grip.rail?'traverse':'climbing'
    if(e.approach)return 'approaching'
    if(e.mantle)return 'vault'
    if(room.kind==='journals'&&hypot(l.x-19.8,l.z+19.84)<4.6&&foot.y<6.2)return 'books'
    if(room.kind==='bed'&&!e.swim&&hypot(l.x+9,l.z-16)<2.34&&foot.y<1)return 'home'
    if(room.kind==='meeting'&&!visitorFlood(previousPhase)&&hypot(l.x-visitor.x,l.z)<2.65&&foot.y<1)return 'talk'
    if(room.kind==='rooks'&&hypot(l.x-rooks.x,l.z-rooks.z)<3.2&&foot.y<1)return 'chalk'
    if(room.kind==='beach'&&hypot(l.x-beach.x,l.z-beach.z)<4.91&&foot.y<2)return 'pebbles'
    if(room.kind==='meeting'&&abs(l.x-9)<2.73&&abs(l.z)<2.73&&foot.y<1.1)return 'step'
    const edge=rim(l)
    if(flightAt(l,yaw,edge))return 'stairs'
    if(vertical(room)&&e.swim&&!edge)return 'dive'
    if(edge)return edge.palms?'palms':'rim'
    const r=reach(l,yaw)
    if(returnGrip())return r?.sculpture||r?.step?.sculpture?'storey':'descend'
    if(!r)return ''
    if(r===niche&&e.swim&&foot.y>=r.height-.1)return gap(l,r)<-.45?'besideHive':'toHive'
    if(r.sculpture||r.step?.sculpture)return 'carving'
    if(r.rail)return r.rail.open?'catch':'rail'
    if(r.next)return 'storey'
    if(r.step)return r.step.cross||(r.plinth?'step':'rubble')
    return foot.y>=r.height-.1?'descend':r.dome?'dome':gap(l,r)>=1.65?'leap':r.block||r.wall||r.rock?'grapple':'wall'
 }
 function rim(l){
    if(vertical(room))return (e.swim||e.jump&&e.velocity<0)&&catchEdge(room,l,foot.y,e.heading)
    return climbFromHand(room,l,foot.y)||wellExit(well(room),l.x,l.z,foot.y)||lowerExit(room,l,foot.y,blocks,terrain)
 }
 function flightAt(l,yaw,edge){
    // On the first few steps, look across the lip to climb out or
    // along the stair to follow its curve.
    if(e.swim||e.jump||edge&&cos(yaw+PI-edge.heading)>.61)return null
    if(grandBay(room))return grandGrip(l,foot.y)
    if(vertical(room))return nave(room.x,room.z)?suspendedGrip(room,l,foot.y):spiral(l,foot.y)
    return winding(well(room),l.x,l.z,foot.y)
 }
 // The prompt, a held button and a fresh press all need the same
 // answer. The landing can be offset by a robe. Reuse only an exact
 // match and leave the live grip free to move on the next course.
 let landing,released
 function canLand(r){
    const {block,end:{x,z},foundation}=r
    const bearing=foundation?.start
    if(!landing||landing.block!==block||landing.x!==x||landing.z!==z||landing.bearing!==bearing){
       const ok=safeLanding(surfaces(),r)
       landing={block,x,z,bearing,ok,end:{...r.end},height:r.height,arc:foundation?.arc}
       return ok
    }
    if(landing.ok){
       r.end={...landing.end}
       r.height=landing.height
       if(foundation)foundation.arc=landing.arc
    }
    return landing.ok
 }
 function reach(l,yaw){
    if(vertical(room))return ladder(room,l,foot.y)
    const facing=yaw===undefined||e.speed>.35?e.heading:yaw+PI
    if(e.jump&&e.velocity<0){
       if(released){
          const grip=recoverCarving(surfaces(),released,l,foot.y,e.velocity)
          if(grip)return grip
       }
       const lip=archLip(room,l,foot.y)||galleryLip(room,l,foot.y,ledges(room).includes(north)?north:null)
       if(lip)return lip
    }
    if(e.swim&&decks.length){
       const step=deckExit(decks,blocks,l,foot.y,facing)
       if(step)return {plinth:true,step}
    }
    if(!e.jump&&!e.swim){
       const crossing=archLeap(room,l,foot.y)
       if(crossing)return {step:crossing}
    }
    const marked=ledges(room).find(r=>{
      const d=gap(l,r)
      if(abs(side(l,r))>=r.width+.68||d< -1.22||foot.y<-.54)return false
      const flooded=r===niche&&e.swim
      if(!flooded&&foot.y>r.height+.22)return false
      if(foot.y>=r.height-.1&&!flooded)return d<1.65
      if(flooded&&d<1.65&&foot.y>=r.height-.1)return true
      return d>=0&&(d<1.65||d<3.55&&sin(facing)*r.dx+cos(facing)*r.dz>.48)
    })
    if(marked){
       // At the end of an aisle the north pier and an arcade can
       // both be at arm's length. Honour a turn toward the arcade.
       if(marked===north&&decks.length&&foot.y<marked.height-.1&&cos(facing)>-.35){
          const post=masonry(room,blocks,l,foot.y,facing,terrain)
          if(post?.block?.landing&&sin(facing)*post.dx+cos(facing)*post.dz>.75)return post
       }
       return marked
    }
    if(!e.swim&&!e.jump&&foot.y>0){
       const carved=sculptures.reach(blocks,surfaces,l,foot.y,facing)
       if(carved)return carved
    }
    const over=stairVault(room,l,foot.y,facing)
    if(over)return {step:over,plinth:true}
    // Given a clear line to a pier, take its vertical face before
    // another short foothold can send the climber sideways past it.
    const r=masonry(room,blocks,l,foot.y,facing,terrain)
    // A current can drift us into reach of a column behind the coping.
    // Do not grapple through the gallery. Stay afloat until the near
    // edge is in reach, or approach the post from its exposed side.
    if(e.swim&&r?.block?.deckTop>foot.y+.07){
       const goal=point(r,.424,0)
       for(const d of decks){
          if(d.top!==r.block.deckTop||d.walk)continue
          if(deckGap(d,goal.x,d.top-.03,goal.z)<.19)return null
       }
    }
    const dome=domeGrip(decks[0],l,foot.y)
    if(dome){
       if(r?.block?.landing&&abs(foot.y-r.height)<.08)return {...r,next:dome}
       return dome
    }
    if(r?.block?.arch||terrain&&r?.block?.column&&sin(facing)*r.dx+cos(facing)*r.dz>.71)return r
    const rock=terrain?.ledge(l,foot.y,facing,true)
    if(rock){
      if(rock.height-foot.y<=2.6)return {step:rock}
      const dx=sin(rock.heading),dz=cos(rock.heading)
      const x=l.x+rock.lip*dx,z=l.z+rock.lip*dz
      // A slab on the bank can be recessed a full arm beyond the
      // stair coping. Take the coping first, then reach for the slab
      // from a crouch on the dry strip between the two stones.
      if(foot.y< -1.61&&abs(l.x)<2.96&&abs(x)>3.18&&abs(dx)>.71&&seaStairs(room).length===1){
         const u=(Math.sign(x)*2.994-l.x)/dx
         const end={x:l.x+(u+.114)*dx,z:l.z+(u+.114)*dz,height:0}
         if(terrain.summit(l,end)<.071&&rock.height<2.6){
            return {x:l.x+u*dx,z:l.z+u*dz,dx,dz,width:0,height:0,end,rock:true,
               nextRock:{...rock,lip:max(.127,rock.lip-u-.114)}}
         }
      }
      return {x,z,dx,dz,width:0,height:rock.height,end:rock,rock:true}
    }
    if(r?.block?.plinth){
       if(room.kind==='meeting'&&r.block.x===9&&r.block.z===0)return null
       // On the sea stairs the pier is a full climbing face. Use the
       // regular leap distance there and a shorter reach for stepping up.
       if(r.block.figure&&space?.surfaces&&!canLand(r))return null
       if(r.height-foot.y>2.6)return r
       if(gap(l,r)>1.7)return null
       if(terrain&&terrain.summit(l,r.end)>r.height+.12)return null
       return {plinth:true,step:{...r.end,base:r.block.figure,height:r.height,lip:gap(l,r),heading:atan2(r.dx,r.dz)}}
    }
    return r
 }
 function pull(r,end,height,down=false){
    resetMotion()
    e.mantle={start:foot.clone(),end:new T.Vector3(room.x*span+end.x,height,room.z*span+end.z),t:0,r,down,heading:e.heading}
    if(r?.block?.landing||r?.dome){e.mantle.lip=r.height;e.mantle.settle=.09}
    if(terrain&&!down){
       const over=terrain.summit(local(foot,room),end)
       if(over>height-.25){
          e.mantle.lip=max(height,over)
          e.mantle.settle=clamp((over-height)*.52,.055,.19)
       }
    }
    e.grip=null;e.velocity=e.speed=e.jump=e.swim=0
 }
 // A short belay lifts the body clear of the coping before drawing it
 // back to the last planted foot. Never carry a line between bays.
 function reel(anchor){
    if(!e.jump||e.grip||e.mantle||e.swim||e.stairs)return false
    pull(null,local(anchor,room),anchor.y)
    Object.assign(e.mantle,{line:true,lip:anchor.y+.17,advance:.57,settle:.11})
    resetMotion()
    return true
 }
 function scramble(step){
    // A fragment projecting into the sea stair can finish below the
    // neighbouring pavement. Land on whichever surface is higher.
    if(terrain&&step.height<0)step.height=max(step.height,pavement(room,step.x,step.z,step.height))
    pull(null,step,step.height)
    const m=e.mantle
    m.scramble=step
    if(step.tread){m.lip=step.height;m.settle=.065}
    const rise=step.height-foot.y
    const travel=hypot(m.start.x-m.end.x,m.start.z-m.end.z)
    // A low lip is a step, a high one takes both hands. Leave time
    // for the horizontal reach even on an almost level scramble.
    m.effort=step.shore?ease((rise-.18)/.93):1
    m.advance=.12+.38*m.effort
    m.duration=max(.36+.265*rise,travel*.22/(1-(m.settle??.01)-m.advance))
    if(step.shore){
       m.heading=e.heading
       m.duration+=.36*ease((rise-1.65)/1.45)
    }else{
       if(!step.rail){
          m.stride=planStride(m,terrain,local(foot,room),travel)
          leading=sin(e.stride+.34)>=0?-1:1
          m.heading=e.heading
       }else e.heading=step.heading
    }
 }
 function action(yaw,grabOnly=false){
   const l=local(foot,room)
   if(!grabOnly)pendingJump=0
   if(e.approach){
      if(!grabOnly){e.approach=null;cooldown=.22}
      return yaw
   }
   if(grabOnly&&(e.grip||e.mantle||e.stairs||cooldown))return yaw
   if(!grabOnly)e.steady=0
   if(e.mantle)return yaw
   if(e.slide){
      e.grip=e.slide;e.slide=null
      // The boots braced for the slide, so restart on that foot
      // even if several courses went past. Blend back onto the joints.
      const phase=e.grip.brace-e.grip.course
      e.grip.offset=(e.grip.offset||0)+phase-Math.round(phase)
      e.grip.brace=null
      e.grip.braked=true
      return atan2(-e.grip.dx,-e.grip.dz)
   }
   if(e.grip){
      const a=e.grip
      if(a.dome&&!catchFrom){
         e.slide=a;e.grip=null
         a.rate=0;a.brace=a.course
         resetMotion()
         return yaw
      }
      // Open the hands and ease away from a carving. Kicking off
      // a pier takes more force and carries the feet clear of its base.
      released=a.sculpture&&!catchFrom?a:null
      const push=released?1.36:1.82
      vx=-a.dx*push;vz=-a.dz*push
      catchFrom=null;e.grip=null;e.velocity=2.1;e.jump=1;fall=.076;return yaw
   }
   if(e.stairs){e.stairs=null;resetMotion();return yaw}
   const edge=rim(l)
   const stair=!grabOnly&&flightAt(l,yaw,edge)
   if(stair){
     resetMotion()
     const q=stair.spiral?spiralPoint(stair.d,stair):stair.suspended?flightPoint(stair,stair.d):tread(stair)
     const approach=hypot(l.x-q.x,foot.y-q.y,l.z-q.z)
     e.stairs={...stair,from:foot.clone(),t:0,rate:0,duration:max(.35,approach/2.14)}
     e.velocity=e.speed=0
     return yaw
   }
   const back=returnGrip()
   if(back&&!grabOnly){
      trail.pop()
      pull(back.grip,local(back.start,room),back.start.y,true)
      e.mantle.lower=back.short
      return atan2(-back.grip.dx,-back.grip.dz)
   }
   const hold=reach(l,yaw)
   if(grabOnly&&e.steady&&!hold?.next&&!hold?.sculpture&&!hold?.step?.sculpture)return yaw
   const r=grabOnly&&hold?.next||hold
   // Reaching the next flight with E still held must not keep pulling
   // the walker backwards onto the very ledge they just left.
   const leaving=grabOnly&&edge&&e.speed>.25&&cos(e.heading-edge.heading)<-.12
   const step=!leaving&&edge||r?.step
   if(step){scramble(step);return yaw}
   if(r){
     // At high water the hive landing disappears below the surface.
     // Swim the last few strokes to it instead of grabbing the wall behind.
     if(r===niche&&e.swim&&foot.y>=r.height-.1){
       if(!grabOnly||gap(l,r)>=-.45)e.approach={r,elapsed:0}
       return yaw
     }
     if((grabOnly||e.swim)&&foot.y>=r.height-.1)return yaw
     // Even a close shaft across the stair rail needs a high catch.
     // A low grip here would wedge the shoulders against the newel.
     const acrossRail=(r.block?.column||r.block?.landing)&&abs(abs(l.x)-16)<=1.8&&
        stairHeight(room,l.x,l.z,foot.y)!==null
     const leap=acrossRail||gap(l,r)>=1.65
     const transfer=r.transfer??crest(r)-1.51
     resetMotion()
     const v=r.block||r.wall?0:clamp(side(l,r),-r.width,r.width)
     yaw=atan2(-r.dx,-r.dz)
     if(e.swim&&foot.y>=transfer){
       // At a half-drowned ledge the swimmer can put both hands on
       // the lip. Do not dive to the base of a full climbing pose.
       pull(r,r.end||point(r,-.87,v*.83),r.height)
     }else if(foot.y>=r.height-.1){
       // A boot can just miss the rim and still be in reach of the
       // coping. Set both hands on the lower course before dropping.
       if(r.dome)domeFace(r,transfer)
       pull(r,point(r,.424,v),transfer,true)
     }
     else{
       // A shaft or slab can continue down into the flooded steps.
       // Begin at the swimmer's reach, even several metres below zero.
       if(foot.y<0&&(r.block?.min<0||r.rock))r.base=foot.y-.16
       const brake=r.rail?.open
       // A diagonal vault can finish several treads uphill. Measure
       // that rise at the intended foothold, within arm's reach.
       const lift=acrossRail&&r.block.column?clamp(.6*(l.z-r.z+.424*r.dz)+.54,.845,1.54):
          leap?.845:e.swim?.52:0
       const recovery=r.recover
       const height=recovery?.level??(brake?transfer:min(transfer,max((r.base??0)+.108,foot.y+lift)))
       if(recovery){delete r.recover;r.braked=true}
       if(r.dome)domeFace(r,height)
       if(r.foundation)foundationFace(r,height)
       if(r.sculpture)statueFace(r,height)
       if(r.wall){
         r.wall.from=max(r.wall.from,min(18.5,height))
         wallFace(r,height,surfaces())
       }
       if(r.block?.column||r.block?.arch||r.block?.landing){
         if(r.block.column){
           stairGrip(room,r)
           if(terrain)columnRoute(r,terrain)
           columnFace(r,height)
         }else if(r.block.landing)arcadeFace(r,height)
         else archFace(r,height)
         yaw=atan2(-r.dx,-r.dz)
       }
       const q=point(r,.424,v)
       if(r.rock&&terrain){
          if(height<0&&abs(l.x)<3&&abs(r.x)>=2.96&&abs(r.dx)>.66){
             r.shore=(Math.sign(r.x)*2.969-r.x)/r.dx
          }
          if(space?.surfaces)roughFace(surfaces(),r,q,height,0)
          // In a cleft the normal arm's reach can put the back against
          // another slab. Keep the approach on this side of that slab.
          // A leaping foot clears the first low block on its way up.
          // The sweep below still tests every intermediate altitude.
          terrain.move(q,l,leap?height:foot.y,.04)
       }
       const coping=stairCoping(room,l,q,foot.y,height)
       const consoleStep=r.block?.deckTop&&abs(foot.y-r.block.deckTop)<.08&&abs(l.z-r.block.z)<1.31&&abs(l.x)<11.62
       const reach=hypot(l.x-q.x,l.z-q.z)
       let duration
       if(coping)duration=max(.93,reach/2.73)
       else if(consoleStep)duration=max(.53,abs(l.x-q.x)/2.08,abs(l.z-q.z)/2.17)
       else duration=max(brake?.714:r.dome?.525:leap?.485:.343,reach/(r.dome?3.81:5.4))
       catchFrom={foot:foot.clone(),target:new T.Vector3(room.x*span+q.x,height,room.z*span+q.z),heading:e.heading,leap,coping,consoleStep,duration,wet:e.swim,recovery,brake:brake||recovery?e.velocity:0}
       entering=0;e.grip=r;e.velocity=e.speed=e.swim=e.jump=fall=0
       lastHand=floorCourse(catchFrom.target.y)
     }
     if(!catchFrom&&!e.mantle?.down)e.heading=yaw+PI
   }else if(room.kind==='meeting'&&abs(l.x-9)<2.8&&abs(l.z)<2.8&&foot.y<1.1){
     const end={x:9+.48*(l.x-9),z:.48*l.z}
     e.heading=atan2(9-l.x,-l.z)
     pull(null,end,1.54)
   }else if(!grabOnly&&!e.swim&&e.velocity<=0){
     // A boot just leaving the edge can still push off. A press shortly
     // before touchdown belongs to the next stride. Never repeat on hold.
     if(fall<=.11)launch()
     else pendingJump=.14
   }
   return yaw
 }
 function launch(){
    pendingJump=fall=0
    e.velocity=5.35
    e.jump=1
 }
 function floorCourse(y){return Math.floor((y+.112)*4)}
 function constrain(l,dt){
    if(vertical(room))return
    const old=local(last,room)
    cloudWall(room,l,old,foot.y)
    upperBounds(room,old,l,foot.y)
    clearOpening(room,old,l,foot.y,dt)
    archSide(room,old,l,foot.y,dt)
    for(const r of ledges(room)){
       const u=gap(l,r),v=side(l,r)
       const edge=r.width+.46
       // The hive's shelf reaches all the way to the west wall. A
       // swimmer cannot slip behind its last inch as the tide rises.
       const rear=r===niche?2.61:1.47
       if(foot.y>=r.height-.065||abs(v)>=edge||u<=-rear||u>=.37)continue
       // Entering a room from behind the marked pier should stop at
       // the back of the stone, never flick the player out to one side.
       const d=gap(old,r),s=side(old,r)
       // Letting go mid-catch can leave the heels just inside the
       // clearance on any face. Ease out along the nearest normal.
       const front=.37-d,back=d+rear,end=edge-abs(s)
       const step=dt*2.6
       if(front<=min(end,back))Object.assign(l,point(r,min(.37,max(u,d+step)),v))
       else if(back<=end)Object.assign(l,point(r,max(-rear,min(u,d-step)),v))
       else Object.assign(l,point(r,u,Math.sign(s||1)*min(edge,max(abs(v),abs(s)+step))))
    }
    if(room.kind==='meeting'&&!visitorFlood(previousPhase)&&foot.y<1.1){
       const d=hypot(l.x-visitor.x,l.z)
       if(d<.79){l.x=visitor.x+.79*(l.x-visitor.x)/(d||1);l.z*=.79/(d||1)}
    }
 }
 function tick(dt,{yaw,forward,right,sprint,phase,collision,change,dive=false,surface=false,time=0}){
    if(phase<106.5||phase>=154)e.sweptFrom=null
    const ringsBefore=waterStep
    const advancing=phase>previousPhase&&phase-previousPhase<=dt+.001
    previousPhase=phase
    treadFloor=null
    const startY=foot.y
    e.arc=0
    e.impact=null
    e.turn*=Math.exp(-6*dt)
    // Weight arrives at the foot first, then the hips and shoulders.
    absorb+=(e.compression-absorb)*(1-Math.exp(-21*dt))
    e.compression*=Math.exp(-9*dt)
    cooldown=max(0,cooldown-dt)
    let w=localTide(phase,room,foot),l=local(foot,room)
    if(e.approach&&foot.y<niche.height-.1&&gap(l,niche)>0){
       e.approach=null
       action(Math.PI/2,true)
    }
    const m=e.mantle,a=e.grip||e.slide
    const water=space?.flood?.(phase)
    // Resistance increases rapidly once the knee goes under. Use
    // local depth above the boots, including steps and a moving bore.
    // Smooth the load so small ripples cannot pump the walking speed.
    const immersed=w.height<=-8||a||m||e.stairs||e.jump?0:
       ease((w.height+(water?.sample(foot.x,foot.z).rise||0)-foot.y-.16)/(draft-.16))
    e.wade+=(immersed-e.wade)*(dt?1-Math.exp(-11*dt):1)
    knock.update(water,foot,w.height,dt,advancing,e.swim,
        a||m||e.stairs||e.jump||e.approach||cooldown>.02)
    if(knock.hit){
       const side=knock.x*cos(e.heading)-knock.z*sin(e.heading)
       contact(time,true,side>0?-1:1,.84)
       e.impact.breaker=true
    }
    if(a?.braked){a.braked=false;contact(time,false,1,.64,'catch')}
    if(m||a||e.stairs||e.approach||e.swim)pendingJump=0
    if(e.slide){
      // Stay on the meridian and let gravity accelerate the slide.
      // The hands brake it. A fresh catch can arrest it at any time.
      const slope=cos(a.incline)
      a.rate+=dt*(14.5*slope-.53*a.rate*a.rate)
      foot.y=max(a.base,foot.y-a.rate*slope*dt)
      const joint=Math.floor((a.course-(a.offset||0)-firstLip)/courseHeight)
      domeFace(a,foot.y)
      if(a.course-(a.offset||0)<firstLip+joint*courseHeight){
         const pressure=min(1,a.rate/4.8)*(joint%5?.38:.63)
         contact(time,false,joint%2?1:-1,pressure,'scrape')
      }
      const q=point(a,.424,0)
      foot.x=room.x*span+q.x;foot.z=room.z*span+q.z
      if(foot.y===a.base){
         e.compression=min(1,a.rate*.18)
         e.slide=null;cooldown=.18
         e.steady=abs(forward)>.2?Math.sign(forward):0
         contact(time,false,leading,.48+e.compression*.62)
      }
    }else if(e.stairs){
      const flight=e.stairs
      // Step across to the first tread before taking a full stride
      // along the spiral. The two motions share a single pace.
      flight.t=min(1,flight.t+dt/flight.duration)
      const join=ease(flight.t)
      const strideRate=clamp(forward,-1,1)*flight.direction*(sprint?4.66:2.33)
      flight.rate+=(strideRate*join-flight.rate)*(1-Math.exp(-12*dt))
      // The sign of the control stays fixed. Turn on the tread only
      // once the old stride has slowed and the new one has taken hold.
      // Releasing the key on a landing preserves the last facing.
      if((flight.spiral||flight.suspended)&&abs(flight.rate)>.2)flight.facing=Math.sign(flight.rate)
      const advance=flight.rate*dt
      flight.d=flight.grand?clamp(flight.d+advance,-grandLength,0):flight.spiral?flight.d+advance:flight.suspended?clamp(flight.d+advance,-31.38,1.38):clamp(flight.d+advance,-2.22,flight.length+1.47)
      const q=flight.spiral?spiralPoint(flight.d,flight):flight.suspended?flightPoint(flight,flight.d):tread(flight)
      const next=flight.d+.49*(flight.facing??flight.direction)
      const ahead=flight.spiral?spiralPoint(next,flight):flight.suspended?flightPoint(flight,next):tread({...flight,d:next})
      const pos=new T.Vector3(room.x*span+q.x,q.y,room.z*span+q.z)
      last.copy(foot)
      foot.lerpVectors(flight.from,pos,join)
      e.heading=target(e.heading,atan2(ahead.x-q.x,ahead.z-q.z),1-Math.exp(-10*dt))
      const distance=foot.distanceTo(last)
      e.speed=dt?distance/dt:0
      e.stride+=distance*3.29
      const step=Math.floor(e.stride/PI+.5)
      if(previousStep!==step)contact(time,w.height>foot.y&&w.height>-8,step%2?-1:1,.73)
      previousStep=step
      if(flight.spiral)treadFloor=spiralFooting(local(foot,room),foot.y,e.heading,room)
      else if(flight.suspended&&!(flight.d<=-31.38&&advance<0||flight.d>=1.38&&advance>0)){
         treadFloor=flightFeet(room,local(foot,room),foot.y,e.heading)
      }
      else if(flight.suspended||flight.d<=-2.22||flight.d>=flight.length+1.47){
        // Keep the return within reach even if W (or S on a reversal)
        // is held past the last step. A fresh direction sets off again.
        e.steady=abs(forward)>.2?Math.sign(forward):0
        e.stairs=null;cooldown=.12
      }
    }else if(m){
      const rise=m.end.y-m.start.y
      const parapet=m.scramble?.rail||m.r&&crest(m.r)>m.r.height
      const duration=m.line?1.86:parapet?1.43:m.r?.rail?.open?1.107:m.scramble?m.duration:m.r?max(.932,m.start.distanceTo(m.end)/3.07):.757
      const before=m.t
      m.t=min(1,m.t+dt/duration)
      // Let the palms speak once as they take the weight, before
      // the boots land on the far side of a high scramble.
      if(m.down||m.scramble&&rise>.92&&!m.scramble.shore&&!m.stride?.plant){
         const catchAt=m.down?.61:.235
         if(before<catchAt&&m.t>=catchAt)contact(time,false,1,.43,'catch')
      }
      const t=m.t,u=m.down?1-t:t
      const start=m.advance??(m.r?.rail?.open?.533:.39)
      const finish=1-(m.settle??(m.scramble?.01:.03))
      const forwardPull=m.stride?transfer(m.stride,t):parapet?ease((u-.36)/.49):ease((u-start)/(finish-start))
      const f=m.down?1-forwardPull:forwardPull
      last.copy(foot)
      foot.lerpVectors(m.start,m.end,f)
      if(m.scramble?.bend)foot.x+=m.scramble.bend*4*f*(1-f)
      if(m.down){
         // Turn on the supporting foot before taking weight on the arms.
         // When crossing to the clear side of a bridge, step away from
         // the statue before reaching over the opposite balustrade.
         const pivot=ease(t/.264)
         e.heading=target(m.heading,atan2(m.r.dx,m.r.dz),pivot)
         if(m.r.rail&&!m.r.dx){
            const across=m.start.z-room.z*span-m.r.end.z
            if(across*m.r.dz>0)foot.z-=across*pivot*(1-f)
         }
      }
      if(m.scramble?.shore){
         const {heading}=m.scramble
         e.heading=target(m.heading,heading,ease(t/.47))
         // Make room for the knees before drawing the hips over the edge.
         const tuck=m.effort*m.scramble.tuck*ease(t/.19)*(1-forwardPull)
         foot.x-=tuck*sin(heading);foot.z-=tuck*cos(heading)
         const step=hypot(foot.x-last.x,foot.z-last.z)*(1-m.effort)
         e.speed=dt?step/dt:0;e.stride+=3.29*step
      }
      if(m.stride){
         e.heading=target(m.heading,m.scramble.heading,ease(t/.27))
         if(m.scramble.cross&&!m.scramble.next)e.heading=target(e.heading,m.scramble.look+PI,ease((t-.39)/.58))
         foot.y=m.start.y+m.stride.up
         if(!m.stride.pull&&t===1)e.stride+=PI
      }else if(parapet){
         // A hand on the coping, a foot across, then a short drop onto
         // the paving. Use this same path in reverse to catch the rail.
         const lip=(m.scramble?.rail?m.end.y+m.scramble.rail:crest(m.r))+.09
         const from=m.down?m.end.y:m.start.y,to=m.down?m.start.y:m.end.y
         foot.y=from+(lip-from)*ease(u/.57)+(to-lip)*ease((u-.69)/.31)
      }else if(m.lip!==undefined){
         // Pass the highest point first, then settle onto the foothold.
         const lift=ease(u/(m.scramble?.56:.449))
         const sink=ease((u-finish)/m.settle)
         const from=m.down?m.end.y:m.start.y,to=m.down?m.start.y:m.end.y
         foot.y=from+(m.lip-from)*lift+(to-m.lip)*sink+.112*sin(t*PI)
      }else{
         const raise=ease(u/(m.r?.rail?.open?.686:m.scramble?.57:.81))
         foot.y=m.start.y+rise*(m.down?1-raise:raise)+.112*sin(t*PI)
      }
      if(t===1){
         // A held climb must not become a sprint off a narrow summit.
         // Give control back as soon as the stick returns or changes direction.
         const perch=m.line||m.scramble?.sculpture||m.scramble?.base||m.scramble?.cross||m.r&&!m.r.rock&&!m.down||m.scramble?.shore&&!m.scramble.tread&&rise>1.55
         e.steady=perch&&forward>.2?1:0
         e.mantle=null;cooldown=m.scramble?.061:.39;fall=0;e.jump=0;previousStep=Math.floor(e.stride/PI+.5)
         if(!m.down){reachPose=0;e.compression=.47;contact(time,false,-1,.77)}
         if(m.scramble?.next)scramble(m.scramble.next)
         if(m.r?.nextRock&&!m.down)scramble(m.r.nextRock)
         recordAscent(m)
         if(m.lower){
            reachPose=0;e.compression=.38
            e.steady=abs(forward)>.2?Math.sign(forward):0
            contact(time,false,-1,.51)
         }else if(m.down){e.grip=m.r;lastHand=floorCourse(foot.y)}
         else if(m.r===niche||m.end.y===24)e.visited.add(m.r===niche?'hive':'summit')
      }
    }else if(a?.rail&&!catchFrom){
       const old=a.rail.lateral
       const post=traverseRail(a,dt,right,forward<-.15,sprint)
       if(a.dx)foot.z=room.z*span+a.z
       else foot.x=room.x*span+a.x
       if(a.rail.arch){
          a.height=archLevel(a.x)
          foot.y=a.transfer=archHang(a.x)
       }
       const distance=a.rail.lateral-old
       e.stride+=distance*3.1
       const hand=Math.floor(a.rail.lateral/.27)
       if(hand!==Math.floor(old/.27))contact(time,false,hand%2?1:-1,.23)
       if(post){e.grip=post;lastHand=floorCourse(foot.y)}
       else if(forward>.15)pull(a,a.end,a.height)
    }else if(a){
       if(catchFrom){
         entering=min(1,entering+dt/catchFrom.duration)
         const {foot:from,target:to,coping}=catchFrom
         if(coping){
            overRail(foot,from,to,coping,entering)
         }else if(catchFrom.consoleStep){
            // Step past the projecting statue before reaching for
            // the flutes. A straight leap clips the supporting shelf.
            const lastZ=foot.z
            const push=ease((entering-.41)/.59)
            foot.z=from.z+(to.z-from.z)*ease(entering/.61)
            foot.x=from.x+(to.x-from.x)*push
            foot.y=from.y+(to.y-from.y)*push+.132*sin(PI*push)
            const step=abs(foot.z-lastZ)
            e.speed=dt?step/dt:0
            e.stride+=step*3.29
         }else if(catchFrom.brake){
            // Swing in under the hands. Preserve downward speed at
            // the catch, then let bent elbows take the weight.
            const u=entering
            foot.lerpVectors(from,to,ease(u))
            foot.y+=catchFrom.brake*catchFrom.duration*u*(1-u)**8
         }else{
            foot.lerpVectors(from,to,ease(entering))
            foot.y+=(catchFrom.leap?.388:.108)*sin(PI*entering)
         }
         if(terrain){
            // The contact point can shift as a column tapers. Follow
            // the free side of a slab until the feet clear its edge.
            const q=local(foot,room)
            terrain.reach(q,l,min(foot.y,to.y),dt*8.15,a.rock&&a.end)
            if(foot.y<-.095)lowerBounds(room,l,q,foot.y)
            foot.x=q.x+room.x*span;foot.z=q.z+room.z*span
         }
         const turn=catchFrom.brake?.68:a.dome?(catchFrom.wet?.66:.429):1
         const pivot=catchFrom.consoleStep?ease((entering-.28)/.61):ease(entering/turn)
         e.heading=target(catchFrom.heading,atan2(a.dx,a.dz),pivot)
         if(entering>=1){
            if(!catchFrom.recovery)contact(time,false,1,catchFrom.brake?.85:catchFrom.leap?.92:.44,'catch')
            catchFrom=null
         }
       }else{
       const gain=1-Math.exp(-dt*11.4)
       const drums=a.block?.courses&&foot.y>1.9&&foot.y<12.25
       const rest=(a.ladder||drums||a.sculpture||a.wall||a===north||a===niche)&&abs(forward)<.05
       if(!rest){
          restHeight=null
          climbing+=(forward*(sprint?2.34:1.48)-climbing)*gain
       }
       shimmy+=(right*1.12-shimmy)*gain
       // Slow the vertical component as the route curls round the capital.
       const corner=a.block?.column&&a.height===24?ease((foot.y-12.63)/1.14)*ease((15.37-foot.y)/1.14):0
       let delta=climbing*dt*(1-.231*cos(4*PI*foot.y))*(1-.38*corner)
       if(rest){
          // Let momentum finish a reach, then take the weight on the lip.
          // A critically damped spring gives the same hold at any frame rate.
          const k=15,decay=Math.exp(-k*dt)
          // Both a matched and a staggered hand position are stable.
          // Keep the final adjustment within one short reach on release.
          const start=courseTop(0)+.005
          restHeight??=clamp(start+.25*Math.round(4*(foot.y+climbing*.012-start)),(a.base??0)+.012,crest(a)-1.515)
          const error=foot.y-restHeight,drift=climbing+k*error
          delta=(error+drift*dt)*decay-error
          climbing=(climbing-k*dt*drift)*decay
       }else if(drums){
          // Load the foot at the lip, push off, then slow into the next hold.
          const weight=ease((foot.y-3.35)/1.2)*ease((12.25-foot.y)/.95)
          const push=climbing*dt*(.94-.25*cos(4*PI*(foot.y-courseTop(0))))
          delta+=(push-delta)*weight
       }
       if(a.wall){
          const {start,exit,from}=a.wall,t=clamp((foot.y-from)/(19.9-from),0,1)
          delta/=hypot(1,6*t*(1-t)*(exit-start)/(19.9-from))
       }
       const sideStep=shimmy*dt
       // The route narrows at the capital and the newel. Bring a lateral
       // traverse back to the face before turning onto the round shaft.
       let width=a.width
       if(a.block?.column&&a.height===24){
          const end=abs(a.block.z)===18&&Math.sign(a.block.z)===a.exit
          const middle=ease((foot.y-14.9)/1.09)*ease((21.81-foot.y)/1.29)
          width=ease((foot.y-12.6)/1.83)*((end?.095:.19)+(end?.025:.12)*middle)
       }
       let v=clamp(side(l,a)+sideStep,-width,width)
       if(a.block?.column&&foot.y<12.6){
          // Travel round the shaft instead of sliding off its tangent.
          const extent=.77*ease((12.6-foot.y)/1.22)
          a.around=clamp((a.around??0)+sideStep,-extent,extent)
          v=0
       }else a.around=0
       if(a.block?.column||a.block?.arch||a.block?.landing){
         if(a.block.column)columnFace(a,foot.y)
         else if(a.block.landing)arcadeFace(a,foot.y)
         else archFace(a,foot.y)
         // Count the sideways travel around the square foot and from
         // a short pier into the flutes of the tall one.
         if(a.block.deckTop||a.block.landing||a.block.column&&foot.y<1.78){
            const next={...a}
            if(a.block.column)columnFace(next,foot.y+.02)
            else arcadeFace(next,foot.y+.02)
            const x=next.x-a.x-.424*(next.dx-a.dx)
            const z=next.z-a.z-.424*(next.dz-a.dz)
            delta/=hypot(1,hypot(x,z)*.72/.02)
         }
         e.heading=atan2(a.dx,a.dz)
       }
       if(a.sculpture){
          const oldX=a.x,oldZ=a.z
          statueFace(a,foot.y)
          const distance=hypot(a.x-oldX,a.z-oldZ)
          delta*=dt?clamp(1-.13*distance/dt,.52,.88):0
       }
       if(a.foundation){
          foundationFace(a,foot.y)
          e.heading=atan2(a.dx,a.dz)
          delta/=1+abs(a.foundation.arc)*.28
       }
       if(a.wall)wallFace(a,foot.y,surfaces(),v)
       if(a.dome){
          if(a.offset)a.offset*=Math.exp(-dt*1.52)
          domeFace(a,foot.y)
          delta*=cos(a.incline)
       }
       const q=point(a,.424+.021*cos(4*PI*foot.y),v)
       if(a.sculpture&&delta<0){
          const f=ease((a.base+.59-foot.y)/.54)
          q.x+=(a.sculpture.p.x-q.x)*f
          q.z+=(a.sculpture.p.z-q.z)*f
       }
       if(a.rock&&space?.surfaces)roughFace(surfaces(),a,q,foot.y,dt)
       if(terrain&&(a.block||a.rock)){
         // Wait for the feet to clear any stone wedged against this pier
         // before moving around it. Do not snap to the far side of a slab.
         terrain.reach(q,l,foot.y,dt*(a.block?.arch?2.14:4.5),a.rock&&a.end)
         if(foot.y<-.095)lowerBounds(room,l,q,foot.y)
       }
       foot.x=q.x+room.x*span;foot.z=q.z+room.z*span
       foot.y+=delta;e.stride+=delta*6.283+sideStep*3.1
       e.speed=0;e.swim=0
       let hand=floorCourse(a.course??foot.y)
       if(hand!==lastHand){contact(time,false,(hand%2?1:-1)*(delta<0?-1:1),.26);lastHand=hand}
       if(delta>0&&foot.y>=(a.transfer??crest(a)-1.51)){
         const end=a.end||point(a,-.87,v*.83)
         pull(a,end,a.height)
       }
       else{
          const lower=terrain?.height(q.x,q.z)??-Infinity
          // The same shaft can be reached from the aisle floor or
          // from its gallery. Only the inside face has stone below it.
          const deck=a.block?.deckTop&&delta<0?deckFloor(decks,q.x,foot.y-delta,q.z):-Infinity
          const base=max(a.base??0,deck,delta<0&&lower<foot.y+.36?lower:-Infinity)
          if(foot.y<=base){
             e.grip=null;foot.y=base;cooldown=.15;resetMotion()
             if((a.ladder||a.sculpture||a.block?.landing||a.dome||base===deck)&&forward<-.2)e.steady=-1
          }
       }
       }
    }else{
       last.copy(foot)
       if(trail.length&&trail.at(-1).end.distanceTo(foot)>.55)trail.length=0
       if(forward*e.steady<.2||abs(right)>.25)e.steady=0
       if(e.approach){
          const towards=e.approach,r=towards.r
          const x=r.x+.87*r.dx-l.x,z=r.z+.87*r.dz-l.z
          towards.elapsed+=dt
          if(forward<-.18||abs(right)>.3||towards.elapsed>3.5){
             e.approach=null;towards.cancelled=true
          }else if(hypot(x,z)<.32){
             e.visited.add('hive');e.approach=null;towards.arrived=true
             e.steady=forward>.2?1:0;cooldown=.18;resetMotion()
          }else{
             yaw=atan2(-x,-z);right=0;forward=min(1,hypot(x,z)*1.38)
          }
       }
       if(e.steady)forward=0
       const mag=hypot(right,forward)
       // Shift controls the stroke directly. Drifting with a current or
       // sprinting off a pier must never start a crawl on its own.
       const fast=e.swim&&sprint&&mag>.05?1:0
       e.freestyle=clamp(e.freestyle+clamp(fast-e.freestyle,-3.1*dt,3.1*dt),0,1)
       const surgeKick=.185*cos(e.stride-4.75)+.095*cos(2*e.stride-2.81)
       const cycle=sprint?1+.089*sin(e.stride*2):1+surgeKick
       // Drag is quadratic in speed. Sprinting into waist-deep
       // water costs a larger share of momentum than walking in.
       const landSpeed=(sprint?6.35:2.84)/Math.sqrt(1+(sprint?9.1:3.02)*e.wade)
       const scale=(1-.79*knock.stagger)*(e.swim?(sprint?2.56:1.74)*cycle:landSpeed)/max(1,mag)
       let dx=(cos(yaw)*right-sin(yaw)*forward)*scale,dz=(-sin(yaw)*right-cos(yaw)*forward)*scale
       let curve=0
       if(mag&&decks.length&&!e.jump&&!e.swim){
          const along=deckBalance(decks,l,foot.y,dx,dz)
          if(along){dx=along.dx;dz=along.dz;curve=along.arc}
       }
       if(!vertical(room)&&!e.jump&&foot.y>=23.93){
          const stride=archStride(room,l,foot.y,dx,dz)
          if(stride){dx=stride.dx;dz=stride.dz}
       }
       // Short push-off, harder braking, only slight steering while airborne.
       const k=1-Math.exp(-dt*(fall>.066?2.04:e.swim?3.56:mag?8.7:13.2))
       vx+=(dx-vx)*k;vz+=(dz-vz)*k
       if(cooldown||!dt)resetMotion()
       if(mag>.01&&!cooldown){
          const prev=e.heading
          e.heading=target(prev,atan2(dx,dz),1-Math.exp(-(e.swim?5.1:10.52)*dt))
          e.turn+=clamp((e.heading-prev)*1.49,-.086,.086)
          e.turn=clamp(e.turn,-.25,.25)
       }
       // The surge carries a swimmer, including one treading water.
       // Resolve that drift against stone just like a deliberate stroke.
       const incoming=e.swim&&arrivalFront(room,phase)
       const flow=e.swim&&space?.flood?.(phase)
       const drift=incoming&&(flow||incoming[3])?current(incoming,foot,w.height,flow):null
       const pull=advancing&&!e.jump&&!w.sea&&floodPull(room,phase,foot,
          w.height+(water?.sample(foot.x,foot.z).rise||0)-foot.y)
       const washX=(drift?.x||0)+knock.sweep*knock.x+(pull?.x||0)
       const channel=e.swim&&w.currentZ?w.currentZ*ease((foot.y+13)/5):0
       const washZ=(drift?.z||0)+knock.sweep*knock.z+channel+(pull?.z||0)
       const ux=vx+washX,uz=vz+washZ
       foot.x+=ux*dt;foot.z+=uz*dt
       if(decks.length){
          const p=local(foot,room)
          deckPassage(decks,p,l,foot.y,e.swim?w.height+incoming[3]*1.19-draft:-Infinity,dt)
          foot.x=p.x+room.x*span
          foot.z=p.z+room.z*span
       }
       if((e.swim||w.height>.1)&&abs(abs(foot.x-room.x*span)-16)<2.52){
          const p=local(foot,room)
          if(e.swim)stairPassage(room,p,foot.y,w.height+incoming[3]*1.19-draft,l,dt)
          const front=arrivalFront(room,phase+.24)
          const wash=frontAt(front,foot.x,foot.z,w.height)
          stairWash(room,p,l,foot.y,w.height+wash.clearance,dt)
          foot.x=p.x+room.x*span
          foot.z=p.z+room.z*span
       }
       if((foot.x!==last.x||foot.z!==last.z||(e.swim||e.jump)&&foot.y>11.72)&&collision){
          // Clip the approach to the rail before sliding around a
          // column. Otherwise each radial correction can be pushed
          // back through the shaft by the straight railing.
          if(!vertical(room)&&foot.y>=23.65){
             const next=local(foot,room)
             upperBounds(room,l,next,foot.y)
             foot.x=next.x+room.x*span
             foot.z=next.z+room.z*span
          }
          collision(foot,last,e.swim||e.jump?dt:0)
       }
       const nx=Math.round(foot.x/span),nz=Math.round(foot.z/span)
       if(e.swim&&e.sweptFrom&&sweptOut(room,phase,foot,last,pull))e.outside=true
       if(nx!==room.x||nz!==room.z){
          // Remember the actual first crossing. A walk, chart seek or
          // visit to an atlas view must never create a return bearing.
          if(phase>=106.5&&pull&&e.swim&&(foot.x-last.x)*pull.x+(foot.z-last.z)*pull.z>0)
             e.sweptFrom??=room
          const next=at(foot.x,foot.z,court(nx,nz)?(vertical(room)?room.storey:Math.floor((foot.y+.15)/storeyHeight)):0)
          change(next);enter(next)
       }
       l=local(foot,room);constrain(l,dt)
       const pit=well(room)
       if(pit)wellPassage(pit,local(last,room),l,foot.y,e.swim,e.jump,dt)
       let blocked=false,stepY=-Infinity
       const maxRise=dt*5.6
       let ceiling=Infinity
       if(vertical(room)){
          const relief=space?.relief?.(l,foot.y,max(.24,-e.velocity*dt+.02))
          ceiling=min(stone(room,l.x,l.z,foot.y).ceiling,relief?.ceiling??Infinity)-1.91
          stepY=relief?.floor??-Infinity
       }
       if(terrain){
          const old=local(last,room)
          stepY=archPassage(broken,old,l,foot.y,maxRise)
          terrain.move(l,old,foot.y,e.jump?max(0,(e.velocity-7.25*dt)*dt):.34)
          // Before transferring weight onto a high step, lift the
          // leading foot. Keep sliding along the edge in the meantime.
          const underside=terrain.ceiling(l.x,l.z)
          if(underside>max(0,foot.y)+1.912)ceiling=underside-1.924
          const nextY=terrain.height(l.x,l.z,foot.y)
          if(!e.jump&&nextY>foot.y+maxRise&&nextY<=foot.y+.341){
             stepY=foot.y+maxRise
             terrain.move(l,old,foot.y,maxRise)
          }else blocked=hypot(l.x-old.x,l.z-old.z)<.58*dt*scale
       }
       const bank=foot.y<-.095&&lowerBounds(room,local(last,room),l,foot.y)
       foot.x=l.x+room.x*span;foot.z=l.z+room.z*span
       if(curve){
          const old=local(last,room)
          e.arc=curve*atan2(l.x*old.z-l.z*old.x,l.x*old.x+l.z*old.z)
       }
       w=localTide(phase,room,foot)
       const deckY=deckFloor(decks,l.x,foot.y,l.z)
       floor=max(stepY,stoneFloor(blocks,l,foot.y,surfaces),deckY,pavement(room,l.x,l.z,foot.y),terrain?.height(l.x,l.z,foot.y)??-Infinity)
       if(dt&&floor>=14&&floor>foot.y)floor=min(floor,foot.y+maxRise)
       if(vertical(room)&&dt&&!e.jump&&abs(floor-foot.y)<.31)floor=clamp(floor,foot.y-maxRise,foot.y+maxRise)
       if(pit&&dt&&floor<=0&&floor>foot.y-.26&&hypot(l.x,l.z)<pit.r+.5){
          floor=clamp(floor,foot.y-maxRise,foot.y+maxRise)
       }
       if(terrain&&!e.jump&&!e.swim&&floor>foot.y-.26)floor=max(floor,foot.y-maxRise)
       const basin=space?.flood?.(phase)
       const surge=w.sea?{lift:0,rise:0}:pressure(basin,arrivalFront(room,phase),foot,w.height)
       const level=w.height<=-8?-Infinity:w.height+surge.lift
       const swimLine=level-draft
       const swimming=swimLine>floor
       // Only a swimmer follows a receding crest. A drop through an
       // opening must still fall all the way to the water before floating.
       const deep=vertical(room)&&e.swim
       // Below the breakers a level stroke holds depth. Treading
       // restores buoyancy after the first stroke, or Z leads upwards
       // immediately. Stay still at a deep start to look about.
       const stroke=Math.hypot(forward,right)>.06
       if(dive||surface||stroke||!deep)e.waitingDive=false
       const glide=deep&&stroke&&!surface&&!dive&&swimLine-startY>4
       const afloat=e.waitingDive||glide?startY:deep&&dive?min(swimLine,startY-dt*(sprint?5.4:2.68)):
          deep&&swimLine>startY+1?min(swimLine,startY+dt*3.64):
          swimming&&(e.swim||swimLine>startY)?buoyancy(startY,swimLine,dt):swimLine
       // The tide can fill an opening. Keep a swimmer on the lower
       // side until the shoulders have emerged from beneath the slab.
       const support=max(floor,min(ceiling,afloat))
       // The quarter-metre allowance for walking down a single riser
       // would snap the boots to the steepening roof on every frame.
       const roof=decks[0]?.dome&&decks[0]
       const slope=roof&&foot.y>roof.top&&foot.y<=roof.peak+.11
       const stepDown=slope?dt*3.08:.25
       foot.y+=(e.velocity-7.25*dt)*dt
       e.velocity-=14.5*dt
       if(foot.y>ceiling&&e.velocity>0){
          foot.y=ceiling
          e.velocity=0
       }
       if(e.swim&&swimming||foot.y<support||e.velocity<=0&&foot.y-support<=(fall===0?stepDown:.001)){
         if(fall>.09){
           e.compression=min(1,-e.velocity*.13)
           contact(time,level>floor+.012,leading,.65+e.compression)
           // A sprint can carry the boots clean over the convex
           // shell. Take the weight on the narrow walk just as at
           // the end of a slide. Keep a deliberate second jump.
           if(roof&&floor===roof.top&&deckY===floor&&!swimming&&e.velocity< -7.5&&!pendingJump){
              resetMotion();cooldown=.218
              e.steady=abs(forward)>.2?Math.sign(forward):0
           }
           if(floor===palm&&aboveLake(room)){
              e.impact.palms=true
              resetMotion();cooldown=.24
              e.steady=abs(forward)>.2?Math.sign(forward):0
           }
           const power=entry(-e.velocity,level-floor)
           if(power){
              e.impact.plunge=power
              splash.hit(time,foot,w.height+surge.rise+(basin?0:boreHeight(foot.x,foot.z,phase,w.surge)),vx,vz,power)
           }
         }
         foot.y=support;e.velocity=0;fall=0
         if(pendingJump>0&&!swimming&&dt>0)launch()
       }else fall+=dt
       pendingJump=max(0,pendingJump-dt)
       e.swim=+(swimming&&foot.y<=support+.01)
       e.jump=+(e.velocity>0||fall>.066)
       if(e.jump){
         // Lead with whichever knee was already coming forward. While
         // tucked, set up that same heel to land at the start of stance.
         if(!airPose)leading=sin(e.stride+.34)>=0?-1:1
         const clearance=max(0,foot.y-support)
         const remaining=(e.velocity+Math.sqrt(e.velocity**2+29*clearance))/14.5
         airPose=min(ease(fall/.217),ease(remaining/.237))
         if(airPose===1){
            const angle=leading<0?PI/2:3*PI/2
            e.stride=target(e.stride,angle+.016,1)
         }
       }
       // A missed step onto the shell becomes a slide. Keep a jump
       // clear until the soles actually touch. Let the body turn
       // towards the stone before the hands take the weight.
       if(roof&&foot.y===deckY&&deckY>roof.top+.43&&deckY<roof.peak-.16&&!e.jump&&!e.swim){
          const r=domeGrip(roof,l,foot.y)
          if(r){
             const fallSpeed=dt?max(0,startY-foot.y)/dt:0
             r.rate=min(5.48,hypot(vx,vz,fallSpeed))
             r.brace=r.course
             r.swing={from:e.heading,gap:gap(l,r)-.424,t:0}
             e.slide=r;resetMotion()
          }
       }
       const travelled=hypot(foot.x-last.x,foot.z-last.z)
       const through=e.swim?min(hypot(vx,vz)*dt,hypot(foot.x-last.x-washX*dt,foot.z-last.z-washZ*dt)):travelled
       e.speed+=((dt?through/dt:0)-e.speed)*(1-Math.exp(-dt*12))
       const run=clamp((e.speed-3)/3.6,0,1)
       if(!e.jump&&!e.swim&&!fall)treadFloor=vertical(room)?(nave(room.x,room.z)&&!grandBay(room)?flightFeet(room,l,foot.y,e.heading):spiralFooting(l,foot.y,e.heading,room)):footing(room,l,foot.y,e.heading)
       if(!e.jump)e.stride+=e.swim?dt*(2.14+1.02*e.speed+.55*e.speed*ease(e.freestyle)+(1.79+.21*sin(time*1.24))*(1-ease(e.speed/1.58))):travelled*gaitRate(run,e.wade)/(treadFloor?.span??1)
       // The crawl enters at 11% of the cycle. In breaststroke the
       // pressure peaks later, first on the palms and then on the boots.
       const beat=e.speed<.52?.5:-.43+.21*ease(e.freestyle)
       const step=Math.floor(e.stride/PI+(e.swim?beat:.5))
       if((e.swim?step>previousStep:step!==previousStep)&&!e.impact&&!e.jump&&!fall&&!cooldown){
         if(e.swim&&e.speed<.52){
            // Quiet ripples on both hands at the turn of the scull.
            const wide=step%2!==0
            for(const s of [-1,1]){
               const across=s*(wide?.62:.31),ahead=wide?.25:.48
               ripple(time,s,across,ahead,.117)
            }
            e.impact={water:true,s:wide?-1:1,force:.087,swimming:true}
         }else if(e.swim&&e.freestyle<.5){
            // The two hands part together. The second contact is the
            // kick following the pull, rather than another arm entering.
            const kick=step%2!==0
            const reach=kick?-.51:.69,apart=kick?.27:.34
            const power=(kick?.59:.44)*min(1,e.speed/1.6)
            for(const s of [-1,1]){
               ripple(time,s,s*apart,reach,power,kick)
            }
            e.impact={water:true,s:0,force:power,swimming:true}
         }else contact(time,level>floor+.014,(step%2?-1:1)*(e.swim?-1:1),e.swim?.27+e.speed*.31:.69+.51*run)
       }
       previousStep=step
       if(bank&&foot.y> -1.55&&mag>.01&&!e.jump&&!cooldown){
          const edge=lowerExit(room,l,foot.y,blocks,terrain)
          if(edge&&vx*sin(edge.heading)+vz*cos(edge.heading)>.15)scramble(edge)
       }
       // Start an automatic vault from the resolved foothold. The proposed
       // movement earlier in this frame may have been inside the next step.
       if(blocked&&sprint&&mag>.05&&!cooldown&&!e.jump&&!e.mantle){
          const ledge=terrain.ledge(l,foot.y,e.heading)
          if(ledge)scramble(ledge)
       }
    }
    // A quick catch on the dome can become a pull-up before the
    // boots finish swinging under the hands. Carry the same offset
    // and turn through that last fraction of the swing.
    const pivot=a||m?.r
    if(pivot?.swing){
       const swing=pivot.swing
       swing.t=min(1,swing.t+dt/.54)
       const weight=1-ease(swing.t)
       const drift=swing.gap*weight*ease((foot.y-pivot.base)/1.31)
       foot.x-=pivot.dx*drift;foot.z-=pivot.dz*drift
       e.heading=target(swing.from,atan2(pivot.dx,pivot.dz),ease(swing.t))
       if(!weight)delete pivot.swing
    }
    // Sample the final location too. A rising tide can overtake a slow
    // pull-up or a descent, even halfway along a spiral stair. A climber
    // braced against stone can ride out a brief crest and keep climbing.
    if(m||a||e.stairs)w=localTide(phase,room,foot)
    const front=arrivalFront(room,phase)
    const field=space?.flood?.(phase)
    // Transfer the hand, heel and landing impulses to the same
    // surface grid that carries the next swimmer and reaches the
    // stone. The short shader ripples add detail below grid scale.
    if(advancing&&field?.ready&&e.impact?.water){
       const plunge=e.impact.plunge
       if(plunge)field.disturb(foot.x,foot.z,.62*plunge,.08*vx,.08*vz)
       else for(let j=ringsBefore;j<waterStep;j++){
          const ring=uniforms.ripples.value[j%5]
          const push=e.swim?-.58:0
          field.disturb(ring.x,ring.y,ring.w*(e.swim?.116:.067),push*sin(e.heading),push*cos(e.heading))
       }
    }
    const wash=pressure(field,front,foot,w.height)
    if((a||m||e.stairs)&&w.height> -8){
       const afloat=w.height+wash.lift-draft
       const braced=e.grip&&forward>.1||e.mantle&&!e.mantle.down&&e.mantle.end.y>afloat
       if(braced&&foot.y>w.height-draft-.48){
          if(e.grip&&!catchFrom&&foot.y<w.height-draft)foot.y=min(w.height-draft,foot.y+2.25*dt)
       }else if(foot.y<afloat-.015){
          foot.y=max(foot.y,buoyancy(startY,afloat,dt))
          const onSpiral=e.stairs?.spiral
          e.mantle=e.grip=e.slide=e.stairs=catchFrom=null
          resetMotion();e.steady=onSpiral?Math.sign(forward):0;e.velocity=e.speed=fall=e.jump=0
          e.swim=1;cooldown=.083
          if(m?.r===niche&&!m.down)e.approach={r:niche,elapsed:0}
          contact(time,true,1,.73)
       }
    }
    if(vertical(room)&&!e.grip&&!e.mantle){
       const n=storeyAt(room,foot)
       if(n!==room.storey){
          const next=neighbour(room,n)
          change(next);enter(next)
          w=localTide(phase,room,foot)
       }
    }
    // Keep the boom independent of the reach of the hands. The acceleration
    // into a jump should not make the lens pump in and out.
    if(!stepped)wetPose=+e.swim
    const pullOver=e.mantle?(e.mantle.down?1-e.mantle.t:e.mantle.t):0
    // Keep the two boots and the next foothold in the same frame
    // across a succession of short bounds. After landing, give the
    // next step a chance to start before resuming the shoulder view.
    showLanding=m?.stride&&!m.stride.pull ? .17 : max(0,showLanding-dt)
    const wide=showLanding?1:e.grip||e.slide||e.mantle?(1-ease((pullOver-.34)/.52))*(e.mantle?.effort??1):0
    if(e.grip?.rail?.open)edgeRail=e.grip
    if(m?.r?.rail?.open)edgeRail=m.r
    edgeView=clamp(edgeView+(e.grip?.rail?.open||m?.r?.rail?.open?dt*4:-dt*3),0,1)
    framing+=(wide-framing)*(1-Math.exp(-dt*5.55))
    const here=local(foot,room)
    if(!e.jump&&!e.mantle&&!e.grip&&foot.y>=14.98&&foot.y<17&&hiveLanding(room,here.x,here.z)){
       e.visited.add('hive')
       // An ebb can put the feet on the landing before the last stroke.
       // A crest can float them over it before a pull-up is finished.
       if(e.approach&&!e.swim||m?.r===niche&&!m.down){
          if(e.approach)e.approach.arrived=true
          e.approach=null;e.steady=forward>.2?1:0;cooldown=.18;resetMotion()
       }
    }
    const treadY=stairHeight(room,here.x,here.z,foot.y)
    const flight=treadY!==null&&abs(foot.y-treadY)<.35&&!e.swim&&!e.grip&&!e.mantle
    const cross=vertical(room)?0:archFloor(room,here.x,here.z,foot.y)
    const along=cross>0&&abs(cross-foot.y)<.15&&abs(here.x)<10
    watchSteps+=((treadFloor?1:0)-watchSteps)*(1-Math.exp(-5*dt))
    grade+=((along?here.x/11.96:0)-grade)*(1-Math.exp(-4.8*dt))
    onFlight+=((flight?1:0)-onFlight)*(1-Math.exp(-dt*3.5))
    if(!e.jump){airPose=0;released=null}
    // Look into a long fall early enough to see the landing, then
    // ease back to the chosen pitch after taking the weight.
    const drop=e.jump?ease((-e.velocity-1.42)/4.85)*ease((foot.y-floor-.78)/2):0
    downward+=clamp((drop-downward)*(1-Math.exp(-dt*8.4)),-1.87*dt,3.04*dt)
    pace+=(e.speed-pace)*(1-Math.exp(-dt*6.7))
    e.treading=!!e.swim&&e.speed<.52
    if(e.swim){
       balance.clearance=max(0,foot.y-floor)
       const wave=swell(front,foot,e.heading,phase,w,field)
       const blend=!stepped||!dt?1:1-Math.exp(-21*dt)
       balance.pitch+=(wave.pitch-balance.pitch)*blend
       balance.roll+=(wave.roll-balance.roll)*blend
       // The ribs meet a steep face before the hips. The broader pressure
       // wave already lifts the body, so keep the trailing half in the
       // water until the visible crest reaches it.
       const pressure=max(0,wash.lift-wash.rise)
       const desired=vertical(room)&&foot.y<w.height-draft-.68?0:wave.height-foot.y-draft-(.33*balance.pitch+.175*max(0,wave.pitch)+.35*pressure)*ease(pace/1.74)
       const lift=clamp(desired,-.61,.52)
       const limit=dt?dt*3.85:1
       balance.lift+=clamp((lift-balance.lift)*blend,-limit,limit)
    }else{
       const decay=Math.exp(-7*dt)
       balance.pitch*=decay;balance.roll*=decay;balance.lift*=decay
    }
    stepped=true
    wetPose+=((e.swim?1:0)-wetPose)*(1-Math.exp(-dt*(roofHold?(e.swim?4.1:5.87):7.4)))
    const hold=e.grip||e.slide||e.mantle?.r
    const reach=catchFrom?.consoleStep?ease((entering-.36)/.48):
       hold?.swing?ease(hold.swing.t):hold||e.mantle?(e.mantle?.effort??1):0
    reachPose+=clamp(reach-reachPose,-dt/(roofHold?.355:.233),dt/.29)
    if(wetPose<.0001)wetPose=0
    if(reachPose<.0001)reachPose=0
    if(hold?.dome)roofHold=hold
    else if(!reachPose||hold)roofHold=null
    // On letting go or being swept away, unwind over the next third
    // of a second. The torso still has its old pitch at the release.
    const t=e.mantle?.down?1-e.mantle.t:e.mantle?.t??0
    const lean=(hold?.slope||0)*ease(reachPose)*(1-wetPose)*(1-ease((t-.186)/.667))
    inclination+=clamp(lean-inclination,-3.48*dt,3.48*dt)
    return w.sea||w
 }
 function pose(t,cam,yaw,pitch,clip,phase,portrait=false,undertow=0){
    const m=e.mantle,climb=!!e.grip||!!e.slide||!!m
    const p=player.root
    p.position.copy(foot)
    const afloat=e.swim&&!climb
    const wet=!stepped?+afloat:wetPose
    const progress=m?(m.down?1-m.t:m.t):0
    const step=m?.stride
    const spring=step?.air??(catchFrom?.leap||catchFrom?.coping?sin(PI*entering):0)
    const wall=e.grip||e.slide||m?.r||roofHold
    const course=wall?.brace??wall?.course
    const stand=wall?.dome?ease((progress-.186)/.667):ease((progress-.46)/.42)
    const grip=(!stepped?+climb:ease(reachPose))*(1-wet)*(1-stand)*(1-.62*spring)
    p.rotation.set(inclination,e.heading,0,'YXZ')
    const distance=wall?.height?gap(local(foot,room),wall):step?m.scramble.lip-step.travel*step.at:m?.scramble?.lip??.424
    const wave=balance.lift
    p.position.y+=wet*wave-(afloat?splash.dip(t,foot.y-floor):0)
    p.position.y+=wet*(.031*sin(4.26*t)+.019*cos(t*2.89+foot.x*.54))
    const l=local(foot,room)
    // A low view from the outside shoulder leaves space for the hive,
    // the woman's profile and the bees. Shift back when looking away.
    const study=room.kind==='tides'?ease(1-abs(foot.y-15))*ease(1-hypot(l.x+20.6,l.z-8.87)/1.84)*
       ease((cos(yaw-niche.outlook.yaw)-.38)/.56)*ease((pitch+.19)/.64)*(1-grip):0
    transition.begin(t,wall||m)
    // The dome and curved rail already supply their exact parametric
    // points. Other surfaces can have steps, fillets and broken edges.
    const sample=grip>.01&&!wall?.dome&&!wall?.rail?.palm
    const plant=contacts.begin(sample?surfaces():null,wall||m,t,l,p.position.y,e.heading,catchFrom?.recovery,entering)
    const perch=!climb&&!wet&&returnGrip()?.grip.block
    const stance=perch&&carvingFeet(surfaces(),perch,l,foot.y,e.heading)
    const ground=stance||(!climb&&treadFloor)
    player.pose({
       time:t,study,plant,speed:e.speed,stride:e.stride,turn:e.turn||0,land:absorb,
       knock:climb?null:knock,heading:e.heading,wade:climb?0:e.wade,
       climb:grip,swim:wet,jump:climb?spring:!stepped?+e.jump:airPose,leading,velocity:step?.velocity??e.velocity,
       stepUp:step?.plant?step:null,
       ground:ground||(terrain&&(!climb||step&&!step.pull)?{...l,sole:terrain.sole,y:foot.y,dx:sin(e.heading),dz:cos(e.heading)}:null),
       reach:m?sin(PI*m.t)*(wall?.dome?.3:wall?.rail?.open?ease((m.t-.14)/.35):m.effort??1):0,wallY:course??foot.y,
       course:course??(m?.down?m.end.y:m?.start.y),curve:wall?.curve,rail:wall?.rail,corbel:wall?.wall,dome:wall?.dome,
       top:wall?.dome?course+2.03:wall?crest(wall):m?.scramble?m.scramble.height+(m.scramble.rail||0):24,
       lateral:wall?.rail?.lateral??(wall?.around||0)+(wall?.height?side(l,wall):0),
       mantle:wall?.dome?progress*.29:progress,gap:wall?.dome?.397:clamp(distance,.18,.67),waterline:draft,swell:balance,freestyle:ease(e.freestyle),swimPace:!stepped?e.speed:pace
    })
    transition.apply()
    uniforms.walker.value.set(foot.x,foot.y,foot.z,e.speed)
    if(undertow){
       // Roll about the chest as the current takes the legs out.
       const twist=ease(undertow/1.78)
       p.translateY(1.11)
       p.rotation.x+=1.54*twist
       p.rotation.z+=1.18*twist
       p.translateY(-1.11)
       splash.hide()
       line?.hide()
       return
    }
    const compact=cam.aspect<1
    const wide=!stepped?grip:framing*(1-wet)
    // Let the trailing heel enter the picture as the stride opens.
    // Ease with physical speed so tapping Shift cannot pump the lens.
    const running=ease((pace-3.05)/3.21)*(1-wide)*(1-wet)
    let boom=1.674+.083*min(!stepped?e.speed:pace,7)+1.23*wide+.404*wet+.336*running
    // The upper walk closes over the lens before the hands are on
    // the lip. Draw in through the last courses to fit the width of
    // the opening. Leave room to orbit while resting on the wall.
    if(wall?.wall){
       const tuck=ease((foot.y-18.89)/2.25)*ease((24.04-foot.y)/1.14)
       const along=abs(wall.dx*sin(yaw)+wall.dz*cos(yaw))
       const opening=wall.dx?2.193:1.97-.315*ease((along-.41)/.45)
       boom-=max(0,boom-opening)*tuck
    }
    // Looking down deliberately on the stairs brings the leading
    // shoe into view, with room to see the next tread.
    const inspect=watchSteps*ease((-.21-pitch)/.38)*(1-wide)
    boom+=inspect*.85
    let offset=(compact?min(.23,.5*cam.aspect):.536)*(1-.54*wet-.31*wide)
    // Come round the free side of the shaft during the leap from
    // the rail. Keep that shoulder until the first few treads pass.
    const turnIn=m?.scramble?.bend&&!m.scramble.next
    if(turnIn||!vertical(room)&&foot.y>22.8&&abs(l.z)<10&&openArches(room)){
       const sx=Math.sign(l.x),sz=Math.sign(l.z)
       const approach=turnIn?ease((m.t-.024)/.32):0
       const footfall=ease((1.16-abs(foot.y-archLevel(l.x)))/.94)*ease((1.9-abs(abs(l.z)-6))/.93)
       const ledge=footfall*ease((abs(l.x)-6.34)/2.1)*ease((11.51-abs(l.x))/1.25)
       const weight=ease((sin(yaw)*sx-.4)/.54)*max(approach,ledge)
       offset+=(-sx*sz*offset-offset)*weight
       boom-=max(0,boom-1.371)*weight*ease((abs(l.x)-7.36)/1.51)
    }
    if(wall?.wall&&wall.dz)offset*=1-ease((foot.y-17)/4)*ease((24-foot.y)/.45)
    // During a sideways look, carry the eye on the shoulder farthest
    // from the shaft. Keep using the stone as the hands let go, so the
    // offset unwinds with the rest of the climbing pose.
    const post=wide>.001&&foot.y<13.25&&blocks.find(b=>b.column&&abs(l.x-b.x)<3&&abs(l.z-b.z)<3)
    if(post){
       const x=l.x-post.x,z=l.z-post.z,d=max(.1,hypot(x,z))
       const out=(x*sin(yaw)+z*cos(yaw))/d
       const side=(x*cos(yaw)-z*sin(yaw))/d
       const turn=ease((.65-out)/1.01)*ease((1+out)/.38)*ease((13.25-foot.y)/1.91)*ease((3-d)/.68)
       offset+=(side*min(.66,cam.aspect*.54)-offset)*turn*wide
    }
    boom+=.91*study
    offset-=1.11*study
    const swept=visitorFlood(phase)
    const gz=meeting.z*span+visitor.z+(swept?.z||0)
    const downstream=swept&&!swept.hidden&&room.x===meeting.x&&!vertical(room)&&abs(room.z*span-gz)<span*1.5
    guide.root.visible=visible&&e.active&&(swept?downstream:room.kind==='meeting')
    if(guide.root.visible){
       const g=guide.root.position
       g.set(meeting.x*span+visitor.x+(swept?.x||0),0,gz)
       const bay=swept?at(g.x,g.z):meeting
       const rise=bay.z===room.z&&swept?space?.flood?.(phase)?.sample(g.x,g.z).rise||0:0
       const level=swept?localTide(phase,bay,g).height+.68*rise:0
       g.y=max(0,level-draft)-3*(swept?.sink||0)
       const dir=atan2(foot.x-g.x,foot.z-g.z)
       const intensity=e.topic?1:clamp((8-hypot(foot.x-g.x,foot.z-g.z))/6,0,1)
       guide.root.rotation.y=-PI/2+(swept?.turn||0)
       const glance=target(-PI/2,dir,intensity)+PI/2
       const reply=e.topic&&e.reply?.(t)
       uniforms.expression.value.set(reply?.jaw||0,reply?.brow||0)
       guide.pose({time:t,reading:swept?0:1-ease(intensity),speak:reply?.weight||0,
          turn:swept?0:clamp(glance,-1.13,1.13),stride:t*3.71,speed:swept?1.36:0,
          wade:ease(level/draft),swim:ease((level-.7)/.55),swimPace:.72})
       if(e.topic){
         // Frame the reply at eye level. Stay on the walker's side
         // of the plinth even if the approach was along its edge.
         // The lower part of the frame is reserved for the journal.
         const bearing=-PI/2+clamp(glance*.61+.21,-.66,.72)
         const range=compact?.96:.858
         cam.position.set(g.x+range*sin(bearing),1.758,g.z+range*cos(bearing))
         cam.rotation.set(compact?-.267:-.206,bearing,0,'YXZ')
         // Disable the shoulder fade while the player is out of shot.
         // From close range it can otherwise erase the sitter as well.
         uniforms.walker.value.w=-1
         p.visible=false
         return
       }
    }
    // Leave a strip of treads in view on the descent. The adjustment
    // fades when looking across the stair or deliberately up or down.
    const facing=cos(yaw)
    const bias=onFlight*facing*(facing<0?.37:.18)*ease((.94-abs(pitch))/.62)
    // A steep view down the shaft lifts the eye through the square
    // capital as the body rounds it. Look a little farther out over
    // the shoulder, then recover the chosen angle above the stone.
    const overhang=wide*ease((foot.y-11.48)/1.76)*ease((16.78-foot.y)/2.25)*
       ease((4-hypot(abs(l.x)-12,abs(l.z)-(abs(l.z)>12?18:6)))/1.56)
    const fallTilt=downward*min(.563,max(0,pitch+.967))*ease((1.03-pitch)/.83)
    let bearing=clamp(pitch-fallTilt-.167*wet+bias+.47*grade*sin(yaw)*ease((.91-abs(pitch))/.58)+overhang*max(0,-.56-pitch),-1.12,1.07)
    aim.copy(foot);aim.y+=1.612-.146*running+(.36*wave-.107)*wet-.41*wide-.068*absorb-.59*inspect
    // Keep the sightline above the paving until the lens clears
    // the edge on the way around to the climber's back.
    if(edgeView&&edgeRail?.rail){
       const crossing=edgeRail.rail.arch
       const around=facing*edgeRail.dz
       const cover=(crossing?ease((around+.94)/1.38):ease((around+.74)/.79))*ease(edgeView)
       offset*=1-ease(edgeView)*ease((around+.72)/.62)
       // At the foot of a high arch there is only an arm's length
       // between a hanging back and the pavement over the doorway.
       // Keep looking down across its edge after the turn.
       const gallery=crossing&&abs(l.z)>18.96&&edgeRail.dz*l.z<0
       const minimum=gallery?clamp(24.57-aim.y,0,1.31)*ease(edgeView):0
       const raised=max(minimum,cover*clamp(edgeRail.height+.56-aim.y,0,1.41))
       if(crossing)boom-=.58*ease(edgeView)*ease((around+1)/.95)
       aim.y+=raised
       bearing-=.316*raised*ease((pitch+.82)/.55)
       // Lower the eye through the gap under the transverse arch.
       const flank=crossing?0:ease((abs(l.x)-2.35)/1.88)*ease(edgeView)
       boom-=flank*ease((sin(yaw)*Math.sign(l.x)-.22)/.74)*.74
       const under=crossing?0:ease((abs(l.x)-3.36)/2.35)*ease((-around-.38)/.61)*ease(edgeView)
       const lift=under*ease((foot.y-22.26)/1.5)
       aim.y-=.676*lift
       bearing+=lift*.382
       offset+=(Math.sign(l.z*l.x)*min(.36,.54*cam.aspect)-offset)*under
    }
    // As the hands round a square base, pivot from the outside
    // shoulder. A boom fixed at the breast brushes the corner even
    // when the entire lens and the rest of the body are clear.
    const pivot=terrain?0:Math.sign(l.x)*.59*ease((cam.aspect-.61)/.77)*wide*ease((abs(l.x)-9.81)/.89)*
       ease((11.55-abs(l.x))/.48)*ease((aim.y-22.36)/1.39)*ease((25.67-aim.y)/1.09)*
       ease((.87-abs(abs(l.z)-19.43))/.53)
    aim.x-=pivot
    if(!climb&&!afloat&&e.speed>.1){
       const weight=min(1,e.speed/4.)*(1-airPose)
       aim.y+=weight*(.016*cos(2*e.stride-.44)-.014*max(0,cos(2*e.stride))**4)
       offset+=.016*weight*sin(e.stride)
    }
    const rails=ledges(room)
    const shaft=well(room)
    const halfWidth=Math.tan(cam.fov*PI/360)*cam.aspect
    // Up on a shaft the lens can hang a little below the boots.
    // Near the pavement the same low view would enter the stone.
    const low=foot.y+.32-wide*1.16*ease((foot.y-.34)/2.67)
    const water=phase!==undefined&&stepped?localTide(phase,room,foot):null
    const front=water&&arrivalFront(room,phase)
    const waterField=water&&space?.flood?.(phase)
    if(visible&&pack?.enabled&&(pack.anchor||pack.fishing||m?.line)){
       line??=cord(scene,player)
       line.draw(t,room,e,pack,water?.height??foot.y,waterField)
    }else line?.hide()
    soaked.update(t,water?.height??-9,waterField,splash.cast)
    splash.draw(t,water?.height??-9,visible&&e.active,waterField)
    const underside=vertical(room)?stone(room,l.x,l.z,foot.y).ceiling:terrain?.ceiling(l.x,l.z)
    const under=afloat&&underside>foot.y+1.9&&underside<foot.y+5
    function eyeHeight(x,z){
       if(under||vertical(room)&&afloat&&foot.y<water?.height-draft-.32)return foot.y+1.56
       const base=afloat?foot.y+1.56:low+(foot.y+1.56-low)*wet
       if(!water||water.height<=-8||base>water.height+5)return base
       if(waterField){
          // Inspect the real crest ahead of the lens. A pressure
          // packet on the other side of a wall cannot raise the eye.
          const flow=waterField.sample(x,z)
          const distance=1.17/max(.62,hypot(flow.x,flow.z))
          const near=waterField.sample(x-flow.x*distance,z-flow.z*distance)
          return max(base,water.height+.27+max(flow.rise,.34*flow.rise+.66*near.rise))
       }
       const wash=frontAt(front,x,z,water.height)
       const crest=boreHeight(x,z,phase,water.surge)
       return max(base,water.height+.24+wash.clearance+max(0,crest))
    }
    const clearance=(x,z)=>eyeHeight(x+room.x*span,z+room.z*span)
    // Peer over a real drop when looking down. The head remains on
    // the near side. Move the end of the boom so the whole arc is
    // still swept against stone. A stair or a small step is no drop.
    const dt=lastLook===null?.2:clamp(t-lastLook,0,.1)
    let over=0
    if(vertical(room)&&pitch<-.76&&!afloat&&!climb&&!fall&&!e.jump){
       for(const d of [.39,.55,.71,.87,1.03]){
          const x=l.x-d*sin(yaw),z=l.z-d*cos(yaw)
          if(max(abs(x),abs(z))<24&&stone(room,x,z,foot.y).floor<foot.y-5)over+=.2
       }
       over*=ease((-.76-pitch)/.35)
    }
    lean=lastLook===null?over:lean+(over-lean)*(1-Math.exp(-dt*10))
    function sightline(origin,arm,block){
       const limit=clip?clip(origin,arm,block,max(0,-e.velocity-5)):1
       return railReach(rails,origin.x-room.x*span,origin.y,origin.z-room.z*span,arm,limit)
    }
    function probe(tilt,final,reach){
       const back=cos(tilt)*boom-lean*1.35
       lens.set(sin(yaw)*back+cos(yaw)*offset,-sin(tilt)*boom+.107+lean*.47,cos(yaw)*back-sin(yaw)*offset)
       lens.y=max(lens.y,low-aim.y)
       if(!vertical(room))doorway(l,lens)
       // The bay is still there in the first instant after letting go.
       if(!terrain&&!vertical(room))endBay(l,aim.y,lens,yaw,tilt,halfWidth)
       lens.x+=pivot
       // Test the elevated sightline as well as the natural boom.
       // The tide may have raised the camera into the stair railing.
       stairLens(room,l,lens,aim.y+lens.y)
       let limit=sightline(aim,lens,wall?.block)
       if(water&&aim.y<water.height+4){
          limit=stairReach(room,l,aim.y,lens,limit,clearance)
          if(shaft)limit=wellReach(shaft,l,aim.y,lens,limit,clearance)
          if(decks.length)limit=deckReach(decks,l,aim.y,lens,limit,clearance)
       }
       return final?preview.limit(t,aim,lens,limit,sightline,wall?.block,reach,e.velocity,wet):limit
    }
    const {tilt,fraction}=cameraArm.sample(t,bearing,probe,pitch)
    cam.position.copy(aim).addScaledVector(lens,fraction)
    // When a crest crosses the boom after it has passed the swimmer,
    // the eye can be a metre higher than the ordinary shoulder view.
    // Keep the player's bearing and lean the lens back down to the head.
    // The second pose in the shadow pass must not advance this spring.
    const safeY=eyeHeight(cam.position.x,cam.position.z)
    const lift=max(0,safeY-cam.position.y)
    const depth=max(.56,cos(yaw)*(cam.position.z-aim.z)+sin(yaw)*(cam.position.x-aim.x))
    const pitchCorrection=lift>0&&afloat?min(.46,atan2(safeY-aim.y,depth)-atan2(cam.position.y-aim.y,depth)):0
    const delta=pitchCorrection-waveTilt
    waveTilt+=clamp(delta*(1-Math.exp(-dt*(delta>0?27:14))),-2.18*dt,3.1*dt)
    lastLook=t
    cam.position.y+=lift
    cam.rotation.set(max(-1.19,tilt-waveTilt)-lean*.266,yaw,0,'YXZ')
    // Behind a tight handhold the eye can be almost level with a
    // shoulder even when the pitched boom is long. Use head clearance,
    // with a little hysteresis so a stone edge cannot flicker the body.
    const horizontal=hypot(cam.position.x-foot.x,cam.position.z-foot.z)
    const above=max(0,cam.position.y-foot.y-1.82)
    bodyShown=hypot(horizontal,above)>(bodyShown?.44:.56)
    p.visible=bodyShown
    // Keep sampling the ordinary boom above. When B is released it is
    // already in the right place, even if the tide has begun to rise.
    if(portrait&&!climb&&!wet&&!e.jump&&!e.slide&&!e.stairs&&e.speed<.18){
       const distance=compact?.749:.63
       aim.copy(foot);aim.y+=1.607
       for(const angle of [.34,-.34,.81,-.81]){
          const a=e.heading+angle
          lens.set(sin(a)*distance,.086,cos(a)*distance)
          if(sightline(aim,lens)<.995)continue
          cam.position.copy(aim).add(lens)
          cam.lookAt(aim)
          p.visible=true
          uniforms.walker.value.w=-1
          break
       }
    }
 }
 function canReach(yaw){
    const l=local(foot,room)
    return !!(rim(l)||reach(l,yaw))
 }
 return Object.assign(e,{reel,enter,start,stop,resume,display,near,canReach,action,tick,pose})
}
