import * as T from '../vendor/three.module.min.js'
import {elevation} from './arcades-west.js'
const {PI,sin,cos,sqrt,abs}=Math
const tau=2*PI
const limestone=0xfff5df,brass=0xd59637,veins=[0x234451,0x54836a,0x7c422b,0x203957,0x584740]
const forms=new Map()
// The spandrel and two mouldings follow the same intrados. Sample
// each half separately to retain the point on a Gothic arch.
function stonework(kind){
 if(forms.has(kind))return forms.get(kind)
 function outline(u){
    const x=abs(u)
    switch(kind){
       case 0:return sqrt(1-x*x)
       case 1:return sqrt((1-x)*(1+.38*x))
       case 2:return 1-x*x
       default:return .62*sqrt(1-x*x)+.38*(1-x)**3
    }
 }
 function sheet(lo,hi,depth,fill=false){
    const p=new T.Shape()
    function point(i,r,move=false){
       const u=2*i/32-1
       p[move?'moveTo':'lineTo'](u*(12+r),(.84+r/29)*outline(u))
    }
    for(let i=0;i<=32;i++)point(i,lo,i===0)
    if(fill){
       p.lineTo(20.5,0);p.lineTo(24,.16);p.lineTo(24,1)
       p.lineTo(-24,1);p.lineTo(-24,.16);p.lineTo(-20.5,0)
    }else for(let i=32;i>=0;i--)point(i,hi)
    p.closePath()
    return new T.ExtrudeGeometry(p,{depth,bevelEnabled:false}).translate(0,0,-depth/2)
 }
 const shapes=[sheet(0,0,5.61,true),sheet(0,1.47,6.68),sheet(1.64,2.04,7.19)]
 forms.set(kind,shapes)
 return shapes
}
const foil=new T.TorusGeometry(1,.089,6,44),disk=new T.CylinderGeometry(1,1,1,24)
export function loggia(reach,n,ctx){
 const {i,u,v,base}=reach,k=n-base
 const e=elevation(i,u,v,base)
 if(!e)return
 const {across,offset,lower,kind,gilt,aisle}=e
 const {put,M,box,round,dy,close}=ctx
 const a=across?0:PI/2,vein=veins[gilt]
 const X=(q,d=0)=>across?q:offset+d,Z=(q,d=0)=>across?offset+d:-q
 for(const s of [-16,16]){
    const x=X(s),z=Z(s)
    round(x,6,z,3.93,12.01,limestone)
    if(!k&&e.upper){
       round(x,1.17,z,4.91,2.34,vein)
       round(x,2.49,z,4.44,.31,brass)
       round(x,3.11,z,4.15,.94,limestone)
    }else if(k===10||lower&&k===3){
       round(x,10.51,z,4.24,.95,vein)
       round(x,11.14,z,4.6,.31,brass)
    }else if(close){
       round(x,6.3,z,3.99,.32,vein)
    }
 }
 if(!e.upper)return
 const loft=[8,6,9,7][kind]+(aisle?0:-1)
 if(k!==loft&&!(lower&&k===2))return
 const height=((k===2?4:11)-k)*12-4.97
 const x=X(0),z=Z(0),spring=3.5
 const [wall,band,edging]=stonework(kind)
 put(wall,M.stone,x,dy+spring,z,1,height,1,limestone,a)
 put(band,M.stone,x,dy+spring,z,1,height,1,vein,a)
 if(close)put(edging,M.stone,x,dy+spring,z,1,height,1,brass,a)
 for(const p of [-16,16]){
    round(X(p),2.31,Z(p),4.18,1.94,vein)
    box(X(p),3.35,Z(p),9.3,.83,9.3,limestone,a)
    round(X(p),1.24,Z(p),4.34,.38,brass)
 }
 const top=spring+height
 box(x,top-.79,z,48.05,1.58,7.42,vein,a)
 box(x,top-1.72,z,47.91,.31,7.74,brass,a)
 // Roundels of coloured stone, seen from either side of the passage.
 if(height>28&&close)for(const s of [-1,1]){
    const cx=X(s*16),cz=Z(s*16),y=dy+top-9.2
    put(disk,M.stone,cx,y,cz,5.87,8.41,5.87,vein,a,PI/2)
    for(const sign of [-1,1]){
       const d=4.24*sign
       put(foil,M.stone,X(16*s,d),y,Z(16*s,d),5.32,5.32,5.32,brass,a)
       for(let j=0;j<6;j++){
          const angle=j*tau/6,r=2.26
          put(foil,M.stone,X(16*s+r*sin(angle),d),y+r*cos(angle),Z(16*s+r*sin(angle),d),r,r,r,limestone,a)
       }
    }
 }
}
