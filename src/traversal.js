import {ease} from './motion.js'
import {cycle} from './atlas.js'
const {sin,cos,atan2,max,min,abs}=Math
const turn=angle=>atan2(sin(angle),cos(angle))

// Share the same input timing, approach and follow camera between the
// interactive walk and the offline renders. A press is a single action.
// A hold can catch a later handhold but can never trigger a drop.
export function traversal(walker){
 let align=null,buffer=0,miss=0,orbit=0,landing=null,manual=false,cancelled=false
 let clock
 const cancelLook=()=>{align=landing=null;orbit=0;manual=true}
 const reset=()=>{cancelLook();buffer=miss=0;manual=cancelled=false;clock=undefined}
 function face(delta,pitch,tilt=.125){
   manual=false;landing=null;orbit=delta
   align={pitch,tilt,t:0,duration:max(.44,.54*abs(delta),.9*abs(pitch-tilt))}
 }
 // Return to the current handhold, or the direction of the last
 // stride. Only move the view. Never queue a jump or release a grip.
 function centre(yaw,pitch){
   cancelLook()
   manual=false
   const wall=walker.grip||walker.mantle?.r
   if(wall){
      face(turn(atan2(-wall.dx,-wall.dz)-yaw),pitch,wall.dome?-.28:wall.rail?-.17:.125)
      return
   }
   const stair=walker.stairs?.facing??walker.stairs?.direction??0
   const delta=turn(walker.heading-Math.PI-.13*stair-yaw)
   const tilt=stair?(stair>0?-.45:.015):walker.swim?-.055:-.18
   // Capture the heading once. Following a changing strafe direction
   // here would send both walker and camera around in a circle.
   landing={yaw,pitch,delta,tilt,t:0,duration:max(.32,.48*abs(delta),.78*abs(pitch-tilt))}
 }
 function act(yaw,pitch,mode='press'){
   // A fresh press is intentional, even while falling. Repeated samples
   // of the button that was already held when we dropped are not.
   if(mode!=='follow')cancelled=false
   const automatic=mode!=='press'
   if(walker.mantle||automatic&&(walker.grip||walker.stairs||walker.approach))return
   const lettingGo=walker.grip||walker.stairs||walker.approach
   const facing=walker.action(yaw,automatic)
   if(lettingGo){reset();cancelled=true;return}
   if(walker.stairs||walker.mantle||walker.grip||walker.approach){
     miss=buffer=0
     if(walker.approach){manual=false;landing=null}
     const step=walker.mantle?.scramble
     if(step?.cross){
       // Look along the crown. A held key must not take the same
       // leap back again as soon as the boots touch down.
       cancelled=true
       face(turn(step.look-yaw),pitch,step.cross==='ontoArch'?-.17:-.31)
     }
     if(walker.grip||walker.mantle?.r){
       face(turn(facing-yaw),pitch,walker.grip?.rail?.open?-.237:.125)
     }
   }else if(mode==='press'&&walker.velocity>0){
     // Leave the hands open through the apex of a jump, even on a tap.
     buffer=.52
   }else if(mode==='grab'){
     buffer=.32;miss=1.32
   }
 }
 function advance(dt,input){
   let {yaw,pitch,forward,grapple,catching,look}=input
   if(!grapple&&!catching)cancelled=false
   if(!cancelled&&dt>0&&(grapple||catching||buffer>0))act(yaw,pitch,'follow')
   if(look)cancelLook()
   miss=max(0,miss-dt)
   buffer=max(0,buffer-dt)
   if(grapple&&walker.grip&&abs(forward)<.05)forward=1
   const grip=walker.grip,mantle=walker.mantle,approach=walker.approach
   const roof=grip?.dome?grip:walker.slide
   const face=grip?.foundation||grip?.block?.column||grip?.block?.arch||grip?.block?.landing?atan2(grip.dx,grip.dz):null
   const falling=walker.velocity<0
   // A short leap from a backward glance can end before the view
   // has finished turning. The first stride still follows the arch.
   const along=landing?.arch&&forward>0&&abs(input.right)<.1
   const drifting=walker.sweptFrom&&walker.swim&&!manual&&!landing&&!grapple&&!catching&&
      input.phase>=122&&input.phase<139&&abs(forward)+abs(input.right)<.05
   const beforeZ=drifting&&walker.foot.z
   const water=walker.tick(dt,{...input,forward,yaw:along?landing.yaw+landing.delta:yaw})
   // Let a stationary swimmer see the doors coming on the ebb. Keep a
   // manual orbit and never turn a player who is swimming across it.
   if(drifting&&walker.swim&&beforeZ-walker.foot.z>dt*2&&abs(turn(yaw))<1.4){
      const k=1-Math.exp(-1.32*dt)
      yaw+=k*turn(-yaw)
      pitch+=k*(-.075-pitch)
   }
   if(walker.arc&&!look)yaw+=walker.arc
   if(falling&&walker.velocity>0&&walker.jump)buffer=.52
   if(approach?.cancelled||mantle?.r?.rail?.arch&&grapple&&!walker.mantle)cancelled=true
   // A swimmer reaching safety should be able to rest on the dry
   // pedestal. Release and grab again to start a climb on the figure.
   if(mantle?.r?.foundation&&!walker.mantle&&grapple)cancelled=true
   if(mantle?.r&&!mantle.down&&!manual){
      // As the weight passes onto the upper foot, look down over the
      // coping. Otherwise the rail can completely hide the landing.
      const level=mantle.r.block?.column&&mantle.r.height===24
      const target=mantle.r.rail?.open?-.18:level?-.37:mantle.r.block?.arch?-.31:-.11
      mantle.firstPitch??=pitch
      pitch=mantle.firstPitch+(target-mantle.firstPitch)*ease((mantle.t-.23)/.77)
      align=null
   }
   if(!walker.grip&&!walker.mantle){
      const step=mantle?.scramble
      // After the catch, let the curled fingers come into view. A player
      // already steering the camera keeps control of the sightline.
      if(walker.impact?.palms&&!manual){
         landing={yaw,pitch,delta:0,tilt:-.68,t:0,duration:.91}
      }
      if(step?.cross&&!manual&&abs(orbit)>.001){
         const tilt=align?.tilt??pitch
         landing={yaw,pitch,delta:orbit,tilt,t:0,duration:max(.19,.62*abs(orbit)),arch:step.cross==='ontoArch'}
      }
      align=null;orbit=0
      // As the boots slip on the shell, turn along the walk
      // before the rising stone can close in behind the eye.
      if(!roof&&walker.slide?.swing&&!manual){
         const delta=turn(walker.slide.outlook.yaw-yaw)
         landing={yaw,pitch,delta,tilt:-.43,t:0,duration:max(.62,.69*abs(delta))}
      }
      // At the spring of a dome, the next pier is along the walk.
      // Keep a deliberate turn of the camera during the descent.
      const onWalk=roof&&walker.foot.y===roof.base&&!walker.slide
      const arrival=onWalk?roof:approach?.arrived?approach.r:mantle&&!mantle.down?mantle.r:null
      if((arrival?.wall||arrival?.outlook)&&!walker.approach&&!manual){
         // Look along the gallery, or up at the hive on the small ledge.
         const {outlook,dx,end}=arrival
         const target=outlook?.yaw??(dx?(end.z>0?0:Math.PI):Math.sign(end.x)*Math.PI/2)
         landing={yaw,pitch,delta:turn(target-yaw),tilt:outlook?.pitch??-.095,t:0}
      }
      if(landing){
         if(!landing.duration&&!walker.steady&&abs(input.forward)+abs(input.right)>.2)landing=null
         else{
            landing.t=min(1,landing.t+dt/(landing.duration??1.16))
            const u=ease(landing.t)
            yaw=landing.yaw+u*landing.delta
            pitch=landing.pitch+u*(landing.tilt-landing.pitch)
            if(landing.t===1)landing=null
         }
      }
   }
   if(face!==null&&walker.grip&&!look){
     const change=turn(atan2(grip.dx,grip.dz)-face)
     orbit+=change
   }
   const wall=walker.grip||walker.mantle?.r
   if(wall?.wall&&wall.dz&&!manual){
      // The transverse arch almost touches the gallery. Look down
      // its length before reaching the lip. Unwind on descent.
      const straight=atan2(-wall.dx,-wall.dz)
      const across=Math.sign(wall.end.x)*Math.PI/2
      const u=ease((walker.foot.y-16.9)/4.06)
      orbit=turn(straight+u*turn(across-straight)-yaw)
   }
   if(orbit){
     // Bound the automatic turn even at a sprint or an oblique catch.
     const correction=2.18*dt*Math.tanh(orbit*2.58)
     yaw+=correction
     orbit-=correction
     if(abs(orbit)<.0001)orbit=0
   }
   if(align){
     align.t=min(1,align.t+dt/align.duration)
     const f=ease(align.t)
     pitch=align.pitch+f*(align.tilt-align.pitch)
     if(align.t===1)align=null
   }
   if(walker.stairs&&!look&&abs(walker.stairs.rate)>.05){
     const direction=walker.stairs.facing??walker.stairs.direction
     // Follow the bend from inside the shaft, clear of the outer wall.
     const target=walker.heading-Math.PI-(walker.stairs.suspended?0:.13*direction)
     const k=1-Math.exp(-5*dt)
     yaw+=max(-2.18*dt,min(2.18*dt,k*turn(target-yaw)))
     pitch+=max(-1.54*dt,min(1.54*dt,k*((direction>0?-.45:.015)-pitch)))
   }
   return {yaw,pitch,water}
 }
 // Split long frames before checking handholds and collisions. Carry the
 // view through each step, and keep the strongest contact for the audio
 // engine even if the foot landed early in the frame.
 function move(dt,input){
   const previous=clock
   clock=input.phase
   const count=min(8,Math.ceil(dt*60-.0001))
   if(count<=1)return advance(dt,input)
   const step=dt/count,frame={...input}
   const elapsed=(clock-previous+cycle)%cycle
   let result,impact
   for(let i=1;i<=count;i++){
      const remaining=(count-i)*step
      if(input.time!==undefined)frame.time=input.time-remaining
      // A chart selection is instantaneous. Only interpolate a running tide.
      if(elapsed>0&&elapsed<=dt+.001)frame.phase=i===count?clock:(clock+cycle-elapsed*(1-i/count))%cycle
      result=advance(step,frame)
      frame.yaw=result.yaw;frame.pitch=result.pitch
      if(walker.impact&&(!impact||walker.impact.force>impact.force))impact=walker.impact
   }
   if(impact)walker.impact=impact
   return result
 }
 return {act,move,reset,cancelLook,centre,seeking:()=>miss>0}
}
