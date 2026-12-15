// The player owns the bearing. When a stone closes in behind the shoulder,
// try looking down over it before moving the eye inside the character.
// The boom retracts immediately for safety, then eases back out once clear.
import {ease} from './motion.js'
const {abs,min,max,exp}=Math
export function shoulder(){
 let last=null,reach=1,lift=0,linger=0,rebound=0,previous,chosen
 function reset(){last=null;reach=1;lift=linger=rebound=0}
 function sample(time,pitch,probe,look=pitch){
   const dt=last===null?0:max(0,min(.2,time-last))
   const open=probe(pitch)
   let want=0,best=open
   if(open<.72){
      for(const angle of [-.33,-.61,-.93]){
        if(angle>=pitch)continue
        const f=probe(angle)
        if(f>best+.13){want=angle-pitch;best=f}
        if(best>.89)break
      }
   }
   if(want<lift)linger=.18
   else if(linger>0){
      linger=max(0,linger-dt)
      want=lift
   }
   const speed=want<lift?9:4.6
   // Looking up at a ceiling must not allow a single obstruction to
   // pitch the view all the way to the floor within a few frames.
   const change=(want-lift)*(1-exp(-speed*dt))
   lift=last===null?want:lift+max(-1.98*dt,min(1.59*dt,change))
   if(Math.abs(lift)<.001)lift=0
   // During a fall the lip, the landing and a rising wave can all
   // ask the eye to turn in the same frame. Give them a shared rate,
   // while still allowing the whole motion of a deliberate drag.
   const target=max(-1.12,pitch+lift)
   const drag=look-chosen,step=1.98*dt
   const tilt=last===null?target:previous+max(min(-step,drag),min(max(step,drag),target-previous))
   chosen=look;previous=tilt
   const limit=probe(tilt,true,reach)
   // A sudden loss of contact with an obstruction must not catapult the
   // lens several metres in one frame. Keep repeated shadow poses identical.
   const safe=last===null?limit:min(limit,reach+min(2.4*dt,(limit-reach)*(1-exp(-5.8*dt))))
   if(safe<reach)rebound=.067
   else rebound=max(0,rebound-dt)
   reach=rebound>0?min(reach,safe):safe
   last=time
   return {tilt,fraction:reach}
 }
 return {sample,reset}
}

// Near the doorpost there can be room for the walker but no room for
// the shoulder on one side. Tuck the boom towards the centre of the
// passage before the lens reaches the stone, keeping the same bearing.
export function doorway(point,lens){
 const across=Math.abs(point.x)>Math.abs(point.z)
 const depth=Math.abs(across?point.x:point.z)
 if(depth<20.2)return
 const side=across?'z':'x',along=point[side]
 const d=Math.abs(along)
 if(d<4.25||d>7.42)return
 const out=Math.sign(along)*lens[side]
 const excess=d+out-6.52
 if(excess<=0||out<=0)return
 const weight=ease((depth-20.2)/2.03)*ease((7.42-d)/.9)
 lens[side]-=Math.sign(along)*min(1.12,excess)*weight
}

// In the last bay there is only a small gap between the cross-arch
// and the returning gallery. Slide along that gap while the camera
// looks across the hall, keeping the climber in the frame.
export function endBay(point,y,lens,yaw,tilt,halfWidth){
 const z=Math.abs(point.z)
 if(z<19||z>20||y<18||y>26.55)return
 const out=Math.sign(point.z)*lens.z
 const across=-Math.sign(point.x)*lens.x
 const inside=ease((11.4-abs(point.x))/.42)*ease((y-21.3)/.94)
 const fit=ease((across-.59+.34*inside)/1.17)*ease((z-19)/.43)*ease((20-z)/.28)
 const post=ease((4-abs(abs(point.x)-12))/1.9)
 const weight=fit*post*ease((y-18)/1.51)*ease((26.55-y)/1.24)
 const aligned=min(19.71-z,max(19.22-z,out))
 const shift=Math.sign(point.z)*(aligned-out)*weight
 if(!shift)return
 // Project the shift onto the camera's right and forward vectors.
 // On a narrow display the same sidestep could lose the entire body.
 const s=Math.sin(yaw),c=Math.cos(yaw),a=Math.cos(tilt)
 const right=c*lens.x-s*lens.z
 const depth=a*(s*lens.x+c*lens.z)-Math.sin(tilt)*lens.y
 const margin=halfWidth*(.77+.045*ease((.31-halfWidth)/.05))
 const sign=Math.sign(right-s*shift)
 const cost=-shift*(sign*s+margin*c*a)
 const room=max(0,margin*depth-sign*right)
 lens.z+=shift*(cost>room?room/cost:1)
}

// Marked courses project into the hall and have a short landing on
// the reverse. Sweep both volumes, easing the lens in before it grazes
// an outside corner. The preview uses this same test on future poses.
export function railReach(rails,x,y0,z,arm,limit){
 for(const r of rails){
    const dx=x-r.x,dz=z-r.z
    if(abs(dx)>7||abs(dz)>7||y0>r.height+4)continue
    const start=-(r.dx*dx+r.dz*dz),depth=-(r.dx*arm.x+r.dz*arm.z)
    const across=r.dx*dz-r.dz*dx,along=r.dx*arm.z-r.dz*arm.x
    for(let i=1;i<=18&&(i-1)/18<limit;i++){
       const t=i/18,v=abs(across+t*along),d=start+t*depth,y=y0+t*arm.y
       const face=max(v-r.width-.31,d-.15,-d-1.21)
       const ledge=max(v-r.width-.29,d+.26,-d-2.31,r.height-y-.36)
       const gap=max(-y-.08,y-r.height-.082,min(face,ledge))
       if(gap<=0)return (i-1)/18
       if(gap<.28)limit=min(limit,(i-1)/18+gap/.28)
    }
 }
 return limit
}

// Anticipate a side-on collision before a new part of a doorway enters
// the boom. Keep the hard stop for unexpected changes. Only the final
// sightline of a frame advances the history, even on a shadow redraw.
export function previewBoom(){
 let last,origin,ray,future,arm
 function reset(){last=undefined}
 function limit(t,aim,lens,open,clip,block,reach,velocity=0,wet=0){
   if(!origin){
     origin=aim.clone();future=aim.clone()
     ray=lens.clone();arm=lens.clone()
   }
   if(t===last)return open
   const dt=t-last
   if(dt>0&&dt<.135&&clip&&open>.12){
     const speed=(aim.distanceTo(origin)+lens.distanceTo(ray))/dt
     if(speed>.37){
       // At a running pace only the next few feet matter. During a
       // long fall the lens can pass an entire flight in a quarter
       // second. Probe farther down, including between the landings.
       const drop=velocity< -1.2
       // As the crest runs away a swimmer can drop a metre beside
       // the projecting lip of a plinth without entering free fall.
       // Preview that vertical travel too, before the eye hits the lip.
       const ebb=wet>.18&&origin.y-aim.y>dt*.45&&!drop
       const falling=drop||ebb||origin.y-aim.y>dt*5.5
       const allowance=ebb?1.32:drop?2.23:falling?2.75:3.2
       const times=falling?[.024,.056,.098,.142,.198,.25,.312,.382]:[.043,.11,.179]
       for(const ahead of times){
         if(open<=ahead*allowance||speed*ahead>(falling?6.4:1.72))break
         future.lerpVectors(origin,aim,1+ahead/dt)
         // At a gallery edge a straight line predicts a fall too
         // late. Follow the same arc as the feet as they accelerate.
         if(drop)future.y=aim.y+ahead*(velocity-7.25*ahead)
         arm.lerpVectors(ray,lens,1+ahead/dt)
         if(ebb){
           future.y=aim.y-Math.min(1.08,Math.max((origin.y-aim.y)/dt,3.25)*ahead)
           // Only project the heading a short distance. The tilt itself
           // may be a response to precisely this obstruction.
           arm.lerpVectors(ray,lens,1+Math.min(ahead,.035)/dt)
         }
         open=min(open,max(reach-(ebb?2.6:drop?5.34:3.8)*dt,clip(future,arm,block)+ahead*allowance))
       }
     }
   }
   last=t;origin.copy(aim);ray.copy(lens)
   return open
 }
 return {limit,reset}
}
