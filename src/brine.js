// The waterline is in world space. Retained water belongs to the moving
// garment, so follow the joints through each stroke, including the wrists
// which can be on opposite sides of a narrow breaker.
import {Vector3} from '../vendor/three.module.min.js'
import {ease} from './motion.js'

export const sampleCount=16
export function brine({hip,chest,neck,sides},coat){
 const points=[[hip,-.053,24],[chest,.172,20],[chest,.4,20],[neck,.155,10]]
 for(const {arm,fore,thigh,shin} of sides){
    points.push([arm,-.142,18],[fore,-.11,16],[fore,-.331,4],
                [thigh,-.317,24],[shin,-.266,24])
 }
 for(const {foot} of sides)points.push([foot,-.048,14])
 const position=new Vector3()
 const clear=new Float32Array(sampleCount),next=new Float32Array(sampleCount)
 function contact(t,s,heel=false){
    if(last===undefined||t-last>.104||t<last-.001)return
    return coat[heel?(s<0?14:15):(s<0?6:11)]
 }
 let last
 function reset(){
    last=undefined;next.fill(-Infinity)
    for(const q of coat)q.set(0,0,0,0)
 }
 function update(t,level,field,cast){
    const dt=last===undefined?.2:Math.max(0,Math.min(.25,t-last))
    if(!dt)return
    const transient=last!==undefined&&t-last<=.105
    last=t
    for(let i=0;i<points.length;i++){
       const [joint,offset,dryTime]=points[i],q=coat[i]
       position.set(0,offset,0)
       joint.localToWorld(position)
       const {x,y,z}=position
       const sample=field?.sample(x,z)
       const depth=level+(sample?.rise||0)-y
       const spray=(sample?.air||0)*ease((depth+.55)/.52)
       const immersed=level<=-8?0:Math.max(ease((depth+.126)/.155),spray*.74)
       // A dunk wets linen almost immediately. A few beads remain
       // on the skin for seconds and deep folds stay dark for longer.
       const wet=q.w+(immersed-q.w)*(1-Math.exp(-dt*(immersed>q.w?37:1/dryTime)))
       // Detect the actual intersection of a boot or a wrist with the
       // local surface, including a wave coming up to meet a still hand.
       const entered=depth>=0&&clear[i]<0
       if(cast&&transient&&t>=next[i]&&(i===6||i===11||i>=14)&&
           (entered||depth<0&&clear[i]>=0)&&Math.abs(clear[i]-depth)<.81){
          const speed=Math.abs(depth-clear[i])/dt
          const vx=(x-q.x)/dt,vy=(y-q.y)/dt,vz=(z-q.z)/dt
          if(speed>.48&&Math.hypot(vx,vy,vz)<11.5){
             const blend=depth/(depth-clear[i])
             cast(t-dt*blend,x-vx*dt*blend,y-vy*dt*blend,z-vz*dt*blend,
                  vx,vy,vz,Math.min(1,speed/3.25),entered)
             next[i]=t+.133
          }
       }
       clear[i]=depth
       q.set(x,y,z,wet<.001?0:Math.min(1,wet))
    }
 }
 reset()
 return {update,reset,contact}
}
