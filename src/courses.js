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
