// Stable paths relative to a whole vault, independent of which of its
// bays the player is in. The banks near the rim are broad and slow.
// Close to the bridge, gulls wheel in and out of the updraft.
import {reach,western} from './reaches.js'
const {sin,cos,PI,max,min}=Math
export function thermal(h){
 if(!western(h.x,h.z)||h.storey<7)return
 const {i,u,v,base,order}=reach(h.x,h.z,h.storey)
 return {x:-48*u,y:12*base,z:-48*v,phase:2.39*i+.48*base,order}
}
export function flightLine(p,c,t,stream,q,u,v){
 const band=stream%3
 const rate=.113+.014*band
 const wake=t*rate+c.phase+band*2*PI/3
 const ripple=sin(1.19*t+14*q+band)
 const theta=wake+(q-.5)*(.52+.24*sin(wake*1.82))+.034*u+.012*ripple
 const fold=sin(2.3*wake+3.5*q)
 const radius=(c.order===2?100:77+8*sin(wake*1.65+q*5))+(u-.5)*8+2*fold+.6*ripple
 const y=36+14*sin(wake*1.49+q*.62)+4.7*fold+5*(v-.5)+1.24*ripple
 return p.set(c.x+cos(theta)*radius,c.y+y,c.z+sin(theta)*radius)
}
export function wheel(p,c,t,id){
 const a=c.phase+id*2.41+t*(.157+.01*(id%4))
 const run=(47+9*sin(a*2+id))*cos(a)
 const slack=sin(a)*4.4+.69*cos(a*2+id)
 const lift=5.38+1.16*sin(3*a+id)+.55*sin(t*.61+id)
 return p.set(c.x+(id%2?run:slack),c.y+lift,c.z+(id%2?slack:run))
}
export function turnBird(b,forward,later){
 later.sub(forward);forward.sub(b.position)
 const angle=Math.atan2(later.x*forward.z-later.z*forward.x,forward.x*later.x+forward.z*later.z)
 b.rotation.set(-Math.atan2(forward.y,Math.hypot(forward.x,forward.z)),
    Math.atan2(forward.x,forward.z),max(-.86,min(.86,angle*4.7)),'YXZ')
}
