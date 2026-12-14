// The player owns the bearing. When a stone closes in behind the shoulder,
// try looking down over it before moving the eye inside the character.
// The boom retracts immediately for safety, then eases back out once clear.
import {ease} from './motion.js'
const {min,max,exp}=Math
export function shoulder(){
 let last=null,reach=1,lift=0,linger=0
 function reset(){last=null;reach=1;lift=linger=0}
 function sample(time,pitch,probe){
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
   lift=last===null?want:lift+(want-lift)*(1-exp(-speed*dt))
   if(Math.abs(lift)<.001)lift=0
   const tilt=max(-1.12,pitch+lift)
   const limit=probe(tilt)
   // A sudden loss of contact with an obstruction must not catapult the
   // lens several metres in one frame. Keep repeated shadow poses identical.
   reach=last===null?limit:min(limit,reach+(1-reach)*(1-exp(-5.3*dt)))
   last=time
   return {tilt,fraction:reach*ease((reach-.09)/.3)}
 }
 return {sample,reset}
}
