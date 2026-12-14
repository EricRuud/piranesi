import {ease} from './motion.js'
import {archLevel,archFloor,archTread,archRamp} from './archwalk.js'
import {stairHeight} from './upper.js'
import {lowerPaving} from './lower.js'
const {abs,sin,cos,max,min,floor}=Math

// Match the edges of the overlapping slabs. Start lifting the sole
// in the last few centimetres of a tread as the riser approaches.
function level(u,rise,count){
 const f=floor(u)
 return min(count,max(0,f+ease((u-f-.79)/.21)))*rise
}
const side=(_,z)=>level((20.015-z)*2.4,.25,96)
const sea=(_,z)=>level((z+10.005)*2,.2,40)-8
const sideRamp=(_,z)=>.6*(20.015-z)
const seaRamp=(_,z)=>.4*(z-9.995)

export function footing(h,p,y,heading){
 const {x,z}=p
 let tread,gradient,weight,edge
 if(y>=23.93&&abs(archFloor(h,x,z,y)-y)<.16){
    tread=archTread
    const landing=ease((10.08-abs(x))/.62)
    gradient=-x/(archLevel(x)-16.68)*sin(heading)*landing
    weight=ease(abs(x)/9.46)*landing
    edge=-x*cos(heading)
 }else if(y>=0&&y<=24&&abs(x)>13.8&&abs(x)<18.2){
    const step=stairHeight(h,x,z,y)
    if(step===null||abs(step-y)>.1)return
    tread=side
    edge=sin(heading)
    gradient=-.6*cos(heading)
    weight=.55
 }else if(y<0&&y>=-8){
    const base=lowerPaving(h,x,z)
    if(base>=0||abs(base-y)>=.05)return
    tread=sea
    edge=-sin(heading)
    gradient=.4*cos(heading)
    weight=.26
 }else return
 const ramp=tread===side?sideRamp:tread===sea?seaRamp:archRamp
 return {x,y,z,dx:sin(heading),dz:cos(heading),tread,ramp,gradient,weight,edge:Math.sign(edge),span:1-.49*weight,crown:+(tread===archTread)}
}
