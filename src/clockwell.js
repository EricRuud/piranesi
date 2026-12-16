import * as T from '../vendor/three.module.min.js'
import {arm,motion,pin,wellRadius,wellAngle,wellWidth,altitude} from './grand.js'
const {PI,sin,cos,sqrt}=Math
const tau=2*PI,brass=0xd59a3d,pearl=0xf7edce,iron=0x223e52,green=0x28736c
const ball=new T.SphereGeometry(1,56,36),rod=new T.CylinderGeometry(1,1,1,16)
const ring=new T.TorusGeometry(1,.018,8,112),needle=new T.ConeGeometry(1,1,15)
function wedge(w,steps){
 const a=wellAngle*.5004*steps,r=wellRadius,path=new T.Shape()
 path.absarc(0,0,r+w,PI/2-a,PI/2+a,false)
 path.absarc(0,0,r-w,PI/2+a,PI/2-a,true);path.closePath()
 return new T.ExtrudeGeometry(path,{depth:1,bevelEnabled:false,curveSegments:1})
    .rotateX(-PI/2).rotateY(PI).translate(0,-1,0)
}
const tread=wedge(wellWidth/2,1),edge=wedge(wellWidth/2+.053,1),rough=wedge(wellWidth/2,4)
export function greatStair(n,{dy,M,put,box,round,close,full}){
 if(n<7||n>29)return
 const tier=n-7
 if(n<29){
    for(let k=0;k<60;k+=close?1:4){
       const j=tier*60+k,i=close?j:j+1.5,a=i*wellAngle
       const y=altitude(i)-n*12
       const colour=Math.floor(i/220)%2?0xebceac:pearl
       // The cap replaces the upper course of each riser. Two skins
       // on the same radial plane flicker as the sun crosses the flight.
       const cap=close&&(full||j%5===0)?.069:0
       put(close?tread:rough,M.stone,0,dy+y+(close?-cap:.26),0,1,close?.63-cap:1.21,1,colour,a)
       if(cap)put(edge,M.stone,0,dy+y+.006,0,1,cap+.006,1,j%5?pearl:brass,a)
       if(j%5===0){
          box(wellRadius*sin(a),y-.57,wellRadius*cos(a),.34,.56,4.13,iron,a)
          if(full)for(const s of [-1,1]){
             const r=wellRadius+s*1.73
             round(r*sin(a),y-.387,r*cos(a),.155,.93,brass)
          }
       }
    }
    for(let j=0;j<12;j++){
       const a=(j+.5)*tau/12
       for(const r of [17.09,20.89])round(r*sin(a),6,r*cos(a),close?.096:.14,12.04,iron)
       if(close)for(const y of [2,10])round(20.89*sin(a),y,20.89*cos(a),.22,.64,brass)
    }
 }
 if(n===7||n===18||n===29){
    const r=n===18?10:6.97
    for(const d of [r,r+.47])put(ring,M.stone,0,dy+.056,0,d,d,d,brass,0,PI/2)
    for(let j=0;j<60;j++){
       const a=j*tau/60,d=r+.92
       box(d*sin(a),.028,d*cos(a),j%5?.052:.134,.04,j%5?.49:1.35,iron,a)
    }
 }
}
export function pendulum(parent,batch,M){
 const pivot=new T.Group(),swing=new T.Group()
 pivot.position.y=pin
 pivot.add(swing);parent.add(pivot)
 const {put,finish}=batch(swing)
 put(rod,M.stone,0,-arm*.5,0,.142,arm,.142,iron)
 put(ball,M.stone,0,-arm,0,5.1,5.1,5.1,brass)
 for(let j=0;j<10;j++)put(ring,M.stone,0,-arm,0,5.19,5.19,5.19,iron,j*PI/10)
 for(let j=-3;j<=3;j++){
    const y=j*.46,r=sqrt(5.36*5.36-y*y)
    put(ring,M.stone,0,y-arm,0,r,r,r,j%2?green:brass,0,PI/2)
 }
 for(let j=1;j<18;j++){
    const r=j%3?.38:.59
    put(ball,M.stone,0,-arm+j*13.6,0,r,1.76,r,j%3?brass:green)
 }
 put(needle,M.stone,0,-arm-6.43,0,1.18,3.44,1.18,green,0,PI)
 put(rod,M.stone,0,.875,0,1.14,1.75,1.14,brass)
 finish()
 return clock=>{
    const {angle,azimuth}=motion(clock)
    pivot.rotation.y=azimuth;swing.rotation.z=angle
 }
}
