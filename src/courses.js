// Stone drums with a shallow scotia beneath each projecting lip.
// The same ledge heights drive the fingers and the visible moulding.
import * as T from '../vendor/three.module.min.js'
import {courseTop,fluting} from './motion.js'

const lip=new T.LatheGeometry([
 [.81,-.164],[.955,-.119],[.985,-.115],[.985,-.092],
 [.961,-.086],[.951,-.063],[.967,-.047],[1,-.039],
 [1,-.012],[.988,0],[.81,0]
].map(([r,h])=>new T.Vector2(r,h)),32)

// Leave uninterrupted flutes between routes. At the side galleries
// every engaged pier carries a landing. At the bed the west route
// starts by the pillow and the two middle east piers carry the rail.
export function hasCourses(h,style,s,z){
 if(style==='aisles')return true
 if(h.kind==='bed'&&s>0)return Math.abs(z)===6
 if(h.kind==='bulls')return z===-18||z===6
 const south=h.kind==='bed'||h.kind==='ruin'||h.name.includes('Vestibule')||((h.x+h.z+s)&1)===0
 return south?z===18||z===-6:z===-18||z===6
}

export function drumLips(put,material,x,z,base=0,height=15.3,radius=0){
 const small=radius>0
 const first=base+(small?.63:1.95),last=base+height-(small?radius*1.5:.38)
 for(let n=Math.ceil((first-courseTop(0))*2);courseTop(n)<last;n++){
   const y=courseTop(n)
   const r=small?radius*(1-.16*(y-base)/height)+.122:fluting(y-1)+.052
   put(lip,material,x,y,z,r,small?.74:1,r,n%4?0xd9cebb:0xb8a586)
 }
}

// Where the Vestibule has collapsed, the stair is cut into rough
// retaining walls. Only the narrow string courses stand proud of
// the old blocks. Leave the foot of the flight open to the lower sea.
export function seaCourses(box,x,s){
 for(let n=-10;n<=-2;n++){
    const top=courseTop(n),bottom=top-.5
    const end=Math.min(9.72,10+2.5*top)
    let left=-10
    for(let j=0;left<end-.01;j++){
       const length=Math.min(end-left,j?2.32+.32*Math.cos(n*5+j):1.59+.57*(n&1))
       const z=left+length*.5
       const cut=.031*Math.sin(3*n+1.67*j)
       const w=length-.012
       const tint=[0x918572,0xb3a690,0x9e9584,0xb7ab99][(n+j)&3]
       if(w>.013){
          box(x+s*(3.346+cut),bottom+.244,z,.577,.488,w,tint)
          box(x+s*(3.181+cut*.37),top-.049,z,.426,.093,w,0xd6c6ae)
       }
       left+=length
    }
 }
}
